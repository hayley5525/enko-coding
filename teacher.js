'use strict';
/* =========================================================
   엔코의 코딩 어드벤처 : 선생님 기능 (안내 · 수업 설정 · 모두의 기록)
   ========================================================= */
function askPin(then){
  if(!classSet.pin) return then();
  showModal({title:'🔑 선생님 비밀번호', html:`<input id="pinIn" type="password" inputmode="numeric" maxlength="4" placeholder="숫자 4자리" style="width:100%;padding:10px;border-radius:10px;border:2px solid #dfe4ef;font-size:1.2em">`,
    buttons:[{text:'취소'}, {text:'확인', primary:true, onClick:() => { if($('#pinIn').value === classSet.pin){ setTimeout(then, 30); return; } toast('비밀번호가 달라요'); return false; }}],
    onOpen:() => setTimeout(() => $('#pinIn').focus(), 50)});
}
/* 📘 선생님 안내 */
$('#btnGuide').onclick = () => showModal({title:'📘 선생님 안내', html:`<div style="line-height:1.65;font-size:.95em">
  <b>이 앱은?</b> 나무로봇 수업과 이어지는 블록 코딩 게임이에요. 앱에서 코드를 짜고 엔코로 시뮬레이션한 뒤, <b>같은 코드를 실제 나무로봇 보드에 끼워</b> 같은 맵에서 확인해요.
  맵 5개는 실제 나무로봇 맵과 <b>같은 칸에 같은 장소</b>가 오도록 그렸어요(그림은 새로 그림).
  <table class="tbl" style="margin:8px 0"><tr><th>월드</th><th>배우는 것</th><th>스테이지</th></tr>
  ${WORLDS.map(w => `<tr><td>${MAPS[w.map].emoji} ${w.no} ${MAPS[w.map].short}</td><td>${esc(w.concept)}</td><td>${worldStages(w.no).length}개 (보스 포함)</td></tr>`).join('')}
  <tr><td>🎉 이벤트</td><td>낚시왕 · 할로윈 · 크리스마스 (베이직 · 어드밴스드 · 마스터)</td><td>${STAGES.filter(s => s.event).length}개</td></tr></table>
  <b>🏫 배움터</b> · 첫 화면 버튼이나 월드 선택 화면 맨 앞 카드로 들어가요. 코너 4개 × (10개 + 👑 보스): <b>💻 코딩이란?</b>(명령 블록, 순서, 버그, 만약, 반복 · 👑 엔코의 하루) · <b>🧭 알고리즘이란?</b>(길 그리기, 짧은 길, 같은 곳 다른 코드, 규칙 따라가기, 들를 곳 순서, 나누기 · 👑 미로 대탐험) · <b>🧶 패턴이란?</b>(★→★★★ 묶음·빈칸·틀린 곳·숫자·블록·격자 무늬 · 👑 색칠 규칙) · <b>📍 좌표란?</b>(줄 찾기, 좌표 읽기·누르기, 헷갈리는 짝, 받아쓰기 · 👑 보물섬). 코너에 처음 들어가면 엔코가 시연 애니메이션과 그림 카드로 설명하고(🔊 목소리 켜고 끄기), 따라 해 보기 한 문제를 풀어요. 문제는 들어갈 때마다 새로 만들어져요.<br>
  <b>스테이지 종류</b> · 코딩 · 🔮 예측(코드를 읽고 멈출 칸 맞히기) · 🐞 디버깅(틀린 코드 고치기) · ✂️ 줄이기(긴 코드를 짧게) · 빈칸(빠진 블록 찾기) · 바뀌는 길(실행할 때마다 코스가 바뀜) · 👑 보스<br>
  <b>블록</b> · 🟩전진 🟨좌회전 🟥우회전 🔵함수(함수 줄 4칸)는 실제 나무로봇과 같아요. 함수를 쓰는 미션은 메인 12칸 + 함수 줄 4칸, 함수를 안 쓰는 미션은 16칸을 모두 써요.
  🔁 <b>도착할 때까지 반복</b>(한 바퀴를 다 돈 뒤 도착 칸에 있어야 멈춰요. 지나가기만 하면 실패), 🤔 <b>만약</b>은 월드 5에서만 쓰는 <b>앱 전용 블록</b>이에요(나무로봇에는 없어요).<br>
  <b>별 5개</b> · 코딩: ⭐1 도착 · ⭐2 도착 방향까지(또는 아이템 모두) · ⭐3 힌트 없이 · ⭐4 두 번 안에 성공 · ⭐5 첫 실행에 성공. 함수·✂️ 줄이기 미션만 ⭐4가 '블록 O개 이하'예요. 퀴즈·예측·배움터: 틀린 횟수 0번 ⭐5 · 1번 ⭐4 · 2번 ⭐3 · 3~4번 ⭐2 · 그 이상 ⭐1. 🔑 정답을 보면 그 문제는 ⭐3까지.<br><b>문제은행</b> · 스테이지마다 비슷한 문제 15개가 있어요. 들어갈 때마다 아직 안 푼 문제부터 5문제를 골라 차례로 풀고, 5문제 별의 평균이 스테이지 별이 돼요. 15문제를 다 풀면 🏅 문제 마스터. 월드마다 25개 + 👑 보스(🏆 표시는 도전 스테이지).<br>
  <b>수업 활용</b><br>
  • 🧩 <b>나무로봇으로 해 보기</b>: 출발 칸·방향, 지나갈 곳, 도착 칸과 보드 모양을 크게 보여 주고 미션 카드를 인쇄해요.<br>
  • 📺 <b>크게 보기</b>로 TV·프로젝터에 띄워 함께 풀 수 있어요. 단축키: Space 실행 · S 한 단계 · Esc 처음 자리로.<br>
  • 👣 <b>한 단계씩</b> 실행하면 지금 블록이 노랗게 표시되고, 만약 블록은 ✔/✘, 반복은 몇 번째인지 보여 줘요.<br>
  • 같은 스테이지에서 3번 실패하면 힌트를 열어 보자고 권해요. 📝 알고리즘 글 탭은 블록을 문장으로 바꿔 보여 줘요.<br>
  • 🔊 엔코 목소리: 미션과 힌트를 읽어 줘요(기기의 한국어 음성 사용). 첫 화면에서 끄고 켤 수 있어요.<br>
  • ⚙️ <b>수업 설정</b>: 오늘 할 월드, 순서대로 열기, 정답 숨기기, 이벤트 스테이지 열기(선생님이 열기/항상 열림), 비밀번호.<br>
  • 📋 <b>모두의 기록</b>: 이 기기에 저장된 사람별 별과 실행·실패 횟수, 만든 코드와 생각해 보기 답을 볼 수 있어요.<br>
  • 주소 옵션: <code>?answer=off</code> 정답 숨김 · <code>?order=on</code> 순서대로 · <code>?worlds=1,2</code> 오늘 할 월드 · <code>?events=on</code> 이벤트 항상 열림 · <code>?mode=demo</code> 체험 부스(저장 안 함). 여러 개는 &amp;로 이어요.<br>
  • 기록은 이 기기의 브라우저에만 저장되고 어디에도 보내지 않아요. 한 번 인터넷으로 열어 두면 그다음엔 인터넷 없이도 실행돼요.
  </div>`});

