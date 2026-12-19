const assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../../three.min');
const G=require('../design_geom'),D=require('../design_gen'),F=require('../design_fit');
global.window={};
require('../../parts_gpl');
const base=G.read(Uint8Array.from(fs.readFileSync(__dirname+'/base_lowerleg.stl')).buffer);
const gen=D.create(base),p=gen.build({points:gen.presets[0],thickness:gen.thickness,stamps:[]}).mesh;
const origin=G.anchor(base);
const big=p.map((v,i)=>origin[i%3]+(v-origin[i%3])*[4,3,4][i%3]);
function matrix(pos,rot){
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot.map(a=>a*Math.PI/180))).setPosition(...pos);
}
// Front left servo body, sampled in its assembled position.
const servo=matrix([-38.39,-136.69,6.22],[0,90,0]).invert()
  .multiply(matrix([-42.14,-109.5,6.22],[-90,-90,0]));
const points=new T.BoxGeometry(22.8,12.2,26.4,10,6,12).translate(0,0,.3).attributes.position.array;
for(const part of window.PARTS_GPL.filter(x=>/^[GH]$/.test(x.id))){
  const stock=new Float32Array(Uint8Array.from(Buffer.from(part.data,'base64')).buffer);
  const h=part.id==='H',q=F.place(p,base,stock,h);
  assert.ok(G.anchor(q).every((v,i)=>Math.abs(v-G.anchor(stock)[i])<.001));
  const m=new T.Matrix4().makeRotationX(h?-Math.PI/2:Math.PI/2).elements;
  assert.ok(Math.abs(F.bottom(q,m)-F.bottom(stock,m))<.15);
  if(!h){
    const test=mesh=>F.overlap(points,servo.elements,F.solid(mesh),F.solid(stock));
    assert.equal(test(q),0);
    // Adjacent joint servo expressed in G coordinates at Work(0).
    const joint=[0,1,0,0,1,0,0,0,0,0,-1,0,37.18447,-.83051,-3.75,1];
    const check=mesh=>F.overlap(points,joint,F.solid(mesh),F.solid(stock));
    assert.equal(check(q),0);
    assert.ok(check(F.place(big,base,stock))>0);
  }
}
console.log('fit OK');
