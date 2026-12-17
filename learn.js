'use strict';
/* =========================================================
   🏫 배움터 — 월드에 들어가기 전에 배우는 두 코너
   v3.1: 코너 4개 × (10 + 👑) — 💻 코딩이란? · 🧭 알고리즘이란? · 🧶 패턴이란? · 📍 좌표란?
   코너마다 엔코의 설명(시연 애니메이션 + 그림 카드 + 목소리) → 따라 해 보기 → 활동
   - 각 활동은 문제(q)를 차례로 만든다. q.t 가 화면 종류.
   - 별: 틀린 횟수로 정해요 (기본: 0번 ⭐3 · 2번 이하 ⭐2 · 그 밖 ⭐1)
   - 기록은 save.stars['L-A1'] 처럼 저장해요.
   ========================================================= */
const LMAPS = ['base', 'sea', 'city', 'egypt', 'space'];
let RNG = Math.random;
const rnd = n => Math.floor(RNG() * n);
function seeded(seed){ let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function withSeed(seed, fn){ const old = RNG; RNG = seeded(seed); try{ return fn(); } finally { RNG = old; } }
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cellOk = (x, y) => x >= 0 && y >= 0 && x < 6 && y < 6;
const C4 = [[0,-1,'N'],[1,0,'E'],[0,1,'S'],[-1,0,'W']];
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

/* ---------- 길 찾기 도우미 ---------- */
function bfsDist(start, goal, block){
  const [sx, sy] = E.pos(start), q = [[sx, sy]], d = {[start]:0};
  while(q.length){ const [x, y] = q.shift(), c = E.cell(x, y); if(c === goal) return d[c];
    for(const [dx, dy] of C4){ const nx = x + dx, ny = y + dy; if(!cellOk(nx, ny)) continue; const n = E.cell(nx, ny);
      if(block.has(n) || n in d) continue; d[n] = d[c] + 1; q.push([nx, ny]); } }
  return -1;
}
function shortestPath(start, goal, block){
  const [sx, sy] = E.pos(start), q = [[sx, sy]], prev = {[start]:null};
  while(q.length){ const [x, y] = q.shift(), c = E.cell(x, y); if(c === goal) break;
    for(const [dx, dy] of shuffle(C4)){ const nx = x + dx, ny = y + dy; if(!cellOk(nx, ny)) continue; const n = E.cell(nx, ny);
      if(block.has(n) || n in prev) continue; prev[n] = c; q.push([nx, ny]); } }
  if(!(goal in prev)) return null; const p = []; for(let c = goal; c; c = prev[c]) p.unshift(c); return p;
}
/* 길이가 정확히 len(칸 이동 수)인 단순 경로를 무작위로 찾는다 */
function pathOfLen(start, goal, block, len, tries = 400){
  for(let t = 0; t < tries; t++){
    const seen = new Set([start]), p = [start]; let ok = false;
    const rec = () => { if(p.length - 1 === len) return p[p.length - 1] === goal;
      const [x, y] = E.pos(p[p.length - 1]);
      for(const [dx, dy] of shuffle(C4)){ const nx = x + dx, ny = y + dy; if(!cellOk(nx, ny)) continue; const n = E.cell(nx, ny);
        if(block.has(n) || seen.has(n)) continue; if(n === goal && p.length !== len) continue;
        const left = len - p.length; const md = Math.abs(nx - E.pos(goal)[0]) + Math.abs(ny - E.pos(goal)[1]); if(md > left || (left - md) % 2) continue;
        seen.add(n); p.push(n); if(rec()) return true; p.pop(); seen.delete(n); }
      return false; };
    ok = rec(); if(ok) return p.slice();
  }
  return null;
}
function countPaths(start, goal, block, maxLen, cap = 50){
  let n = 0; const seen = new Set([start]);
  const rec = (c, l) => { if(n >= cap) return; if(c === goal){ n++; return; } if(l >= maxLen) return; const [x, y] = E.pos(c);
    for(const [dx, dy] of C4){ const nx = x + dx, ny = y + dy; if(!cellOk(nx, ny)) continue; const m = E.cell(nx, ny); if(block.has(m) || seen.has(m)) continue;
      seen.add(m); rec(m, l + 1); seen.delete(m); } };
  rec(start, 0); return n;
}
/* 길 → 나무로봇 명령 */
function pathToCode(path, d0){
  const code = []; let d = d0;
  for(let i = 1; i < path.length; i++){
    const [x0, y0] = E.pos(path[i - 1]), [x1, y1] = E.pos(path[i]); const nd = C4.find(v => v[0] === x1 - x0 && v[1] === y1 - y0)[2];
    if(nd !== d){ if(E.turn(d, 'R') === nd) code.push('R'); else if(E.turn(d, 'L') === nd) code.push('L'); else code.push('L', 'L'); d = nd; }
    code.push('F'); }
  return code;
}
/* 코드를 실행했을 때 지나는 칸 (맵 밖이면 'X') */
function trace(code, start, d){ let [x, y] = E.pos(start); const out = [start];
  for(const k of code){ if(k === 'F'){ const v = E.DV[d]; x += v[0]; y += v[1]; out.push(cellOk(x, y) ? E.cell(x, y) : 'X'); if(!cellOk(x, y)) break; } else d = E.turn(d, k); }
  return out.concat(d); }
/* 무작위 길 퍼즐 (출발·도착·장애물) */
function makeCourse(mapKey, o = {}){
  const theme = MAPS[mapKey].themeObst || [];
  for(let t = 0; t < 400; t++){
    const s = E.cell(rnd(6), rnd(6)), g = E.cell(rnd(6), rnd(6)); if(s === g || theme.includes(s) || theme.includes(g)) continue;
    const [sx, sy] = E.pos(s), [gx, gy] = E.pos(g), md = Math.abs(sx - gx) + Math.abs(sy - gy);
    if(md < (o.minD || 4) || md > (o.maxD || 7)) continue;
    const obst = []; const want = o.obst ?? (2 + rnd(3));
    while(obst.length < want){ const c = E.cell(rnd(6), rnd(6)); if(c !== s && c !== g && !theme.includes(c) && !obst.includes(c)) obst.push(c); }
    const block = new Set([...theme, ...obst]); const d = bfsDist(s, g, block); if(d < 0) continue;
    if(o.check && !o.check(s, g, block, d)) continue;
    return {start:s, goal:g, obst, block, dist:d};
  }
  return null;
}

/* ---------- 데이터 ---------- */
const OX_CODING = [
  {e:'🤖', text:'로봇은 사람이 알려 준 <b>명령</b>대로 움직여요.', ans:true, why:'맞아요! 로봇은 스스로 생각하지 않고 명령을 따라요.'},
  {e:'📜', text:'명령을 <b>순서대로</b> 적은 것을 <b>코드</b>라고 해요.', ans:true, why:'맞아요! 그래서 코딩은 순서가 아주 중요해요.'},
  {e:'🔀', text:'명령의 순서를 바꿔도 결과는 언제나 똑같아요.', ans:false, why:'아니에요! 순서가 바뀌면 엔코가 다른 곳에 가요.'},
  {e:'🧭', text:'<b>알고리즘</b>은 문제를 푸는 <b>방법과 순서</b>예요.', ans:true, why:'맞아요! 길을 찾는 방법도 알고리즘이에요.'},
  {e:'🐞', text:'코드에서 틀린 곳을 <b>버그</b>라고 해요.', ans:true, why:'맞아요! 버그를 찾아 고치는 것을 디버깅이라고 해요.'},
  {e:'🗺️', text:'목적지까지 가는 길은 언제나 딱 하나뿐이에요.', ans:false, why:'아니에요! 길은 여러 개일 수 있어요. 그중 짧은 길을 고르면 좋아요.'},
  {e:'🧩', text:'나무로봇은 보드에 꽂은 블록 순서대로 움직여요.', ans:true, why:'맞아요! 앱의 코드 판도 나무로봇 보드와 똑같아요.'},
];
const ORDER_TEETH = [
  [['🪥','칫솔에 치약 짜기'],['😁','이 닦기'],['💧','물로 입 헹구기'],['🧼','칫솔 씻어 두기']],
  [['🧴','치약 뚜껑 열기'],['🪥','칫솔에 치약 짜기'],['😁','위아래 이 닦기'],['💧','물로 입 헹구기'],['🧼','칫솔 씻어 두기']],
  [['🙌','손 씻기'],['🧴','치약 뚜껑 열기'],['🪥','칫솔에 치약 짜기'],['😁','이 닦기'],['💧','물로 입 헹구기'],['🧼','칫솔 씻어 꽂아 두기']],
];
const ORDER_SAND = [
  [['🍞','빵 한 장 놓기'],['🧈','빵에 버터 바르기'],['🥬','채소 올리기'],['🍞','빵으로 덮기']],
  [['🙌','손 씻기'],['🍞','빵 한 장 놓기'],['🍓','잼 바르기'],['🍞','빵으로 덮기'],['🔪','반으로 자르기']],
  [['🙌','손 씻기'],['🔥','빵 굽기'],['🧈','버터 바르기'],['🍳','달걀프라이 올리기'],['🍞','빵으로 덮기'],['🍽️','접시에 담기']],
];
const BUGS = [
  {title:'손 씻기', steps:[['💧','손에 물 묻히기'],['🧼','비누 거품 내기'],['🍫','초콜릿 먹기'],['💦','물로 헹구기'],['🧻','수건으로 닦기']], bug:2, fix:['🫧','손가락 사이 문지르기']},
  {title:'그림 그리기', steps:[['📄','종이 꺼내기'],['✏️','연필로 그리기'],['🗑️','종이 버리기'],['🖍️','색칠하기'],['🖼️','벽에 붙이기']], bug:2, fix:['👀','그림 살펴보기']},
  {title:'씨앗 키우기', steps:[['🪴','화분에 흙 담기'],['🌰','씨앗 심기'],['🔥','불 붙이기'],['💧','물 주기'],['🌱','싹이 나요']], bug:2, fix:['☀️','햇빛 비춰 주기']},
  {title:'잠자기', steps:[['🛁','씻기'],['👕','잠옷 입기'],['⚽','공 차러 나가기'],['📖','동화책 읽기'],['😴','잠자기']], bug:2, fix:['🪥','양치하기']},
  {title:'학교 가기', steps:[['⏰','일어나기'],['🍚','아침 먹기'],['🛌','다시 눕기'],['🎒','가방 메기'],['🏫','학교 가기']], bug:2, fix:['👟','신발 신기']},
  {title:'우산 쓰기', steps:[['🌧️','비가 와요'],['☂️','우산 꺼내기'],['🌂','우산 접기'],['🚶','걸어가기'],['🏠','집에 도착']], bug:2, fix:['☔','우산 펴기']},
  {title:'라면 먹기 준비', steps:[['🥣','그릇 꺼내기'],['🥢','젓가락 놓기'],['🧦','양말 넣기'],['🍜','라면 담기'],['😋','맛있게 먹기']], bug:2, fix:['🥄','숟가락 놓기']},
];
const IFS = [
  {e:'🌧️', text:'<b>만약</b> 비가 오면?', opts:['☂️ 우산을 써요','🕶️ 선글라스를 써요','🩳 반바지만 입어요'], ans:0},
  {e:'🚦', text:'<b>만약</b> 신호등이 빨간불이면?', opts:['✋ 멈춰서 기다려요','🏃 뛰어서 건너요','💃 춤을 춰요'], ans:0},
  {e:'🥵', text:'<b>만약</b> 너무 더우면?', opts:['🧣 목도리를 해요','🧊 시원한 물을 마셔요','🧤 장갑을 껴요'], ans:1},
  {e:'🌙', text:'<b>만약</b> 방이 깜깜하면?', opts:['🕶️ 선글라스를 써요','💡 불을 켜요','🎵 노래를 불러요'], ans:1},
  {e:'🤧', text:'<b>만약</b> 재채기가 나오면?', opts:['🙊 그냥 해요','💪 팔꿈치로 가려요','🏃 도망가요'], ans:1},
  {e:'⚽🔴', text:'규칙: 빨간 공은 🧺 바구니, 파란 공은 📦 상자에 넣어요.<br><b>🔵 파란 공</b>은 어디에?', opts:['🧺 바구니','📦 상자','🗑️ 쓰레기통'], ans:1},
  {e:'🪨', text:'규칙: <b>만약</b> 앞이 막혀 있으면 ↰ 좌회전, 아니면 ⬆ 전진.<br>엔코 앞에 <b>바위</b>가 있어요!', opts:['전진','좌회전','우회전'], ans:1},
  {e:'🛣️', text:'규칙: <b>만약</b> 앞이 막혀 있으면 ↰ 좌회전, 아니면 ⬆ 전진.<br>엔코 앞이 <b>뻥 뚫려</b> 있어요!', opts:['전진','좌회전','우회전'], ans:0},
  {e:'🍎', text:'규칙: <b>만약</b> 칸에 사과가 있으면 줍고, 없으면 지나가요.<br>이 칸에 <b>사과가 있어요!</b>', opts:['🧺 사과를 주워요','🚶 그냥 지나가요','😴 잠을 자요'], ans:0},
];
const PAT_SETS = [['🍎','🍌','🍇','🍓'],['🔴','🟡','🔵','🟢'],['🍪','🧁','🍩','🍰'],['🐶','🐱','🐰','🐻'],['⭐','🌙','☀️','☁️'],['🟥','🟨','🟦','🟩']];
const PAT_UNITS = [[0,1],[0,1,2],[0,0,1],[0,1,1],[0,1,2,1],[0,0,1,1]];
const COLORS = [['#ff6b5a','빨강'],['#ffd23f','노랑'],['#4d9cf0','파랑']];
const REGION = ['AABBBC','AABBCC','DDEECC','DDEEFF','GGEHFF','GGHHHF'];
const ITEMS_E = ['🍎','🍌','🍇','🍓','🧸','⚽','🎈','🍩','🦆','🐟'];

/* ---------- 문제 만들기 ---------- */
function qBug(b, watch){ const steps = b.steps.slice(), odd = steps.splice(b.bug, 1)[0], pos = 1 + rnd(steps.length); steps.splice(pos, 0, odd);
  const right = b.steps.filter((_, k) => k !== b.bug); const story = right.slice(); story.splice(pos, 0, b.fix);
  return Object.assign({t:'bug', title:b.title, steps, bug:pos, fix:b.fix}, watch ? {watch:true, watchSteps:story, say:`먼저 ${b.title} 이야기를 영상으로 봐요!`} : {}); }
function qOrder(steps, title){ return {t:'order', title, steps, deck:shuffle(steps.map((s, i) => i)), placed:[]}; }
function qDraw(i, three){
  const mk = LMAPS[i % 5];
  const c = makeCourse(mk, {minD:three ? 3 : 4, maxD:three ? 5 : 7, obst:three ? 2 + rnd(2) : 3 + rnd(3),
    check:three ? (s, g, b, d) => countPaths(s, g, b, d + 2) >= 4 : null});
  return {t:'draw', map:mk, ...c, path:[c.start], need:three ? 3 : 1, found:[], three};
}
function qPick(i, n = 3){
  for(let t = 0; t < 200; t++){
    const mk = LMAPS[i % 5], c = makeCourse(mk, {minD:3, maxD:5, obst:2 + rnd(2)}); if(!c) continue;
    const p0 = shortestPath(c.start, c.goal, c.block), p1 = pathOfLen(c.start, c.goal, c.block, c.dist + 2), p2 = pathOfLen(c.start, c.goal, c.block, c.dist + 4);
    if(!p0 || !p1 || !p2) continue;
    const ps = shuffle([p0, p1, p2].slice(0, n));
    return {t:'pick', map:mk, ...c, paths:ps, ans:ps.indexOf(p0)};
  }
}
/* 정답 코드 하나 + 헷갈리는 코드 2개 (결과가 다른 것만) */
function codeOpts(code, start, d0){
  const swap = code.map(k => k === 'L' ? 'R' : k === 'R' ? 'L' : k);
  const ti = code.findIndex(k => k !== 'F'); const swap1 = code.slice(); if(ti >= 0) swap1[ti] = swap1[ti] === 'L' ? 'R' : 'L';
  const fi = code.lastIndexOf('F'); const less = code.slice(); less.splice(fi, 1); const more = code.slice(); more.splice(fi, 0, 'F');
  const fl = code.indexOf('F'); const early = code.slice(); if(ti > fl && ti >= 0){ early.splice(fl, 1); early.splice(ti, 0, 'F'); }
  const right = trace(code, start, d0).join();
  const wrong = shuffle([swap, swap1, less, more, early]).map(a => a.join('')).filter((x, k, arr) => x && x !== code.join('') && arr.indexOf(x) === k && trace([...x], start, d0).join() !== right);
  if(wrong.length < 2) return null;
  const opts = shuffle([code.join(''), wrong[0], wrong[1]]); return {opts, ans:opts.indexOf(code.join(''))};
}
function qCode(i){
  for(let t = 0; t < 300; t++){
    const mk = LMAPS[i % 5], c = makeCourse(mk, {minD:2 + Math.min(3, i), maxD:3 + Math.min(3, i), obst:1 + rnd(3)}); if(!c) continue;
    const p = shortestPath(c.start, c.goal, c.block); const d0 = pick(['N','E','S','W']); const code = pathToCode(p, d0);
    const turns = code.filter(k => k !== 'F').length; if(turns > 2 || turns < (i ? 1 : 0)) continue;
    const o = codeOpts(code, c.start, d0); if(!o) continue;
    return {t:'code', map:mk, ...c, path:p, dir:d0, ...o};
  }
}
function qPattern(i){
  const set = PAT_SETS[rnd(PAT_SETS.length)], unit = PAT_UNITS[Math.min(PAT_UNITS.length - 1, i + rnd(2))];
  const len = Math.max(6, unit.length * 2 + 2), seq = Array.from({length:len}, (_, k) => set[unit[k % unit.length]]);
  const hole = i === 0 ? len - 1 : unit.length + rnd(len - unit.length);
  const ans = seq[hole]; const opts = shuffle([...new Set([ans, ...shuffle(set.filter(x => x !== ans)).slice(0, 2)])]);
  return {t:'pattern', seq, hole, opts, ans:opts.indexOf(ans)};
}
function qColor(lv){
  if(lv === 0) return {t:'color', lv, w:3, h:3, k:2, fixed:{}, cells:{}};
  if(lv === 1){ const p = rnd(2), fx = {}; [[0,0],[3,1],[1,3],[2,2]].forEach(([x, y]) => fx[x + ',' + y] = (x + y + p) % 2); return {t:'color', lv, w:4, h:4, k:2, fixed:fx, cells:{...fx}}; }
  if(lv === 2) return {t:'color', lv, w:6, h:6, k:3, region:REGION, fixed:{}, cells:{}};
  // 6×6 나무로봇 맵 · 3색: 무작위 정답 하나에서 몇 칸을 미리 칠해 둔다
  const sol = {}; const rec = i => { if(i === 36) return true; const x = i % 6, y = Math.floor(i / 6);
    for(const v of shuffle([0,1,2])){ if((x && sol[(x - 1) + ',' + y] === v) || (y && sol[x + ',' + (y - 1)] === v)) continue; sol[x + ',' + y] = v; if(rec(i + 1)) return true; } delete sol[x + ',' + y]; return false; };
  rec(0); const fx = {}; shuffle(Object.keys(sol)).slice(0, 9).forEach(k => fx[k] = sol[k]);
  return {t:'color', lv, w:6, h:6, k:3, map:'base', fixed:fx, cells:{...fx}};
}
function qWhere(map, noName){ const c = E.cell(rnd(6), rnd(6)); const [x, y] = E.pos(c);
  const o = new Set([c]); if(x !== y) o.add(E.cell(y, x)); while(o.size < 3){ const nx = Math.max(0, Math.min(5, x + pick([-1, 0, 1]))), ny = Math.max(0, Math.min(5, y + pick([-1, 0, 1]))); o.add(E.cell(nx, ny)); }
  return {t:'where', map, cell:c, opts:shuffle([...o]), say:'엔코가 서 있는 칸의 좌표는?'}; }
function qTap(map){ const c = E.cell(rnd(6), rnd(6)); return {t:'tap', map, cell:c, say:`${c[0]}, ${c.slice(1)} 칸을 찾아 눌러요!`}; }
function namedTiles(mk){ const out = []; for(let y = 0; y < 6; y++) for(let x = 0; x < 6; x++){ const c = E.cell(x, y), t = tileOf(mk, c); if(t.emoji && t.name && !/칸$/.test(t.name)) out.push({c, ...t}); } return out; }
function qPlace(map){ const ts = namedTiles(map); const names = {}; ts.forEach(t => names[t.name] = (names[t.name] || 0) + 1);
  const t = pick(ts.filter(t => names[t.name] === 1)); const [x, y] = E.pos(t.c);
  const o = new Set([t.c]); if(x !== y) o.add(E.cell(y, x)); while(o.size < 3) o.add(E.cell(rnd(6), rnd(6)));
  return {t:'where', map, cell:t.c, opts:shuffle([...o]), place:t, say:`${josa(t.name, '은', '는')} 어느 칸에 있을까요?`}; }

function qRel(){
  for(;;){ const ts = namedTiles('sea'); const t = pick(ts); const [x, y] = E.pos(t.c); const dx = pick([-2, -1, 1, 2]), dy = pick([-2, -1, 1, 2]);
    if(!cellOk(x + dx, y + dy)) continue; const ans = E.cell(x + dx, y + dy);
    const o = new Set([ans]); if(cellOk(x - dx, y + dy)) o.add(E.cell(x - dx, y + dy)); if(cellOk(x + dx, y - dy)) o.add(E.cell(x + dx, y - dy)); while(o.size < 3) o.add(E.cell(rnd(6), rnd(6)));
    const ew = (dx > 0 ? '동쪽(→)' : '서쪽(←)') + '으로 ' + Math.abs(dx) + '칸', ns = (dy > 0 ? '남쪽(↓)' : '북쪽(↑)') + '으로 ' + Math.abs(dy) + '칸';
    return {t:'rel', map:'sea', from:t, cell:ans, opts:shuffle([...o]), text:`${t.emoji} <b>${t.name}(${t.c})</b>에서 <b>${ew}</b>, <b>${ns}</b> 가면 보물이 있어요!`,
      say:`${t.name}에서 ${ew.replace(/\(.\)/, '')}, ${ns.replace(/\(.\)/, '')} 가면 보물이 있어요. 어느 칸일까요?`}; }
}

/* ================= v3.1 새 문제들 ================= */
const DIRS4 = ['N','E','S','W'];
const okRun = (code, start, d, goal, block) => { const t = trace(code, start, d), cells = t.slice(0, -1);
  return !cells.includes('X') && !cells.some(c => block && block.has(c)) && cells[cells.length - 1] === goal; };
const endOf = (code, start, d) => { const t = trace(code, start, d); return {cell:t[t.length - 2], dir:t[t.length - 1], out:t.includes('X')}; };
const lastDir = p => { const [x0, y0] = E.pos(p[p.length - 2]), [x1, y1] = E.pos(p[p.length - 1]); return C4.find(v => v[0] === x1 - x0 && v[1] === y1 - y0)[2]; };
const outside = n => { const s = new Set(); for(let y = 0; y < 6; y++) for(let x = 0; x < 6; x++) if(x >= n || y >= n) s.add(E.cell(x, y)); return s; };

/* 💻 코딩 */
const BLK_MEAN = {F:'앞으로 한 칸 가요', L:'제자리에서 왼쪽으로 90도 회전해요', R:'제자리에서 오른쪽으로 90도 회전해요'};
function qBlockRead(i){
  const blk = pick(['F','L','R']);
  if(i < 2){ const opts = shuffle(['F','L','R']); return {t:'blockread', blk, opts:opts.map(k => BLK_MEAN[k]), ans:opts.indexOf(blk), say:`이 블록은 무슨 뜻일까요?`}; }
  for(;;){ const mk = LMAPS[i % 5], c = E.cell(1 + rnd(4), 1 + rnd(4)), d = pick(DIRS4), theme = MAPS[mk].themeObst || [];
    const [x, y] = E.pos(c), v = E.DV[d], ah = E.cell(x + v[0], y + v[1]); if(theme.includes(c) || theme.includes(ah)) continue;
    const out = {F:`앞으로 한 칸 가서 ${ah} 칸에 있어요`, L:`제자리에서 왼쪽으로 90도 회전해서 ${KO[E.turn(d, 'L')]}을 봐요`, R:`제자리에서 오른쪽으로 90도 회전해서 ${KO[E.turn(d, 'R')]}을 봐요`};
    const ks = shuffle(['F','L','R']); return {t:'blockread', map:mk, robot:{c, d, arrow:true}, blk, opts:ks.map(k => out[k]), keys:ks, ans:ks.indexOf(blk), say:'이 블록을 실행하면 엔코는 어떻게 될까요?'}; }
}
function qMini(n, obstN, minB, maxB){
  for(let t = 0; t < 500; t++){
    const s = E.cell(rnd(n), rnd(n)), g = E.cell(rnd(n), rnd(n)); if(s === g) continue;
    const obst = []; while(obst.length < obstN){ const c = E.cell(rnd(n), rnd(n)); if(c !== s && c !== g && !obst.includes(c)) obst.push(c); }
    const block = new Set([...outside(n), ...obst]); const p = shortestPath(s, g, block); if(!p) continue;
    const d = pick(DIRS4), code = pathToCode(p, d); if(code.length < minB || code.length > maxB) continue;
    return {t:'mini', n, start:s, d, goal:g, obst, block, best:code.length, code:[], maxLen:Math.max(4, code.length + 2), pos:null, say:'블록을 골라 엔코를 ⭐ 칸까지 보내요!'};
  }
}
function qOrder2(i){
  for(let t = 0; t < 400; t++){
    const mk = LMAPS[i % 5], c = makeCourse(mk, {minD:3, maxD:4 + (i > 2), obst:1 + rnd(2)}); if(!c) continue;
    const d0 = pick(DIRS4), p = shortestPath(c.start, c.goal, c.block), code = pathToCode(p, d0);
    if(!code.some(k => k !== 'F') || code.length > 7) continue;
    const perms = shuffle(Array.from({length:40}, () => shuffle(code).join(''))).filter(x => x !== code.join('') && !okRun([...x], c.start, d0, c.goal, c.block));
    if(!perms.length) continue;
    const opts = shuffle([code.join(''), perms[0]]);
    return {t:'order2', map:mk, start:c.start, goal:c.goal, obst:c.obst, block:c.block, robot:{c:c.start, d:d0, arrow:true}, opts, ans:opts.indexOf(code.join('')), say:'같은 블록인데 순서만 달라요. 도착 칸에 가는 코드는?'};
  }
}
function qCodeBug(i, o = {}){
  for(let t = 0; t < 3000; t++){
    const mk = o.minLen ? LMAPS[rnd(5)] : LMAPS[i % 5], c = makeCourse(mk, {minD:o.minD || 3, maxD:o.maxD || 4 + (i > 2), obst:o.obst ?? 1 + rnd(3)}); if(!c) continue;
    const d0 = pick(DIRS4), code = pathToCode(shortestPath(c.start, c.goal, c.block), d0);
    if(code.length < (o.minLen || 4) || code.length > (o.maxLen || 7) || !code.some(k => k !== 'F') || /[LR]{2}/.test(code.join(''))) continue;
    const j = rnd(code.length), r = pick(['F','L','R'].filter(k => k !== code[j])); const bugged = code.slice(); bugged[j] = r;
    if(/[LR]{2}/.test(bugged.join(''))) continue;
    if(okRun(bugged, c.start, d0, c.goal, c.block)) continue;
    let uniq = true;
    for(let k = 0; k < bugged.length && uniq; k++) if(k !== j) for(const v of ['F','L','R']){ if(v === bugged[k]) continue; const f = bugged.slice(); f[k] = v; if(okRun(f, c.start, d0, c.goal, c.block)){ uniq = false; break; } }
    if(!uniq) continue;
    return {t:'codebug', map:mk, start:c.start, goal:c.goal, obst:c.obst, block:c.block, robot:{c:c.start, d:d0, arrow:true}, code:bugged, bug:j, fix:code[j], say:'코드에 틀린 블록이 하나 있어요. 찾아서 눌러요!'};
  }
}
function qRepeat(i){
  const U = ['FR','FFR','FFL','FRF','FFFR','FFLF'], unit = U[Math.min(U.length - 1, i + rnd(2))];
  const seq = unit.repeat(3), other = pick(U.filter(u => u !== unit));
  const opts = shuffle([...new Set([unit, unit + unit[0], unit.length > 2 ? unit.slice(0, -1) : other, other])].filter(x => x !== seq).slice(0, 3));
  if(!opts.includes(unit)) opts[0] = unit;
  const o = shuffle(opts); return {t:'repeat', seq, unit, opts:o, ans:o.indexOf(unit), say:'되풀이되는 블록 묶음을 찾아요!'};
}
/* ---------- 레벨(Lv.1~5) × 문제 15개 ---------- */
const SAND_ING = [['🧈','버터 바르기'],['🍓','잼 바르기'],['🥬','양상추 올리기'],['🧀','치즈 올리기'],['🍅','토마토 올리기'],['🥓','햄 올리기'],['🥒','오이 올리기'],['🍳','달걀프라이 올리기']];
function qSandLv(lv){ const n = lv <= 1 ? 1 : lv === 2 ? 2 : 3, ing = shuffle(SAND_ING).slice(0, n);
  const first = (lv === 1 ? rnd(2) : lv >= 4) ? ['🔥','빵 굽기'] : ['🍞','빵 한 장 놓기'];
  const steps = [...(lv >= 4 ? [['🙌','손 씻기']] : []), first, ...ing, ['🍞','빵으로 덮기'], ...(lv >= 5 ? [rnd(2) ? ['🔪','반으로 자르기'] : ['🍽️','접시에 담기']] : [])];
  return Object.assign(qOrder(steps, '샌드위치 만들기'), {watch:true, say:'먼저 엔코가 샌드위치 만드는 걸 잘 봐요!', key:steps.map(x => x[0]).join('')}); }
function qCodeBugLv(lv){ const C = [null, [3, 4, 2, 3, 0, 0], [4, 5, 3, 4, 0, 1], [5, 6, 3, 5, 1, 2], [6, 7, 4, 6, 2, 3], [7, 9, 5, 7, 3, 4]][lv];
  const q = qCodeBug(lv, {minLen:C[0], maxLen:C[1], minD:C[2], maxD:C[3], obst:C[4] + rnd(C[5] - C[4] + 1)}); q.key = q.start + q.robot.d + q.goal + q.code.join(''); return q; }
function qRepeatLv(lv){ const len = lv === 1 ? 2 + rnd(2) : [0, 0, 3, 4, 4, 5][lv], reps = lv === 1 || lv === 3 ? 3 + rnd(2) : lv === 2 ? 2 + rnd(3) : 2 + rnd(2);
  for(;;){ const u = Array.from({length:len}, () => rnd(10) < 6 ? 'F' : pick(['L', 'R'])).join('');
    if(!/F/.test(u) || !/[LR]/.test(u) || /[LR]{2}/.test(u + u) || /^(.+)\1+$/.test(u)) continue;
    const seq = u.repeat(reps), cands = [u, u + u[0], u.slice(0, -1), u.slice(1) + u[0], u.split('').reverse().join(''), u.replace(/[LR]/, m => m === 'L' ? 'R' : 'L')];
    const wrong = [...new Set(cands.slice(1))].filter(x => x && x !== u && x.length > 1 && x.repeat(Math.ceil(seq.length / x.length)).slice(0, seq.length) !== seq);
    if(wrong.length < 2) continue; const o = shuffle([u, ...shuffle(wrong).slice(0, lv >= 4 ? 3 : 2)]);
    return {t:'repeat', seq, unit:u, opts:o, ans:o.indexOf(u), say:'되풀이되는 블록 묶음을 찾아요!', key:seq}; } }
function randRegions(n = 6){ // 3색으로는 칠할 수 있고 2색으로는 못 칠하는 구역 지도
  for(let t = 0; t < 400; t++){ const k = 7 + rnd(3), g = Array.from({length:n}, () => Array(n).fill(null)); let left = n * n;
    shuffle(Array.from({length:n * n}, (_, i) => i)).slice(0, k).forEach((c, r) => { g[Math.floor(c / n)][c % n] = 'ABCDEFGHI'[r]; left--; });
    let guard = 0; while(left && guard++ < 5000){ const x = rnd(n), y = rnd(n); if(g[y][x]) continue; const nb = C4.map(([dx, dy]) => (g[y + dy] || [])[x + dx]).filter(Boolean); if(!nb.length) continue; g[y][x] = pick(nb); left--; }
    if(left) continue; const rows = g.map(r => r.join('')), adj = {};
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) [[1, 0], [0, 1]].forEach(([dx, dy]) => { const a = rows[y][x], b = (rows[y + dy] || '')[x + dx]; if(b && a !== b){ (adj[a] = adj[a] || new Set()).add(b); (adj[b] = adj[b] || new Set()).add(a); } });
    const R = [...new Set(rows.join(''))]; const sizes = R.map(r => rows.join('').split(r).length - 1); if(Math.min(...sizes) < 2) continue;
    const can = kk => { const c = {}; const rec = i => { if(i === R.length) return true; for(let v = 0; v < kk; v++){ if([...(adj[R[i]] || [])].some(o => c[o] === v)) continue; c[R[i]] = v; if(rec(i + 1)) return true; delete c[R[i]]; } return false; }; return rec(0); };
    if(can(3) && !can(2)) return rows; }
  return REGION; }