/* ⚙️ 수업 설정 */
$('#btnClass').onclick = () => askPin(classSettings);
function classSettings(){
  const tg = (on, label) => `<button type="button" class="tg${on ? ' on' : ''}">${on ? '켜짐' : '꺼짐'}</button> ${label}`;
  showModal({title:'⚙️ 수업 설정', html:`<div>
    <div class="set-row" id="rowAns">${tg(classSet.hideAnswer, '🔑 정답 예시 숨기기')}</div>
    <div class="set-row" id="rowOrder">${tg(classSet.order, '🔢 순서대로 열기 (앞 스테이지·보스를 깨야 다음이 열려요)')}</div>
    <div class="set-row"><b>📅 오늘 할 월드</b> ${WORLDS.map(w => `<label><input type="checkbox" class="wsel" value="${w.no}"${classSet.worlds.includes(w.no) ? ' checked' : ''}> ${MAPS[w.map].emoji}${w.no}</label>`).join('')}</div>
    <div class="set-row"><b>🎉 이벤트 스테이지</b>
      <label><input type="radio" name="evm" value="teacher"${classSet.eventMode !== 'always' ? ' checked' : ''}> 선생님이 열기</label>
      <label><input type="radio" name="evm" value="always"${classSet.eventMode === 'always' ? ' checked' : ''}> 항상 열림</label></div>
    <div class="set-row" id="evRow" style="padding-left:14px">${Object.keys(EVENTS).map(k => `<label><input type="checkbox" class="evsel" value="${k}"${classSet.events[k] ? ' checked' : ''}> ${EVENTS[k].name}</label>`).join('')}</div>
    <div class="howto">‘선생님이 열기’일 때 체크한 이벤트만 월드 화면에 보여요.</div>
    <div class="set-row"><b>🔑 선생님 비밀번호</b> <input id="pinNew" type="password" inputmode="numeric" maxlength="4" placeholder="0000" style="width:90px;padding:6px;border-radius:8px;border:2px solid #dfe4ef">
      <button type="button" class="tg" id="pinSave">${classSet.pin ? '바꾸기' : '정하기'}</button>${classSet.pin ? '<button type="button" class="tg" id="pinDel">없애기</button>' : ''}</div>
    <div class="howto">${classSet.pin ? '비밀번호가 있어요. 수업 설정과 모두의 기록을 열 때 물어봐요.' : '비밀번호가 없으면 누구나 설정을 바꾸고 모두의 기록을 볼 수 있어요.'}</div>
  </div>`, onOpen:() => {
    const tog = (row, key) => $(row + ' .tg').onclick = () => { classSet[key] = !classSet[key]; saveClass(); classSettings(); };
    tog('#rowAns', 'hideAnswer'); tog('#rowOrder', 'order');
    $$('.wsel').forEach(c => c.onchange = () => { classSet.worlds = $$('.wsel').filter(x => x.checked).map(x => +x.value); if(!classSet.worlds.length) classSet.worlds = [1]; saveClass(); });
    $$('input[name=evm]').forEach(r => r.onchange = () => { classSet.eventMode = r.value; saveClass(); $('#evRow').style.opacity = r.value === 'always' ? .4 : 1; });
    $('#evRow').style.opacity = classSet.eventMode === 'always' ? .4 : 1;
    $$('.evsel').forEach(c => c.onchange = () => { classSet.events[c.value] = c.checked; saveClass(); });
    $('#pinSave').onclick = () => { const v = $('#pinNew').value; if(!/^\d{4}$/.test(v)){ toast('숫자 4자리로 정해요'); return; } classSet.pin = v; saveClass(); toast('비밀번호를 정했어요'); classSettings(); };
    const pd = $('#pinDel'); if(pd) pd.onclick = () => { classSet.pin = ''; saveClass(); classSettings(); };
  }});
}

