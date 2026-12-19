function DesignDraw(panel,view,base,setDrawing,download){
 const $=s=>panel.querySelector(s), gen=DesignGen.create(base), key='design_draft_v1';
 const win=DesignGeom.mount(base).win;
 const [left,right,bottom,upper]=gen.limits,mid=(left+right)/2;
 const fresh=()=>({points:structuredClone(gen.presets[0]),thickness:gen.thickness,stamps:[],sym:true,goal:'',result:'',why:''});
 let d=fresh(),step=1,advanced=false,flat=true,selected=1,chip=-1,drag=null;
 try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(saved&&Array.isArray(saved.points)&&Array.isArray(saved.stamps))Object.assign(d,saved);
 }catch{}
 const cards=[...panel.querySelectorAll('article')], settings=$('#settingsD');
 const names=['목표','설계','점검','출력','끼워 보기','기록'];
 const button=(id,label)=>'<button type="button" data-dz="'+id+'">'+label+'</button>';
 const btn=id=>$('[data-dz="'+id+'"]');
 const range=(id,label,min,max,value,step=1)=>'<label>'+label+' <span></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 panel.replaceChildren();
 panel.innerHTML=`<style>
 #designPanel [hidden],#main .dzOverlay[hidden]{display:none!important}
 #designPanel [aria-pressed=true]{background:#225486;outline:2px solid #8edfff}
 #designPanel nav{display:flex;flex-wrap:wrap;gap:4px;margin:4px}
 #designPanel #warnD{color:#ff9898}
 body:not([data-mode=design]) .dzOverlay{display:none}
 </style><nav></nav>${names.map((_,i)=>'<div id="dzStep'+(i+1)+'"></div>').join('')}
 <div>${button('prev','이전')} ${button('next','다음')}</div>
 <div id="saveNote">이 컴퓨터에만 저장돼요</div>${button('clear','처음부터 다시')}`;
 const stages=names.map((_,i)=>$('#dzStep'+(i+1)));
 $('nav').innerHTML=names.map((n,i)=>button('step'+(i+1),n)).join('');
 stages[0].append(cards[0]);
 const types=['둥근 돌기','뾰족 발톱','가로 결','둥근 발바닥'];
 stages[1].innerHTML=`${button('draw','✏️ 사이트에서 그리기(추천)')} ${button('advanced','🧰 틴커캐드로 하기(심화)')}
 <article id="toolsD"><label>시작 모양 <select id="presetD">${['기본 삼각날','거미 곡선날','뭉툭한 발','넓은 주걱','갈고리 날'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
 점을 끌거나 선을 두 번 눌러요. 한 칸은 5 mm예요. 위 두 점은 고정이에요. 기본형을 편집하면 안쪽도 채워져요.
 <label><input type="checkbox" id="symD"> 좌우 대칭</label>
 <label>점 선택 <select id="pointD"></select></label>
 방향키로 0.5 mm, Shift와 함께 0.1 mm씩 움직여요.<br>
 ${button('add-point','다음 선에 점 추가')} ${button('delete-point','점 삭제')}
 ${range('thickD','날 두께 (mm)',3,6,4.5,.1)}
 <hr><h3>발끝 도장</h3><div id="chipsD"></div>
 <label>종류 <select id="typeD">${types.map(v=>'<option>'+v+'</option>').join('')}</select></label>
 <label>붙이는 면 <select id="faceD"><option>바닥 면</option><option>옆 면</option></select></label>
 ${range('distanceD','끝에서 (mm)',0,30,3)}${range('sizeD','크기 (mm)',1,6,2)}${range('countD','개수',1,5,1)}
 ${button('add-stamp','도장 추가')} ${button('delete-stamp','선택 도장 삭제')}</article><div id="uploadD"></div>`;
 $('#uploadD').append(...cards.slice(1,4));
 stages[2].append(cards[4],cards[5]);
 $('#checkD').dataset.dz='check';
 stages[3].innerHTML=`<article><h3>출력</h3>${button('stl','내 다리 STL 받기')} ${button('mirror','거울 짝 STL 받기')} ${button('plate','한 판에 4개(왼쪽 2·오른쪽 2) 배치 STL 받기')}
 <output id="fitD"></output>PLA를 쓰고 선생님 안내에 따라 설정해요. 미리 보기에서 겹친 곳이 합쳐졌는지 확인해요. 바닥에 도장이 있거나 공중에 뜬 곳은 서포트가 필요할 수 있어요.</article>`;
 stages[4].innerHTML=`<article><h3>네 다리에 내 모양 끼우기</h3>
 <button type="button" style="width:100%;font-size:16px;padding:12px;background:#185f95" data-dz="apply-leg">내 다리로 바꾸기</button>
 ${button('refit','다시 끼우기')}<br>새로고침하면 원래 다리로 돌아가요.
 </article><article><h3>부딪히나 볼까요?</h3>
 ${button('fit','서기와 걷기 점검')} ${button('cancel-fit','취소')}
 <output id="fitResult" aria-live="polite"></output>
 원래도 맞닿는 곳을 빼고 약 1 mm 간격으로 살펴봐요. 작은 부분은 놓칠 수 있어요.
 시뮬레이션은 참고용이에요. 진짜 끼워 보는 건 출력한 뒤에 해요.</article>
 <article><h3>원래 다리 vs 내 다리</h3>
 ${button('walk','걷기 보기')} ${button('dance','춤 보기')}<br>
 실험 탭에서 물리 모드로 직접 걸어 보세요. 같은 ‘앞으로 걷기’로 거리와 방향, 미끄러짐을 비교해요.<br>
 ${button('walk-compare','물리 실험')}<hr>
 헐렁/빡빡하거나 부딪히면 ② 설계로 돌아가 고쳐요. ${button('edit-leg','② 로 가기')}</article>`;
 stages[5].innerHTML='<article>내 가설 <p id="recallD"></p><label>가설이 맞았나요? <select id="resultD"><option value="">선택</option><option>맞음</option><option>아님</option><option>잘 모르겠음</option></select></label><label>이유 <input id="whyD"></label></article>';
 stages[5].append(cards[6]);
 panel.append(settings);
 $('nav').insertAdjacentHTML('afterend','<output role="alert" id="warnD"></output>');
 const canvas=document.createElement('canvas'),toggle=document.createElement('button');
 canvas.className=toggle.className='dzOverlay';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:6;background:#101827';
 toggle.style.cssText='position:absolute;right:12px;top:12px;z-index:7';
 toggle.dataset.dz='toggle-view';
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','날 윤곽 편집. 점 목록에서 고른 뒤 방향키로 이동하고 Delete로 지워요.');
 view.after(canvas,toggle);
 function label(b){b.title=b.textContent;b.setAttribute('aria-label',b.title);}
 panel.querySelectorAll('button').forEach(label);
 function save(){
   try{localStorage.setItem(key,JSON.stringify(d));}
   catch{$('#saveNote').textContent='저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요.';}
 }
 function goStep(n){
   if(!Number.isInteger(n)||n<1||n>6)return;
   step=n;
   stages.forEach((el,i)=>{
     el.hidden=i+1!==n;
     const b=btn('step'+(i+1));
     b.textContent=(i+1<n?'✓ ':'')+'①②③④⑤⑥'[i]+' '+names[i];
     b.setAttribute('aria-pressed',!el.hidden);label(b);
     b.onclick=()=>goStep(i+1);
   });
   btn('prev').disabled=n===1;btn('next').disabled=n===6;
   $('#recallD').textContent=d.goal||'①에서 가설을 적어 보세요.';
   $('#toolsD').hidden=advanced;$('#uploadD').hidden=!advanced;
   btn('draw').setAttribute('aria-pressed',!advanced);btn('advanced').setAttribute('aria-pressed',advanced);
   toggle.hidden=n!==2||advanced;canvas.hidden=toggle.hidden||!flat;
   toggle.textContent=flat?'3D로 보기':'2D로 그리기';label(toggle);
   settings.hidden=!canvas.hidden;
   paint();
 }
 toggle.onclick=()=>{flat=!flat;goStep(2);};
 btn('prev').onclick=()=>goStep(step-1);btn('next').onclick=()=>goStep(step+1);
 function output(valid){
   for(const k of ['stl','mirror','plate']){
     btn(k).disabled=!valid;
     btn(k).onclick=()=>{try{download(k);}catch(e){$('#fitD').textContent=e.message;}};
   }
   $('#fitD').textContent='';
 }
 function refresh(){
   const p=d.points;
   $('#presetD').selectedIndex=gen.presets.findIndex(q=>JSON.stringify(q)===JSON.stringify(p));
   $('#pointD').replaceChildren(...p.map(([x,y],i)=>new Option((i+1)+'번 ('+x.toFixed(1)+', '+y.toFixed(1)+')',i)));
   $('#pointD').selectedIndex=selected;
   $('#chipsD').replaceChildren(...d.stamps.map((s,i)=>{
     const b=document.createElement('button');b.type='button';b.textContent=(i+1)+' '+types[s.type];label(b);
     b.setAttribute('aria-pressed',chip===i);
     b.onclick=()=>{chip=i;fillStamp(s);refresh();};return b;
   }));
   btn('delete-stamp').disabled=chip<0;
   $('#toolsD').querySelectorAll('input[type=range]').forEach(r=>r.previousElementSibling.textContent=r.value);
   let mesh=null;
   try{mesh=gen.build(d).mesh;$('#warnD').textContent='';}
   catch(e){$('#warnD').textContent='⚠ '+e.message;}
   setDrawing(mesh);output(!!mesh);save();paint();
 }
 function init(){
   for(const k of ['goal','result','why']){
     const el=$('#'+k+'D');el.value=d[k];el.oninput=()=>{d[k]=el.value;save();};
   }
   $('#symD').checked=d.sym;$('#thickD').value=d.thickness;

   refresh();
 }
 btn('clear').onclick=()=>{
   if(!confirm('그림과 기록을 지우고 처음부터 다시 할까요?'))return;
   d=fresh();selected=1;chip=-1;advanced=false;flat=true;
   panel.querySelectorAll('.angleD input').forEach(el=>el.value='');
   $('#frictionD').oninput();fillStamp({type:0,side:false,size:2,count:1,distance:3});$('#infoD').textContent='';init();goStep(1);
 };
 btn('draw').onclick=()=>{advanced=false;flat=true;$('#blueD').checked=false;refresh();goStep(2);};
 btn('advanced').onclick=()=>{advanced=true;$('#blueD').checked=true;$('#blueD').dispatchEvent(new Event('input',{bubbles:true}));goStep(2);};
 $('#presetD').onchange=e=>{d.points=structuredClone(gen.presets[e.target.value]);selected=1;refresh();};
 $('#symD').onchange=e=>{d.sym=e.target.checked;save();};
 $('#thickD').oninput=e=>{d.thickness=+e.target.value;refresh();};
 const stamp=()=>({type:$('#typeD').selectedIndex,side:!!$('#faceD').selectedIndex,size:+$('#sizeD').value,count:+$('#countD').value,distance:+$('#distanceD').value});
 function fillStamp(s){
   $('#typeD').selectedIndex=s.type;$('#faceD').selectedIndex=+s.side;
   for(const k of ['size','count','distance'])$('#'+k+'D').value=s[k];
 }
 for(const k of ['type','face','size','count','distance'])$('#'+k+'D').oninput=()=>{if(chip>=0)d.stamps[chip]=stamp();refresh();};
 btn('add-stamp').onclick=()=>{chip=d.stamps.push(stamp())-1;refresh();};
 btn('delete-stamp').onclick=()=>{d.stamps.splice(chip,1);chip=-1;refresh();};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function move(x,y){
   const p=d.points,i=selected,j=p.length-1-i;
   if(!i||!j)return;
   x=clamp(x,left,right);y=clamp(y,bottom,upper);
   p[i]=[x,y];
   if(d.sym)p[j]=[i===j?mid:2*mid-x,y];
   refresh();
 }
 function add(i,x,y){
   const p=d.points,j=p.length-2-i;
   if(i>p.length-2)return;
   y=clamp(y,bottom,upper);
   if(d.sym&&i!==j)p.splice(j+1,0,[2*mid-x,y]);
   selected=i+1+Number(d.sym&&j<i);
   p.splice(selected,0,[d.sym&&i===j?mid:x,y]);
   refresh();
 }
 btn('add-point').onclick=()=>{
   const p=d.points;
   let i=Math.min(selected,p.length-2);
   if(Math.hypot(...p[i].map((v,k)=>v-p[i+1][k]))<4)i=Math.max(0,i-1);
   const a=p[i],b=p[i+1];
   add(i,(a[0]+b[0])/2,(a[1]+b[1])/2);
 };
 function remove(){
   const p=d.points,j=p.length-1-selected;
   if(!selected||!j||p.length<=3)return;
   const ids=d.sym&&j!==selected&&p.length>4?[selected,j]:[selected];
   ids.sort((a,b)=>b-a).forEach(i=>p.splice(i,1));selected=1;refresh();
 }
 btn('delete-point').onclick=remove;
 $('#pointD').onchange=e=>{selected=+e.target.value;paint();};
 canvas.onkeydown=$('#pointD').onkeydown=e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(!delta&&e.key!=='Delete')return;
   e.preventDefault();e.stopPropagation();
   if(!delta)return remove();
   move(...d.points[selected].map((v,i)=>v+delta[i]*(e.shiftKey ? .1 : .5)));
 };
 let scale,ox,oy;
 function paint(){
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   const w=canvas.width=canvas.clientWidth,h=canvas.height=canvas.clientHeight,c=canvas.getContext('2d');
   scale=Math.min(w/44,h/134);ox=w/2-mid*scale;oy=h/2+20*scale;
   c.setTransform(scale,0,0,-scale,ox,oy);
   c.lineWidth=1/scale;c.strokeStyle='#293b56';c.beginPath();
   for(let x=left-5;x<=right+5;x+=5){c.moveTo(x,-45);c.lineTo(x,85);}
   for(let y=-45;y<=85;y+=5){c.moveTo(left-5,y);c.lineTo(right+5,y);}
   c.stroke();c.fillStyle='#83bfff55';c.fillRect(left+5,47,20,35);
   c.clearRect(...win.min.slice(0,2),...win.size.slice(0,2));
   c.beginPath();d.points.forEach(v=>c.lineTo(...v));c.closePath();
   c.strokeStyle=$('#warnD').textContent?'#ff5757':'#ffac58';c.lineWidth=2/scale;
   c.fillStyle='#ff852755';c.fill();c.stroke();
   if($('#presetD').value==='0'){c.beginPath();c.moveTo(-71,47);c.lineTo(-59.686,47);c.lineTo(-71,4.773);c.closePath();c.fillStyle='#101827';c.fill();c.stroke();}
   d.points.forEach(([x,y],i)=>{
     c.beginPath();c.arc(x,y,(i===selected?7:5)/scale,0,7);
     c.fillStyle=i===selected?'white':'#ffac58';c.fill();
   });
 }
 new ResizeObserver(paint).observe(canvas);
 const pos=e=>[(e.offsetX-ox)/scale,(oy-e.offsetY)/scale];
 let tap;
 canvas.onpointerdown=e=>{
   const [x,y]=pos(e),p=d.points;
   const near=p.map(([a,b])=>Math.hypot(x-a,y-b)),min=Math.min(...near);
   if(min*scale<9){
     selected=near.indexOf(min);$('#pointD').selectedIndex=selected;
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
 canvas.onpointermove=e=>{if(drag===e.pointerId)move(...pos(e));};
 canvas.onlostpointercapture=()=>drag=null;
 init();goStep(1);
 window.DesignTab={goStep,step:()=>step,draft:()=>structuredClone(d)};
 return {uploaded(){advanced=true;$('#warnD').textContent='';output(true);goStep(2);}};
}
