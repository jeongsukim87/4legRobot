/* 3D 무대 — 로봇 스튜디오와 같은 배경·조명·격자·로봇. 모양은 스튜디오에서 떠 온 것(vendor/studio/robot3d*)을 쓴다.
   로봇이 여러 대여도 가볍게: 같은 모양은 한 번에 그린다(InstancedMesh). */
import { Rig, ID, apply } from './rig.js';
const V = 'vendor/studio/', script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('3D 파일을 읽지 못했어요: ' + src)); document.head.append(s); });
const get = async (f, how) => { const r = await fetch(V + f); if (!r.ok) throw new Error('3D 로봇 파일을 읽지 못했어요: ' + f); return r[how](); };
/* 기다리는 동안 로봇은 자기 번호를 보여 준다 — 마이크로비트의 숫자 모양 */
const DIGIT = ['', '0010001100001000010001110', '1110000010011001000011110', '1111000010001001001001100', '0011001010100101111100010', '1111110000111100000111110', '0001000100011101000101110', '1111100010001000100010000', '0111010001011101000101110', '0111010001011100010001000', '1011110101101011010110111'];
/* 11번부터는 로봇 화면과 같이 왼쪽 점 = 열 대, 오른쪽 점 = 나머지 (firmware/show_tail.ts 의 번호표시) */
for (let n = 11; n <= 15; n++) { const d = Array(25).fill('0'); for (let i = 0; i < Math.floor(n / 10); i++) d[i * 5] = '1'; for (let i = 0; i < n % 10; i++) d[i % 5 * 5 + 3 + Math.floor(i / 5)] = '1'; DIGIT.push(d.join('')); }

