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
const Doc=require('../design_doc'),S=require('../design_shapes');
const d=Doc.create(gen),h=Doc.history(d);
let p=S.build(d,gen,m).mesh;
assert.ok(Math.abs(G.volume(p)/G.volume(base)-1)<.05);
assert.ok(C.inspect(m,p).every(r=>r.signal==='✅'));
for(const type of ['box','cyl','sphere','cone','wedge','ribs',...Object.keys(Doc.decorations)]){
 const o=Doc.object(type,[10,20,30],[2,4,6]);
 o.rot=[24,48,72];
 for(const a of S.shells(o)){closed(a);assert.ok(G.volume(a)>0);}
}
const snapshots=[JSON.stringify(d)];
function save(){h.commit();snapshots.push(JSON.stringify(d));}
const o=Doc.object('box',[50,0,0],[3,3,3]);
d.objects.push(o);save();
assert.equal(C.pieces(S.build(d,gen,m).mesh).count,2);
o.pos=[...m.win.center.slice(0,2),2];save();
p=S.build(d,gen,m).mesh;
assert.ok(p.intrusion);assert.equal(C.inspect(m,p)[0].signal,'❌');
o.size[0]=4;save();d.objects.pop();save();
d.objects[0].params.points[1][1]++;save();
for(const s of snapshots.slice(0,-1).reverse()){h.restore();assert.equal(JSON.stringify(d),s);}
for(const s of snapshots.slice(1)){h.restore(true);assert.equal(JSON.stringify(d),s);}
const old={goal:'test',points:gen.presets[0],thickness:4,stamps:[{type:0,count:1,size:2,distance:3,side:false}]};
const migrated=Doc.create(gen,old);
assert.equal(migrated.objects.length,2);assert.ok(!('goal' in migrated));
assert.equal(migrated.thickness,4);
assert.equal(C.pieces(S.build(migrated,gen,m).mesh).count,1);
console.log('doc OK');
const branch=Doc.create(gen),timeline=Doc.history(branch);
for(let i=0;i<110;i++){branch.memo=String(i);timeline.commit();}
assert.equal(timeline.past.length,100);
timeline.restore();branch.memo='new';timeline.commit();
assert.equal(timeline.future.length,0);
const half=Doc.object('sphere',[0,0,0],[3,4,5],{half:true});
closed(S.shells(half)[0]);
const sample=Doc.create(gen);
sample.objects.push(Doc.fromMesh(base));
assert.ok(!S.build(sample,gen,m).mesh.intrusion);
sample.objects.pop();
for(const [i,hole] of C.holes(m).entries()){
 const screw=Doc.object('box',hole.center,[.5,.5,.5]);
 sample.objects.push(screw);
 const mesh=S.build(sample,gen,m).mesh;
 assert.ok(mesh.blocked[i+1]);
 sample.objects.pop();
}
const extra=Doc.object('wedge',[-73,-8,1],[5,4,3]);
extra.rot=[10,15,30];sample.objects.push(extra);
const final=S.build(sample,gen,m).mesh;
assert.equal(C.pieces(final).count,1);
assert.equal(G.volume(G.read(G.write(final))),G.volume(final));
assert.ok(Math.abs(G.volume(C.mirror(final,x))-G.volume(final))<.1);
assert.equal(D.arrange(final,x).length,4);
console.log('integration OK');
const imported=Doc.fromMesh(S.shells(Doc.object('box',[100,0,0],[2,4,6]))[0]);
assert.deepEqual(imported.params.baseSize,[2,4,6]);
delete imported.params.baseSize;
const draft=Doc.create(gen);
draft.objects.push(imported);
const undo=Doc.history(draft);
assert.equal(imported.ghost,false);
imported.ghost=true;
assert.equal(JSON.parse(JSON.stringify(Doc.copy(draft))).objects.at(-1).ghost,true);
imported.size=[4,3,9];
undo.commit();
assert.deepEqual(imported.params.baseSize,[2,4,6]);
const built=S.build(draft,gen,m);
assert.deepEqual(G.bounds(built.parts.at(-1).mesh).size,imported.size);
assert.equal(G.bounds(G.read(G.write(built.mesh))).max[0],102);
undo.restore();
assert.equal(draft.objects.at(-1).ghost,false);
assert.deepEqual(draft.objects.at(-1).size,[2,4,6]);