function gridColoring(n, k){ const sol = {}; const rec = i => { if(i === n * n) return true; const x = i % n, y = Math.floor(i / n);
    for(const v of shuffle([...Array(k).keys()])){ if((x && sol[(x - 1) + ',' + y] === v) || (y && sol[x + ',' + (y - 1)] === v)) continue; sol[x + ',' + y] = v; if(rec(i + 1)) return true; } delete sol[x + ',' + y]; return false; };
  rec(0); return sol; }
function qColorLv(lv){ const T = [null, '3×3 · 2가지 색', '4×4 · 2가지 색', '5×5 · 3가지 색', '지도 구역 · 3가지 색', '나무로봇 맵 6×6 · 3가지 색'][lv];
  if(lv === 4){ const region = randRegions(); return {t:'color', lv:lv - 1, label:`Lv.${lv} · ${T}`, w:6, h:6, k:3, region, fixed:{}, cells:{}, key:region.join('')}; }
  const n = [0, 3, 4, 5, 6, 6][lv], k = lv <= 2 ? 2 : 3, sol = gridColoring(n, k), fx = {};
  shuffle(Object.keys(sol)).slice(0, [0, 1, 3, 6, 0, 8][lv]).forEach(c => fx[c] = sol[c]);
  return Object.assign({t:'color', lv:lv - 1, label:`Lv.${lv} · ${T}`, w:n, h:n, k, fixed:fx, cells:{...fx}, key:JSON.stringify(fx)}, lv === 5 ? {map:'base'} : {}); }
/* 🧭 알고리즘 */
function qSame(i, same){
  for(let t = 0; t < 400; t++){
    const mk = LMAPS[i % 5], c = makeCourse(mk, {minD:3, maxD:5, obst:1 + rnd(2)}); if(!c) continue;
    const d0 = pick(DIRS4), p1 = shortestPath(c.start, c.goal, c.block), a = pathToCode(p1, d0); let b = null;
    if(same){ for(let k = 0; k < 30 && !b; k++){ const p2 = shortestPath(c.start, c.goal, c.block); if(p2.join() !== p1.join()) b = pathToCode(p2, d0); }
      if(!b){ const ti = a.findIndex(k => k !== 'F'); if(ti < 0) continue; b = a.slice(); b.splice(ti, 1, ...(a[ti] === 'L' ? ['R','R','R'] : ['L','L','L'])); } }
    else { const o = codeOpts(a, c.start, d0); if(!o) continue; b = [...o.opts.find(x => x !== a.join(''))]; const e = endOf(b, c.start, d0); if(e.out || c.block.has(e.cell)) continue; }
    if(a.join('') === b.join('')) continue;
    const ta = trace(a, c.start, d0).slice(0, -1), tb = trace(b, c.start, d0).slice(0, -1); if(tb.some(x => x === 'X' || c.block.has(x))) continue;
    const sw = rnd(2) ? [a, b] : [b, a];
    return {t:'samecode', map:mk, obst:c.obst, block:c.block, robot:{c:c.start, d:d0, arrow:true}, codes:sw.map(x => x.join('')), same, traces:(sw[0] === a ? [ta, tb] : [tb, ta]), say:'두 코드가 같은 칸에 도착할까요?'};
  }
}
function ruleSim(start, d, block, steps, turn){ let [x, y] = E.pos(start); const path = [start]; let turns = 0;
  for(let s = 0; s < steps; s++){ const v = E.DV[d], nx = x + v[0], ny = y + v[1];
    if(!cellOk(nx, ny) || block.has(E.cell(nx, ny))){ d = E.turn(d, turn); turns++; } else { x = nx; y = ny; path.push(E.cell(x, y)); } }
  return {cell:E.cell(x, y), d, path, turns}; }
