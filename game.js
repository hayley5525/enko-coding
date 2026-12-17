'use strict';
/* =========================================================
   엔코의 코딩 어드벤처 : 화면·편집기·실행·그리기
   - 외부 라이브러리 없음. 기록은 이 기기의 브라우저에만 저장(어디에도 보내지 않음).
   - 파일: maps.js(맵) → engine.js(계산) → stages.js(스테이지, build.mjs로 생성) → game.js → teacher.js
   ========================================================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain = h => { const d = document.createElement('div'); d.innerHTML = String(h).replace(/<br\s*\/?>/g, ' '); return d.textContent; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const E = window.ENG;
const KO = E.DIR_KO, ARW = E.DIR_ARROW;
const BLK = {
  F:{ic:'⬆', name:'전진', desc:'앞으로 한 칸', cls:'c-F'},
  L:{ic:'↰', name:'좌회전', desc:'제자리에서 왼쪽으로 돌기', cls:'c-L'},
  R:{ic:'↱', name:'우회전', desc:'제자리에서 오른쪽으로 돌기', cls:'c-R'},
  P:{ic:'◉', name:'함수', desc:'함수 줄을 실행', cls:'c-P'},
  rep:{ic:'🔁', name:'도착할 때까지 반복', desc:'앱 전용 블록', cls:'c-rep'},
  if:{ic:'🤔', name:'만약 ~라면', desc:'앱 전용 블록', cls:'c-if'},
};
const COND = {obst:'☄️ 앞에 운석이 있다', edge:'🧱 앞이 맵 끝이다', block:'⛔ 앞이 막혀 있다', item:'✨ 앞에 별가루가 있다'};
const RANKS = [[0,'🌱','새싹 코더'],[25,'🧭','꼬마 탐험가'],[80,'🗺️','탐험가'],[180,'🎓','길 찾기 박사'],[330,'🏅','코딩 마스터'],[520,'👑','전설의 엔코 대장']];
const MAXS = 5, starStr = n => '⭐'.repeat(n) + '☆'.repeat(MAXS - n), missStars = m => m <= 0 ? 5 : m === 1 ? 4 : m === 2 ? 3 : m <= 4 ? 2 : 1;
const EVENTS = {fish:{name:'🎣 낚시왕', map:'sea', color:'#3b8fcf'}, halloween:{name:'🎃 할로윈', map:'base', color:'#e07a1f'}, christmas:{name:'🎄 크리스마스', map:'city', color:'#2e9e5b'}};

/* ---------------- 저장 ---------------- */
const KEY = 'enkoAdv.v1', PEOPLE_KEY = 'enkoAdv.people', CLASS_KEY = 'enkoAdv.class', VIEW_KEY = 'enkoAdv.view';
const DEMO = new URLSearchParams(location.search).get('mode') === 'demo';
const mem = {};
const readJSON = k => { try{ const v = DEMO ? mem[k] : localStorage.getItem(k); return v ? JSON.parse(v) : null; }catch(e){ return null; } };
const writeJSON = (k, v) => { try{ const s = JSON.stringify(v); if(DEMO) mem[k] = s; else localStorage.setItem(k, s); }catch(e){} };
const saveKey = n => n ? KEY + '@' + n : KEY;
let people = readJSON(PEOPLE_KEY) || {list:[], cur:''};
let classSet = Object.assign({hideAnswer:false, order:false, worlds:[1,2,3,4,5], eventMode:'teacher', events:{fish:false, halloween:false, christmas:false}, pin:''}, readJSON(CLASS_KEY) || {});
let view = Object.assign({big:false, contrast:false, voice:true}, readJSON(VIEW_KEY) || {});
(function urlOpts(){
  const q = new URLSearchParams(location.search);
  if(q.get('answer') === 'off') classSet.hideAnswer = true;
  if(q.get('order') === 'on') classSet.order = true;
  if(q.get('worlds')) classSet.worlds = q.get('worlds').split(',').map(Number).filter(n => n >= 1 && n <= 5);
  if(q.get('events') === 'on') classSet.eventMode = 'always';
})();
const blankSave = () => ({stars:{}, prog:{}, tries:{}, peek:{}, hint:{}, reflect:{}, solved:{}});
const svOf = n => Object.assign(blankSave(), readJSON(saveKey(n)) || {});
let save = svOf(people.cur);
const persist = () => writeJSON(saveKey(people.cur), save);
const saveClass = () => writeJSON(CLASS_KEY, classSet);
const savePeople = () => writeJSON(PEOPLE_KEY, people);
const totalStars = sv => Object.values((sv || save).stars).reduce((a, b) => a + b, 0);
const rankOf = n => { let r = RANKS[0]; RANKS.forEach(x => { if(n >= x[0]) r = x; }); return r; };
const findStage = id => STAGES.find(s => s.id === id);
const worldStages = w => STAGES.filter(s => s.world === w);
const triesOf = id => (save.tries[id] = save.tries[id] || {run:0, fail:0, first:0});

/* ---------------- 소리 · 목소리 ---------------- */
let actx = null;
function tone(f, d = 0.09, type = 'triangle', v = 0.07){
  try{ actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v;
    o.connect(g); g.connect(actx.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.stop(actx.currentTime + d + 0.02);
  }catch(e){}
}
const sfx = {move:() => tone(520, .06), turn:() => tone(380, .06, 'sine'), ok:() => [523,659,784,1046].forEach((f, i) => setTimeout(() => tone(f, .14), i * 110)),
  bad:() => { tone(180, .25, 'sawtooth', .05); }, pick:() => tone(880, .05, 'sine'), item:() => { tone(988, .07); setTimeout(() => tone(1318, .09), 70); }};
let koVoice = null;
/* 가장 자연스러운 한국어 음성부터 고른다: 온라인 자연 음성(엣지) → 구글 → 애플 → 그 밖 */
function pickVoice(){ try{ const vs = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); const rank = v => { const n = v.name;
    return /Natural/i.test(n) && /SunHi|JiMin|SeoHyeon|YuJin/i.test(n) ? 0 : /Natural/i.test(n) ? 1 : /Online/i.test(n) ? 2 : /Google/i.test(n) ? 3 : /Yuna|Sora|유나/i.test(n) ? 4 : /SunHi|Heami/i.test(n) ? 5 : 6; };
    koVoice = vs.sort((a, b) => rank(a) - rank(b))[0] || null; }catch(e){} }
