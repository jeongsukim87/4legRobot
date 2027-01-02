function DesignDraw(panel,view,base,setDrawing,download,scene){
 const $=s=>panel.querySelector(s)||document.querySelector("#main "+s), gen=DesignGen.create(base), key='design_draft_v2';
 const win=DesignGeom.mount(base).win;
 const [left,right,bottom,upper]=gen.limits,mid=(left+right)/2;
 const mount=DesignGeom.mount(base);
 let d,step=1,flat=false,selected=1,drag=null;
 try{
   d=JSON.parse(localStorage.getItem(key))||DesignDoc.create(gen,JSON.parse(localStorage.getItem('design_draft_v1')));
 }catch{}
 function validDraft(doc){
   const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
   if(!Array.isArray(doc?.objects)||doc.objects[0]?.type!=='blade'||
      !Array.isArray(doc.selection)||!Number.isFinite(doc.snap)||!Number.isFinite(doc.thickness))return false;
   const points=doc.objects[0].params?.points;
   return Array.isArray(points)&&points.length>=3&&points.every(p=>vector(p,2))&&
     doc.objects.every(o=>o?.id&&o.type&&o.params&&vector(o.size,3)&&vector(o.pos,3)&&vector(o.rot,3)&&
       (!['stl','text','draw'].includes(o.type)||Array.isArray(o.params.vertices))&&
       (o.type!=='foot'||DesignFeet.STYLES[o.params.style]));
 }
 if(!validDraft(d))d=DesignDoc.create(gen);
 const history=DesignDoc.history(d),points=()=>d.objects[0].params.points;
 const cards=[...panel.querySelectorAll('article')], settings=$('#settingsD');
 const names=['설계','점검','끼워 보기','출력'];
 const button=(id,label,cls='')=>'<button type="button" data-dz="'+id+'"'+(cls&&' class="'+cls+'"')+'>'+label+'</button>';
 const btn=id=>$('[data-dz="'+id+'"]');
 const range=(id,label,min,max,value,step=1)=>'<label>'+label+' <span></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const shapeNames=['기본 세모','거미 곡선','뭉툭한 발','넓은 주걱','갈고리'];
 panel.replaceChildren();
 panel.innerHTML=`<style>
 #designPanel [hidden],#main .dzOverlay[hidden]{display:none!important}
 body:not([data-mode=design]) .dzOverlay{display:none!important}
 #designPanel ol,#designPanel ul{margin:4px 0;padding-left:20px}
 #dzFlow{container-type:normal;bottom:12px;z-index:21;flex-direction:column;flex-wrap:nowrap;gap:5px;width:max-content;max-width:calc(100% - 16px)}
 #dzFlow .steps{display:flex;border:1px solid #3a4560;border-radius:8px;overflow:hidden}
 #dzFlow .steps button{border:0;border-radius:0;padding:7px 12px;background:#1b2232;color:#9aa6c4}
 #dzFlow .steps button+button{border-left:1px solid #3a4560}
 #dzFlow .steps button[aria-pressed=true]{background:#2a3a5c;color:#fff;font-weight:700}
 #dzFlow .row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}
 #dzFlow #warnD{max-width:640px;max-height:84px;overflow:auto;color:#ffb0a8;font-size:13px;line-height:1.45;white-space:pre-line;text-align:center}
 #dzFlow #warnD:empty{display:none}
 #dzFlow #saveNote{white-space:normal}
 @media(max-width:900px){#dzFlow .steps button{padding:6px 7px;font-size:12px}}
 @media(max-width:480px){#dzFlow{bottom:6px;padding:5px}#dzFlow .row{gap:4px}#dzFlow .steps button{padding:4px 6px}#dzFlow .row>button,#dzFlow :is(#supD,#liveD){padding:4px 6px;font-size:12px}#dzFlow #saveNote{display:none}}
 </style>
 ${names.map((_,i)=>'<div id="dzStep'+(i+1)+'"></div>').join('')}
 <details class="sbSec" id="shelfBox"></details>
 <details class="sbSec" id="memoBox"><summary>📝 설계 메모 · 참고한 동물<small id="memoOf"></small></summary><label for="animalD">🐾 내가 참고한 동물 <small>(생체모방)</small></label><input id="animalD" type="text" maxlength="40" autocomplete="off" placeholder="예: 도마뱀붙이, 염소, 오리"><label for="memoD">✏️ 왜 이 모양으로 만들었나요?</label><textarea id="memoD" rows="3" placeholder="그 동물의 무엇을 따라 했는지, 어떻게 걷게 하고 싶은지 적어요"></textarea></details>
 ${button('clear','↺ 처음부터 다시')}`;
 const stages=names.map((_,i)=>$('#dzStep'+(i+1)));
 const flow=document.createElement('div');
 flow.id='dzFlow';flow.className='playBar dzOverlay';
 flow.innerHTML='<output role="alert" id="warnD"></output><div class="row"><div class="steps" role="group" aria-label="설계 순서">'+names.map((n,i)=>button('step'+(i+1),'①②③④'[i]+' '+n)).join('')+'</div>'+button('next','','runBtn')+'<button type="button" id="supD" aria-pressed="false" title="지금 모양에 서포트가 설 자리를 3D로 보여 줘요"><i></i><span></span></button><button type="button" id="liveD" title="지금 다리의 무게와 튼튼함이에요. 누르면 어디가 약한지 보여 줘요"><i></i><span></span></button><span class="pbTxt" id="saveNote" role="img"></span></div>';
 const {pic,figure}=DesignPics;
 stages[0].innerHTML=`<details class="sbSec" open><summary>📐 이렇게 만들어요</summary><div class="pics three">
 ${figure('take','판에<br>놓고')}${figure('size','점을 끌어<br>키우고')}${figure('turn','화살표로<br>돌려요')}${figure('bore','구멍을<br>뚫어요')}${figure('many','여러 개로<br>늘려요')}${figure('sketch','손으로<br>그려요')}</div>
 <p class="goal">⭐ <b>서포트가 안 생기게</b> 만드는 게 중요해요.<br>모양을 판에 붙이거나 비스듬히 이어 봐요.</p></details>
 <details class="sbSec"><summary>⌨️ 마우스와 단축키</summary><div class="keys">${[
   ['🖱 오른쪽 끌기','돌려 보기'],['🧊 방향 상자 끌기','돌려 보기'],['🖱 휠','확대·축소'],['🖱 휠 누르고 끌기','옮겨 보기'],['🖱 빈 곳 끌기','여러 개 고르기'],['Shift','크기 바꿀 때 비율 그대로'],['L','정렬 점 켜기·끄기'],['Alt','끌 때 안 붙게 · 크기는 가운데 기준'],['Shift · Ctrl','돌릴 때 45°씩'],
   ['← ↑ → ↓','조금씩 옮기기'],['Page Up · Down','올리고 내리기'],['Ctrl+Z','되돌리기'],['Ctrl+D','복제'],['Ctrl+C · V','복사·붙이기'],['Ctrl+G','그룹'],['Delete','지우기'],['D','바닥에 붙이기'],['W','작업 평면'],['M','길이 재기'],['H','숨기기'],['F','처음 보는 방향']
 ].map(([k,v])=>'<kbd>'+k+'</kbd><span>'+v+'</span>').join('')}</div></details>`;
 // 윤곽을 고칠 때만 오른쪽 설명 상자에 나온다
 const tools=document.createElement('article');tools.id='toolsD';
 tools.innerHTML=`<div class="title">✏️ 뼈대 윤곽 고치기</div>
 <label>시작 모양 <select id="presetD">${shapeNames.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
 ${range('thickD','뼈대 두께 (mm)',3,6,4.5,.1)}
 <div class="more">${button('thick-reset','↺ 기본 두께로')}</div>
 <label><input type="checkbox" id="symD"> 좌우 대칭</label>
 <b>점</b>을 끌면 모양이 바뀌어요.<br><b>선</b>을 두 번 누르면 점이 생겨요.<br><b>파란 곳</b>은 서보 자리라 그대로 둬요.
 <label>점 선택 <select id="pointD"></select></label>
 <div class="more">${button('add-point','＋ 점 추가')} ${button('delete-point','점 삭제')}</div>
 <div class="more">${button('outline-done','✔ 윤곽 완료','pri')}</div>
 <details><summary>더 알아보기</summary>모눈 간격은 위쪽 자석 칸에서 바꿔요. 끌면 모눈에 붙고, 옆 모양에 가까우면 분홍 줄이 뜨며 딱 붙어요. Alt를 누르면 자유롭게 움직여요. 방향키로 한 칸, Shift와 함께 0.1 mm씩 움직여요. 기본형을 고치면 안쪽도 채워져요.</details>`;
 const library=document.createElement('div');library.id='uploadD';
 library.innerHTML=button('import-model','📂 STL · OBJ 파일 가져오기','pri')+'<details><summary>틴커캐드에서 만들어 오기</summary></details>';
 library.append(cards[2]);
 library.querySelector('details').append(cards[1],cards[0]);
 library.querySelector('button').onclick=()=>cards[2].querySelector('input[type=file]').click();
 /* 점검·끼워 보기·출력은 모양 주머니와 같은 자리의 창에서 한다. 왼쪽 칸에는 그림 설명만 둔다. */
 const CARDS={
   servo:['서보 자리',{ok:'쏙 들어가요',warn:'조금 빡빡해요',bad:'길이 막혔어요'},{warn:'서보 창이 조금 어긋났어요.',bad:'빨간 곳이 서보가 들어갈 길을 막아요. 옆으로 옮겨요.'}],
   screw:['나사 구멍',{ok:'딱 맞아요',warn:'조금 어긋나요',bad:'막혔어요'},{warn:'나사 구멍이 조금 어긋났어요.',bad:'나사 구멍을 덮은 모양을 치워요.'}],
   piece:['한 덩어리',{ok:'잘 붙었어요',bad:'떨어졌어요'},{bad:'빨간 네모 조각을 다리에 겹쳐요.'}],
   plate:['한 판에 4개',{ok:'다 들어가요',bad:'너무 커요'},{bad:'다리를 줄여야 네 개가 들어가요.'}],
   strong:['튼튼함',{ok:'튼튼해요',warn:'조금 약해요',bad:'약해요'},{warn:'노랗거나 붉은 곳이 힘을 많이 받아요. 거기를 넓혀 봐요.',bad:'붉은 곳이 너무 가늘어요. 넓히거나 구멍을 옮겨요.'}],
   support:['서포트',{ok:'필요 없어요!',warn:'조금 필요해요',lots:'많이 필요해요'},{warn:'빨간 곳이 공중에 떠 있어서 주황 기둥이 받쳐요.',low:'판 밑으로 튀어나온 모양 때문에 다리가 통째로 떠요.'}]
 };
 const WIDE=['strong','support'],win3=document.createElement('div');
 win3.id='dzWin';win3.className='dzOverlay';
 const leg=(name,path)=>'<g data-leg="'+name+'"><path d="'+path+'"/></g>';
 win3.innerHTML=`<header><span></span>${button('win-undo','↶')}${button('win-fold','─')}</header>
 <section data-step="2"><div class="say" id="sayD"><span aria-live="polite"></span></div>
 <div id="dzCards">${Object.entries(CARDS).map(([k,[name]])=>'<button type="button" class="card'+(WIDE.includes(k)?' wide':'')+'" data-card="'+k+'" data-s="wait" aria-pressed="false">'+pic(k)+'<b>'+name+'</b><small></small>'+(WIDE.includes(k)?'<span class="gauge"><i style="left:0"></i></span>':'')+'</button>').join('')}</div>
 <label id="dzLayer" title="밀면 한 층씩 쌓이는 모습을 볼 수 있어요" hidden>🖨 층<input type="range" min="0" max="100" value="100" aria-label="몇 층까지 쌓은 모습을 볼지"><b></b>${button('layer-play','▶')}</label>
 <div id="dzFix" hidden></div><details><summary>🔢 자세한 숫자</summary></details></section>
 <section data-step="3"><div class="seg" role="group" aria-label="보고 있는 다리">${button('leg-stock','원래 다리')}${button('leg-mine','🦿 내 다리')}</div>
 <svg id="dzMap" viewBox="0 0 160 118" aria-hidden="true">${leg('앞왼쪽','M64 46L38 36 24 14')}${leg('앞오른쪽','M96 46l26-10 14-22')}${leg('뒤왼쪽','M64 72L38 82 24 104')}${leg('뒤오른쪽','M96 72l26 10 14 22')}
 <rect class="body" x="58" y="36" width="44" height="46" rx="8"/><circle class="eye" cx="71" cy="44" r="4"/><circle class="eye" cx="89" cy="44" r="4"/><text x="80" y="68">위에서 봄</text></svg>
 <div class="say"><output id="fitResult" aria-live="polite"></output></div><progress id="fitBar" hidden></progress>
 ${button('fit','🚶 걸으면서 부딪히나 보기','pri')}${button('cancel-fit','■ 멈추기')}${button('refit','🔄 바뀐 모양으로 다시 끼우기')}
 <details hidden><summary>🔢 자세한 숫자</summary><output id="fitNums"></output></details>
 ${button('apply-leg','')}</section>
 <section data-step="4"><div class="tiles two">${button('plate',pic('plate')+'⬇ 한 판에 4개','big')}${button('stl',pic('mount')+'⬇ 왼쪽 다리 1개')}${button('mirror',pic('mount')+'⬇ 오른쪽 다리 1개')}</div>
 <output id="fitD"></output><div class="say" id="supSay"><span></span>${button('less','✂️ 줄이기')}</div>${button('card','📄 설계 카드 받기 (과제·인쇄용)')}</section>`;
 const inWin=q=>win3.querySelector(q),sections=[...win3.querySelectorAll('section')];
 inWin('#sayD').append(cards[3].querySelector('#checkD'));
 inWin('[data-step="2"] details').append(cards[3].querySelector('#reportD'));
 inWin('[data-dz=mirror] .dzPic').style.transform='scaleX(-1)';
 const foldWin=inWin('[data-dz=win-fold]'),undoWin=inWin('[data-dz=win-undo]');
 undoWin.title='되돌리기 Ctrl+Z';undoWin.setAttribute('aria-label',undoWin.title);
 undoWin.onclick=()=>{history.restore(false);init();goStep(step);};
 foldWin.onclick=()=>{foldWin.textContent=win3.classList.toggle('fold')?'▢':'─';};
 stages[1].innerHTML=`<article><h3>🏗 서포트가 뭐예요?</h3><div class="pics three">${figure('fall','공중에는<br>못 쌓아요')}${figure('prop','기둥을 세워<br>받쳐요')}${figure('scar','떼면 자국이<br>남아요')}</div></article>
 <article><h3>✂️ 서포트 줄이기</h3><div class="pics three">${figure('down','바닥에<br>붙이기')}${figure('slope','비스듬히<br>잇기')}${figure('flip','뒤집거나<br>눕히기')}</div></article>
 <article><h3>💪 튼튼하게 만들기</h3><div class="pics three">${figure('wide','약한 곳을<br>넓게')}${figure('thick','더<br>두껍게')}${figure('small','구멍은<br>작게 여러 개')}</div></article>
 <article id="dzTilt"><h3>📐 몇 도까지 괜찮을까요?</h3><svg viewBox="0 0 160 92" aria-hidden="true"></svg><input type="range" min="10" max="90" value="30" step="5" aria-label="기울기"><output></output></article>`;
 const tilt=stages[1].querySelector('#dzTilt'),tiltIn=tilt.querySelector('input');
 tiltIn.oninput=()=>{      // 바닥에서 45° 보다 누우면 기둥이 선다
   const a=+tiltIn.value,r=a*Math.PI/180,safe=a>=45,at=(l,h)=>[30+l*Math.cos(r)-h*Math.sin(r),82-l*Math.sin(r)-h*Math.cos(r)].map(v=>v.toFixed(1)).join(' ');
   const tops=safe?[]:[44,57,70,83,96].filter(x=>x<28+72*Math.cos(r));
   tilt.querySelector('svg').innerHTML='<path class="risk" d="M30 82H104A74 74 0 0 0 82.3 29.7Z"/><path class="safe" d="M30 82L82.3 29.7A74 74 0 0 0 30 8Z"/>'+
     tops.map(x=>'<path class="post" d="M'+x+' '+(82-Math.tan(r)*(x-30)).toFixed(1)+'V82"/>').join('')+
     '<path class="arm" d="M'+at(0,0)+'L'+at(72,0)+'L'+at(72,11)+'L'+at(0,11)+'Z"/><path class="bed" d="M8 82h144v4H8Z"/>'+
     '<text x="98" y="22" fill="#7ee2a8" font-size="7">45°보다 서면 👍</text><text x="110" y="62" fill="#ff9a66" font-size="7">누우면 🏗</text>';
   tilt.querySelector('output').textContent=a+'° — '+(safe?'서포트 없이 쌓여요 👍':'서포트가 서요 🏗');
 };
 tiltIn.oninput();
 stages[1].append(cards[4]);
 stages[2].innerHTML=`<article id="dzAsk"><h3>🦿 새 다리, 정말 좋아졌을까?</h3><div class="pics three">${button('ask-fit',pic('walk')+'<b>① 부딪히나?</b><small>걸어 보며 살펴요</small>')}${button('walk-compare',pic('lab')+'<b>② 멀리 가나?</b><small>다른 다리와 견줘요</small>')}${button('edit-leg',pic('size')+'<b>③ 다시 고치기</b><small>고치고 또 재요</small>')}</div></article>
 <article id="dzRace"></article>
 <details class="sbSec" id="dzUse"><summary>💃 이 다리로 코드·공연 해 보기</summary><div class="pics">${button('walk',pic('walk')+'코드 탭에서 걷기')}${button('dance',pic('dance')+'공연 탭에서 춤추기')}</div></details>`;
 stages[3].innerHTML=`<article><h3>🖨 뽑기 전에</h3><div class="pics three">${figure('spool','재료는<br>PLA로 골라요')}${figure('slice','미리 보기로<br>층을 봐요')}${figure('mount','뽑아서<br>끼워 봐요')}</div></article>`;
 settings.open=true;settings.firstElementChild.hidden=true;
 const canvas=document.createElement('canvas'),toggle=document.createElement('button');
 canvas.className='dzOverlay';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:6;background:#1b2030';
 toggle.type='button';toggle.dataset.dz='toggle-view';
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','뼈대 윤곽 편집. 점 목록에서 고른 뒤 방향키로 이동하고 Delete로 지워요.');
 view.after(canvas,flow,win3);
 new ResizeObserver(()=>{if(flow.offsetHeight)view.parentElement.style.setProperty('--dzFlow',flow.offsetHeight+'px');}).observe(flow);
 function label(b){b.title=b.textContent;b.setAttribute('aria-label',b.title);}
 for(const box of [panel,flow,tools,library,win3])box.querySelectorAll('button:not(#supD,#liveD)').forEach(label);
 /* 큰 STL 을 넣은 설계는 localStorage(약 5MB)에 안 들어간다 → IndexedDB 에 둔다. key_big 표시가 있으면 그쪽이 최신이다. */
 const bigKey=key+'_big';
 let loadingBig=false,bigTimer=0,bigJob=Promise.resolve();
 try{loadingBig=!!localStorage.getItem(bigKey);}catch{}
 function bigStore(mode,run){
   return new Promise((ok,no)=>{
     const open=indexedDB.open('robot_design',1);
     open.onupgradeneeded=()=>open.result.createObjectStore('draft');
     open.onerror=()=>no(open.error);
     open.onsuccess=()=>{
       const db=open.result,tx=db.transaction('draft',mode),req=run(tx.objectStore('draft'));
       tx.oncomplete=()=>{db.close();ok(req.result);};
       tx.onerror=tx.onabort=()=>{db.close();no(tx.error);};
     };
   });
 }
 const CALM='이 컴퓨터에만 저장돼요',note=text=>{const e=$('#saveNote');e.textContent=text===CALM?'💾':text;e.title=text;e.setAttribute('aria-label',text);};
 let hasBig=loadingBig;
 function saveBig(){
   clearTimeout(bigTimer);bigTimer=0;
   const copy=DesignDoc.copy(d);
   hasBig=true;
   const job=bigJob=bigJob.catch(()=>{}).then(()=>bigStore('readwrite',s=>s.put(copy,'now'))).then(()=>{
     if(job!==bigJob)return;
     localStorage.removeItem(key);localStorage.setItem(bigKey,'1');
     note(CALM);
   }).catch(()=>note('⚠ 저장하지 못했어요. 파일 크기와 브라우저 저장 공간을 확인해 주세요.'));
 }
 let frozen=false;      // 다른 작업을 여는 동안에는 지금 설계로 덮어쓰지 않는다
 const small=doc=>doc.objects.reduce((n,o)=>n+(o.params.vertices?.length||0),0)<250000;
 function save(){
   if(frozen||loadingBig)return;      // 큰 설계를 불러오기 전에 빈 설계로 덮어쓰지 않게
   clearTimeout(bigTimer);bigTimer=0;
   if(small(d))try{
     localStorage.setItem(key,JSON.stringify(d));localStorage.removeItem(bigKey);
     if(hasBig){
       hasBig=false;
       bigJob=bigJob.then(()=>bigStore('readwrite',s=>s.delete('now'))).catch(()=>note('⚠ 이전 설계를 지우려면 저장 공간을 확인해 주세요'));
     }
     note(CALM);return;
   }catch{}
   note('저장 중…');bigTimer=setTimeout(saveBig,400);
 }
 addEventListener('pagehide',()=>{if(bigTimer&&!frozen)saveBig();});
 async function loadBig(){
   if(!loadingBig)return;
   note('큰 설계를 불러오는 중…');
   let doc;
   try{doc=await bigStore('readonly',s=>s.get('now'));}catch{}
   loadingBig=false;
   if(!validDraft(doc)){note('⚠ 저장한 설계를 불러오지 못했어요.');return;}
   for(const k of Object.keys(d))delete d[k];
   Object.assign(d,doc);history.reset();init();goStep(step);
 }
 /* 왼쪽 위 «저장» 파일에 설계도 함께 담는다 (work_backup.js 가 부른다) */
 async function pack(){
   await shelfReady;
   const kept=shelf.list();
   if(loadingBig){const doc=await bigStore('readonly',s=>s.get('now'));return {doc,shelf:structuredClone(kept)};}
   const memo=($('#memoD')?.value??d.memo??'').trim(),animal=($('#animalD')?.value??d.animal??'').trim();
   const plain=!window.DesignTab.custom()&&!memo&&!animal;
   return plain&&!kept.length?null:{doc:{...DesignDoc.copy(d),memo,animal},shelf:structuredClone(kept)};
 }
 async function unpack(data){
   frozen=true;clearTimeout(bigTimer);bigTimer=0;await bigJob.catch(()=>{});
   const doc=validDraft(data?.doc)?data.doc:null,kept=data?.shelf;
   await bigStore('readwrite',s=>Array.isArray(kept)&&kept.length?s.put(kept,'shelf'):s.delete('shelf'));
   for(const k of [key,bigKey,'design_draft_v1'])localStorage.removeItem(k);
   let stored=false;
   if(doc&&small(doc))try{localStorage.setItem(key,JSON.stringify(doc));stored=true;}catch{}
   if(!doc||stored)await bigStore('readwrite',s=>s.delete('now'));
   else{await bigStore('readwrite',s=>s.put(doc,'now'));localStorage.setItem(bigKey,'1');}
 }
 const hasHoles=()=>d.objects.some(o=>o.hole&&!o.hidden);
 let ticket=0;
 async function goStep(n){
   if(!Number.isInteger(n)||n<1||n>names.length)return;
   const token=++ticket;
   if(hasHoles()&&n!==1&&step===1){
     $('#warnD').textContent='구멍 계산 중…';
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     if(token!==ticket)return false;
   }
   const rebuild=hasHoles()&&(n===1||step===1);
   if(step===1&&n!==1)scene.keepView();
   const back=n===1&&step!==1;
   step=n;turn++;scene.film.clear();
   win3.hidden=n===1;undoWin.disabled=!history.past.length;
   for(const el of sections)el.hidden=+el.dataset.step!==n;
   inWin('header span').textContent=['','🔍 점검','🦿 끼워 보기','🖨 출력'][n-1];
   stages.forEach((el,i)=>{
     el.hidden=i+1!==n;
     const b=btn('step'+(i+1));
     b.setAttribute('aria-pressed',!el.hidden);
     b.onclick=()=>goStep(i+1);
   });
   if(n!==1)flat=false;
   canvas.hidden=!flat;
   toggle.textContent=flat?'✔ 윤곽 완료':'윤곽 고치기';label(toggle);
   const go=btn('next');
   go.textContent=flat?'✔ 윤곽 완료':'다음 ▶';label(go);go.hidden=n===4;      // 받는 단추는 출력 창에 있다
   desk.show(n===1,flat,n!==3);document.getElementById('dzLook').hidden=n===4;      // 출력판에는 부품이 없다
   if(rebuild)refresh();else warn();      // 알림은 단계마다 다르다
   window.DesignTab?.syncMode?.();
   paint();showSupport();
   if(n===2&&$('#checkD').disabled)say('bad','🔧 ① 설계에서 모양을 고쳐 주세요');      // 까닭은 아래 막대에 나온다
   else if(n===2)$('#checkD').click();
   if(n===4)printStep();
   if(back)scene.backView();
   desk.alarm(n===1&&!flat?scene.clash:null);
 }
 toggle.onclick=()=>{if(!flat&&d.objects[0].locked)return;flat=!flat;goStep(1);};
 btn('next').onclick=()=>{
   if(flat)return toggle.onclick();
   goStep(step+1);
 };
 let ready=false;
 function exportShape(k){
   $('#fitD').textContent='';
   if(!ready){$('#fitD').textContent=$('#warnD').textContent||'아직 받을 수 없어요.';return;}
   try{download(k);}catch(e){$('#fitD').textContent=e.message;}
 }
 function output(valid){
   ready=valid;
   for(const k of ['stl','mirror','plate']){
     btn(k).disabled=!valid;
     btn(k).onclick=()=>exportShape(k);
   }
   $('#fitD').textContent='';
 }

 /* ── 점검 결과: 카드 다섯 장. 누르면 3D 에서 움직여 보인다 ── */
 let turn=0,shown=false,found=null;
 const cardOf=k=>inWin('[data-card='+k+']');
 const wait=ms=>new Promise(done=>setTimeout(done,ms));
 function say(state,words){const e=inWin('#sayD');if(state)e.dataset.s=state;else delete e.dataset.s;e.firstElementChild.textContent=words;}
 const ratioText=r=>(r>=1.45&&r<1.5)||(r>=.85&&r<.9)?(Math.floor(r*100)/100).toFixed(2):r.toFixed(1);
 function mark(k,state){
   const e=cardOf(k);
   e.dataset.s=state;e.classList.remove('play');void e.offsetWidth;e.classList.add('play');
   e.querySelector('small').textContent=state==='wait'?'':CARDS[k][1][k==='support'&&found.support.level>1?'lots':state];
   e.setAttribute('aria-label',CARDS[k][0]+' '+e.querySelector('small').textContent);
   if(k==='support'&&state!=='wait')e.querySelector('i').style.left=[4,46,88][found.support.level]+'%';
   if(k==='strong'&&state!=='wait'){e.querySelector('i').style.left=Math.min(94,found.strong.ratio*50)+'%';e.querySelector('small').textContent+=' · 원래의 '+ratioText(found.strong.ratio)+'배';}
 }
 function stale(){
   turn++;found=null;scene.film.clear();layer.hidden=true;say('','');
   for(const k in CARDS)mark(k,'wait');
   inWin('#dzFix').hidden=true;
 }
 function act(k){
   for(const c in CARDS)cardOf(c).setAttribute('aria-pressed',c===k);
   scene.film.frame=watch;
   scene.film.play(k,found);layer.hidden=k!=='support';
 }
 const layer=inWin('#dzLayer'),layerIn=layer.querySelector('input');
 layerIn.oninput=()=>scene.film.seek(layerIn.value/100);
 btn('layer-play').onclick=e=>{e.preventDefault();scene.film.seek(null);};
 // 장면은 이 창보다 나중에 생기니 처음 틀 때 잇는다
 function watch(k,box){if(layer.hidden||!box)return;if(document.activeElement!==layerIn||!layerIn.matches(':active'))layerIn.value=Math.round(k*100);layer.querySelector('b').textContent=(box.size[2]*Math.min(1,k/.93)).toFixed(1)+' mm';}
 // 걸리는 도형을 찾아 바로 고치러 갈 수 있게 한다
 function culprits(k){
   const own=found.parts.filter(p=>p.o&&!p.o.hole&&p.o.type!=='blade'),ids=list=>[...new Set(list.map(p=>p.o.id))];
   if(k==='servo')return found.servoIds;
   if(k==='screw')return ids(own.filter(p=>p.bad));
   if(k==='strong'){      // 가장 힘든 곳을 지나는 구멍, 없으면 뼈대
     const y=found.strong.y,cut=d.objects.filter(o=>o.hole&&!o.hidden&&DesignShapes.shells(o).some(m=>{const b=DesignGeom.bounds(m);return b.min[1]<=y+1&&b.max[1]>=y-1;}));
     return cut.length?cut.map(o=>o.id):[d.objects[0].id];
   }
   if(k==='piece')return found.small?ids(own.filter(p=>Math.hypot(...DesignGeom.bounds(p.mesh).center.map((v,i)=>v-found.small.center[i]))<.5)):[];
   if(k==='support'){
     const low=ids(own.filter(p=>DesignGeom.bounds(p.mesh).min[2]<-.3));
     if(low.length)return Object.assign(low,{low:true});
     return [...found.support.owners].filter(([id])=>own.some(p=>p.o.id===id)).sort((a,b)=>b[1]-a[1]).map(([id])=>id);
   }
   return [];
 }
 function onBed(doc,ids){      // 방향은 그대로 두고 판에 닿게 내리거나 올린다
   const done=new Set();let moved=false;
   for(const o of doc.objects){
     const key=o.group||o.id;
     if(!ids.includes(o.id)||o.locked||o.type==='blade'||done.has(key))continue;
     done.add(key);
     const items=o.group?doc.objects.filter(p=>p.group===o.group):[o];
     if(items.some(p=>p.locked||p.type==='blade'))continue;
     const low=Math.min(...items.filter(p=>!p.hole).flatMap(p=>DesignShapes.shells(p)).map(m=>DesignGeom.bounds(m).min[2]));
     if(!Number.isFinite(low)||Math.abs(low)<.01)continue;
     for(const p of items)p.pos[2]-=low;
     moved=true;
   }
   return moved;
 }
 function helps(k,ids){      // 판에 내려놓으면 정말 나아지는지 미리 해 본다
   const copy=DesignDoc.copy(d);
   if(!ids.length||!onBed(copy,ids))return false;
   try{
     const next=DesignShapes.build(copy,gen,mount);
     return k==='piece'?DesignCheck.pieces(next.mesh).count===1:DesignSupport.compute(next.parts).area<.4*found.support.area;
   }catch{return false;}
 }
 function advise(k){
   const box=inWin('#dzFix'),state=cardOf(k).dataset.s,ids=state==='ok'?[]:culprits(k);
   box.hidden=state==='ok';
   if(box.hidden)return;
   const words=CARDS[k][2],p=document.createElement('p');
   p.textContent=words[ids.low?'low':state]||'';box.replaceChildren(p);
   const add=(id,text,fn,cls='')=>{const b=document.createElement('button');b.type='button';b.dataset.dz=id;b.className=cls;b.textContent=text;label(b);b.onclick=fn;box.append(b);};
   if(k==='piece'&&state!=='ok'){
     const lone=DesignBend.strays(found.parts);
     if(lone.length){      // 지울지 붙일지는 늘 묻는다. 저절로 지우지 않는다
       const names=[...new Set(lone.map(o=>o.name))].join(', '),count=new Set(lone.map(o=>o.group||o.id)).size,keys=lone.map(o=>o.id);
       p.textContent='🧩 떨어진 조각이 '+count+'개 있어요 ('+names+'). 어떻게 할까요?';
       const copy=DesignDoc.copy(d),can=DesignBend.attach(copy,keys,gen,mount);
       if(can)add('fix-join','🧲 다리에 붙이기',()=>{DesignBend.attach(d,keys,gen,mount);d.selection=keys;refresh();goStep(2);toast('🧲 가까운 다리 쪽으로 옮겨 붙였어요. ↶ 를 누르면 되돌아가요');},'pri');
       if(lone.some(o=>!o.locked))add('fix-drop','🗑 지우기',()=>{const gone=lone.filter(o=>!o.locked).map(o=>o.id);d.objects=d.objects.filter(o=>!gone.includes(o.id));d.selection=[];refresh();goStep(2);toast('🗑 떨어진 조각을 지웠어요. ↶ 를 누르면 되돌아가요');});
       add('fix-go','✏️ 직접 고치기',()=>{d.selection=keys;history.select();goStep(1).then(()=>refresh());});
       return;
     }
   }
   const lift=['support','piece'].includes(k)&&helps(k,ids);
   if(lift)add('fix-bed',k==='piece'?'⤓ 내려서 붙이기':'⤓ 판에 붙여서 없애기',()=>{onBed(d,ids);refresh();goStep(2);},'pri');
   add('fix-go','✏️ 고치러 가기',()=>{if(ids.length){d.selection=ids;history.select();}goStep(1).then(()=>refresh());},lift?'':'pri');
 }
 function settle(){
   for(const k in CARDS)if(cardOf(k).dataset.s==='wait')mark(k,found.state[k]);
   const all=Object.values(found.state),bad=all.filter(v=>v==='bad').length,warn=all.filter(v=>v==='warn').length;
   if(bad)say('bad','🔧 고칠 곳 '+bad+'개');
   else if(warn)say('warn',warn===WIDE.filter(k=>found.state[k]==='warn').length?'👍 만들 수 있어요':'👀 살펴볼 곳 '+warn+'개');
   else say('ok','🎉 모두 통과!');
 }
 function open(k){
   if(!found)return;
   turn++;settle();act(k);cardOf(k).classList.remove('play');void cardOf(k).offsetWidth;cardOf(k).classList.add('play');advise(k);
 }
 for(const k in CARDS)cardOf(k).onclick=()=>open(k);
 async function report(result){
   stale();found=result;
   if(step!==2)return;
   const mine=turn,order=Object.keys(CARDS);
   if(wish){const k=wish;wish='';shown=true;open(k);return;}
   if(!shown){      // 처음 한 번은 하나씩 차례로 보여 준다
     shown=true;say('','살펴보는 중…');
     for(const k of order){
       act(k);await wait(scene.film.time(k)+120);
       if(mine!==turn)return;
       mark(k,found.state[k]);
     }
     const first=order.find(k=>found.state[k]==='bad');
     if(!first||first==='support'){settle();advise('support');return;}
   }
   open(order.find(k=>found.state[k]==='bad')||order.find(k=>found.state[k]==='warn')||'support');
 }
 function printStep(){
   const mesh=scene.combined(),el=inWin('#supSay');
   if(!mesh){el.hidden=true;return;}
   const s=DesignSupport.compute(built),fits=DesignCheck.stats(mesh).fits;
   if(!s.rows.length){el.hidden=true;return;}
   el.hidden=false;el.dataset.s=s.level?'warn':'ok';btn('less').hidden=!s.level;
   el.firstElementChild.textContent=s.level?'🏗 뽑을 때 «서포트»를 켜요':'👍 «서포트»는 꺼도 돼요';
   let right=mesh;try{right=scene.right();}catch{}      // 까닭은 받을 때 알려 준다
   scene.film.play('plate',{mesh,right,fits});
 }
 btn('less').onclick=()=>goStep(2);
 /* ① 설계 막대의 서포트 표시: 만드는 동안 바로 바뀐다 */
 const chip=$('#supD'),live2=$('#liveD');
 let wish='';      // ② 에 들어가면 먼저 열 카드
 let built=[],supTimer=0,posts=false;
 function showSupport(){
   clearTimeout(supTimer);
   chip.hidden=live2.hidden=step!==1||flat;
   if(chip.hidden){scene.film.preview(null);return;}
   supTimer=setTimeout(()=>{
     if(step!==1||flat)return;
     const s=DesignSupport.compute(built);
     if(!s.rows.length){chip.hidden=live2.hidden=true;scene.film.preview(null);return;}
     chip.dataset.s=['ok','warn','bad'][s.level];
     chip.lastElementChild.textContent=['서포트 없음','서포트 조금','서포트 많음'][s.level];
     chip.setAttribute('aria-pressed',posts);
     const times=window.DesignTab.strong?.(s)||0,grams=s.rows.reduce((sum,r)=>sum+r.area,0)*s.cell*.00124;
     live2.dataset.s=times>=.9?'ok':times>=.55?'warn':'bad';live2.lastElementChild.textContent='⚖ 약 '+grams.toFixed(1)+' g · 💪 '+ratioText(times)+'배';
     scene.film.preview(posts?s.columns:null);
   },drag===null&&!live?60:140);
 }
 chip.onclick=()=>{posts=!posts;showSupport();};
 live2.onclick=()=>{wish='strong';goStep(2);};
 let trouble={};
 function warn(){
   const list=[trouble.broken];
   if(step!==2)list.push(trouble.blocked?'❌ 서보와 나사 자리는 비워 주세요':trouble.servo);      // ② 에서는 점검 카드가 알려 준다
   const away=[...new Set(d.objects.filter(o=>o.hidden).map(o=>o.name))];
   if(step!==1&&away.length)list.push('👁 숨긴 도형('+away.join(', ')+')은 빠져요. ① 설계의 «모두 보이기»로 되돌려요.');
   $('#warnD').textContent=list.filter(Boolean).join('\n');
 }
 function refresh(){
   const p=points();
   DesignDoc.syncBlade(d);DesignFeet.sync(d);d.tag??='';
   {const i=gen.presets.findIndex(q=>JSON.stringify(q)===JSON.stringify(p)),sel=$('#presetD');let o=sel.querySelector('[value=custom]');
   if(!o){o=new Option('내가 고친 모양','custom');o.hidden=true;sel.add(o);}
   sel.value=i<0?'custom':String(i);}
   selected=Math.max(1,Math.min(p.length-2,selected));      // 양 끝 점은 서보 자리에 붙어 있어 고를 수 없다
   $('#pointD').replaceChildren(...p.slice(1,-1).map(([x,y],i)=>new Option((i+1)+'번 ('+x.toFixed(1)+', '+y.toFixed(1)+')',i+1)));
   $('#pointD').value=selected;
   {const same=Math.abs(d.thickness-gen.thickness)<.05,b=btn('thick-reset');b.disabled=same;b.textContent=same?'✔ 기본 두께 '+gen.thickness.toFixed(1)+' mm':'↺ 기본 두께 '+gen.thickness.toFixed(1)+' mm로';}
   $('#toolsD').querySelectorAll('input[type=range]').forEach(r=>r.previousElementSibling.textContent=r.value);
   let result;
   try{
     result=DesignShapes.build(d,gen,mount,step===1);
     trouble={blocked:result.mesh.intrusion};
   }catch(e){trouble={broken:'⚠ '+e.message};}
   built=result?.parts||[];
   const warning=scene.checkServo(result);
   if(!trouble.broken&&!trouble.blocked)trouble.servo=warning;
   warn();desk.alarm(step===1&&!flat?scene.clash:null);
   if(!live&&drag===null){const pending=step===1&&hasHoles();setDrawing(pending?undefined:result?.mesh,pending?()=>DesignShapes.build(d,gen,mount).mesh:null,DesignShapes.hasText(d)?()=>DesignShapes.build(DesignShapes.twin(d),gen,mount).mesh:null);output(!pending&&!!result&&!result.mesh.intrusion);}
   if(drag===null&&!live){if(history.commit())window.__markWorkDirty?.();save();shelf?.name();}
   desk.render(result?.parts||[],live);paint();showSupport();
 }
 function init(){
   selected=1;
   $('#memoD').value=d.memo||'';$('#animalD').value=d.animal||'';
   $('#symD').checked=d.sym;$('#thickD').value=d.thickness;
   refresh();
 }
 let live=false,shelf=null;
 const desk=DesignEditor({scene,view,d,gen,history,mount,tools,toggle,library,settings,presets:shapeNames,
   setPreset(i){d.objects[0].params.points=structuredClone(gen.presets[i]);selected=1;},
   refresh(preview=false){live=preview;refresh();live=false;},
   bend:{amount:()=>DesignBend.amount(d,gen),range:()=>DesignBend.range(d,gen),set(mm){const r=DesignBend.set(d,gen,mm);$('#symD').checked=d.sym;return r;}},
   restore(redo){history.restore(redo);init();if(d.objects[0].locked)flat=false;goStep(step);}});
 for(const [id,key] of [['#memoD','memo'],['#animalD','animal']])$(id).onchange=e=>{d[key]=e.target.value.trim();if(history.commit())window.__markWorkDirty?.();save();shelf.memo(key);desk.buttons();};
 btn('clear').onclick=()=>{
   if(!confirm('설계와 메모를 처음부터 다시 할까요?'))return;
   Object.assign(d,DesignDoc.create(gen));flat=false;desk.clearPlane();init();goStep(1);
 };
 $('#presetD').onchange=e=>{d.objects[0].params.points=structuredClone(gen.presets[e.target.value]);selected=1;refresh();};
 $('#symD').onchange=e=>{d.sym=e.target.checked;refresh();};
 $('#thickD').oninput=e=>{d.thickness=+e.target.value;live=true;refresh();live=false;};
 $('#thickD').onchange=()=>refresh();
 btn('thick-reset').onclick=()=>{d.thickness=gen.thickness;$('#thickD').value=gen.thickness;refresh();};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function move(x,y){
   const p=points(),i=selected,j=p.length-1-i;
   if(!i||!j)return;
   x=clamp(x,left,right);y=clamp(y,bottom,upper);
   p[i]=[x,y];
   if(d.sym)p[j]=[i===j?mid:2*mid-x,y];
   refresh();
 }
 function add(i,x,y){
   const p=points(),j=p.length-2-i;
   if(i>p.length-2)return;
   y=clamp(y,bottom,upper);
   // 좌우 대칭이 켜져 있어도 지금 선이 대칭이 아니면(기본 세모) 고른 선에만 넣는다 — 가운데로 끌어가 선이 꼬였다
   const twin=(a,b)=>Math.abs(a[0]+b[0]-2*mid)<.05&&Math.abs(a[1]-b[1])<.05;
   const sym=d.sym&&twin(p[i],p[j+1])&&twin(p[i+1],p[j]);
   if(sym&&i!==j)p.splice(j+1,0,[2*mid-x,y]);
   selected=i+1+Number(sym&&j<i);
   p.splice(selected,0,[sym&&i===j?mid:x,y]);
   refresh();
 }
 btn('add-point').onclick=()=>{
   const p=points();
   let i=Math.min(selected,p.length-2);
   if(Math.hypot(...p[i].map((v,k)=>v-p[i+1][k]))<4)i=Math.max(0,i-1);
   const a=p[i],b=p[i+1];
   add(i,(a[0]+b[0])/2,(a[1]+b[1])/2);
 };
 function remove(){
   const p=points(),j=p.length-1-selected;
   if(!selected||!j||p.length<=3)return;
   const ids=d.sym&&j!==selected&&p.length>4?[selected,j]:[selected];
   ids.sort((a,b)=>b-a).forEach(i=>p.splice(i,1));selected=1;refresh();
 }
 btn('delete-point').onclick=remove;
 btn('outline-done').onclick=()=>{if(flat)toggle.onclick();};
 window.addEventListener('keydown',e=>{   // 윤곽 편집 중에는 어디에 초점이 있어도 Delete/Backspace 로 고른 점 삭제
   if(!flat||document.body.dataset.mode!=='design'||e.defaultPrevented||e.ctrlKey||e.metaKey)return;
   if(e.key!=='Delete'&&e.key!=='Backspace')return;
   if(e.target.closest?.('textarea,input:not([type=range]):not([type=checkbox]),[contenteditable]'))return;
   e.preventDefault();remove();
 });
 $('#pointD').onchange=e=>{selected=+e.target.value;paint();};
 canvas.onkeydown=$('#pointD').onkeydown=e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(!delta&&e.key!=='Delete')return;
   e.preventDefault();e.stopPropagation();
   if(!delta)return remove();
   move(...points()[selected].map((v,i)=>v+delta[i]*(e.shiftKey ? .1 : cell)));
 };
 /* 윤곽 화면의 모눈 간격: 3D 의 스냅 칸과 같은 모양으로 위 단추 줄에 둔다 */
 let cell=[.5,1,2,5].includes(+localStorage.dzCell)?+localStorage.dzCell:5;
 {const from=document.querySelector('#dzMoreBar .dzSnap'),box=document.createElement('label'),pick=document.createElement('select');
  box.append(from.querySelector('svg').cloneNode(true),pick);
  pick.replaceChildren(...[.5,1,2,5].map(n=>new Option(n+' mm',n)));pick.value=cell;pick.id='cellD';pick.setAttribute('aria-label','모눈 간격');
  box.dataset.tip='모눈 간격\n점을 끌 때 이 간격으로 딱딱 붙어요';
  pick.onchange=()=>{cell=+pick.value;try{localStorage.dzCell=cell;}catch(e){}paint();};
  document.getElementById('dzFlatBar').append(box);}
 let scale,ox,oy;
 function paint(){
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   const w=canvas.clientWidth,h=canvas.clientHeight,c=screen2D(canvas,w,h,paint);
   c.clearRect(0,0,w,h);c.save();
   scale=Math.min(w/44,(h-90)/134);ox=w/2-mid*scale;oy=(h-60)/2+20*scale+8;
   c.transform(scale,0,0,-scale,ox,oy);
   // 5 mm 는 진하게, 고른 간격은 옅게 (너무 촘촘하면 두 칸·네 칸씩 건너 그린다)
   let fine=cell;while(fine*scale<5)fine*=2;
   for(const [gap,color] of fine<5?[[fine,'#2a3347'],[5,'#445172']]:[[5,'#323c52']]){
     c.lineWidth=1/scale;c.strokeStyle=color;c.beginPath();
     for(let i=0,n=Math.round((right-left+10)/gap);i<=n;i++){const x=left-5+i*gap;c.moveTo(x,-45);c.lineTo(x,85);}
     for(let i=0,n=Math.round(130/gap);i<=n;i++){const y=-45+i*gap;c.moveTo(left-5,y);c.lineTo(right+5,y);}
     c.stroke();
   }
   {c.save();c.beginPath();gen.presets[0].forEach(v=>c.lineTo(...v));c.closePath();
   c.fillStyle='#9fd0ff26';c.fill();c.setLineDash([4/scale,3/scale]);c.lineWidth=1.5/scale;c.strokeStyle='#9fd0ffaa';c.stroke();c.restore();}
   c.beginPath();points().forEach(v=>c.lineTo(...v));c.closePath();
   c.strokeStyle=$('#warnD').textContent?'#ff5757':'#ffac58';c.lineWidth=2/scale;
   c.fillStyle='#ff852755';c.fill();c.stroke();
   if($('#presetD').value==='0'){c.beginPath();c.moveTo(-71,47);c.lineTo(-59.686,47);c.lineTo(-71,4.773);c.closePath();c.fillStyle='#1b2030';c.fill();c.stroke();}
   // 끼운 발도 옅게 보여 준다 (윤곽을 고치면 따라온다)
   const shoe=DesignFeet.worn(d);
   if(shoe&&!shoe.hidden&&!shoe.rot.some(Boolean)){
     const {style,n,neck}=shoe.params,[w2,l2]=shoe.size;
     c.beginPath();DesignFeet.outline(style,w2,l2,n,neck).forEach(([x,y])=>c.lineTo(shoe.pos[0]+x,shoe.pos[1]-l2/2+y));c.closePath();
     c.fillStyle='#63dfb230';c.fill();c.strokeStyle='#63dfb2';c.lineWidth=1.2/scale;c.stroke();
   }
   /* 뼈대는 서보 자리 안으로 1 mm 들어가 한 덩어리로 붙는다. 겹친 선이 헷갈리지 않게 서보 자리를 위에 덮어 그린다 */
   c.beginPath();c.rect(gen.presets[0][0][0],47.125,20,34.875);
   {const [x,y]=win.min,[u,v]=win.max;c.moveTo(x,y);c.lineTo(x,v);c.lineTo(u,v);c.lineTo(u,y);c.closePath();}
   c.fillStyle='#3d567f';c.fill('evenodd');c.strokeStyle='#8fbcff';c.lineWidth=1.5/scale;c.stroke();
   c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.font='12px sans-serif';c.fillStyle='#9fd0ffcc';c.fillText('┈ 점선 = 원래 다리 모양',14,h-14);
   c.font='bold 13px sans-serif';c.fillStyle='#cfe2ff';c.textBaseline='middle';
   c.fillText('🔒 서보 자리',ox+gen.presets[0].at(-1)[0]*scale+12,oy-64*scale);
   c.fillStyle='#ffc58a';c.fillText('← 한 덩어리로 붙어요',ox+gen.presets[0].at(-1)[0]*scale+12,oy-47.125*scale);c.restore();
   points().forEach(([x,y],i,p)=>{
     if(!i||i===p.length-1)return;      // 서보 자리에 붙는 두 점은 못 옮긴다
     c.beginPath();c.arc(x,y,(i===selected?7:5)/scale,0,7);
     c.fillStyle=i===selected?'white':'#ffac58';c.fill();
   });
   c.restore();
 }
 screenObserver.observe(canvas);canvas.repaintScreen=paint;
 const pos=e=>[(e.offsetX-ox)/scale,(oy-e.offsetY)/scale];
 let tap;
 canvas.onpointerdown=e=>{
   const [x,y]=pos(e),p=points();
   const near=p.map(([a,b],i)=>i&&i<p.length-1?Math.hypot(x-a,y-b):Infinity),min=Math.min(...near);
   if(min*scale<9){
     selected=near.indexOf(min);$('#pointD').value=selected;
     drag=e.pointerId;canvas.setPointerCapture(drag);paint();tap=null;return;
   }
   if(tap&&e.timeStamp-tap.time<450&&Math.hypot(x-tap.x,y-tap.y)*scale<15){
     for(let i=0;i<p.length-1;i++){
       const [a,b]=p[i],u=p[i+1][0]-a,v=p[i+1][1]-b,k=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1);
       if(Math.hypot(x-a-k*u,y-b-k*v)*scale<10){add(i,a+k*u,b+k*v);break;}
     }
     tap=null;
   }else tap={time:e.timeStamp,x,y};
 };
 canvas.onpointermove=e=>{if(drag!==e.pointerId)return;let [x,y]=pos(e);if(!e.altKey){x=left+Math.round((x-left)/cell)*cell;y=Math.round(y/cell)*cell;}move(x,y);};
 canvas.onlostpointercapture=()=>{drag=null;refresh();};
 shelf=DesignShelf({validDraft,d,box:$('#shelfBox'),gen,mount,colorOf:desk.colorOf,
   store:list=>bigStore('readwrite',s=>s.put(structuredClone(list),'shelf')),changed:()=>window.__markWorkDirty?.(),
   load(doc){
     const copy=DesignDoc.copy(doc);      // 메모는 설계마다 따로다
     Object.assign(d,copy,{memo:copy.memo||'',animal:copy.animal||'',tag:copy.tag||'',selection:[]});flat=false;desk.clearPlane();init();goStep(1);
   }});
 const shelfReady=bigStore('readonly',s=>s.get('shelf')).then(shelf.set).catch(()=>{});
 btn('card').onclick=()=>shelf.report();
 init();goStep(1);loadBig();
 // 다른 탭에서 하던 실행이 남아 있으면 멈춘다 (설계 탭에는 멈춤 단추가 없다). 진짜 로봇이 움직이는 중이면 까닭만 알린다
 function quiet(){
   if(!PH.run)return true;
   const why=window.RobotUI?.movingWhy?.();if(why){toast(why);return false;}
   document.getElementById('pStop').click();return true;
 }
 window.DesignTab={quiet,custom:()=>d.objects.length>1||!!d.tag||d.thickness!==gen.thickness||JSON.stringify(points())!==JSON.stringify(gen.presets[0]),goStep,step:()=>step,draft:()=>structuredClone(d),pack,unpack,
   /* 미션이 읽는 지금 모습 (바꾸지 않는다) */
   peek:()=>({d,step,flat,built,strong:found?.strong.ratio||0,presets:gen.presets,plane:desk.plane(),support:chip.hidden?'':chip.dataset.s,dir:scene.cam.position.clone().sub(scene.controls.target).normalize().toArray()})};
 return {report,stale,d,gen,mount,names:shapeNames,kept:shelf.list,uploaded(p){
   const o=DesignDoc.fromMesh(p);
   o.params.origin=o.pos.slice();
   desk.placeNew(o);
   d.objects.push(o);d.selection=[o.id];flat=false;refresh();goStep(1);desk.openFiles();
 }};
}

/* JSON으로 읽은 설계만 풀어 브라우저에 저장하기 전에 원래 형식으로 돌린다. */
DesignDraw.fromFile=function(data){
 const meshes=Array.isArray(data.meshes)?data.meshes:[];
 function restore(doc){
   if(!Array.isArray(doc?.objects))return null;
   for(const o of doc.objects){
     if(!o?.params)return null;
     const ref=o.params.meshRef;
     if(ref===undefined){
       if(['stl','text','draw'].includes(o.type)&&!Array.isArray(o.params.vertices))return null;
       continue;
     }
     const a=Number.isSafeInteger(ref)&&ref>=0&&meshes[ref];
     if(!Array.isArray(a)||!a.length||a.length%9||!a.every(Number.isFinite))return null;
     o.params.vertices=a;
     delete o.params.meshRef;
   }
   return doc;
 }
 return {doc:restore(data.doc),shelf:Array.isArray(data.shelf)?data.shelf.filter(it=>restore(it?.doc)):[]};
};