function qRule(i){
  for(let t = 0; t < 500; t++){
    const mk = LMAPS[(i + 1) % 5], c = makeCourse(mk, {minD:1, maxD:10, obst:3 + rnd(3)}); if(!c) continue;
    const d0 = pick(DIRS4), K = 5 + Math.min(3, i), r = ruleSim(c.start, d0, c.block, K, 'L');
    if(r.turns < 1 || r.turns > 2 || r.path.length < 3) continue;
    const o = new Set([r.cell, ruleSim(c.start, d0, c.block, K, 'R').cell, ruleSim(c.start, d0, c.block, K - 1, 'L').cell, ruleSim(c.start, d0, c.block, K + 1, 'L').cell]);
    if(o.size < 3) continue; const opts = shuffle([r.cell, ...shuffle([...o].filter(x => x !== r.cell)).slice(0, 2)]);
    return {t:'rule', map:mk, obst:c.obst, block:c.block, robot:{c:c.start, d:d0, arrow:true}, steps:K, cell:r.cell, path:r.path, opts, say:`규칙대로 ${K}번 움직이면 엔코는 어느 칸에 있을까요?`};
  }
}
const permsOf = a => a.length <= 1 ? [a] : a.flatMap((x, i) => permsOf(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
function qVisit(i){
  const icons = ['🍎','🍌','🍇'];
  for(let t = 0; t < 500; t++){
    const mk = LMAPS[(i + 2) % 5], c = makeCourse(mk, {minD:2, maxD:10, obst:2 + rnd(2)}); if(!c) continue;
    const n = i < 2 ? 2 : 3, its = []; while(its.length < n){ const x = E.cell(rnd(6), rnd(6)); if(x !== c.start && !c.block.has(x) && !its.includes(x)) its.push(x); }
    const D = (a, b) => bfsDist(a, b, c.block); if(its.some(x => D(c.start, x) < 0)) continue;
    const ps = permsOf([...Array(n).keys()]).map(p => { let tot = 0, cur = c.start; p.forEach(k => { tot += D(cur, its[k]); cur = its[k]; }); return {p, tot}; }).sort((a, b) => a.tot - b.tot);
    if(ps[0].tot === ps[1].tot) continue;
    const others = shuffle(ps.slice(1).filter((x, k, arr) => arr.findIndex(y => y.tot === x.tot) === k)).slice(0, 2);
    const opts = shuffle([ps[0], ...others]);
    let route = [c.start]; ps[0].p.forEach(k => { route = route.concat(shortestPath(route[route.length - 1], its[k], c.block).slice(1)); });
    return {t:'visit', map:mk, start:c.start, obst:c.obst, block:c.block, robot:{c:c.start, d:'S'}, marks:its.map((x, k) => [x, icons[k]]),
      opts:opts.map(o => '🏁 출발, ' + o.p.map((k, j) => `${'①②③'[j]} ${icons[k]}`).join('  ')), tots:opts.map(o => o.tot), ans:opts.indexOf(ps[0]), route, say:'모두 들르는 가장 짧은 순서는?'};
  }
}
function qSplit(i, mk0){
  for(let t = 0; t < 500; t++){
    const mk = mk0 || LMAPS[(i + 3) % 5], c = makeCourse(mk, {minD:5, maxD:7, obst:2 + rnd(2)}); if(!c) continue;
    const p = shortestPath(c.start, c.goal, c.block), mid = 2 + rnd(p.length - 4), flag = p[mid];
    const d0 = pick(DIRS4), p1 = p.slice(0, mid + 1), p2 = p.slice(mid), c1 = pathToCode(p1, d0), d1 = lastDir(p1), c2 = pathToCode(p2, d1);
    const o1 = codeOpts(c1, c.start, d0), o2 = codeOpts(c2, flag, d1); if(!o1 || !o2) continue;
    return {t:'split', map:mk, start:c.start, goal:c.goal, obst:c.obst, block:c.block, robot:{c:c.start, d:d0, arrow:true}, marks:[[flag, '🚩']], flag, d1, part:0, opts1:o1.opts, ans1:o1.ans, opts2:o2.opts, ans2:o2.ans, p1, p2,
      say:'긴 길을 두 조각으로 나누어요. 먼저 깃발까지 가는 코드는?'};
  }
}
/* 🧶 패턴 */
const PAT_LV = [[0,1],[0,1,2],[0,0,1],[0,1,1],[0,1,2,1],[0,0,1,1],[0,1,2,3]];
function patSeq(i, reps = 3){ const set = PAT_SETS[rnd(PAT_SETS.length)], unit = PAT_LV[Math.min(PAT_LV.length - 1, i + rnd(2))];
  const seq = Array.from({length:unit.length * reps}, (_, k) => set[unit[k % unit.length]]); return {set, unit, seq}; }
function qUnit(i){ const {set, unit, seq} = patSeq(i); const u = seq.slice(0, unit.length);
  const cands = [u, seq.slice(0, unit.length + 1), unit.length > 2 ? seq.slice(0, unit.length - 1) : [u[0], u[0], u[1]], seq.slice(1, unit.length + 1)];
  const keys = [...new Set(cands.map(c => c.join('|')))].filter((k, n) => n === 0 || k !== u.join('|'));
  const o = shuffle(keys.slice(0, 3)); return {t:'unit', seq, opts:o.map(k => k.split('|')), ans:o.indexOf(u.join('|')), say:'되풀이되는 묶음은 어느 것일까요?'}; }
function qPat(i, mode){ const {set, seq, unit} = patSeq(i, 3); const len = seq.length;
  const hole = mode === 'end' ? len - 1 : unit.length + rnd(len - unit.length - 1);
  const ans = seq[hole], opts = shuffle([ans, ...shuffle(set.filter(x => x !== ans)).slice(0, 2)]);
  return {t:'pattern', seq, hole, opts, ans:opts.indexOf(ans), say:mode === 'end' ? '다음에 올 것은 무엇일까요?' : '빠진 곳에 들어갈 것은?'}; }
function qPat2(i){ for(;;){ const {set, seq, unit} = patSeq(i + 1, 3); const len = seq.length;
  const h1 = unit.length + rnd(len - unit.length), h2 = unit.length + rnd(len - unit.length); if(Math.abs(h1 - h2) < 2) continue;
  const holes = [Math.min(h1, h2), Math.max(h1, h2)], ans = holes.map(h => seq[h]);
  const cands = [ans, [ans[1], ans[0]], [ans[0], pick(set.filter(x => x !== ans[1]))], [pick(set.filter(x => x !== ans[0])), ans[1]]];
  const keys = [...new Set(cands.map(c => c.join('|')))]; if(keys.length < 3) continue;
  const o = shuffle(keys.slice(0, 3)); return {t:'pattern2', seq, holes, opts:o.map(k => k.split('|')), ans:o.indexOf(ans.join('|')), say:'빈칸 두 곳에 들어갈 것을 순서대로 골라요!'}; } }
function qOdd(i){ const {set, seq, unit} = patSeq(i, 3); const p = unit.length + rnd(seq.length - unit.length); const s = seq.slice();
  s[p] = pick(set.filter(x => x !== seq[p])); return {t:'odd', seq:s, bad:p, right:seq[p], say:'규칙에 맞지 않는 것을 찾아 눌러요!'}; }
function qExtend(i){ const {set, seq, unit} = patSeq(i, 4); const show = unit.length * 2, k = Math.max(3, unit.length + 1);
  const used = [...new Set(seq)]; const pal = shuffle([...new Set([...used, ...set])].slice(0, Math.max(3, used.length + 1)));
  return {t:'extend', seq:seq.slice(0, show + k), show, fill:[], pal, say:`규칙대로 빈칸 ${k}개를 이어서 채워요!`}; }
function qNum(i){
  const kinds = [() => { const u = [1, 2, 3]; return Array.from({length:9}, (_, k) => String(u[k % 3])); },
    () => { const a = 1 + rnd(4); return Array.from({length:7}, (_, k) => String(a + k)); },
    () => { const a = 2 * (1 + rnd(2)); return Array.from({length:7}, (_, k) => String(a + 2 * k)); },
    () => Array.from({length:9}, (_, k) => ['s', 'm', 'l'][k % 3] + ':' + '🔵'),
    () => Array.from({length:8}, (_, k) => String(5 * (k + 1))),
    () => Array.from({length:8}, (_, k) => ['s', 'l'][k % 2] + ':' + '🐟')];
  const seq = kinds[Math.min(kinds.length - 1, i + rnd(2))](); const hole = i < 2 ? seq.length - 1 : 3 + rnd(seq.length - 3);
  const ans = seq[hole]; let pool;
  if(/^[sml]:/.test(ans)){ const e = ans.slice(2); pool = ['s', 'm', 'l'].map(z => z + ':' + e); }
  else { const n = +ans; pool = [String(n), String(n + 1), String(Math.max(0, n - 1)), String(n + 2), String(n * 2)]; }
  const opts = shuffle([ans, ...shuffle([...new Set(pool)].filter(x => x !== ans)).slice(0, 2)]);
  return {t:'pattern', seq, hole, opts, ans:opts.indexOf(ans), say:'숫자와 크기에도 규칙이 있어요. 빈칸에 들어갈 것은?'}; }
function qArrowPat(i){ const U = ['FFR','FL','FRF','FFL','FRR','FFRF'], unit = U[Math.min(U.length - 1, i + rnd(2))];
  const seq = [...unit.repeat(3)]; const hole = i < 2 ? seq.length - 1 : unit.length + rnd(seq.length - unit.length);
  const opts = ['F', 'L', 'R']; return {t:'pattern', blocks:true, seq, hole, opts, ans:opts.indexOf(seq[hole]), say:'블록 패턴이에요. 빈칸에 들어갈 블록은?'}; }
const GRID_RULES = [{n:'가로 줄무늬', k:2, f:(x, y) => y % 2}, {n:'체크무늬', k:2, f:(x, y) => (x + y) % 2}, {n:'세로 줄무늬 (3색)', k:3, f:(x, y) => x % 3}, {n:'대각선 무늬 (3색)', k:3, f:(x, y) => (x + y) % 3}];
function qGridPat(i){ const R = GRID_RULES[i % 4], n = 4, perm = shuffle([0, 1, 2]), cells = {}, fixed = {};
  for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(x === 0 || y === 0){ fixed[x + ',' + y] = cells[x + ',' + y] = perm[R.f(x, y)]; }
  return {t:'gridpat', w:n, h:n, k:3, rule:R.n, want:(x, y) => perm[R.f(x, y)], cells, fixed, say:`${R.n} 규칙을 찾아 나머지 칸을 칠해요!`}; }
function qGridHole(i){ const R = GRID_RULES[rnd(4)], n = i < 2 ? 4 : 5, perm = shuffle([0, 1, 2]), cells = {};
  for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) cells[x + ',' + y] = perm[R.f(x, y)];
  const hk = (1 + rnd(n - 1)) + ',' + (1 + rnd(n - 1)), ans = cells[hk]; delete cells[hk];
  return {t:'gridhole', w:n, h:n, cells, hole:hk, opts:[0, 1, 2], ans, say:'❓ 칸에 들어갈 색은?'}; }

/* ================= 데이터 (v3.1) ================= */
const OX_ALGO = [
  {e:'🧭', text:'<b>알고리즘</b>은 문제를 푸는 방법과 순서예요.', ans:true, why:'맞아요!'},
  {e:'🛣️', text:'같은 곳에 가는 길은 하나뿐이에요.', ans:false, why:'아니에요! 길은 여러 개일 수 있어요.'},
  {e:'📏', text:'짧은 길로 가면 블록을 덜 써요.', ans:true, why:'맞아요! 그래서 짧은 길을 찾으면 좋아요.'},
  {e:'📋', text:'규칙을 정해 두면 같은 방법으로 계속 풀 수 있어요.', ans:true, why:'맞아요! 규칙도 알고리즘이에요.'},
  {e:'✂️', text:'큰 문제는 작게 나누어 풀면 쉬워져요.', ans:true, why:'맞아요! 한 조각씩 풀어요.'},
  {e:'🪨', text:'길을 찾을 때 장애물은 생각하지 않아도 돼요.', ans:false, why:'아니에요! 장애물을 피해야 해요.'},
  {e:'🪥', text:'양치하기에도 순서(알고리즘)가 있어요.', ans:true, why:'맞아요! 생활 속에도 알고리즘이 있어요.'},
];
const ENKO_DAY = {
  morning:[['⏰','일어나기'],['🪥','양치하기'],['👕','옷 입기'],['🍚','아침 먹기'],['🎒','가방 메고 출발']],
  bug:{title:'엔코의 유치원', steps:[['🚌','버스 타기'],['🏫','유치원 도착'],['🌊','바다에 뛰어들기'],['🧩','코딩 놀이'],['🍱','점심 먹기']], bug:2, fix:['👟','실내화 갈아 신기']},
  ifq:{e:'🪫', text:'엔코의 규칙: <b>만약</b> 배터리가 부족하면 충전하러 가요.<br><b>배터리가 부족해요!</b>', opts:['🔌 충전하러 가요','⚽ 공을 차요','💤 그냥 자요'], ans:0},
};

/* ================= 코너 4개 ================= */
const LEARN = {
  C:{name:'코딩이란?', emoji:'💻', color:'#ef6d54', sub:'명령·순서·버그·만약·반복',
    intro:[{e:'🤖', h:'엔코는 명령이 필요해요', p:'로봇은 혼자 생각하지 못해요. 사람이 <b>명령</b>을 줘야 움직여요.', demo:'cmd'},
           {e:'🧩', h:'명령 블록 3가지', p:'⬆ <b>전진</b>은 앞으로 한 칸, ↰ <b>좌회전</b>과 ↱ <b>우회전</b>은 제자리에서 돌기만 해요.', demo:'blocks'},
           {e:'📜', h:'순서가 바뀌면?', p:'명령을 순서대로 늘어놓은 것이 <b>코드</b>예요. 같은 블록도 <b>순서</b>가 바뀌면 다른 곳에 도착해요!', demo:'order'},
           {e:'🐞', h:'버그와 디버깅', p:'코드에서 틀린 곳이 <b>버그</b>예요. 버그를 찾아 고치는 것을 <b>디버깅</b>이라고 해요.', demo:'bug'},
           {e:'🧩', h:'나무로봇 보드도 똑같아요', p:'나무로봇 보드에 블록을 꽂는 순서(1·2·3·4 → 8·7·6·5…)대로 엔코가 움직여요.', demo:'board'}],
    tryQ:() => qMini(3, 0, 2, 3),
    acts:[
      {id:'C1', e:'💻', title:'코딩 ⭕❌ 퀴즈', short:'코딩 이야기를 ⭕❌로 확인해요.', need:5, gen:(i, L) => { if(!i) L.pool = shuffle(OX_CODING); return {t:'ox', ...L.pool[i]}; }},
      {id:'C2', e:'🧩', title:'명령 블록 읽기', short:'블록을 보고 엔코가 할 일을 골라요.', need:5, gen:i => qBlockRead(i)},
      {id:'C3', e:'🪥', title:'양치하기 순서', short:'엔코가 양치하는 영상을 보고, 본 순서대로 카드를 놓아요.', need:3, ok:[1, 4], gen:i => Object.assign(qOrder(ORDER_TEETH[i], '양치하기'), {watch:true, say:'먼저 엔코가 양치하는 걸 잘 봐요!'})},
      {id:'C4', e:'🥪', title:'샌드위치 만들기', short:'엔코가 만드는 영상을 보고, 본 순서대로 카드를 놓아요.', need:3, ok:[1, 4], levels:5, per:3, lvGen:qSandLv, lvInfo:['재료 1개 (3장면)', '재료 2개 (4장면)', '재료 3개 (5장면)', '손 씻기·빵 굽기 + 재료 3개', '끝에 자르기·접시까지 (7장면)'], gen:i => Object.assign(qOrder(ORDER_SAND[i], '샌드위치 만들기'), {watch:true, say:'먼저 엔코가 샌드위치 만드는 걸 잘 봐요!'})},
      {id:'C5', e:'🎮', title:'엔코에게 명령하기', short:'작은 3×3 맵에서 블록을 골라 엔코를 보내요.', need:4, ok:[1, 3], gen:i => qMini(3, i > 1 ? 1 : 0, 2 + (i > 1), 3 + i)},
      {id:'C6', e:'🔀', title:'순서가 바뀌면?', short:'순서만 다른 두 코드 중 도착하는 코드를 골라요.', need:5, gen:i => qOrder2(i)},
      {id:'C7', e:'🐞', title:'생활 버그 찾기', short:'순서 속에 숨은 이상한 카드를 찾아요.', need:5, gen:(i, L) => { if(!i) L.pool = shuffle(BUGS); return qBug(L.pool[i]); }},
      {id:'C8', e:'🔧', title:'코드 버그 찾기', short:'코드에서 틀린 블록 하나를 찾아요.', need:5, levels:5, per:5, lvGen:qCodeBugLv, lvInfo:['블록 3~4개 · 장애물 없음', '블록 4~5개', '블록 5~6개 · 장애물 1~2개', '블록 6~7개 · 장애물 2~3개', '블록 7~9개 · 장애물 3~4개'], gen:i => qCodeBug(i)},
      {id:'C9', e:'🤔', title:'생활 속 만약', short:'만약 ~라면? 규칙에 맞는 행동을 골라요.', need:5, gen:(i, L) => { if(!i) L.pool = shuffle(IFS.slice(0, 5)).slice(0, 3).concat(shuffle(IFS.slice(5)).slice(0, 2)); return {t:'choice', ...L.pool[i]}; }},
      {id:'C10', e:'🔁', title:'반복 찾기', short:'코드에서 되풀이되는 블록 묶음을 찾아요.', need:5, levels:5, per:5, lvGen:qRepeatLv, lvInfo:['2~3개짜리 묶음', '3개짜리 묶음 · 2~4번 되풀이', '4개짜리 묶음', '4개짜리 묶음 · 보기 4개', '5개짜리 묶음 · 보기 4개'], gen:i => qRepeat(i)},
      {id:'CB', e:'🌞', boss:true, title:'👑 엔코의 하루', short:'엔코의 하루를 돕고, 명령 카드로 엔코를 움직여요!', need:5, ok:[1, 4], gen:i =>
        i === 0 ? {...qOrder(ENKO_DAY.morning, '엔코의 아침'), watch:true, say:'엔코의 아침을 영상으로 먼저 봐요!', boss:'1부 · 엔코의 하루'} : i === 1 ? {...qBug(ENKO_DAY.bug, true), boss:'1부 · 엔코의 하루'} : i === 2 ? {t:'choice', ...ENKO_DAY.ifq, boss:'1부 · 엔코의 하루'}
        : {...qMini(4, i === 3 ? 2 : 3, 4, 7), boss:'2부 · 명령 카드로 엔코 움직이기'}},
    ]},
  G:{name:'알고리즘이란?', emoji:'🧭', color:'#2ebd7a', sub:'길 찾기·짧은 길·규칙·나누기',
    intro:[{e:'🧭', h:'알고리즘은 푸는 방법', p:'문제를 <b>어떻게</b> 풀지 생각한 방법과 순서가 <b>알고리즘</b>이에요.', demo:'think'},
           {e:'🛣️', h:'길은 여러 개예요', p:'같은 곳에 가는 길이 여러 개 있을 수 있어요. 어떤 길로 갈지 고르는 것도 알고리즘!', demo:'paths3'},
           {e:'📏', h:'짧은 길이 좋아요', p:'칸을 하나씩 세어 보면 어느 길이 짧은지 알 수 있어요. 짧은 길은 블록도 적게 써요.', demo:'count'},
           {e:'📋', h:'규칙으로 풀기', p:'“<b>만약</b> 앞이 막히면 좌회전, 아니면 전진!” 규칙을 정하면 같은 방법으로 계속 풀 수 있어요.', demo:'rule'},
           {e:'🪥', h:'생활 속 알고리즘', p:'양치하기, 샌드위치 만들기처럼 순서가 있는 일은 모두 알고리즘이에요.', demo:'teeth'}],
    tryQ:() => qPick(0, 2),
    acts:[
      {id:'G1', e:'🧭', title:'알고리즘 ⭕❌ 퀴즈', short:'알고리즘 이야기를 ⭕❌로 확인해요.', need:5, gen:(i, L) => { if(!i) L.pool = shuffle(OX_ALGO); return {t:'ox', ...L.pool[i]}; }},
      {id:'G2', e:'✏️', title:'길 그리기', short:'칸을 눌러 출발에서 도착까지 길을 그려요.', need:5, gen:i => qDraw(i, false)},
      {id:'G3', e:'🔀', title:'여러 갈래 길', short:'같은 곳에 가는 서로 다른 길 3개를 찾아요.', need:2, ok:[1, 3], gen:i => qDraw(i + 2, true)},
      {id:'G4', e:'📏', title:'가장 짧은 길', short:'세 길 중에서 가장 짧은 길을 골라요.', need:5, gen:i => qPick(i)},
      {id:'G5', e:'🧩', title:'길 보고 명령 고르기', short:'그려진 길대로 가는 코드를 골라요.', need:5, gen:i => qCode(i)},
      {id:'G6', e:'⚖️', title:'같은 곳 다른 코드', short:'두 코드가 같은 칸에 도착하는지 맞혀요.', need:5, gen:(i, L) => { if(!i) L.same = shuffle([true, false, true, false, rnd(2) === 1]); return qSame(i, L.same[i]); }},
      {id:'G7', e:'📋', title:'규칙 따라 길 찾기', short:'“막히면 좌회전” 규칙대로 엔코가 갈 칸을 맞혀요.', need:5, gen:i => qRule(i)},
      {id:'G8', e:'🍎', title:'들를 곳 순서 정하기', short:'과일을 모두 들르는 가장 짧은 순서를 골라요.', need:5, gen:i => qVisit(i)},
      {id:'G9', e:'🪨', title:'장애물 피해 가기', short:'장애물이 많은 맵에서 가장 짧은 길을 그려요.', need:4, ok:[1, 3], gen:i => { for(;;){ const mk = LMAPS[(i + 4) % 5]; const c = makeCourse(mk, {minD:4, maxD:6, obst:5 + rnd(3)}); if(c && c.dist <= 8) return {t:'draw', map:mk, ...c, path:[c.start], need:1, found:[], shortOnly:true}; } }},
      {id:'G10', e:'✂️', title:'큰 문제 나누기', short:'긴 길을 깃발에서 두 조각으로 나누어 코드를 골라요.', need:3, ok:[1, 3], gen:i => qSplit(i)},
      {id:'GB', e:'🌀', boss:true, title:'👑 미로 대탐험', short:'미로에서 길 그리기 → 짧은 길 → 명령 고르기 → 나누기!', need:4, ok:[1, 3], gen:i =>
        i === 0 ? (() => { for(;;){ const c = makeCourse('egypt', {minD:5, maxD:7, obst:7 + rnd(3)}); if(c && c.dist <= 9) return {t:'draw', map:'egypt', ...c, path:[c.start], need:1, found:[], shortOnly:true, boss:'🌀 미로 1관문 · 가장 짧은 길 그리기'}; } })()
        : i === 1 ? {...qPick(3), boss:'🌀 미로 2관문'} : i === 2 ? {...qCode(4), boss:'🌀 미로 3관문'} : {...qSplit(4, 'egypt'), boss:'🌀 마지막 관문'}},
    ]},
  P:{name:'패턴이란?', emoji:'🧶', color:'#9b51e0', sub:'묶음·빈칸·틀린 곳·격자 무늬·색칠 규칙',
    intro:[{e:'🧶', h:'패턴은 되풀이되는 규칙', p:'🍎🍌 🍎🍌 🍎🍌 처럼 똑같은 <b>묶음</b>이 되풀이되는 것을 <b>패턴</b>이라고 해요.', demo:'group'},
           {e:'❓', h:'빠진 곳에는 무엇이?', p:'묶음을 찾으면 빈칸에 들어갈 것도 알 수 있어요.', demo:'missing'},
           {e:'🎨', h:'칸 색칠에도 규칙이', p:'“맞닿은 옆 칸에는 같은 색을 칠할 수 없어요!” 규칙을 지키며 칠해 봐요.', demo:'colorrule'},
           {e:'🔁', h:'코드에도 패턴이', p:'⬆⬆↱ ⬆⬆↱ ⬆⬆↱ 처럼 되풀이되는 블록은 <b>함수</b>로 묶어 짧게 쓸 수 있어요.', demo:'codepat'}],
    tryQ:() => qPat(0, 'end'),
    acts:[
      {id:'P1', e:'📦', title:'같은 묶음 찾기 ★', short:'되풀이되는 묶음을 골라요.', need:5, gen:i => qUnit(i)},
      {id:'P2', e:'➡️', title:'다음에 올 것 ★', short:'패턴 다음에 올 것을 골라요.', need:5, gen:i => qPat(i, 'end')},
      {id:'P3', e:'❓', title:'빠진 것 찾기 ★★', short:'패턴 중간의 빈칸을 채워요.', need:5, gen:i => qPat(i + 1, 'mid')},
      {id:'P4', e:'⁉️', title:'두 개 빠진 것 ★★', short:'빈칸 두 곳을 한꺼번에 채워요.', need:5, gen:i => qPat2(i)},
      {id:'P5', e:'🙅', title:'틀린 곳 찾기 ★★', short:'규칙에 맞지 않는 것 하나를 찾아요.', need:5, gen:i => qOdd(i + 1)},
      {id:'P6', e:'🖌️', title:'내가 이어 가기 ★★', short:'규칙대로 빈칸 여러 개를 이어서 채워요.', need:4, ok:[1, 3], gen:i => qExtend(i)},
      {id:'P7', e:'🔢', title:'숫자·크기 패턴 ★★★', short:'숫자와 크기가 바뀌는 규칙을 찾아요.', need:5, gen:i => qNum(i)},
      {id:'P8', e:'⬆️', title:'블록 패턴 ★★★', short:'블록이 되풀이되는 코드의 빈칸을 채워요.', need:5, gen:i => qArrowPat(i)},
      {id:'P9', e:'🏁', title:'격자 무늬 색칠 ★★', short:'줄무늬·체크무늬 규칙대로 칸을 칠해요.', need:4, ok:[1, 3], gen:i => qGridPat(i)},
      {id:'P10', e:'🧩', title:'격자 빠진 칸 ★★★', short:'격자 무늬에서 빠진 칸의 색을 골라요.', need:5, gen:i => qGridHole(i)},
      {id:'PB', e:'🎨', boss:true, title:'👑 색칠 규칙 미션', short:'옆 칸에 같은 색을 칠할 수 없어요! Lv.1~5 도전.', need:4, ok:[1, 4], levels:5, per:3, lvGen:qColorLv, lvInfo:['3×3 · 2색', '4×4 · 2색 · 📌 3칸', '5×5 · 3색 · 📌 6칸', '지도 구역 · 3색', '나무로봇 맵 6×6 · 3색'], gen:i => qColor(i)},
    ]},
  B:{name:'좌표란?', emoji:'📍', color:'#3b8fcf', sub:'알파벳 줄·숫자 줄·좌표 읽기·보물 찾기',
    intro:[{e:'🗺️', h:'칸마다 이름이 있어요', p:'맵 위쪽에는 <b>알파벳</b>(A~F), 왼쪽에는 <b>숫자</b>(1~6)가 있어요.', demo:'axes'},
           {e:'👉', h:'알파벳 먼저, 숫자 다음', p:'알파벳 줄을 따라 <b>내려가고</b>, 숫자 줄을 따라 <b>옆으로</b>! 두 줄이 만나는 칸이 <b>C4</b>예요.', demo:'C4'},
           {e:'🔁', h:'헷갈리는 짝', p:'<b>B3</b>과 <b>C2</b>는 다른 칸이에요. 알파벳을 먼저 읽어야 해요!', demo:'pair'},
           {e:'🧭', h:'A1은 출발 칸', p:'A1은 맨 왼쪽 위, 나침반이 있는 출발 칸이에요.', demo:'A1'},
           {e:'📣', h:'좌표로 알려 주기', p:'“엔코야, D2로 가!” 좌표를 알면 친구에게 칸을 쉽게 알려 줄 수 있어요.', demo:'goto'}],
    tryQ:() => qWhere('base'),
    acts:[
      {id:'B1', e:'📍', title:'좌표 ⭕❌ 퀴즈', short:'좌표 이야기를 ⭕❌로 확인해요.', need:5, gen:(i, L) => { if(!i) L.pool = shuffle([
        {e:'🔤', text:'좌표는 <b>알파벳</b>을 먼저 읽어요.', ans:true, why:'맞아요! C4처럼 알파벳 먼저, 숫자 다음이에요.'},
        {e:'🧭', text:'A1은 맨 왼쪽 위 출발 칸이에요.', ans:true, why:'맞아요! 나침반이 있는 칸이에요.'},
        {e:'🔢', text:'숫자 줄은 맵의 <b>위쪽</b>에 있어요.', ans:false, why:'아니에요! 숫자는 왼쪽에, 알파벳은 위쪽에 있어요.'},
        {e:'🔁', text:'B3과 C2는 같은 칸이에요.', ans:false, why:'아니에요! B3은 B 줄 3번째, C2는 C 줄 2번째 칸이에요.'},
        {e:'📣', text:'좌표를 알면 친구에게 칸을 쉽게 알려 줄 수 있어요.', ans:true, why:'맞아요! 그래서 지도에 좌표가 있어요.'}]); return {t:'ox', ...L.pool[i]}; }},
      {id:'B2', e:'🔤', title:'알파벳 줄 찾기', short:'불러 주는 알파벳 줄을 눌러요.', need:5, gen:(i, L) => { const x = (L.last = (L.last ?? -1) === -1 ? rnd(6) : (L.last + 1 + rnd(5)) % 6); return {t:'line', map:LMAPS[i % 5], axis:'x', v:x, say:`${'ABCDEF'[x]} 줄을 눌러요!`}; }},
      {id:'B3', e:'🔢', title:'숫자 줄 찾기', short:'불러 주는 숫자 줄을 눌러요.', need:5, gen:(i, L) => { const y = (L.last = (L.last ?? -1) === -1 ? rnd(6) : (L.last + 1 + rnd(5)) % 6); return {t:'line', map:LMAPS[(i + 2) % 5], axis:'y', v:y, say:`${y + 1}번 줄을 눌러요!`}; }},
      {id:'B4', e:'🤖', title:'좌표 읽기', short:'엔코가 서 있는 칸의 좌표를 골라요.', need:5, gen:i => qWhere(LMAPS[i % 5])},
      {id:'B5', e:'👆', title:'좌표 누르기', short:'좌표를 보고 그 칸을 맵에서 눌러요.', need:5, gen:i => qTap(LMAPS[(i + 1) % 5])},
      {id:'B6', e:'🔁', title:'헷갈리는 짝', short:'B3과 C2처럼 헷갈리는 두 칸을 구별해요.', need:5, gen:i => { let x, y; do { x = rnd(6); y = rnd(6); } while(x === y);
        const [a, b] = shuffle(ITEMS_E).slice(0, 2), c1 = E.cell(x, y), c2 = E.cell(y, x), askA = rnd(2) === 0;
        return {t:'pair', map:LMAPS[(i + 3) % 5], marks:[[c1, a], [c2, b]], ask:askA ? c1 : c2, opts:shuffle([a, b]), ans:askA ? a : b}; }},
      {id:'B7', e:'🏰', title:'장소의 좌표', short:'맵 속 장소가 있는 칸의 좌표를 골라요.', need:5, gen:i => qPlace(LMAPS[i % 5])},
      {id:'B8', e:'🔟', title:'숫자 10개 좌표 게임', short:'맵에 흩어진 숫자 1~10의 좌표를 찾아요.', need:5, gen:(i, L) => {
        if(!i){ const cs = shuffle(Array.from({length:36}, (_, k) => E.cell(k % 6, Math.floor(k / 6)))).slice(0, 10); L.nums = cs; L.map = pick(LMAPS); }
        const n = rnd(10), c = L.nums[n];
        if(i % 2 === 0) return {t:'num', map:L.map, nums:L.nums, mode:'read', cell:c, n:n + 1, say:`${c} 칸에 있는 숫자는?`};
        const [x, y] = E.pos(c); const o = new Set([c]); if(x !== y) o.add(E.cell(y, x)); while(o.size < 3) o.add(pick(L.nums));
        return {t:'num', map:L.map, nums:L.nums, mode:'find', cell:c, n:n + 1, opts:shuffle([...o]), say:`숫자 ${n + 1}은 어느 칸에 있을까요?`}; }},
      {id:'B9', e:'💎', title:'보물 좌표 받아쓰기', short:'보물이 있는 칸의 좌표를 알파벳·숫자로 적어요.', need:5, gen:i => ({t:'dict', map:LMAPS[(i + 1) % 5], cell:E.cell(rnd(6), rnd(6)), pick:['', ''], say:'보물이 있는 칸의 좌표를 적어 봐요!'})},
      {id:'B10', e:'👣', title:'좌표 길 따라가기', short:'좌표 쪽지를 보고 칸을 차례로 눌러요.', need:3, ok:[1, 3], gen:i => { for(;;){ const mk = LMAPS[(i + 2) % 5], c = makeCourse(mk, {minD:3 + i, maxD:4 + i, obst:0}); if(!c) continue;
        const p = pathOfLen(c.start, c.goal, c.block, c.dist + (i ? 2 : 0)) || shortestPath(c.start, c.goal, c.block); return {t:'follow', map:mk, steps:p, k:0}; } }},
      {id:'BB', e:'🏴‍☠️', boss:true, title:'👑 보물섬 탐험', short:'바다맵 보물섬에서 좌표 실력을 모두 써요!', need:6, gen:i => {
        if(i === 0) return {...qPlace('sea'), boss:'🏴‍☠️ 해적 선장이 물어요'};
        if(i === 1) return {...qTap('sea'), say:'보물 지도에 적힌 칸을 눌러 땅을 파요!'};
        if(i === 2 || i === 4) return qRel();
        if(i === 3) return {t:'dict', map:'sea', cell:E.cell(rnd(6), rnd(6)), pick:['', ''], say:'보물 상자가 있는 칸의 좌표를 적어요!'};
        const c = makeCourse('sea', {minD:4, maxD:5, obst:0}); return {t:'follow', map:'sea', steps:shortestPath(c.start, c.goal, c.block), k:0}; }},
    ]},
};
const CORNERS = ['C', 'G', 'P', 'B'];
const ALL_ACTS = CORNERS.flatMap(k => LEARN[k].acts);
const actById = id => ALL_ACTS.find(a => a.id === id);

/* ================= 화면: 배움터 · 코너 ================= */
let lCorner = 'C', L = null;
const lStars = id => save.stars['L-' + id] || 0;
function cornerStars(k){ return LEARN[k].acts.reduce((a, x) => a + lStars(x.id), 0); }
const seenOf = () => (save.learnSeen = save.learnSeen || {});
function renderLearn(){
  $('#learnWho').textContent = (people.cur ? '👤 ' + people.cur + ' · ' : '') + '⭐ ' + totalStars();
  $('#cornerGrid').innerHTML = CORNERS.map((k, n) => { const c = LEARN[k], st = cornerStars(k), max = c.acts.length * MAXS;
    return `<button class="corner" data-k="${k}" style="--cc:${c.color}">
    <span class="ck">${n + 1}번째 코너</span><div class="cemo">${c.emoji}</div><h3>${esc(c.name)}</h3><p>${esc(c.sub)}</p>
    <div class="cstar">⭐ ${st} / ${max}</div><div class="cbar"><i style="width:${Math.round(st / max * 100)}%"></i></div></button>`; }).join('');
  $$('#cornerGrid .corner').forEach(b => b.onclick = () => { sfx.pick(); openCorner(b.dataset.k); });
}
function openCorner(k, noIntro){
  lCorner = k; const c = LEARN[k]; animTok++;
  if(!noIntro && !seenOf()[k]){ openIntro(k); return; }
  $('#cornerTitle').textContent = `${c.emoji} ${c.name}`; $('#cornerStars').textContent = `⭐ ${cornerStars(k)} / ${c.acts.length * MAXS}`;
  $('#actGrid').innerHTML = `<button class="scard intro-card" data-intro="1" style="--cc:${c.color}"><span class="kind" style="background:${c.color}">설명</span>
      <div class="sno">📖</div><h4>엔코의 설명</h4><p>엔코가 직접 보여 주며 ${esc(c.name.replace('?', ''))}을 알려 줘요. 따라 해 보기 한 문제도 있어요.</p><div class="stars">${seenOf()[k] ? '✅ 봤어요' : '👀 처음 볼 차례'}</div></button>` +
    c.acts.map((a, i) => `<button class="scard${a.boss ? ' boss' : ''}" data-a="${a.id}">
    <span class="kind" style="background:${a.boss ? '#c0392b' : c.color}">${a.boss ? '보스' : (i + 1) + '번'}</span>
    <div class="sno">${a.e}</div><h4>${esc(a.title)}</h4><p>${esc(a.short)}</p><div class="stars">${starStr(lStars(a.id))}</div>${a.levels ? '<div class="solved">Lv.1~5 · 단계마다 15문제</div>' : ''}</button>`).join('');
  $$('#actGrid [data-a]').forEach(b => b.onclick = () => openAct(b.dataset.a));
  $('#actGrid [data-intro]').onclick = () => openIntro(k);
  showL('corner');
}
function showL(id){ show(id); if(id === 'learn') renderLearn(); voiceBtn(); }
function voiceBtn(){ const b = $('#btnActVoice'); if(b){ b.textContent = view.voice ? '🔊 목소리 켜짐' : '🔇 목소리 꺼짐'; b.setAttribute('aria-pressed', !!view.voice); } }

/* ================= 엔코의 설명 ================= */
const lcv = () => $('#lmap');
function openIntro(k){
  const c = LEARN[k]; L = {k, intro:c.intro, card:0, a:{id:k + 'I', e:'📖', title:'엔코의 설명'}};
  $('#actTitle').textContent = `📖 ${c.name} · 엔코의 설명`; $('#actChip').textContent = `${c.emoji} ${c.name}`;
  showL('act'); renderCard();
}
function renderCard(){
  const c = L.intro[L.card], last = L.card === L.intro.length - 1;
  setLayout(true);
  $('#lpanel').innerHTML = `<div class="lcard"><div class="lc-e">${c.e}</div><h3>${c.h}</h3><p>${c.p}</p>
    <div class="lc-dots">${L.intro.map((_, i) => `<i class="${i === L.card ? 'on' : ''}"></i>`).join('')}</div>
    <div class="lc-btns">${L.card ? '<button class="ctl" id="lcPrev">◀ 앞으로</button>' : ''}<button class="ctl" id="lcSay">🔊 다시 듣기</button><button class="run" id="lcNext">${last ? '✋ 따라 해 보기 ▶' : '다음 ▶'}</button></div>
    ${last ? '' : '<button class="linklike" id="lcSkip">설명 건너뛰기 →</button>'}</div>`;
  $('#lcNext').onclick = () => { sfx.pick(); if(last) startTry(L.k); else { L.card++; renderCard(); } };
  if($('#lcPrev')) $('#lcPrev').onclick = () => { L.card--; renderCard(); };
  if($('#lcSkip')) $('#lcSkip').onclick = () => startTry(L.k);
  $('#lcSay').onclick = () => speak(plain(c.h + '. ' + c.p), true);
  speak(plain(c.h + '. ' + c.p));
  runDemo(c.demo);
}
function startTry(k){
  animTok++; const c = LEARN[k];
  L = {a:{id:k + 'T', e:'✋', title:'따라 해 보기', need:1, isTry:true, gen:() => ({...c.tryQ(), boss:'✋ 엔코와 함께 따라 해 보기 (별에는 영향 없어요)'})}, i:0, miss:0, q:null, card:-1, lock:false, k};
  $('#actTitle').textContent = `✋ ${c.name} · 따라 해 보기`; showL('act'); nextQ();
}

/* ---------- 시연 애니메이션 ---------- */
let animTok = 0;
async function runDemo(name){
  const tok = ++animTok, alive = () => tok === animTok && L && L.card >= 0;
  const w = async ms => { await sleep(ms); return alive(); };
  const cv = lcv(); await sleep(30);
  const frame = (mk, o, over) => { const g = drawMap(cv, mk, o); const ctx = cv.getContext('2d'); if(over) over(ctx, g); return g; };
  const ctr = (g, c) => { const [x, y] = E.pos(c); return [g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c]; };
  const banner = (ctx, g, text, color = '#141b3d') => { ctx.font = `900 ${g.c * .34}px sans-serif`; const tw = ctx.measureText(text).width + g.c * .5;
    ctx.fillStyle = 'rgba(255,255,255,.93)'; rr(ctx, g.S / 2 - tw / 2, g.S - g.c * .78, tw, g.c * .6, 12); ctx.fill(); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, g.S / 2, g.S - g.c * .47); };
  const line = (ctx, g, p, color, off = 0, wd = .12) => { if(p.length < 2) return; ctx.strokeStyle = color; ctx.lineWidth = g.c * wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach((c, i) => { const [x, y] = ctr(g, c); i ? ctx.lineTo(x + off, y + off) : ctx.moveTo(x + off, y + off); }); ctx.stroke(); };
  const robotAt = (c, d) => { const [x, y] = E.pos(c); return {fx:x, fy:y, ang:ROT[d]}; };
  async function walk(mk, st, start, d, code, label, extra){ // 코드를 한 블록씩 실행하며 보여 줌
    let c = start, dd = d, trail = [start];
    const draw = (txt, crash) => frame(mk, {stage:st, robot:robotAt(c, dd), crash}, (ctx, g) => { line(ctx, g, trail, 'rgba(255,179,0,.85)', 0, .09); if(extra) extra(ctx, g); if(txt) banner(ctx, g, txt); });
    draw(label); if(!await w(700)) return false;
    for(let k = 0; k < code.length; k++){ const b = code[k];
      if(b === 'F'){ const [x, y] = E.pos(c), v = E.DV[dd], nx = x + v[0], ny = y + v[1];
        if(!cellOk(nx, ny) || (st.obst || []).includes(E.cell(nx, ny))){ draw('💥 부딪혔어요!', [nx, ny]); sfx.bad(); return await w(1300) && 'crash'; }
        c = E.cell(nx, ny); trail.push(c); sfx.move(); } else { dd = E.turn(dd, b); sfx.turn(); }
      draw(`${label ? label + ' · ' : ''}${BLK[b].ic} ${BLK[b].name}`); if(!await w(650)) return false; }
    return c;
  }
  const D = {
    async cmd(){ for(;;){ frame('base', {stage:{}, robot:robotAt('C4', 'N')}, (ctx, g) => banner(ctx, g, '🤖 …명령을 기다려요')); if(!await w(1400)) return;
      if(await walk('base', {}, 'C4', 'N', ['F', 'F', 'R', 'F'], '명령 받았어요!') === false) return; if(!await w(900)) return; } },
    async blocks(){ for(;;){ for(const b of ['F', 'L', 'R']){ frame('base', {stage:{}, robot:robotAt('C4', 'N')}, (ctx, g) => banner(ctx, g, `${BLK[b].ic} ${BLK[b].name}: ${BLK[b].desc}`)); if(!await w(900)) return;
      if(await walk('base', {}, 'C4', 'N', [b], '') === false) return; if(!await w(700)) return; } } },
    async order(){ const goal = 'D3', st = {goal:{cell:goal}};
      for(;;){ let r = await walk('base', st, 'B5', 'N', ['F', 'F', 'R', 'F', 'F'], '코드 ①'); if(r === false) return;
        frame('base', {stage:st, robot:robotAt(r, 'E')}, (ctx, g) => banner(ctx, g, r === goal ? '① 도착 성공! 🎉' : '①은 다른 곳')); if(!await w(1400)) return;
        r = await walk('base', st, 'B5', 'N', ['R', 'F', 'F', 'F', 'F'], '코드 ② (순서만 바꿈)'); if(r === false) return;
        frame('base', {stage:st, robot:robotAt(r === 'crash' ? 'B5' : r, 'E')}, (ctx, g) => banner(ctx, g, '순서가 바뀌면 다른 곳에 가요!', '#c0392b')); if(!await w(2000)) return; } },
    async bug(){ const st = {goal:{cell:'E2'}, obst:['C2']};
      for(;;){ let r = await walk('base', st, 'A4', 'E', ['F', 'L', 'F', 'F', 'R', 'F', 'F'], '🐞 버그 있는 코드'); if(r === false) return;
        frame('base', {stage:st, robot:robotAt('A4', 'E')}, (ctx, g) => banner(ctx, g, '🔧 2번째 블록을 고쳐요: 좌회전 → 전진')); if(!await w(1600)) return;
        r = await walk('base', st, 'A4', 'E', ['F', 'F', 'F', 'L', 'F', 'F', 'R', 'F'], '고친 코드'); if(r === false) return;
        frame('base', {stage:st, robot:robotAt('E2', 'E')}, (ctx, g) => banner(ctx, g, '디버깅 성공! 🎉')); if(!await w(1800)) return; } },
    async board(){ const code = ['F', 'F', 'R', 'F', 'F', 'L', 'F', 'P'];
      for(;;){ for(let n = 0; n <= code.length; n++){ const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, S = cv.clientWidth; if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)){ cv.width = cv.height = Math.round(S * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#e9d3a8'; ctx.fillRect(0, 0, S, S); const cw = S / 5.2, gap = cw * .3, ox = (S - (cw * 4 + gap * 3)) / 2, oy = S * .12;
        for(let i = 0; i < 16; i++){ const r = Math.floor(i / 4), c = r % 2 === 0 ? i % 4 : 3 - i % 4, x = ox + c * (cw + gap), y = oy + r * (cw * .9 + gap * .4);
          ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 3; rr(ctx, x, y, cw, cw * .78, 10); ctx.fill(); ctx.stroke();
          if(i < n && code[i]){ const k = code[i], col = {F:'#43b97f', L:'#f2b705', R:'#e5533d', P:'#3d7be0'}[k]; ctx.fillStyle = col; rr(ctx, x + 5, y + 5, cw - 10, cw * .78 - 10, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${cw * .36}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(BLK[k].ic, x + cw / 2, y + cw * .39); }
          else { ctx.fillStyle = '#b39a6b'; ctx.font = `800 ${cw * .26}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, x + cw / 2, y + cw * .39); }
          if(i % 4 !== 3){ const ax = r % 2 === 0 ? x + cw + gap / 2 : x - gap / 2; ctx.fillStyle = '#8a6a35'; ctx.font = `900 ${gap * .7}px sans-serif`; ctx.fillText(r % 2 === 0 ? '▶' : '◀', ax, y + cw * .39); }
          else if(r < 3){ ctx.fillStyle = '#8a6a35'; ctx.font = `900 ${gap * .7}px sans-serif`; ctx.fillText('▼', x + cw / 2, y + cw * .78 + gap * .3); } }
        ctx.fillStyle = '#6b4a1e'; ctx.font = `900 ${S * .045}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('나무로봇 보드: 1·2·3·4 → 8·7·6·5 → 9…', S / 2, S * .06);
        if(n) sfx.pick(); if(!await w(650)) return; } if(!await w(1500)) return; } },
    async think(){ for(;;){ const st = {start:'A5', goal:{cell:'E2'}, obst:['C4', 'C3', 'D2']};
      frame('base', {stage:st, robot:robotAt('A5', 'N')}, (ctx, g) => banner(ctx, g, '🤔 어떻게 갈까?')); if(!await w(1500)) return;
      const p = shortestPath('A5', 'E2', new Set(st.obst));
      for(let k = 2; k <= p.length; k++){ frame('base', {stage:st, robot:robotAt('A5', 'N')}, (ctx, g) => { line(ctx, g, p.slice(0, k), '#ffb300'); banner(ctx, g, '💡 방법을 생각해요 = 알고리즘'); }); if(!await w(260)) return; }
      if(await walk('base', st, 'A5', 'N', pathToCode(p, 'N'), '생각한 대로 출발!') === false) return; if(!await w(1200)) return; } },
    async paths3(){ const st = {start:'A6', goal:{cell:'D3'}, obst:['B5']}, b = new Set(st.obst), col = ['#e5533d', '#2f80ed', '#9b51e0'];
      const ps = [shortestPath('A6', 'D3', b), pathOfLen('A6', 'D3', b, 8), pathOfLen('A6', 'D3', b, 10)].filter(Boolean);
      for(;;){ for(let n = 1; n <= ps.length; n++){ frame('base', {stage:st, robot:robotAt('A6', 'N')}, (ctx, g) => { ps.slice(0, n).forEach((p, k) => line(ctx, g, p, col[k], (k - 1) * g.c * .15, .09)); banner(ctx, g, `길 ${n}개!`); }); if(!await w(1100)) return; } if(!await w(1500)) return; } },
    async count(){ const st = {start:'A6', goal:{cell:'D3'}, obst:['B5']}, b = new Set(st.obst); const p0 = shortestPath('A6', 'D3', b), p1 = pathOfLen('A6', 'D3', b, 8);
      for(;;){ for(const [p, col, nm] of [[p1, '#2f80ed', '파란 길'], [p0, '#e5533d', '빨간 길']]){
        for(let k = 1; k < p.length; k++){ frame('base', {stage:st}, (ctx, g) => { line(ctx, g, p, col, 0, .08); p.slice(1, k + 1).forEach((c, i) => { const [x, y] = ctr(g, c); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, g.c * .18, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${g.c * .22}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, x, y + 1); }); banner(ctx, g, `${nm}: ${k}칸`); }); if(!await w(330)) return; }
        if(!await w(900)) return; }
      frame('base', {stage:st}, (ctx, g) => { line(ctx, g, p0, '#e5533d'); banner(ctx, g, `빨간 길이 더 짧아요! (${p0.length - 1}칸)`); }); if(!await w(2000)) return; } },
    async rule(){ const st = {obst:['D4', 'B4', 'B1']};
      for(;;){ let c = 'D6', d = 'N', trail = ['D6']; const block = new Set(st.obst);
        for(let s = 0; s < 9; s++){ const [x, y] = E.pos(c), v = E.DV[d], nx = x + v[0], ny = y + v[1], blocked = !cellOk(nx, ny) || block.has(E.cell(nx, ny));
          frame('base', {stage:st, robot:robotAt(c, d)}, (ctx, g) => { line(ctx, g, trail, 'rgba(255,179,0,.85)', 0, .09); banner(ctx, g, blocked ? '막혔다! → ↰ 좌회전' : '안 막혔다 → ⬆ 전진', blocked ? '#c0392b' : '#1d7a4f'); });
          if(!await w(800)) return; if(blocked){ d = E.turn(d, 'L'); sfx.turn(); } else { c = E.cell(nx, ny); trail.push(c); sfx.move(); } }
        if(!await w(1000)) return; } },
    async teeth(){ const s = ORDER_TEETH[0]; for(;;){ for(let n = 1; n <= s.length; n++){ const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, S = cv.clientWidth; if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#fff8e1'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${S * .06}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('양치하기 알고리즘', S / 2, S * .1);
      s.slice(0, n).forEach((st, k) => { const y = S * .22 + k * S * .19; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; rr(ctx, S * .12, y, S * .76, S * .15, 14); ctx.fill(); ctx.stroke();
        emojiAt(ctx, st[0], S * .22, y + S * .075, S * .09); ctx.fillStyle = '#141b3d'; ctx.font = `800 ${S * .05}px sans-serif`; ctx.textAlign = 'left'; ctx.fillText(`${k + 1}. ${st[1]}`, S * .3, y + S * .078); ctx.textAlign = 'center'; });
      sfx.pick(); if(!await w(900)) return; } if(!await w(1800)) return; } },
    async group(){ const seq = ['🍎', '🍌', '🍎', '🍌', '🍎', '🍌']; for(;;){ for(let ph = 0; ph < 4; ph++){ emojiRow(seq, ph >= 1 ? 2 : 0, ph >= 2 ? Math.min(3, ph - 1) : 0, ph === 3 ? '묶음 🍎🍌 이 3번 되풀이!' : ph ? '묶음을 찾아요' : '무엇이 되풀이될까?'); if(!await w(1300)) return; } } },
    async missing(){ const seq = ['🔴', '🟡', '🔵', '🔴', '🟡', '🔵', '🔴', '❓']; for(;;){ emojiRow(seq, 3, 0, '❓에는 무엇이 올까?'); if(!await w(1600)) return; emojiRow(seq, 3, 2, '🔴🟡🔵 묶음이 되풀이…'); if(!await w(1500)) return; emojiRow(seq.slice(0, 7).concat('🟡'), 3, 3, '정답은 🟡!'); sfx.ok(); if(!await w(1800)) return; } },
    async colorrule(){ const C = ['#ff6b5a', '#4d9cf0'];
      for(;;){ const cells = {}; for(let k = 0; k <= 9; k++){ gridDraw(3, cells, k === 4 ? {bad:'1,1'} : null, k === 4 ? '✖ 옆 칸이 같은 색! 다시 골라요' : k < 9 ? '맞닿은 칸은 다른 색으로' : '완성! 규칙을 지켰어요 🎉');
          if(!await w(k === 4 ? 1500 : 600)) return; if(k < 9){ const x = k % 3, y = Math.floor(k / 3); cells[x + ',' + y] = C[(x + y) % 2]; sfx.pick(); } }
        if(!await w(1500)) return; } },
    async codepat(){ const code = 'FFRFFRFFR'; for(;;){ for(let ph = 0; ph < 3; ph++){ codeRow(code, ph, ph === 0 ? '⬆⬆↱ 가 보이나요?' : ph === 1 ? '3번 되풀이!' : '함수 ◉ = ⬆⬆↱ → ◉ ◉ ◉ 로 짧게!'); if(!await w(1600)) return; } } },
    async axes(){ for(;;){ for(let t = 0; t <= 6; t++){ frame('base', {stage:{}}, (ctx, g) => { ctx.lineWidth = 4; ctx.strokeStyle = '#ffc928'; ctx.strokeRect(g.ox, 1, g.c * Math.min(6, t), g.lab - 2); banner(ctx, g, '위쪽은 알파벳 A B C D E F'); }); if(!await w(260)) return; }
      if(!await w(700)) return; for(let t = 0; t <= 6; t++){ frame('base', {stage:{}}, (ctx, g) => { ctx.lineWidth = 4; ctx.strokeStyle = '#5ec8f2'; ctx.strokeRect(1, g.oy, g.lab - 2, g.c * Math.min(6, t)); banner(ctx, g, '왼쪽은 숫자 1 2 3 4 5 6'); }); if(!await w(260)) return; } if(!await w(1200)) return; } },
    C4:() => animCoord('C4', tok), A1:() => animCoord('A1', tok),
    async pair(){ for(;;){ for(const [c, col] of [['B3', '#b04cff'], ['C2', '#ff7a00']]){ const [x, y] = E.pos(c);
      for(let t = 0; t <= 1.001; t += .1){ frame('base', {stage:{}}, (ctx, g) => { ctx.fillStyle = 'rgba(255,201,40,.4)'; ctx.fillRect(g.ox + x * g.c, g.oy, g.c, g.c * 6 * Math.min(1, t * 1.5)); ctx.fillStyle = 'rgba(94,200,242,.4)'; ctx.fillRect(g.ox, g.oy + y * g.c, g.c * 6 * Math.max(0, t * 1.5 - .5), g.c);
        if(t > .95){ boxAt(ctx, g, x, y, col, 4); ctx.fillStyle = col; ctx.font = `900 ${g.c * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c); } banner(ctx, g, `${c}: ${c[0]} 줄 먼저, ${c.slice(1)}번 줄 다음`); }); if(!await w(110)) return; } if(!await w(1300)) return; }
      frame('base', {stage:{}}, (ctx, g) => { [['B3', '#b04cff'], ['C2', '#ff7a00']].forEach(([c, col]) => { const [x, y] = E.pos(c); boxAt(ctx, g, x, y, col, 4); ctx.fillStyle = col; ctx.font = `900 ${g.c * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c); }); banner(ctx, g, 'B3과 C2는 다른 칸!', '#c0392b'); }); if(!await w(2000)) return; } },
    async goto(){ for(;;){ let c = 'A1', d = 'E'; for(const tgt of ['D2', 'D5', 'B4']){ frame('base', {stage:{goal:{cell:tgt}}, robot:robotAt(c, d)}, (ctx, g) => banner(ctx, g, `📣 엔코야, ${tgt}로 가!`)); speakSoft(`${tgt[0]} ${tgt.slice(1)}`); if(!await w(1300)) return;
      const p = shortestPath(c, tgt, new Set()), code = pathToCode(p, d); const r = await walk('base', {goal:{cell:tgt}}, c, d, code, `${tgt}로 가는 중`); if(r === false) return; d = lastDir(p); c = tgt; if(!await w(700)) return; } } },
  };
  function canvasBox(){ const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, S = cv.clientWidth; if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, S, S); return [ctx, S]; }
  function caption(ctx, S, text){ ctx.fillStyle = '#141b3d'; ctx.font = `900 ${S * .055}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, S / 2, S * .85); }
  function emojiRow(seq, unit, boxes, text){ const [ctx, S] = canvasBox(), n = seq.length, cw = S * .9 / n, ox = S * .05, y = S * .45;
    for(let b = 0; b < boxes; b++){ ctx.strokeStyle = ['#e5533d', '#2f80ed', '#2ebd7a'][b % 3]; ctx.lineWidth = 4; rr(ctx, ox + b * unit * cw + 3, y - cw * .7, unit * cw - 6, cw * 1.4, 12); ctx.stroke(); }
    seq.forEach((e, k) => emojiAt(ctx, e, ox + (k + .5) * cw, y, cw * .7)); caption(ctx, S, text); }
  function gridDraw(n, cells, o, text){ const [ctx, S] = canvasBox(), cw = S * .6 / n, ox = S * .2, oy = S * .12;
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){ const k = x + ',' + y; ctx.fillStyle = cells[k] || '#fff'; ctx.strokeStyle = '#141b3d'; ctx.lineWidth = 2; ctx.fillRect(ox + x * cw, oy + y * cw, cw, cw); ctx.strokeRect(ox + x * cw, oy + y * cw, cw, cw);
      if(o && o.bad === k){ ctx.fillStyle = '#ff6b5a'; ctx.fillRect(ox + x * cw, oy + y * cw, cw, cw); emojiAt(ctx, '✖️', ox + (x + .5) * cw, oy + (y + .5) * cw, cw * .5); } }
    caption(ctx, S, text); }
  function codeRow(code, ph, text){ const [ctx, S] = canvasBox(), n = code.length, cw = S * .9 / n, ox = S * .05, y = S * .4;
    if(ph >= 1) for(let b = 0; b < 3; b++){ ctx.strokeStyle = '#3d7be0'; ctx.lineWidth = 4; rr(ctx, ox + b * 3 * cw + 2, y - cw * .75, 3 * cw - 4, cw * 1.5, 10); ctx.stroke(); }
    [...code].forEach((k, i) => { ctx.fillStyle = {F:'#43b97f', L:'#f2b705', R:'#e5533d'}[k]; rr(ctx, ox + i * cw + 4, y - cw * .45, cw - 8, cw * .9, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${cw * .45}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(BLK[k].ic, ox + (i + .5) * cw, y); });
    if(ph === 2){ for(let b = 0; b < 3; b++){ ctx.fillStyle = '#3d7be0'; ctx.beginPath(); ctx.arc(S * (.35 + b * .15), S * .66, S * .055, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${S * .05}px sans-serif`; ctx.fillText('◉', S * (.35 + b * .15), S * .662); } }
    caption(ctx, S, text); }
  if(D[name]) await D[name]();
}
function speakSoft(t){ if(view.voice) speak(t); }
async function animCoord(cell, tok){
  const [x, y] = E.pos(cell), cv = lcv(), alive = () => tok === animTok && L && L.card >= 0;
  const frame = (colK, rowK) => { const g = drawMap(cv, 'base', {stage:{}}); const ctx = cv.getContext('2d');
    if(colK > 0){ ctx.fillStyle = 'rgba(255,201,40,.42)'; ctx.fillRect(g.ox + x * g.c, g.oy, g.c, g.c * 6 * Math.min(1, colK)); }
    if(rowK > 0){ ctx.fillStyle = 'rgba(94,200,242,.42)'; ctx.fillRect(g.ox, g.oy + y * g.c, g.c * 6 * Math.min(1, rowK), g.c); }
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffc928'; ctx.strokeRect(g.ox + x * g.c, 1, g.c, g.lab - 2);
    ctx.strokeStyle = '#5ec8f2'; ctx.strokeRect(1, g.oy + y * g.c, g.lab - 2, g.c);
    if(colK >= 1 && rowK >= 1){ boxAt(ctx, g, x, y, '#b04cff', 4); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${g.c * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cell, g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c); } };
  for(;;){ for(let t = 0; t <= 1.001; t += .05){ if(!alive()) return; frame(t, 0); await sleep(30); }
    for(let t = 0; t <= 1.001; t += .05){ if(!alive()) return; frame(1, t); await sleep(30); }
    await sleep(1600); }
}