if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
/* 읽기 좋게 다듬기: 화살표는 이름으로, 그림 문자·기호는 빼고, 쉼표로 숨을 쉰다 */
function speechText(t){
  return plain(t).replace(/\((→|←|↑|↓)\)/g, '')
    .replace(/⬆️?/g, ' 전진 화살표 ').replace(/↱/g, ' 우회전 화살표 ').replace(/↰/g, ' 좌회전 화살표 ')
    .replace(/[→▶›]/g, ', ').replace(/[·•|]/g, ', ').replace(/🟥/g, '빨간 칸 ').replace(/🟦/g, '파란 칸 ')
    .replace(/[\p{Extended_Pictographic}️‍◉✔✘①-⑳]/gu, ' ').replace(/[<>\[\]{}*_#]/g, ' ')
    .replace(/([A-F])([1-6])/g, '$1 $2').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/\s+/g, ' ').replace(/^[ ,]+/, '').trim();
}
function speak(text, force){
  if(!('speechSynthesis' in window)) return;
  if(!view.voice && !force) return;
  try{ speechSynthesis.cancel(); const t = speechText(text); if(!t) return; const u = new SpeechSynthesisUtterance(t);
    const natural = koVoice && /Natural|Online|Google/i.test(koVoice.name);
    u.lang = 'ko-KR'; if(koVoice) u.voice = koVoice; u.rate = natural ? 1.0 : 0.95; u.pitch = natural ? 1.08 : 1.15; speechSynthesis.speak(u); }catch(e){}
}
function announce(m){ const el = $('#sr'); el.textContent = ''; setTimeout(() => el.textContent = m, 50); }
function toast(msg, ms = 2600){ const t = $('#toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms); }

/* ---------------- 모달 ---------------- */
function showModal({title, html, buttons = [{text:'닫기', primary:true}], onOpen}){
  $('#mTitle').innerHTML = title; $('#mBody').innerHTML = html;
  const bb = $('#mBtns'); bb.innerHTML = '';
  buttons.forEach(b => { const el = document.createElement('button'); el.textContent = b.text; if(b.primary) el.className = 'primary';
    el.onclick = () => { if(b.onClick && b.onClick() === false) return; closeModal(); }; bb.appendChild(el); });
  $('#modal').hidden = false; if(onOpen) onOpen();
  const f = bb.querySelector('.primary') || bb.firstChild; if(f) f.focus();
}
function closeModal(){ $('#modal').hidden = true; const mb = document.querySelector('.mbox'); if(mb && mb.classList.contains('full')){ mb.classList.remove('full'); try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} } }
$('#modal').addEventListener('click', e => { if(e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------------- 화면 이동 ---------------- */
function show(id){ $$('.screen').forEach(s => s.classList.toggle('show', s.id === id)); window.scrollTo(0, 0);
  if(id !== 'game'){ stopRun(); try{ speechSynthesis.cancel(); }catch(e){} }
  if(id === 'home') renderHome(); if(id === 'worlds') renderWorlds(); }
$$('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));

/* ================= 맵 그리기 ================= */
const enkoImg = new Image(); enkoImg.src = 'assets/enko_s.png'; enkoImg.onload = () => { if(stage) draw(); };
function geomFor(S){ const lab = S * 0.055, c = (S - lab - S * 0.015) / 6; return {S, lab, c, ox:lab, oy:lab}; }
function emojiAt(ctx, e, cx, cy, size){ ctx.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, cx, cy + size * 0.04); }
/* 3D 아이콘(AI로 만든 그림 한 장을 잘라 씀). 없는 그림 문자는 그대로 그린다 */
const ICON3D = Object.fromEntries(['🐟','🐠','🐡','🍬','👻','🎁','🍎','📦','🪙','❄','✨','🦪','🪨','☄','🚧','🧱','🐶','💎','🎄','🎃','⛵'].map((e, i) => [e, i]));
const icon3dImg = new Image(); icon3dImg.src = 'assets/icons3d.webp'; icon3dImg.onload = () => { if(typeof stage !== 'undefined' && stage) draw(); };
function iconAt(ctx, e, cx, cy, size, k = 1.45){ const i = ICON3D[String(e).replace(/\uFE0F/g, '')];
  if(i == null || !icon3dImg.complete || !icon3dImg.naturalWidth){ emojiAt(ctx, e, cx, cy, size); return false; }
  const d = size * k; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = d * .12; ctx.shadowOffsetY = d * .05;
  ctx.drawImage(icon3dImg, (i % 7) * 192, Math.floor(i / 7) * 192, 192, 192, cx - d / 2, cy - d / 2, d, d); ctx.restore(); return true; }
function rr(ctx, x, y, w, h, r){ w = Math.max(0, w); h = Math.max(0, h); r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawTile(ctx, mapKey, x, y, g, opt = {}){
  const M = MAPS[mapKey], raw = M.grid[y][x], px = g.ox + x * g.c, py = g.oy + y * g.c, c = g.c;
  let terr, em = '', letter = null;
  if(raw === 'start'){ terr = Object.keys(M.terr)[0]; }
  else { const p = raw.split(':'); terr = p[0]; em = p[1] || ''; if(M.letters && M.letters[em]) { letter = em; em = ''; } }
  const T = raw === 'start' ? ['#fbf6ec',''] : (M.terr[terr] || ['#ccc','']);
  let col = T[0];
  if(opt.event === 'halloween') col = shade(col, -0.45);
  if(opt.event === 'christmas') col = mix(col, '#ffffff', 0.45);
  ctx.fillStyle = raw === 'start' ? (mapKey === 'space' ? '#2b2350' : '#fbf6ec') : col; ctx.fillRect(px, py, c, c);
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, c, c); ctx.clip();
  const pat = T[1]; ctx.globalAlpha = 0.28; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = Math.max(1, c * 0.035);
  if(pat === 'wave'){ for(let k = 1; k <= 3; k++){ ctx.beginPath(); const yy = py + c * k / 4; for(let t = 0; t <= 1.001; t += 0.125){ const xx = px + c * t; const w = Math.sin(t * Math.PI * 4) * c * 0.04; t === 0 ? ctx.moveTo(xx, yy + w) : ctx.lineTo(xx, yy + w); } ctx.stroke(); } }
  else if(pat === 'dot'){ for(let a = 0; a < 4; a++) for(let b = 0; b < 4; b++){ ctx.beginPath(); ctx.arc(px + c * (a + .5 + (b % 2) * .5) / 4, py + c * (b + .5) / 4, c * 0.025, 0, 7); ctx.fill(); } }
  else if(pat === 'grass'){ for(let a = 0; a < 5; a++){ ctx.beginPath(); const xx = px + c * (a + .5) / 5; ctx.moveTo(xx, py + c * .2); ctx.lineTo(xx, py + c * .8); ctx.stroke(); } }
  else if(pat === 'stars'){ ctx.globalAlpha = 0.6; for(let a = 0; a < 7; a++){ const h = (x * 31 + y * 17 + a * 13) % 97 / 97, h2 = (x * 7 + y * 41 + a * 29) % 89 / 89; ctx.beginPath(); ctx.arc(px + c * h, py + c * h2, c * 0.018 + (a % 3) * c * 0.006, 0, 7); ctx.fill(); } }
  else if(pat === 'check'){ ctx.globalAlpha = 0.5; ctx.fillStyle = '#d7dde6'; for(let a = 0; a < 4; a++) for(let b = 0; b < 4; b++) if((a + b) % 2) ctx.fillRect(px + c * a / 4, py + c * b / 4, c / 4, c / 4); }
  else if(pat === 'road'){ ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd54a'; for(let a = 0; a < 3; a++) ctx.fillRect(px + c * (0.08 + a * 0.33), py + c * 0.47, c * 0.18, c * 0.06); }
  else if(pat === 'sand'){ ctx.globalAlpha = 0.35; ctx.strokeStyle = '#d9b77f'; for(let k = 1; k <= 3; k++){ ctx.beginPath(); ctx.arc(px + c * .5, py + c * (k * .33), c * .3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  ctx.restore();
  if(raw === 'start'){ // 나침반
    const cx = px + c / 2, cy = py + c / 2; ctx.fillStyle = '#e4483f'; ctx.beginPath(); ctx.moveTo(cx, cy - c * .36); ctx.lineTo(cx + c * .1, cy); ctx.lineTo(cx - c * .1, cy); ctx.fill();
    ctx.fillStyle = '#6b2d4a'; ctx.beginPath(); ctx.moveTo(cx, cy + c * .36); ctx.lineTo(cx + c * .1, cy); ctx.lineTo(cx - c * .1, cy); ctx.fill();
    ctx.fillStyle = mapKey === 'space' ? '#fff' : '#6b2d4a'; ctx.font = `900 ${c * .16}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, py + c * .09); ctx.fillText('S', cx, py + c * .92); ctx.fillText('W', px + c * .09, cy); ctx.fillText('E', px + c * .91, cy);
  }
  if(letter){ ctx.fillStyle = M.letters[letter]; ctx.beginPath(); ctx.arc(px + c / 2, py + c / 2, c * .3, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `900 ${c * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(letter, px + c / 2, py + c / 2 + 1); }
  if(em && !opt.hideEmoji) emojiAt(ctx, em, px + c / 2, py + c / 2, c * 0.58);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, c - 1, c - 1);
}
function shade(hex, k){ const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r * (1 + k)); g = Math.round(g * (1 + k)); b = Math.round(b * (1 + k * 0.6)); return `rgb(${r},${g},${b})`; }
function mix(hex, hex2, t){ const a = parseInt(hex.slice(1), 16), b = parseInt(hex2.slice(1), 16); const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return `rgb(${f(16)},${f(8)},${f(0)})`; }
function boxAt(ctx, g, x, y, color, lw){ const i = g.c * 0.06; ctx.lineWidth = lw * 1.9; ctx.strokeStyle = '#141b3d'; ctx.strokeRect(g.ox + x * g.c + i, g.oy + y * g.c + i, g.c - 2 * i, g.c - 2 * i);
  ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.strokeRect(g.ox + x * g.c + i, g.oy + y * g.c + i, g.c - 2 * i, g.c - 2 * i); }
function arrowAt(ctx, cx, cy, size, dir, fill, stroke){
  ctx.save(); ctx.translate(cx, cy); ctx.rotate({N:0, E:Math.PI / 2, S:Math.PI, W:-Math.PI / 2}[dir] ?? dir);
  const s = size; ctx.beginPath(); ctx.moveTo(0, -s * .5); ctx.lineTo(s * .42, -s * .02); ctx.lineTo(s * .16, -s * .02); ctx.lineTo(s * .16, s * .46); ctx.lineTo(-s * .16, s * .46); ctx.lineTo(-s * .16, -s * .02); ctx.lineTo(-s * .42, -s * .02); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = Math.max(1.5, s * .06); ctx.strokeStyle = stroke; ctx.stroke(); ctx.restore();
}
function xAt(ctx, g, x, y, w){ const i = g.c * 0.18, px = g.ox + x * g.c, py = g.oy + y * g.c; ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + i, py + i); ctx.lineTo(px + g.c - i, py + g.c - i); ctx.moveTo(px + g.c - i, py + i); ctx.lineTo(px + i, py + g.c - i); ctx.stroke(); ctx.lineCap = 'butt'; }
/* ---------- 엔코 (4방향) · 입체 화살표 ---------- */
function viewOfAng(a){ let k = Math.round(a / (Math.PI / 2)) % 4; if(k < 0) k += 4; return ['N','E','S','W'][k]; }
function rrect(ctx, x, y, w, h, r){ rr(ctx, x, y, w, h, Math.min(r, w / 2, h / 2)); }
function star5(ctx, cx, cy, r){ ctx.beginPath(); for(let i = 0; i < 10; i++){ const rad = i % 2 ? r * .45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } ctx.closePath(); }
function drawEnko(ctx, cx, cy, s, view){
  const NAVY = '#1a2246', LINE = '#22305e', CY = '#28d7e6', WH = '#ffffff', SH = '#dfe5f1';
  ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lw = Math.max(1.2, s * .022);
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .43, s * .26, s * .06, 0, 0, 7); ctx.fill();
  const side = view === 'E' || view === 'W';
  if(view === 'W') ctx.scale(-1, 1);
  ctx.strokeStyle = LINE; ctx.lineWidth = lw;
  // 다리 + 신발
  const legs = side ? [[-.05, .03], [.06, -.02]] : [[-.1, 0], [.1, 0]];
  legs.forEach(([lx, off]) => { ctx.fillStyle = NAVY; rrect(ctx, s * (lx - .035), s * .2, s * .07, s * .15, s * .03); ctx.fill();
    ctx.fillStyle = WH; const sw = side ? .16 : .13, sx = side ? lx - .05 : lx - sw / 2; rrect(ctx, s * sx, s * (.32 + off), s * sw, s * .09, s * .04); ctx.fill(); ctx.stroke();
    ctx.fillStyle = CY; rrect(ctx, s * sx, s * (.38 + off), s * sw, s * .035, s * .015); ctx.fill(); });
  // 몸통
  const bw = side ? .2 : .32; ctx.fillStyle = WH; rrect(ctx, -s * bw / 2, -s * .02, s * bw, s * .26, s * .07); ctx.fill(); ctx.stroke();
  ctx.fillStyle = SH; rrect(ctx, -s * bw / 2 + lw, s * .16, s * bw - lw * 2, s * .06, s * .03); ctx.fill();
  if(view === 'S'){ ctx.fillStyle = CY; ctx.beginPath(); ctx.arc(0, s * .1, s * .055, 0, 7); ctx.fill(); ctx.strokeStyle = '#8af3fb'; ctx.stroke(); ctx.strokeStyle = LINE; }
  if(view === 'N'){ ctx.fillStyle = CY; rrect(ctx, -s * .1, s * .06, s * .2, s * .04, s * .02); ctx.fill(); }
  if(side){ ctx.fillStyle = CY; ctx.beginPath(); ctx.arc(s * .07, s * .1, s * .03, 0, 7); ctx.fill(); }
  // 팔
  const arm = (x, y) => { ctx.strokeStyle = NAVY; ctx.lineWidth = s * .045; ctx.beginPath(); ctx.moveTo(x * .6, s * .03); ctx.lineTo(x, y); ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.fillStyle = WH; ctx.beginPath(); ctx.arc(x, y, s * .055, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = CY; ctx.fillRect(x - s * .05, y - s * .065, s * .1, s * .02); };
  if(side) arm(s * .16, s * .13); else { arm(-s * .23, s * .13); arm(s * .23, s * .13); }
  // 머리
  const hw = side ? .5 : .66, hx = -s * hw / 2, hy = -s * .52, hh = s * .5;
  // 윗면(입체)
  ctx.fillStyle = '#f2f5fb'; ctx.beginPath(); ctx.moveTo(hx + s * .04, hy); ctx.lineTo(hx + s * .1, hy - s * .07); ctx.lineTo(-hx + s * .1, hy - s * .07); ctx.lineTo(-hx + s * .04, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9d2e6'; ctx.beginPath(); ctx.moveTo(-hx, hy + s * .05); ctx.lineTo(-hx + s * .1, hy - s * .03); ctx.lineTo(-hx + s * .1, hy + hh - s * .1); ctx.lineTo(-hx, hy + hh - s * .02); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = WH; rrect(ctx, hx, hy, s * hw, hh, s * .09); ctx.fill(); ctx.stroke();
  if(view === 'S'){
    ctx.fillStyle = NAVY; rrect(ctx, hx + s * .07, hy + s * .07, s * (hw - .14), hh - s * .15, s * .07); ctx.fill();
    ctx.strokeStyle = CY; ctx.lineWidth = s * .03; [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(k * s * .11, hy + s * .24, s * .055, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
    ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, hy + s * .3, s * .06, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e8413a'; rrect(ctx, hx - s * .035, hy + s * .15, s * .05, s * .14, s * .02); ctx.fill();
    ctx.fillStyle = '#ffc928'; star5(ctx, -hx + s * .055, hy + s * .2, s * .06); ctx.fill();
  } else if(view === 'N'){
    ctx.fillStyle = '#eef2fa'; rrect(ctx, hx + s * .08, hy + s * .08, s * (hw - .16), hh - s * .17, s * .06); ctx.fill(); ctx.strokeStyle = '#b8c3db'; ctx.stroke();
    ctx.strokeStyle = '#9aa7c4'; ctx.lineWidth = s * .02; for(let k = 0; k < 3; k++){ ctx.beginPath(); ctx.moveTo(-s * .12, hy + s * (.18 + k * .07)); ctx.lineTo(s * .12, hy + s * (.18 + k * .07)); ctx.stroke(); }
    ctx.fillStyle = '#ffc928'; star5(ctx, hx - s * .02, hy + s * .2, s * .05); ctx.fill();
    ctx.fillStyle = '#e8413a'; rrect(ctx, -hx - s * .015, hy + s * .15, s * .045, s * .14, s * .02); ctx.fill();
  } else {
    // 옆모습: 앞쪽(오른쪽)에 화면 가장자리
    ctx.fillStyle = NAVY; rrect(ctx, -hx - s * .07, hy + s * .07, s * .09, hh - s * .15, s * .04); ctx.fill();
    ctx.strokeStyle = CY; ctx.lineWidth = s * .025; ctx.beginPath(); ctx.arc(-hx - s * .02, hy + s * .24, s * .035, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    if(view === 'E'){ ctx.fillStyle = '#ffc928'; star5(ctx, -s * .03, hy + s * .25, s * .12); ctx.fill(); ctx.strokeStyle = '#e0a100'; ctx.lineWidth = lw; ctx.stroke(); }
    else { ctx.fillStyle = '#e8413a'; rrect(ctx, -s * .05, hy + s * .14, s * .09, s * .2, s * .03); ctx.fill(); }
  }
  ctx.restore();
}
function arrow3D(ctx, cx, cy, size, ang){
  const s = size;
  const path = () => { ctx.beginPath(); ctx.moveTo(0, -s * .5); ctx.lineTo(s * .44, -s * .02); ctx.lineTo(s * .17, -s * .02); ctx.lineTo(s * .17, s * .46); ctx.lineTo(-s * .17, s * .46); ctx.lineTo(-s * .17, -s * .02); ctx.lineTo(-s * .44, -s * .02); ctx.closePath(); };
  ctx.save(); ctx.translate(cx, cy + s * .09); ctx.rotate(ang); path(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore();   // 그림자
  ctx.save(); ctx.translate(cx, cy + s * .05); ctx.rotate(ang); path(); ctx.fillStyle = '#c2410c'; ctx.fill(); ctx.restore();          // 두께
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); path();
  const gr = ctx.createLinearGradient(-s * .4, 0, s * .4, 0); gr.addColorStop(0, '#ffe066'); gr.addColorStop(.5, '#ffc928'); gr.addColorStop(1, '#ff9f1c');
  ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = Math.max(1.5, s * .07); ctx.strokeStyle = '#e2483e'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * .06, -s * .34); ctx.lineTo(-s * .3, -s * .08); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.5, s * .06); ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}
/* 맵 전체 그리기. o: {stage, course, world(실행 상태), robot:{fx,fy,ang}, sensor, crash, pick, reveal, quizCell, hideRobot} */
function drawMap(cv, mapKey, o = {}){
  const dpr = window.devicePixelRatio || 1, S = cv.clientWidth || cv.width; if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)){ cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr); }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = geomFor(S), M = MAPS[mapKey], st = o.stage || {}, crs = o.course || st, lw = Math.max(2.5, g.c * 0.075);
  ctx.fillStyle = M.bg; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = mapKey === 'space' ? '#cfd3ff' : '#6b4a6a'; ctx.font = `900 ${g.lab * .62}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for(let i = 0; i < 6; i++){ ctx.fillText('ABCDEF'[i], g.ox + g.c * (i + .5), g.lab * .52); ctx.fillText(String(i + 1), g.lab * .5, g.oy + g.c * (i + .5)); }
  for(let y = 0; y < 6; y++) for(let x = 0; x < 6; x++) drawTile(ctx, mapKey, x, y, g, {event: st.event});
  ctx.strokeStyle = M.line; ctx.lineWidth = 2; ctx.strokeRect(g.ox, g.oy, g.c * 6, g.c * 6);
  // 장애물
  const theme = new Set(st.themeObst || []), extra = (crs.obst || []);
  theme.forEach(c => { const [x, y] = E.pos(c); xAt(ctx, g, x, y, lw * .9); });
  extra.forEach(c => { const [x, y] = E.pos(c); const ic = (st.obstIcons || {})[c] || M.obstIcon;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(g.ox + x * g.c + 2, g.oy + y * g.c + 2, g.c - 4, g.c - 4);
    iconAt(ctx, ic, g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c, g.c * .56, 1.3); xAt(ctx, g, x, y, lw * .8); });
  // 아이템
  const W = o.world;
  (crs.items || []).forEach(it => { if(W && W.items[it.cell] && W.items[it.cell].got) return; const [x, y] = E.pos(it.cell);
    const icx = g.ox + (x + .5) * g.c, icy = g.oy + (y + .5) * g.c, pulse = 1 + Math.sin(performance.now() / 380 + x + y) * .05;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(icx, icy, g.c * .34, 0, 7); ctx.fill();
    ctx.save(); ctx.shadowColor = '#8cff00'; ctx.shadowBlur = g.c * .22; ctx.strokeStyle = '#8cff00'; ctx.lineWidth = Math.max(3, g.c * .055); ctx.beginPath(); ctx.arc(icx, icy, g.c * .34 * pulse, 0, 7); ctx.stroke(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(icx, icy + g.c * .24, g.c * .17, g.c * .05, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; iconAt(ctx, it.icon, icx, icy - g.c * .02, g.c * .46, 1.42);
    if(it.pts > 1 || st.event === 'fish'){ ctx.fillStyle = '#141b3d'; ctx.beginPath(); ctx.arc(g.ox + (x + .82) * g.c, g.oy + (y + .2) * g.c, g.c * .14, 0, 7); ctx.fill(); ctx.fillStyle = '#ffc928'; ctx.font = `900 ${g.c * .18}px sans-serif`; ctx.fillText(it.pts || 1, g.ox + (x + .82) * g.c, g.oy + (y + .21) * g.c); } });
  // 아이템을 얻는 순간: 커졌다 작아지며 반짝
  (o.fx || []).forEach(f => { const t = (performance.now() - f.t0) / 700; if(t < 0 || t > 1) return; const [x, y] = E.pos(f.cell), cx = g.ox + (x + .5) * g.c, cy = g.oy + (y + .5) * g.c - t * g.c * .35;
    const sc = t < .35 ? 1 + t / .35 * 1.1 : 2.1 - (t - .35) / .65 * 1.7; ctx.save(); ctx.globalAlpha = t < .7 ? 1 : 1 - (t - .7) / .3;
    ctx.shadowColor = '#8cff00'; ctx.shadowBlur = g.c * .4; iconAt(ctx, f.icon, cx, cy, g.c * .46 * Math.max(.3, sc)); ctx.shadowBlur = 0;
    for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4 + t * 2, r = g.c * (.25 + t * .55); ctx.fillStyle = i % 2 ? '#8cff00' : '#ffe14d'; star5(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, g.c * .07 * (1 - t * .6)); ctx.fill(); }
    ctx.restore(); });
  // 경유지
  (crs.ways || []).forEach((c, k) => { const [x, y] = E.pos(c); const done = W && W.wayIdx > k;
    boxAt(ctx, g, x, y, done ? '#b9f58a' : '#8cff00', lw);
    const ic = (st.wayIcons || [])[k]; if(ic && !done) iconAt(ctx, ic, g.ox + (x + .5) * g.c, g.oy + (y + .55) * g.c, g.c * .42, 1.4);
    if((crs.ways || []).length > 1 || true){ const bx = g.ox + x * g.c + g.c * .16, by = g.oy + y * g.c + g.c * .16; ctx.fillStyle = done ? '#2ebd7a' : '#8cff00'; ctx.beginPath(); ctx.arc(bx, by, g.c * .14, 0, 7); ctx.fill(); ctx.strokeStyle = '#141b3d'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#141b3d'; ctx.font = `900 ${g.c * .17}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(done ? '✓' : String(k + 1), bx, by + 1); } });
  // 도착지
  const goal = crs.goal || (o.revealGoal);
  if(goal && !o.hideGoal){ const [x, y] = E.pos(goal.cell); boxAt(ctx, g, x, y, '#5ec8f2', lw);
    if(st.goalIcon) iconAt(ctx, st.goalIcon, g.ox + (x + .78) * g.c, g.oy + (y + .22) * g.c, g.c * .3, 1.4);
    if(goal.dir) arrowAt(ctx, g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c, g.c * .46, goal.dir, '#5ec8f2', '#141b3d'); }
  // 출발 표시
  if(crs.start && !o.hideStart){ const [x, y] = E.pos(crs.start); boxAt(ctx, g, x, y, '#ff3b30', lw); }
  // 퀴즈·예측 고른 칸
  if(o.pick){ const [x, y] = E.pos(o.pick); boxAt(ctx, g, x, y, '#b04cff', lw * 1.1); emojiAt(ctx, '👆', g.ox + (x + .8) * g.c, g.oy + (y + .78) * g.c, g.c * .3); }
  if(o.reveal){ const [x, y] = E.pos(o.reveal); boxAt(ctx, g, x, y, '#2ebd7a', lw * 1.2); }
  if(o.hl){ const [x, y] = E.pos(o.hl); boxAt(ctx, g, x, y, '#ffc928', lw * 1.2); }
  // 지나온 길
  if(W && W.path.length > 1){ ctx.fillStyle = 'rgba(255,201,40,.9)'; W.path.slice(0, -1).forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(g.ox + (x + .5) * g.c, g.oy + (y + .86) * g.c, g.c * .06, 0, 7); ctx.fill(); }); }
  // 센서
  if(o.sensor){ const {x, y, val} = o.sensor; const inside = E.inMap(x, y); const cx = g.ox + (Math.max(-.4, Math.min(5.4, x)) + .5) * g.c, cy = g.oy + (Math.max(-.4, Math.min(5.4, y)) + .5) * g.c;
    if(inside){ ctx.fillStyle = 'rgba(255,230,90,.45)'; ctx.fillRect(g.ox + x * g.c, g.oy + y * g.c, g.c, g.c); }
    ctx.fillStyle = val ? '#2ebd7a' : '#e2483e'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${g.c * .24}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(val ? '✔' : '✘', cx, cy + 1); }
  // 엔코
  if(o.robot && !o.hideRobot){ const {fx, fy, ang} = o.robot, cx = g.ox + (fx + .5) * g.c, cy = g.oy + (fy + .5) * g.c;
    const view = viewOfAng(ang);
    drawEnko(ctx, cx, cy + g.c * .02, g.c * .9, view);
    if(!o.noArrow) arrow3D(ctx, cx + Math.sin(ang) * g.c * .43, cy - Math.cos(ang) * g.c * .43, g.c * .44, ang); }
  if(o.crash){ const [x, y] = o.crash; const cx = g.ox + (Math.max(-.35, Math.min(5.35, x)) + .5) * g.c, cy = g.oy + (Math.max(-.35, Math.min(5.35, y)) + .5) * g.c; emojiAt(ctx, '❌', cx, cy, g.c * .55); }
  return g;
}

/* ================= 첫 화면 · 월드 · 스테이지 ================= */
function renderWho(){ const sel = $('#whoSel'); sel.innerHTML = `<option value="">이름 없이 하기</option>` + people.list.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join(''); sel.value = people.cur || ''; }
function renderHome(){
  renderWho();
  $('#homeDots').innerHTML = WORLDS.map(w => `<span title="${esc(MAPS[w.map].name)}">${MAPS[w.map].emoji}</span>`).join('');
  const n = totalStars(), r = rankOf(n); $('#homeRank').innerHTML = `${r[1]} ${r[2]} · ⭐ ${n} / ${(STAGES.length + (typeof ALL_ACTS !== 'undefined' ? ALL_ACTS.length : 0)) * MAXS}`;
  $('#btnVoice').setAttribute('aria-pressed', view.voice); $('#btnVoice').textContent = view.voice ? '🔊 엔코 목소리' : '🔇 엔코 목소리';
  $('#btnAddWho').hidden = DEMO; $('#btnBoard').hidden = DEMO;
}
$('#whoSel').onchange = e => { people.cur = e.target.value; savePeople(); save = svOf(people.cur); renderHome(); };
$('#btnAddWho').onclick = () => showModal({title:'＋ 이름 추가', html:`<div class="howto">이름 대신 <b>번호나 별명</b>을 권해요. 기록은 이 기기에만 저장돼요.</div><input id="newWho" class="who-input" maxlength="12" placeholder="예) 3번, 별이" style="width:100%;padding:10px;border-radius:10px;border:2px solid #dfe4ef;margin-top:8px">`,
  buttons:[{text:'취소'}, {text:'추가', primary:true, onClick:() => { const v = $('#newWho').value.trim(); if(!v) return false; if(!people.list.includes(v)) people.list.push(v); people.cur = v; savePeople(); save = svOf(v); renderHome(); }}],
  onOpen:() => setTimeout(() => $('#newWho').focus(), 50)});
$('#btnStart').onclick = () => { sfx.pick(); show('worlds'); speak('어디로 여행할까요?'); };
$('#btnVoice').onclick = () => { view.voice = !view.voice; writeJSON(VIEW_KEY, view); renderHome(); if(view.voice) speak('안녕! 나는 엔코야.'); else try{ speechSynthesis.cancel(); }catch(e){} };

function worldStars(w){ return worldStages(w).reduce((a, s) => a + (save.stars[s.id] || 0), 0); }
/* 인증키 수업: 학생 기기는 선생님이 연 스테이지만 (1-1은 늘 열림, 배움터는 늘 열림) */
const GATED = () => !!(window.ENKO_NET && ENKO_NET.gated), isOpened = id => !!(window.ENKO_NET && ENKO_NET.isOpen(id));
function worldOpen(w){ if(GATED()) return w === 1 || worldStages(w).some(s => isOpened(s.id)); if(!classSet.order || w === 1) return true; const boss = worldStages(w - 1).find(s => s.boss); return (save.stars[boss.id] || 0) > 0; }
function stageOpen(s){ if(GATED()) return s === worldStages(1)[0] || isOpened(s.id); if(!classSet.order || s.event) return true; const list = worldStages(s.world), i = list.indexOf(s); return i === 0 ? worldOpen(s.world) : (save.stars[list[i - 1].id] || 0) > 0; }
function eventVisible(k){ if(GATED()) return STAGES.some(s => s.event === k && isOpened(s.id)); return classSet.eventMode === 'always' || !!classSet.events[k]; }
function renderWorlds(){
  $('#worldsWho').textContent = (people.cur ? '👤 ' + people.cur + ' · ' : '') + '⭐ ' + totalStars();
  $('#worldGrid').innerHTML = (typeof LEARN !== 'undefined' ? `<button class="wcard learn-wcard" id="wLearn"><span class="wno" style="background:#141b3d">먼저 배워요</span><div class="wemo">🏫</div><h3>배움터</h3><p>코딩·알고리즘·패턴·좌표</p>
      <div class="lw-corners">${CORNERS.map(k => `<span style="--cc:${LEARN[k].color}">${LEARN[k].emoji} ${LEARN[k].name}<b>⭐ ${cornerStars(k)}</b></span>`).join('')}</div></button>` : '') + WORLDS.filter(w => classSet.worlds.includes(w.no)).map(w => {
    const M = MAPS[w.map], n = worldStages(w.no).length, st = worldStars(w.no), open = worldOpen(w.no);
    return `<button class="wcard${open ? '' : ' lock'}" data-w="${w.no}" ${open ? '' : 'aria-disabled="true"'}>
      <span class="wno" style="background:${w.color}">월드 ${w.no}</span>
      <div class="wemo">${M.emoji}</div><h3>${esc(M.name)}</h3><p>${esc(w.concept)}</p>
      <canvas class="wmini" data-map="${w.map}" width="200" height="200"></canvas>
      <div class="wstar">⭐ ${st} / ${n * MAXS}${open ? '' : ' · 🔒'}</div></button>`; }).join('');
  $$('.wmini').forEach(cv => { cv.style.width = '100%'; requestAnimationFrame(() => drawMap(cv, cv.dataset.map, {stage:{themeObst:MAPS[cv.dataset.map].themeObst}})); });
  if($('#wLearn')) $('#wLearn').onclick = () => { sfx.pick(); showL('learn'); };
  $$('.wcard[data-w]').forEach(b => b.onclick = () => { const w = +b.dataset.w; if(!worldOpen(w)){ toast(GATED() ? '🔒 선생님이 열어 주면 할 수 있어요' : '🔒 앞 월드의 보스를 깨면 열려요'); return; } openWorld(w); });
  const evs = Object.keys(EVENTS).filter(eventVisible);
  $('#eventWrap').innerHTML = evs.length ? `<h3 class="event-title">🎉 이벤트 스테이지</h3><div class="event-grid">${evs.map(k => {
    const list = STAGES.filter(s => s.event === k);
    return `<div class="ecard" style="border-color:${EVENTS[k].color}"><h4>${EVENTS[k].name}</h4><div class="lv">${list.map(s => `<button data-s="${s.id}"${stageOpen(s) ? '' : ' class="lock"'}>${stageOpen(s) ? '' : '🔒 '}${s.lvName || 'Lv.' + s.lv}<br>${save.stars[s.id] ? '⭐' + save.stars[s.id] : '☆'}</button>`).join('')}</div></div>`; }).join('')}</div>` : '';
  $$('#eventWrap [data-s]').forEach(b => b.onclick = () => { if(!stageOpen(findStage(b.dataset.s))){ toast('🔒 선생님이 열어 주면 할 수 있어요'); return; } openStage(b.dataset.s); });
}
let curWorld = 1;
const KIND_TAG = s => s.boss ? ['보스', '#c0392b'] : s.kind === 'quiz' ? ['퀴즈', '#2f80ed'] : s.kind === 'predict' ? ['예측', '#8e44ad'] : s.debug ? ['디버깅', '#d35400'] : s.preload ? ['줄이기', '#c2185b'] : s.kind === 'blank' ? ['빈칸', '#16a085'] : s.random ? ['바뀌는 길', '#5b5fd6'] : ['코딩', '#27ae60'];
function openWorld(w){
  curWorld = w; const W = WORLDS[w - 1], M = MAPS[W.map];
  $('#stagesTitle').textContent = `${M.emoji} 월드 ${w} · ${W.title}`;
  $('#stagesConcept').textContent = '배우는 것: ' + W.concept + (w === 5 ? ' · 🔁🤔는 나무로봇에는 없는 앱 전용 블록이에요' : '');
  $('#stagesStars').textContent = '⭐ ' + worldStars(w) + ' / ' + worldStages(w).length * MAXS;
  $('#stageGrid').innerHTML = worldStages(w).map(s => { const n = save.stars[s.id] || 0, open = stageOpen(s), [t, c] = KIND_TAG(s);
    return `<button class="scard${s.boss ? ' boss' : ''}${open ? '' : ' lock'}" data-s="${s.id}">
      <span class="kind" style="background:${c}">${t}</span><div class="sno">${s.boss ? '👑 보스' : 'STAGE ' + s.id}${s.challenge ? ' · 🏆 도전' : ''}</div>
      <h4>${esc(s.title)}</h4><p>${esc(plain(s.desc || s.short || ''))}</p><div class="stars">${starStr(n)}</div>
      <div class="solved">${solvedHTML(s)}</div></button>`; }).join('');
  $$('#stageGrid .scard').forEach(b => b.onclick = () => { const s = findStage(b.dataset.s); if(!stageOpen(s)){ toast(GATED() ? '🔒 선생님이 열어 주면 할 수 있어요' : '🔒 앞 스테이지를 먼저 깨요'); return; } openStage(s.id); });
  show('stages');
}

function bankSize(s){ return s.kind === 'quiz' ? 1 : s.random ? 15 : (s.bank ? s.bank.length + 1 : 1); }
function solvedHTML(s){ const n = (save.solved[s.id] || []).length, N = bankSize(s); if(s.kind === 'quiz') return ''; return n >= N ? '🏅 문제 마스터!' : n ? `푼 문제 ${n}/${N}` : `문제 ${N}개`; }
/* ================= 게임 상태 ================= */
let round = null; // 한 번 들어가면 5문제 (퀴즈는 1)
const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let stage = null, program = {main:[], fn:[]}, cursor = null, sel = null, undoStack = [];
let course = null, world = null, robot = {fx:0, fy:0, ang:0}, crash = null, sensor = null;
let game = {state:'idle', gen:null, stop:false, last:null, phase:1};
let failRun = 0, streak = 0, predict = {pick:null, dir:null, miss:0}, quiz = null;
const canvas = $('#map');
const isNested = () => stage.blocks.includes('rep') || stage.blocks.includes('if') || (program && E.usesAppOnly(program));
const ROT = {N:0, E:Math.PI / 2, S:Math.PI, W:-Math.PI / 2};
let itemFx = [], fxRaf = null;
function fxLoop(){ const now = performance.now(); itemFx = itemFx.filter(f => now - f.t0 < 720); const hasItems = stage && world && Object.values(world.items || {}).some(i => !i.got);
  if($('#game').classList.contains('show') && (itemFx.length || hasItems)){ if(game.state !== 'run' && game.state !== 'step' || itemFx.length) draw(); fxRaf = requestAnimationFrame(fxLoop); } else fxRaf = null; }
function fxStart(){ if(!fxRaf) fxRaf = requestAnimationFrame(fxLoop); }
function draw(){ if(!stage) return;
  drawMap(canvas, stage.map, {stage, course, world, robot, crash, sensor, fx:itemFx,
    pick:predict.pick, hideRobot: (stage.kind === 'predict' && stage.ask === 'start' && game.state === 'idle') || (quiz && quiz.type === 'tap'),
    hideStart: stage.kind === 'predict' && stage.ask === 'start' && game.state === 'idle',
    hl: quiz && quiz.hl, hideGoal: stage.kind === 'quiz', noArrow: !!(quiz && quiz.type !== 'dir')}); }
window.addEventListener('resize', () => { if(stage && $('#game').classList.contains('show')) draw(); });

function openStage(id, force){
  const base = findStage(id); if(!base) return;
  if(!force && GATED() && !stageOpen(base)){ toast('🔒 선생님이 열어 주면 할 수 있어요'); return; }
  const n = base.kind === 'quiz' ? 1 : 5, N = bankSize(base), done = save.solved[id] || [];
  let order;
  if(base.random || base.kind === 'quiz') order = Array.from({length:n}, (_, i) => i);
  else { const fresh = shuf([...Array(N).keys()].filter(i => !done.includes(i))), old = shuf([...Array(N).keys()].filter(i => done.includes(i)));
    order = (done.length ? fresh.concat(old) : [0].concat(shuf([...Array(N).keys()].slice(1)))).slice(0, Math.min(n, N)); }
  round = {base, order, k:0, stars:[]};
  loadProblem();
}
function instOf(b, vi){
  if(!vi || !b.bank) return Object.assign({}, b, {pid:b.id + '#' + (vi || 0), vi:vi || 0});
  const o = Object.assign({}, b, b.bank[vi - 1], {pid:b.id + '#' + vi, vi});
  const ic = b.event === 'halloween' ? '👻' : b.event === 'christmas' ? '❄️' : null;
  o.obstIcons = ic ? Object.fromEntries((o.obst || []).map(c => [c, ic])) : {};
  if(b.wayIcons && b.wayIcons.length) o.wayIcons = (o.ways || []).map((_, k) => b.wayIcons[k % b.wayIcons.length]);
  return o;
}
function roundDots(){ if(!round || round.order.length < 2) return ''; return `<span class="rdots" title="이번 판 문제">${round.order.map((_, k) => `<i class="${k < round.k ? 'done' : k === round.k ? 'now' : ''}">${k < round.k ? '⭐' + (round.stars[k] || '') : k + 1}</i>`).join('')}</span>`; }
function loadProblem(){
  stopRun(); closeModal();
  stage = instOf(round.base, round.order[round.k]);
  undoStack = []; failRun = 0; streak = 0; game.failSinceOpen = 0; game.batch = false; predict = {pick:null, dir:null, miss:0}; quiz = null; crash = null; sensor = null; game.phase = 1;
  if(stage.random){ course = E.genCourse(stage); } else course = null;
  const W = stage.world ? WORLDS[stage.world - 1] : null;
  $('#gChip').textContent = stage.event ? EVENTS[stage.event].name : `월드 ${stage.world} · ${MAPS[stage.map].short}`;
  $('#gChip').style.background = stage.event ? EVENTS[stage.event].color : W.color; $('#gChip').style.color = '#fff';
  $('#gTitle').innerHTML = esc((stage.boss ? '' : (stage.event ? '' : stage.id + ' · ')) + stage.title) + (round.order.length > 1 ? ` <small class="pno">문제 ${round.k + 1}/${round.order.length}</small>` : '') + roundDots();
  $('#mShort').innerHTML = esc(plain(stage.short || '') || plain(stage.mission));
  // 프로그램
  if(stage.kind === 'predict') program = JSON.parse(JSON.stringify(stage.predict));
  else if(stage.kind === 'blank') program = JSON.parse(JSON.stringify(stage.blank));
  else if(stage.debug) program = JSON.parse(JSON.stringify(stage.debug));
  else if(stage.preload) program = JSON.parse(JSON.stringify(stage.preload));
  else program = {main:[], fn:[]};
  program.fn = program.fn || [];
  cursor = {arr:program.main, i:program.main.length}; sel = null;
  $('#editPanel').hidden = stage.kind === 'quiz'; $('#quizPanel').hidden = stage.kind !== 'quiz';
  $('#btnBackStages').textContent = stage.event ? '← 월드' : '← 스테이지';
  $('#btnCubetto').hidden = stage.kind === 'quiz' || isNested();
  resetWorld();
  if(stage.kind === 'quiz') startQuiz(); else { renderPalette(); renderProgram(); renderPredictBox(); }
  refreshControls(); renderTabs(); selectTab('tMission');
  show('game'); requestAnimationFrame(draw); itemFx = []; fxStart();
  setTimeout(() => speak(round.k ? `문제 ${round.k + 1}번! ` + plain(stage.short || '') : stage.title.replace(/^[^가-힣]+/, '') + '. ' + plain(stage.short || stage.mission)), 250);
}
$('#btnBackStages').onclick = () => { if(stage && stage.event) show('worlds'); else openWorld(stage ? stage.world : curWorld); };
$('#btnSay').onclick = () => speak(stage.mission, true);
function resetWorld(){
  const c = course || stage;
  if(stage.kind === 'quiz'){ world = null; return; }
  if(stage.kind === 'predict' && stage.ask === 'start') world = E.makeWorld(stage);
  else world = E.makeWorld(stage, course);
  robot = {fx:world.x, fy:world.y, ang:ROT[world.d]}; crash = null; sensor = null; game.state = 'idle'; game.gen = null;
  clearMarks(); updateHud(); draw();
}
function updateHud(){
  if(!world){ $('#hud').innerHTML = ''; return; }
  const h = [];
  if(world.totalItems) h.push(`<span>${(course || stage).items[0].icon} ${stage.needScore ? world.score + '점' : world.got + ' / ' + world.totalItems}</span>`);
  if(world.ways.length) h.push(`<span>🟩 ${world.wayIdx} / ${world.ways.length}</span>`);
  h.push(`<span>👣 ${world.moves}</span>`);
  if(stage.random) h.push(`<span>🔥 연속 ${streak}</span>`);
  if(stage.phases) h.push(`<span>⚔️ ${game.phase}페이즈</span>`);
  $('#hud').innerHTML = h.join('');
  const note = $('#mapNote');
  if(stage.random && game.state === 'idle'){ note.hidden = false; note.textContent = '🔀 ▶ 실행하면 길이 새로 바뀌어요 (지금 지도는 예시)'; }
  else note.hidden = true;
}

/* ================= 편집기 ================= */
function renderPalette(){
  const pal = $('#palette');
  if(stage.kind === 'predict'){ pal.innerHTML = `<div class="howto">🔮 예측 스테이지예요. 코드는 바꿀 수 없어요.</div>`; return; }
  const ks = stage.kind === 'blank' ? ['F','L','R'] : stage.blocks;
  const btn = k => `<button class="pal ${BLK[k].cls}${k === 'rep' || k === 'if' ? ' app' : ''}" data-k="${k}"><span class="ic">${BLK[k].ic}</span><span>${BLK[k].name}<small>${BLK[k].desc}</small></span></button>`;
  const rows = [['F'], ['L','R'], ['P','rep','if']].map(r => r.filter(k => ks.includes(k))).filter(r => r.length);
  pal.innerHTML = rows.map(r => `<div class="pal-row">${r.map(btn).join('')}</div>`).join('');
  $$('#palette .pal').forEach(b => b.onclick = () => { if(dragJust) return; insertBlock(b.dataset.k); });
}
function snapshot(){ undoStack.push(JSON.stringify(program)); if(undoStack.length > 60) undoStack.shift(); }
function editable(){ return game.state === 'idle' || game.state === 'done' || game.state === 'fail'; }
function countMain(){ return isNested() ? E.countBlocks({main:program.main, fn:[]}) : program.main.length; }
function insertBlock(k){
  if(!editable()) return;
  if(game.state !== 'idle') resetWorld();
  if(stage.kind === 'blank'){ // 빈칸 채우기
    let idx = sel && sel.arr === program.main && program.main[sel.i] === null ? sel.i : program.main.indexOf(null);
    if(idx < 0 && sel && sel.blank !== undefined) idx = sel.blank;
    if(idx < 0){ toast('바꾸고 싶은 빈칸(?)을 먼저 눌러요'); return; }
    snapshot(); program.main[idx] = k; sfx.pick(); afterEdit(); return;
  }
  const inFn = cursor.arr === program.fn;
  if(inFn){ if(!['F','L','R'].includes(k)){ toast('함수 줄에는 전진·좌회전·우회전만 넣을 수 있어요'); return; }
    if(program.fn.length >= 4){ toast('함수 줄은 4칸까지예요'); return; } }
  else if(countMain() >= stage.maxMain){ toast(`블록은 <b>${stage.maxMain}개</b>까지 넣을 수 있어요`); sfx.bad(); return; }
  if(k === 'P' && !inFn && !stage.blocks.includes('P')) return;
  snapshot();
  let node = k;
  if(k === 'rep') node = {t:'rep', body:[]};
  if(k === 'if') node = {t:'if', c:(stage.conds || ['obst'])[0], then:[], else:[]};
  cursor.arr.splice(cursor.i, 0, node); sel = null;
  if(k === 'rep'){ cursor = {arr:node.body, i:0}; }
  else if(k === 'if'){ cursor = {arr:node.then, i:0}; }
  else cursor.i++;
  sfx.pick(); afterEdit();
}
function afterEdit(){ if(stage.kind !== 'predict'){ save.prog[stage.id] = program; } renderProgram(); renderPseudo(); refreshControls(); }
function tileHTML(b, path, num, locked){
  if(b === null) return `<div class="tile blank" data-path="${path}" tabindex="0">?</div>`;
  const B = BLK[b]; return `<div class="tile ${B.cls}${locked ? ' locked' : ''}" data-path="${path}" tabindex="0" aria-label="${B.name}">${num ? `<span class="n">${num}</span>` : ''}${B.ic}</div>`;
}
function seqHTML(arr, path, opt = {}){
  let h = '';
  arr.forEach((b, i) => {
    const p = path + '.' + i;
    if(opt.gaps) h += `<span class="gap" data-gap="${path}" data-i="${i}"></span>`;
    if(b && typeof b === 'object'){
      if(b.t === 'rep') h += `<div class="cblock c-rep" data-path="${p}"><div class="chead">🔁 도착할 때까지 반복 <span class="badge" data-badge="${p}"></span><button class="cdel" data-del="${p}">✕</button></div><div class="inner">${seqHTML(b.body, p + '.body', {gaps:true})}</div></div>`;
      else h += `<div class="cblock c-if" data-path="${p}"><div class="chead">🤔 만약 <select data-cond="${p}">${(stage.conds || ['obst']).map(c => `<option value="${c}"${c === b.c ? ' selected' : ''}>${COND[c]}</option>`).join('')}</select> 라면 <span class="badge" data-badge="${p}"></span><button class="cdel" data-del="${p}">✕</button></div>
        <div class="inner">${seqHTML(b.then, p + '.then', {gaps:true})}</div><div class="elab">아니면</div><div class="inner">${seqHTML(b.else, p + '.else', {gaps:true})}</div></div>`;
    } else h += tileHTML(b, p, opt.num ? i + 1 : 0, opt.locked);
  });
  if(opt.gaps) h += `<span class="gap" data-gap="${path}" data-i="${arr.length}"></span>`;
  if(opt.slots) for(let i = arr.length; i < opt.slots; i++) h += `<div class="slot" data-slot="${path}" data-i="${i}">${i + 1}</div>`;
  return h;
}
/* 나무로봇 보드처럼 S자(큐 라인) 순서: 1·2·3·4 → 8·7·6·5 → 9·10·11·12 → 16·15·14·13 */
function sPos(i){ const r = Math.floor(i / 4), c = r % 2 === 0 ? i % 4 : 3 - i % 4; return [r, c]; }
function boardGridHTML(p, o = {}){
  const pre = o.prefix || '', useFn = !!o.useFn, cells = useFn ? 12 : 16, max = Math.min(o.maxMain || cells, cells), locked = !!o.locked;
  const main = p.main || [], fn = p.fn || [];
  let h = '';
  const cellHTML = (arr, i, path, active) => i < arr.length ? tileHTML(arr[i], pre + path + '.' + i, i + 1, locked)
    : `<div class="slot${active ? '' : ' off'}" ${active && !locked ? `data-slot="${path}" data-i="${i}"` : ''}>${active ? i + 1 : ''}</div>`;
  for(let i = 0; i < cells; i++){
    const [r, c] = sPos(i);
    h += `<div class="cell" style="grid-row:${2 * r + 1};grid-column:${2 * c + 1}">${cellHTML(main, i, 'main', i < Math.max(max, main.length))}</div>`;
    if(i < cells - 1){ const [r2, c2] = sPos(i + 1), on = i + 1 < max ? '' : ' dim';
      if(r2 === r) h += `<div class="qarrow${on}" style="grid-row:${2 * r + 1};grid-column:${2 * Math.min(c, c2) + 2}">${c2 > c ? '▶' : '◀'}</div>`;
      else h += `<div class="qarrow down${on}" style="grid-row:${2 * r + 2};grid-column:${2 * c + 1}">▼</div>`; }
  }
  if(useFn){
    h += `<div class="fnlab" style="grid-row:6;grid-column:1/-1">🔵 함수 줄 · 파란 함수 블록을 만나면 이 줄을 실행해요</div><div class="fnband" style="grid-row:7;grid-column:1/-1"></div>`;
    for(let j = 0; j < 4; j++){ h += `<div class="cell" style="grid-row:7;grid-column:${2 * j + 1}">${cellHTML(fn, j, 'fn', true)}</div>`;
      if(j < 3) h += `<div class="qarrow" style="grid-row:7;grid-column:${2 * j + 2}">▶</div>`; }
  }
  return `<div class="sboard${useFn ? ' withfn' : ''}">${h}</div>`;
}
function arrOf(path){ // 'main.0.body' → 배열
  const parts = path.split('.'); let a = program[parts[0]];
  for(let i = 1; i < parts.length; i += 2){ const node = a[+parts[i]]; a = node[parts[i + 1]]; }
  return a;
}
function nodeAt(path){ const parts = path.split('.'); const idx = +parts.pop(); return {arr:arrOf(parts.join('.')), i:idx}; }
function pathOfArr(arr){ // 배열 → 경로
  if(arr === program.main) return 'main'; if(arr === program.fn) return 'fn';
  let found = null; const walk = (list, p) => list.forEach((b, i) => { if(b && typeof b === 'object'){ ['body','then','else'].forEach(k => { if(b[k] === arr) found = p + '.' + i + '.' + k; else if(b[k]) walk(b[k], p + '.' + i + '.' + k); }); } });
  walk(program.main, 'main'); return found;
}
function renderProgram(){
  const locked = stage.kind === 'predict', nested = isNested();
  const bm = $('#boardMain');
  bm.className = 'board' + (nested ? '' : ' qboard');
  const useFn = stage.blocks.includes('P') || !!(program.fn && program.fn.length);
  bm.innerHTML = nested ? seqHTML(program.main, 'main', {gaps:true}) || '' : boardGridHTML(program, {useFn, maxMain:stage.maxMain, locked});
  $('#fnWrap').hidden = true;
  // 커서 표시
  if(!locked && stage.kind !== 'blank'){
    const cp = pathOfArr(cursor.arr);
    const slot = document.querySelector(`[data-slot="${cp}"][data-i="${cursor.i}"]`) || document.querySelector(`[data-gap="${cp}"][data-i="${cursor.i}"]`);
    if(slot) slot.classList.add('cur');
    else { const t = document.querySelector(`[data-path="${cp}.${cursor.i}"]`); if(t) t.classList.add('cur-before'); }
  }
  if(sel){ const sp = pathOfArr(sel.arr) + '.' + sel.i; const el = document.querySelector(`[data-path="${sp}"]`);
    if(el){ el.classList.add('sel');
      if(!locked && stage.kind !== 'blank' && el.classList.contains('tile')){ const tools = document.createElement('div'); tools.className = 'tile-tools';
        tools.innerHTML = `<button data-mv="-1" aria-label="앞으로">◀</button><button data-mv="1" aria-label="뒤로">▶</button><button data-rm="1" aria-label="지우기">✕</button>`; el.appendChild(tools); } } }
  // 이벤트
  $$('#boardMain .tile, #boardFn .tile').forEach(t => t.onclick = e => {
    e.stopPropagation(); if(e.target.closest('.tile-tools') || dragJust) return;
    if(!editable()) return; if(stage.kind === 'predict') return;
    const {arr, i} = nodeAt(t.dataset.path);
    if(stage.kind === 'blank'){ const orig = stage.blank.main[i]; if(arr !== program.main || orig !== null){ toast('빈칸(?)만 바꿀 수 있어요'); return; } sel = {arr, i, blank:i}; renderProgram(); return; }
    sel = {arr, i}; cursor = {arr, i:i + 1}; renderProgram(); });
  $$('.tile-tools button').forEach(b => b.onclick = e => { e.stopPropagation(); if(!sel) return; snapshot();
    if(b.dataset.rm){ sel.arr.splice(sel.i, 1); cursor = {arr:sel.arr, i:sel.i}; sel = null; }
    else { const d = +b.dataset.mv, j = sel.i + d; if(j < 0 || j >= sel.arr.length) return; [sel.arr[sel.i], sel.arr[j]] = [sel.arr[j], sel.arr[sel.i]]; sel.i = j; cursor = {arr:sel.arr, i:j + 1}; }
    afterEdit(); });
  $$('#boardMain .slot[data-slot]').forEach(s => s.onclick = () => { if(locked || stage.kind === 'blank') return; const a = arrOf(s.dataset.slot); cursor = {arr:a, i:a.length}; sel = null; renderProgram(); });
  $$('.gap').forEach(g => g.onclick = e => { e.stopPropagation(); cursor = {arr:arrOf(g.dataset.gap), i:+g.dataset.i}; sel = null; renderProgram(); });
  $$('.inner').forEach(inn => inn.onclick = e => { if(e.target !== inn) return; const g = inn.querySelector('.gap:last-of-type'); if(g){ cursor = {arr:arrOf(g.dataset.gap), i:+g.dataset.i}; sel = null; renderProgram(); } });
  $$('[data-del]').forEach(b => b.onclick = e => { e.stopPropagation(); if(!editable()) return; snapshot(); const {arr, i} = nodeAt(b.dataset.del); arr.splice(i, 1); cursor = {arr, i}; sel = null; afterEdit(); });
  $$('[data-cond]').forEach(s => { s.onclick = e => e.stopPropagation(); s.onchange = () => { snapshot(); const {arr, i} = nodeAt(s.dataset.cond); arr[i].c = s.value; afterEdit(); }; });
  bm.onclick = e => { if(e.target === bm && !locked && stage.kind !== 'blank'){ cursor = {arr:program.main, i:program.main.length}; sel = null; renderProgram(); } };
  // 블록 수
  const n = E.countBlocks(program), cm = countMain();
  $('#blockCount').textContent = `블록 ${n}개` + (stage.blocks.includes('P') ? ` (메인 ${program.main.length}/${stage.maxMain} · 함수 ${program.fn.length}/4)` : ` / ${stage.maxMain}칸`);
  $('#blockCount').classList.toggle('over', cm > stage.maxMain);
  $('#appOnlyTag').hidden = !E.usesAppOnly(program);
  renderPseudo();
}
document.addEventListener('keydown', e => {
  if(!$('#game').classList.contains('show') || !$('#modal').hidden) return;
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if(e.key === ' '){ e.preventDefault(); $('#btnRun').click(); }
  else if(e.key === 's' || e.key === 'S') $('#btnStep').click();
  else if(e.key === 'Escape') resetWorld();
  else if(e.key === 'Backspace' && sel && editable()){ snapshot(); sel.arr.splice(sel.i, 1); cursor = {arr:sel.arr, i:sel.i}; sel = null; afterEdit(); }
});
/* ---------- 끌어다 놓기 (마우스·터치 모두) ---------- */
let drag = null, dragJust = false;
function dropTargetAt(x, y){
  const el = document.elementFromPoint(x, y); if(!el) return null;
  const t = el.closest('#boardMain [data-slot], #boardMain .tile, #boardMain .gap, #boardMain .inner, #boardMain');
  if(!t) return null;
  if(t.dataset.slot !== undefined){ const arr = arrOf(t.dataset.slot); return {el:t, arr, i:Math.min(+t.dataset.i, arr.length)}; }
  if(t.classList.contains('tile')){ const {arr, i} = nodeAt(t.dataset.path); return {el:t, arr, i, tile:true}; }
  if(t.classList.contains('gap')) return {el:t, arr:arrOf(t.dataset.gap), i:+t.dataset.i};
  if(t.classList.contains('inner')){ const g = t.querySelector(':scope > .gap:last-of-type'); if(g) return {el:t, arr:arrOf(g.dataset.gap), i:+g.dataset.i}; return null; }
  return {el:t, arr:program.main, i:program.main.length};
}
document.addEventListener('pointerdown', e => {
  if(!stage || !$('#game').classList.contains('show') || e.button > 0) return;
  if(e.target.closest('.tile-tools, select, .cdel')) return;
  const pal = e.target.closest('#palette .pal'), tile = e.target.closest('#boardMain .tile');
  if(!pal && !tile) return;
  if(!editable() || stage.kind === 'predict') return;
  if(tile && (tile.classList.contains('locked') || stage.kind === 'blank')) return;
  drag = {k: pal ? pal.dataset.k : null, path: tile ? tile.dataset.path : null, el: pal || tile, x:e.clientX, y:e.clientY, active:false};
});
document.addEventListener('pointermove', e => {
  if(!drag) return;
  if(!drag.active){ if(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.active = true; const g = drag.el.cloneNode(true); g.className = (drag.el.className + ' drag-ghost').replace(/\b(sel|running|cur-before)\b/g, '');
    g.querySelectorAll('.tile-tools').forEach(x => x.remove());
    const r = drag.el.getBoundingClientRect(); g.style.width = Math.min(r.width, 90) + 'px'; g.style.height = Math.min(r.height, 90) + 'px'; document.body.appendChild(g); drag.ghost = g;
    if(drag.path) drag.el.classList.add('dragging'); document.body.classList.add('is-dragging'); }
  e.preventDefault();
  drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
  $$('.drop-hi').forEach(x => x.classList.remove('drop-hi'));
  const t = dropTargetAt(e.clientX, e.clientY); drag.target = t; if(t && t.el.id !== 'boardMain') t.el.classList.add('drop-hi');
  drag.out = !t;
  if(drag.path) drag.ghost.classList.toggle('to-trash', !t);
}, {passive:false});
function endDrag(e){
  if(!drag) return;
  const d = drag; drag = null;
  $$('.drop-hi').forEach(x => x.classList.remove('drop-hi')); document.body.classList.remove('is-dragging');
  if(d.ghost) d.ghost.remove(); if(d.el) d.el.classList.remove('dragging');
  if(!d.active || !e || e.type === 'pointercancel') return;
  dragJust = true; setTimeout(() => dragJust = false, 60);
  const t = d.target;
  if(d.k){ // 블록 칸에서 가져오기
    if(!t){ return; }
    if(stage.kind === 'blank'){ if(t.tile && t.arr === program.main && stage.blank.main[t.i] === null){ snapshot(); program.main[t.i] = d.k; sfx.pick(); afterEdit(); } else toast('빈칸(?) 위에 놓아요'); return; }
    cursor = {arr:t.arr, i:t.i}; sel = null; insertBlock(d.k); return;
  }
  // 이미 놓인 블록 옮기기 / 빼기
  const src = nodeAt(d.path), node = src.arr[src.i];
  if(!t){ snapshot(); src.arr.splice(src.i, 1); cursor = {arr:src.arr, i:Math.min(src.i, src.arr.length)}; sel = null; toast('블록을 뺐어요 🗑'); afterEdit(); return; }
  if(t.arr === src.arr && (t.i === src.i || t.i === src.i + 1)) return;
  if(t.arr === program.fn && t.arr !== src.arr){ if(typeof node !== 'string' || node === 'P'){ toast('함수 줄에는 전진·좌회전·우회전만 넣을 수 있어요'); return; } if(program.fn.length >= 4){ toast('함수 줄은 4칸까지예요'); return; } }
  if(t.arr === program.main && src.arr === program.fn && countMain() >= stage.maxMain){ toast(`블록은 <b>${stage.maxMain}개</b>까지예요`); return; }
  snapshot(); src.arr.splice(src.i, 1); let ti = t.i; if(t.arr === src.arr && src.i < ti) ti--;
  t.arr.splice(ti, 0, node); cursor = {arr:t.arr, i:ti + 1}; sel = null; sfx.pick(); afterEdit();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
$('#btnUndo').onclick = () => { if(!undoStack.length || !editable()) return; program = JSON.parse(undoStack.pop()); cursor = {arr:program.main, i:program.main.length}; sel = null; afterEdit(); };
$('#btnClear').onclick = () => { if(!editable() || stage.kind === 'predict') return; snapshot();
  program = stage.kind === 'blank' ? JSON.parse(JSON.stringify(stage.blank)) : {main:[], fn:[]}; cursor = {arr:program.main, i:0}; sel = null; resetWorld(); afterEdit(); };
function renderPredictBox(){
  const box = $('#predictBox');
  if(stage.kind !== 'predict'){ box.hidden = true; return; }
  box.hidden = false;
  const q = stage.ask === 'start' ? `👆 맵에서 엔코가 <b>출발한 칸</b>을 눌러요. (처음에 ${KO[stage.dir]}을 보고 있었어요)` : stage.ask === 'enddir' ? '👆 맵에서 엔코가 <b>멈출 칸</b>을 누르고, 아래에서 <b>보는 방향</b>도 골라요.' : '👆 맵에서 엔코가 <b>멈출 칸</b>을 눌러요.';
  box.innerHTML = `${q} <div>고른 칸: <b id="pkCell">${predict.pick || '아직 없음'}</b>${stage.ask === 'enddir' ? ` · 방향: <b>${predict.dir ? KO[predict.dir] : '아직 없음'}</b>` : ''}</div>` +
    (stage.ask === 'enddir' ? `<div class="dirs">${['N','E','S','W'].map(d => `<button data-d="${d}" class="${predict.dir === d ? 'on' : ''}">${KO[d]}</button>`).join('')}</div>` : '');
  $$('#predictBox [data-d]').forEach(b => b.onclick = () => { predict.dir = b.dataset.d; sfx.pick(); renderPredictBox(); refreshControls(); });
}
canvas.addEventListener('click', e => {
  if(!stage) return;
  const r = canvas.getBoundingClientRect(), g = geomFor(r.width), x = Math.floor((e.clientX - r.left - g.ox) / g.c), y = Math.floor((e.clientY - r.top - g.oy) / g.c);
  if(!E.inMap(x, y)) return;
  const c = E.cell(x, y);
  if(stage.kind === 'predict' && game.state === 'idle'){ predict.pick = c; sfx.pick(); renderPredictBox(); refreshControls(); draw(); return; }
  if(stage.kind === 'quiz' && quiz && quiz.type === 'tap') answerQuiz(c);
});

/* ================= 실행 ================= */
const speedK = () => +$('#speed').value;
let animRaf = null;
function animTo(target, dur){ return new Promise(res => { const from = {...robot}, t0 = performance.now();
  let da = target.ang - from.ang; while(da > Math.PI) da -= 2 * Math.PI; while(da < -Math.PI) da += 2 * Math.PI;
  const step = now => { const k = Math.min(1, (now - t0) / dur), ease = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    robot = {fx:from.fx + (target.fx - from.fx) * ease, fy:from.fy + (target.fy - from.fy) * ease, ang:from.ang + da * ease}; draw();
    if(k < 1 && !game.stop) animRaf = requestAnimationFrame(step); else { robot = {fx:target.fx, fy:target.fy, ang:from.ang + da}; draw(); res(); } };
  animRaf = requestAnimationFrame(step); }); }
function clearMarks(){ $$('.tile.running,.cblock.running,.tile.bad').forEach(t => t.classList.remove('running', 'bad')); $$('[data-badge]').forEach(b => b.textContent = ''); }
function markPath(path, cls = 'running'){ $$('.tile.running,.cblock.running').forEach(t => { if(cls === 'running') t.classList.remove('running'); });
  const el = document.querySelector(`[data-path="${path.join('.')}"]`); if(el) el.classList.add(cls); }
function refreshControls(){
  const running = game.state === 'run', stepping = game.state === 'step';
  $('#btnRun').disabled = running; $('#btnRun').textContent = stage && stage.kind === 'predict' ? '▶ 실행해서 확인' : '▶ 실행';
  $('#btnStep').disabled = running || (stage && stage.random && stage.phases);
  $('#btnRun3').hidden = true; $('#btnRun3').disabled = running || stepping;
  $('#btnUndo').disabled = running || !undoStack.length; $('#btnClear').disabled = running || (stage && stage.kind === 'predict');
  if(stage && stage.kind === 'predict'){ const ready = predict.pick && (stage.ask !== 'enddir' || predict.dir); $('#btnRun').disabled = running || !ready; $('#btnStep').disabled = running || !ready; }
  $$('#palette .pal').forEach(b => b.disabled = running);
}
function validateBeforeRun(){
  if(stage.kind === 'blank' && program.main.includes(null)){ toast('빈칸(?)을 모두 채워요'); return false; }
  if(!program.main.length){ toast('블록을 먼저 넣어요! 🧩'); speak('블록을 먼저 넣어 주세요.'); return false; }
  if(countMain() > stage.maxMain){ toast(`블록이 너무 많아요. <b>${stage.maxMain}개</b> 이하로 줄여요`); return false; }
  if(program.main.includes('P') && !program.fn.length){ toast('파란 함수 블록을 썼는데 함수 줄이 비어 있어요'); return false; }
  return true;
}
function newRunWorld(){
  if(stage.random){ const st = stage.phases && game.phase === 2 ? Object.assign({}, stage, {gen:stage.gen2}) : stage; course = E.genCourse(st) || course; }
  world = stage.kind === 'predict' && stage.ask === 'start' ? E.makeWorld(stage) : E.makeWorld(stage, course);
  robot = {fx:world.x, fy:world.y, ang:ROT[world.d]}; crash = null; sensor = null; clearMarks();
  game.gen = E.runGen(program, world); game.last = null;
}
async function startRun(){
  if(!validateBeforeRun()) return;
  if(game.state === 'run') return;
  try{ actx && actx.resume(); }catch(e){}
  if(game.state !== 'step'){ if(stage.phases) game.phase = 1; newRunWorld(); }
  game.state = 'run'; game.stop = false; refreshControls(); updateHud();
  const t = triesOf(stage.id); t.run++; persist();
  while(!game.stop){
    const r = await nextStep(); if(r === 'end') break;
  }
}
async function nextStep(){
  const ev = game.gen.next();
  if(ev.done) return finishRun();
  const e = ev.value; game.last = e; const k = speedK();
  if(e.kind === 'act'){
    markPath(e.path); sensor = null;
    if(!e.res.ok){ crash = e.res.at; markPath(e.path, 'bad'); draw(); return finishRun(); }
    if(e.node === 'F'){ sfx.move(); const gotBefore = world.got; await animTo({fx:world.x, fy:world.y, ang:ROT[world.d]}, 380 * k); if(world.got > gotBefore){ sfx.item(); const cc = E.cell(world.x, world.y), it = ((course || stage).items || []).find(i => i.cell === cc); itemFx.push({cell:cc, icon:it ? it.icon : '✨', t0:performance.now()}); fxStart(); } }
    else { sfx.turn(); await animTo({fx:world.x, fy:world.y, ang:ROT[world.d]}, 300 * k); }
    updateHud();
  } else if(e.kind === 'if'){
    markPath(e.path); const [ax, ay] = E.ahead(world); sensor = {x:ax, y:ay, val:e.value};
    const b = document.querySelector(`[data-badge="${e.path.join('.')}"]`); if(b) b.textContent = e.value ? '✔ 맞아요' : '✘ 아니에요';
    draw(); await sleep(520 * k); sensor = null; draw();
  } else if(e.kind === 'until'){
    markPath(e.path); const b = document.querySelector(`[data-badge="${e.path.join('.')}"]`); if(b) b.textContent = e.done ? '도착! 끝' : e.count + '번째';
    await sleep(160 * k);
  } else if(e.kind === 'call'){ markPath(e.path); await sleep(260 * k); }
  else if(e.kind === 'limit' || e.kind === 'empty'){ return finishRun(); }
  return 'more';
}
async function stepOnce(){
  if(game.state === 'run') return;
  if(game.state !== 'step'){ if(!validateBeforeRun()) return; if(stage.phases) game.phase = 1; newRunWorld(); game.state = 'step'; const t = triesOf(stage.id); t.run++; persist(); refreshControls(); updateHud(); }
  $('#btnStep').disabled = true; await nextStep(); if(game.state === 'step') $('#btnStep').disabled = false;
}
function stopRun(){ game.stop = true; if(animRaf) cancelAnimationFrame(animRaf); if(game.state === 'run' || game.state === 'step') game.state = 'idle'; }
$('#btnRun').onclick = () => startRun();
$('#btnStep').onclick = () => stepOnce();
$('#btnReset').onclick = () => { stopRun(); if(stage.random) course = E.genCourse(stage) || course; game.phase = 1; resetWorld(); refreshControls(); };
$('#btnRun3').onclick = async () => {
  if(!validateBeforeRun()) return;
  game.batch = true;
  for(let i = 0; i < 3; i++){
    await startRun(); if(game.state !== 'done') break;
    if(i < 2){ toast(`🔥 ${streak}번 연속 성공! 새 길로 다시…`, 1400); await sleep(1300); game.state = 'idle'; game.gen = null; }
  }
  game.batch = false;
  if(game.state === 'done') showSuccess(game.lastStars, game.lastRules);
};

function finishRun(){
  const J = E.judge(world, game.last, stage);
  game.state = J.success ? 'done' : 'fail'; refreshControls(); updateHud();
  if(stage.kind === 'predict') return judgePredict(J) || 'end';
  if(J.success && stage.phases && game.phase === 1){
    sfx.ok(); toast('⚔️ 1페이즈 통과! 운석이 더 많아진 2페이즈 시작!', 2200); speak('1페이즈 통과! 2페이즈 시작!');
    game.phase = 2; setTimeout(() => { if(game.stop) return; newRunWorld(); game.state = 'run'; updateHud(); draw(); (async () => { while(!game.stop){ const r = await nextStep(); if(r === 'end') break; } })(); }, 1600);
    return 'end';
  }
  if(J.success) finishSuccess(J); else finishFail(J);
  return 'end';
}
const WHY = {edge:'맵 밖으로 나가려고 했어요! 🧱', obst:'장애물에 부딪혔어요! 💥', notgoal:'도착지(하늘색 네모)에 멈추지 않았어요', ways:'형광연두 네모를 순서대로 지나지 않았어요', dir:'도착은 했지만 <b>보는 방향</b>이 달라요 (하늘색 화살표 방향!)', items:'아직 다 모으지 못했어요', score:'점수가 모자라요', limit:'반복이 끝나지 않아요. 도착할 수 있는지 살펴봐요', empty:'빈 곳이 있어요'};
function finishFail(J){
  if(window.ENKO_NET) ENKO_NET.fail(); sfx.bad(); failRun++; streak = 0; game.failSinceOpen = (game.failSinceOpen || 0) + 1; const t = triesOf(stage.id); t.fail++; persist();
  if(stage.phases) game.phase = 1;
  const msg = WHY[J.why] || '다시 해 봐요!';
  toast('😮 ' + msg + (failRun >= 3 ? '<br>💡 힌트를 열어 볼까요?' : ''), 3200);
  speak(plain(msg));
  if(failRun >= 3 && !$('#tHint').classList.contains('on')) setTimeout(() => selectTab('tHint'), 800);
  updateHud(); draw();
}
const blockRule = () => stage.blocks.includes('P') || !!stage.preload; // '블록 O개 이하'는 함수·줄이기 미션에만
function finishSuccess(J){
  sfx.ok(); failRun = 0;
  const n = E.countBlocks(program), w = J.w, noHint = !save.hint[stage.pid], fails = game.failSinceOpen || 0, few = n <= stage.target;
  let R5;
  const s4 = blockRule() ? [`블록 ${stage.target}개 이하` + (few ? '' : ` (지금 ${n}개)`), few] : ['두 번 안에 성공', fails <= 1];
  if(stage.phases) R5 = [['1페이즈 · 2페이즈 모두 통과', true], ['💡 힌트 없이', noHint], ['실패 2번 이하', fails <= 2], ['두 번 안에 성공', fails <= 1], ['실패 없이 한 번에', fails === 0]];
  else if(stage.needScore){ const mid = Math.ceil((stage.needScore + stage.maxPts) / 2);
    R5 = [[`${stage.needScore}점 이상 (${w.score}점)`, true], [`${mid}점 이상`, w.score >= mid], ['💡 힌트 없이', noHint], [`최고 점수 ${stage.maxPts}점`, w.score >= stage.maxPts], ['두 번 안에 성공', fails <= 1]]; }
  else { const hasItems = w.totalItems > 0 && !stage.needAll, dir = stage.goal && stage.goal.dir;
    R5 = [['도착' + (stage.needAll ? ' (모두 모으기!)' : ''), true], [hasItems ? `${MAPS[stage.map].item.name} 모두 모으기 (${w.got}/${w.totalItems})` : dir ? '도착 방향까지 맞추기' : '도착 칸에 딱 멈추기', hasItems ? w.got >= w.totalItems : true],
      ['💡 힌트 없이', noHint], s4, ['첫 실행에 성공', fails === 0]]; }
  let stars = R5.filter(r => r[1]).length; const rules = R5.map(r => `${r[0]} ${r[1] ? '✔' : '✘'}`);
  if(save.peek[stage.pid] && stars > 3){ stars = 3; rules.push('🔑 정답을 본 문제라 별은 3개까지예요'); }
  const t = triesOf(stage.id); if(!t.first) t.first = t.run;
  game.lastStars = stars; game.lastRules = rules;
  if(game.batch) return;
  showSuccess(stars, rules);
}
function nextStageId(){ const stage = round.base; if(stage.event){ const l = STAGES.filter(s => s.event === stage.event); const i = l.indexOf(stage); return l[i + 1] ? l[i + 1].id : null; }
  const l = worldStages(stage.world), i = l.indexOf(stage); if(l[i + 1]) return l[i + 1].id; const nw = WORLDS[stage.world]; return nw ? worldStages(nw.no)[0].id : null; }
function showSuccess(stars, rules){
  const r = round, last = r.k >= r.order.length - 1, base = r.base;
  r.stars[r.k] = Math.max(r.stars[r.k] || 0, stars); if(window.ENKO_NET) ENKO_NET.report('stage', base.id + '#' + (stage.vi || 0), stars, game.failSinceOpen || 0);
  const sv = (save.solved[base.id] = save.solved[base.id] || []); if(!base.random){ if(!sv.includes(stage.vi)) sv.push(stage.vi); } else if(sv.length < 15) sv.push(sv.length);
  persist();
  if(!last){
    speak(stars === 5 ? '완벽해요! 별 다섯 개!' : '통과! 다음 문제로 가 볼까요?');
    showModal({title:`✅ 문제 ${r.k + 1}/${r.order.length} 통과!`, html:`<div class="bigstars">${starStr(stars)}</div><ul class="rules">${rules.map(x => `<li>• ${x}</li>`).join('')}</ul>`,
      buttons:[{text:'코드 다듬기'}, {text:`다음 문제 ${r.k + 2} ▶`, primary:true, onClick:() => setTimeout(() => { r.k++; loadProblem(); }, 30)}]});
    return;
  }
  const fin = Math.max(1, Math.round(r.stars.reduce((a, b) => a + b, 0) / r.order.length));
  const before = totalStars(); save.stars[base.id] = Math.max(save.stars[base.id] || 0, fin); persist();
  if(rankOf(totalStars())[2] !== rankOf(before)[2]) game.rankUp = rankOf(totalStars());
  const N = bankSize(base), solved = (save.solved[base.id] || []).length, nx = nextStageId();
  speak(fin === 5 ? '대단해요! 별 다섯 개!' : '스테이지 클리어! 잘했어요!');
  showModal({title:base.boss ? '👑 보스 클리어!' : '🎉 스테이지 클리어!', html:`<div class="bigstars">${starStr(fin)}</div>
    ${r.order.length > 1 ? `<div class="rsum">${r.stars.map((x, k) => `<span>문제 ${k + 1}<b>⭐${x}</b></span>`).join('')}</div><p class="howto" style="text-align:center">스테이지 별 = ${r.order.length}문제 별의 평균</p>` : `<ul class="rules">${rules.map(x => `<li>• ${x}</li>`).join('')}</ul>`}
    ${base.kind !== 'quiz' ? `<p style="text-align:center;font-weight:800">${solved >= N ? '🏅 이 스테이지의 문제 ' + N + '개를 모두 풀었어요!' : `푼 문제 ${solved}/${N} · 다시 하면 새 문제가 나와요`}</p>` : ''}
    ${game.rankUp ? `<p style="text-align:center;font-weight:900">${game.rankUp[1]} 새 칭호: ${game.rankUp[2]}!</p>` : ''}
    <div style="background:#f3f5fa;border-radius:12px;padding:10px;margin-top:8px"><b>🗣️ 생각해 보기</b><br>${esc(base.reflect || '')}
    <textarea id="refl" placeholder="내 생각을 적어 보세요 (적으면 바로 저장돼요)">${esc(save.reflect[base.id] || '')}</textarea></div>`,
    buttons:[{text:'🔁 새 문제로 다시', onClick:() => setTimeout(() => openStage(base.id), 30)}, ...(nx ? [{text:'다음 스테이지 ▶', primary:true, onClick:() => setTimeout(() => openStage(nx), 30)}] : [{text:base.event ? '월드로' : '스테이지 목록', primary:true, onClick:() => setTimeout(() => base.event ? show('worlds') : openWorld(base.world), 30)}])],
    onOpen:() => { const ta = $('#refl'); ta.oninput = () => { save.reflect[base.id] = ta.value; persist(); }; }});
  game.rankUp = null;
}
function judgePredict(J){
  const ans = stage.answerEnd;
  let ok;
  if(stage.ask === 'start') ok = predict.pick === ans.cell;
  else ok = predict.pick === ans.cell && (stage.ask !== 'enddir' || predict.dir === ans.dir);
  if(ok){
    const stars = missStars(predict.miss);
    const t = triesOf(stage.id); if(!t.first) t.first = t.run;
    game.lastStars = stars; sfx.ok();
    showSuccess(stars, [`예측이 맞았어요: ${ans.cell}${stage.ask === 'enddir' ? ' · ' + KO[ans.dir] : ''} ✔`, predict.miss ? `${predict.miss + 1}번째 예측에 맞혔어요` : '처음 예측에 바로 맞혔어요 ✔']);
  } else {
    if(window.ENKO_NET) ENKO_NET.fail(); predict.miss++; sfx.bad(); const t = triesOf(stage.id); t.fail++; persist();
    toast(`🤔 엔코는 <b>${stage.ask === 'start' ? '다른 곳에서 출발' : '다른 곳에 멈췄'}</b>어요. 한 블록씩 다시 따라가 봐요!`, 3200);
    setTimeout(() => { predict.pick = null; predict.dir = null; resetWorld(); renderPredictBox(); refreshControls(); }, 1800);
  }
  return 'end';
}

/* ================= 퀴즈 (월드 1) ================= */
function startQuiz(){ quiz = {type:stage.quiz, n:0, need:5, miss:0, hl:null, q:null}; nextQuiz(); }
function rndCell(){ return E.cell(Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)); }
function nextQuiz(){
  const D = ['N','E','S','W'];
  let q = {};
  if(quiz.type === 'where'){ let c; do c = rndCell(); while(c === 'A1' || (quiz.q && quiz.q.ans === c)); const [x, y] = E.pos(c);
    const sw = y < 6 && x < 6 ? E.cell(Math.min(5, y), Math.min(5, x)) : null; const opts = new Set([c]); if(sw && sw !== c) opts.add(sw);
    while(opts.size < 3) opts.add(E.cell(Math.max(0, Math.min(5, x + [-1,1,0,0][opts.size + Math.floor(Math.random() * 2)])), Math.max(0, Math.min(5, y + [0,0,-1,1][Math.floor(Math.random() * 4)]))));
    q = {ans:c, opts:[...opts].sort(() => Math.random() - .5), say:'엔코가 서 있는 칸의 좌표는?', dir:D[Math.floor(Math.random() * 4)]};
    world = {x, y, d:q.dir, items:{}, ways:[], wayIdx:0, path:[[x, y]], obst:new Set()}; robot = {fx:x, fy:y, ang:ROT[q.dir]}; }
  else if(quiz.type === 'tap'){ let c; do c = rndCell(); while(quiz.q && quiz.q.ans === c); q = {ans:c, say:`${c[0]}, ${c.slice(1)} 칸을 찾아 눌러 봐요!`}; world = null; robot = {fx:-9, fy:-9, ang:0}; }
  else { const x = 1 + Math.floor(Math.random() * 4), y = 1 + Math.floor(Math.random() * 4), d0 = D[Math.floor(Math.random() * 4)];
    const mode = quiz.n < 2 ? 0 : 1 + Math.floor(Math.random() * 2);
    const ans = mode === 0 ? d0 : E.turn(d0, mode === 1 ? 'R' : 'L');
    q = {ans, opts:D, mode, d0, say: mode === 0 ? '엔코는 어느 쪽을 보고 있을까요?' : `엔코가 ${mode === 1 ? '우회전' : '좌회전'}을 한 번 하면 어느 쪽을 볼까요?`};
    world = {x, y, d:d0, items:{}, ways:[], wayIdx:0, path:[[x, y]], obst:new Set()}; robot = {fx:x, fy:y, ang:ROT[d0]}; }
  quiz.q = q; quiz.hl = null; renderQuiz(); draw(); speak(q.say);
}
function renderQuiz(){
  const q = quiz.q, p = $('#quizPanel');
  const prog = `<div class="quiz-prog">${Array.from({length:quiz.need}, (_, i) => `<i class="${i < quiz.n ? 'done' : ''}"></i>`).join('')}</div>`;
  if(quiz.type === 'tap') p.innerHTML = `${prog}<div class="quiz-q">맵에서 <span class="big">${q.ans}</span> 칸을 눌러요!</div><p class="howto" style="text-align:center">알파벳 줄을 따라 내려가고, 숫자 줄을 따라 옆으로! 두 손가락이 만나는 칸이에요.</p>`;
  else if(quiz.type === 'where') p.innerHTML = `${prog}<div class="quiz-q">엔코가 서 있는 칸의 <span class="big">좌표</span>는?</div><div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${o}</button>`).join('')}</div>`;
  else p.innerHTML = `${prog}<div class="quiz-q">${q.mode === 0 ? '엔코는 <span class="big">어느 쪽</span>을 보고 있을까요?' : `엔코가 <span class="big">${q.mode === 1 ? '↱ 우회전' : '↰ 좌회전'}</span>을 한 번 하면?`}</div><div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${KO[o]}</button>`).join('')}</div>`;
  $$('#quizPanel [data-o]').forEach(b => b.onclick = () => answerQuiz(b.dataset.o, b));
}
async function answerQuiz(v, btn){
  const q = quiz.q;
  if(v === q.ans){
    sfx.ok(); if(btn) btn.classList.add('ok'); quiz.hl = quiz.type === 'tap' ? v : null; quiz.n++;
    if(quiz.type === 'dir' && q.mode){ await animTo({fx:robot.fx, fy:robot.fy, ang:ROT[q.ans]}, 400); }
    draw(); speak('맞았어요!');
    if(quiz.n >= quiz.need){ setTimeout(() => {
      const stars = missStars(quiz.miss); const t = triesOf(stage.id); t.run++; if(!t.first) t.first = 1;
      showSuccess(stars, [`${quiz.need}문제 모두 맞혔어요 ✔`, `틀린 횟수 ${quiz.miss}번 ${quiz.miss === 0 ? '— 완벽해요!' : ''}`]); }, 600); }
    else setTimeout(nextQuiz, 900);
  } else {
    if(window.ENKO_NET) ENKO_NET.fail(); sfx.bad(); quiz.miss++; if(btn) btn.classList.add('no');
    const t = triesOf(stage.id); t.fail++; persist();
    if(quiz.type === 'tap'){ quiz.hl = null; toast(`그 칸은 <b>${v}</b>예요. 다시 찾아봐요!`); }
    else toast('다시 생각해 봐요! 💪');
    speak('다시 생각해 봐요');
  }
  renderQuiz();
}

