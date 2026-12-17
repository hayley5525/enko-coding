'use strict';
/* =========================================================
   엔코의 코딩 어드벤처 : 실행 엔진 (화면과 상관없는 순수 계산)
   - 맵 6×6, 좌표 A~F(가로) · 1~6(세로), 방향 N E S W
   - 블록: F 전진, L 왼쪽 돌기, R 오른쪽 돌기(제자리 90°), P 함수(함수 줄 실행)
     앱 전용: {t:'rep', body:[...]} 도착할 때까지 반복
             {t:'if', c:'obst'|'edge'|'block'|'item', then:[...], else:[...]}
   - 브라우저와 Node(검증 스크립트) 양쪽에서 쓴다.
   ========================================================= */
(function(root){
const COLS = 'ABCDEF', DIRS = ['N','E','S','W'];
const DV = {N:[0,-1], E:[1,0], S:[0,1], W:[-1,0]};
const DIR_KO = {N:'북쪽', E:'동쪽', S:'남쪽', W:'서쪽'};
const DIR_ARROW = {N:'↑', E:'→', S:'↓', W:'←'};
const pos = c => [COLS.indexOf(c[0]), +c.slice(1) - 1];
const cell = (x, y) => COLS[x] + (y + 1);
const inMap = (x, y) => x >= 0 && x < 6 && y >= 0 && y < 6;
const turn = (d, k) => DIRS[(DIRS.indexOf(d) + (k === 'R' ? 1 : 3)) % 4];

/* 블록 개수 (함수 줄 포함) */
function countBlocks(prog){
  let n = 0;
  const walk = list => list.forEach(b => {
    n++;
    if(b && typeof b === 'object'){ if(b.t === 'rep') walk(b.body); else { walk(b.then); walk(b.else); } }
  });
  walk(prog.main || []); walk(prog.fn || []);
  return n;
}
function usesAppOnly(prog){
  let u = false; const walk = l => l.forEach(b => { if(b && typeof b === 'object'){ u = true; } });
  walk(prog.main || []); return u;
}

/* 세상(월드) 만들기 */
function makeWorld(stage, course){
  const c = course || stage;
  const obst = new Set([...(stage.themeObst || []), ...(c.obst || [])]);
  const items = {};
  (c.items || []).forEach(it => { items[it.cell] = {icon: it.icon, pts: it.pts || 1, got:false}; });
  const [x, y] = pos(c.start);
  return { x, y, d: c.dir, obst, items, ways: (c.ways || []).slice(), wayIdx: 0,
           goal: c.goal ? {cell:c.goal.cell, dir:c.goal.dir || null} : null,
           score: 0, got: 0, totalItems: (c.items || []).length, moves: 0, path:[[x, y]] };
}
function ahead(w){ const v = DV[w.d]; return [w.x + v[0], w.y + v[1]]; }
function evalCond(w, c){
  const [nx, ny] = ahead(w), inside = inMap(nx, ny);
  const ob = inside && w.obst.has(cell(nx, ny));
  if(c === 'obst') return ob;
  if(c === 'edge') return !inside;
  if(c === 'block') return ob || !inside;
  if(c === 'item') return inside && !!w.items[cell(nx, ny)] && !w.items[cell(nx, ny)].got;
  if(c === 'free') return inside && !ob;
  return false;
}
function atGoal(w){
  if(!w.goal) return false;
  if(w.wayIdx < w.ways.length) return false;
  return cell(w.x, w.y) === w.goal.cell;
}
/* 한 걸음 실행: 결과 {ok, crash:'edge'|'obst'|null} */
function act(w, k){
  if(k === 'L' || k === 'R'){ w.d = turn(w.d, k); return {ok:true}; }
  if(k === 'F'){
    const [nx, ny] = ahead(w);
    if(!inMap(nx, ny)) return {ok:false, crash:'edge', at:[nx, ny]};
    if(w.obst.has(cell(nx, ny))) return {ok:false, crash:'obst', at:[nx, ny]};
    w.x = nx; w.y = ny; w.moves++; w.path.push([nx, ny]);
    const cc = cell(nx, ny), it = w.items[cc];
    if(it && !it.got){ it.got = true; w.got++; w.score += it.pts; }
    if(w.wayIdx < w.ways.length && w.ways[w.wayIdx] === cc) w.wayIdx++;
    return {ok:true, moved:true};
  }
  return {ok:true};
}

/* 실행기: 제너레이터. 한 블록씩 {node, path, kind, ...} 을 내보낸다.
   path = 블록의 위치(['main',3] / ['fn',1] / ['main',0,'body',2] ...) */
function* runGen(prog, w, opt = {}){
  const LIMIT = opt.limit || 400; let steps = 0;
  function* seq(list, base, inUntil){
    for(let i = 0; i < list.length; i++){
      const b = list[i], p = base.concat(i);
      if(++steps > LIMIT){ yield {kind:'limit', path:p}; return 'stop'; }
      if(b === null || b === undefined){ yield {kind:'empty', path:p}; return 'stop'; }
      if(typeof b === 'string'){
        if(b === 'P'){
          yield {kind:'call', path:p, node:b};
          const r = yield* seq(prog.fn || [], ['fn'], inUntil);
          if(r === 'stop' || r === 'arrive') return r;
          continue;
        }
        const res = act(w, b);
        yield {kind:'act', path:p, node:b, res};
        if(!res.ok) return 'stop';
      } else if(b.t === 'rep'){
        let k = 0;
        while(true){
          if(atGoal(w)) { yield {kind:'until', path:p, done:true, count:k}; break; }
          if(++k > 60){ yield {kind:'limit', path:p}; return 'stop'; }
          yield {kind:'until', path:p, done:false, count:k};
          const r = yield* seq(b.body, p.concat('body'), true);
          if(r === 'stop') return 'stop';
          if(r === 'arrive'){ yield {kind:'until', path:p, done:true, count:k}; break; }
          if(b.body.length === 0) { yield {kind:'limit', path:p}; return 'stop'; }
        }
      } else if(b.t === 'if'){
        const v = evalCond(w, b.c);
        yield {kind:'if', path:p, node:b, value:v};
        const r = yield* seq(v ? b.then : b.else, p.concat(v ? 'then' : 'else'), inUntil);
        if(r === 'stop' || r === 'arrive') return r;
      }
    }
    return 'ok';
  }
  const r = yield* seq(prog.main || [], ['main'], false);
  return r;
}
/* 끝까지 한 번에 실행 → 결과 요약 */
function runAll(prog, stage, course){
  const w = makeWorld(stage, course);
  const g = runGen(prog, w); let last = null, ev;
  while(!(ev = g.next()).done){ last = ev.value; if(ev.value.kind === 'act' && !ev.value.res.ok) break; if(ev.value.kind === 'limit' || ev.value.kind === 'empty') break; }
  return judge(w, last, stage);
}
function judge(w, last, stage){
  let fail = null;
  if(last && last.kind === 'act' && !last.res.ok) fail = last.res.crash;
  else if(last && last.kind === 'limit') fail = 'limit';
  else if(last && last.kind === 'empty') fail = 'empty';
  const endCell = cell(w.x, w.y);
  const waysOk = w.wayIdx >= w.ways.length;
  const goalOk = !w.goal || endCell === w.goal.cell;
  const dirOk = !w.goal || !w.goal.dir || w.d === w.goal.dir;
  const itemsNeed = stage.needAll ? w.got === w.totalItems : true;
  const scoreOk = stage.needScore ? w.score >= stage.needScore : true;
  const success = !fail && waysOk && goalOk && dirOk && itemsNeed && scoreOk;
  let why = null;
  if(fail) why = fail;
  else if(!goalOk) why = 'notgoal';
  else if(!waysOk) why = 'ways';
  else if(!dirOk) why = 'dir';
  else if(!itemsNeed) why = 'items';
  else if(!scoreOk) why = 'score';
  return {success, why, w, end:endCell, dir:w.d};
}

/* ---------- BFS 풀이기 (검증·정답용) ----------
   순차(F/L/R) + 선택적 함수(P, 함수 줄 ≤4). 경유지 순서·아이템·도착 방향을 모두 따진다.
   cost = 전체 블록 수(메인 + 함수 줄). 가장 적은 블록의 프로그램을 돌려준다. */
function solve(stage, opt = {}){
  const course = opt.course || stage;
  const blocks = opt.blocks || stage.blocks || ['F','L','R'];
  const maxMain = opt.maxMain || stage.maxMain || 12;
  const useFn = blocks.includes('P');
  const fnList = [[]];
  if(useFn){
    const ks = ['F','L','R'];
    for(let n = 1; n <= (stage.fnSlots || 4); n++){
      const rec = (a) => { if(a.length === n){ fnList.push(a.slice()); return; } ks.forEach(k => { a.push(k); rec(a); a.pop(); }); };
      rec([]);
    }
  }
  let best = null;
  for(const fn of fnList){
    if(fn.length && best && fn.length + 1 >= countBlocks(best)) continue;
    const r = bfsMain(stage, course, fn, blocks, maxMain, opt);
    if(r){ const prog = {main:r, fn: fn.length ? fn : []};
      if(fn.length && !r.includes('P')) continue;
      const n = countBlocks(prog);
      if(!best || n < countBlocks(best) || (n === countBlocks(best) && (opt.preferScore ? false : false))) best = prog; }
  }
  return best;
}
function bfsMain(stage, course, fn, blocks, maxMain, opt){
  const w0 = makeWorld(stage, course);
  const itemCells = Object.keys(w0.items);
  const needAll = stage.needAll || opt.needAll;
  const goal = w0.goal;
  const toks = blocks.filter(b => b === 'F' || b === 'L' || b === 'R' || (b === 'P' && fn.length));
  const key = s => s.x + ',' + s.y + ',' + s.d + ',' + s.wi + ',' + s.mask;
  const start = {x:w0.x, y:w0.y, d:w0.d, wi:0, mask:0, prog:[], score:0};
  const q = [start], seen = new Set([key(start)]);
  const apply = (s, k) => {
    const n = {x:s.x, y:s.y, d:s.d, wi:s.wi, mask:s.mask, score:s.score};
    const seqk = k === 'P' ? fn : [k];
    for(const a of seqk){
      if(a === 'L' || a === 'R'){ n.d = turn(n.d, a); continue; }
      const v = DV[n.d], nx = n.x + v[0], ny = n.y + v[1];
      if(!inMap(nx, ny) || w0.obst.has(cell(nx, ny))) return null;
      n.x = nx; n.y = ny; const cc = cell(nx, ny);
      const ii = itemCells.indexOf(cc);
      if(ii >= 0 && !(n.mask & (1 << ii))){ n.mask |= (1 << ii); n.score += w0.items[cc].pts; }
      if(n.wi < w0.ways.length && w0.ways[n.wi] === cc) n.wi++;
    }
    return n;
  };
  const isGoal = s => {
    if(s.wi < w0.ways.length) return false;
    if(goal){ if(cell(s.x, s.y) !== goal.cell) return false; if(goal.dir && s.d !== goal.dir) return false; }
    if(needAll && s.mask !== (1 << itemCells.length) - 1) return false;
    if(stage.needScore && s.score < stage.needScore) return false;
    return true;
  };
  if(isGoal(start) && goal) return [];
  while(q.length){
    const s = q.shift();
    if(s.prog.length >= maxMain) continue;
    for(const k of toks){
      const n = apply(s, k); if(!n) continue;
      n.prog = s.prog.concat(k);
      if(isGoal(n)) return n.prog;
      const kk = key(n); if(seen.has(kk)) continue; seen.add(kk); q.push(n);
    }
  }
  return null;
}
/* 블록 수 제한 안에서 얻을 수 있는 최대 점수 (낚시왕 별 3개 기준) */
function maxScore(stage, limit){
  const w0 = makeWorld(stage), itemCells = Object.keys(w0.items);
  const fnList = [[]];
  if((stage.blocks || []).includes('P')){
    const ks = ['F','L','R'];
    for(let n = 1; n <= 4; n++){ const rec = a => { if(a.length === n){ fnList.push(a.slice()); return; } ks.forEach(k => { a.push(k); rec(a); a.pop(); }); }; rec([]); }
  }
  let best = 0, bestProg = null;
  for(const fn of fnList){
    const budget = limit - fn.length; if(budget <= 0) continue;
    const toks = ['F','L','R'].concat(fn.length ? ['P'] : []);
    let layer = [{x:w0.x, y:w0.y, d:w0.d, mask:0, score:0, wi:0, prog:[]}];
    const seen = new Map();
    for(let depth = 0; depth < budget; depth++){
      const next = [];
      for(const s of layer){
        for(const k of toks){
          let n = {x:s.x, y:s.y, d:s.d, mask:s.mask, score:s.score, wi:s.wi}, ok = true;
          for(const a of (k === 'P' ? fn : [k])){
            if(a !== 'F'){ n.d = turn(n.d, a); continue; }
            const v = DV[n.d], nx = n.x + v[0], ny = n.y + v[1];
            if(!inMap(nx, ny) || w0.obst.has(cell(nx, ny))){ ok = false; break; }
            n.x = nx; n.y = ny; const ii = itemCells.indexOf(cell(nx, ny));
            if(ii >= 0 && !(n.mask & (1 << ii))){ n.mask |= 1 << ii; n.score += w0.items[cell(nx, ny)].pts; }
            if(n.wi < w0.ways.length && w0.ways[n.wi] === cell(nx, ny)) n.wi++;
          }
          if(!ok) continue;
          n.prog = s.prog.concat(k);
          const kk = n.x + ',' + n.y + ',' + n.d + ',' + n.mask + ',' + n.wi;
          if(seen.has(kk) && seen.get(kk) <= depth) continue; seen.set(kk, depth);
          const goalOk = !w0.goal || (cell(n.x, n.y) === w0.goal.cell && n.wi >= w0.ways.length && (!w0.goal.dir || n.d === w0.goal.dir));
          if(goalOk && n.score > best){ best = n.score; bestProg = {main:n.prog, fn: fn.length ? fn : []}; }
          next.push(n);
        }
      }
      layer = next;
    }
  }
  return {best, prog: bestProg};
}

/* ---------- 실행할 때마다 바뀌는 코스 (우주 월드) ----------
   rule: 정답 프로그램. 무작위로 출발·운석을 놓고 정답 프로그램으로 실제 실행해 본 뒤,
   지나간 칸 중 하나를 도착지로 정한다. 조건 판단이 need번 이상 일어나야 통과. */
const rnd = n => Math.floor(Math.random() * n);
function genCourse(stage){
  const G = stage.gen;
  for(let tries = 0; tries < 3000; tries++){
    const start = cell(rnd(6), rnd(6)), dir = DIRS[rnd(4)];
    const obst = [];
    const nObst = G.meteors ? G.meteors[0] + rnd(G.meteors[1] - G.meteors[0] + 1) : 0;
    const theme = new Set(stage.themeObst || []);
    if(theme.has(start)) continue;
    for(let i = 0; i < nObst; i++){ const c = cell(rnd(6), rnd(6)); if(c !== start && !theme.has(c) && !obst.includes(c)) obst.push(c); }
    const course = {start, dir, obst, ways:[], items:[]};
    // 정답 프로그램으로 실행해 길을 얻는다 (도착지 없이)
    const w = makeWorld(stage, course);
    const trace = []; let condHits = 0, ok = true;
    const prog = stage.answer;
    // 도착 없는 반복: 걸음 수 제한까지 돌려 본다
    const g = runGen(prog, w, {limit:200});
    let ev, visited = new Set([start]), lastLen = 0;
    while(!(ev = g.next()).done){
      const e = ev.value;
      if(e.kind === 'if' && e.value) condHits++;
      if(e.kind === 'act'){ if(!e.res.ok){ ok = false; break; }
        if(e.res.moved){ const cc = cell(w.x, w.y); if(visited.has(cc)) break; visited.add(cc); } }
      if(e.kind === 'until' && !e.done && e.count > 1){ const cc = cell(w.x, w.y); if(cc !== start) trace.push({cell:cc, hits:condHits, moves:w.moves}); } // 반복 한 바퀴가 끝난 자리만 도착지 후보
      if(e.kind === 'limit') break;
      if(w.moves > 24) break;
    }
    const cand = trace.filter(t => t.hits >= (G.need || 0) && t.moves >= (G.minLen || 3) && t.moves <= (G.maxLen || 20));
    if(!cand.length) continue;
    const pick = cand[rnd(cand.length)];
    course.goal = {cell: pick.cell};
    if(G.stars){ // 별가루: 길 위에 놓기
      const on = trace.filter(t => t.moves < pick.moves).map(t => t.cell);
      for(let i = 0; i < G.stars && on.length; i++){ const j = rnd(on.length); course.items.push({cell:on[j], icon:'✨'}); on.splice(j, 1); }
    }
    // 확인: 정답 프로그램이 성공해야 하고, 막 짠 순차(반복+전진만)는 실패해야 한다
    const chk = runAll(prog, stage, course);
    if(!chk.success) continue;
    if(G.mustFailPlain){ const plain = runAll({main:[{t:'rep', body:['F']}]}, stage, course); if(plain.success) continue; }
    if(G.mustFail){ let bad = false; for(const p of G.mustFail){ if(runAll(p, stage, course).success){ bad = true; break; } } if(bad) continue; }
    return course;
  }
  return null;
}


/* 코드를 짧은 말로: 전진 2 → 오른쪽 → 전진 2 */
const KOB = {F:'전진', L:'좌회전', R:'우회전', P:'함수'};
const COND_KO = {obst:'앞에 운석이 있다', edge:'앞이 맵 끝이다', block:'앞이 막혀 있다', item:'앞에 아이템이 있다'};
function seqText(list){
  const out = []; let i = 0;
  while(i < list.length){
    const b = list[i];
    if(typeof b === 'string'){ let n = 1; while(list[i + n] === b) n++; out.push(KOB[b] + (n > 1 ? ' ' + n : '')); i += n; continue; }
    if(b.t === 'rep') out.push('🔁[ ' + seqText(b.body) + ' ]');
    else out.push('🤔만약 ' + (COND_KO[b.c] || b.c) + ' → ' + (seqText(b.then) || '없음') + ' / 아니면 → ' + (seqText(b.else) || '없음'));
    i++;
  }
  return out.join(' → ');
}
function progText(p){ return (p.fn && p.fn.length ? '함수 줄: ' + seqText(p.fn) + ' / 메인: ' : '') + seqText(p.main || []); }

const API = {KOB, COND_KO, seqText, progText, COLS, DIRS, DV, DIR_KO, DIR_ARROW, pos, cell, inMap, turn, countBlocks, usesAppOnly,
  makeWorld, ahead, evalCond, atGoal, act, runGen, runAll, judge, solve, maxScore, genCourse};
if(typeof module !== 'undefined' && module.exports) module.exports = API;
else root.ENG = API;
})(typeof window !== 'undefined' ? window : globalThis);