/* ---------- 🎬 엔코의 생활 영상 (샌드위치 만들기 · 양치하기) ----------
   카드 순서대로 한 장면씩, 실제로 하는 모습처럼 그림을 움직여 보여 준다. */
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.max(0, Math.min(1, t));
function canvasSq(cv){ const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, S = cv.clientWidth || 300;
  if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, S]; }
function stepCard(ctx, S, n, total, st, k){
  ctx.globalAlpha = clamp01(k * 3); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 3; rr(ctx, S * .03, S * .03, S * .5, S * .12, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef6d54'; ctx.beginPath(); ctx.arc(S * .09, S * .09, S * .038, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${S * .042}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, S * .09, S * .092);
  emojiAt(ctx, st[0], S * .17, S * .09, S * .06); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${S * .04}px sans-serif`; ctx.textAlign = 'left'; ctx.fillText(st[1], S * .21, S * .092); ctx.textAlign = 'center'; ctx.globalAlpha = 1;
  for(let j = 0; j < total; j++){ ctx.fillStyle = j < n ? '#2ebd7a' : '#dfe4ef'; ctx.beginPath(); ctx.arc(S / 2 + (j - (total - 1) / 2) * S * .055, S * .965, S * .016, 0, 7); ctx.fill(); }
}
/* ----- 샌드위치 ----- */
const SW = {cx:.64, base:.80, w:.40};
const TH = {bread:.039, butter:.0135, jam:.018, lettuce:.03, egg:.027, cheese:.024, tomato:.03, ham:.024, cucumber:.022}; // 재료 두께 (v3.3: 1.5배)
const DROP = {'🥬':'lettuce', '🧀':'cheese', '🍅':'tomato', '🥓':'ham', '🥒':'cucumber'}; // 위에서 떨어뜨려 올리는 재료
function breadSlice(ctx, S, x, y, w, toasted, top){ // 식빵 한 장 (옆에서 본 모습)
  const h = S * TH.bread; ctx.fillStyle = toasted ? '#d9a053' : '#f6dcaa'; ctx.strokeStyle = toasted ? '#9a5f22' : '#c98a4b'; ctx.lineWidth = 3;
  rr(ctx, x - w / 2, y - h, w, h, h / 2); ctx.fill(); ctx.stroke();
  if(top){ ctx.fillStyle = toasted ? '#b9782e' : '#e3b26e'; rr(ctx, x - w / 2 + 3, y - h, w - 6, h * .35, h / 3); ctx.fill(); }
  return h;
}
function layerDraw(ctx, S, L, x, y, w){ // 쌓인 재료 하나 그리고 두께를 돌려준다
  if(L.k === 'bread') return breadSlice(ctx, S, x, y, w, L.toasted, L.top);
  if(L.k === 'butter'){ const h = S * TH.butter; ctx.fillStyle = '#ffe27a'; rr(ctx, x - w / 2 + 4, y - h, (w - 8) * (L.p ?? 1), h, h / 2); ctx.fill(); return h; }
  if(L.k === 'jam'){ const h = S * TH.jam; ctx.fillStyle = '#d6334a'; rr(ctx, x - w / 2 + 4, y - h, (w - 8) * (L.p ?? 1), h, h / 2); ctx.fill(); return h; }
  if(L.k === 'lettuce'){ const h = S * TH.lettuce; ctx.fillStyle = '#69c04a'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 6, y);
    for(let i = 0; i <= 12; i++){ const px = x - w / 2 - 6 + (w + 12) * i / 12; ctx.lineTo(px, y - h - (i % 2 ? S * .012 : 0)); } ctx.lineTo(x + w / 2 + 6, y); ctx.closePath(); ctx.fill(); return h; }
  if(L.k === 'cheese'){ const h = S * TH.cheese; ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#e0a312'; ctx.lineWidth = 2; rr(ctx, x - w / 2 - 4, y - h, w + 8, h, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w * .18, y); ctx.lineTo(x + w * .3, y + h * .9); ctx.lineTo(x + w * .42, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8ae1f'; [-.3, -.05, .2].forEach(k => { ctx.beginPath(); ctx.arc(x + w * k, y - h / 2, h * .22, 0, 7); ctx.fill(); }); return h; }
  if(L.k === 'tomato'){ const h = S * TH.tomato; for(let i = 0; i < 3; i++){ const cx = x - w * .3 + i * w * .3; ctx.fillStyle = '#e5392f'; rr(ctx, cx - w * .16, y - h, w * .32, h, h / 2); ctx.fill(); ctx.fillStyle = '#ff8a7a'; rr(ctx, cx - w * .1, y - h * .7, w * .2, h * .3, h * .15); ctx.fill(); } return h; }
  if(L.k === 'ham'){ const h = S * TH.ham; ctx.fillStyle = '#f29ab0'; ctx.strokeStyle = '#d96f8b'; ctx.lineWidth = 2; rr(ctx, x - w / 2 - 6, y - h, w + 12, h, h / 2); ctx.fill(); ctx.stroke(); return h; }
  if(L.k === 'cucumber'){ const h = S * TH.cucumber; for(let i = 0; i < 5; i++){ const cx = x - w * .38 + i * w * .19; ctx.fillStyle = '#3f9b4b'; rr(ctx, cx - w * .1, y - h, w * .2, h, h / 2); ctx.fill(); ctx.fillStyle = '#c9ecb0'; rr(ctx, cx - w * .075, y - h * .8, w * .15, h * .6, h * .3); ctx.fill(); } return h; }
  if(L.k === 'egg'){ const h = S * TH.egg; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w * .46, h * .7, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.ellipse(x + w * .05, y - h * .75, w * .1, h * .45, 0, 0, 7); ctx.fill(); return h; }
  return 0;
}
function stackDraw(ctx, S, layers, x, yb, w, split){
  const draw = (dx) => { let y = yb; layers.forEach(L => { y -= layerDraw(ctx, S, L, x + dx, y, w); }); return y; };
  if(!split) return draw(0);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x * 1 , S); ctx.clip(); draw(-split); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, 0, S, S); ctx.clip(); draw(split); ctx.restore();
}
function sandwichScene(ctx, S, st, sc, step, t){
  ctx.fillStyle = '#fff8e1'; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#f2e3c2'; ctx.fillRect(0, S * .86, S, S * .14); // 식탁
  const X = S * SW.cx, W = S * SW.w; let base = S * SW.base;
  if(sc.plate){ const k = sc.plate; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(X, S * .835, S * .27 * k, S * .045 * k, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { ctx.fillStyle = '#c98f55'; rr(ctx, X - S * .27, S * .81, S * .54, S * .05, 10); ctx.fill(); ctx.fillStyle = '#b0773f'; ctx.fillRect(X - S * .27, S * .845, S * .54, S * .015); } // 도마
  drawEnko(ctx, S * .15, S * .72, S * .2, 'S');
  const e = step[0], T = ease(t);
  // 지난 재료 + 지금 재료
  const layers = sc.layers.slice();
  if(e === '🍞' && !sc.layers.length){ const y = lerp(S * .25, base, T); breadSlice(ctx, S, X, y, W, false, false); }
  else if(e === '🔥'){ // 토스터에 굽기
    ctx.fillStyle = '#b8c2d6'; rr(ctx, S * .3, S * .38, S * .26, S * .2, 14); ctx.fill(); ctx.fillStyle = '#8590a8'; ctx.fillRect(S * .33, S * .38, S * .2, S * .02);
    const up = t < .35 ? -t / .35 : t < .7 ? -1 : -1 + (t - .7) / .3; const by = S * .4 + up * -S * .0 + (t < .35 ? lerp(S * .3, S * .44, t / .35) - S * .4 : t < .7 ? S * .04 : lerp(S * .44, S * .3, (t - .7) / .3) - S * .4);
    if(t > .35 && t < .7){ emojiAt(ctx, '🔥', S * .43, S * .62, S * .06); }
    if(t < .9){ ctx.save(); ctx.translate(S * .43, by); ctx.rotate(Math.PI / 2); breadSlice(ctx, S, 0, S * .013, S * .2, t > .6, false); ctx.restore(); }
    else breadSlice(ctx, S, X, base, W, true, false);
  }
  stackDraw(ctx, S, layers, X, base, W, sc.split || 0);
  let top = base; layers.forEach(L => { top -= S * (TH[L.k] || 0); });
  if(e === '🧈' || e === '🍓'){ // 칼·숟가락으로 펴 바르기
    const p = clamp01(t * 1.15); layerDraw(ctx, S, {k:e === '🧈' ? 'butter' : 'jam', p}, X, top, W);
    const kx = X - W / 2 + W * p, ky = top - S * .03 + Math.sin(t * 30) * S * .004;
    if(e === '🧈'){ ctx.fillStyle = '#ffe27a'; rr(ctx, S * .28, S * .55, S * .12, S * .06, 6); ctx.fill(); ctx.strokeStyle = '#d6b84a'; ctx.stroke(); }
    else { ctx.fillStyle = '#d6334a'; ctx.beginPath(); ctx.ellipse(S * .34, S * .6, S * .05, S * .035, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(-.5); ctx.fillStyle = '#c7ccd6'; rr(ctx, -S * .005, -S * .07, S * .02, S * .07, 4); ctx.fill(); ctx.fillStyle = '#8b5a2b'; rr(ctx, -S * .006, -S * .12, S * .022, S * .05, 4); ctx.fill(); ctx.restore();
  }
  if(DROP[e]){ const y = lerp(S * .3, top, T); layerDraw(ctx, S, {k:DROP[e]}, X, y, W); }
  if(e === '🍳'){ // 프라이팬에서 달걀을 익혀 올리기
    const px = S * .33, py = S * .5; ctx.fillStyle = '#3a3f4a'; ctx.beginPath(); ctx.ellipse(px, py, S * .12, S * .045, 0, 0, 7); ctx.fill(); ctx.fillRect(px - S * .27, py - S * .008, S * .15, S * .016);
    if(t < .55){ const k = clamp01(t / .3); ctx.globalAlpha = k; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px, py - S * .01, S * .08 * k, S * .028 * k, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.ellipse(px + S * .01, py - S * .015, S * .022, S * .013, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      for(let i = 0; i < 3; i++){ ctx.fillStyle = 'rgba(200,200,200,.6)'; ctx.beginPath(); ctx.arc(px - S * .04 + i * S * .04, py - S * .06 - ((t * 200 + i * 20) % 30) / 30 * S * .06, S * .01, 0, 7); ctx.fill(); } }
    else { const k = ease(clamp01((t - .55) / .45)), x = lerp(px, X, k), y = lerp(py, top, k) - Math.sin(k * Math.PI) * S * .15; layerDraw(ctx, S, {k:'egg'}, x, y, W * lerp(.5, 1, k)); }
  }
  if(e === '🍞' && sc.layers.length){ const y = lerp(S * .22, top, T); breadSlice(ctx, S, X, y, W, sc.toast, true); }
  if(e === '🔪'){ const ky = lerp(S * .3, base + S * .01, clamp01(t / .6)); ctx.strokeStyle = 'rgba(192,57,43,.5)'; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(X, top - S * .03); ctx.lineTo(X, base); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(X + S * .012, ky); ctx.fillStyle = '#c7ccd6'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(S * .05, -S * .02); ctx.lineTo(S * .05, -S * .1); ctx.lineTo(0, -S * .1); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8b5a2b'; rr(ctx, S * .005, -S * .17, S * .04, S * .07, 5); ctx.fill(); ctx.restore(); }
  if(e === '🙌'){ // 손 씻기
    ctx.fillStyle = '#cfd6e6'; ctx.fillRect(S * .27, S * .25, S * .04, S * .1); ctx.fillRect(S * .27, S * .25, S * .1, S * .03);
    for(let i = 0; i < 5; i++){ const yy = S * .3 + ((t * 300 + i * 25) % 100) / 100 * S * .22; ctx.fillStyle = '#5ec8f2'; ctx.beginPath(); ctx.arc(S * .35 + (i % 2) * S * .01, yy, S * .008, 0, 7); ctx.fill(); }
    emojiAt(ctx, '🙌', S * .35 + Math.sin(t * 25) * S * .02, S * .52, S * .1); for(let i = 0; i < 4; i++) emojiAt(ctx, '🫧', S * (.28 + i * .05), S * .44 - ((t * 2 + i * .3) % 1) * S * .1, S * .035);
  }
  if(e === '🍽️'){ /* 접시는 sc.plate로 커짐 */ }
}
function sandwichApply(sc, e, t){ // 장면이 끝난 뒤 남는 상태
  if(e === '🍞') sc.layers.push({k:'bread', top:sc.layers.length > 0, toasted:sc.layers.length > 0 && sc.toast});
  if(e === '🔥'){ sc.layers.push({k:'bread', toasted:true}); sc.toast = true; }
  if(e === '🧈') sc.layers.push({k:'butter'}); if(e === '🍓') sc.layers.push({k:'jam'}); if(DROP[e]) sc.layers.push({k:DROP[e]}); if(e === '🍳') sc.layers.push({k:'egg'});
  if(e === '🔪') sc.split = 8; if(e === '🍽️') sc.plate = 1;
}
/* ----- 양치하기 ----- */
function brush(ctx, S, x, y, ang, paste){ ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#3d7be0'; rr(ctx, -S * .13, -S * .012, S * .16, S * .024, 6); ctx.fill();
  ctx.fillStyle = '#f2f5fb'; for(let i = 0; i < 6; i++) ctx.fillRect(S * .03 + i * S * .008, -S * .03, S * .005, S * .02);
  if(paste){ ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7fd3f7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(S * .052, -S * .036, S * .028 * paste, S * .012 * paste, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore(); }
function tube(ctx, S, x, y, ang, capOff, squeeze){ ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7fd3f7'; ctx.lineWidth = 3; rr(ctx, -S * .09, -S * .025 * (1 - squeeze * .4), S * .14, S * .05 * (1 - squeeze * .4), 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef6d54'; ctx.fillRect(-S * .09, -S * .025, S * .025, S * .05);
  if(!capOff){ ctx.fillStyle = '#2ebd7a'; rr(ctx, S * .05, -S * .015, S * .03, S * .03, 4); ctx.fill(); }
  ctx.restore(); }
function teethScene(ctx, S, st, sc, step, t){
  ctx.fillStyle = '#e8f6fb'; ctx.fillRect(0, 0, S, S); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
  for(let i = 1; i < 8; i++){ ctx.beginPath(); ctx.moveTo(0, S * i / 8); ctx.lineTo(S, S * i / 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(S * i / 8, 0); ctx.lineTo(S * i / 8, S); ctx.stroke(); }
  // 세면대
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b8c9d9'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(S * .3, S * .82, S * .22, S * .06, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cfd6e6'; ctx.fillRect(S * .28, S * .62, S * .035, S * .14); ctx.fillRect(S * .28, S * .62, S * .1, S * .03);
  // 컵
  const cupX = sc.cupX ?? S * .58, cupY = sc.cupY ?? S * .78; ctx.fillStyle = '#ffd23f'; rr(ctx, cupX - S * .035, cupY - S * .07, S * .07, S * .08, 6); ctx.fill();
  const e = step[0], T = ease(t), mx = S * .72, my = S * .27; // 엔코 입 근처
  drawEnko(ctx, S * .72, S * .42, S * .36, 'S');
  // 거품
  const foam = sc.foam || 0; if(foam){ ctx.fillStyle = 'rgba(255,255,255,.9)'; for(let i = 0; i < 7 * foam; i++){ ctx.beginPath(); ctx.arc(mx - S * .06 + (i * 37 % 12) / 12 * S * .12, my + S * .02 + (i * 53 % 7) / 7 * S * .04, S * .012, 0, 7); ctx.fill(); } }
  const water = (x, y0, n, len) => { for(let i = 0; i < n; i++){ const yy = y0 + ((t * 300 + i * 23) % 100) / 100 * len; ctx.fillStyle = '#5ec8f2'; ctx.beginPath(); ctx.arc(x + (i % 2) * S * .008, yy, S * .008, 0, 7); ctx.fill(); } };
  let bx = sc.inCup ? S * .6 : S * .3, by = sc.inCup ? S * .7 : S * .45, ba = sc.inCup ? -Math.PI / 2 : 0, paste = sc.paste || 0;
  if(e === '🙌'){ water(S * .365, S * .66, 6, S * .14); emojiAt(ctx, '🙌', S * .37 + Math.sin(t * 25) * S * .02, S * .75, S * .09); for(let i = 0; i < 3; i++) emojiAt(ctx, '🫧', S * (.3 + i * .06), S * .7 - ((t * 2 + i * .3) % 1) * S * .1, S * .03); }
  if(e === '🧴'){ tube(ctx, S, S * .3, S * .3, 0, t > .5, 0); if(t > .3){ const k = clamp01((t - .3) / .5); ctx.save(); ctx.translate(S * .37 + k * S * .06, S * .3 - Math.sin(k * Math.PI) * S * .08); ctx.rotate(k * 3); ctx.fillStyle = '#2ebd7a'; rr(ctx, -S * .015, -S * .015, S * .03, S * .03, 4); ctx.fill(); ctx.restore(); } }
  else if(e === '🪥'){ tube(ctx, S, S * .32, S * .36, -.5, true, clamp01(t * 1.5)); paste = clamp01((t - .2) / .6); }
  else tube(ctx, S, S * .14, S * .3, 0, sc.capOff, 0);
  if(e === '😁'){ const k = clamp01(t / .25); bx = lerp(S * .3, mx - S * .02, k); by = lerp(S * .45, my + S * .045, k); ba = 0; if(t > .25){ bx += Math.sin(t * 40) * S * .03; } }
  if(e === '💧'){ const k = clamp01(t / .3), k2 = clamp01((t - .7) / .3); const cx = lerp(S * .58, mx - S * .05, k - k2), cy = lerp(S * .78, my + S * .08, k - k2);
    ctx.fillStyle = '#ffd23f'; rr(ctx, cx - S * .035, cy - S * .07, S * .07, S * .08, 6); ctx.fill(); if(t > .4) water(S * .3, S * .66, 4, S * .14); }
  if(e === '🧼'){ const k = clamp01(t / .3); bx = lerp(S * .3, S * .37, k); by = lerp(S * .45, S * .74, k); ba = 0; water(S * .365, S * .66, 6, S * .1);
    if(/꽂아/.test(step[1]) && t > .65){ const k2 = ease(clamp01((t - .65) / .35)); bx = lerp(S * .37, S * .6, k2); by = lerp(S * .74, S * .7, k2); ba = -Math.PI / 2 * k2; } }
  if(!(e === '🧴' && false)) brush(ctx, S, bx, by, ba, paste);
}
function teethApply(sc, e, step){
  if(e === '🧴') sc.capOff = true; if(e === '🪥'){ sc.paste = 1; sc.capOff = true; }
  if(e === '😁'){ sc.foam = 1; sc.paste = 0; } if(e === '💧') sc.foam = 0;
  if(e === '🧼'){ sc.paste = 0; if(/꽂아/.test(step[1])) sc.inCup = true; }
}
function storyScene(ctx, S, steps, sc, step, t){ // 엔코의 하루: 장면마다 배경·큰 그림이 움직인다
  const k = steps.indexOf(step), skies = [['#ffe9b8', '#fff7e0'], ['#cfeaff', '#f2faff'], ['#d8f5d0', '#f3fff0'], ['#ffd9e6', '#fff3f7'], ['#e3dcff', '#f6f3ff'], ['#ffe2c4', '#fff6ec']];
  const [a, b] = skies[Math.max(0, k) % skies.length], g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(S * .5, S * .86, S * .45, S * .07, 0, 0, 7); ctx.fill();
  const hop = Math.abs(Math.sin(t * Math.PI * 3)) * S * .03; drawEnko(ctx, S * .27, S * .62 - hop, S * .3, 'S');
  if(step[0]){ const sc2 = ease(clamp01(t * 2)) * (1 + Math.sin(t * Math.PI * 4) * .06), x = lerp(S * 1.1, S * .7, ease(clamp01(t * 1.6)));
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x, S * .52, S * .17 * sc2, 0, 7); ctx.fill();
    emojiAt(ctx, step[0], x, S * .52, S * .2 * sc2); }
}
async function playWatch(q){
  const tok = ++animTok, alive = () => tok === animTok && L && L.q === q && !q.watched, cv = lcv(); await sleep(40);
  const teeth = /양치/.test(q.title), sand = /샌드위치/.test(q.title), scene = teeth ? teethScene : sand ? sandwichScene : storyScene, apply = teeth ? teethApply : sand ? sandwichApply : () => {};
  const STEPS = q.watchSteps || q.steps, sc = {layers:[]}; const N = STEPS.length;
  const frame = (n, t) => { const [ctx, S] = canvasSq(cv); const st = STEPS[n - 1] || ['', '']; scene(ctx, S, STEPS, sc, st, n ? t : 0);
    stepCard(ctx, S, n, N, st, t);
    if(n >= N && t >= 1){ ctx.fillStyle = 'rgba(20,27,61,.88)'; rr(ctx, S * .08, S * .44, S * .84, S * .11, 14); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${S * .042}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.t === 'bug' ? '끝! 이제 이상한 카드를 찾아요 👉' : '끝! 이제 본 순서대로 카드를 놓아요 👉', S / 2, S * .495); } };
  frame(0, 0); if(!alive()) return; await sleep(600);
  for(let n = 1; n <= N; n++){ if(!alive()) return; sfx.pick(); speakSoft(`${n}번, ${STEPS[n - 1][1]}`);
    const dur = 2300; const t0 = performance.now();
    for(;;){ if(!alive()) return; const t = Math.min(1, (performance.now() - t0) / dur); frame(n, t); if(t >= 1) break; await sleep(33); }
    apply(sc, STEPS[n - 1][0], STEPS[n - 1]); await sleep(350); }
  if(alive()){ frame(N, 1); sfx.ok(); }
}
/* ================= 활동 실행 ================= */
const LV_N = 15, lvKey = (id, lv) => 'L-' + id + '-' + lv, lvBank = {};
function bankOf(a, lv){ const key = a.id + lv; if(lvBank[key]) return lvBank[key]; const seeds = [], seen = new Set(); // 서로 다른 문제 15개의 씨앗
  for(let s = 1; seeds.length < LV_N && s < 400; s++){ const seed = lv * 100003 + s * 7919 + a.id.charCodeAt(0) * 31 + a.id.charCodeAt(1); const q = withSeed(seed, () => a.lvGen(lv)); if(!q || (s < 300 && seen.has(q.key))) continue; seen.add(q.key); seeds.push(seed); }
  return (lvBank[key] = seeds); }
function actStars(a){ if(!a.levels) return save.stars['L-' + a.id] || 0; let t = 0; for(let lv = 1; lv <= a.levels; lv++) t += save.stars[lvKey(a.id, lv)] || 0; return t ? Math.max(1, Math.round(t / a.levels)) : 0; }
function openLevels(id){
  animTok++; const a = actById(id), k = id[0]; L = {a, k, i:0, miss:0, q:null, card:-1, lock:true, picking:true};
  $('#actTitle').textContent = `${a.e} ${a.title}`; $('#actChip').textContent = `${LEARN[k].emoji} ${LEARN[k].name}`; showL('act'); setLayout(false);
  $('#lpanel').innerHTML = `<div class="quiz-q lq">${a.e} 어느 단계에 도전할까요?</div><p class="howto lc">단계마다 문제가 ${LV_N}개 있어요. 한 번에 ${a.per}문제씩, 안 푼 문제부터 나와요.</p>
    <div class="lvgrid">${Array.from({length:a.levels}, (_, i) => { const lv = i + 1, st = save.stars[lvKey(a.id, lv)] || 0, n = (save.solved[lvKey(a.id, lv)] || []).length;
      return `<button data-lv="${lv}"><b>Lv.${lv}</b><span>${esc(a.lvInfo[i])}</span><i>${starStr(st)}</i><small>${n >= LV_N ? '🏅 15문제 모두 풀었어요' : `푼 문제 ${n}/${LV_N}`}</small></button>`; }).join('')}</div>`;
  $$('#lpanel [data-lv]').forEach(b => b.onclick = () => { sfx.pick(); startLevel(id, +b.dataset.lv); });
  speakSoft('어느 단계에 도전할까요?');
}
function startLevel(id, lv){
  animTok++; const base = actById(id), k = id[0], seeds = bankOf(base, lv), done = save.solved[lvKey(id, lv)] || [];
  const fresh = shuffle(seeds.map((_, i) => i).filter(i => !done.includes(i))), old = shuffle(seeds.map((_, i) => i).filter(i => done.includes(i)));
  const order = fresh.concat(old).slice(0, base.per).sort((x, y) => x - y);
  const a = {id, e:base.e, title:`${base.title} Lv.${lv}`, need:order.length, ok:base.ok, boss:base.boss, gen:i => withSeed(seeds[order[i]], () => base.lvGen(lv))};
  L = {a, base, lv, order, i:0, miss:0, q:null, card:-1, lock:false, k};
  $('#actTitle').textContent = `${a.e} ${a.title}`; $('#actChip').textContent = `${LEARN[k].emoji} ${LEARN[k].name}`;
  showL('act'); nextQ();
}
function openAct(id){
  if(actById(id).levels) return openLevels(id);
  animTok++; const a = actById(id), k = id[0]; L = {a, i:0, miss:0, q:null, card:-1, lock:false, k};
  $('#actTitle').textContent = `${a.e} ${a.title}`; $('#actChip').textContent = `${LEARN[k].emoji} ${LEARN[k].name}`;
  showL('act'); nextQ();
}
function nextQ(){ L.q = L.a.gen(L.i, L); L.lock = false; renderQ(); const q = L.q; speakSoft(q.say || (q.text ? plain(q.text) : q.title ? q.title + ' 순서를 맞혀 봐요!' : '')); }
function progHTML(){ return `<div class="quiz-prog">${Array.from({length:L.a.need}, (_, i) => `<i class="${i < L.i ? 'done' : ''}"></i>`).join('')}</div>`; }
function setLayout(useMap){ $('#actMain').classList.toggle('nomap', !useMap); $('#lmapWrap').hidden = !useMap; }
/* --- 맵 그리기 + 덧그림 --- */
function lDraw(){
  const q = L.q, cv = lcv(); if(!q || !q.map) return;
  const st = {themeObst:MAPS[q.map].themeObst};
  const o = {stage:st};
  if(q.t === 'draw' || q.t === 'pick' || q.t === 'code'){ st.start = q.start; st.goal = {cell:q.goal}; st.obst = q.obst; }
  if(q.t === 'where'){ if(!q.place) o.robot = {fx:E.pos(q.cell)[0], fy:E.pos(q.cell)[1], ang:0}; o.noArrow = true; if(q.place && q.done) o.reveal = q.cell; }
  if(q.t === 'code') o.robot = q.walk || {fx:E.pos(q.start)[0], fy:E.pos(q.start)[1], ang:ROT[q.dir]};
  if(q.t === 'draw') o.robot = {fx:E.pos(q.start)[0], fy:E.pos(q.start)[1], ang:0}, o.noArrow = true;
  if(q.t === 'tap' && q.done) o.reveal = q.cell;
  if(q.t === 'rel' && q.done) o.reveal = q.cell;
  if(q.t === 'rel') o.hl = q.from.c;
  if(q.robot && !o.robot){ const [rx, ry] = E.pos(q.robot.c); o.robot = q.walk || {fx:rx, fy:ry, ang:ROT[q.robot.d]}; o.noArrow = !q.robot.arrow; }
  if(q.start && !st.start) st.start = q.start; if(q.goal && !st.goal) st.goal = {cell:q.goal}; if(q.obst && !st.obst) st.obst = q.obst;
  const g = drawMap(cv, q.map, o); const ctx = cv.getContext('2d'); L.g = g;
  const ctr = c => { const [x, y] = E.pos(c); return [g.ox + (x + .5) * g.c, g.oy + (y + .5) * g.c]; };
  const line = (p, color, off = 0, w = .13) => { ctx.strokeStyle = color; ctx.lineWidth = g.c * w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    p.forEach((c, i) => { const [cx, cy] = ctr(c); i ? ctx.lineTo(cx + off, cy + off) : ctx.moveTo(cx + off, cy + off); }); ctx.stroke(); };
  if(q.t === 'draw'){ q.found.forEach(p => line(p, 'rgba(46,189,122,.45)', 0, .08)); if(q.path.length > 1) line(q.path, '#ffb300');
    q.path.slice(1).forEach((c, i) => { const [cx, cy] = ctr(c); ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .17, 0, 7); ctx.fill(); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${g.c * .2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, cx, cy + 1); }); }
  if(q.t === 'pick'){ const col = ['#e5533d', '#2f80ed', '#9b51e0'], offs = [-g.c * .17, 0, g.c * .17];
    q.paths.forEach((p, k) => line(p, col[k], offs[k], .09));
    q.paths.forEach((p, k) => { const [cx, cy] = ctr(p[Math.floor(p.length / 2)]); ctx.fillStyle = col[k]; ctx.beginPath(); ctx.arc(cx + offs[k], cy + offs[k], g.c * .15, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${g.c * .18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k + 1, cx + offs[k], cy + offs[k] + 1); }); }
  if(q.t === 'code'){ line(q.path, 'rgba(255,179,0,.85)', 0, .1); }
  if(q.t === 'line' && q.shown != null){ ctx.fillStyle = 'rgba(255,201,40,.45)'; if(q.axis === 'x') ctx.fillRect(g.ox + q.shown * g.c, g.oy, g.c, g.c * 6); else ctx.fillRect(g.ox, g.oy + q.shown * g.c, g.c * 6, g.c); }
  if(q.t === 'line'){ ctx.lineWidth = 3; ctx.strokeStyle = '#ffc928'; if(q.axis === 'x') ctx.strokeRect(g.ox, 1, g.c * 6, g.lab - 2); else ctx.strokeRect(1, g.oy, g.lab - 2, g.c * 6); }
  if(q.t === 'pair') q.marks.forEach(([c, e]) => { const [cx, cy] = ctr(c); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .36, 0, 7); ctx.fill(); emojiAt(ctx, e, cx, cy, g.c * .52); });
  if(q.t === 'num') q.nums.forEach((c, k) => { const [cx, cy] = ctr(c); ctx.fillStyle = c === q.cell && q.done ? '#ffc928' : '#fff'; ctx.strokeStyle = '#141b3d'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, g.c * .3, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${g.c * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k + 1, cx, cy + 1); });
  if(q.t === 'dict'){ const [cx, cy] = ctr(q.cell); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .36, 0, 7); ctx.fill(); emojiAt(ctx, q.map === 'sea' ? '🧰' : '💎', cx, cy, g.c * .55); }
  if(q.lines) q.lines.forEach(l => line(l.p, l.color, (l.off || 0) * g.c, l.w || .1));
  if(q.marks && q.t !== 'pair') q.marks.forEach(([c, e]) => { const [cx, cy] = ctr(c); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .33, 0, 7); ctx.fill(); emojiAt(ctx, e, cx, cy, g.c * .48); });
  if(q.ends) q.ends.forEach(([c, txt, col]) => { const [cx, cy] = ctr(c); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + g.c * .28, cy - g.c * .28, g.c * .17, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${g.c * .2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx + g.c * .28, cy - g.c * .27); });
  if(q.t === 'follow'){ if(q.k > 1) line(q.steps.slice(0, q.k), '#ffb300'); q.steps.slice(0, q.k).forEach((c, i) => { const [cx, cy] = ctr(c); ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(cx, cy, g.c * .2, 0, 7); ctx.fill(); ctx.fillStyle = '#141b3d'; ctx.font = `900 ${g.c * .2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, cx, cy + 1); });
    if(q.k >= q.steps.length){ const [cx, cy] = ctr(q.steps[q.steps.length - 1]); emojiAt(ctx, '💎', cx, cy - g.c * .05, g.c * .55); } }
}
function cellFromEvent(e){ const cv = lcv(), r = cv.getBoundingClientRect(), g = L.g; if(!g) return null;
  const x = Math.floor((e.clientX - r.left - g.ox) / g.c), y = Math.floor((e.clientY - r.top - g.oy) / g.c); return cellOk(x, y) ? E.cell(x, y) : null; }