/* ================= 탭: 미션 · 알고리즘 글 · 힌트 ================= */
function selectTab(id){ $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === id)); $$('.tpane').forEach(p => p.classList.toggle('on', p.id === id)); }
$$('.tab').forEach(t => t.onclick = () => selectTab(t.dataset.tab));
function starRuleText(){
  if(stage.kind === 'quiz' || stage.kind === 'predict') return [stage.kind === 'quiz' ? '5문제 모두 맞히기' : '예측이 맞으면 성공', '틀린 횟수 4번 이하', '틀린 횟수 2번 이하', '틀린 횟수 1번 이하', '한 번도 안 틀리기'];
  if(stage.needScore) return [`${stage.needScore}점 이상`, `${Math.ceil((stage.needScore + stage.maxPts) / 2)}점 이상`, '💡 힌트 없이', `최고 점수 ${stage.maxPts}점`, '두 번 안에 성공'];
  if(stage.phases) return ['두 페이즈 모두 통과', '💡 힌트 없이', '실패 2번 이하', '두 번 안에 성공', '실패 없이 한 번에'];
  const hasItems = (stage.items || []).length && !stage.needAll;
  return ['도착하기', hasItems ? `${MAPS[stage.map].item.name} 모두 모으기` : stage.goal && stage.goal.dir ? '도착 방향까지 맞추기' : '도착 칸에 딱 멈추기', '💡 힌트 없이', blockRule() ? `블록 ${stage.target}개 이하` : '두 번 안에 성공', '첫 실행에 성공'];
}
function renderTabs(){
  const M = MAPS[stage.map];
  const leg = [['🟥','출발 · 노란 화살표 = 보는 방향'], ['🟦','도착지 · 화살표가 있으면 그 방향을 봐요'], ['🟩','꼭 지나가는 곳 (번호 순서)'], ['❌','지나갈 수 없어요']];
  if((stage.items || []).length) leg.push([(stage.items[0] || {}).icon || M.item.icon, stage.needScore ? '물고기 (숫자 = 점수)' : '모으는 아이템']);
  if(isNested()) leg.push(['🔁🤔', '앱 전용 블록 (나무로봇에는 없어요)']);
  $('#tMission').innerHTML = `<div style="font-size:1.08em">${stage.mission}</div>
    <div style="margin-top:10px"><b>⭐ 별 5개 얻는 방법</b>${round && round.order.length > 1 ? ` <span class="howto">(문제마다 별을 받고, ${round.order.length}문제 평균이 스테이지 별이 돼요)</span>` : ''}<ol class="starrule">${starRuleText().map(r => `<li>${r}</li>`).join('')}</ol></div>
    ${stage.kind === 'quiz' ? '' : `<div class="legend">${leg.map(l => `<span>${l[0]} ${l[1]}</span>`).join('')}</div>`}`;
  renderHints(); renderPseudo();
}
function pseudoLines(list, depth, num){
  let out = [];
  list.forEach((b, i) => { const pad = '   '.repeat(depth), n = num + (i + 1);
    if(b === null) out.push(pad + n + '  ? (빈칸)');
    else if(typeof b === 'string') out.push(pad + n + '  ' + (b === 'P' ? '함수 실행 → 함수 줄의 블록을 차례로' : BLK[b].name + (b === 'F' ? ' (앞으로 한 칸)' : b === 'L' ? ' (제자리에서 왼쪽으로)' : ' (제자리에서 오른쪽으로)')));
    else if(b.t === 'rep'){ out.push(pad + n + '  도착할 때까지 반복하기:'); out = out.concat(pseudoLines(b.body, depth + 1, n + '-')); }
    else { out.push(pad + n + '  만약 (' + plain(COND[b.c]).replace(/^\S+\s/, '') + ') 이면:'); out = out.concat(pseudoLines(b.then, depth + 1, n + '-')); out.push(pad + '   아니면:'); out = out.concat(pseudoLines(b.else, depth + 1, n + '-가')); }
  });
  return out;
}
function renderPseudo(){
  if(!stage || stage.kind === 'quiz'){ $('#tPseudo').innerHTML = '<p>퀴즈 스테이지에는 코드가 없어요.</p>'; return; }
  const lines = ['시작'].concat(pseudoLines(program.main, 0, ''));
  if(program.fn && program.fn.length) lines.push('', '[함수 줄]', ...pseudoLines(program.fn, 0, 'f'));
  lines.push('끝');
  $('#tPseudo').innerHTML = `<p class="howto">블록 코드를 글(알고리즘)로 바꿔 보여 줘요. 소리 내어 읽어 보세요.</p><div class="pseudo">${esc(lines.join('\n'))}</div>
    <p><button class="mini-btn" id="btnReadPseudo">🔊 엔코가 읽어 주기</button></p>`;
  $('#btnReadPseudo').onclick = () => speak(lines.join('. ').replace(/[-0-9f]+  /g, ''), true);
}
function renderHints(){
  const opened = save.hint[stage.pid] || 0;
  const hs = stage.hints || [];
  let h = `<p class="howto">힌트를 열면 ‘💡 힌트 없이’ 별을 받을 수 없어요. 하나씩 열어 봐요.</p>`;
  hs.forEach((t, i) => { if(i < opened) h += `<div class="hint-step"><b>힌트 ${i + 1}</b> · ${esc(t)}</div>`; });
  if(opened < hs.length) h += `<button class="mini-btn y" id="btnHint">💡 힌트 ${opened + 1} 보기</button> `;
  if(stage.debug) h += `<button class="mini-btn" id="btnReload">🐞 처음의 틀린 코드 다시 불러오기</button> `;
  if(stage.preload) h += `<button class="mini-btn" id="btnReload">✂️ 처음의 긴 코드 다시 불러오기</button> `;
  if(!classSet.hideAnswer && stage.kind !== 'quiz' && stage.kind !== 'predict'){
    h += `<div style="margin-top:12px"><button class="mini-btn" id="btnAns">🔑 정답 예시 보기</button> <span class="howto">정답을 보면 이 문제는 별 3개까지만 받아요.</span></div>`;
    if(save.peek[stage.pid] && stage.answer) h += `<div class="hint-step" style="background:#e9f7ef"><b>🔑 정답 예시</b> · ${esc(E.progText(stage.answer))}${blockRule() ? ` (블록 ${stage.target}개)` : ''}<br><button class="mini-btn" id="btnAnsLoad">내 코드에 넣어 보기</button></div>`;
  }
  $('#tHint').innerHTML = h;
  const bh = $('#btnHint'); if(bh) bh.onclick = () => { save.hint[stage.pid] = opened + 1; persist(); renderHints(); speak(hs[opened]); };
  const br = $('#btnReload'); if(br) br.onclick = () => { snapshot(); program = JSON.parse(JSON.stringify(stage.debug || stage.preload)); cursor = {arr:program.main, i:program.main.length}; resetWorld(); afterEdit(); };
  const ba = $('#btnAns'); if(ba) ba.onclick = () => showModal({title:'🔑 정답 예시를 볼까요?', html:'정답을 보면 이 문제는 <b>별 3개까지만</b> 받을 수 있어요. 먼저 힌트를 써 보는 건 어때요?', buttons:[{text:'안 볼래요'}, {text:'볼래요', primary:true, onClick:() => { save.peek[stage.pid] = 1; persist(); renderHints(); }}]});
  const bl = $('#btnAnsLoad'); if(bl) bl.onclick = () => { snapshot(); program = JSON.parse(JSON.stringify(stage.answer)); cursor = {arr:program.main, i:program.main.length}; resetWorld(); afterEdit(); };
}

