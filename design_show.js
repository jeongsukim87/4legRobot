/* 설계 탭의 그림과 3D 장면. 점검·끼워 보기·출력을 글 대신 움직이는 그림으로 보여 준다. */
const DesignPics=(()=>{
 const svg=(name,inside,box='0 0 120 70')=>'<svg class="dzPic p-'+name+'" viewBox="'+box+'" aria-hidden="true">'+inside+'</svg>';
 const legPath='M4 2h13v8l-3 5-7 17-4-2 2-15-1-5Z';
 const bed='<path class="bed" d="M6 62h108v4H6Z"/>';
 const posts=xs=>'<g class="posts">'+xs.map(([x,y])=>'<path d="M'+x+' '+y+'V62"/>').join('')+'</g>';
 const nozzle='<path class="nozzle" d="M-7-20H7V-9L2 0H-2L-7-9Z"/>';
 const pics={
   /* 점검 카드 */
   servo:'<g class="part"><path d="M14 20h27v18H14ZM79 20h27v18H79Z"/></g><g class="servo"><path class="sBody" d="M42 9h36v45H42Z"/><path class="sEar" d="M28 38h64v6H28Z"/><path class="sTop" d="M58 4h14v5H58Z"/></g>',
   screw:'<g class="part"><path d="M14 26h40v24H14ZM66 26h40v24H66Z"/></g><g class="screw"><path class="sHead" d="M48 17h24v9H48Z"/><path class="sBody" d="M55 26h10v24l-5 6-5-6Z"/><path class="thread" d="M55 32l10 3M55 38l10 3M55 44l10 3"/></g>',
   piece:'<g class="part"><path d="M16 22h42v9a6 6 0 1 1 0 12v9H16Z"/></g><g class="other"><path d="M58 22h46v30H58v-9a6 6 0 1 0 0-12Z"/></g>',
   plate:'<path class="sheet" d="M32 5h56v60H32Z"/><path class="grid" d="M46 5v60M60 5v60M74 5v60M32 20h56M32 35h56M32 50h56"/>'+
     [[36,8],[62,8],[36,38],[62,38]].map(([x,y],i)=>'<g transform="translate('+(x+(i%2?21:0))+' '+y+') scale('+(i%2?-.82:.82)+' .74)"><path class="mini m'+i+'" d="'+legPath+'"/></g>').join(''),
   strong:'<path class="wall" d="M8 6h12v58H8Z"/><g class="beam"><path d="M20 24h74v13H20Z"/><path class="crack" d="M44 22l5 7-5 4 5 7"/></g><path class="push" d="M88 2v14m-6-6l6 7 6-7"/>',
   support:bed+'<g class="part"><path d="M22 62V20h64v11H44v31Z"/></g>'+posts([[54,32],[64,32],[74,32],[83,32]])+'<g class="head">'+nozzle+'</g>',
   /* 서포트가 뭐예요? */
   fall:bed+'<g class="part"><path d="M12 62V26h20v36Z"/></g><g class="strand"><path d="M32 26h58v7H32Z"/></g><g class="head">'+nozzle+'</g>',
   prop:bed+'<g class="part"><path d="M12 62V26h20v36Z"/></g>'+posts([[42,34],[54,34],[66,34],[78,34],[88,34]])+'<g class="strand"><path d="M32 26h60v7H32Z"/></g>',
   scar:bed+'<g class="part"><path d="M12 62V26h80v7H32v29Z"/></g>'+posts([[42,34],[54,34],[66,34],[78,34],[88,34]])+'<path class="rough" d="M36 34l3 3 4-3 4 4 4-4 5 3 4-3 4 4 5-4 4 3 5-3 4 4 5-4 4 3"/>',
   /* 서포트를 줄이는 법 */
   down:bed+posts([[44,42],[54,42],[66,42],[76,42]])+'<g class="mover"><path d="M36 16h48v26H36Z"/></g>',
   slope:bed+'<g class="part"><path d="M20 62V14h18v48Z"/></g><g class="before"><path d="M38 14h52v10H38Z"/></g>'+posts([[50,25],[62,25],[74,25],[86,25]])+'<g class="after"><path d="M38 14h52v2L38 58Z"/></g>',
   flip:bed+posts([[32,27],[42,27],[78,27],[88,27]])+'<g class="mover"><path d="M24 14h72v12H66v36H54V26H24Z"/></g>',
   sketch:'<path class="sheet" d="M14 6h92v58H14Z"/><path class="trail" pathLength="100" d="M30 48C34 18 48 18 56 36s20 14 32-16"/><g class="pen"><path class="hand" d="M0 0l3-11 12-12 7 7-12 12Z"/></g>',
   many:'<path class="solid n0" d="M8 26h18v18H8Z"/><path class="solid n1" d="M36 26h18v18H36Z"/><path class="solid n2" d="M64 26h18v18H64Z"/><path class="solid n3" d="M92 26h18v18H92Z"/>',
   /* 튼튼하게 만드는 법 */
   wide:'<path class="sheet" d="M14 4h92v62H14Z"/><path class="weak" d="M46 4h28l-8 31 8 31H46l8-31Z"/><path class="wider" d="M42 4h36v62H42Z"/>',
   thick:bed+'<g class="tall"><path class="solid" d="M26 50h68v12H26Z"/></g><path class="tip" d="M60 14l8 11H52Z"/>',
   small:'<path class="solid" d="M14 18h92v34H14Z"/><circle class="one" cx="60" cy="35" r="14"/><g class="few"><circle cx="30" cy="35" r="6"/><circle cx="50" cy="35" r="6"/><circle cx="70" cy="35" r="6"/><circle cx="90" cy="35" r="6"/></g>',
   /* 이렇게 만들어요 */
   take:'<path class="sheet" d="M52 34l34-14 30 16-34 18Z"/><path class="bag" d="M4 10h34v50H4Z"/><path class="slot" d="M9 16h10v10H9ZM23 16h10v10H23ZM9 31h10v10H9Z"/><g class="toy"><path d="M22 30h14v14H22Z"/><path class="hand" d="M32 41l12 5-5 2-2 5Z"/></g>',
   size:bed+'<g class="grow"><path d="M24 40h34v20H24Z"/><path class="lid" d="M24 40l10-10h34L58 40Z"/></g><path class="dot" d="M21 57h6v6h-6Z"/><g class="pull"><path class="dot" d="M55 57h6v6h-6Z"/><path class="hand" d="M60 59l12 5-5 2-2 5Z"/></g>',
   high:bed+'<g class="stretch"><path d="M38 42h34v20H38Z"/><path class="lid" d="M38 42l10-8h34l-10 8Z"/></g><g class="pullUp"><path class="dot sky" d="M56 34h7v7h-7Z"/><path class="hand" d="M62 39l12 5-5 2-2 5Z"/></g>',
   lift:bed+'<path class="ghosted" d="M42 40h36v22H42Z"/><g class="raise"><path class="solid" d="M42 40h36v22H42Z"/><path class="cone" d="M60 22l9 14H51Z"/></g>',
   turn:'<g class="spin"><path d="M42 20h36v30H42Z"/></g><path class="arc" d="M88 18a34 34 0 0 1 2 32"/><path class="tip" d="M84 12l9 3-5 8ZM86 56l8-3-1-8Z"/>',
   bore:'<path class="solid" d="M24 16h72v42H24Z"/><g class="drill"><circle cx="60" cy="37" r="13"/></g><circle class="gap" cx="60" cy="37" r="13"/>',
   /* 출력하기 전에 */
   spool:'<circle class="ring" cx="48" cy="35" r="26"/><circle class="core" cx="48" cy="35" r="9"/><path class="yarn" d="M74 35c12 0 6 24 22 24h16"/>',
   slice:bed+'<g class="rows">'+[0,1,2,3,4,5].map(i=>'<path class="r'+i+'" d="M'+(30+i*3)+' '+(56-i*8)+'h'+(60-i*6)+'"/>').join('')+'</g>',
   mount:'<g class="part"><path d="M34 6h30v24h-8L46 64h-8l4-34h-8Z"/></g><g class="servo"><path class="sBody" d="M80 8h26v20H80Z"/><path class="sEar" d="M74 14h6v8h-6Z"/></g>',
   /* 견주기 */
   walk:'<g class="robot"><path class="sBody" d="M44 20h32v18H44Z"/><path class="limb l0" d="M46 34L30 40 26 60"/><path class="limb l1" d="M74 34l16 6 4 20"/></g>'+bed,
   dance:'<g class="robot"><path class="sBody" d="M44 24h32v18H44Z"/><path class="limb l0" d="M46 34L28 24 20 8"/><path class="limb l1" d="M74 38l16 4 4 20"/></g><path class="note" d="M96 8v14a4 3 0 1 1-3-3V10l10-3v12a4 3 0 1 1-3-3V8Z"/>'+bed,
   lab:'<path class="track" d="M10 60h100M10 60v-8M30 60v-5M50 60v-5M70 60v-5M90 60v-5M110 60v-8"/><g class="run"><path d="M12 28h18v14H12Z"/></g><g class="run two"><path d="M12 28h18v14H12Z"/></g>'
 };
 const css=`
 .dzPic{display:block;width:100%;height:auto;--c:#7ee2a8;overflow:hidden}
 .dzPic path,.dzPic circle{vector-effect:none}
 .dzPic .part,.dzPic .before,.dzPic .after,.dzPic .mover,.dzPic .toy,.dzPic .grow,.dzPic .stretch,.dzPic .spin{fill:#ffb76b}.dzPic .lid{fill:#ffd08f}.dzPic .dot.sky{fill:#59faff}
 .dzPic .solid{fill:#ffb76b}.dzPic .bed{fill:#4c66a0}.dzPic .posts path{stroke:#ff7a3d;stroke-width:4;fill:none}
 .dzPic .nozzle{fill:#c9d3e8}.dzPic .strand{fill:#ffd3a1}.dzPic .rough{fill:none;stroke:#ff6b6b;stroke-width:2.5}
 .dzPic .servo .sBody,.dzPic .robot .sBody{fill:#6d86b8}.dzPic .servo .sEar{fill:#8fa6d3}.dzPic .servo .sTop{fill:#e8ecf5}
 .dzPic .screw .sHead{fill:#dfe6f5}.dzPic .screw .sBody{fill:#a9b6d1}.dzPic .thread{stroke:#5b6a8c;stroke-width:2}
 .dzPic .other{fill:#ffd08f}.dzPic .sheet{fill:#22335c;stroke:#7fa4ff;stroke-width:1.5}.dzPic .grid{stroke:#3c5491;stroke-width:1;fill:none}
 .dzPic .mini{fill:#ffb76b}.dzPic .m1,.dzPic .m3{fill:#8cc8ff}
 .dzPic .bag{fill:#1c2741;stroke:#4a5d94;stroke-width:1.5}.dzPic .slot{fill:#6fb6ff}.dzPic .hand{fill:#fff;stroke:#1b2232;stroke-width:1.2}
 .dzPic .wall{fill:#6d86b8}.dzPic .beam{fill:#ffb76b}.dzPic .push{fill:none;stroke:#59a2ff;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}.dzPic .crack{fill:none;stroke:#ff3b3b;stroke-width:3;opacity:0}[data-s=warn] .p-strong .crack,[data-s=bad] .p-strong .crack{opacity:1}[data-s=bad] .p-strong .beam{fill:#ff9a8a}
 .dzPic .trail{fill:none;stroke:#ffb76b;stroke-width:8;stroke-linecap:round}.p-sketch .pen{transform:translate(88px,20px)}.p-many .solid{opacity:.62}.p-many .n0{opacity:1}
 .dzPic .weak{fill:#ff8a80}.dzPic .wider{fill:#ffb76b}.dzPic .one{fill:#ff6b6b}.dzPic .few{fill:#141a2b}
 .dzPic .cone{fill:#ff8a1f}.dzPic .ghosted{fill:none;stroke:#8fa0c0;stroke-width:1.5;stroke-dasharray:4 3}.dzPic .raise{transform:translateY(-12px)}
 .dzPic .dot{fill:#fff;stroke:#1b2232}.dzPic .arc{fill:none;stroke:#59a2ff;stroke-width:4}.dzPic .tip{fill:#59a2ff}
 .dzPic .drill{fill:#919ba7aa;stroke:#d5dcea;stroke-width:1.5}.dzPic .gap{fill:#141a2b}
 .dzPic .ring{fill:none;stroke:#ffb76b;stroke-width:12}.dzPic .core{fill:#3a4a78}.dzPic .yarn{fill:none;stroke:#ffb76b;stroke-width:4}
 .dzPic .rows path{stroke:#ffb76b;stroke-width:7;fill:none}.dzPic .limb{fill:none;stroke:#ffb76b;stroke-width:6;stroke-linejoin:round}
 .dzPic .note{fill:#ff9fd3}.dzPic .track{fill:none;stroke:#7fa4ff;stroke-width:2.5}.dzPic .run{fill:#ffb76b}.dzPic .run.two{fill:#8fa0c0;opacity:.6}
 .dzPic g,.dzPic path,.dzPic circle{transform-box:view-box}
 /* 점검 카드: 상태에 따라 모습이 다르다 */
 [data-s=ok] .p-support :is(.posts),[data-s=wait] .p-support .posts{display:none}
 [data-s=bad] .p-servo .servo{transform:translateY(16px)}[data-s=bad] .p-servo .sBody,[data-s=bad] .p-screw .sBody{fill:#ff6b6b}
 [data-s=bad] .p-screw .screw{transform:translateY(-12px) rotate(8deg);transform-origin:60px 40px}
 [data-s=warn] .p-screw .screw{transform:translateX(3px)}[data-s=warn] .p-servo .servo{transform:rotate(3deg);transform-origin:60px 38px}
 [data-s=bad] .p-piece .other{transform:translate(12px,-8px) rotate(9deg);transform-origin:80px 36px;fill:#ff8a80}
 [data-s=bad] .p-plate .mini{transform:scale(1.45)}[data-s=bad] .p-plate .sheet{stroke:#ff6b6b}
 .p-support .head{transform:translate(98px,24px)}[data-s=wait] .dzPic{opacity:.38;filter:grayscale(1)}
 .p-fall .strand{transform-origin:32px 29px;transform:rotate(34deg)}.p-fall .head{transform:translate(92px,24px)}
 .p-small .one{opacity:0}.p-thick .tall{transform:scaleY(2.2);transform-origin:0 62px}
 .p-slope .before{opacity:0}.p-slope .posts,.p-down .posts,.p-flip .posts{opacity:0}
 .p-down .mover{transform:translateY(20px)}.p-flip .mover{transform:rotate(180deg);transform-origin:60px 38px}
 .p-scar .posts{opacity:.25}.p-bore .drill{opacity:0}.p-mount .servo{transform:translateX(-37px)}
 @media(prefers-reduced-motion:no-preference){
  .play .p-servo .servo{animation:dzUp 1s ease-out}.play[data-s=bad] .p-servo .servo{animation:dzStuck 1.6s ease-out infinite}
  .play .p-screw .screw{animation:dzIn 1s ease-out}.play .p-piece .other{animation:dzJoin .9s ease-out}
  .play[data-s=bad] .p-piece .other{animation:dzFloat 1.8s ease-in-out infinite alternate}
  .play .p-plate .mini{animation:dzPop .4s ease-out backwards}.play .p-plate .m1{animation-delay:.15s}.play .p-plate .m2{animation-delay:.3s}.play .p-plate .m3{animation-delay:.45s}
  .play .p-support .posts path{animation:dzRise 1s ease-out backwards;transform-origin:0 62px}.play .p-support .head{animation:dzSweep 1.6s linear}
  .play .p-strong .beam{animation:dzBend 1.1s ease-in-out 3 alternate;transform-origin:20px 30px}.play .p-strong .push{animation:dzPush 1.1s ease-in-out 3 alternate}
  .p-sketch .trail{stroke-dasharray:100;animation:dzInk 3.4s infinite}.p-sketch .pen{animation:dzPen 3.4s infinite}.p-many .n1,.p-many .n2,.p-many .n3{animation:dzMany 3.4s infinite backwards}.p-many .n2{animation-delay:.3s}.p-many .n3{animation-delay:.6s}
  .p-wide .wider,.p-small .few{animation:dzShow 4s infinite}.p-small .one{animation:dzGone 4s infinite}.p-thick .tall{animation:dzTall 4s infinite;transform-origin:0 62px}.p-thick .tip{animation:dzGone 4s infinite}
  .p-fall .strand{animation:dzFall 4s infinite}.p-fall .head{animation:dzHead 4s infinite}
  .p-prop .posts path{animation:dzPost 4s infinite;transform-origin:0 62px}.p-prop .strand{animation:dzLay 4s infinite;transform-origin:32px 0}
  .p-scar .posts{animation:dzOff 4s infinite}.p-scar .rough{animation:dzShow 4s infinite}
  .p-down .mover{animation:dzDrop 4s infinite}.p-down .posts,.p-slope .posts,.p-flip .posts,.p-slope .before{animation:dzGone 4s infinite}
  .p-slope .after{animation:dzShow 4s infinite}.p-flip .mover{animation:dzFlip 4s infinite}
  .p-take .toy{animation:dzTake 3.4s infinite}.p-size .grow{animation:dzGrow 3.4s infinite;transform-origin:24px 60px}.p-size .pull{animation:dzPull 3.4s infinite}.p-high .stretch{animation:dzStretch 3.4s infinite;transform-origin:38px 62px}.p-high .pullUp{animation:dzPullUp 3.4s infinite}
  :is(.dzTour,.dzArt) .p-strong .beam{animation:dzBend 1.1s ease-in-out infinite alternate;transform-origin:20px 30px}:is(.dzTour,.dzArt) .p-strong .push{animation:dzPush 1.1s ease-in-out infinite alternate}
  .p-lift .raise{animation:dzLift 3.4s infinite}
  .p-turn .spin{animation:dzTurn 3.4s infinite;transform-origin:60px 35px}.p-bore .drill{animation:dzDrill 3.4s infinite}.p-bore .gap{animation:dzShow 3.4s infinite}
  .p-spool .ring{stroke-dasharray:20 3;animation:dzRoll 6s linear infinite;transform-origin:48px 35px}
  .p-slice .rows path{animation:dzRow 3.6s infinite}.p-slice .r1{animation-delay:.2s!important}.p-slice .r2{animation-delay:.4s!important}.p-slice .r3{animation-delay:.6s!important}.p-slice .r4{animation-delay:.8s!important}.p-slice .r5{animation-delay:1s!important}
  .p-mount .servo{animation:dzMount 3.4s infinite}
  .p-walk .l0{animation:dzStep .8s infinite alternate;transform-origin:46px 34px}.p-walk .l1{animation:dzStep .8s infinite alternate-reverse;transform-origin:74px 34px}
  .p-dance .robot{animation:dzBob .5s infinite alternate;transform-origin:60px 60px}.p-dance .note{animation:dzBob .5s infinite alternate-reverse;transform-origin:96px 16px}
  .p-lab .run{animation:dzRun 3.4s infinite}.p-lab .two{animation-name:dzRun2}
 }
 @keyframes dzInk{0%,10%{stroke-dashoffset:100}65%,to{stroke-dashoffset:0}}@keyframes dzPen{0%,10%{transform:translate(30px,48px)}28%{transform:translate(43px,24px)}42%{transform:translate(58px,39px)}55%{transform:translate(76px,42px)}65%,to{transform:translate(88px,20px)}}@keyframes dzMany{0%,8%{opacity:0;transform:translateX(-28px)}28%,90%{opacity:.62;transform:none}to{opacity:0}}
 @keyframes dzTall{0%,30%{transform:none}60%,to{transform:scaleY(2.2)}}
 @keyframes dzBend{to{transform:skewY(12deg)}}@keyframes dzPush{to{transform:translateY(17px)}}
 @keyframes dzUp{from{transform:translateY(34px)}}@keyframes dzStuck{0%{transform:translateY(34px)}40%,70%{transform:translateY(16px)}50%{transform:translate(2px,18px)}60%{transform:translate(-2px,18px)}to{transform:translateY(20px)}}
 @keyframes dzIn{from{transform:translateY(-34px)}}@keyframes dzJoin{from{transform:translateX(26px)}}@keyframes dzFloat{to{transform:translate(15px,-3px) rotate(3deg)}}
 @keyframes dzPop{from{transform:scale(0);opacity:0}}@keyframes dzRise{from{transform:scaleY(0)}}@keyframes dzSweep{0%{transform:translate(28px,58px)}50%{transform:translate(34px,32px)}75%{transform:translate(44px,18px)}to{transform:translate(98px,24px)}}
 @keyframes dzFall{0%,8%{transform:rotate(0) scaleX(0)}42%{transform:rotate(0) scaleX(1)}62%,to{transform:rotate(34deg) scaleX(1)}}@keyframes dzHead{0%,8%{transform:translate(32px,24px)}42%,to{transform:translate(92px,24px)}}
 @keyframes dzPost{0%,6%{transform:scaleY(0)}38%,to{transform:scaleY(1)}}@keyframes dzLay{0%,40%{transform:scaleX(0)}72%,to{transform:scaleX(1)}}
 @keyframes dzOff{0%,25%{opacity:1;transform:none}55%,to{opacity:0;transform:translateY(16px)}}@keyframes dzShow{0%,45%{opacity:0}60%,to{opacity:1}}@keyframes dzGone{0%,35%{opacity:1}55%,to{opacity:0}}
 @keyframes dzDrop{0%,35%{transform:none}55%,to{transform:translateY(20px)}}@keyframes dzFlip{0%,35%{transform:none}60%,to{transform:rotate(180deg)}}
 @keyframes dzTake{0%,12%{transform:none}55%,to{transform:translate(52px,-12px)}}@keyframes dzGrow{0%,15%{transform:none}55%,to{transform:scaleX(1.7)}}@keyframes dzPull{0%,15%{transform:none}55%,to{transform:translateX(23.8px)}}@keyframes dzStretch{0%,15%{transform:none}55%,to{transform:scaleY(1.8)}}@keyframes dzPullUp{0%,15%{transform:none}55%,to{transform:translateY(-19px)}}
 @keyframes dzLift{0%,15%{transform:none}55%,to{transform:translateY(-18px)}}
 @keyframes dzTurn{0%,15%{transform:none}55%,to{transform:rotate(45deg)}}@keyframes dzDrill{0%{opacity:0;transform:translateX(50px)}15%{opacity:1;transform:translateX(50px)}45%{opacity:1;transform:none}60%,to{opacity:0}}
 @keyframes dzRoll{to{transform:rotate(360deg)}}@keyframes dzRow{0%{opacity:0}12%,85%{opacity:1}to{opacity:0}}@keyframes dzMount{0%,15%{transform:none}50%,to{transform:translateX(-37px)}}
 @keyframes dzStep{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}@keyframes dzBob{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
 @keyframes dzRun{0%,10%{transform:none}75%,to{transform:translateX(78px)}}@keyframes dzRun2{0%,10%{transform:none}75%,to{transform:translateX(52px)}}
 /* 안내 말풍선 속 그림과 한 줄 설명 */
 #designPanel .goal{margin:8px 0 0;padding:8px 10px;border-left:4px solid #7ee2a8;border-radius:6px;background:#14301f;font-size:13px;line-height:1.55;color:#dff5e8}
 #coach .dzTour{display:flex;justify-content:center;gap:7px;margin:8px 0}#coach .dzTour figure{flex:1 1 0;max-width:170px;margin:0;padding:5px 4px 6px;border:1px solid #3a4a78;border-radius:8px;background:#0f1726;text-align:center;font-size:12.5px;line-height:1.4;word-break:keep-all}
 #coach .dzTour.four{display:grid;grid-template-columns:1fr 1fr}#coach .dzTour.four figure{max-width:none}#coach .dzTour.four .dzPic{width:auto;height:58px;margin:0 auto}
 #coach .dzLines{display:grid;grid-template-columns:auto 1fr;gap:5px 11px;align-items:baseline;margin:8px 0}#coach .dzLines b{white-space:nowrap}#coach .dzLines span{color:#c8d3ea}
 /* 창 */
 #dzWin{position:absolute;left:8px;top:var(--toolsTop,56px);z-index:9;box-sizing:border-box;width:min(348px,42%);min-width:270px;max-height:calc(100% - var(--toolsTop,56px) - var(--dzFlow,60px) - 24px);display:flex;flex-direction:column;overflow:hidden;background:#141a2b;border:1px solid #4a5d94;border-radius:10px;box-shadow:0 6px 20px #0008;color:#e8ecf5;font-size:13px}
 #dzWin header{display:flex;flex:none;align-items:center;gap:6px;padding:6px 6px 6px 10px;background:linear-gradient(#2a3658,#1f2944);border-bottom:1px solid #3a4a78;font-weight:700;color:#cfe0ff}
 #dzWin header span{flex:1}#dzWin header button{width:24px;height:22px;min-height:22px;padding:0;border-radius:5px;border:1px solid #44557f;background:#1a2340;color:#cfe0ff;font-size:12px;line-height:1}
 #dzWin.fold section{display:none!important}
 #dzWin section{overflow:auto;padding:9px;display:grid;grid-auto-rows:max-content;gap:8px;min-height:0}
 #dzWin button{min-width:0;word-break:keep-all}
 #dzWin .say{display:flex;align-items:center;gap:8px;min-height:30px;padding:5px 9px;border-radius:8px;background:#1c283c;font-weight:700;font-size:14px}
 #dzWin .say[data-s=ok]{background:#173b2c;color:#a5f0c4}#dzWin .say[data-s=warn]{background:#40330f;color:#ffdc8a}#dzWin .say[data-s=bad]{background:#47201f;color:#ffb3ab}
 #dzWin .say.none{display:none}#dzWin .say span{flex:1}#dzWin .say button{min-height:26px;padding:2px 9px}
 #dzCards{display:grid;grid-template-columns:1fr 1fr;gap:7px}
 #dzCards .card{position:relative;display:grid;gap:1px;padding:5px 6px 6px;border:1px solid #3a4560;border-radius:9px;background:#0f1726;color:#e8ecf5;text-align:center;font-size:13px;line-height:1.35}
 #dzCards .card:hover{border-color:#7fb8ff}#dzCards .card[aria-pressed=true]{outline:2px solid #4f9cff;background:#17233b}
 #dzCards .card b{font-size:13px}#dzCards .card small{font-size:12px;color:#8fa0c0}
 #dzCards .card::after{position:absolute;right:6px;top:5px;width:20px;height:20px;border-radius:50%;text-align:center;font:700 13px/20px sans-serif;color:#0d1420}
 #dzCards [data-s=ok]::after{content:'✓';background:#7ee2a8}#dzCards [data-s=warn]::after{content:'!';background:#ffcf5c}#dzCards [data-s=bad]::after{content:'✕';background:#ff8a80}
 #dzCards [data-s=ok] small{color:#8fe6b4}#dzCards [data-s=warn] small{color:#ffd77a}#dzCards [data-s=bad] small{color:#ffa39a}
 #dzCards .wide{grid-column:1/-1;grid-template-columns:46% 1fr;align-items:center;gap:0 10px;text-align:left}#dzCards .wide .dzPic{grid-row:1/4}
 #dzCards .gauge{position:relative;height:9px;border-radius:5px;background:linear-gradient(90deg,#3f9e6b 0 33%,#c79a2c 33% 66%,#c9543f 66%);margin-right:26px}
 #dzCards .gauge i{position:absolute;top:-4px;width:7px;height:17px;border-radius:4px;background:#fff;box-shadow:0 0 0 2px #0d1420;transition:left .5s}
 #dzLayer{display:flex;align-items:center;gap:8px;padding:5px 9px;border:1px solid #3a4560;border-radius:9px;background:#0f1726;font-size:13px}#dzLayer input{flex:1;min-width:0}#dzLayer b{width:58px;text-align:right}#dzLayer button{padding:2px 9px}
 #dzCards [data-card=strong] .gauge{background:linear-gradient(90deg,#c9543f 0 27%,#c79a2c 27% 45%,#3f9e6b 45%)}
 #dzCards .wide b,#dzCards .wide small{align-self:end}
 #dzFix{display:flex;flex-wrap:wrap;gap:6px}#dzFix p{flex:1 1 100%;margin:0;line-height:1.5}#dzFix button{flex:1 1 120px;min-height:34px}#dzFix .pri,#dzWin .pri{background:#4f9cff;border-color:#4f9cff;color:#fff;font-weight:700}
 #dzWin details{color:#a9b8d4}#dzWin details output{display:block;white-space:pre-line;font-size:12px;line-height:1.55;color:#c8d3ea}#dzWin summary{cursor:pointer;font-size:12px}
 #dzWin .seg{display:flex;border:1px solid #3a4560;border-radius:8px;overflow:hidden}#dzWin .seg button{flex:1;min-height:36px;border:0;border-radius:0;background:#1b2232;color:#9aa6c4}#dzWin .seg button[aria-pressed=true]{background:#4f9cff;color:#fff;font-weight:700}
 #dzWin .tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}#dzWin .tiles.two{grid-template-columns:1fr 1fr}
 #dzWin .tiles button{display:grid;align-content:start;justify-items:center;gap:3px;padding:6px 5px;border-radius:9px;background:#0f1726;font-size:12px;line-height:1.35}#dzWin .tiles button:hover:not(:disabled){border-color:#7fb8ff}
 #dzWin .tiles .big{grid-column:1/-1;border-color:#4f9cff;font-size:14px;font-weight:700}#dzWin .tiles .big .dzPic{width:62%}#dzWin .tiles button:disabled{opacity:.45}
 #dzMap{display:block;width:74%;margin:0 auto}#dzMap .body{fill:#6d86b8}#dzMap .eye{fill:#e8ecf5}#dzMap g path{fill:none;stroke:#8fa0c0;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;transition:stroke .3s}#dzMap text{fill:#dbe6ff;font-size:10px;text-anchor:middle}
 #dzMap [data-s=ok] path{stroke:#7ee2a8}#dzMap [data-s=bad] path{stroke:#ff6b6b}
 #dzWin progress{width:100%;height:9px;accent-color:#4f9cff}
 /* 왼쪽 설명 */
 #designPanel .pics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#designPanel .pics.three{grid-template-columns:repeat(3,minmax(0,1fr))}
 #designPanel figure{margin:0;padding:5px 5px 6px;border:1px solid #2f3a55;border-radius:8px;background:#0f1726;text-align:center;font-size:12.5px;line-height:1.4;word-break:keep-all}
 #designPanel .keys{display:grid;grid-template-columns:auto 1fr;gap:5px 9px;align-items:center;font-size:12.5px}#designPanel kbd{display:inline-block;padding:1px 6px;border:1px solid #53668d;border-bottom-width:2px;border-radius:5px;background:#232e47;color:#dbe6ff;font:600 12px sans-serif;white-space:nowrap}
 #dzTilt svg{display:block;width:100%}#dzTilt input{width:100%}#dzTilt output{display:block;text-align:center;font-weight:700;color:#e8ecf5!important}
 #dzTilt .arm{fill:#ffb76b}#dzTilt .bed{fill:#4c66a0}#dzTilt .post{stroke:#ff7a3d;stroke-width:4}#dzTilt .safe{fill:#7ee2a822}#dzTilt .risk{fill:#ff7a3d22}
 #dzBars{display:grid;gap:9px}#dzBars .bar{display:grid;grid-template-columns:62px 1fr;gap:2px 8px;align-items:center;font-size:12.5px}#dzBars .bar>span{grid-row:1/3}
 #dzBars i{display:flex;align-items:center;height:14px;border-radius:4px;background:#8fa0c0;min-width:3px;font:600 11px/14px sans-serif;color:#dbe6ff;white-space:nowrap}#dzBars i.me{background:#ffac58}#dzBars i em{margin-left:calc(100% + 6px);font-style:normal}
 #dzBars .bar div{padding-right:92px}
 #dzFlow :is(#supD,#liveD){display:flex;align-items:center;gap:5px;padding:6px 10px;border-radius:8px;white-space:nowrap}#dzFlow :is(#supD,#liveD) i{width:10px;height:10px;border-radius:50%;background:#7ee2a8}#dzFlow :is(#supD,#liveD)[data-s=warn] i{background:#ffcf5c}#dzFlow :is(#supD,#liveD)[data-s=bad] i{background:#ff7a3d}#dzFlow :is(#supD,#liveD)[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff}#dzFlow :is(#supD,#liveD)[hidden]{display:none}
 #dzAsk .pics.three button b,#dzAsk .pics.three button small{display:block}#dzAsk .pics.three button b{font-size:13px}#dzAsk .pics.three button small{color:#a9b8d8;font-size:11.5px;line-height:1.35;word-break:keep-all}
 #dzRace .seg{display:grid;grid-template-columns:auto auto 1fr;gap:4px}#dzRace .seg button{min-height:34px;padding:4px 8px;font-size:13px}#dzRace .seg button[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff;font-weight:700}
 #dzRace p{margin:7px 0;color:#c4d0e8;word-break:keep-all}#dzRace .win{padding:8px 10px;border-radius:8px;background:#143524;color:#dff5e8;font-weight:700}#dzRace [data-dz=race-go]{width:100%;min-height:38px;font-size:14px;font-weight:700}#dzRace [data-dz=race-go].pri{background:#6b9bff;color:#0d1420}
 #dzRace .lanes{display:grid;gap:5px;margin:7px 0}#dzRace .lane{display:grid;grid-template-columns:1fr auto;gap:1px 8px;padding:5px 9px 5px;border:1px solid #2f3a55;border-left:5px solid var(--c);border-radius:8px;background:#0f1726;text-align:left;color:#e8ecf5;opacity:1}
 #dzRace .lane b{font-size:13px}#dzRace .lane em{font-style:normal;font-weight:700;color:var(--c)}#dzRace .lane small{grid-column:1/-1;color:#a9b8d8;font-size:11.5px}#dzRace .lane small:empty{display:none}#dzRace .lane:not(:disabled){cursor:pointer}#dzRace .lane:not(:disabled):hover,#dzRace .lane[aria-pressed=true]{border-color:var(--c);background:#1b2741}
 #dzRace .track{grid-column:1/-1;position:relative;height:18px;margin-right:17px;border-bottom:2px solid #53668d;background:repeating-linear-gradient(90deg,#53668d 0 1px,transparent 1px calc(100%/var(--n))) 0 100%/100% 6px no-repeat}#dzRace .track i{position:absolute;bottom:-1px;font:normal 15px/17px sans-serif}
 #side #dzWin{position:relative!important;inset:auto!important;width:100%!important;max-width:none;max-height:none;margin:0 0 9px;box-shadow:none}
 @media(max-width:900px){#main #dzWin{inset:auto 0 calc(var(--dzFlow,60px) + 14px)!important;width:100%;max-width:100%;max-height:40%}#dzCards{grid-template-columns:repeat(5,minmax(0,1fr))}#dzWin .dzPic,#dzMap{max-height:64px}#dzCards .card.wide{grid-column:auto;grid-template-columns:none;text-align:center}#dzCards .wide .dzPic{grid-row:auto}#dzCards .gauge{margin:3px 4px 0}#designPanel .dzPic{max-height:84px}}
 `;
 const boxes={servo:'6 0 108 60',screw:'6 6 108 56',piece:'6 10 108 54'};
 const pic=name=>svg(name,pics[name],boxes[name]);
 return {pic,css,figure:(name,words)=>'<figure>'+pic(name)+words+'</figure>'};
})();

