const DesignDoc=(()=>{
 const decorations={star:'별',heart:'하트',hex:'육각형',bolt:'번개',ring:'고리'};
 const names={...decorations,text:'글자',draw:'그린 모양',foot:'발',box:'상자',cyl:'원기둥',sphere:'구',cone:'원뿔',wedge:'쐐기',ribs:'가로 결',blade:'뼈대',stl:'가져온 모양'};
 let seq=0;
 function object(type,pos,size,params={}){
   return {id:Date.now()+'-'+seq++,type,hole:false,ghost:false,name:names[type],pos,rot:[0,0,0],size,params};
 }
 function syncBlade(doc){
   const blade=doc.objects[0],points=blade.params.points;
   if(blade.name==='날')blade.name=names.blade;      // 예전에 저장한 설계의 이름
   for(let k=0;k<2;k++){
     const values=points.map(p=>p[k]),lo=Math.min(...values),hi=Math.max(...values);
     blade.pos[k]=(lo+hi)/2;blade.size[k]=hi-lo;
   }
   blade.size[2]=doc.thickness;blade.pos[2]=doc.thickness/2;
 }
 function create(gen,old){
   const thickness=old?.thickness??gen.thickness;
   const points=structuredClone(old?.points??gen.presets[0]);
   const objects=[object('blade',[0,0,0],[1,1,thickness],{points})];
   const doc={objects,selection:[],tag:'',animal:'',from:0,snap:1,sym:old?.sym??true,thickness,memo:old?.why||''};
   syncBlade(doc);
   for(const stamp of old?.stamps||[]){
     const type=['sphere','cone','ribs','sphere'][stamp.type];
     for(const mesh of gen.build({points,thickness,stamps:[stamp]}).shells.slice(2)){
       const o=fromMesh(mesh,type);
       o.params.legacy=stamp;
       objects.push(o);
     }
   }
   return doc;
 }
 function fromMesh(mesh,type='stl'){
   const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
   const {center,size}=G.bounds(mesh);
   return object(type,center,size,{baseSize:size.slice(),vertices:Array.from(mesh,(v,i)=>(v-center[i%3])/(size[i%3]||1))});
 }
 // Vertex buffers never change. Share them across snapshots.
 function copy(d){
   return {...d,tag:d.tag||'',animal:d.animal||'',from:d.from||0,selection:d.selection.slice(),objects:d.objects.map(o=>({...o,
     pos:o.pos.slice(),rot:o.rot.slice(),size:o.size.slice(),params:{...o.params,
       points:o.params.points?.map(v=>v.slice())}}))};
 }
 function history(doc){
   for(const o of doc.objects)if(o.type==='stl')o.params.baseSize??=o.size.slice();
   const past=[],future=[];
   const key=d=>JSON.stringify(d,(k,v)=>k==='vertices'||k==='selection'||k==='from'||(k==='tag'||k==='animal')&&!v?undefined:v);
   let last=copy(doc);
   return {past,future,reset(){past.length=future.length=0;last=copy(doc);},select(){last.selection=doc.selection.slice();},
     commit(){
       if(key(last)===key(doc))return false;
       past.push(last);if(past.length>100)past.shift();
       future.length=0;last=copy(doc);return true;
     },
     restore(redo=false){
       const src=redo?future:past;
       if(!src.length)return;
       (redo?past:future).push(last);
       last=src.pop();Object.assign(doc,copy(last));
     }};
 }
 return {syncBlade,decorations,names,create,object,history,fromMesh,copy};
})();
if(typeof module!=='undefined')module.exports=DesignDoc;