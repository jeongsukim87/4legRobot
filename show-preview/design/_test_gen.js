const assert=require('node:assert/strict');
const G=require('../design_geom'),C=require('../design_check'),D=require('../design_gen');
const base=G.read(Uint8Array.from(require('fs').readFileSync(__dirname+'/base_lowerleg.stl')).buffer);
const gen=D.create(base),m=G.mount(base),x=m.origin[0];
function closed(p){
 const edges=new Map();
 for(let i=0;i<p.length;i+=9){
   const v=[0,3,6].map(j=>p.slice(i+j,i+j+3).join());
   for(let j=0;j<3;j++){
     const a=v[j],b=v[(j+1)%3],key=[a,b].sort().join('|');
     assert.notEqual(a,b);
     edges.set(key,(edges.get(key)||'')+(a<b?'+':'-'));
   }
 }
 for(const [k,v] of edges)assert.ok(v==='+-'||v==='-+',k+' '+v);
}
function make(points,stamps=[]){
 const {mesh,shells}=gen.build({points,thickness:gen.thickness,stamps});
 shells.forEach(closed);
 return mesh;
}
const p=make(gen.presets[0]);
assert.ok(p.length&&Math.abs(G.volume(p)/G.volume(base)-1)<.05);
assert.deepEqual(C.inspect(m,p).map(v=>v.signal),['✅','✅','✅']);
assert.equal(C.pieces(p).count,1);
for(const points of gen.presets)make(points);
const [a,b,c,d]=gen.presets[0];
assert.throws(()=>make([a,c,b,d]),/꼬였/);
for(const side of [true,false])for(let type=0;type<4;type++){
 const q=make(gen.presets[0],[{type,side,count:2,size:2,distance:3}]);
 assert.ok(G.volume(q)>G.volume(p));
}
assert.deepEqual(G.read(G.write(p)),p.slice());
assert.ok(C.mirror(C.mirror(p,x),x).every((v,i)=>Math.abs(v-p[i])<1e-5));
const boxes=D.arrange(p,x).map(q=>G.bounds(q));
assert.equal(boxes.length,4);
boxes.forEach(({min,max},i)=>{
 assert.ok(min.every(v=>v>=0)&&max.every(v=>v<=250));
 for(const box of boxes.slice(0,i))assert.ok([0,1].some(k=>min[k]-box.max[k]>=5||box.min[k]-max[k]>=5));
});
console.log('gen OK',p.length/9,G.volume(p));

const Doc=require('../design_doc'),Shapes=require('../design_shapes');
for(const type of Object.keys(Doc.decorations)){
 const o=Doc.object(type,[0,0,0],[12,12,3]);
 o.mirror=true;
 const mesh=G.read(G.write(D.join(Shapes.shells(o))));
 closed(mesh);
 assert.deepEqual(G.bounds(mesh).size,o.size);
}