/* --- 문제 화면 --- */
const chipCode = s => [...s].map(k => `<span class="lchip c${k}">${BLK[k].ic} ${BLK[k].name}</span>`).join('<span class="lsep">›</span>');
const chipOpt = s => [...s].map(k => `<span class="lchip c${k}">${BLK[k].name}</span>`).join('<span class="lsep">·</span>'); // 답 보기: 화살표 없이
const cardHTML = (s, extra = '') => `<span class="lcard-s ${extra}"><b>${s[0]}</b><small>${esc(s[1])}</small></span>`;
function renderQ(){
  const q = L.q, P = $('#lpanel'); const useMap = !!q.map; setLayout(useMap);
  if((q.t === 'order' || q.t === 'bug') && q.watch && !q.watched){ setLayout(true);
    P.innerHTML = progHTML() + `<div class="lbig">🎬</div><div class="quiz-q lq">${q.t === 'bug' ? `<b>${q.title}</b> 이야기를 잘 봐요.` : `엔코가 <b>${q.title}</b>를 해요.`}<br><span class="big">순서</span>를 잘 기억해요!</div>
      <p class="howto lc">${q.t === 'bug' ? '다 보면, 영상과 다른 <b>이상한 카드</b>를 찾아요.' : '다 보면 카드를 순서대로 놓아요.'} 다시 보고 싶으면 👀 다시 보기!</p><div class="lc-btns"><button class="ctl" id="lWatchAgain">🔁 처음부터 다시 보기</button><button class="run" id="lWatchGo">${q.t === 'bug' ? '🔍 이상한 카드 찾기 ▶' : '✋ 카드 놓기 시작 ▶'}</button></div>`;
    $('#lWatchGo').onclick = () => { sfx.pick(); q.watched = true; animTok++; renderQ(); speakSoft(q.t === 'bug' ? '영상과 다른 이상한 카드를 찾아요!' : '본 순서대로 카드를 눌러요!'); };
    $('#lWatchAgain').onclick = () => playWatch(q);
    playWatch(q); return; }
  let h = progHTML() + (q.boss ? `<div class="lboss">${q.boss}</div>` : '');
  switch(q.t){
    case 'ox': h += `<div class="lbig">${q.e}</div><div class="quiz-q lq">${q.text}</div><div class="quiz-opts ox"><button data-o="1">⭕<br><small>맞아요</small></button><button data-o="0">❌<br><small>아니에요</small></button></div>`; break;
    case 'choice': h += `<div class="lbig">${q.e}</div><div class="quiz-q lq">${q.text}</div><div class="quiz-opts lopts">${q.opts.map((o, k) => `<button data-o="${k}">${o}</button>`).join('')}</div>`; break;
    case 'order': h += `<div class="quiz-q lq">${q.title}: <span class="big">순서대로</span> 카드를 눌러요</div>
      <div class="lslots">${q.steps.map((s, k) => `<div class="lslot">${q.placed[k] != null ? cardHTML(q.steps[q.placed[k]], 'in') : `<span class="lnum">${k + 1}</span>`}</div>`).join('<span class="larr">▶</span>')}</div>
      <div class="ldeck">${q.deck.map(k => q.placed.includes(k) ? '' : `<button class="lcard-b" data-o="${k}">${cardHTML(q.steps[k])}</button>`).join('')}</div>${q.watch ? '<div class="lc-btns"><button class="ctl" id="lRewatch">👀 영상 다시 보기</button></div>' : ''}`; break;
    case 'bug': h += `<div class="quiz-q lq">🐞 <b>${q.title}</b> 순서에 <span class="big">이상한 카드</span>가 하나 있어요!</div>
      <div class="ldeck seq">${q.steps.map((s, k) => `<button class="lcard-b" data-o="${k}">${k === q.bug && q.fixed ? cardHTML(q.fix, 'fixed') : cardHTML(s)}</button>`).join('<span class="larr">▶</span>')}</div>
      ${q.fixed ? `<p class="lnote">✅ <b>${q.steps[q.bug][1]}</b> 대신 <b>${q.fix[0]} ${q.fix[1]}</b>(으)로 고쳤어요!</p>` : ''}${q.watch && !q.fixed ? '<div class="lc-btns"><button class="ctl" id="lRewatch">👀 영상 다시 보기</button></div>' : ''}`; break;
    case 'pattern': h += `<div class="quiz-q lq">규칙을 찾아 <span class="big">❓</span> 칸을 채워요</div>
      <div class="lpat${q.blocks ? ' blk' : ''}">${q.seq.map((s, k) => `<span class="${k === q.hole ? 'hole' : ''}">${k === q.hole ? (q.done ? patItem(s, q.blocks) : '❓') : patItem(s, q.blocks)}</span>`).join('')}</div>
      <div class="quiz-opts">${q.opts.map((o, k) => `<button data-o="${k}" class="emo">${patItem(o, q.blocks, true)}</button>`).join('')}</div>`; break;
    case 'draw': h += `<div class="quiz-q lq">${q.shortOnly ? `장애물을 피해 <span class="big">가장 짧은 길</span>을 그려요 (${q.dist}칸)` : q.three ? `서로 다른 길 <span class="big">3개</span>를 찾아요` : `출발🟥에서 도착🟦까지 <span class="big">길</span>을 그려요`}</div>
      <p class="howto lc">엔코 옆 칸부터 한 칸씩 눌러요. 그린 칸을 다시 누르면 거기까지 지워져요. ❌ 칸은 못 가요.</p>
      ${q.three ? `<div class="lfound">${[0, 1, 2].map(k => `<span class="${k < q.found.length ? 'on' : ''}">${k < q.found.length ? '✅' : '⬜'} 길 ${k + 1}</span>`).join('')}</div><p class="howto lc">가장 짧은 길보다 2칸 더 긴 길까지 괜찮아요.</p>` : ''}
      <div class="lc-btns"><button class="ctl" id="lUndo">↶ 한 칸 지우기</button><button class="ctl red" id="lClr">🗑 다시 그리기</button></div>`; break;
    case 'pick': h += `<div class="quiz-q lq">어느 길이 <span class="big">가장 짧을까요?</span></div><p class="howto lc">길마다 몇 칸을 지나는지 손가락으로 세어 봐요.</p>
      <div class="quiz-opts">${['🔴 1번 길', '🔵 2번 길', '🟣 3번 길'].slice(0, q.paths.length).map((o, k) => `<button data-o="${k}">${o}</button>`).join('')}</div>`; break;
    case 'code': h += `<div class="quiz-q lq">노란 길대로 가는 <span class="big">코드</span>는?</div><p class="howto lc">엔코의 화살표 방향을 먼저 봐요!</p>
      <div class="lcodes">${q.opts.map((o, k) => `<button data-o="${k}">${chipOpt(o)}</button>`).join('')}</div>`; break;
    case 'line': h += `<div class="quiz-q lq"><span class="big">${q.axis === 'x' ? 'ABCDEF'[q.v] : q.v + 1}</span> ${q.axis === 'x' ? '알파벳 줄' : '번 숫자 줄'}을 눌러요</div>
      <p class="howto lc">${q.axis === 'x' ? '맵 위쪽 알파벳을 찾고, 그 아래 칸 아무 곳이나 눌러요.' : '맵 왼쪽 숫자를 찾고, 그 옆 칸 아무 곳이나 눌러요.'}</p>`; break;
    case 'where': h += `<div class="quiz-q lq">${q.place ? `${q.place.emoji} <b>${josa(q.place.name, '은', '는')}</b> 어느 칸?` : `엔코가 서 있는 칸의 <span class="big">좌표</span>는?`}</div>
      <div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${o}</button>`).join('')}</div>`; break;
    case 'tap': h += `<div class="quiz-q lq">맵에서 <span class="big">${q.cell}</span> 칸을 눌러요!</div><p class="howto lc">알파벳 줄을 따라 내려가고, 숫자 줄을 따라 옆으로! 두 손가락이 만나는 칸이에요.</p>`; break;
    case 'pair': h += `<div class="quiz-q lq"><span class="big">${q.ask}</span> 칸에 있는 것은?</div><p class="howto lc">알파벳이 먼저예요. ${q.ask[0]} 줄을 먼저 찾아요!</p>
      <div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}" class="emo">${o}</button>`).join('')}</div>`; break;
    case 'num': h += q.mode === 'read' ? `<div class="quiz-q lq"><span class="big">${q.cell}</span> 칸에 있는 숫자는?</div><div class="lkeys">${Array.from({length:10}, (_, k) => `<button data-o="${k + 1}">${k + 1}</button>`).join('')}</div>`
      : `<div class="quiz-q lq">숫자 <span class="big">${q.n}</span>은 어느 칸에?</div><div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${o}</button>`).join('')}</div>`; break;
    case 'dict': h += `<div class="quiz-q lq">${q.map === 'sea' ? '🧰 보물 상자' : '💎 보물'}이 있는 칸의 좌표를 적어요</div>
      <div class="ldict"><span class="${q.pick[0] ? 'on' : ''}">${q.pick[0] || '?'}</span><span class="${q.pick[1] ? 'on' : ''}">${q.pick[1] || '?'}</span></div>
      <div class="lkeys abc">${'ABCDEF'.split('').map(c => `<button data-k="0" data-o="${c}" class="${q.pick[0] === c ? 'sel' : ''}">${c}</button>`).join('')}</div>
      <div class="lkeys abc">${'123456'.split('').map(c => `<button data-k="1" data-o="${c}" class="${q.pick[1] === c ? 'sel' : ''}">${c}</button>`).join('')}</div>
      <div class="lc-btns"><button class="run" id="lDictOk" ${q.pick[0] && q.pick[1] ? '' : 'disabled'}>✔ 확인</button></div>`; break;
    case 'follow': h += `<div class="quiz-q lq">📜 좌표 쪽지대로 칸을 <span class="big">차례로</span> 눌러요</div>
      <div class="lnote-seq">${q.steps.map((c, k) => `<span class="${k < q.k ? 'done' : k === q.k ? 'now' : ''}">${c}</span>`).join('<i>→</i>')}</div>
      <p class="howto lc">마지막 칸에 보물💎이 있어요!</p>`; break;
    case 'rel': h += `<div class="quiz-q lq rel">${q.text}</div><p class="howto lc">노란 칸에서 손가락으로 한 칸씩 움직여 봐요.</p>
      <div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${o}</button>`).join('')}</div>`; break;
    case 'color': h += colorHTML(q); break;
    case 'blockread': h += `<div class="quiz-q lq">${q.map ? '이 블록을 실행하면 엔코는?' : '이 블록은 무슨 뜻일까요?'}</div><div class="lblk">${chipCode(q.blk)}</div>
      <div class="quiz-opts lopts">${q.opts.map((o, k) => `<button data-o="${k}">${o}</button>`).join('')}</div>`; break;
    case 'mini': h += miniHTML(q); break;
    case 'order2': h += `<div class="quiz-q lq">같은 블록, 순서만 달라요! <span class="big">도착 칸</span>에 가는 코드는?</div><p class="howto lc">엔코의 화살표 방향부터 한 블록씩 따라가 봐요.</p>
      <div class="lcodes">${q.opts.map((o, k) => `<button data-o="${k}"><b class="lab">${'①②'[k]}</b> ${chipOpt(o)}</button>`).join('')}</div>`; break;
    case 'codebug': h += `<div class="quiz-q lq">🔧 코드에서 <span class="big">틀린 블록</span>을 눌러요</div><p class="howto lc">엔코의 화살표 방향부터 한 블록씩 따라가며 도착 칸에 가는지 봐요.</p>
      <div class="lcodes"><div class="lrow">${q.code.map((k, j) => `<button class="lchipb${q.fixed && j === q.bug ? ' fixed' : ''}" data-o="${j}">${chipOpt(k)}</button>`).join('<span class="lsep">·</span>')}</div></div>
      ${q.fixed ? `<p class="lnote">✅ ${j1(q.bug)}번째 블록을 <b>${BLK[q.fix].name}</b>(으)로 고쳤어요!</p>` : '<div class="lc-btns"><button class="ctl" id="lBugRun">▶ 틀린 코드로 엔코 움직여 보기</button></div>'}`; break;
    case 'repeat': h += `<div class="quiz-q lq">🔁 되풀이되는 <span class="big">블록 묶음</span>은?</div><div class="lcodes"><div class="lrow seqrow">${chipCode(q.seq)}</div></div>
      <div class="lcodes">${q.opts.map((o, k) => `<button data-o="${k}">${chipOpt(o)}</button>`).join('')}</div>`; break;
    case 'samecode': h += `<div class="quiz-q lq">두 코드가 <span class="big">같은 칸</span>에 도착할까요?</div>
      <div class="lcodes">${q.codes.map((o, k) => `<div class="lrow"><b class="lab" style="color:${['#e5533d', '#2f80ed'][k]}">${'①②'[k]}</b> ${chipCode(o)}</div>`).join('')}</div>
      <div class="quiz-opts ox"><button data-o="1">⭕<br><small>같은 칸</small></button><button data-o="0">❌<br><small>다른 칸</small></button></div>`; break;
    case 'rule': h += `<div class="quiz-q lq">📋 규칙: <b>만약</b> 앞이 막히면 ↰ 좌회전, 아니면 ⬆ 전진</div><p class="howto lc">돌기도 한 번 움직인 것으로 세요. 맵 끝과 ❌ 칸은 막힌 곳이에요.</p>
      <div class="quiz-q lq">규칙대로 <span class="big">${q.steps}번</span> 움직이면 엔코는 어디에?</div><div class="quiz-opts">${q.opts.map(o => `<button data-o="${o}">${o}</button>`).join('')}</div>`; break;
    case 'visit': h += `<div class="quiz-q lq">${q.marks.map(m => m[1]).join('')} 을 모두 들르는 <span class="big">가장 짧은 순서</span>는?</div><p class="howto lc">🏁 엔코에서 출발해요. 칸 수를 세어 비교해 봐요.</p>
      <div class="quiz-opts lopts">${q.opts.map((o, k) => `<button data-o="${k}">${o}${q.done ? ` <small style="display:inline">(${q.tots[k]}칸)</small>` : ''}</button>`).join('')}</div>`; break;
    case 'split': { const o = q.part ? q.opts2 : q.opts1; h += `<div class="quiz-q lq">✂️ ${q.part ? '🚩 깃발에서 <span class="big">도착 칸</span>까지 가는 코드는?' : '먼저 <span class="big">🚩 깃발</span>까지 가는 코드는?'}</div>
      <p class="howto lc">${q.part ? '엔코가 깃발에서 보고 있는 방향부터 생각해요.' : '긴 길을 두 조각으로 나누면 쉬워요!'}</p>
      <div class="lcodes">${o.map((x, k) => `<button data-o="${k}">${chipOpt(x)}</button>`).join('')}</div>`; break; }
    case 'unit': h += `<div class="quiz-q lq">되풀이되는 <span class="big">묶음</span>은?</div><div class="lpat">${q.seq.map(e => `<span>${patItem(e)}</span>`).join('')}</div>
      <div class="quiz-opts lunits">${q.opts.map((o, k) => `<button data-o="${k}">${o.map(e => patItem(e)).join('')}</button>`).join('')}</div>`; break;
    case 'pattern2': h += `<div class="quiz-q lq">빈칸 <span class="big">두 곳</span>에 들어갈 것은? (앞 빈칸부터)</div>
      <div class="lpat">${q.seq.map((s, k) => { const hi = q.holes.indexOf(k); return `<span class="${hi >= 0 ? 'hole' : ''}">${hi >= 0 ? (q.done ? patItem(s) : '❓' + (hi + 1)) : patItem(s)}</span>`; }).join('')}</div>
      <div class="quiz-opts lunits">${q.opts.map((o, k) => `<button data-o="${k}">${o.map(e => patItem(e)).join(' , ')}</button>`).join('')}</div>`; break;
    case 'odd': h += `<div class="quiz-q lq">규칙에 <span class="big">맞지 않는</span> 하나를 눌러요</div>
      <div class="lpat tap">${q.seq.map((s, k) => `<button data-o="${k}" class="${q.done && k === q.bad ? 'fixed' : ''}">${q.done && k === q.bad ? patItem(q.right) : patItem(s)}</button>`).join('')}</div>`; break;
    case 'extend': { const k0 = q.show + q.fill.length; h += `<div class="quiz-q lq">규칙대로 <span class="big">이어서</span> 채워요 (${q.fill.length}/${q.seq.length - q.show})</div>
      <div class="lpat">${q.seq.map((s, k) => k < q.show ? `<span>${patItem(s)}</span>` : k < k0 ? `<span class="ok">${patItem(s)}</span>` : `<span class="hole">${k === k0 ? '👉' : ''}</span>`).join('')}</div>
      <div class="quiz-opts">${q.pal.map(e => `<button data-o="${e}" class="emo">${patItem(e)}</button>`).join('')}</div>`; break; }
    case 'gridpat': h += `<div class="quiz-q lq">🏁 <span class="big">${q.rule}</span> 규칙대로 나머지를 칠해요</div><p class="howto lc">📌 칸을 보고 규칙을 찾아요. 색을 고르고 빈칸을 눌러요.</p>
      <div class="cpal">${COLORS.map((c, i) => `<button data-b="${i}" class="${L.brush === i ? 'sel' : ''}" style="background:${c[0]}">${c[1]}</button>`).join('')}</div>
      <div class="cgrid" style="grid-template-columns:repeat(${q.w},1fr);max-width:${q.w * 70}px">${gridCells(q)}</div>`; break;
    case 'gridhole': h += `<div class="quiz-q lq">격자 무늬에서 <span class="big">❓ 칸</span>의 색은?</div>
      <div class="cgrid" style="grid-template-columns:repeat(${q.w},1fr);max-width:${q.w * 60}px">${gridCells(q)}</div>
      <div class="cpal big">${q.opts.map(i => `<button data-o="${i}" style="background:${COLORS[i][0]}">${COLORS[i][1]}</button>`).join('')}</div>`; break;
  }
  P.innerHTML = h;
  bindQ(); if(useMap) requestAnimationFrame(lDraw);
}
function colorHTML(q){
  const LV = ['3×3 · 2가지 색', '4×4 · 2가지 색 (몇 칸은 이미 칠해져 있어요)', '지도 구역 · 3가지 색', '나무로봇 맵 6×6 · 3가지 색'];
  L.brush = L.brush ?? 0;
  let cells = '';
  for(let y = 0; y < q.h; y++) for(let x = 0; x < q.w; x++){ const k = x + ',' + y, v = q.region ? q.cells[q.region[y][x]] : q.cells[k];
    const fixed = !q.region && k in q.fixed; let b = '';
    if(q.region){ const r = q.region[y][x], R = (xx, yy) => (q.region[yy] || '')[xx];
      b = `border-top-width:${R(x, y - 1) !== r ? 4 : 0}px;border-bottom-width:${R(x, y + 1) !== r ? 4 : 0}px;border-left-width:${R(x - 1, y) !== r ? 4 : 0}px;border-right-width:${R(x + 1, y) !== r ? 4 : 0}px;`; }
    const tile = q.map ? tileOf(q.map, E.cell(x, y)) : null;
    cells += `<button class="ccell${fixed ? ' fixed' : ''}${q.region ? ' reg' : ''}" data-c="${k}" style="${v != null ? `background:${COLORS[v][0]};` : ''}${b}">${tile && tile.emoji && v == null ? `<em>${tile.emoji}</em>` : ''}${fixed ? '📌' : ''}</button>`; }
  return `<div class="quiz-q lq">🎨 ${q.label || (q.lv + 1) + '단계 · ' + LV[q.lv]}</div>
    <p class="howto lc"><b>규칙:</b> 맞닿은 옆 칸(위·아래·왼쪽·오른쪽)에는 <b>같은 색을 칠할 수 없어요!</b> ${q.region ? '굵은 선으로 나뉜 구역을 한 번에 칠해요.' : ''}</p>
    <div class="cpal">${COLORS.slice(0, q.k).map((c, i) => `<button data-b="${i}" class="${L.brush === i ? 'sel' : ''}" style="background:${c[0]}">${c[1]}</button>`).join('')}<button data-b="-1" class="${L.brush === -1 ? 'sel' : ''} erase">🧽 지우개</button></div>
    <div class="cgrid" style="grid-template-columns:repeat(${q.w},1fr);max-width:${q.w * 64}px">${cells}</div>`;
}
function bindQ(){
  const q = L.q;
  $$('#lpanel [data-o]').forEach(b => b.onclick = () => answer(b.dataset.o, b));
  if(q.t === 'draw'){ $('#lUndo').onclick = () => { if(q.path.length > 1){ q.path.pop(); lDraw(); } }; $('#lClr').onclick = () => { q.path = [q.start]; lDraw(); }; }
  if(q.t === 'dict') $('#lDictOk').onclick = () => answer(q.pick.join(''));
  if(q.t === 'gridpat'){ L.brush = L.brush > 2 || L.brush < 0 ? 0 : L.brush; $$('#lpanel [data-b]').forEach(b => b.onclick = () => { L.brush = +b.dataset.b; renderQ(); }); $$('#lpanel [data-c]').forEach(b => b.onclick = () => gridPaint(b.dataset.c, b)); }
  if(q.t === 'mini') bindMini(q);
  if($('#lBugRun')) $('#lBugRun').onclick = () => { if(!q.busy){ q.busy = true; runCode(q, q.code, true).then(() => { q.busy = false; }); } };
  if($('#lRewatch')) $('#lRewatch').onclick = () => { q.watched = false; renderQ(); };
  if(q.t === 'color'){ $$('#lpanel [data-b]').forEach(b => b.onclick = () => { L.brush = +b.dataset.b; renderQ(); }); $$('#lpanel [data-c]').forEach(b => b.onclick = () => paint(b.dataset.c, b)); }
}
lcv().addEventListener('click', e => { if(!L || !L.q || L.lock) return; const c = cellFromEvent(e); if(!c) return; const q = L.q;
  if(q.t === 'tap') answer(c); else if(q.t === 'line') answer(String(q.axis === 'x' ? E.pos(c)[0] : E.pos(c)[1]));
  else if(q.t === 'draw') drawTap(c); else if(q.t === 'follow') answer(c); });