export class Stage {
  constructor(host, M) { this.host = host; this.M = M; this.robots = []; this.frames = []; this.dirty = true; }
  get uiZoom() { return +getComputedStyle(document.body).zoom || 1; }
  async init() {
    if (!window.THREE) { await script(V + 'three.min.js'); await script(V + 'OrbitControls.js'); }
    const [data, gpl, own] = await Promise.all([get('robot3d.json', 'json'), get('robot3d_gpl.bin', 'arrayBuffer'), get('robot3d_own.bin', 'arrayBuffer')]), T = window.THREE;
    this.T = T; this.data = data; this.bins = [gpl, own];
    const r = this.renderer = new T.WebGLRenderer({ antialias: true }); this.host.prepend(r.domElement); r.domElement.setAttribute('aria-label', '3D 로봇 화면'); r.domElement.setAttribute('role', 'img'); this.rig = new Rig(data, this.M);      // 3D 를 못 띄우는 컴퓨터에서는 rig 가 없다 = 아무것도 그리지 않는다
    r.domElement.addEventListener('webglcontextrestored', () => { this.dirty = true; });
    const s = this.scene = new T.Scene(); s.background = new T.Color(0x1b2030);
    const c = this.camera = new T.PerspectiveCamera(40, 1, 1, 9000); c.up.set(0, 0, 1);
    const o = this.orbit = new T.OrbitControls(c, r.domElement); o.enableDamping = true; o.dampingFactor = .12; o.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.ROTATE }; o.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN }; o.addEventListener('change', () => { this.dirty = true; }); o.addEventListener('start', () => { this.moved = true; });
    s.add(new T.HemisphereLight(0xffffff, 0x3a3f55, .95)); const l1 = new T.DirectionalLight(0xffffff, .9); l1.position.set(120, -220, 320); const l2 = new T.DirectionalLight(0xffffff, .35); l2.position.set(-200, 150, -100); s.add(l1, l2);
    this.build(); this.setRobots([{}]); this.view('iso');
    new ResizeObserver(() => this.resize()).observe(this.host); this.resize();
    const loop = () => { requestAnimationFrame(loop); if (document.hidden) return; this.onTick?.(); o.update(); if (this.dirty) { this.dirty = false; r.render(s, c); this.onDraw?.(); } }; loop();
  }
  /* 떠 온 모양을 [마디 × 막대 × 재질] 묶음으로 합친다 */
  build() {
    const { T, data } = this, raw = g => { const [b, po, pn, no, nn, io, ni, w] = data.geos[g], B = this.bins[b]; return { pos: new Float32Array(B, po, pn), nor: nn ? new Int8Array(B, no, nn) : null, idx: new (w === 4 ? Uint32Array : Uint16Array)(B, io, ni) }; };
    const place = (m, x, y, z, w) => [m[0] * x + m[1] * y + m[2] * z + w * m[3], m[4] * x + m[5] * y + m[6] * z + w * m[7], m[8] * x + m[9] * y + m[10] * z + w * m[11]];
    const groups = new Map(), add = (kind, p) => { const k = [kind, p.link, p.bar].join(); if (!groups.has(k)) groups.set(k, { kind, link: p.link, bar: p.bar, list: [] }); groups.get(k).list.push(p); };
    for (const p of data.parts) if (p.bar !== 9) add(data.geos[p.g][4] ? 'smooth' : 'flat', p); for (const p of data.lines) add('line', p);
    this.packs = [...groups.values()].map(({ kind, link, bar, list }) => {
      const pos = [], nor = [], col = [], idx = [], color = new T.Color();
      for (const p of list) { const g = raw(p.g), base = pos.length / 3, m = p.m, flip = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]) < 0; color.setHex(p.c ?? 0);
        for (let i = 0; i < g.pos.length; i += 3) { pos.push(...place(m, g.pos[i], g.pos[i + 1], g.pos[i + 2], 1)); if (kind !== 'line') col.push(color.r, color.g, color.b); if (kind === 'smooth') { const n = place(m, g.nor[i], g.nor[i + 1], g.nor[i + 2], 0), d = Math.hypot(...n) || 1; nor.push(n[0] / d, n[1] / d, n[2] / d); } }
        for (let i = 0; i < g.idx.length; i += kind === 'line' ? 2 : 3) if (kind === 'line') idx.push(base + g.idx[i], base + g.idx[i + 1]); else idx.push(base + g.idx[i], base + g.idx[i + (flip ? 2 : 1)], base + g.idx[i + (flip ? 1 : 2)]); }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (nor.length) G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); if (col.length) G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.setIndex(idx); return { kind, link, bar, G };
    });
    const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05, ...o });
    this.mats = { flat: std({ flatShading: true }), smooth: std(), line: new T.LineBasicMaterial({ color: 0, transparent: true, opacity: .28 }), led: new T.MeshBasicMaterial() };
    const small = g => { const x = raw(g), G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(x.pos, 3)); G.setIndex(new T.BufferAttribute(x.idx, 1)); return G; }; this.ledG = small(data.leds[0].g); this.neoG = small(data.neo[0].g);
    this.letters = data.letters.map(l => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l.ch, 32, 35); return { m: l.m, G: new T.PlaneGeometry(6, 6), mat: new T.MeshStandardMaterial({ map: new T.CanvasTexture(c), alphaTest: .4, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }; });
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, a] of [[0, .8], [.25, .62], [.52, .25], [1, 0]]) gr.addColorStop(at, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.haloMat = new T.PointsMaterial({ map: new T.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, size: 41 });
  }
  /** 무대에 세울 로봇들 — [{ no, name, role, track, bars:[막대 번호] }] */
  setRobots(list) { if (!this.rig) return;      // 3D 를 다 읽기 전
    const key = JSON.stringify(list); if (key === this.key) return; this.key = key; const { T, data } = this, N = list.length, many = N !== this.robots.length; this.robots = list;
    if (this.root) { this.scene.remove(this.root); this.own?.forEach(x => x.dispose()); } const R = this.root = new T.Group(); this.own = []; this.scene.add(R);
    const inst = (G, mat, n) => { const m = new T.InstancedMesh(G, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); R.add(m); this.own.push(m); return m; };
    /* 세 줄까지: 앞줄이 관객 쪽(-x), 관객이 볼 때 왼쪽부터 1번 */
    const rows = N > 10 ? 3 : N > 3 ? 2 : 1, per = Math.ceil(N / rows); this.spots = list.map((_, i) => { const row = Math.floor(i / per), n = Math.min(per, N - row * per), k = i % per; return [row * 400 - (rows - 1) * 200, ((n - 1) / 2 - k) * 390]; });
    const edges = N <= 3; this.live = this.packs.filter(p => p.kind !== 'line').map(p => ({ ...p, mesh: inst(p.G, this.mats[p.kind], N) }));
    this.edges = !edges ? [] : this.packs.filter(p => p.kind === 'line').flatMap(p => list.map((_, i) => { const l = new T.LineSegments(p.G, this.mats.line); l.matrixAutoUpdate = false; l.frustumCulled = false; R.add(l); return { ...p, i, l }; }));
    this.face = this.letters.map(l => ({ ...l, mesh: inst(l.G, l.mat, N) })); this.led = inst(this.ledG, this.mats.led, 25 * N); this.neo = inst(this.neoG, this.mats.led, data.neo.length * N); this.col = new T.Color();
    const G = new T.BufferGeometry(), nh = data.neo.length * N; G.setAttribute('position', new T.BufferAttribute(new Float32Array(nh * 3), 3).setUsage(T.DynamicDrawUsage)); G.setAttribute('color', new T.BufferAttribute(new Float32Array(nh * 4), 4).setUsage(T.DynamicDrawUsage)); this.halo = new T.Points(G, this.haloMat); this.halo.frustumCulled = false; this.halo.renderOrder = 2; R.add(this.halo); this.own.push(G);
    const w = Math.max(400, Math.ceil((per * 400) / 200) * 200 + (N > 1 ? 200 : 0)), grid = new T.GridHelper(w, w / 10, 0x4a5570, 0x2c3446); grid.rotation.x = Math.PI / 2; R.add(grid); this.own.push(grid.geometry, grid.material);
    const front = Math.min(...this.spots.map(s => s[0])), arrow = new T.ArrowHelper(new T.Vector3(-1, 0, 0), new T.Vector3(front - 70, 0, -22), 45, 0xff3030, 10, 6); R.add(arrow); this.own.push(arrow.line.material, arrow.cone.material);
    this.tags = []; if (N > 1) list.forEach((r, i) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = 'bold 34px "Malgun Gothic"'; const text = `${r.no ?? i + 1}번` + (r.tag ? ' ' + r.tag : ''), tw = Math.min(250, g.measureText(text).width + 30); g.fillStyle = '#10151fdd'; g.beginPath(); g.arc(128 - tw / 2 + 30, 32, 30, Math.PI / 2, Math.PI * 1.5); g.arc(128 + tw / 2 - 30, 32, 30, -Math.PI / 2, Math.PI / 2); g.fill(); g.fillStyle = '#ffd166'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
      const map = new T.CanvasTexture(c), mat = new T.SpriteMaterial({ map, depthTest: false }), sp = new T.Sprite(mat); this.tags.push(sp); sp.position.set(this.spots[i][0], this.spots[i][1], 135); sp.renderOrder = 5; R.add(sp); this.own.push(map, mat); }); this.tagScale();
    if (many || !this.framed) { this.framed = true; this.view(this.dir || 'iso'); } this.frames = []; this.pose([{ D: new Array(12).fill(0), idle: true }]);
  }
  /** 트랙마다의 모습 — [{ D:변화값 12개, neo:불빛, bits:표정, idle:기다리는 중 }]. 로봇은 자기 트랙(track)의 모습을 따른다 */
  pose(tracks) {
    if (!this.rig) return; const { T, data } = this, mat = this.tmp ??= new T.Matrix4(), zero = this.zero ??= new T.Matrix4().makeScale(0, 0, 0), pos = this.halo.geometry.attributes.position, hc = this.halo.geometry.attributes.color;
    const all = tracks.map(t => { const links = this.rig.links(t.D); return { ...t, links, low: {} }; }), set = (a, dx, dy, dz) => mat.set(a[0], a[1], a[2], a[3] + dx, a[4], a[5], a[6], a[7] + dy, a[8], a[9], a[10], a[11] + dz, 0, 0, 0, 1), joined = new T.Matrix4(), part = new T.Matrix4(), v = new T.Vector3();
    const full = m => part.set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1);
    this.robots.forEach((r, i) => {
      const t = all[r.track || 0] || all[0], bars = r.bars || [], z = t.z ?? (t.low[bars] ??= -this.rig.low(t.links, bars)), [x, y] = this.spots[i]; if (!i) this.z = z;
      for (const p of this.live) p.mesh.setMatrixAt(i, p.bar >= 0 && !bars.includes(p.bar) ? zero : set(t.links[p.link], x, y, z));
      for (const e of this.edges) if (e.i === i) e.l.matrix.copy(set(t.links[e.link], x, y, z)); for (const f of this.face) f.mesh.setMatrixAt(i, joined.multiplyMatrices(set(ID, x, y, z), full(f.m)));
      data.leds.forEach((l, k) => { const on = (t.bits ?? (t.idle ? DIGIT[r.no || 1] : null))?.[(4 - k % 5) * 5 + 4 - Math.floor(k / 5)] === '1'; this.led.setMatrixAt(i * 25 + k, joined.multiplyMatrices(set(ID, x, y, z), full(l.m))); this.led.setColorAt(i * 25 + k, this.col.setHex(on ? 0xff4a4a : 0x46242a)); });
      data.neo.forEach((l, k) => { const at = i * data.neo.length + k, has = bars.includes(l.bar), bar = t.neo && (t.neo.individual[1 << l.bar] || t.neo); let cr = 0, cg = 0, cb = 0;
        if (has) { this.neo.setMatrixAt(at, joined.multiplyMatrices(set(t.links[l.link], x, y, z), full(l.m))); if (bar) { const f = bar.paintBrightness && (.35 + .65 * bar.paintBrightness / 255); [cr, cg, cb] = bar.pixels[l.i].map(c => c * f / 255); } } else this.neo.setMatrixAt(at, zero);
        const m = Math.max(cr, cg, cb); if (m) this.col.setRGB(Math.min(1, cr * 1.5), Math.min(1, cg * 1.5), Math.min(1, cb * 1.5)); else this.col.setRGB(.17, .17, .17); this.neo.setColorAt(at, this.col);
        if (has && m) { v.set(0, 0, -.45).applyMatrix4(joined); pos.setXYZ(at, v.x, v.y, v.z); hc.setXYZW(at, cr / m, cg / m, cb / m, .5 * Math.sqrt(m)); } else { pos.setXYZ(at, 0, 0, -9999); hc.setXYZW(at, 0, 0, 0, 0); } });
    });
    for (const m of [...this.live, ...this.face].map(p => p.mesh).concat(this.led, this.neo)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } pos.needsUpdate = hc.needsUpdate = true; this.dirty = true;
  }
  /** 이 마디들을 주황으로 밝힌다 (0 몸통 · 1~12 = 다리 × 마디). 빈 목록이면 끈다 */
  mark(links = []) {
    if (!this.live) return; const hot = o => { const m = o.clone(); m.color = new this.T.Color(0xff8a00); m.emissive = new this.T.Color(0xff7a00); m.emissiveIntensity = .3; return m; }; this.hot ??= { flat: hot(this.mats.flat), smooth: hot(this.mats.smooth) };
    for (const p of this.live) p.mesh.material = (links.includes(p.link) ? this.hot : this.mats)[p.kind]; this.dirty = true;
  }
  /** 첫 로봇의 마디 위의 점 → 무대의 자리 → 화면의 자리(#main 안의 px) */
  world(links, link, p) { const q = apply(links[link], p), [x, y] = this.spots[0]; return [q[0] + x, q[1] + y, q[2] + this.z]; }
  screen(p) { const v = new this.T.Vector3(...p).project(this.camera), r = this.host.getBoundingClientRect(), z = this.uiZoom; return { x: (v.x + 1) / 2 * r.width / z, y: (1 - v.y) / 2 * r.height / z }; }
  /** 화면의 이 자리에 있는 다리 마디(첫 로봇) → { m: 서보 0~11, link, p: 마디 위의 자리 } */
  pick(x, y, D) {
    if (!this.live) return null; const { T } = this, r = this.renderer.domElement.getBoundingClientRect(), ray = this.ray ??= new T.Raycaster(); ray.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.camera);
    const legs = this.live.filter(p => p.link && p.bar < 0); for (const p of legs) p.mesh.boundingSphere = null; const h = ray.intersectObjects(legs.map(p => p.mesh))[0]; if (!h) return null;
    const { link } = legs.find(p => p.mesh === h.object), a = this.rig.links(D)[link], [sx, sy] = this.spots[0], w = [h.point.x - sx - a[3], h.point.y - sy - a[7], h.point.z - this.z - a[11]], leg = Math.floor((link - 1) / 3), j = (link - 1) % 3;
    return { m: this.rig.legs[leg].m[j], leg, j, link, p: [0, 1, 2].map(k => a[k] * w[0] + a[k + 4] * w[1] + a[k + 8] * w[2]) };
  }
  /** 잡은 곳이 마우스를 따라오게 — 스튜디오 legDragStart 와 같은 방법. 돌려주는 move(x, y, 느리게) = 바뀐 각도(도). lo·hi = 더 돌 수 있는 각도 */
  grab(hit, x, y, D, lo, hi) {
    const { T, rig, z } = this, c = this.camera, { m, leg, j, link } = hit, [sx, sy] = this.spots[0], V = a => new T.Vector3(...a), at = (d, l, p) => { const E = D.slice(); E[m] += d; const q = apply(rig.links(E)[l], p); return new T.Vector3(q[0] + sx, q[1] + sy, q[2] + z); };
    const A = rig.links(D)[link], hub = at(0, link, rig.joints[leg][j]), ax = rig.legs[leg].axis[j], n = V([0, 4, 8].map(r => A[r] * ax[0] + A[r + 1] * ax[1] + A[r + 2] * ax[2])).normalize(), far = q => { const r = q.clone().sub(hub); return r.addScaledVector(n, -r.dot(n)).length(); };
    /* 관절 바로 옆을 잡으면 거의 안 움직이니 발끝이 따라오게 한다 */
    const shin = leg * 3 + 3, tips = rig.corners.find(k => k.link === shin && k.bar < 0).p, B = rig.links(D)[shin]; let tip = null, low = Infinity; for (let i = 0; i < tips.length; i += 3) { const p = [tips[i], tips[i + 1], tips[i + 2]], h = apply(B, p)[2]; if (h < low) { low = h; tip = p; } }
    const useTip = far(at(0, link, hit.p)) < far(at(0, shin, tip)) * .3, go = d => useTip ? at(d, shin, tip) : at(d, link, hit.p), R = Math.max(far(go(0)), 1);
    const box = this.renderer.domElement.getBoundingClientRect(), px = w => { const v = w.clone().project(c); return new T.Vector2((v.x + 1) / 2 * box.width, (1 - v.y) / 2 * box.height); }, step = d => px(go(d + .5)).sub(px(go(d - .5))), side = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
    const L = Math.max(20 * this.uiZoom, px(go(0).addScaledVector(side, R)).distanceTo(px(go(0)))) * Math.PI / 180, fit = d => Math.max(lo, Math.min(hi, d)); let depth = 0;
    if (step(0).length() < L * .3) { const t = go(.5).sub(go(-.5)).multiplyScalar(180 / Math.PI / R), away = t.dot(c.getWorldDirection(new T.Vector3())); depth = Math.sign(Math.abs(t.z) > .35 ? t.z : away) || 1; }      // 화면 안쪽·바깥쪽으로만 움직이는 시점: 위아래로 끈다
    const M = px(go(0)); let d = 0, lx = x, ly = y;
    return (nx, ny, k = 1) => {
      const v = new T.Vector2((nx - lx) * k, (ny - ly) * k), len = v.length(); lx = nx; ly = ny; if (!len) return d; if (depth) return d = fit(d - depth * v.y / L);
      M.add(v); let a = d; for (let i = 0; i < 8; i++) { const t = step(a), e = M.clone().sub(px(go(a))), da = Math.max(-11, Math.min(11, e.dot(t) / (t.lengthSq() + L * L * .02))); a += da; if (Math.abs(da) < .01) break; }
      const cap = len * 2.5 / L, by = Math.max(-cap, Math.min(cap, a - d)); if (by * v.dot(step(d)) > 0) d = fit(d + by); return d;      // 마우스와 반대쪽으로는 움직이지 않는다
    };
  }
  /** 보는 방향: iso 비스듬히 · top 위 · front 앞 · side 옆 */
  view(dir) {
    if (!this.camera) return; this.dir = dir; this.moved = false; const { T, orbit: o, camera: c } = this, N = this.robots.length, look = new T.Vector3(...(N > 1 && dir === 'iso' ? [-.93, -.2, .4] : this.M.studioViewDirections[dir])).normalize(), go = d => { c.position.copy(o.target).addScaledVector(look, d); c.lookAt(o.target); c.updateMatrixWorld(); }; this.gap = [0, 0];
    if (N < 2) { const wide = (this.host.clientWidth - (this.free || 0)) / (this.host.clientHeight || 1) / c.zoom; if (dir === 'iso') { o.target.set(-60, -40, 0); go(560); } else { o.target.set(0, 0, dir === 'top' ? 0 : 30); go(Math.max(560, 640 / wide)); } } /* 좁은 화면에서도 다리 끝까지 */ else {      // 여러 대: 모두 보이는 가장 가까운 자리
      o.target.set(-20, 0, 30); const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, k = Math.tan(20 * Math.PI / 180) / c.zoom, p = new T.Vector3(), pts = this.spots.flatMap(([x, y]) => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, 150].map(z => [x + a * 165, y + b * 185, z]))));
      const v = this.video, mid = [(w + this.free - 2 * this.right) / 2, (h + this.top - this.bottom) / 2], far = v && [(v[0] - mid[0]) * 2 * k / h, (mid[1] - v[1]) * 2 * k / h];
      /** 오른쪽 r · 아래쪽 b 만큼 더 비워 둘 때, 모두 들어오는 가장 가까운 거리. corner = 영상 창 모서리만 피한다 */
      const near = (r, b, corner) => { const kx = k * (w - this.free - r) / h, ky = k * (h - this.bottom - this.top - 20 - b) / h; let d = 500; for (; d < 6000; d *= 1.04) { go(d); if (pts.every(q => { p.set(...q).applyMatrix4(c.matrixWorldInverse); return p.z < -50 && Math.abs(p.x) < -p.z * kx && Math.abs(p.y) < -p.z * ky && !(corner && p.x > -p.z * far[0] && p.y < -p.z * far[1]); })) break; } return { d, gap: [r, b] }; };
      /* 영상이 있으면 가운데 · 영상 왼쪽 · 영상 위쪽 중에서 로봇이 가장 크게 보이는 곳에 세운다 */
      const best = (v ? [near(0, 0, true), near(Math.max(0, w - this.right - v[0]), 0), near(0, Math.max(0, h - this.bottom - v[1]))] : [near(0, 0)]).reduce((a, b) => b.d < a.d ? b : a); this.gap = best.gap; go(best.d); this.tagScale(Math.min(2.2, 34 * 2 * k * best.d / h / 112)); }
    this.offset(); o.update(); this.dirty = true;
  }
  /** 번호표 크기. 로봇이 멀리 작게 보일 때는 번호를 읽을 만큼 키운다. 창 크기만 바뀔 때도 그 크기를 지킨다 */
  tagScale(least = this.tagLeast || 1) { this.tagLeast = least; const s = Math.max(this.tagSize || 1, least); this.tags?.forEach(t => t.scale.set(112 * s, 28 * s, 1)); }
  /** 가려지지 않은 빈 곳의 가운데가 화면 가운데가 되게 옮긴다 */
  offset() { const c = this.camera, w = Math.max(1, this.host.clientWidth), h = Math.max(100, this.host.clientHeight), [r, b] = this.gap || [0, 0], right = this.right || 0; c.setViewOffset(w, h, (2 * right - (this.free || 0) + r) / 2, ((this.bottom || 0) - (this.top || 0) + b) / 2, w, h); }
  /** 떠 있는 창(코드 주머니)과 아래 시간표를 피해, 남은 빈 곳 가운데에 로봇이 보이게 — 스튜디오와 같은 방법 */
  resize(left = this.left || 0, bottom = this.bottom || 0, top = this.top || 0, right = this.right || 0, video = this.video) {
    this.video = video;      // 오른쪽 아래 영상 창의 왼쪽 위 모서리. 여러 대일 때 로봇과 번호가 그 뒤에 숨지 않게 한다
    this.left = left; this.bottom = bottom; this.top = top; this.right = right; if (left > this.host.clientWidth * .7) left = 0; const side = left + right; this.free = side; if (!this.renderer) return; const w = Math.max(1, this.host.clientWidth), h = Math.max(100, this.host.clientHeight), c = this.camera;
    const z = this.uiZoom, dpr = Math.min(devicePixelRatio * z, 2), rect = z === 1 ? null : this.host.getBoundingClientRect();
    const rw = rect ? rect.width / z : w, rh = rect ? rect.height / z : h, size = [rw, rh, dpr].join(), fresh = size !== this.size;
    this.orbit.rotateSpeed = this.orbit.panSpeed = 1 / z;      // 마우스 이동은 화면 px
    if (fresh) { this.size = size; this.renderer.setDrawingBufferSize(rw, rh, dpr); }
    c.aspect = w / h; this.tagSize = Math.max(1, Math.min(1.8, 620 / (w - side))); this.tagScale();
    if (!video) this.gap = [0, 0];      // 영상을 닫으면, 돌려 보던 중이어도 비켜 서 있지 않는다
    this.offset(); c.zoom = Math.max(.4, Math.min(1, (w - side) / w + .25, (h - bottom - top) / h + .25, (w - side) / 430, (h - bottom - top) / 260)); c.updateProjectionMatrix(); const now = [w, h, left, right, bottom, top, video].join(); if (this.robots.length > 1 && now !== this.was && !this.moved) this.view(this.dir); this.was = now; this.haloMat.size = 15 / Math.tan(20 * Math.PI / 180) * c.zoom; this.dirty = true;
    if (fresh) this.renderer.render(this.scene, c);      // 크기를 바꾸면 그림이 지워진다. 까맣게 깜박이지 않게 바로 다시 그린다
  }
}