/* 3D 장면: 서보 끼우기 · 나사 · 떨어진 조각 · 한 판에 4개 · 층층이 출력 */
function DesignShow({scene,view,mount,servo,backPlate,ghosts,marks,red}){
 const T=THREE,G=DesignGeom,{world,cam,controls}=scene;
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const ease=k=>{k=Math.max(0,Math.min(1,k));return 1-(1-k)**3;};
 const cut=new T.Plane(new T.Vector3(0,0,-1),1e6);
 let group=null,now=null,start=0,move=null,columns=null;
 const lambert=(color,more={})=>new T.MeshLambertMaterial({color,...more});
 const geometry=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeVertexNormals();return g;};
 function drop(root){
   if(!root)return;
   world.remove(root);
   root.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){m.map?.dispose();m.dispose();}o.dispose?.();});
 }
 function clear(){
   drop(group);group=now=null;
   servo.position.z=backPlate.position.z=0;red.opacity=.52;
   for(const m of marks())m.visible=true;
   scene.layers.overlay.visible=scene.layers.grid.visible=true;
   cut.constant=1e6;scene.update();
 }
 /* 미는 손: 검지를 편 손 그림과 «힘» 글자. 화면을 늘 바라본다 */
 function pusher(){
   const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d');
   g.font='104px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';g.textAlign='right';g.textBaseline='middle';g.fillText('👉',250,92);
   g.font='bold 34px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';g.textAlign='center';g.lineWidth=8;g.strokeStyle='#141a2b';g.strokeText('살짝 밀기',150,22);g.fillStyle='#fff';g.fillText('살짝 밀기',150,22);
   const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false}));
   s.center.set(.98,.42);s.scale.set(26,16.25,1);s.renderOrder=14;const push=new T.Group();push.add(s);return push;
 }
 /* 시점을 부드럽게 옮긴다 */
 function fly(dir,box){
   const from=[cam.position.clone(),controls.target.clone(),cam.zoom];
   scene.look(new T.Vector3(...dir),box);
   if(calm.matches)return;
   move={from,to:[cam.position.clone(),controls.target.clone(),cam.zoom],at:performance.now()};
   glide(move.at);
 }
 function glide(t){
   if(!move)return;
   const k=ease((t-move.at)/500),{from,to}=move;
   cam.position.lerpVectors(from[0],to[0],k);controls.target.lerpVectors(from[1],to[1],k);cam.zoom=from[2]+(to[2]-from[2])*k;
   cam.updateProjectionMatrix();controls.update();
   if(k>=1)move=null;
 }
 controls.addEventListener('start',()=>{move=null;});
 view.addEventListener('wheel',()=>{move=null;},{capture:true,passive:true});
 const grow=(b,n)=>({min:b.min.map(v=>v-n),max:b.max.map(v=>v+n),size:b.size.map(v=>v+2*n),center:b.center});
 const holes=DesignCheck.holes(mount);
 const seat=()=>{const p=[];for(const [x,y] of mount.win.points)p.push(x,y,mount.z,x,y,mount.top,x,y,mount.z-18);return grow(G.bounds(new Float32Array(p)),6);};
 function posts(list,clip=[]){      // 서포트 기둥
   const g=new T.BoxGeometry(.8,.8,1);g.translate(0,0,.5);
   const m=new T.InstancedMesh(g,lambert(0xff7a3d,{transparent:true,opacity:.92,clippingPlanes:clip}),Math.max(1,Math.min(4000,list.length)));
   m.count=Math.min(4000,list.length);m.frustumCulled=false;m.renderOrder=3;m.raycast=()=>{};
   const x=new T.Matrix4();
   for(let i=0;i<m.count;i++){const [a,b,lo,hi]=list[i];m.setMatrixAt(i,x.makeScale(1,1,Math.max(.1,hi-lo)).setPosition(a,b,lo));}
   return m;
 }
 const SCENES={
   servo:{time:1500,glass:.6,build(){fly([1,-1.15,.5],seat());},
     draw(k,t){
       servo.position.z=-36*(1-ease(k*1.7));backPlate.position.z=28*(1-ease(k*2-1));
       const on=k>=1;for(const m of marks())m.visible=on;
       if(on)red.opacity=.4+.3*Math.sin(t/160);
     }},
   screw:{time:1300,glass:.42,build(data){
       scene.layers.grid.visible=false;      // 밑에서 올려다보니 판을 치운다
       const mat=lambert(0xdfe6f5);
       this.screws=holes.map(h=>{
         const s=new T.Group(),shank=new T.Mesh(new T.CylinderGeometry(1,1,9,20),mat),head=new T.Mesh(new T.CylinderGeometry(2.1,2.1,1.6,6),mat);
         shank.rotation.x=head.rotation.x=Math.PI/2;shank.position.z=4.5;head.position.z=-.8;s.add(shank,head);
         s.position.set(h.center[0],h.center[1],0);group.add(s);return s;
       });
       this.rings=holes.map((h,i)=>{
         const r=new T.Mesh(new T.TorusGeometry(2.7,.35,10,40),new T.MeshBasicMaterial({color:{ok:0x7ee2a8,warn:0xffcf5c,bad:0xff4d4d}[data.screws[i]],transparent:true,depthTest:false}));
         r.position.set(h.center[0],h.center[1],mount.z-2.5);r.renderOrder=9;group.add(r);return r;
       });
       fly([1,-1.1,-.5],seat());
     },draw(k,t,data){
       this.screws.forEach((s,i)=>{const e=ease(k*1.4-i*.3),stop=data.screws[i]==='bad'?.45:1;s.position.z=mount.z-2.5-24*(1-e*stop);s.rotation.z=e*14;});
       this.rings.forEach(r=>{r.material.opacity=k<1?0:.65+.35*Math.sin(t/200);});
     }},
   piece:{time:1000,build(data){
       this.skin=(world.userData.edit||[]).filter(m=>m.material.emissive);
       if(data.small){
         const b=grow(data.small,1.2),frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...b.size)),new T.LineBasicMaterial({color:0xff4d4d,transparent:true,depthTest:false}));
         frame.add(new T.Mesh(new T.BoxGeometry(...b.size),new T.MeshBasicMaterial({color:0xff4d4d,transparent:true,opacity:.28,depthWrite:false})));
         frame.position.set(...b.center);frame.renderOrder=9;group.add(frame);this.frame=frame;
       }else this.frame=null;
       fly([1,-1.25,1.15],G.bounds(data.mesh));
     },draw(k,t){
       const glow=this.frame||k>=1?0:.28*Math.sin(Math.PI*k);
       for(const m of this.skin)m.material.emissive.setScalar(glow);
       if(this.frame){this.frame.material.opacity=.6+.4*Math.sin(t/160);this.frame.scale.setScalar(1.04+.04*Math.sin(t/160));}
     }},
   plate:{time:1500,bare:true,build(data){
       scene.layers.overlay.visible=scene.layers.grid.visible=false;
       let list;
       try{list=DesignGen.arrange(data.mesh,mount.origin[0],data.right);}catch{const b=G.bounds(data.mesh);list=[DesignCheck.transform(data.mesh,[1,1,1],b.min.map(v=>-v))];}
       const boxes=list.map(p=>G.bounds(p)),w=Math.max(...boxes.map(b=>b.max[0])),h=Math.max(...boxes.map(b=>b.max[1]));
       const x=(w-250)/2,y=(h-250)/2,pts=[];
       for(let i=0;i<=10;i++){pts.push(x+i*25,y,0,x+i*25,y+250,0,x,y+i*25,0,x+250,y+i*25,0);}
       const board=new T.Mesh(new T.PlaneGeometry(250,250),new T.MeshBasicMaterial({color:data.fits?0x22335c:0x4a2230}));
       board.position.set(w/2,h/2,-.3);
       const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pts),3));
       group.add(board,new T.LineSegments(g,new T.LineBasicMaterial({color:0x4c66a0})));
       const shared=[];
       this.legs=list.map((p,i)=>{
         const twin=i%2&&shared[i-1];      // 같은 쪽 다리는 모양을 나눠 쓴다
         const m=new T.Mesh(twin||geometry(p),lambert(i<2?0xffb76b:0x8cc8ff,{side:T.DoubleSide}));
         if(twin)m.position.set(...boxes[i].min.map((v,k)=>v-boxes[i-1].min[k]));
         shared[i]=m.geometry;m.userData.z=m.position.z;group.add(m);return m;
       });
       fly([.35,-1,1.25],{size:[w+50,h+40,8],center:[w/2,h/2,4]});
     },draw(k){this.legs.forEach((m,i)=>{const e=ease(k*2.2-i*.35);m.position.z=m.userData.z+70*(1-e);m.visible=e>0;});}},
   /* 손가락으로 발끝을 밀었다 놓는다. 놓으면 제자리로 돌아온다 — «이렇게 휘게 만들라»는 뜻으로 보이지 않게 (2026-12-25)
      힘을 많이 받는 곳일수록 붉고, 많이 휜다 */
   strong:{time:3000,noGhost:true,build(data){
       scene.layers.overlay.visible=false;
       const {list,stock,y:weak}=data.strong,src=data.mesh,out=[],color=[];
       const lo=list[0]?.y??0,hi=list.at(-1)?.y??1,step=(hi-lo)/60||1,at=y=>list[Math.max(0,Math.min(list.length-1,Math.round((y-lo)/(hi-lo||1)*(list.length-1))))]?.s||0;
       // 위에서부터 휜 정도를 쌓아 내려오면 그 높이에서 옆으로 얼마나 밀리는지 나온다
       const bend=new Float32Array(61);let slope=0;
       for(let i=59;i>=0;i--){slope+=at(lo+i*step)*step;bend[i]=bend[i+1]+slope*step;}
       const top=bend[0]||1;this.shift=y=>{if(y>=hi)return 0;if(y<=lo)return 1+(lo-y)*slope/top;const q=(y-lo)/step,i=Math.floor(q);return (bend[i]+(bend[Math.min(60,i+1)]-bend[i])*(q-i))/top;};
       const ok=new T.Color(0x57d08a),mid=new T.Color(0xffd45c),hot=new T.Color(0xff3b30),c=new T.Color();
       const paint=y=>{const v=y>=hi?.2:at(y)/stock;if(v<.9)c.copy(ok).lerp(mid,Math.max(0,(v-.35)/.55));else c.copy(mid).lerp(hot,Math.min(1,(v-.9)/.9));color.push(c.r,c.g,c.b);};
       // 길쭉한 삼각형은 4 mm 마다 나누어야 부드럽게 휜다
       const work=[];for(let i=0;i<src.length;i+=9)work.push([0,3,6].map(k=>[src[i+k],src[i+k+1],src[i+k+2]]));
       const split=src.length<9*40000;
       while(work.length){
         const t=work.pop(),dy=[0,1,2].map(k=>Math.abs(t[k][1]-t[(k+1)%3][1])),k=dy.indexOf(Math.max(...dy));
         if(split&&dy[k]>4&&t[k][1]!==t[(k+1)%3][1]&&Math.min(...t.map(p=>p[1]))<hi){
           const a=t[k],b=t[(k+1)%3],q=t[(k+2)%3],m=a.map((v,i)=>(v+b[i])/2);work.push([a,m,q],[m,b,q]);continue;
         }
         for(const p of t){out.push(...p);paint(p[1]);}
       }
       this.rest=new Float32Array(out);
       const g=geometry(this.rest.slice());g.setAttribute('color',new T.BufferAttribute(new Float32Array(color),3));
       this.leg=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));this.leg.frustumCulled=false;
       const box=G.bounds(src);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
       for(let i=0;i<out.length;i+=3)if(Math.abs(out[i+1]-weak)<4){x0=Math.min(x0,out[i]);x1=Math.max(x1,out[i]);z0=Math.min(z0,out[i+2]);z1=Math.max(z1,out[i+2]);}
       this.band=new T.Mesh(new T.BoxGeometry(Math.max(1,x1-x0)+3,2.5,Math.max(1,z1-z0)+3),new T.MeshBasicMaterial({color:0xff3b30,transparent:true,depthWrite:false}));
       this.band.position.set((x0+x1)/2,weak,(z0+z1)/2);this.band.visible=data.strong.ratio<.9;this.mid=(x0+x1)/2;this.weak=weak;
       const foot=out.reduce((m,v,i)=>i%3===1&&v<m[1]?[out[i-1],v,out[i+1]]:m,[0,1e9,0]);
       const push=pusher();push.position.set(foot[0]-1,foot[1]+2,Math.max(2,foot[2]));this.push=push;this.foot=push.position.x;
       group.add(this.leg,this.band,push);
       fly([.35,-.75,1.3],grow(box,6));
     },draw(k,t){
       /* 다가와서(0~.2) 밀고(~.45) 놓으면(~.5) 파르르 떨다 제자리에 선다 */
       const q=calm.matches?.45:((t-start)%this.time)/this.time,press=q<.2?0:q<.45?Math.sin((q-.2)/.25*Math.PI/2):0,free=q>=.45?Math.exp(-(q-.45)*11)*Math.cos((q-.45)*46):0;
       const far=11*(press+free),hand=q<.2?-9*(1-q/.2):q<.45?far:11-34*Math.min(1,(q-.45)/.22);
       const p=this.leg.geometry.attributes.position,a=p.array,r=this.rest;
       if(Math.abs(far-(this.last??-99))>.05){
         this.last=far;
         for(let i=0;i<a.length;i+=3)a[i]=r[i]+far*this.shift(r[i+1]);
         p.needsUpdate=true;
       }
       this.push.position.x=this.foot+hand;this.push.traverse(m=>{if(m.material)m.material.opacity=q<.55?1:Math.max(0,1-(q-.55)/.12);});this.band.position.x=this.mid+far*this.shift(this.weak);
       this.band.material.opacity=.28+.2*Math.sin(t/170);
     }},
   support:{time:4200,bare:true,build(data){
       scene.layers.overlay.visible=false;
       const box=G.bounds(data.mesh);this.box=box;
       for(const p of data.parts){
         if(p.o?.hole||!p.mesh.length)continue;
         const g=geometry(p.mesh),color=scene.colorOf(p.o);
         // 잘린 자리는 뒷면을 한 가지 색으로 칠해 속이 찬 것처럼 보인다
         group.add(new T.Mesh(g,lambert(color,{clippingPlanes:[cut]})),new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.35),side:T.BackSide,clippingPlanes:[cut]})));
       }
       group.add(posts(data.support.columns,[cut]));
       const spots=data.support.patches,n=Math.min(12000,spots.length),c=data.support.cell;
       this.spots=new T.InstancedMesh(new T.BoxGeometry(c,c,.25),new T.MeshBasicMaterial({color:0xff2f2f,transparent:true,depthTest:false}),Math.max(1,n));
       this.spots.count=n;this.spots.frustumCulled=false;this.spots.renderOrder=8;
       const x=new T.Matrix4();
       for(let i=0;i<n;i++)this.spots.setMatrixAt(i,x.makeTranslation(...spots[i]));
       const head=new T.Group(),tip=new T.Mesh(new T.CylinderGeometry(1.7,.4,3.2,20),lambert(0xe0b04f)),block=new T.Mesh(new T.BoxGeometry(6,5,4),lambert(0xc9d3e8));
       tip.rotation.x=Math.PI/2;tip.position.z=1.6;block.position.z=5.2;head.add(tip,block);this.head=head;
       group.add(this.spots,head);
       this.layer=-1;this.path=[];
       fly([1,-1.25,.62],grow(box,3));
     },draw(k,t,data){
       const b=this.box,e=Math.min(1,k/.93),z=b.min[2]+.1+(b.size[2]+.1)*e;
       cut.constant=k>=1?1e6:z;
       this.head.visible=k<1;this.spots.material.opacity=k<1?0:.55+.4*Math.sin(t/180);
       if(k>=1)return;
       const layer=Math.floor(z/.5);
       if(layer!==this.layer){
         this.layer=layer;
         if(data.mesh.length<9*30000)this.path=G.section(data.mesh,Math.min(b.max[2]-.05,z)).edges;
       }
       const seg=this.path[Math.floor(t/45)%(this.path.length||1)];
       if(seg)this.head.position.set((seg[0][0]+seg[1][0])/2,(seg[0][1]+seg[1][1])/2,z);
       else this.head.position.set(b.center[0]+b.size[0]*.4*Math.sin(t/90),b.center[1]+b.size[1]*.4*Math.sin(t/410),z);
     }}
 };
 function play(name,data){
   clear();
   if(!name)return;
   group=new T.Group();world.add(group);
   now={...SCENES[name],data};start=performance.now();
   now.build(data);
   for(const m of group.children)m.traverse(o=>{o.raycast=()=>{};});
   tick(start);
 }
 function tick(t=performance.now()){
   glide(t);
   if(now?.bare||now?.noGhost)for(const g of now.bare?[servo,backPlate,...ghosts]:ghosts)g.visible=false;      // 서보는 출력하는 물건이 아니다
   if(now?.glass){      // 끼우는 모습이 보이게 부품은 켜고 내 다리는 잠깐 비치게 한다
     for(const g of [servo,backPlate])for(const m of g.children)if(!marks().includes(m))m.visible=true;
     for(const {material:m} of world.userData.edit||[])Object.assign(m,{opacity:Math.min(m.opacity,now.glass),transparent:true,depthWrite:false});
   }
   if(!now)return;
   const k=now.hold??(calm.matches?1:Math.min(1,(t-start)/now.time));
   now.draw(k,t,now.data);api.frame?.(k,now.box);
 }
 /* ① 설계에서 «서포트» 단추를 켜면 만드는 동안에도 기둥을 보여 준다 */
 function preview(list){
   drop(columns);columns=null;
   if(list?.length){columns=posts(list);world.add(columns);}
 }
 /* 층 밀대: 어느 층까지 쌓았는지 손으로 넘겨 본다 (null 이면 처음부터 다시 틀기) */
 function seek(k){if(!now)return;now.hold=k===null?undefined:k;if(k===null)start=performance.now();}
 const api={play,clear,tick,preview,seek,frame:null,time:name=>calm.matches?0:SCENES[name].time};
 return api;
}