/* --- 맞음 / 틀림 --- */
function good(msg, next = true){ sfx.ok(); L.lock = true; L.i++; if(msg) toast(msg); speak('맞았어요!');
  if(next === 'manual') return;
  if(L.i >= L.a.need) setTimeout(finishAct, L.q && L.q.t === 'mini' ? 1500 : 900); else if(next) setTimeout(nextQ, 1100); }
async function goodRun(q, code, msg){ // 맞히면 엔코가 코드를 끝까지 실행한 다음 넘어간다
  good(msg, 'manual'); await runCode(q, code); await sleep(700);
  if(L.q !== q) return; if(L.i >= L.a.need) finishAct(); else nextQ(); }
function bad(msg){ if(window.ENKO_NET) ENKO_NET.fail(); sfx.bad(); L.miss++; toast(msg || '다시 생각해 봐요! 💪'); speak('다시 생각해 봐요'); }
function answer(v, btn){
  const q = L.q; if(L.lock) return;
  switch(q.t){
    case 'ox': if((v === '1') === q.ans){ btn.classList.add('ok'); good(q.why); } else { btn.classList.add('no'); bad(q.why); } break;
    case 'choice': if(+v === q.ans){ btn.classList.add('ok'); good(); } else { btn.classList.add('no'); bad(); } break;
    case 'pattern': if(+v === q.ans){ q.done = true; renderQ(); good('규칙을 찾았어요!'); } else { btn.classList.add('no'); bad('앞에서부터 되풀이되는 묶음을 찾아봐요'); } break;
    case 'order': { const k = +v; if(k === q.placed.length){ sfx.pick(); q.placed.push(k); renderQ(); if(q.placed.length === q.steps.length){ L.lock = true; good('순서대로 잘 놓았어요! 이것도 알고리즘이에요.'); } }
      else { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad(`${q.placed.length + 1}번째에는 무엇을 해야 할까요?`); } break; }
    case 'bug': if(+v === q.bug){ q.fixed = true; renderQ(); L.lock = true; good('버그를 찾았어요! 🐞 고친 순서를 봐요.', false); setTimeout(() => { if(L.i < L.a.need) nextQ(); }, 2200); }
      else { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad('그 카드는 순서에 맞아요. 다시 찾아봐요!'); } break;
    case 'pick': if(+v === q.ans){ btn.classList.add('ok'); good(`맞아요! ${q.paths[q.ans].length - 1}칸만 가면 돼요.`); } else { btn.classList.add('no'); bad(`그 길은 ${q.paths[+v].length - 1}칸이에요. 더 짧은 길이 있어요!`); } break;
    case 'code': if(+v === q.ans){ btn.classList.add('ok'); good(); runAlong(q); } else { btn.classList.add('no'); bad('엔코가 보는 방향에서 돌기를 생각해 봐요'); } break;
    case 'line': if(+v === q.v){ q.shown = q.v; lDraw(); good(); } else { q.shown = +v; lDraw(); bad(`그 줄은 ${q.axis === 'x' ? 'ABCDEF'[+v] + ' 줄' : (+v + 1) + '번 줄'}이에요!`); setTimeout(() => { q.shown = null; lDraw(); }, 900); } break;
    case 'where': case 'rel': if(v === q.cell){ btn.classList.add('ok'); q.done = true; lDraw(); good(); } else { btn.classList.add('no'); bad(q.t === 'rel' ? '방향과 칸 수를 다시 세어 봐요' : '알파벳 먼저, 숫자 다음! 다시 봐요'); } break;
    case 'tap': if(v === q.cell){ q.done = true; lDraw(); good(); } else bad(`그 칸은 <b>${v}</b>예요. 다시 찾아봐요!`); break;
    case 'pair': if(v === q.ans){ btn.classList.add('ok'); good(`${q.ask}: ${q.ask[0]} 줄의 ${q.ask.slice(1)}번째 칸!`); } else { btn.classList.add('no'); bad(`그건 ${q.marks.find(m => m[1] === v)[0]} 칸에 있어요. 알파벳 먼저!`); } break;
    case 'num': if(q.mode === 'read' ? +v === q.n : v === q.cell){ if(btn) btn.classList.add('ok'); q.done = true; lDraw(); good(); } else { if(btn) btn.classList.add('no'); bad(); } break;
    case 'dict': if(btn && btn.dataset.k != null){ q.pick[+btn.dataset.k] = v; renderQ(); return; }
      if(v === q.cell) good(`정답! 보물은 <b>${q.cell}</b>에 있어요 💎`); else bad(`<b>${v}</b>가 아니에요. 알파벳 줄부터 다시 봐요!`); break;
    case 'blockread': if(+v === q.ans){ btn.classList.add('ok'); if(q.map) goodRun(q, [q.blk]); else good(); } else { btn.classList.add('no'); bad(q.map ? '엔코의 화살표 방향을 먼저 봐요' : '블록 그림을 다시 봐요'); } break;
    case 'order2': if(+v === q.ans){ btn.classList.add('ok'); goodRun(q, [...q.opts[q.ans]], '순서가 맞아야 도착해요!'); } else { btn.classList.add('no'); bad('그 코드로 따라가 보면 다른 곳에 가요!'); runCode(q, [...q.opts[+v]], true); } break;
    case 'codebug': if(+v === q.bug){ q.fixed = true; q.code[q.bug] = q.fix; renderQ(); goodRun(q, q.code, '버그를 고쳤어요! 🔧 고친 코드로 끝까지 가 봐요'); } else { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad('그 블록은 맞아요. 한 블록씩 따라가 봐요!'); } break;
    case 'repeat': if(+v === q.ans){ btn.classList.add('ok'); good('이 묶음을 함수로 만들면 코드가 짧아져요!'); } else { btn.classList.add('no'); bad('그 묶음으로 처음부터 끝까지 똑같이 되풀이되나요?'); } break;
    case 'samecode': { const ok = (v === '1') === q.same; q.lines = [{p:q.traces[0], color:'#e5533d', off:-.12, w:.08}, {p:q.traces[1], color:'#2f80ed', off:.12, w:.08}];
      q.ends = [[q.traces[0][q.traces[0].length - 1], '①', '#e5533d'], [q.traces[1][q.traces[1].length - 1], '②', '#2f80ed']]; lDraw();
      if(ok){ btn.classList.add('ok'); good(q.same ? '길은 달라도 같은 칸에 도착해요!' : '두 코드는 다른 칸에 도착해요!'); } else { btn.classList.add('no'); bad('맵에 그려진 두 길을 봐요!'); setTimeout(() => { if(L.q === q && !L.lock){ q.lines = null; q.ends = null; lDraw(); } }, 1800); } break; }
    case 'rule': if(v === q.cell){ btn.classList.add('ok'); q.lines = [{p:q.path, color:'#ffb300'}]; q.ends = [[q.cell, '✓', '#2ebd7a']]; lDraw(); good('규칙대로 잘 따라갔어요!'); } else { btn.classList.add('no'); bad('막힐 때마다 ↰ 좌회전! 한 번씩 세어 봐요.'); } break;
    case 'visit': if(+v === q.ans){ q.done = true; q.lines = [{p:q.route, color:'#ffb300'}]; renderQ(); good(`가장 짧아요! ${q.tots[q.ans]}칸`); } else { btn.classList.add('no'); bad(`그 순서는 ${q.tots[+v]}칸이에요. 더 짧은 순서가 있어요!`); } break;
    case 'split': { const ans = q.part ? q.ans2 : q.ans1; if(+v !== ans){ btn.classList.add('no'); bad(q.part ? '깃발에서 엔코가 보는 방향을 생각해요' : '깃발까지만 가면 돼요!'); break; }
      btn.classList.add('ok'); sfx.ok();
      if(!q.part){ q.lines = [{p:q.p1, color:'#ffb300'}]; q.part = 1; const [fx, fy] = E.pos(q.flag); q.walk = {fx, fy, ang:ROT[q.d1]}; setTimeout(() => { if(L.q === q){ renderQ(); speakSoft('이제 깃발에서 도착 칸까지!'); } }, 600); }
      else { q.lines = [{p:q.p1, color:'#ffb300'}, {p:q.p2, color:'#2ebd7a'}]; const [gx, gy] = E.pos(q.goal); q.walk = {fx:gx, fy:gy, ang:ROT[lastDir(q.p2)]}; lDraw(); good('두 조각을 이어서 도착했어요!'); } break; }
    case 'unit': if(+v === q.ans){ btn.classList.add('ok'); good(); } else { btn.classList.add('no'); bad('그 묶음을 이어 붙이면 똑같이 되나요?'); } break;
    case 'pattern2': if(+v === q.ans){ q.done = true; renderQ(); good('두 곳 모두 맞았어요!'); } else { btn.classList.add('no'); bad('앞 빈칸부터 하나씩 생각해요'); } break;
    case 'odd': if(+v === q.bad){ q.done = true; renderQ(); good(`찾았어요! 원래는 ${q.right}`); } else { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad('그건 규칙에 맞아요. 묶음을 먼저 찾아봐요!'); } break;
    case 'extend': { const k0 = q.show + q.fill.length; if(v === q.seq[k0]){ q.fill.push(v); sfx.pick(); renderQ(); if(q.show + q.fill.length >= q.seq.length){ L.lock = true; good('규칙대로 끝까지 이었어요!'); } }
      else { btn.classList.add('no'); setTimeout(() => btn.classList.remove('no'), 400); bad('묶음의 다음 차례를 생각해요'); } break; }
    case 'gridhole': if(+v === q.ans){ q.cells[q.hole] = q.ans; q.done = true; renderQ(); good(); } else { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad('줄마다, 칸마다 어떻게 바뀌는지 봐요'); } break;
    case 'follow': if(v === q.steps[q.k]){ sfx.pick(); q.k++; renderQ(); if(q.k >= q.steps.length){ L.lock = true; good('보물을 찾았어요! 💎'); } }
      else bad(`그 칸은 <b>${v}</b>예요. 쪽지의 <b>${q.steps[q.k]}</b>을 찾아요!`); break;
  }
}
async function runCode(q, code, fail){ // 코드대로 엔코를 한 칸씩 움직여 보여 준다
  const r = q.robot; let [x, y] = E.pos(r.c), d = r.d; const trail = [r.c];
  for(const k of code){ if(L.q !== q) return; if(k === 'F'){ const v = E.DV[d]; const nx = x + v[0], ny = y + v[1]; if(!cellOk(nx, ny) || (q.block && q.block.has(E.cell(nx, ny)))){ q.ends = [[E.cell(x, y), '💥', '#c0392b']]; lDraw(); break; } x = nx; y = ny; trail.push(E.cell(x, y)); } else d = E.turn(d, k);
    q.walk = {fx:x, fy:y, ang:ROT[d]}; q.lines = [{p:trail, color:fail ? 'rgba(229,83,61,.8)' : 'rgba(255,179,0,.9)', w:.08}]; lDraw(); await sleep(380); }
  if(!fail && L.q === q && q.goal && E.cell(x, y) === q.goal){ q.ends = [[q.goal, '🎉', '#2ebd7a']]; lDraw(); }
  if(fail){ await sleep(900); if(L.q === q && !L.lock){ q.walk = null; q.lines = null; q.ends = null; lDraw(); } }
}
async function runAlong(q){ // 정답 코드대로 엔코를 움직여 보여 준다
  let [x, y] = E.pos(q.start), ang = ROT[q.dir];
  for(const k of pathToCode(q.path, q.dir)){ if(L.q !== q) return;
    if(k === 'F'){ x += Math.round(Math.sin(ang)); y -= Math.round(Math.cos(ang)); } else ang += k === 'R' ? Math.PI / 2 : -Math.PI / 2;
    q.walk = {fx:x, fy:y, ang}; lDraw(); await sleep(170); }
}
function drawTap(c){
  const q = L.q, last = q.path[q.path.length - 1];
  const at = q.path.indexOf(c); if(at >= 0){ q.path = q.path.slice(0, at + 1); lDraw(); return; }
  const [x0, y0] = E.pos(last), [x1, y1] = E.pos(c);
  if(Math.abs(x0 - x1) + Math.abs(y0 - y1) !== 1){ toast('마지막 칸 <b>바로 옆</b> 칸을 눌러요 (대각선은 안 돼요)'); return; }
  if(q.block.has(c)){ bad('❌ 그 칸은 막혀 있어요!'); return; }
  q.path.push(c); sfx.pick(); lDraw();
  if(c !== q.goal) return;
  if(q.shortOnly && q.path.length - 1 > q.dist){ bad(`도착했지만 ${q.path.length - 1}칸이에요. ${q.dist}칸으로 가는 길이 있어요!`); q.path = [q.start]; setTimeout(lDraw, 700); return; }
  if(!q.three){ good(`도착! ${q.path.length - 1}칸짜리 길을 그렸어요.`); return; }
  const key = q.path.join('>');
  if(q.path.length - 1 > q.dist + 2){ bad(`조금 더 짧은 길로 가 봐요 (${q.dist + 2}칸까지)`); q.path = [q.start]; setTimeout(lDraw, 600); return; }
  if(q.found.some(p => p.join('>') === key)){ bad('이미 찾은 길이에요. 다른 길을 찾아봐요!'); q.path = [q.start]; setTimeout(lDraw, 600); return; }
  q.found.push(q.path.slice()); q.path = [q.start]; sfx.ok();
  if(q.found.length >= q.need){ L.lock = true; renderQ(); good('길 3개를 모두 찾았어요! 길은 여러 개일 수 있어요.'); }
  else { toast(`✅ 길 ${q.found.length}개 찾았어요! 다른 길도 찾아요.`); speak('다른 길도 찾아봐요'); renderQ(); }
}
function paint(k, btn){
  const q = L.q; if(L.lock) return;
  const [x, y] = k.split(',').map(Number);
  if(!q.region && k in q.fixed){ toast('📌 처음부터 칠해진 칸은 바꿀 수 없어요'); return; }
  const key = q.region ? q.region[y][x] : k;
  if(L.brush === -1){ delete q.cells[key]; renderQ(); return; }
  // 이웃 검사
  const nb = [];
  if(q.region){ for(let yy = 0; yy < q.h; yy++) for(let xx = 0; xx < q.w; xx++) if(q.region[yy][xx] === key) C4.forEach(([dx, dy]) => { const r = (q.region[yy + dy] || '')[xx + dx]; if(r && r !== key) nb.push(r); }); }
  else C4.forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if(nx >= 0 && ny >= 0 && nx < q.w && ny < q.h) nb.push(nx + ',' + ny); });
  if(nb.some(n => q.cells[n] === L.brush)){ btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad(`옆 칸이 이미 <b>${COLORS[L.brush][1]}</b>이에요! 다른 색을 골라요.`); return; }
  q.cells[key] = L.brush; sfx.pick(); renderQ();
  const total = q.region ? new Set(q.region.join('')).size : q.w * q.h;
  if(Object.keys(q.cells).length >= total){ L.lock = true; good('색칠 완성! 🎨'); }
}
function finishAct(){
  const a = L.a, k = L.k || a.id[0];
  if(a.isTry){ seenOf()[k] = 1; persist(); speak('잘했어요! 이제 활동을 골라 봐요.');
    showModal({title:'✋ 따라 해 보기 성공!', html:`<p style="text-align:center;font-size:1.15em">${LEARN[k].emoji} <b>${LEARN[k].name}</b> 설명을 다 봤어요!<br>이제 활동을 하나씩 해 봐요.</p>`,
      buttons:[{text:'활동 고르기 ▶', primary:true, onClick:() => setTimeout(() => openCorner(k, true), 30)}]}); return; }
  const tol = a.ok ? a.ok[0] : 0, stars = missStars(L.miss - tol), id = L.lv ? lvKey(a.id, L.lv) : 'L-' + a.id;
  save.stars[id] = Math.max(save.stars[id] || 0, stars); if(window.ENKO_NET) ENKO_NET.report('learn', id.slice(2), stars, L.miss);
  if(L.lv){ const sv = (save.solved[id] = save.solved[id] || []); L.order.forEach(i => { if(!sv.includes(i)) sv.push(i); }); save.stars['L-' + a.id] = actStars(L.base); }
  persist();
  if(L.lv){ const lv = L.lv, base = L.base, n = save.solved[id].length; speak(stars === 5 ? '대단해요! 별 다섯 개!' : '다 했어요! 잘했어요!');
    showModal({title:`🎉 Lv.${lv} 통과!`, html:`<div class="bigstars">${starStr(stars)}</div><ul class="rules"><li>• ${a.need}문제 모두 통과 ✔</li><li>• 틀린 횟수 ${L.miss}번 ${L.miss === 0 ? '— 완벽해요!' : ''}</li></ul>
      <p style="text-align:center;font-weight:800">${n >= LV_N ? `🏅 Lv.${lv}의 문제 ${LV_N}개를 모두 풀었어요!` : `Lv.${lv} 푼 문제 ${n}/${LV_N} · 다시 하면 새 문제가 나와요`}</p>`,
      buttons:[{text:'단계 고르기', onClick:() => setTimeout(() => openLevels(base.id), 30)}, {text:'🔁 새 문제로 다시', onClick:() => setTimeout(() => startLevel(base.id, lv), 30)},
        lv < base.levels ? {text:`Lv.${lv + 1} 도전 ▶`, primary:true, onClick:() => setTimeout(() => startLevel(base.id, lv + 1), 30)} : {text:'활동 고르기 ▶', primary:true, onClick:() => setTimeout(() => openCorner(k, true), 30)}]}); return; }
  const list = LEARN[k].acts, nx = list[list.indexOf(a) + 1], nk = CORNERS[CORNERS.indexOf(k) + 1];
  speak(stars === 5 ? '대단해요! 별 다섯 개!' : '다 했어요! 잘했어요!');
  showModal({title:a.boss ? '👑 보스 클리어!' : '🎉 다 했어요!', html:`<div class="bigstars">${starStr(stars)}</div>
    <ul class="rules"><li>• ${a.need}${a.id === 'PB' ? '단계' : '문제'} 모두 통과 ✔</li><li>• 틀린 횟수 ${L.miss}번 ${L.miss === 0 ? '— 완벽해요!' : ''}</li></ul>`,
    buttons:[{text:'한 번 더', onClick:() => setTimeout(() => openAct(a.id), 30)}, nx ? {text:'다음 활동 ▶', primary:true, onClick:() => setTimeout(() => openAct(nx.id), 30)}
      : nk ? {text:`${LEARN[nk].emoji} ${LEARN[nk].name} 코너로 ▶`, primary:true, onClick:() => setTimeout(() => openCorner(nk), 30)} : {text:'월드로 출발 ▶', primary:true, onClick:() => setTimeout(() => show('worlds'), 30)}]});
}

