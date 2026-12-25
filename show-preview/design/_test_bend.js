const assert=require('node:assert/strict');
const G=require('../design_geom'),D=require('../design_gen'),Doc=require('../design_doc'),S=require('../design_shapes'),B=require('../design_bend');
const base=G.read(Uint8Array.from(require('fs').readFileSync(__dirname+'/base_lowerleg.stl')).buffer),gen=D.create(base),m=G.mount(base);
const J=x=>JSON.stringify(x);
gen.presets.forEach((p,i)=>{
 const d=Doc.create(gen);d.objects[0].params.points=structuredClone(p);const sym=d.sym,r=B.range(d,gen);
 assert(r[0]<=-3&&r[1]>=3,'휘는 폭 '+i+J(r));
 for(const v of [r[0],r[1],r[1]/2,-2]){assert(B.set(d,gen,v),'휨 '+i+' '+v);assert.equal(B.amount(d,gen),Math.round(v*2)/2);assert.deepEqual(B.range(d,gen),r);S.build(d,gen,m,true);}
 B.set(d,gen,0);assert.equal(J(d.objects[0].params.points),J(p));assert.equal(d.sym,sym);assert(!d.objects[0].params.bent);
 B.set(d,gen,3);d.objects[0].params.points[3][0]+=.4;assert.equal(B.amount(d,gen),0);
 console.log('뼈대',i,r);
});
{const d=Doc.create(gen),pts=d.objects[0].params.points,x=pts.reduce((n,p)=>n+p[0],0)/pts.length,box=Doc.object('box',[x+45,15,20],[10,10,10]),h=Doc.object('cyl',[x,0,2],[2,2,9]);h.hole=true;d.objects.push(box,h);
 const q=S.build(d,gen,m,true);assert.deepEqual(B.strays(q.parts),[box]);
 const keep=box.pos[0];B.set(d,gen,6);assert(h.pos[0]>x);assert.equal(box.pos[0],keep);
 assert.equal(B.attach(d,[box.id],gen,m),1);const n=S.build(d,gen,m,true);assert.equal(B.strays(n.parts).length,0);console.log('붙인 자리',box.pos.map(v=>v.toFixed(1)).join());}
console.log('휘기·붙이기 ✅');
