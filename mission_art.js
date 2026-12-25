/* 🎨 미션 안내 그림 — 11종 인라인 SVG 애니메이션 (window.MissionArt.html(name))
   · 모든 그림은 320×96, 12px 이상 짧은 한국어, 어두운 배경(#101a30), SVG 내부 id 없음.
   · prefers-reduced-motion: reduce 에서는 애니메이션을 멈추고 뜻이 통하는 마지막 장면을 보여 준다. */
(function () {
  'use strict';
  if (window.MissionArt) return;

  const STYLE_ID = 'ma-style';
  const CSS = `
.ma-svg{display:block;width:100%;height:auto;max-height:110px;border-radius:8px;background:#101a30;overflow:hidden}
.ma-svg text{font-family:"Malgun Gothic",system-ui,sans-serif;user-select:none}
/* 1) split: 긴 시간표 -> 우클릭 메뉴 -> 두 토막 */
.ma-split-whole{animation:ma-fade-out 3.2s ease-in-out infinite}
.ma-split-menu{transform-box:fill-box;transform-origin:center;animation:ma-split-menu 3.2s ease-in-out infinite}
.ma-split-l{animation:ma-split-l 3.2s ease-in-out infinite}
.ma-split-r{animation:ma-split-r 3.2s ease-in-out infinite}
.ma-split-res{animation:ma-fade-in 3.2s ease-in-out infinite}
@keyframes ma-fade-out{0%,38%{opacity:1}48%,100%{opacity:0}}
@keyframes ma-fade-in{0%,45%{opacity:0}56%,100%{opacity:1}}
@keyframes ma-split-menu{0%,14%{opacity:.35;transform:scale(.96)}26%,46%{opacity:1;transform:scale(1.03)}56%,100%{opacity:.95;transform:scale(1)}}
@keyframes ma-split-l{0%,44%{transform:translateX(4px)}56%,100%{transform:translateX(0)}}
@keyframes ma-split-r{0%,44%{transform:translateX(-4px)}56%,100%{transform:translateX(0)}}
/* 2) edge: 세로 경계선 좌우 끌기 */
.ma-edge-l{transform-origin:20px 31px;animation:ma-edge-l 3s ease-in-out infinite}
.ma-edge-r{transform-origin:300px 31px;animation:ma-edge-r 3s ease-in-out infinite}
.ma-edge-h{animation:ma-edge-h 3s ease-in-out infinite}
@keyframes ma-edge-l{0%,10%{transform:scaleX(1)}38%,48%{transform:scaleX(1.3)}76%,86%{transform:scaleX(.7)}100%{transform:scaleX(1)}}
@keyframes ma-edge-r{0%,10%{transform:scaleX(1)}38%,48%{transform:scaleX(.7)}76%,86%{transform:scaleX(1.3)}100%{transform:scaleX(1)}}
@keyframes ma-edge-h{0%,10%{transform:translateX(0)}38%,48%{transform:translateX(42px)}76%,86%{transform:translateX(-42px)}100%{transform:translateX(0)}}
/* 3) fit: 쉬기가 줄며 구간 끝에 맞춤 */
.ma-fit-rest{transform-origin:84px 41px;animation:ma-fit-rest 3.2s ease-in-out infinite}
.ma-fit-rest-t{animation:ma-fit-rest-t 3.2s ease-in-out infinite}
.ma-fit-b3{animation:ma-fit-b3 3.2s ease-in-out infinite}
.ma-fit-over{animation:ma-fade-out 3.2s ease-in-out infinite}
.ma-fit-ok{animation:ma-fade-in 3.2s ease-in-out infinite}
@keyframes ma-fit-rest{0%,28%{transform:scaleX(1)}56%,100%{transform:scaleX(.591)}}
@keyframes ma-fit-rest-t{0%,28%{transform:translateX(0)}56%,100%{transform:translateX(-18px)}}
@keyframes ma-fit-b3{0%,28%{transform:translateX(0)}56%,100%{transform:translateX(-36px)}}
/* 4) saveflash: 이 컴퓨터에 저장 vs 로봇에 굽기 */
.ma-sf-old{transform-origin:112px 54px;animation:ma-sf-old 3.4s ease-in-out infinite}
.ma-sf-new{animation:ma-sf-new 3.4s ease-in-out infinite}
.ma-sf-flow{stroke-dasharray:6 5;animation:ma-dash 1.2s linear infinite}
@keyframes ma-sf-old{0%,25%{opacity:1;transform:rotate(0deg)}38%,48%{opacity:.2;transform:rotate(0deg)}62%,100%{opacity:1;transform:rotate(-13deg)}}
@keyframes ma-sf-new{0%,25%{opacity:1}38%,48%{opacity:.3}62%,100%{opacity:1}}
@keyframes ma-dash{to{stroke-dashoffset:-22}}
/* 5) oneboard: 조종기 먼저, 로봇 나중에 하나씩 따로 */
.ma-ob-1{animation:ma-ob-1 3.6s ease-in-out infinite}
.ma-ob-2{animation:ma-ob-2 3.6s ease-in-out infinite}
.ma-ob-w1{animation:ma-ob-w1 3.6s ease-in-out infinite}
.ma-ob-w2{animation:ma-ob-w2 3.6s ease-in-out infinite}
@keyframes ma-ob-1{0%,8%{transform:translateX(0)}18%,36%{transform:translateX(-20px)}46%,100%{transform:translateX(0)}}
@keyframes ma-ob-2{0%,50%{transform:translateX(0)}62%,84%{transform:translateX(-20px)}96%,100%{transform:translateX(0)}}
@keyframes ma-ob-w1{0%,14%,44%,100%{opacity:.28}20%,36%{opacity:1}}
@keyframes ma-ob-w2{0%,56%,92%,100%{opacity:.28}64%,84%{opacity:1}}
/* 6) poselow: 발끝 바깥으로 벌어지며 몸 낮춤 */
.ma-pl-body{animation:ma-pl-body 3s ease-in-out infinite}
.ma-pl-lo{transform-origin:132px 34px;animation:ma-pl-lo 3s ease-in-out infinite}
.ma-pl-ro{transform-origin:188px 34px;animation:ma-pl-ro 3s ease-in-out infinite}
.ma-pl-li{transform-origin:144px 36px;animation:ma-pl-li 3s ease-in-out infinite}
.ma-pl-ri{transform-origin:176px 36px;animation:ma-pl-ri 3s ease-in-out infinite}
.ma-pl-arr{animation:ma-pl-arr 3s ease-in-out infinite}
@keyframes ma-pl-body{0%,15%,85%,100%{transform:translateY(0)}42%,62%{transform:translateY(19px)}}
@keyframes ma-pl-lo{0%,15%,85%,100%{transform:rotate(0deg)}42%,62%{transform:rotate(26deg)}}
@keyframes ma-pl-ro{0%,15%,85%,100%{transform:rotate(0deg)}42%,62%{transform:rotate(-26deg)}}
@keyframes ma-pl-li{0%,15%,85%,100%{transform:rotate(0deg)}42%,62%{transform:rotate(30deg)}}
@keyframes ma-pl-ri{0%,15%,85%,100%{transform:rotate(0deg)}42%,62%{transform:rotate(-30deg)}}
@keyframes ma-pl-arr{0%,18%,82%,100%{opacity:.2}42%,62%{opacity:1}}
/* 7) repeat: 반복 틀 안으로 카드 이동 + 화살표 회전 */
.ma-rep-card{animation:ma-rep-card 3.2s ease-in-out infinite}
.ma-rep-loop{transform-origin:259px 48px;animation:ma-rep-loop 3.2s ease-in-out infinite}
.ma-rep-txt{animation:ma-rep-txt 3.2s ease-in-out infinite}
@keyframes ma-rep-card{0%,12%{transform:translateX(132px)}36%,100%{transform:translateX(0)}}
@keyframes ma-rep-loop{0%,30%{opacity:.18;transform:rotate(0deg)}44%{opacity:1;transform:rotate(0deg)}92%{opacity:1;transform:rotate(360deg)}100%{opacity:1;transform:rotate(360deg)}}
@keyframes ma-rep-txt{0%,30%{opacity:.18}44%,100%{opacity:1}}
/* 8) 순서 그림(rescue·number·showcode): 1~4칸 차례로 빛남 */
.ma-fn-1{animation:ma-fn-1 3.6s ease-in-out infinite}
.ma-fn-2{animation:ma-fn-2 3.6s ease-in-out infinite}
.ma-fn-3{animation:ma-fn-3 3.6s ease-in-out infinite}
.ma-fn-4{animation:ma-fn-4 3.6s ease-in-out infinite}
@keyframes ma-fn-1{0%,22%{opacity:1;transform:translateY(-2px)}28%,100%{opacity:.48;transform:translateY(0)}}
@keyframes ma-fn-2{0%,22%,52%,100%{opacity:.48;transform:translateY(0)}28%,48%{opacity:1;transform:translateY(-2px)}}
@keyframes ma-fn-3{0%,48%,77%,100%{opacity:.48;transform:translateY(0)}54%,73%{opacity:1;transform:translateY(-2px)}}
@keyframes ma-fn-4{0%,73%{opacity:.48;transform:translateY(0)}79%,97%{opacity:1;transform:translateY(-2px)}100%{opacity:.48;transform:translateY(0)}}
/* 9) physbox: 오른쪽 위 물리 모드 강조 + 손가락 가리킴 */
.ma-ph-box{animation:ma-ph-box 2.4s ease-in-out infinite}
.ma-ph-ptr{animation:ma-ph-ptr 2.4s ease-in-out infinite}
@keyframes ma-ph-box{0%,100%{stroke:#ffd166;stroke-width:2}50%{stroke:#fff3b8;stroke-width:3}}
@keyframes ma-ph-ptr{0%,100%{transform:translate(0,0)}50%{transform:translate(6px,-6px)}}
/* 10) basepose: 관절 맞춤 -> 기본 자세 -> 모든 동작 시작 */
.ma-bp-1{animation:ma-bp-1 3.4s ease-in-out infinite}
.ma-bp-2{animation:ma-bp-2 3.4s ease-in-out infinite}
.ma-bp-3{animation:ma-bp-3 3.4s ease-in-out infinite}
@keyframes ma-bp-1{0%,28%{opacity:1}36%,100%{opacity:.65}}
@keyframes ma-bp-2{0%,24%{opacity:.5}34%,68%{opacity:1}76%,100%{opacity:.85}}
@keyframes ma-bp-3{0%,56%{opacity:.42}68%,100%{opacity:1}}

@media (prefers-reduced-motion:reduce){
  .ma-svg *{animation:none!important}
  .ma-split-whole,.ma-fit-over{opacity:0!important}
  .ma-split-res,.ma-split-menu,.ma-fit-ok,.ma-pl-arr,.ma-rep-loop,.ma-rep-txt,.ma-bp-1,.ma-bp-2,.ma-bp-3{opacity:1!important}
  .ma-split-l,.ma-split-r,.ma-rep-card{transform:none!important}
  .ma-edge-l{transform:scaleX(1.3)!important}
  .ma-edge-r{transform:scaleX(.7)!important}
  .ma-edge-h{transform:translateX(42px)!important}
  .ma-fit-rest{transform:scaleX(.591)!important}
  .ma-fit-rest-t{transform:translateX(-18px)!important}
  .ma-fit-b3{transform:translateX(-36px)!important}
  .ma-sf-old{opacity:1!important;transform:rotate(-13deg)!important}
  .ma-sf-new{opacity:1!important}
  .ma-ob-1{transform:none!important}
  .ma-ob-2{transform:translateX(-20px)!important}
  .ma-ob-w1{opacity:.35!important}
  .ma-ob-w2{opacity:1!important}
  .ma-pl-body{transform:translateY(19px)!important}
  .ma-pl-lo{transform:rotate(26deg)!important}
  .ma-pl-ro{transform:rotate(-26deg)!important}
  .ma-pl-li{transform:rotate(30deg)!important}
  .ma-pl-ri{transform:rotate(-30deg)!important}
  .ma-fn-1,.ma-fn-2,.ma-fn-3,.ma-fn-4{opacity:1!important;transform:none!important}
  .ma-ph-ptr{transform:translate(4px,-4px)!important}
}`;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  const wrap = (cls, label, body) =>
    '<svg class="ma-svg ma-' + cls + '" viewBox="0 0 320 96" role="img" aria-label="' + label + '">' +
    '<rect x="0.5" y="0.5" width="319" height="95" rx="8" fill="#101a30" stroke="#2c416b"/>' +
    body + '</svg>';

  /* 순서 그림: 네 칸이 차례로 빛난다. words = [[윗줄, 아랫줄] × 4] */
  const steps = (name, label, words) => wrap(name, label, words.map((w, i) => {
    const x = 6 + i * 80, last = i === 3;
    return '<g class="ma-fn-' + (i + 1) + '"><rect x="' + x + '" y="14" width="68" height="68" rx="7" fill="' + (last ? '#15383c' : '#1a2c4f') + '" stroke="' + (last ? '#54debb' : '#4f9cff') + '" stroke-width="1.8"/>' +
      '<text x="' + (x + 34) + '" y="32" text-anchor="middle" font-size="13" font-weight="700" fill="' + (last ? '#54debb' : '#ffd166') + '">' + (i + 1) + '</text>' +
      '<text x="' + (x + 34) + '" y="51" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">' + w[0] + '</text>' +
      '<text x="' + (x + 34) + '" y="68" text-anchor="middle" font-size="12" fill="#e8efff">' + w[1] + '</text></g>' +
      (last ? '' : '<path d="M' + (x + 70) + ' 44l7 4-7 4z" fill="#ffd166"/>');
  }).join(''));
  const ARTS = {
    split: wrap('split', '긴 시간표 막대를 오른쪽 클릭해 여기서 구간 나누기를 고르면 두 토막으로 나뉘는 그림',
      '<g class="ma-split-l"><rect x="16" y="14" width="140" height="28" rx="5" fill="#204370" stroke="#4f9cff" stroke-width="1.5"/>' +
      '<text class="ma-split-res" x="86" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">구간 1</text></g>' +
      '<g class="ma-split-r"><rect x="164" y="14" width="140" height="28" rx="5" fill="#1a4a52" stroke="#54debb" stroke-width="1.5"/>' +
      '<text class="ma-split-res" x="234" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">구간 2</text></g>' +
      '<text class="ma-split-whole" x="160" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">긴 시간표</text>' +
      '<line class="ma-split-res" x1="160" y1="10" x2="160" y2="46" stroke="#ffd166" stroke-width="2.5" stroke-dasharray="4 3"/>' +
      '<text x="35" y="73" text-anchor="middle" font-size="12" fill="#e8efff">우클릭</text>' +
      '<polygon points="62,65 71,69 62,73" fill="#ffd166"/>' +
      '<g class="ma-split-menu"><rect x="76" y="54" width="168" height="30" rx="6" fill="#1b2d4f" stroke="#ffd166" stroke-width="1.6"/>' +
      '<text x="160" y="73" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">✂ 여기서 구간 나누기</text></g>' +
      '<text class="ma-split-res" x="281" y="73" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">두 토막</text>'),

    edge: wrap('edge', '두 구간 사이 세로 경계선을 손가락이 옆으로 끌어 구간 길이를 바꾸는 그림',
      '<rect x="18" y="14" width="284" height="34" rx="6" fill="#16233f" stroke="#355084"/>' +
      '<rect class="ma-edge-l" x="20" y="16" width="140" height="30" rx="4" fill="#204370" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<rect class="ma-edge-r" x="160" y="16" width="140" height="30" rx="4" fill="#1a4a52" stroke="#54debb" stroke-width="1.4"/>' +
      '<text x="68" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">구간 1</text>' +
      '<text x="252" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">구간 2</text>' +
      '<g class="ma-edge-h">' +
      '<line x1="160" y1="10" x2="160" y2="52" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round"/>' +
      '<polygon points="140,60 150,55 150,65" fill="#ffd166"/>' +
      '<polygon points="180,60 170,55 170,65" fill="#ffd166"/>' +
      '<rect x="155" y="54" width="10" height="15" rx="5" fill="#ffd166" stroke="#101a30" stroke-width="1.2"/>' +
      '</g>' +
      '<text x="160" y="88" text-anchor="middle" font-size="12" fill="#e8efff">세로 경계선 끌기 → 길이 바뀜</text>'),

    fit: wrap('fit', '구간보다 길었던 동작에서 쉬기가 줄어들어 구간 끝에 딱 맞는 그림',
      '<text x="216" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">구간 끝</text>' +
      '<rect x="12" y="22" width="204" height="38" rx="6" fill="#15233e" stroke="#4f9cff" stroke-dasharray="5 3"/>' +
      '<line x1="216" y1="20" x2="216" y2="64" stroke="#54debb" stroke-width="2"/>' +
      '<rect x="16" y="27" width="64" height="28" rx="5" fill="#23487a" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<text x="48" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">동작</text>' +
      '<rect class="ma-fit-rest" x="84" y="27" width="88" height="28" rx="5" fill="#3a331a" stroke="#ffd166" stroke-width="1.5"/>' +
      '<text class="ma-fit-rest-t" x="128" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">쉬기</text>' +
      '<g class="ma-fit-b3"><rect x="176" y="27" width="64" height="28" rx="5" fill="#23487a" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<text x="208" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">동작</text></g>' +
      '<text class="ma-fit-over" x="278" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">넘쳐요</text>' +
      '<text class="ma-fit-ok" x="278" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">✓ 맞아요</text>' +
      '<text x="160" y="84" text-anchor="middle" font-size="12" fill="#e8efff">«쉬기»가 줄어 구간에 딱 맞음</text>'),

    saveflash: wrap('saveflash', '왼쪽 이 컴퓨터에 저장은 로봇을 껐다 켜면 옛 자세로 돌아가고 오른쪽 로봇에 굽기는 껐다 켜도 새 자세가 남는 비교 그림',
      '<rect x="8" y="8" width="148" height="80" rx="7" fill="#16233e" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<text x="82" y="24" text-anchor="middle" font-size="12" font-weight="700" fill="#9fd4ff">이 컴퓨터에 저장</text>' +
      '<rect x="20" y="34" width="28" height="20" rx="3" fill="#22365c" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<line x1="16" y1="57" x2="52" y2="57" stroke="#4f9cff" stroke-width="2"/>' +
      '<path d="M30 44l3 3 6-6" fill="none" stroke="#54debb" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="56" y1="45" x2="78" y2="45" stroke="#5b739e" stroke-width="1.8" stroke-dasharray="3 3"/>' +
      '<g class="ma-sf-old">' +
      '<rect x="94" y="38" width="36" height="13" rx="4" fill="#2b3d63" stroke="#ffd166" stroke-width="1.5"/>' +
      '<path d="M98 51l-8 11M126 51l8 11" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<text x="82" y="80" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">켜면 옛 자세</text>' +
      '<rect x="164" y="8" width="148" height="80" rx="7" fill="#122a2e" stroke="#54debb" stroke-width="1.6"/>' +
      '<text x="238" y="24" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">로봇에 굽기</text>' +
      '<line class="ma-sf-flow" x1="176" y1="45" x2="212" y2="45" stroke="#54debb" stroke-width="2.5"/>' +
      '<polygon points="210,40 218,45 210,50" fill="#54debb"/>' +
      '<g class="ma-sf-new">' +
      '<rect x="224" y="38" width="38" height="13" rx="4" fill="#1e5c58" stroke="#54debb" stroke-width="1.6"/>' +
      '<circle cx="243" cy="44.5" r="3" fill="#ffd166"/>' +
      '<path d="M228 51l-7 11M258 51l7 11" stroke="#54debb" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<text x="286" y="51" text-anchor="middle" font-size="14" font-weight="700" fill="#54debb">✓</text>' +
      '<text x="238" y="80" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">켜도 그대로</text>'),

    oneboard: wrap('oneboard', '컴퓨터에 USB로 조종기 보드를 먼저 꽂았다 뺀 뒤 로봇 보드를 따로 꽂는 그림',
      '<rect x="12" y="20" width="66" height="48" rx="6" fill="#1d3054" stroke="#4f9cff" stroke-width="1.6"/>' +
      '<text x="45" y="49" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">컴퓨터</text>' +
      '<path class="ma-ob-w1" d="M78 44h28V26h28" fill="none" stroke="#ffd166" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="ma-ob-w2" d="M78 44h28v22h28" fill="none" stroke="#54debb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="91" y="38" text-anchor="middle" font-size="12" fill="#e8efff">USB</text>' +
      '<g class="ma-ob-1"><rect x="154" y="11" width="88" height="30" rx="6" fill="#283556" stroke="#ffd166" stroke-width="1.6"/>' +
      '<text x="198" y="31" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">① 조종기</text></g>' +
      '<g class="ma-ob-2"><rect x="154" y="51" width="88" height="30" rx="6" fill="#183c42" stroke="#54debb" stroke-width="1.6"/>' +
      '<text x="198" y="71" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">② 로봇</text></g>' +
      '<rect x="254" y="22" width="58" height="48" rx="7" fill="#232c45" stroke="#ffd166" stroke-width="1.4"/>' +
      '<text x="283" y="43" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">하나씩</text>' +
      '<text x="283" y="60" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">따로</text>'),

    poselow: wrap('poselow', '거미 로봇 옆모습에서 네 발끝이 바깥으로 벌어지며 몸이 낮아졌다가 다시 일어서는 그림',
      '<line x1="16" y1="70" x2="304" y2="70" stroke="#3c527a" stroke-width="2"/>' +
      '<g class="ma-pl-body">' +
      '<path class="ma-pl-li" d="M144 36L122 30L116 70" fill="none" stroke="#4f9cff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="ma-pl-ri" d="M176 36L198 30L204 70" fill="none" stroke="#4f9cff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="ma-pl-lo" d="M132 34L102 24L96 70" fill="none" stroke="#54debb" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="ma-pl-ro" d="M188 34L218 24L224 70" fill="none" stroke="#54debb" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="126" y="22" width="68" height="18" rx="6" fill="#264b86" stroke="#4f9cff" stroke-width="1.8"/>' +
      '<circle cx="182" cy="31" r="3" fill="#ffd166"/>' +
      '</g>' +
      '<g class="ma-pl-arr">' +
      '<polygon points="154,14 166,14 160,21" fill="#ffd166"/>' +
      '<text x="42" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">← 벌림</text>' +
      '<text x="278" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">벌림 →</text>' +
      '</g>' +
      '<text x="160" y="88" text-anchor="middle" font-size="12" fill="#e8efff">발끝 바깥으로 · 몸 낮춤 ↔ 다시 섬</text>'),

    repeat: wrap('repeat', '반복 틀 안으로 동작 카드가 들어가고 화살표가 되돌아 도는 그림',
      '<rect x="14" y="10" width="184" height="76" rx="8" fill="#24231e" stroke="#ffd166" stroke-width="1.8"/>' +
      '<text x="24" y="28" font-size="12" font-weight="700" fill="#ffd166">🔁 반복 4번</text>' +
      '<rect x="26" y="38" width="160" height="38" rx="6" fill="#131e34" stroke="#54debb" stroke-dasharray="4 3"/>' +
      '<g class="ma-rep-loop">' +
      '<path d="M259 22a26 26 0 1 1-23 14" fill="none" stroke="#54debb" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="231,32 243,32 237,43" fill="#54debb"/>' +
      '</g>' +
      '<text class="ma-rep-txt" x="259" y="53" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">되풀이</text>' +
      '<g class="ma-rep-card">' +
      '<rect x="34" y="44" width="144" height="26" rx="5" fill="#22457a" stroke="#4f9cff" stroke-width="1.6"/>' +
      '<text x="106" y="61" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">앉았다 서기</text>' +
      '</g>'),

    rescue: steps('rescue', '로고를 누르면 불빛, 표정, 반복 동작이 차례로 이어지는 그림', [['로고', '누르기'], ['불빛', '켜기'], ['표정', '보이기'], ['동작', '2번 반복']]),
    number: steps('number', '조종기 B를 한 번, 빠르게 다섯 번, 다시 한 번 누르고 A와 B를 함께 누르는 순서 그림', [['B 1번', '+1'], ['B 5번', '−1'], ['B 1번', '+1'], ['A+B', '확정']]),
    showcode: steps('showcode', '화면에서 만든 안무를 USB로 로봇에 넣고 음악에 맞춰 춤추는 순서 그림', [['화면', '안무'], ['USB', '연결'], ['공연코드', '넣기'], ['로봇이', '춤춰요']]),
    physbox: wrap('physbox', '화면에서 왼쪽 칸은 흐리게 두고 오른쪽 위 물리 모드 창이 빛나며 손가락이 가리키는 그림',
      '<rect x="10" y="8" width="300" height="80" rx="7" fill="#0c1424" stroke="#364c78"/>' +
      '<g opacity=".4"><rect x="14" y="12" width="72" height="72" rx="4" fill="#162138" stroke="#314468"/>' +
      '<rect x="20" y="20" width="60" height="6" rx="2" fill="#3a4e73"/>' +
      '<rect x="20" y="32" width="46" height="6" rx="2" fill="#3a4e73"/>' +
      '<text x="50" y="64" text-anchor="middle" font-size="12" fill="#b7c9e8">왼쪽 칸</text></g>' +
      '<rect x="90" y="12" width="216" height="72" rx="4" fill="#121e36"/>' +
      '<text x="136" y="30" text-anchor="middle" font-size="12" fill="#e8efff">오른쪽 위</text>' +
      '<rect x="122" y="58" width="26" height="10" rx="3" fill="#2b4573"/>' +
      '<path d="M125 68l-5 8M145 68l5 8" stroke="#4f9cff" stroke-width="2" stroke-linecap="round"/>' +
      '<rect class="ma-ph-box" x="184" y="16" width="118" height="48" rx="6" fill="#192e54" stroke="#ffd166" stroke-width="2"/>' +
      '<text x="243" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="#ffd166">물리 모드</text>' +
      '<text x="243" y="54" text-anchor="middle" font-size="12" fill="#54debb">서 있음 · 바닥</text>' +
      '<g class="ma-ph-ptr">' +
      '<line x1="162" y1="68" x2="177" y2="53" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="171,50 181,49 180,59" fill="#ffd166"/>' +
      '</g>'),

    basepose: wrap('basepose', '관절을 맞춘 로봇을 기본 자세로 저장하면 모든 동작이 그 자세에서 시작하는 그림',
      '<g class="ma-bp-1"><rect x="8" y="10" width="86" height="76" rx="7" fill="#172643" stroke="#4f9cff" stroke-width="1.5"/>' +
      '<rect x="33" y="28" width="36" height="12" rx="4" fill="#284c87" stroke="#4f9cff"/>' +
      '<path d="M37 40l-8 16M65 40l8 16" stroke="#4f9cff" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="37" cy="40" r="3.5" fill="#ffd166"/><circle cx="65" cy="40" r="3.5" fill="#ffd166"/>' +
      '<text x="51" y="76" text-anchor="middle" font-size="12" fill="#e8efff">관절 맞춤</text></g>' +
      '<polygon points="99,43 108,48 99,53" fill="#ffd166"/>' +
      '<g class="ma-bp-2"><rect x="112" y="10" width="90" height="76" rx="7" fill="#133338" stroke="#54debb" stroke-width="1.8"/>' +
      '<rect x="139" y="22" width="36" height="12" rx="4" fill="#1f635e" stroke="#54debb"/>' +
      '<path d="M143 34l-7 13M171 34l7 13" stroke="#54debb" stroke-width="2.4" stroke-linecap="round"/>' +
      '<text x="157" y="63" text-anchor="middle" font-size="12" font-weight="700" fill="#54debb">기본 자세</text>' +
      '<text x="157" y="79" text-anchor="middle" font-size="12" fill="#ffd166">저장 ✓</text></g>' +
      '<path d="M206 48l18-16M206 48l18 16" stroke="#54debb" stroke-width="2" stroke-linecap="round"/>' +
      '<g class="ma-bp-3">' +
      '<rect x="228" y="14" width="84" height="30" rx="6" fill="#1c3157" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<text x="270" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">걷기 시작</text>' +
      '<rect x="228" y="52" width="84" height="30" rx="6" fill="#1c3157" stroke="#4f9cff" stroke-width="1.4"/>' +
      '<text x="270" y="72" text-anchor="middle" font-size="12" font-weight="700" fill="#e8efff">인사 시작</text></g>')
  };

  ensureStyle();
  window.MissionArt = {
    html(name) {
      if (!name || !Object.prototype.hasOwnProperty.call(ARTS, name)) return '';
      ensureStyle();
      return ARTS[name];
    }
  };
})();
