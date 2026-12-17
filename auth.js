'use strict';
/* =====================================================================
   인증키 · 기기 등록 · 기록 전송 · 수업 모드(같이 보기 / 각자 풀기 / 틀리면 잠그기)
   - 기기는 기관(학교·유치원) · 반 · 기기 번호로만 구분해요. 아이 이름은 보내지 않아요.
   ===================================================================== */
(() => {
const CFG = window.ENKO_CFG || {}, AK = 'enkoAdv.auth', UK = 'enkoAdv.uid', QK = 'enkoAdv.queue';
const ls = { get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return mem[k] || null; } }, set(k, v){ mem[k] = v; try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }, del(k){ delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} } }, mem = {};
const q1 = s => document.querySelector(s), DAY = 864e5, GRACE = 14 * DAY;
/* 바로가기 링크: ?k=인증키&n=기기번호 (아이 기기) · ?k=인증키&t=1 (강사 기기) */
const QS = new URLSearchParams(location.search), LINK = (() => { const k = (QS.get('k') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); if(k.length !== 12) return null;
  return {key:k.replace(/^(.{4})(.{4})(.{4})$/, '$1-$2-$3'), no:Math.max(0, Math.min(300, parseInt(QS.get('n'), 10) || 0)), teacher:QS.get('t') === '1'}; })();
let auth = ls.get(AK) || mem[AK] || null, sess = {mode:'each', item:null, lock_on_fail:false}, locked = false, timer = null, tState = null, lastPushed = null, busy = false;
let opens = new Set((auth && auth.opened) || []), tTab = 'class', tSel = null, tWorld = 1, tUpto = false;
function uid(){ let u = ls.get(UK); if(!u){ u = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); ls.set(UK, u); } return u; }