/* ---------- 작은 도우미 ---------- */
const j1 = i => i + 1;
function patItem(it, blocks, opt){ if(blocks) return opt ? chipOpt(it) : chipCode(it); const m = /^([sml]):(.+)$/.exec(it); return m ? `<i class="sz sz-${m[1]}">${m[2]}</i>` : it; }
function gridCells(q){ let h = '';
  for(let y = 0; y < q.h; y++) for(let x = 0; x < q.w; x++){ const k = x + ',' + y, v = q.cells[k], fixed = q.fixed && k in q.fixed, hole = q.hole === k && v == null;
    h += `<button class="ccell${fixed ? ' fixed' : ''}${hole ? ' qhole' : ''}" data-c="${k}" style="${v != null ? `background:${COLORS[v][0]};` : ''}">${hole ? '❓' : fixed ? '📌' : ''}</button>`; }
  return h; }
function gridPaint(k, btn){ const q = L.q; if(L.lock) return; if(k in q.fixed){ toast('📌 처음부터 칠해진 칸이에요'); return; }
  const [x, y] = k.split(',').map(Number), want = q.want(x, y);
  if(L.brush !== want){ btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 400); bad('📌 칸들의 규칙을 다시 봐요. 이 칸에는 다른 색!'); return; }
  q.cells[k] = want; sfx.pick(); renderQ(); if(Object.keys(q.cells).length >= q.w * q.h){ L.lock = true; good(`${q.rule} 완성! 🏁`); } }

