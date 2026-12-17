'use strict';
/* =========================================================
   엔코의 코딩 어드벤처 : 맵 5개
   - 실제 나무로봇 맵과 같은 칸에 같은 장소가 오도록 배치했다(그림은 새로 그림).
     그래서 앱에서 짠 코드를 실제 나무로봇 맵 위에서 그대로 실행해 볼 수 있다.
   - 칸 표기: '지형' 또는 '지형:이모지:이름'.  A1 칸은 언제나 출발 나침반.
   ========================================================= */
const MAPS = {
  base: {
    name:'기본맵', short:'기본', emoji:'🏰', world:1,
    bg:'#fbf6ec', line:'#6b2d4a',
    terr:{w:['#5aa9e6','wave'], o:['#f4a24a','dot'], y:['#f8d26a','dot'], g:['#7cc97a','grass'], G:['#3f9b6a','grass'], p:['#6b2d4a',''], t:['#5aa9e6',''], k:['#fbf6ec','']},
    grid:[
      ['start','o','k:G:G 칸','y','g:🌼:꽃밭','G'],
      ['k:R:R 칸','p:🌳:큰 나무','w','w','y','o'],
      ['o','y','G','k:Y:Y 칸','o','w:🚢:배'],
      ['w','g','t:🏔️:눈 덮인 산','G','g','w'],
      ['k:🏰:성','y:🌵:선인장','w','y','k:P:P 칸','o'],
      ['w','t:🏘️:마을','w','k:B:B 칸','w','w']],
    letters:{G:'#6cc08a', R:'#e4483f', Y:'#f7c948', P:'#6b2d4a', B:'#5aa9e6'},
    themeObst:[], item:{icon:'🍎', name:'사과'}, obstIcon:'🚧', obstName:'공사 중'
  },
  sea: {
    name:'바다맵', short:'바다', emoji:'🐳', world:2,
    bg:'#5aa9e6', line:'#1d4f86',
    terr:{d:['#2f6fb0','wave'], l:['#8fd0f2','wave'], s:['#f6e3b4','dot'], k:['#2b2b33',''], y:['#8fd0f2','wave']},
    grid:[
      ['start','d','l','l:🧊:빙산','d:⚓:닻','k:🏴‍☠️:해적 깃발'],
      ['s:🐚:조개 해변','l:🌳:새들의 섬','d','d:🪼:해파리','l:💰:보물 상자','d'],
      ['d','l','l','s:🏝️:야자섬','l:🕊️:갈매기','y:🛥️:노란 잠수함'],
      ['l:🌀:소용돌이','l','d:🐟:물고기 바위','d','l','l'],
      ['s:⛵:해적선','d:🪼:해파리','s:⭐:불가사리 해변','d','d:🌋:바닷속 화산','d'],
      ['d','l:🐳:고래','d','d:🏛️:바닷속 신전','d','d']],
    themeObst:['A4','E5'], item:{icon:'🦪', name:'진주'}, obstIcon:'🪨', obstName:'암초'
  },
  city: {
    name:'도시맵', short:'도시', emoji:'🏙️', world:3,
    bg:'#e9eef3', line:'#5c6470',
    terr:{e:['#e9eef3','check'], r:['#6b7280','road'], b:['#8e7cc3',''], p:['#7cc97a','grass'], c:['#bfe4f7',''], y:['#ffd98a',''], h:['#ffffff','']},
    grid:[
      ['start','e','c:🚲:자전거','e','c:🧯:소화전','p:🪑:공원 벤치'],
      ['b:🏢:빌딩','c:🪧:광고판','e','r','e','e'],
      ['c:🚦:신호등','p:🌳:공원','y:🏦:은행','e','b:🏢:빌딩','c:🚐:택시'],
      ['e','r','b:🏢:빌딩','e','e','r'],
      ['r','b:🏢:빌딩','e','c:🌉:다리','y:🏪:시장','e'],
      ['c:🏫:학교','e','b:🏢:빌딩','h:🏥:병원','r','e']],
    themeObst:[], item:{icon:'📦', name:'택배'}, obstIcon:'🚧', obstName:'공사 중'
  },
  egypt: {
    name:'이집트맵', short:'이집트', emoji:'🐫', world:4,
    bg:'#f6e2bd', line:'#a8662c',
    terr:{s:['#f6e2bd','sand'], n:['#3b8fcf','wave'], h:['#f3b46a','']},
    grid:[
      ['start','s','h:📜:벽화','s','n','h:🗿:석상'],
      ['h:🖼️:악어 벽화','s:🌴:오아시스 나무','n','s:💎:보석','n:🐊:악어','s'],
      ['s','n','s','h:🦁:스핑크스','s','s:🚙:탐험 차'],
      ['n:🐊:악어','s','s:🔺:피라미드 두 개','s','n','s'],
      ['h:🏛️:신전','s:💎:보석','n','s','s:🔺:피라미드','s'],
      ['s','s:🏝️:오아시스','n','h:⚱️:무덤','n:🐊:악어','n']],
    themeObst:['E2','A4','E6'], item:{icon:'🪙', name:'금화'}, obstIcon:'🧱', obstName:'무너진 돌'
  },
  space: {
    name:'우주맵', short:'우주', emoji:'🚀', world:5,
    bg:'#1e1838', line:'#8b86b8',
    terr:{k:['#221b42','stars'], b:['#2a6fd6','stars'], u:['#6b3a8c','stars'], g:['#a8a8b3',''], o:['#e46b3c','']},
    grid:[
      ['start','k','b:🌍:지구','k','k:☄️:운석','k'],
      ['u:🌕:달','g:🌑:달 표면','k:🛰️:우주정거장','k','k','k'],
      ['k','k','k:☄️:운석','o:☀️:태양','k','k:🚀:로켓'],
      ['k','k','o:🌋:화산 행성','k','k','k'],
      ['b:🧊:얼음 행성','k','k','k','o:🏔️:붉은 산 행성','k'],
      ['k','k:🌌:태양계','k','o:🪐:줄무늬 행성','k:☄️:운석','k']],
    themeObst:['E1','C3','E6'], item:{icon:'✨', name:'별가루'}, obstIcon:'☄️', obstName:'운석'
  },
};
/* 칸 정보: {terr, emoji, name} */
function tileOf(mapKey, c){
  const m = MAPS[mapKey], x = 'ABCDEF'.indexOf(c[0]), y = +c.slice(1) - 1;
  const raw = m.grid[y][x];
  if(raw === 'start') return {terr:'start', emoji:'', name:'출발 나침반'};
  const [t, e, n] = raw.split(':');
  return {terr:t, emoji:e || '', name:n || ''};
}
if(typeof module !== 'undefined' && module.exports) module.exports = {MAPS, tileOf};