/* ---------- 서버 호출 (체험용 키는 이 기기 안에서 흉내만 내요) ---------- */
const mock = {dev:{no:1, locked:false, lock_item:null, cur:null}, s:{mode:'each', item:null, lock_on_fail:false}, opens:{}};
function mockRpc(fn, a){
  const m = mock, S = () => ({mode:m.s.mode, item:m.s.item, lock_on_fail:m.s.lock_on_fail});
  if(fn === 'enko_sync'){ m.dev.cur = a.p_item; return {ok:true, locked:m.dev.locked, opened:m.opens[auth.no || 1] || [], ...S()}; }
  if(fn === 'enko_t_open'){ (a.p_nos || []).forEach(n => { const cur = new Set(m.opens[n] || []); (a.p_add || []).forEach(x => cur.add(x)); (a.p_remove || []).forEach(x => cur.delete(x)); m.opens[n] = [...cur]; }); return {ok:true}; }
  if(fn === 'enko_fail'){ if(m.s.lock_on_fail){ m.dev.locked = true; m.dev.lock_item = a.p_item; return {ok:true, locked:true}; } return {ok:true, locked:false}; }
  if(fn === 'enko_report') return {ok:true};
  if(fn === 'enko_t_state') return {ok:true, class:auth.class, max:1, opens:Object.fromEntries(Object.entries(m.opens)), devices:[{no:auth.no || 1, locked:m.dev.locked, lock_item:m.dev.lock_item, cur:m.dev.cur, online:true}], ...S()};
  if(fn === 'enko_t_set'){ m.s = {mode:a.p_mode, item:a.p_item, lock_on_fail:!!a.p_lock}; if(!a.p_lock) m.dev.locked = false; return {ok:true}; }
  if(fn === 'enko_t_unlock'){ m.dev.locked = false; return {ok:true, count:1}; }
  return {ok:true};
}
async function rpc(fn, args){
  if(auth && auth.test) return mockRpc(fn, args);
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try{
    const r = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, {method:'POST', signal:ctl.signal, headers:{'Content-Type':'application/json', apikey:CFG.key, Authorization:'Bearer ' + CFG.key}, body:JSON.stringify(args)});
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const base = () => ({p_key:auth.key, p_uid:uid()}), tArgs = () => ({p_key:auth.key, p_pin:auth.pin, p_class:auth.class});

/* ---------- 지금 풀고 있는 곳 ---------- */
function curItem(){
  try{
    if(q1('#game').classList.contains('show') && round && round.base) return `S:${round.base.id}:${round.order[round.k]}`;
    if(q1('#act').classList.contains('show') && window.LEARN_API){ const L = LEARN_API.cur(); if(L && L.a && !L.picking) return L.lv ? `L:${L.base.id}@${L.lv}` : `L:${L.a.id}`; }
  }catch(e){}
  return null;
}
function goTo(item){
  try{
    const [k, id, vi] = item.split(':');
    if(k === 'S'){ const b = findStage(id); if(!b) return; closeModal(); round = {base:b, order:[+vi || 0], k:0, stars:[]}; show('game'); loadProblem(); }
    else if(k === 'L'){ closeModal(); const [a, lv] = id.split('@'); if(lv) LEARN_API.startLevel(a, +lv); else LEARN_API.openAct(a); }
    toast('👀 선생님과 같은 문제를 열었어요');
  }catch(e){}
}

/* ---------- 잠금 화면 ---------- */
function setLocked(v){
  if(v === locked) return; locked = v; let el = q1('#lockWall');
  if(v){
    if(!el){ el = document.createElement('div'); el.id = 'lockWall'; document.body.appendChild(el); }
    el.innerHTML = `<div class="lw-box"><div class="lw-hand">✋</div><h2>잠깐 멈춰요!</h2><p>선생님이 <b>다시 풀기</b>를 눌러 주시면<br>다음 친구가 이어서 풀어요.</p><div class="lw-no">${auth.no ? auth.no + '번 기기' : ''}</div>${auth.test ? '<button id="lwTest">👩‍🏫 (체험) 다시 풀기 허용</button>' : ''}</div>`;
    const b = q1('#lwTest'); if(b) b.onclick = () => { mock.dev.locked = false; tick(); };
    try{ sfx.bad(); }catch(e){}
  } else { if(el) el.remove(); try{ sfx.ok(); toast('🙌 다시 풀어요! 다음 친구 차례예요'); speak('다시 풀어 볼까요?'); }catch(e){} }
  schedule();
}

/* ---------- 주기적으로 서버와 맞추기 ---------- */
function schedule(){ clearTimeout(timer); if(!auth) return; timer = setTimeout(tick, locked ? 2500 : document.hidden ? 15000 : 4000); }
async function flush(){
  let q = ls.get(QK) || []; if(!q.length || auth.test){ if(auth.test) ls.set(QK, []); return; }
  while(q.length){ const r = q[0]; const res = await rpc('enko_report', {...base(), p_kind:r.k, p_item:r.i, p_stars:r.s, p_fails:r.f}); if(res && res.ok === false && res.error !== 'bad_key' && res.error !== 'no_device') break; q.shift(); ls.set(QK, q); if(res.ok === false) break; }
}
async function tick(){
  if(!auth || busy){ schedule(); return; } busy = true;
  try{
    const item = curItem();
    if(auth.teacher || auth.test){
      if(sess.mode === 'together' && item && item !== lastPushed){ await rpc('enko_t_set', {...tArgs(), p_mode:'together', p_item:item, p_lock:sess.lock_on_fail}); lastPushed = item; sess.item = item; }
      const st = await rpc('enko_t_state', tArgs());
      if(st.ok){ const was = tState ? tState.devices.filter(d => d.locked).length : 0; tState = st; sess = {mode:st.mode, item:st.item, lock_on_fail:st.lock_on_fail}; auth.at = Date.now(); ls.set(AK, auth);
        const now = st.devices.filter(d => d.locked).length; if(now > was){ try{ sfx.pick(); }catch(e){} } renderFab(); if(q1('#tPanel')) renderPanel(); }
      else if(st.error === 'bad_pin') kick('강사 코드가 바뀌었거나 키가 멈췄어요. 다시 등록해 주세요.');
      if(auth && auth.test) setLocked(mock.dev.locked);
    } else {
      const r = await rpc('enko_sync', {...base(), p_item:item});
      if(r.ok){ auth.at = Date.now(); if(Array.isArray(r.opened)) setOpens(r.opened); ls.set(AK, auth); sess = {mode:r.mode, item:r.item, lock_on_fail:r.lock_on_fail}; setLocked(!!r.locked);
        if(sess.mode === 'together' && sess.item && sess.item !== item && !locked) goTo(sess.item);
        await flush(); }
      else if(r.error === 'bad_key') kick('이 인증키는 지금 쓸 수 없어요. (기간이 끝났거나 멈춘 키)');
      else if(r.error === 'no_device') kick('이 기기의 등록이 풀렸어요. 다시 등록해 주세요.');
    }
  }catch(e){ if(auth && !auth.test && Date.now() - (auth.at || 0) > GRACE) kick('인터넷에 연결해서 인증키를 다시 확인해 주세요.'); }
  busy = false; schedule();
}
function setOpens(arr){
  const next = [...new Set(arr)].sort(), prev = [...opens].sort(); if(JSON.stringify(next) === JSON.stringify(prev)) return;
  const added = next.filter(x => !opens.has(x)).length; opens = new Set(next); auth.opened = next;
  try{
    if(q1('#stages').classList.contains('show')) openWorld(curWorld); else if(q1('#worlds').classList.contains('show')) renderWorlds();
    if(added) toast('🔓 선생님이 새 스테이지를 열었어요!');
  }catch(e){}
}
function kick(msg){ auth = null; ls.del(AK); setLocked(false); const f = q1('#tFab'); if(f) f.remove(); const p = q1('#tPanel'); if(p) p.remove(); gate(msg); }

/* ---------- 게임에서 부르는 곳 ---------- */
async function fail(){
  if(!auth || (auth.teacher && !auth.test)) return;
  if(!sess.lock_on_fail) return;
  try{ const r = await rpc('enko_fail', {...base(), p_item:curItem() || ''}); if(r && r.locked) setLocked(true); }catch(e){}
}
function report(kind, item, stars, fails){
  if(!auth || auth.teacher || auth.test) return;
  const q = ls.get(QK) || []; q.push({k:kind, i:String(item), s:stars | 0, f:fails | 0}); ls.set(QK, q.slice(-300)); clearTimeout(timer); timer = setTimeout(tick, 600);
}

/* ---------- 키 입력 화면 ---------- */
const ERR = {bad_key:'인증키가 맞지 않아요. 다시 확인해 주세요. (기간이 끝났거나 멈춘 키일 수도 있어요)', bad_pin:'강사 코드가 맞지 않아요.', need_names:'기관 이름과 반 이름을 적어 주세요.', bad_no:'기기 번호를 1부터 숫자로 적어 주세요.',
  dup_no:'이 반에서 이미 쓰고 있는 기기 번호예요. 다른 번호를 적어 주세요.', full:'이 키로 쓸 수 있는 기기 수가 다 찼어요. 선생님께 알려 주세요.', bad_device:'이 기기를 등록할 수 없어요. 새로 고침 후 다시 해 주세요.'};
function gate(msg, pre){
  let el = q1('#keyGate'); if(el) el.remove(); el = document.createElement('div'); el.id = 'keyGate';
  const last = Object.assign({}, ls.get('enkoAdv.last') || {}, pre || {}), viaLink = !!(pre && pre.link);
  el.innerHTML = `<form class="kg-box" autocomplete="off"><img src="assets/enko.png" alt="" class="kg-enko"><h2>엔코의 코딩 어드벤처</h2><p class="kg-sub">선생님께 받은 <b>인증키</b>를 넣어 주세요</p>
    <label>🔑 인증키<input id="kgKey" placeholder="ENKO-XXXX-XXXX" value="${esc(last.key || '')}" autocapitalize="characters" spellcheck="false" required></label>
    <label>🏫 기관 (학교·유치원) 이름<input id="kgOrg" placeholder="예: 햇살유치원" value="${esc(last.org || '')}" maxlength="60"></label>
    <div class="kg-two"><label>👫 반 이름<input id="kgClass" placeholder="예: 해님반" value="${esc(last.class || '')}" maxlength="40"></label>
    <label>📱 기기 번호<input id="kgNo" type="number" min="1" max="300" inputmode="numeric" placeholder="예: 3" value="${last.no || ''}"></label></div>
    <label class="kg-chk"><input type="checkbox" id="kgT"> 👩‍🏫 강사용 기기예요</label>
    <label id="kgPinRow" hidden>강사 코드<input id="kgPin" type="password" inputmode="numeric" placeholder="숫자 4자리" autocomplete="off"></label>
    <p class="kg-err" id="kgErr">${msg ? esc(msg) : ''}</p>
    <button class="kg-go" id="kgGo">시작하기 ▶</button>
    <p class="kg-tip">아이 이름은 저장하지 않아요. 기관 · 반 · 기기 번호로만 기록해요.${CFG.testKey ? `<br>체험용 키: <b>${esc(CFG.testKey)}</b> (기록은 저장되지 않아요)` : ''}</p></form>`;
  document.body.appendChild(el);
  const $k = q1('#kgKey'), $t = q1('#kgT'), err = t => { q1('#kgErr').textContent = t || ''; };
  $t.onchange = () => { q1('#kgPinRow').hidden = !$t.checked; q1('#kgNo').closest('label').hidden = $t.checked; };
  if(pre){ if(pre.fixedOrg){ q1('#kgOrg').readOnly = true; } if(pre.fixedClass){ q1('#kgClass').readOnly = true; } if(viaLink){ $k.readOnly = true; if(pre.no) q1('#kgNo').readOnly = true; }
    if(pre.teacher){ $t.checked = true; $t.onchange(); q1('.kg-sub').innerHTML = '<b>강사 코드</b>를 넣어 주세요'; } else if(viaLink && pre.no) q1('.kg-sub').innerHTML = `<b>${pre.no}번 기기</b>로 시작해요`; }
  $k.oninput = () => { const v = $k.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); $k.value = v.replace(/^(.{4})(.{0,4})(.{0,4})$/, (m, a, b, c) => [a, b, c].filter(Boolean).join('-')); };
  el.querySelector('form').onsubmit = async ev => {
    ev.preventDefault(); const key = $k.value.trim().toUpperCase(), org = q1('#kgOrg').value.trim(), cls = q1('#kgClass').value.trim(), no = +q1('#kgNo').value || 0, teacher = $t.checked, pin = q1('#kgPin').value.trim();
    if(!key) return err('인증키를 넣어 주세요.');
    const go = q1('#kgGo'); go.disabled = true; go.textContent = '확인하는 중…'; err('');
    try{
      let a;
      if(CFG.testKey && key === CFG.testKey){ a = {key, test:true, org:org || '체험 기관', class:cls || '체험반', no:teacher ? 0 : (no || 1), teacher, pin:'', at:Date.now()}; }
      else {
        const r = await rpc('enko_activate', {p_key:key, p_uid:uid(), p_org:org, p_class:cls, p_no:no, p_pin:teacher ? (pin || '-') : null, ...(viaLink && !teacher && pre.no ? {p_take:true} : {})});
        if(!r.ok){ go.disabled = false; go.textContent = '시작하기 ▶'; return err(ERR[r.error] || '등록하지 못했어요. 다시 해 주세요.'); }
        a = {key, org:r.org, class:r.class, no:r.no, teacher:!!r.teacher, pin:teacher ? pin : '', at:Date.now()};
      }
      auth = a; ls.set(AK, a); ls.set('enkoAdv.last', {key, org:a.org, class:a.class, no:a.no}); el.remove(); started(); if(viaLink) setTimeout(homeTip, 1200);
      try{ sfx.ok(); toast(a.teacher ? '👩‍🏫 강사 기기로 등록했어요' : `✅ ${esc(a.org)} · ${esc(a.class)} · ${a.no}번 기기`); }catch(e){}
    }catch(e){ go.disabled = false; go.textContent = '시작하기 ▶'; err('인터넷 연결을 확인하고 다시 해 주세요.'); }
  };
  setTimeout(() => { try{ (pre && pre.teacher ? q1('#kgPin') : last.key ? q1('#kgGo') : $k).focus(); }catch(e){} }, 50);
}
/* 링크로 들어온 기기: 키를 확인하고, 기관·반이 정해진 키면 아무것도 적지 않고 바로 시작 */
async function viaLinkStart(){
  const pre = {link:true, key:LINK.key, no:LINK.no, teacher:LINK.teacher};
  if(CFG.testKey && LINK.key === CFG.testKey){ gate('', pre); return; }
  let c; try{ c = await rpc('enko_check', {p_key:LINK.key}); }catch(e){ gate('인터넷 연결을 확인하고 다시 해 주세요.', pre); return; }
  if(!c.ok){ gate(ERR.bad_key, {link:false, key:LINK.key}); return; }
  if(c.org){ pre.org = c.org; pre.fixedOrg = true; } if(c.class){ pre.class = c.class; pre.fixedClass = true; }
  if(!LINK.teacher && LINK.no && c.org && c.class){
    try{ const r = await rpc('enko_activate', {p_key:LINK.key, p_uid:uid(), p_org:'', p_class:'', p_no:LINK.no, p_pin:null, p_take:true});
      if(r.ok){ auth = {key:LINK.key, org:r.org, class:r.class, no:r.no, teacher:false, pin:'', at:Date.now()}; ls.set(AK, auth); ls.set('enkoAdv.last', {key:LINK.key, org:r.org, class:r.class, no:r.no}); started();
        try{ toast(`✅ ${esc(r.org)} · ${esc(r.class)} · <b>${r.no}번 기기</b>`, 4000); }catch(e){} setTimeout(homeTip, 1500); return; }
      gate(r.error === 'bad_no' ? `이 링크의 기기 번호(${LINK.no}번)는 이 키로 쓸 수 있는 기기 대수를 넘어요.` : ERR[r.error] || '등록하지 못했어요.', pre); return;
    }catch(e){ gate('인터넷 연결을 확인하고 다시 해 주세요.', pre); return; }
  }
  gate('', pre);
}
/* 홈 화면에 바로가기 추가 안내 (한 번만) */
function homeTip(){
  try{
    if(ls.get('enkoAdv.homeTip') || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return; ls.set('enkoAdv.homeTip', 1);
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), can = typeof deferredPrompt !== 'undefined' && deferredPrompt;
    showModal({title:'📲 홈 화면에 바로가기를 만들어 두세요', html:`<p style="line-height:1.7">다음부터는 <b>아이콘만 눌러서</b> 바로 들어올 수 있어요.</p><ul class="rules">${ios ? '<li>• 아래(또는 위)의 <b>공유 버튼 <span style="font-size:1.2em">⬆️</span></b> 을 눌러요</li><li>• <b>홈 화면에 추가</b>를 눌러요</li>' : can ? '<li>• 아래 <b>홈 화면에 추가</b> 버튼을 눌러요</li>' : '<li>• 브라우저 오른쪽 위 <b>⋮ 메뉴</b>를 눌러요</li><li>• <b>홈 화면에 추가</b> (또는 앱 설치)를 눌러요</li>'}</ul>`,
      buttons: can ? [{text:'나중에'}, {text:'📲 홈 화면에 추가', primary:true, onClick:() => { try{ q1('#btnInstall').click(); }catch(e){} }}] : [{text:'알겠어요', primary:true}]});
  }catch(e){}
}