/* ================= 크게 보기 · 나무로봇으로 해 보기 ================= */
$('#btnBig').onclick = () => { const on = !document.body.classList.contains('present'); document.body.classList.toggle('present', on); $('#btnBig').setAttribute('aria-pressed', on); setTimeout(draw, 50); };
function mapImage(o){ const cv = document.createElement('canvas'); cv.style.width = '520px'; cv.width = 520; cv.height = 520; document.body.appendChild(cv); cv.style.position = 'absolute'; cv.style.left = '-9999px';
  drawMap(cv, stage.map, o); const url = cv.toDataURL('image/png'); cv.remove(); return url; }
function boardHTML(p){ return `<div class="board qboard cub-q">${boardGridHTML(p, {locked:true, prefix:'x', useFn:stage.blocks.includes('P') || !!(p.fn && p.fn.length), maxMain:stage.maxMain})}</div>`; }
$('#btnCubetto').onclick = () => {
  const c = course || stage, img = mapImage({stage, course, robot:{fx:E.pos(c.start)[0], fy:E.pos(c.start)[1], ang:ROT[c.dir]}});
  const mine = program.main.length ? program : null;
  showModal({title:'🧩 실제 나무로봇으로 해 보기', html:`<div class="cub-card"><img src="${img}" alt="미션 맵">
    <div><div class="cub-step">① 나무로봇을 <b>${c.start}</b> 칸에 놓고, 얼굴이 <b>${KO[c.dir]} ${ARW[c.dir]}</b>을 보게 해요.</div>
    ${(c.ways || []).length ? `<div class="cub-step">② 꼭 지나갈 곳: ${c.ways.map((w, i) => (i + 1) + ') ' + w).join(' · ')}</div>` : ''}
    ${c.goal ? `<div class="cub-step">③ 도착: <b>${c.goal.cell}</b>${c.goal.dir ? ' · ' + KO[c.goal.dir] + '을 보고 멈춰요' : ''}</div>` : ''}
    <div class="cub-step">④ ${mine ? '내 코드대로 보드에 블록을 끼워요.' : '보드에 블록을 끼워 코드를 만들어요.'}</div>
    ${boardHTML(mine || {main:[], fn:[]})}
    <div class="howto" style="margin-top:6px">${MAPS[stage.map].name} 위에서 해요. 장애물 칸에는 ❌ 카드를 올려 두세요.</div></div></div>`,
    buttons:[{text:'⛶ 전체 보기', onClick:() => { const on = !document.querySelector('.mbox').classList.contains('full'); document.querySelector('.mbox').classList.toggle('full', on); try{ if(on) document.documentElement.requestFullscreen(); else if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} return false; }}, {text:'🖨️ 미션 카드 인쇄', onClick:() => { printCard(img, c, mine); return false; }}, {text:'💾 카드 그림 저장', onClick:() => { saveCard(img, c, mine); return false; }}, {text:'닫기', primary:true}]});
};
/* 미션 카드: 그림(PNG) 한 장으로 만들어 새 창에서 인쇄하거나 저장한다 (미리보기 창에서도 동작하도록) */
function cardPNG(img, c, mine){
  return new Promise(res => { const im = new Image(); im.onload = () => {
    const W = 1000, H = 1400, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#141b3d'; x.lineWidth = 8; rr(x, 20, 20, W - 40, H - 40, 30); x.stroke();
    x.fillStyle = '#141b3d'; x.textBaseline = 'top'; x.font = '900 44px "Malgun Gothic",sans-serif'; x.fillText('🧩 ' + stage.title, 60, 60);
    x.font = '600 26px "Malgun Gothic",sans-serif'; x.fillStyle = '#5a6480'; x.fillText(`${MAPS[stage.map].name} · ${stage.id} · ENK EDU 엔코의 코딩 어드벤처`, 60, 118);
    const wrap = (t, y, size, max = W - 120) => { x.font = `600 ${size}px "Malgun Gothic",sans-serif`; x.fillStyle = '#1f2a44'; let line = ''; for(const ch of t){ if(x.measureText(line + ch).width > max){ x.fillText(line, 60, y); y += size * 1.4; line = ''; } line += ch; } if(line){ x.fillText(line, 60, y); y += size * 1.4; } return y; };
    let y = wrap(plain(stage.mission), 170, 28);
    const mw = 620; x.drawImage(im, (W - mw) / 2, y + 10, mw, mw); y += mw + 30;
    y = wrap(`출발 ${c.start} · ${KO[c.dir]}을 보고 출발${(c.ways || []).length ? ' · 지나갈 곳 ' + c.ways.map((w, i) => (i + 1) + ') ' + w).join(' ') : ''}${c.goal ? ' · 도착 ' + c.goal.cell + (c.goal.dir ? ' (' + KO[c.goal.dir] + '을 봐요)' : '') : ''}`, y, 28);
    y = wrap(`이름: ______________`, y + 6, 28);
    // 보드 (S자 16칸, 함수 줄 4칸)
    const cell = 92, gap = 20, ox = (W - (cell * 4 + gap * 3)) / 2, prog = mine || {main:[], fn:[]}, col = {F:'#43b97f', L:'#f2b705', R:'#e5533d', P:'#3d7be0'}, nm = {F:'전진', L:'좌회전', R:'우회전', P:'함수'};
    const slot = (i, k, yy) => { const r = Math.floor(i / 4), cc = r % 2 === 0 ? i % 4 : 3 - i % 4, bx = ox + cc * (cell + gap), by = yy + r * (cell * .7 + 14);
      x.fillStyle = k ? col[k] : '#fff8e6'; x.strokeStyle = '#c9a66b'; x.lineWidth = 3; rr(x, bx, by, cell, cell * .7, 12); x.fill(); x.stroke();
      x.fillStyle = k ? '#fff' : '#b39a6b'; x.font = `900 ${k ? 26 : 22}px "Malgun Gothic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k ? nm[k] : i + 1, bx + cell / 2, by + cell * .35); x.textAlign = 'left'; x.textBaseline = 'top'; };
    for(let i = 0; i < Math.min(16, stage.maxMain); i++) slot(i, prog.main[i], y + 14);
    if(stage.blocks.includes('P')) for(let i = 0; i < 4; i++){ const bx = ox + i * (cell + gap), by = y + 14 + 3 * (cell * .7 + 14); x.fillStyle = prog.fn[i] ? col[prog.fn[i]] : '#e8f0ff'; x.strokeStyle = '#3d7be0'; x.lineWidth = 3; rr(x, bx, by, cell, cell * .7, 12); x.fill(); x.stroke();
      if(prog.fn[i]){ x.fillStyle = '#fff'; x.font = '900 26px "Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm[prog.fn[i]], bx + cell / 2, by + cell * .35); x.textAlign = 'left'; x.textBaseline = 'top'; } }
    res(cv.toDataURL('image/png')); }; im.src = img; });
}
async function printCard(img, c, mine){
  const png = await cardPNG(img, c, mine);
  let w = null;
  try{ const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>미션 카드 - ${esc(stage.title)}</title><style>@page{size:A4;margin:10mm}body{margin:0;text-align:center}img{width:100%;max-width:190mm}</style></head><body><img src="${png}" onload="setTimeout(function(){window.print()},300)"></body></html>`;
    w = window.open(URL.createObjectURL(new Blob([html], {type:'text/html'})), '_blank'); }catch(e){ w = null; }
  if(!w){ $('#printArea').innerHTML = `<div class="pcard"><img src="${png}" style="width:100%"></div>`; try{ window.print(); }catch(e){}
    toast('인쇄 창이 안 열리면 <b>💾 카드 그림 저장</b>으로 저장해서 인쇄해요', 4200); }
}
async function saveCard(img, c, mine){ const png = await cardPNG(img, c, mine); const a = document.createElement('a'); a.href = png; a.download = `미션카드_${stage.id}.png`; document.body.appendChild(a); a.click(); a.remove(); toast('💾 카드 그림을 저장했어요'); }
/* ================= 보기 설정 ================= */
function applyView(){ const b = document.body.classList; b.toggle('big', !!view.big); b.toggle('contrast', !!view.contrast); b.toggle('dev-tablet', view.device === 'tablet'); b.toggle('dev-pc', view.device === 'pc');
  const d = $('#btnDevice'); if(d) d.textContent = view.device === 'tablet' ? '📱 태블릿 모드' : view.device === 'pc' ? '💻 노트북·PC 모드' : '🖥️ 화면 모드';
  window.dispatchEvent(new Event('resize')); }
/* 기기 모드: 처음 시작할 때 고르고, 첫 화면 위쪽 버튼으로 언제든 바꾼다 */
function pickDevice(first){
  let el = $('#devPick'); if(el) el.remove(); el = document.createElement('div'); el.id = 'devPick';
  el.innerHTML = `<div class="dp-box"><img src="assets/enko.png" alt="" class="dp-enko"><h2>어떤 기기로 할까요?</h2><p>기기에 맞게 글자·버튼 크기와 화면 배치를 맞춰 줘요.${first ? '' : ' (지금: ' + (view.device === 'tablet' ? '태블릿' : '노트북·PC') + ')'}</p>
    <div class="dp-row"><button data-d="tablet"><span>📱</span><b>태블릿</b><small>손가락으로 눌러요<br>큰 버튼 · 큰 글씨 · 가로/세로 자동</small></button>
    <button data-d="pc"><span>💻</span><b>노트북 · PC</b><small>마우스와 키보드로 해요<br>한 화면에 맵과 코드가 나란히</small></button></div>
    <p class="dp-tip">나중에 첫 화면 위쪽 버튼에서 바꿀 수 있어요.</p>${first ? '' : '<button class="dp-x">닫기</button>'}</div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-d]').forEach(b => { if(b.dataset.d === view.device) b.classList.add('on'); b.onclick = () => { sfx.pick(); view.device = b.dataset.d; writeJSON(VIEW_KEY, view); applyView(); el.remove(); renderHome(); toast(view.device === 'tablet' ? '📱 태블릿 모드로 맞췄어요' : '💻 노트북·PC 모드로 맞췄어요'); }; });
  const x = el.querySelector('.dp-x'); if(x) x.onclick = () => el.remove();
}
$('#btnView').onclick = () => { showModal({title:'🔍 보기 설정', html:`<label class="set-row"><input type="checkbox" id="vBig"${view.big ? ' checked' : ''}> 🔠 큰 글씨</label>
  <label class="set-row"><input type="checkbox" id="vCon"${view.contrast ? ' checked' : ''}> 🌓 또렷하게(고대비)</label>
  <label class="set-row"><input type="checkbox" id="vVoice"${view.voice ? ' checked' : ''}> 🔊 엔코 목소리로 읽어 주기</label>`,
  onOpen:() => { const s = () => { view.big = $('#vBig').checked; view.contrast = $('#vCon').checked; view.voice = $('#vVoice').checked; writeJSON(VIEW_KEY, view); applyView(); renderHome(); };
    ['#vBig','#vCon','#vVoice'].forEach(k => $(k).onchange = s); }}); };
applyView();

/* 설치(PWA) */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('#btnInstall').hidden = false; });
$('#btnInstall').onclick = async () => { if(!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#btnInstall').hidden = true; };
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
renderHome();
{ const dv = new URLSearchParams(location.search).get('dev'); if(dv === 'pc' || dv === 'tablet'){ view.device = dv; writeJSON(VIEW_KEY, view); }
  $('#btnDevice').onclick = () => pickDevice(false); applyView(); window.ENKO_AFTER_KEY = () => { if(!view.device) pickDevice(true); }; window.ENKO_BOOT = () => { if(!window.ENKO_NEEDS_KEY && !view.device) pickDevice(true); }; }