/* 📋 모두의 기록 */
$('#btnBoard').onclick = () => askPin(showBoard);
const learnCols = () => (typeof ALL_ACTS !== 'undefined' ? ALL_ACTS : []).map(a => ({id:'L-' + a.id, title:'배움터 ' + a.title, boss:a.boss, corner:a.id[0], no:a.id.slice(1)}));
const learnCorners = () => typeof CORNERS !== 'undefined' ? CORNERS : [];
function boardRows(){ const names = [''].concat(people.list); return names.map(n => ({name:n, sv:svOf(n)})).filter(r => r.name || Object.keys(r.sv.stars).length); }
function showBoard(){
  const rows = boardRows(), LC = learnCols(), list = LC.concat(STAGES);
  const head = learnCorners().map(k => `<th colspan="${LC.filter(c => c.corner === k).length}" title="배움터 ${LEARN[k].name}">🏫${LEARN[k].emoji}</th>`).join('') + WORLDS.map(w => `<th colspan="${worldStages(w.no).length}">${MAPS[w.map].emoji}${w.no}</th>`).join('') + `<th colspan="${list.filter(s => s.event).length}">🎉</th>`;
  const sub = list.map(s => `<th title="${esc(s.title)}">${s.boss ? '👑' : s.corner ? s.no : s.event ? s.event[0].toUpperCase() + s.lv : s.id.split('-')[1]}</th>`).join('');
  const body = rows.map(r => `<tr><td class="nm" data-n="${esc(r.name)}">${esc(r.name || '(이름 없음)')}</td><td>${totalStars(r.sv)}</td>${list.map(s => { const n = r.sv.stars[s.id] || 0, t = r.sv.tries[s.id] || {};
    const hard = !n && (t.fail || 0) >= 3; return `<td style="${hard ? 'background:#ffd9d4' : n === 5 ? 'background:#e9f7ef' : ''}">${n ? n : (t.run ? '·' : '')}${(r.sv.solved || {})[s.id] && r.sv.solved[s.id].length >= 15 ? '🏅' : ''}</td>`; }).join('')}</tr>`).join('');
  showModal({title:'📋 모두의 기록', html:`<div class="howto">숫자 = 별 개수(최고 5) · · = 해 봤지만 아직 못 깸 · 빨간 칸 = 3번 넘게 실패 · 🏅 문제 15개 모두 풂. 이름을 누르면 만든 코드를 볼 수 있어요.</div>
    <div style="overflow:auto;margin-top:8px"><table class="tbl"><tr><th rowspan="2">이름</th><th rowspan="2">⭐</th>${head}</tr><tr>${sub}</tr>${body || '<tr><td colspan="99">아직 기록이 없어요</td></tr>'}</table></div>
    <div class="set-row" style="margin-top:10px"><button class="tg" id="bulkNames">👥 이름 한꺼번에 넣기</button><button class="tg" id="csvOut">⬇️ 기록 CSV 저장</button></div>`,
    onOpen:() => {
      $$('.tbl td.nm').forEach(td => td.onclick = () => showStudent(td.dataset.n));
      $('#bulkNames').onclick = bulkNames; $('#csvOut').onclick = exportCSV;
    }, buttons:[{text:'닫기', primary:true}]});
}
function showStudent(n){
  const sv = svOf(n);
  const items = learnCols().concat(STAGES).filter(s => sv.prog[s.id] || sv.stars[s.id] || sv.reflect[s.id]).map(s => {
    const p = sv.prog[s.id], t = sv.tries[s.id] || {};
    return `<div style="border-bottom:1px solid #eef1f8;padding:6px 0"><b>${esc(s.id)} ${esc(s.title)}</b> ${'⭐'.repeat(sv.stars[s.id] || 0)}${(sv.solved || {})[s.id] ? ` · 푼 문제 ${sv.solved[s.id].length}` : ''}
      <span class="howto">실행 ${t.run || 0}번 · 실패 ${t.fail || 0}번${t.first ? ' · ' + t.first + '번째에 처음 성공' : ''}</span>
      ${p ? `<div class="pseudo" style="margin-top:4px">${esc(ENG.progText(p))} (블록 ${ENG.countBlocks(p)}개)</div>` : ''}
      ${sv.reflect[s.id] ? `<div>🗣️ ${esc(sv.reflect[s.id])}</div>` : ''}</div>`; }).join('');
  showModal({title:'👤 ' + esc(n || '이름 없음') + ' 의 기록', html:`<div>⭐ ${totalStars(sv)} · ${rankOf(totalStars(sv))[1]} ${rankOf(totalStars(sv))[2]}</div>${items || '<p>아직 기록이 없어요.</p>'}`,
    buttons:[{text:'← 모두의 기록', onClick:() => { setTimeout(showBoard, 30); }}, {text:'닫기', primary:true}]});
}
function bulkNames(){
  showModal({title:'👥 이름 한꺼번에 넣기', html:`<div class="howto">한 줄에 하나씩, 또는 <b>1-25</b>처럼 번호 범위를 적어요.</div><textarea id="bulkIn" placeholder="1-25"></textarea>`,
    buttons:[{text:'취소'}, {text:'넣기', primary:true, onClick:() => { const v = $('#bulkIn').value.trim(); let add = [];
      const m = v.match(/^(\d+)\s*-\s*(\d+)$/); if(m){ for(let i = +m[1]; i <= +m[2]; i++) add.push(i + '번'); } else add = v.split(/\n|,/).map(x => x.trim()).filter(Boolean);
      add.forEach(n => { if(!people.list.includes(n)) people.list.push(n); }); savePeople(); renderWho(); toast(add.length + '명을 넣었어요'); setTimeout(showBoard, 30); }}]});
}
function exportCSV(){
  const rows = boardRows(), list = learnCols().concat(STAGES);
  const lines = [['이름', '별 합계', ...list.map(s => s.id + ' ' + s.title)].join(',')];
  rows.forEach(r => lines.push([r.name || '(이름 없음)', totalStars(r.sv), ...list.map(s => r.sv.stars[s.id] || 0)].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')));
  const blob = new Blob(['﻿' + lines.join('\n')], {type:'text/csv'}); const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = '엔코_코딩어드벤처_기록.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