/* ---------- 강사: 수업 패널 ---------- */
function renderFab(){
  if(!auth || !(auth.teacher || auth.test)) return; let f = q1('#tFab');
  if(!f){ f = document.createElement('button'); f.id = 'tFab'; document.body.appendChild(f); f.onclick = () => q1('#tPanel') ? q1('#tPanel').remove() : openPanel(); }
  const n = tState ? tState.devices.filter(d => d.locked).length : 0;
  f.innerHTML = `👩‍🏫 수업${sess.mode === 'together' ? ' · 👀' : ''}${n ? `<i>${n}</i>` : ''}`; f.classList.toggle('alert', n > 0);
}
const itemName = it => { if(!it) return '—'; const [k, id] = it.split(':'); if(k === 'S'){ const s = findStage(id); return s ? (s.event ? s.title : id) : id; } const a = id.split('@'); try{ const x = LEARN_API.ALL_ACTS.find(z => z.id === a[0]); return (x ? x.e : '🏫') + (a[1] ? ' Lv.' + a[1] : ''); }catch(e){ return '🏫'; } };
async function tSet(mode, lock){ sess.mode = mode; sess.lock_on_fail = lock; lastPushed = null; renderPanel(); renderFab();
  try{ await rpc('enko_t_set', {...tArgs(), p_mode:mode, p_item:mode === 'together' ? (curItem() || sess.item) : null, p_lock:lock}); }catch(e){ toast('⚠️ 인터넷 연결을 확인해 주세요'); } clearTimeout(timer); tick(); }
