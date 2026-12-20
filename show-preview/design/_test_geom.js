const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const G=require('../design_geom.js');
global.window={};
require('../../parts_gpl.js');
require('../design_data.js');
const raw=fs.readFileSync(path.join(__dirname,'base_lowerleg.stl'));
assert.deepEqual(raw,Buffer.from(window.DESIGN_BASE,'base64'));
const base=G.read(Uint8Array.from(raw).buffer);
assert.equal(base.length/9,2548);
const rounded=v=>v.map(x=>+x.toFixed(3));
assert.deepEqual(rounded(G.bounds(base).size),[20,93,17.2]);
assert.ok(G.volume(base)>0);
const shifted=base.map((v,i)=>i%3?v:v+10);
assert.deepEqual(rounded(G.align(base,shifted)),[-10,0,0]);
const g=new Float32Array(Uint8Array.from(Buffer.from(window.PARTS_GPL.find(p=>p.id==='G').data,'base64')).buffer);
assert.deepEqual(G.read(G.write(g)),g);
assert.deepEqual(rounded(G.align(base,g)),[-65.002,37.437,8.624]);
const h=G.read(G.write(g,true));
assert.equal(h[0],-g[0]);
assert.equal(h[4],g[7]);
assert.ok(Math.abs(G.volume(g)-G.volume(h))<1e-6);
const ascii=s=>new TextEncoder().encode(s).buffer;
assert.equal(G.read(ascii('solid test\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid test')).length,9);
assert.throws(()=>G.read(ascii('bad')));
assert.throws(()=>G.read(new ArrayBuffer(G.maxBytes+1)),/20MB/);
console.log('OK');

{
  const square='v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\n';
  const quad=G.readObj(square+'f -4 -3 -2 -1 # 바닥');
  assert.deepEqual(quad,new Float32Array([0,0,0,1,0,0,1,1,0,0,0,0,1,1,0,0,1,0]));
  const cube=G.readObj(square+'v 0 0 1\nv 1 0 1\nv 1 1 1\nv 0 1 1\n'+
    'f 4 3 2 1\nf 5/1/1 6/2/1 7/3/1 8/4/1\nf 1 2 6 5\nf 2 3 7 6\nf 3 4 8 7\nf 4 1 5 8');
  assert.equal(cube.length,12*9);
  assert.ok(Math.abs(G.volume(cube)-1)<1e-6);
  assert.equal(G.readObj(square+'v -1 0.5 0\nf 1 2 3 4 5').length,27);
  assert.throws(()=>G.readObj(square+'f 1 2 -5'));
}