/* ---------- 엔코에게 명령하기 (작은 맵) ---------- */
function miniHTML(q){
  return `<div class="quiz-q lq">블록을 골라 엔코를 <span class="big">⭐</span> 칸까지 보내요</div>
    <canvas id="miniCv" aria-label="작은 맵"></canvas>
    <div class="mslots">${Array.from({length:q.maxLen}, (_, k) => `<span class="${q.runAt === k ? 'now' : ''}">${q.code[k] ? chipCode(q.code[k]) : `<em>${k + 1}</em>`}</span>`).join('')}</div>
    <div class="mpal">${['F', 'L', 'R'].map(k => `<button data-m="${k}" class="lchip c${k}">${BLK[k].ic} ${BLK[k].name}</button>`).join('')}</div>
    <div class="lc-btns"><button class="ctl" id="mUndo">↶ 하나 지우기</button><button class="ctl red" id="mClr">🗑 모두 지우기</button><button class="run" id="mRun">▶ 실행</button></div>`;
}
function bindMini(q){
  $$('#lpanel [data-m]').forEach(b => b.onclick = () => { if(q.running || L.lock) return; if(q.code.length >= q.maxLen){ toast(`블록은 ${q.maxLen}개까지 넣을 수 있어요`); return; } q.code.push(b.dataset.m); sfx.pick(); renderQ(); });
  $('#mUndo').onclick = () => { if(!q.running){ q.code.pop(); renderQ(); } };
  $('#mClr').onclick = () => { if(!q.running){ q.code = []; renderQ(); } };
  $('#mRun').onclick = () => runMini(q);
  requestAnimationFrame(() => drawMini(q));
}
function drawMini(q, pos, crash){
  const cv = $('#miniCv'); if(!cv) return; const dpr = window.devicePixelRatio || 1, S = cv.clientWidth; if(cv.width !== Math.round(S * dpr) || cv.height !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr);
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const n = q.n, c = S / n;
  for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){ ctx.fillStyle = (x + y) % 2 ? '#e9f6df' : '#f7fbef'; ctx.fillRect(x * c, y * c, c, c); ctx.strokeStyle = '#b8c9a8'; ctx.lineWidth = 1.5; ctx.strokeRect(x * c, y * c, c, c); }
  q.obst.forEach(o => { const [x, y] = E.pos(o); emojiAt(ctx, '🪨', (x + .5) * c, (y + .5) * c, c * .55); });
  const [gx, gy] = E.pos(q.goal); ctx.strokeStyle = '#5ec8f2'; ctx.lineWidth = 5; ctx.strokeRect(gx * c + 4, gy * c + 4, c - 8, c - 8); emojiAt(ctx, '⭐', (gx + .5) * c, (gy + .5) * c, c * .5);
  const p = pos || q.pos || (() => { const [x, y] = E.pos(q.start); return {x, y, d:q.d}; })();
  if(p.trail && p.trail.length > 1){ ctx.strokeStyle = 'rgba(255,179,0,.85)'; ctx.lineWidth = c * .1; ctx.lineCap = 'round'; ctx.beginPath(); p.trail.forEach(([x, y], i) => i ? ctx.lineTo((x + .5) * c, (y + .5) * c) : ctx.moveTo((x + .5) * c, (y + .5) * c)); ctx.stroke(); }
  const ang = ROT[p.d], cx = (p.x + .5) * c, cy = (p.y + .5) * c; drawEnko(ctx, cx, cy, c * .82, viewOfAng(ang)); arrow3D(ctx, cx + Math.sin(ang) * c * .42, cy - Math.cos(ang) * c * .42, c * .4, ang);
  if(q.done){ emojiAt(ctx, '🎉', (p.x + .82) * c, (p.y + .2) * c, c * .32); }
  if(crash) emojiAt(ctx, '💥', (crash[0] + .5) * c, (crash[1] + .5) * c, c * .5);
}
async function runMini(q){
  if(q.running || L.lock) return; if(!q.code.length){ toast('먼저 블록을 넣어요!'); return; }
  q.running = true; let [x, y] = E.pos(q.start), d = q.d; const trail = [[x, y]];
  q.pos = {x, y, d, trail}; for(let k = 0; k < q.code.length; k++){ if(L.q !== q) return; q.runAt = k; renderQ(); const b = q.code[k];
    if(b === 'F'){ const v = E.DV[d], nx = x + v[0], ny = y + v[1];
      if(nx < 0 || ny < 0 || nx >= q.n || ny >= q.n || q.obst.includes(E.cell(nx, ny))){ q.pos = {x, y, d, trail}; drawMini(q, q.pos, [nx, ny]); q.running = false; q.runAt = null; bad('💥 부딪혔어요! 코드를 고쳐 봐요.'); await sleep(900); if(L.q === q){ q.pos = null; renderQ(); } return; }
      x = nx; y = ny; trail.push([x, y]); sfx.move(); } else { d = E.turn(d, b); sfx.turn(); }
    q.pos = {x, y, d, trail}; drawMini(q, q.pos); await sleep(480); }
  q.running = false; q.runAt = null;
  if(E.cell(x, y) === q.goal){ q.done = true; renderQ(); good(q.code.length <= q.best ? `도착! 블록 ${q.code.length}개로 딱 맞게!` : `도착! (블록 ${q.best}개로도 갈 수 있어요)`); }
  else { bad('⭐ 칸에 멈추지 않았어요. 다시 해 봐요!'); await sleep(900); if(L.q === q){ q.pos = null; renderQ(); } }
}

/* ---------- 버튼 연결 ---------- */
$('#btnLearn').onclick = () => { sfx.pick(); showL('learn'); speak('배움터에 온 걸 환영해요! 어느 코너부터 할까요?'); };
$('#btnActBack').onclick = () => { animTok++; if(L && L.lv) return openLevels(L.base.id); openCorner(L ? L.k || L.a.id[0] : lCorner, true); };
$('#btnCornerBack').onclick = () => showL('learn');
$('#btnLearnWorlds').onclick = () => { sfx.pick(); show('worlds'); };
$('#btnActVoice').onclick = () => { view.voice = !view.voice; writeJSON(VIEW_KEY, view); voiceBtn(); if(view.voice) speak('엔코 목소리를 켰어요!'); else try{ speechSynthesis.cancel(); }catch(e){} };
if(typeof renderHome === 'function') renderHome();
window.LEARN_API = {cur:() => L, openAct, bankOf, startLevel, LEARN, ALL_ACTS, CORNERS, bfsDist, shortestPath, pathOfLen, countPaths, pathToCode, makeCourse, qColor, qPick, qCode, qDraw, REGION, trace, okRun, ruleSim};