function openPanel(){ const p = document.createElement('div'); p.id = 'tPanel'; document.body.appendChild(p); renderPanel(); clearTimeout(timer); tick(); }
function renderPanel(){
  const p = q1('#tPanel'); if(!p) return; const st = tState || {devices:[], max:0}, lk = st.devices.filter(d => d.locked).length, on = st.devices.filter(d => d.online).length;
  p.innerHTML = `<div class="tp-head"><b>👩‍🏫 ${esc(auth.org)} · ${esc(auth.class)}</b><span>기기 ${st.devices.length}/${st.max || '-'}대 · 접속 ${on}대</span><button id="tpX">✕</button></div>
    <div class="tp-tabs"><button data-tab="class" class="${tTab === 'class' ? 'on' : ''}">🎛 수업${lk ? ` 🔒${lk}` : ''}</button><button data-tab="open" class="${tTab === 'open' ? 'on' : ''}">📂 스테이지 열기</button></div><div id="tpBody"></div>`;
  q1('#tpX').onclick = () => p.remove();
  p.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tTab = b.dataset.tab; renderPanel(); });
  if(tTab === 'open') return renderOpen(st);
  q1('#tpBody').innerHTML = `<div class="tp-row"><span>수업 방식</span><div class="tp-seg"><button data-m="together" class="${sess.mode === 'together' ? 'on' : ''}">👀 같이 보기</button><button data-m="each" class="${sess.mode !== 'together' ? 'on' : ''}">✋ 각자 풀기</button></div></div>
    <p class="tp-tip">${sess.mode === 'together' ? '내가 여는 문제가 아이들 기기에도 똑같이 열려요.' : '아이들은 선생님이 열어 준 스테이지 안에서 자기 속도로 풀어요.'}</p>
    <div class="tp-row"><span>틀리면 기기 잠그기</span><div class="tp-seg"><button data-l="1" class="${sess.lock_on_fail ? 'on' : ''}">🔒 켜기</button><button data-l="0" class="${!sess.lock_on_fail ? 'on' : ''}">끄기</button></div></div>
    <p class="tp-tip">${sess.lock_on_fail ? '틀린 기기는 멈춰요. <b>다시 풀기</b>를 눌러 주면 다음 친구가 이어서 풀어요.' : '틀려도 멈추지 않고 계속 풀 수 있어요.'}</p>
    <div class="tp-devs">${st.devices.length ? st.devices.map(d => `<button data-no="${d.no}" class="${d.locked ? 'lock' : ''} ${d.online ? 'on' : 'off'}"><b>${d.no}</b><small>${d.locked ? '🔒 허용' : d.online ? esc(itemName(d.cur)) : '꺼짐'}</small></button>`).join('') : '<p class="tp-tip">아직 등록된 기기가 없어요. 아이들 기기에서 같은 인증키 · 같은 반 이름으로 시작해 주세요.</p>'}</div>
    <div class="tp-foot"><button id="tpAll" ${lk ? '' : 'disabled'}>🙌 모두 다시 풀기 허용${lk ? ` (${lk})` : ''}</button><button id="tpEnd">수업 끝내기</button></div>`;
  p.querySelectorAll('[data-m]').forEach(b => b.onclick = () => tSet(b.dataset.m, sess.lock_on_fail));
  p.querySelectorAll('[data-l]').forEach(b => b.onclick = () => tSet(sess.mode, b.dataset.l === '1'));
  p.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => { if(!b.classList.contains('lock')) return; try{ await rpc('enko_t_unlock', {...tArgs(), p_no:+b.dataset.no}); }catch(e){} clearTimeout(timer); tick(); });
  q1('#tpAll').onclick = async () => { try{ await rpc('enko_t_unlock', {...tArgs(), p_no:null}); }catch(e){} clearTimeout(timer); tick(); };
  q1('#tpEnd').onclick = () => { tSet('each', false); toast('수업을 끝냈어요. 기기 잠금이 모두 풀렸어요. (열어 준 스테이지는 그대로예요)'); };
}
/* 📂 스테이지 열기 — 기기별로 열어 줘요. 1-1과 배움터는 늘 열려 있어요. */
function renderOpen(st){
  const max = Math.max(1, st.max || 1), nos = Array.from({length:max}, (_, i) => i + 1), O = st.opens || {};
  if(!tSel) tSel = new Set(nos); tSel = new Set([...tSel].filter(n => n <= max)); if(!tSel.size) tSel = new Set(nos);
  const sel = [...tSel], first = worldStages(1)[0].id, has = (n, id) => (O[n] || O[String(n)] || []).includes(id);
  const list = tWorld === 'E' ? STAGES.filter(s => s.event) : worldStages(tWorld);
  const stateOf = id => { if(id === first) return 'fixed'; const k = sel.filter(n => has(n, id)).length; return k === sel.length ? 'all' : k ? 'some' : ''; };
  const cnt = n => (O[n] || O[String(n)] || []).length;
  q1('#tpBody').innerHTML = `<p class="tp-tip" style="margin-top:0">열어 줄 <b>기기</b>를 고르고, 스테이지를 누르면 열리고 한 번 더 누르면 닫혀요. <b>1-1</b>과 <b>배움터</b>는 늘 열려 있어요. 열어 준 곳은 다음 수업에도 그대로예요.</p>
    <div class="op-devs"><button data-all="1" class="${sel.length === max ? 'on' : ''}">모든 기기</button>${nos.map(n => `<button data-dn="${n}" class="${tSel.has(n) && sel.length !== max ? 'on' : ''}">${n}번 <small>(${cnt(n)})</small></button>`).join('')}</div>
    <div class="op-worlds">${WORLDS.map(w => `<button data-w="${w.no}" class="${tWorld === w.no ? 'on' : ''}">${MAPS[w.map].emoji} ${w.no}</button>`).join('')}<button data-w="E" class="${tWorld === 'E' ? 'on' : ''}">🎉 이벤트</button></div>
    <div class="op-grid">${list.map(s => { const c = stateOf(s.id); return `<button data-sid="${s.id}" class="${c}" title="${esc(s.title)}"><b>${s.event ? (s.lvName || 'Lv.' + s.lv) : s.boss ? '👑' + s.world : s.id}</b><small>${c === 'fixed' ? '늘 열림' : s.event ? EVENTS[s.event].name : esc(s.title)}</small></button>`; }).join('')}</div>
    <div class="op-btns"><button id="opUpto" class="${tUpto ? 'go' : ''}">${tUpto ? '✅' : '☐'} 누른 곳까지 한 번에</button><button id="opAllW" class="go">이 줄 모두 열기</button><button id="opNoneW">이 줄 모두 닫기</button></div>`;
  const P = q1('#tpBody');
  P.querySelector('[data-all]').onclick = () => { tSel = new Set(nos); renderPanel(); };
  P.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const n = +b.dataset.dn; if(sel.length === max) tSel = new Set([n]); else { tSel.has(n) ? tSel.delete(n) : tSel.add(n); } if(!tSel.size) tSel = new Set(nos); renderPanel(); });
  P.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { tWorld = b.dataset.w === 'E' ? 'E' : +b.dataset.w; renderPanel(); });
  q1('#opUpto').onclick = () => { tUpto = !tUpto; renderPanel(); };
  const send = async (add, remove) => {
    const nosSel = [...tSel]; nosSel.forEach(n => { const cur = new Set(O[n] || O[String(n)] || []); add.forEach(x => cur.add(x)); remove.forEach(x => cur.delete(x)); O[n] = [...cur]; }); st.opens = O; renderPanel();
    try{ const r = await rpc('enko_t_open', {...tArgs(), p_nos:nosSel, p_add:add, p_remove:remove}); if(r && r.ok === false) toast('⚠️ 열지 못했어요: ' + (r.error || '')); }catch(e){ toast('⚠️ 인터넷 연결을 확인해 주세요'); }
    clearTimeout(timer); tick();
  };
  const ids = list.map(s => s.id).filter(id => id !== first);
  P.querySelectorAll('[data-sid]').forEach(b => b.onclick = () => { const id = b.dataset.sid; if(id === first) return;
    if(tUpto && tWorld !== 'E'){ const upto = list.slice(0, list.findIndex(s => s.id === id) + 1).map(s => s.id).filter(x => x !== first); send(upto, []); return; }
    stateOf(id) === 'all' ? send([], [id]) : send([id], []); });
  q1('#opAllW').onclick = () => send(ids, []);
  q1('#opNoneW').onclick = () => send([], ids);
}
/* ---------- 시작 ---------- */
function chip(){
  const top = q1('.home-top'); if(!top || !auth) return; let c = q1('#btnKeyInfo');
  if(!c){ c = document.createElement('button'); c.id = 'btnKeyInfo'; c.className = 'chip-btn'; top.insertBefore(c, top.firstChild);
    c.onclick = () => showModal({title:'🔑 이 기기의 등록 정보', html:`<ul class="rules"><li>• 기관: <b>${esc(auth.org)}</b></li><li>• 반: <b>${esc(auth.class)}</b></li><li>• ${auth.teacher ? '<b>강사 기기</b>' : `기기 번호: <b>${auth.no}번</b>`}</li>${auth.test ? '<li>• 체험용 키 (기록 저장 안 됨)</li>' : ''}</ul>`,
      buttons:[{text:'다른 키·반으로 바꾸기', onClick:() => { setTimeout(() => kick(''), 30); }}, {text:'닫기', primary:true}]}); }
  c.textContent = auth.teacher ? `👩‍🏫 ${auth.class}` : `🏫 ${auth.class} · ${auth.no}번`;
}
function started(){ opens = new Set((auth && auth.opened) || []); chip(); renderFab(); schedule(); tick(); if(window.ENKO_AFTER_KEY) window.ENKO_AFTER_KEY(); }
document.addEventListener('visibilitychange', () => { if(!document.hidden && auth){ clearTimeout(timer); tick(); } });
window.ENKO_NET = {fail, report, get auth(){ return auth; }, get locked(){ return locked; }, get sess(){ return sess; }, get gated(){ return !!(auth && !auth.teacher); }, isOpen:id => opens.has(id), _tick:tick, _mock:mock};
const skip = !CFG.requireKey || (CFG.testKey && typeof DEMO !== 'undefined' && DEMO && new URLSearchParams(location.search).get('key') !== 'ask');
window.ENKO_NEEDS_KEY = !skip && !(auth && (auth.test ? !!CFG.testKey && auth.key === CFG.testKey : Date.now() - (auth.at || 0) < GRACE));
const sameLink = LINK && auth && !auth.test && auth.key === LINK.key && (LINK.teacher ? auth.teacher : (!LINK.no || auth.no === LINK.no) && !auth.teacher);
if(LINK && !skip && !sameLink) window.ENKO_NEEDS_KEY = true;
if(skip){ auth = null; }
else if(LINK && !sameLink){ auth = null; viaLinkStart(); }
else if(window.ENKO_NEEDS_KEY){ auth = null; gate(''); }
else started();
})();
