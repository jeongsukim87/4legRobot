/* 발 갈아 끼우기: 발은 늘 뼈대 끝에 붙는다. 바닥(판)에 누운 채 뽑으므로 서포트가 필요 없는 모양만 있다. */
const DesignFeet=(()=>{
 // w 너비, l 길이, drop 원래 발끝보다 아래로 나오는 길이(길이 대비), n 개수
 const STYLES={
   flat:{name:'넓은 발',w:16,l:8,drop:.2,ask:'넓게 닿으면 덜 흔들릴까요?'},
   round:{name:'둥근 발',w:10,l:10,drop:.2,ask:'발을 굴리듯 디디면 걸음이 부드러워질까요?'},
   teeth:{name:'톱니 발',w:14,l:9,drop:.32,n:5,count:'톱니',ask:'미끄러운 책상에서 덜 밀릴까요?'},
   claw:{name:'발톱',w:12,l:9,drop:.4,n:3,count:'발톱',ask:'카펫이나 매트에 잘 걸릴까요?'},
   band:{name:'고무줄 발',w:12,l:10,drop:.35,ask:'홈에 작은 고무줄을 감아 봐요. 얼마나 덜 미끄러질까요?'},
   duck:{name:'물갈퀴',w:20,l:11,drop:.3,n:4,count:'발가락',ask:'아주 넓은 발이에요. 옆 다리와 부딪히지 않을까요?'},
   paw:{name:'고양이 발',w:14,l:9,drop:.33,n:4,count:'발가락',ask:'발가락 수를 바꾸면 걸음이 달라질까요?'}
 };
 const LIMITS={w:[6,30],l:[5,14],n:[2,8]};
 // 바닥 왼쪽부터 반시계 방향. y=0 이 땅에 닿는 곳, y=l 이 뼈대와 이어지는 목
 function outline(style,w,l,n,neck){
   const h=w/2,k=Math.min(neck,w)/2,top=[[k,l],[-k,l]],out=[];
   const arc=(x,y,rx,ry,from,to,steps)=>Array.from({length:steps+1},(_,i)=>{const a=(from+(to-from)*i/steps)*Math.PI/180;return [x+rx*Math.cos(a),y+ry*Math.sin(a)];});
   if(style==='flat'){
     const t=l*.4,r=Math.min(t,h)*.55;
     return [...arc(-h+r,r,r,r,180,270,6),...arc(h-r,r,r,r,270,360,6),[h,t],...top,[-h,t]];
   }
   if(style==='round')return [...arc(0,l*.5,h,l*.5,180,360,32),...top];
   if(style==='band'){
     const a=l*.28,b=l*.56,c=l*.7,d=Math.min(h*.36,2);
     return [[-h,0],[h,0],[h,a],[h-d,a],[h-d,b],[h,b],[h,c],...top,[-h,c],[-h,b],[-h+d,b],[-h+d,a],[-h,a]];
   }
   const p=w/n;
   if(style==='teeth'){
     const t=Math.min(l*.32,p*1.1);
     for(let i=0;i<n;i++)out.push([-h+i*p,t],[-h+(i+.5)*p,0]);
     return [...out,[h,t],[h,l*.55],...top,[-h,l*.55]];
   }
   if(style==='claw'){
     const t=l*.5;
     for(let i=0;i<n;i++)for(const [x,y] of [[0,t],[.26,t*.45],[.4,0],[.6,0],[.74,t*.45]])out.push([-h+(i+x)*p,y]);
     return [...out,[h,t],[h,l*.62],...top,[-h,l*.62]];
   }
   if(style==='paw'){
     const t=Math.min(p/2,l*.36);
     for(let i=0;i<n;i++)out.push(...arc(-h+(i+.5)*p,t,p/2,t,180,360,10).slice(0,-1));
     return [...out,[h,t],[h,l*.6],...top,[-h,l*.6]];
   }
   // 물갈퀴: 발가락 사이가 안으로 휜 부채꼴
   const gap=w/(n-1),toe=Math.min(.7,gap*.15),lift=x=>l*.1*(x/h)**2;      // 바깥 발가락일수록 살짝 들린다
   for(let i=0;i<n;i++){
     const x=-h+i*gap;
     for(const v of [Math.max(-h,x-toe),Math.min(h,x+toe)])out.push([v,lift(v)]);
     if(i<n-1)for(let j=1;j<6;j++){const s=j/6,v=x+toe+(gap-2*toe)*s;out.push([v,lift(v)+l*.28*4*s*(1-s)]);}
   }
   return [...out,[h,l*.24],...top,[-h,l*.24]];
 }
 // 높이 y 에서 발끝 쪽 뼈대의 가운데와 너비
 function section(points,y,x){
   const at=[];
   points.forEach((a,i)=>{const b=points[(i+1)%points.length];if((a[1]>y)!==(b[1]>y))at.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));});
   at.sort((a,b)=>a-b);
   let best=null;
   for(let i=0;i+1<at.length;i+=2){
     const far=Math.max(at[i]-x,x-at[i+1],0);
     if(!best||far<best.far)best={far,center:(at[i]+at[i+1])/2,width:at[i+1]-at[i]};
   }
   return best||{center:x,width:4};
 }
 const near=(a,b)=>a.every((v,k)=>Math.abs(v-b[k])<1e-3);
 const worn=doc=>doc.objects.find(o=>o.type==='foot');
 const free=o=>!!o.params.at&&!near(o.pos,o.params.at);      // 손으로 옮긴 발은 따라다니지 않는다
 /* 뼈대 윤곽이나 두께가 바뀌면 발이 따라간다 */
 function sync(doc){
   const {points}=doc.objects[0].params;
   for(const o of doc.objects)if(o.type==='foot'){
     const p=o.params;
     if(p.thick===undefined||o.size[2]===p.thick)o.size[2]=p.thick=doc.thickness;
     if(free(o))continue;
     const tip=points.reduce((a,b)=>a[1]<b[1]?a:b),l=o.size[1],low=tip[1]-l*STYLES[p.style].drop,s=section(points,low+l,tip[0]);
     p.neck=Math.round(s.width*100)/100;
     p.at=[s.center,low+l/2,o.size[2]/2];
     if(o.group)for(const q of doc.objects)if(q.group===o.group&&q.type!=='foot'&&q.type!=='blade')for(const k of [0,1])q.pos[k]+=p.at[k]-o.pos[k];      // 발과 묶은 모양도 함께 따라간다
     o.pos=p.at.slice();
   }
 }
 // 발은 하나만. 다른 발을 고르면 갈아 끼운다
 function wear(doc,style){
   const old=worn(doc);
   if(!style){doc.objects=doc.objects.filter(o=>o.type!=='foot');doc.selection=[];return;}
   const s=STYLES[style],o=old||DesignDoc.object('foot',[0,0,0],[1,1,doc.thickness]);
   Object.assign(o,{name:s.name,kind:'foot',rot:[0,0,0],size:[s.w,s.l,old?old.size[2]:doc.thickness],hidden:false,mirror:false});
   o.params={style,n:s.n,thick:o.params.thick};
   if(!old)doc.objects.push(o);
   doc.selection=[o.id];sync(doc);
 }
 return {STYLES,LIMITS,outline,sync,wear,worn,free};
})();
if(typeof module!=='undefined')module.exports=DesignFeet;
