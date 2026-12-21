/* ==========================================================================
   조종기 조립 설명서 — 3D 장면과 단계별 애니메이션
   · 3D 출력물 4종(본체 · 배터리 홀더 · 핸들 L·R)은 조종기_data.js (부품_STL/조종기/*.stl)
   · 배터리팩(뚜껑 · 스위치 · 선 · 흰 소켓) · 건전지 · 고무줄 · 나사 · 마이크로비트는 코드로 만든 모델
   · 완성 자리는 선생님이 모델링으로 만든 «조종기 조립 모습.stl» 에서 읽은 값(아래 ASM) — 2026-11-29
       본체 = 홈이 위 · 홀더 = 뒤집혀 본체 아래(뒷면) · 핸들 L·R = 22.5° 기울여 양끝 · 나사 머리는 윗면
   · 화면 좌표(R 그룹) = 모델링 파일 좌표(asm) 에서 가운데(C)를 뺀 값. G 를 X축으로 180° 돌리면 «뒤집은 모습»(홀더 쪽이 위).
   · 조립 순서 (선생님 확인 · 2026-11-29)
       고무줄 걸기(홀더 열린 쪽 위) → 홀더를 뒤집기(본체는 아직 안 보임) → 본체를 위에서 얹기 → 나사 ①(2) → 핸들 → 나사 ②·③(4) (모두 위에서 아래로)
       → 뒤집어서 고무줄 걷어 올리기 → 건전지 넣고 뚜껑 닫기 → 팩 끼우고 고무줄 내리기
       → 스위치 ON · 뒤집기 · 소켓 꽂기 · 마이크로비트 끼우기
   · index.html 의 showStep() 이 type:'ctrl' 단계에서 CtrlAsm.run(S,내번호) 을 부른다
   ========================================================================== */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !window.CTRL_STL) return;

  /* ---------- 좌표 ---------- */
  const C = [64.2, -3.1, 20.15], PZ = 19.65;                                       // 조립 모습의 가운데 · 바닥에 닿게 올리는 높이
  const A = (x, y, z) => V3(x - C[0], y - C[1], z - C[2]);                         // 모델링 좌표 → 화면(R) 좌표
  const wU = (x, y, z) => V3(x - C[0], y - C[1], PZ + (z - C[2]));                 // 모델링 좌표 → 세계 좌표 (뒤집지 않았을 때: 마이크로비트 홈이 위)
  const wF = (x, y, z) => V3(x - C[0], -(y - C[1]), PZ - (z - C[2]));              // (뒤집었을 때: 홀더 쪽이 위)
  function fromAsm(Rm, t) {                                                        // 모델링 좌표의 자리(R: 3×3 행, t) → 화면(R) 좌표의 {p, q}
    const m = new THREE.Matrix4().set(Rm[0][0], Rm[0][1], Rm[0][2], 0, Rm[1][0], Rm[1][1], Rm[1][2], 0, Rm[2][0], Rm[2][1], Rm[2][2], 0, 0, 0, 0, 1);
    return { p: A(t[0], t[1], t[2]), q: new THREE.Quaternion().setFromRotationMatrix(m) };
  }
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], RXPI = [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
  const ASM = {                                                                    // 모델링 파일에서 맞춰 읽은 값 (본체·홀더·핸들) + 선생님이 맞춘 값(마이크로비트) + 정한 값(팩)
    body: { R: I3, t: [117.56, -7.105, 19.0] },
    holder: { R: RXPI, t: [155.596, 0.575, 19.004] },
    hL: { R: [[0, .3827, .9239], [0, .9239, -.3827], [-1, 0, 0]], t: [20.941, 47.777, 17.309] },
    hR: { R: [[0, -.3827, .9239], [0, .9239, .3827], [-1, 0, 0]], t: [24.002, -61.379, 17.309] },
    pack: { R: I3, t: [66.1, -3.15, 4.0] },                                        // 뚜껑 바깥면이 아래(뒷면), 팩은 위로 15 — 본체 창 아래에 닿는다
    mb: { R: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], t: [68, -3, 25.8] },              // 본체 홈(좌우 42 · 앞뒤 52)에 LED 면이 위로
  };
  /* 나사 6개: 본체를 홀더 위에 얹은 모습(마이크로비트 홈이 위)에서 위→아래로 꽂는다 → 머리는 윗면.
     선생님 말씀: «튀어나온 부분보다 더 들어가면 안 돼» → 머리 바닥이 홈 모서리 구멍은 튀어나온 원통 윗면(z=24), 끝 구멍은 본체 윗면(z=21)에 딱 닿게 → 가운데 z = 19 / 16
     선생님 표시: ① 홀더 튀어나온 원통(안쪽 줄 한쪽) · ② 바깥 구멍(양 끝) · ③ 안쪽 줄 반대쪽 */
  const SCREW_ASM = [[58.86, -39.9, 19], [76.86, -39.9, 19], [58.86, 33.1, 19], [76.86, 33.1, 19], [56.76, -48.7, 16], [56.76, 42.3, 16]];
  const SCR1 = [0, 2], SCR2 = [4, 5], SCR3 = [1, 3];
  const HOME = {}; Object.entries(ASM).forEach(([k, v]) => HOME[k] = fromAsm(v.R, v.t));
  HOME.scr = SCREW_ASM.map(t => fromAsm(I3, t));
  const RB = [47, -4, -PZ];                                                        // 재료를 늘어놓은 자리의 기준 (STL 인쇄 배치 그대로)
  const rawQ = new THREE.Quaternion(), flipQ = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI);
  const qz90 = new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.PI / 2), qz90f = qz90.clone().multiply(flipQ);   // 가로로 눕히기
  const qz180 = new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.PI);     // 건전지 한쪽(+ − 엇갈림)용 Z축 180° 회전
  const rw = (x, y, z) => V3(RB[0] + x, RB[1] + y, RB[2] + z);                     // 재료 자리 (인쇄 배치 좌표 → 화면 좌표)
  const RAW = {                                                                    // 뒷줄: 본체 · 홀더 · 핸들 (STL 그대로) / 앞줄 A: 배터리팩 · 건전지 · 마이크로비트 / 앞줄 B: 고무줄 · 나사 — 서로 겹치지 않게 간격을 넉넉히
    body: { p: V3(...RB), q: rawQ }, holder: { p: V3(...RB), q: rawQ }, hL: { p: V3(...RB), q: rawQ }, hR: { p: V3(...RB), q: rawQ },
    pack: { p: rw(-100, -82, 15), q: qz90f }, c1: { p: rw(-36, -76, 5), q: qz90 }, c2: { p: rw(-36, -90, 5), q: qz90 },
    band: { p: rw(-100, -132, 1), q: qz90 }, mb: { p: rw(34, -82, 1.8), q: flipQ },
    scr: [0, 1, 2, 3, 4, 5].map(i => ({ p: rw(-34 + i * 13, -132, 5), q: rawQ })),
  };
  /* 고무줄 (홀더 안쪽 좌표) — 선생님 그림: 고무줄을 «세워서» 홀더 양 끝벽 아래쪽 가운데의 가는 틈(두 날개 사이)에 끼운다. 양쪽에 틈이 있어서 벌려 양쪽에 끼운다.
     걸기 = 틈 높이(z≈3)에 양 끝을 꽂고 가운데는 위로 아치(arch) · 걷어 올리기 = 위·옆으로 · 고정 = 팩 바깥면 위(z≈15.9)로 지나가게 */
  const BAND_C = [-89.6, 3.85], BAND_ANG = 0, BAND_HY = 36.2, BAND_W = 1.4;
  const BAND = { hook: { dx: 0, z: 3, arch: 12 }, up: { dx: 18, z: 36, arch: 10 }, fix: { dx: 0, z: 3, arch: 12.9 } };

  const G = new THREE.Group(); G.visible = false; scene.add(G);                    // 조종기 전체 (뒤집기용)
  const R = new THREE.Group(); G.add(R);
  const P = {};
  let labs = [], alive = false, follow = true, loopOn = false;

  /* ---------- 모델 만들기 ---------- */
  function stl(key, color) {
    const bin = atob(window.CTRL_STL[key]), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(u.buffer), 3)); g.computeVertexNormals();
    const grp = new THREE.Group(), m = new THREE.Mesh(g, mat(color, { roughness: .6 }));
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, 35), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .25 })); l.raycast = () => { };
    grp.add(m, l); return grp;
  }
  const cylY = (r, len, color, x = 0, y = 0, z = 0, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat(color)); m.position.set(x, y, z); return m; };
  function bandGeo(w, hy, r, arch) {                                               // 창을 지나 긴 방향으로 늘어난 고무줄 (가늘고 긴 타원) — arch 만큼 가운데가 위로 솟는다
    const pts = [], n = 56; for (let i = 0; i < n; i++) { const th = 2 * Math.PI * i / n; pts.push(new THREE.Vector3(w * Math.sin(th), hy * Math.cos(th), (arch || 0) * Math.sin(th) * Math.sin(th))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 140, r, 8, true);
  }
  function buildPack() {                                                           // AAA 2개 배터리팩 — 24×62×15 · 바깥면(스위치 쪽)이 z=0, 몸은 +z 쪽 · 슬라이드 뚜껑은 스위치 반대쪽 면(z=15) · 선은 +y 끝
    const W = 24, L = 62, H = 15, K = 0x1c1d22, g = new THREE.Group();
    g.add(box(W, L, 2, K, 0, 0, 1));                                               // 바깥 바닥 (스위치가 있는 쪽)
    [-1, 1].forEach(s => g.add(box(1.2, L, H, K, s * (W / 2 - .6), 0, H / 2)));
    [-1, 1].forEach(s => g.add(box(W, 8.7, H, K, 0, s * (L / 2 - 4.35), H / 2)));
    g.add(box(1, 44.6, 11, 0x2a2b31, 0, 0, 7.5));                                  // 건전지 칸 사이 칸막이
    g.add(box(10, 3, 1.2, 0xc9ccd4, 0, 22.9, 8)); g.add(box(10, 3, 1.2, 0xc9ccd4, 0, -22.9, 8));   // 접점
    const lid = new THREE.Group(); lid.add(box(21.6, 44.4, 1.4, 0x2a2c33, 0, 0, 14.3));   // 슬라이드 뚜껑 — 스위치 반대쪽 면
    g.add(lid);
    { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#1c1d22'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#9a9ca6'; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OFF', 64, 66); x.fillText('ON', 196, 66);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); pl.rotation.y = Math.PI; pl.position.set(0, L / 2 - 10, -.06); g.add(pl); }   // 바깥면의 OFF · ON 글자 (사진의 빨간 상자 자리)
    g.add(box(11, 2.2, .6, 0x0e0e12, 0, L / 2 - 5, -.3));                          // 손잡이가 다니는 홈
    const sw = box(3.2, 5, 2.4, 0x0b0b0e, 4.5, L / 2 - 5, -1.5); g.add(sw);       // 손잡이 (OFF 쪽 +x ↔ ON 쪽 -x 로 민다)
    g.userData = { W, L, H, sw, lid }; return g;
  }
  const buildJst = () => { const g = new THREE.Group(); g.add(box(9, 6, 6, 0xf4f4f0)); g.add(box(3, 2.4, 3, 0xd8b04a, -1.8, 0, 3.2)); g.add(box(3, 2.4, 3, 0xd8b04a, 1.8, 0, 3.2)); return g; };
  const wireM = [new THREE.Mesh(new THREE.BufferGeometry(), mat(0xd62d2d)), new THREE.Mesh(new THREE.BufferGeometry(), mat(0x151515))];

  function build() {
    if (P.body) return;
    P.body = stl('body', 0xf1f1ee); P.holder = stl('holder', 0xf1f1ee); P.hL = stl('handleL', 0xf1f1ee); P.hR = stl('handleR', 0xf1f1ee);
    P.band = new THREE.Mesh(bandGeo(BAND_W, BAND_HY, .9, 0), mat(0xf2c500)); P.band.userData.arch = 0; P.band.rotation.z = BAND_ANG;
    P.pack = buildPack(); P.jst = buildJst();
    P.c1 = new THREE.Group(); P.c2 = new THREE.Group();
    [[P.c1, 0x1f77d0], [P.c2, 0x2da84f]].forEach(([c, col]) => { c.add(cylY(5, 44.5, col)); c.add(cylY(2, 1.2, 0xd9dce3, 0, 22.8, 0)); c.add(cylY(5.05, 3, 0x222222, 0, -21, 0)); });
    P.mb = makeMicrobit(); P.mb.add(box(8, 6, 4, 0xf4f4f0, -17, 12, 2.6));          // 뒷면 왼쪽 위의 배터리 소켓
    P.scr = []; for (let i = 0; i < 6; i++) { const sc = makeScrew(); sc.traverse(m => { if (m.isMesh) m.material.color.setHex(0xc9cad0); }); P.scr.push(sc); }      // 10mm 나사 — 연한 회색
    P.usb = new THREE.Group(); P.usb.add(box(13, 10, 6, 0x9aa1b3, 0, -26, 0)); P.usb.add(box(7.4, 4, 2.4, 0xd3d5db, 0, -19.5, 0)); P.usb.add(box(3, 40, 3, 0x222831, 0, -52, 0));      // USB 선: 몸통 · micro-B(5핀) 금속 머리 · 선
    Object.values(P).forEach(o => { if (Array.isArray(o)) o.forEach(x => R.add(x)); else R.add(o); });
    R.add(wireM[0], wireM[1]);
  }
  const vis = (names, on) => names.forEach(n => { const o = P[n]; if (Array.isArray(o)) o.forEach(x => x.visible = on); else if (o) o.visible = on; });
  const setPose = (o, ps) => { o.position.copy(ps.p); o.quaternion.copy(ps.q); };
  function clearLabs() { labs.forEach(l => { (l.parent || R).remove(l); if (typeof window.disposeTree === 'function') window.disposeTree(l); }); labs = []; }      // 글자 그림도 GPU 에서 지운다 (공통검토 #141)
  function lab(txt, color, v, sc) { const s = (txt.length > 5 ? textSpriteWide : textSprite)(txt, color || '#ffd166', sc || 26); s.position.copy(v); R.add(s); labs.push(s); return s; }
  const labW = (txt, color, v, sc) => { G.updateMatrixWorld(true); return lab(txt, color, R.worldToLocal(v.clone()), sc); };   // 세계 좌표로 글자 달기
  const flipped = () => G.rotation.x > 1.5;
  const wA = (x, y, z) => flipped() ? wF(x, y, z) : wU(x, y, z);                   // 지금 뒤집힌 상태에 맞는 세계 좌표

  function setFlip(k) { G.rotation.set(Math.PI * k, 0, 0); G.position.set(0, 0, PZ); G.updateMatrixWorld(true); }
  const flipAnim = (a, b, ms, my) => tween(ms, k => { const e = ease(k); G.rotation.x = Math.PI * (a + (b - a) * e); G.position.z = PZ + 34 * Math.sin(Math.PI * e); G.updateMatrixWorld(true); }, my).then(ok => { if (ok) setFlip(b); return ok; });

  function reset() {
    build(); clearLabs(); follow = true; setFlip(0);
    [P.band, P.c1, P.c2, P.jst, P.pack, P.mb, P.body, P.holder, P.hL, P.hR, ...P.scr].forEach(o => { if (o.parent !== R) R.add(o); });
    vis(['body', 'holder', 'hL', 'hR', 'band', 'pack', 'jst', 'c1', 'c2', 'mb', 'scr', 'usb'], false); wireM.forEach(w => w.visible = false);
    ['body', 'holder', 'hL', 'hR', 'pack', 'c1', 'c2', 'band', 'mb'].forEach(k => setPose(P[k], RAW[k])); P.scr.forEach((s, i) => setPose(s, RAW.scr[i]));
    P.band.scale.set(1, 1, 1); P.band.rotation.set(0, 0, BAND_ANG); bandShape(0);
    const u = P.pack.userData; u.sw.position.x = 4.5; u.lid.position.set(0, 0, 0);
    G.updateMatrixWorld(true); jstSnap(); updateWire();
    try { ctShowLed('blank'); } catch (_) { }      // 조종 탭에서 켠 번호가 설명서 마이크로비트에 남던 것 (공통검토 #140)
  }
  const PACK_JST = V3(5, 43, 7);                                                   // 팩 기준(로컬)으로 선이 늘어진 곳 — 소켓이 팩 끝에 매달려 있는 모습
  function jstSnap() { G.updateMatrixWorld(true); P.jst.position.copy(R.worldToLocal(P.pack.localToWorld(PACK_JST.clone()))); P.jst.quaternion.copy(P.pack.quaternion); }

  /* ---------- 선 (배터리팩 → 소켓) : 관련 부품이 움직였을 때만 다시 그린다 ---------- */
  let wireSig = '';
  function wireKey() {
    const p = P.pack, j = P.jst, q = G.quaternion, f = v => Math.round(v * 1e4);
    return [f(p.position.x), f(p.position.y), f(p.position.z), f(p.quaternion.x), f(p.quaternion.y), f(p.quaternion.z), f(p.quaternion.w),
      f(j.position.x), f(j.position.y), f(j.position.z), f(j.quaternion.x), f(j.quaternion.y), f(j.quaternion.z), f(j.quaternion.w),
      f(q.x), f(q.y), f(q.z), f(q.w)].join(',');
  }
  function updateWire() {
    if (!P.pack || !P.pack.visible || !P.jst.visible) { wireM.forEach(w => w.visible = false); wireSig = ''; return; }
    const sig = wireKey();
    if (sig === wireSig && wireM[0].visible) return;
    wireSig = sig;
    G.updateMatrixWorld(true);
    const W = (o, v) => R.worldToLocal(o.localToWorld(v.clone()));
    [[-1, 0], [1, 1]].forEach(([s, i]) => {
      const p0 = W(P.pack, V3(s * 2.2, 31, 7)), p1 = W(P.jst, V3(s * 1.8, -3, 0)), up = Math.min(16, 5 + p0.distanceTo(p1) * .25), mid = p0.clone().lerp(p1, .5); mid.add(R.worldToLocal(V3(0, 0, up)).sub(R.worldToLocal(V3(0, 0, 0))));
      const o0 = W(P.pack, V3(s * 2.2, 38, 7)), o1 = W(P.jst, V3(s * 1.8, -9, 0));
      const c = new THREE.CatmullRomCurve3([p0, o0, mid, o1, p1]);
      const old = wireM[i].geometry; wireM[i].geometry = new THREE.TubeGeometry(c, 30, .75, 6, false); old.dispose(); wireM[i].visible = true;
    });
  }
  function loop() { if (!alive) { loopOn = false; return; } if (follow && P.jst) jstSnap(); updateWire(); requestAnimationFrame(loop); }

  /* ---------- 움직임 도구 ---------- */
  const lerp3 = (a, b, k) => a.clone().lerp(b, k);
  async function slide(list, ms, my, inst, arc) {                                  // list: [{o, p?, q?}]  (R 안의 자리로)
    const from = list.map(i => ({ p: i.o.position.clone(), q: i.o.quaternion.clone() }));
    if (inst) { list.forEach(i => { if (i.p) i.o.position.copy(i.p); if (i.q) i.o.quaternion.copy(i.q); }); return true; }
    return tween(ms, k => { const e = ease(k); list.forEach((i, n) => { if (i.p) { i.o.position.lerpVectors(from[n].p, i.p, e); if (arc) i.o.position.z += arc * Math.sin(Math.PI * e); } if (i.q) i.o.quaternion.slerpQuaternions(from[n].q, i.q, e); }); }, my);
  }
  const W = async (ms, my) => { await wait2(ms); return my === manAnim; };      // 기다린 뒤 단계가 바뀌었으면 false — 그 뒤 라벨·나사를 건드리지 않게 (공통검토 #21)
  const cam = (t, d, dir, ms) => focus(t, d, dir || ISO, ms || 800);
  async function dropScrews(idx, my, inst, gap) {                                  // 나사를 하나씩 위에서 아래로 돌리며 꽂는다
    for (const n of idx) {
      if (!inst && my !== manAnim) return false; const s = P.scr[n], h = HOME.scr[n]; s.visible = true;
      if (inst) { setPose(s, h); continue; }
      const up = V3(0, 0, flipped() ? -28 : 28); s.quaternion.copy(h.q); s.position.copy(h.p).add(up);
      if (!await tween(700, k => { const e = ease(k); s.position.copy(h.p).addScaledVector(up, 1 - e); s.quaternion.copy(h.q).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), (1 - e) * 9)); }, my)) return false;
      s.quaternion.copy(h.q); await wait2(gap || 150); if (my !== manAnim) return false;
    }
    return true;
  }
  const bandShape = a => { if (Math.abs((P.band.userData.arch || 0) - a) < .05) return; const old = P.band.geometry; P.band.geometry = bandGeo(BAND_W, BAND_HY, .9, a); P.band.userData.arch = a; old.dispose(); };
  const bandSet = (m, t) => { P.holder.updateMatrixWorld(true); P.band.position.set(BAND_C[0] + m.dx, BAND_C[1], m.z); bandShape(m.arch || 0); };
  const bandOnHolder = m => { if (P.band.parent !== P.holder) P.holder.add(P.band); P.band.rotation.set(0, 0, BAND_ANG); bandSet(m); P.band.visible = true; };
  const bandTween = (a, b, ms, my) => tween(ms, k => { const e = ease(k); P.band.position.set(BAND_C[0] + a.dx + (b.dx - a.dx) * e, BAND_C[1], a.z + (b.z - a.z) * e); bandShape((a.arch || 0) + ((b.arch || 0) - (a.arch || 0)) * e); }, my);
  const hoverPack = () => ({ p: HOME.pack.p.clone().add(V3(0, 0, -50)), q: new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI).multiply(HOME.pack.q) });   // 건전지를 넣을 때: 뚜껑 면이 위로 (스위치 면은 아래) — 뒤집은 모습에서 «위» = 모델링 좌표의 -z
  const cellPos = n => V3(n === 1 ? -5.3 : 5.3, 0, 8);

  /* ---------- 단계 장면 (이전 단계는 «끝난 모양» 으로 바로, 지금 단계만 움직인다) ---------- */
  const STEP = {};
  STEP.code = async (inst, my) => {                                                // 조종기 코드 넣기 — 마이크로비트를 USB 로
    vis(['mb', 'usb'], true); P.mb.position.set(0, 0, 4); P.mb.quaternion.copy(flipQ); P.usb.position.set(0, -2, 4); P.usb.quaternion.identity();
    lab('조종기용 마이크로비트', '#ffd166', V3(0, 40, 12), 34); lab('USB 로 컴퓨터에 연결', '#9fd4ff', V3(0, -78, 12), 30); cam(V3(0, -32, PZ), 190, V3(0, -.35, 1), 700);
  };
  STEP.sep = async (inst, my) => {                                                 // 마이크로비트 분리 — micro USB(5핀) 머리가 마이크로비트 위쪽 가운데 단자에서 빠진다
    vis(['mb', 'usb'], true); P.mb.position.set(0, 0, 4); P.mb.quaternion.copy(flipQ); P.usb.quaternion.identity(); P.usb.position.set(0, -2, 4);
    lab('조종기 코드가 들어간 마이크로비트', '#ffd166', V3(0, 40, 12), 36); cam(V3(0, -38, PZ), 235, V3(0, -.35, 1), 700);
    if (inst) { P.usb.position.set(0, -32, 4); return; }
    if (!await W(900, my)) return; const l = lab('USB 선을 뽑아요', '#9fd4ff', V3(0, -40, 12), 30);
    if (!await tween(1600, k => { P.usb.position.y = -2 - 30 * ease(k); }, my)) return;
  };
  const ALL = ['body', 'holder', 'hL', 'hR', 'band', 'pack', 'jst', 'c1', 'c2', 'mb', 'scr'];
  STEP.mat = async (inst, my) => {                                                 // 재료 늘어놓기
    vis(ALL, true); jstSnap();
    const at = rw;
    [['본체', -47, 4, 14], ['배터리 홀더', -89.5, 4, 22], ['핸들 R', -2.8, -14.5, 90], ['핸들 L', -2.8, 22.5, 90]].forEach(([t, x, y, z]) => lab(t, '#ffd166', at(x, y, z), 28));
    lab('배터리팩', '#ffd166', at(-100, -106, 6), 26); lab('건전지×2', '#ffd166', at(-36, -108, 6), 26); lab('마이크로비트', '#ffd166', at(34, -108, 6), 26); lab('고무줄', '#ffd166', at(-100, -150, 6), 24); lab('10mm 나사×6', '#ffd166', at(-2, -150, 6), 26);
    cam(V3(5, -40, 0), 640, V3(-.1, -.8, .95), inst ? 10 : 900);
  };
  STEP.band = async (inst, my) => {                                                // 홀더(열린 쪽 위)에 고무줄을 벌려 홈 두 곳에 끼우기
    setFlip(1); vis(['holder', 'band'], true); setPose(P.holder, HOME.holder); bandOnHolder(BAND.hook);
    if (inst) return;
    P.band.scale.set(1, .6, 1); bandSet({ dx: 34, z: 54, arch: 22 }); cam(wF(66, -3, 4), 300, ISO, 900); labW('고무줄을 세워서 벌려 양쪽 틈에 끼워요', '#ffd166', wF(66, -3, -34), 26);
    if (!await W(500, my)) return;
    if (!await tween(1700, k => { const e = ease(k); P.band.position.set(BAND_C[0] + 34 * (1 - e), BAND_C[1], BAND.hook.z + (54 - BAND.hook.z) * (1 - e)); P.band.scale.set(1, .6 + .4 * e, 1); bandShape(22 + (BAND.hook.arch - 22) * e); }, my)) return;
    P.band.scale.set(1, 1, 1);
  };
  STEP.join = async (inst, my) => {                                                // 고무줄 건 홀더를 뒤집고, 본체를 위에서 얹은 뒤, 나사 ① 를 위에서 아래로
    vis(['holder', 'band'], true); setPose(P.holder, HOME.holder); bandOnHolder(BAND.hook);
    if (inst) { setFlip(0); vis(['body'], true); setPose(P.body, HOME.body); if (!await dropScrews(SCR1, my, true)) return; return; }
    P.body.visible = false;                                                         // 홀더를 뒤집는 동안에는 본체를 보여 주지 않는다
    cam(wU(66, -3, 20), 330, ISO, 800);
    labW('홀더를 뒤집어요 (양쪽 날개가 위로)', '#ffd166', wF(66, -3, -46), 26); if (!await W(600, my)) return;
    if (!await flipAnim(1, 0, 1600, my)) return; clearLabs();
    setPose(P.body, { p: HOME.body.p.clone().add(V3(0, 0, 46)), q: HOME.body.q }); P.body.visible = true;     // 본체가 위에서 내려온다 (마이크로비트 홈이 위)
    labW('본체를 얹어요 (마이크로비트 홈이 위)', '#ffd166', wU(66, -3, 82), 26);
    if (!await slide([{ o: P.body, p: HOME.body.p, q: HOME.body.q }], 1300, my, false)) return; clearLabs();
    labW('나사 ① 위에서 아래로', '#ffd166', wU(58, -3, 52), 28); if (!await dropScrews(SCR1, my, false, 250)) return;
  };
  STEP.handles = async (inst, my) => {                                             // 핸들 L·R 끼우기 — 처음부터 끼울 자세로 나온다 (세워진 모습은 보여 주지 않는다)
    const mid = k => ({ p: HOME[k].p.clone().add(k === 'hR' ? V3(0, -55, 14) : V3(0, 55, 14)), q: HOME[k].q });
    if (inst) { setPose(P.hR, HOME.hR); setPose(P.hL, HOME.hL); vis(['hR', 'hL'], true); return; }
    setPose(P.hR, mid('hR')); setPose(P.hL, mid('hL')); vis(['hR', 'hL'], true);
    cam(V3(0, 0, PZ), 420, V3(-.2, -.9, .6), 900); if (!await W(300, my)) return;
    if (!await slide([{ o: P.hR, p: HOME.hR.p, q: HOME.hR.q }, { o: P.hL, p: HOME.hL.p, q: HOME.hL.q }], 1400, my, false, 14)) return;
    labW('핸들을 나사 구멍에 맞춰 꾹', '#ffd166', wU(66, -3, 70), 28);
  };
  STEP.screws23 = async (inst, my) => {                                            // 나사 ②·③ 를 한꺼번에 (바깥 구멍 2개 + 안쪽 줄 반대쪽 2개) — 위에서 아래로
    if (!inst) { cam(V3(0, 0, PZ), 300, V3(-.3, -.6, .9), 900); if (!await W(300, my)) return; labW('나사 ②·③ 위에서 아래로', '#ffd166', wU(66, -3, 62), 28); }
    if (!await dropScrews(SCR2, my, inst, 220)) return; if (!await dropScrews(SCR3, my, inst, 220)) return;
  };
  STEP.bandUp = async (inst, my) => {                                              // 뒤집어서 고무줄 걷어 올리기
    if (inst) { setFlip(1); bandSet(BAND.up); return; }
    clearLabs(); cam(wF(66, -3, 6), 330, V3(-.3, -.7, .8), 800);
    labW('조종기를 뒤집어요', '#ffd166', wU(66, -3, 88), 30); if (!await W(500, my)) return;
    if (!await flipAnim(0, 1, 1700, my)) return; clearLabs();
    if (!await W(400, my)) return;
    labW('고무줄을 위로 걷어 올려요', '#ffd166', wF(66, -3, -40), 28);
    if (!await bandTween(BAND.hook, BAND.up, 1100, my)) return;
  };
  STEP.cells = async (inst, my) => {                                               // 건전지 넣고 뚜껑 닫기 (팩의 뚜껑 쪽이 위)
    vis(['pack', 'jst', 'c1', 'c2'], true); const hv = hoverPack(), u = P.pack.userData;
    P.pack.add(P.c1); P.pack.add(P.c2); P.c1.quaternion.identity(); P.c2.quaternion.copy(qz180);
    if (inst) { setPose(P.pack, hv); P.c1.position.copy(cellPos(1)); P.c2.position.copy(cellPos(2)); u.lid.position.set(0, 0, 0); return; }
    u.lid.position.set(0, -50, 0); P.c1.position.copy(cellPos(1)).add(V3(0, 0, 32)); P.c2.position.copy(cellPos(2)).add(V3(0, 0, 32));
    setPose(P.pack, { p: hv.p.clone().add(V3(80, 0, 0)), q: hv.q }); cam(wF(66, -3, -10), 300, V3(-.3, -.8, .75), 900);
    if (!await slide([{ o: P.pack, p: hv.p, q: hv.q }], 1100, my, false)) return;
    labW('뚜껑(스위치 반대쪽 면)을 밀어 열고 건전지를 넣어요', '#ffd166', wF(66, -3, -66), 24); if (!await W(500, my)) return;
    if (!await tween(800, k => { const e = ease(k); P.c1.position.z = 8 + 32 * (1 - e); }, my)) return;
    if (!await tween(800, k => { const e = ease(k); P.c2.position.z = 8 + 32 * (1 - e); }, my)) return;
    labW('+ − 방향 맞추기!', '#ff9a9a', wF(66, 30, -50), 26); if (!await W(700, my)) return;
    clearLabs(); labW('뚜껑을 닫아요', '#ffd166', wF(66, -3, -66), 26);
    if (!await tween(900, k => { u.lid.position.y = -50 * (1 - ease(k)); }, my)) return;
  };
  STEP.insert = async (inst, my) => {                                              // 팩을 홀더에 끼우고 고무줄 내리기
    const hm = HOME.pack;
    if (inst) { setPose(P.pack, hm); bandSet(BAND.fix); return; }
    clearLabs(); cam(wF(66, -3, 4), 300, V3(-.3, -.7, .8), 900); if (!await W(400, my)) return;
    const h0 = P.pack.position.clone(), q0 = P.pack.quaternion.clone();
    labW('스위치 쪽이 위로 오게 팩을 뒤집어요', '#ffd166', wF(66, -3, -78), 26); if (!await W(700, my)) return;
    if (!await tween(2000, k => { const e = ease(k); P.pack.position.lerpVectors(h0, hm.p, e); P.pack.quaternion.slerpQuaternions(q0, hm.q, e); }, my)) return;
    clearLabs(); labW('팩을 홀더에 끼워요 (스위치가 바깥)', '#ffd166', wF(66, -3, -34), 26); if (!await W(500, my)) return; clearLabs();
    labW('고무줄을 내려 팩이 빠지지 않게 고정', '#9fd4ff', wF(66, -3, -34), 24);
    if (!await bandTween(BAND.up, BAND.fix, 1100, my)) return;
  };
  STEP.mb = async (inst, my) => {                                                  // 스위치 켜기 · 뒤집기 · 소켓 꽂기 · 마이크로비트를 홈에 끼우기
    const sw = P.pack.userData.sw, mbH = HOME.mb;      // 마이크로비트는 손에 들 때 보인다 — 처음부터 보이면 3.5초 공중에 떠 있다가 순간이동했다 (공통검토 #140)
    const hov = { p: mbH.p.clone().add(V3(0, 0, 44)), q: mbH.q };
    const jstSocket = () => { G.updateMatrixWorld(true); return R.worldToLocal(P.mb.localToWorld(V3(-17, 12, 2.6 + 4.2))); };
    const jstQ = mbH.q.clone().multiply(flipQ);                                    // 흰 소켓의 핀(+z)이 마이크로비트 소켓(-z 쪽)을 향하도록 X축 180° 회전
    if (inst) { vis(['mb'], true); sw.position.x = -4.5; follow = false; setFlip(0); setPose(P.mb, mbH); P.jst.position.copy(jstSocket()); P.jst.quaternion.copy(jstQ); return; }
    cam(wF(66, 20, -10), 300, V3(-.3, -.9, .6), 900); labW('스위치를 ON 으로 밀어요', '#7CFC9a', wF(66, 24, -22), 26);
    if (!await tween(900, k => { sw.position.x = 4.5 - 9 * ease(k); }, my)) return; if (!await W(800, my)) return; clearLabs();
    labW('조종기를 뒤집어요', '#ffd166', wF(66, -3, -60), 30);
    if (!await flipAnim(1, 0, 1800, my)) return; clearLabs();
    cam(wU(70, -3, 30), 300, V3(-.3, -.75, .85), 900); setPose(P.mb, hov); vis(['mb'], true);
    labW('소켓을 마이크로비트 뒷면 왼쪽 위에 꽂아요', '#ffd166', wU(68, -3, 86), 26);
    follow = false; const j0 = P.jst.position.clone(), jq0 = P.jst.quaternion.clone();
    G.updateMatrixWorld(true); const via1 = R.worldToLocal(wU(84, 12, 12)), via2 = R.worldToLocal(wU(84, 0, 50)), end = jstSocket();
    if (!await tween(2000, k => { const e = ease(k), a = e < .34 ? lerp3(j0, via1, e / .34) : e < .67 ? lerp3(via1, via2, (e - .34) / .33) : lerp3(via2, end, (e - .67) / .33); P.jst.position.copy(a); P.jst.quaternion.slerpQuaternions(jq0, jstQ, e); }, my)) return;
    clearLabs(); labW('마이크로비트를 본체 홈에 끼워요', '#ffd166', wU(68, -3, 86), 26);
    if (!await tween(1200, k => { P.mb.position.lerpVectors(hov.p, mbH.p, ease(k)); P.jst.position.copy(jstSocket()); }, my)) return;
    clearLabs(); labW('완성!', '#7CFC9a', wU(68, -3, 76), 36);
  };

  /* ---------- 바깥에서 쓰는 입구 ---------- */
  const ORDER = ['band', 'join', 'handles', 'screws23', 'bandUp', 'cells', 'insert', 'mb'];
  const API = {
    run(S, my) {
      build(); alive = true; G.visible = true; if (!loopOn) { loopOn = true; requestAnimationFrame(loop); }
      reset();
      const id = S.cs || 'mat';
      (async () => {
        if (id === 'code' || id === 'sep' || id === 'mat') { await STEP[id](false, my); return; }
        const k = ORDER.indexOf(id); for (let i = 0; i < k; i++) { await STEP[ORDER[i]](true, my); clearLabs(); } if (my !== manAnim) return;
        if (id === 'band') cam(wF(66, -3, 4), 300, ISO, 10);
        await STEP[id](false, my);
      })();
    },
    hide() { alive = false; G.visible = false; clearLabs(); if (P.pack) setFlip(0); },
    asm: ASM, screwAsm: SCREW_ASM,
  };

  /* ==========================================================================
     개발자 모드 — 조종기 조립 상태를 직접 맞춰 보는 도구 (로봇 «조립 상태 주고받기» 와 같은 방식)
     1) «조종기 부품 불러오기» → 본체·홀더·핸들 L·R(STL), 마이크로비트, 배터리팩, 나사 6개가 «조립 모습» 으로 로봇 오른쪽 옆에 놓인다 (x +360)
     2) 이동·회전 도구로 어긋난 곳을 고친다 (조종기만 보기 로 로봇을 숨기면 편하다)
     3) «조종기 상태 복사» → 클로드 대화창에 붙여 넣기. 좌표는 모델링 파일 좌표 그대로(x 만 +360 옮긴 값을 뺀 값)
     4) 클로드가 준 상태를 «조종기 상태 넣기» 로 불러올 수 있다
     ========================================================================== */
  const X0 = 360, CPFX = '조종기';
  const DEFS = [['조본', 'body', [52, 110, 9]], ['조홀', 'holder', [29, 77.5, 15.5]], ['조L', 'handleL', [39.3, 32.6, 84]], ['조R', 'handleR', [39.3, 32.6, 84]]];
  if (typeof PARTS !== 'undefined' && typeof stlKeys !== 'undefined') DEFS.forEach(([id, key, size]) => {
    if (stlKeys.some(k => k.key === 'P_' + id)) return;
    const pp = { id, size, tris: 0, count: 1, vol: 0, origin: [[0, 0, 0]], data: window.CTRL_STL[key] };
    PARTS.push(pp); stlKeys.push({ key: 'P_' + id, p: pp, i: PARTS.length - 1 });
  });
  const cItems = () => items.filter(i => i.name.indexOf(CPFX) === 0);
  function cClear() { cItems().forEach(i => { try { removeItem(i); } catch (_) { } }); }
  const eulDeg = Rm => { const m = new THREE.Matrix4().set(Rm[0][0], Rm[0][1], Rm[0][2], 0, Rm[1][0], Rm[1][1], Rm[1][2], 0, Rm[2][0], Rm[2][1], Rm[2][2], 0, 0, 0, 0, 1), e = new THREE.Euler().setFromRotationMatrix(m, 'XYZ'); return [e.x, e.y, e.z].map(v => Math.round(v * 180 / Math.PI * 100) / 100); };
  const cAddA = (t, name, Rm, tr, dims) => addItem(t, { name: CPFX + ' ' + name, p: [tr[0] + X0, tr[1], tr[2]], r: eulDeg(Rm), dims });
  function cLoad() {
    cClear();
    cAddA('P_조본', '본체', ASM.body.R, ASM.body.t); cAddA('P_조홀', '배터리 홀더', ASM.holder.R, ASM.holder.t); cAddA('P_조L', '핸들 L', ASM.hL.R, ASM.hL.t); cAddA('P_조R', '핸들 R', ASM.hR.R, ASM.hR.t);
    cAddA('HW_MB', '마이크로비트', ASM.mb.R, ASM.mb.t);
    cAddA('HW_BAT', '배터리팩', ASM.pack.R, [ASM.pack.t[0], ASM.pack.t[1], ASM.pack.t[2] + 7.5], { w: 24, d: 62, h: 15 });      // 상자 가운데 기준
    const nm = i => SCR1.includes(i) ? '나사 ①' : SCR2.includes(i) ? '나사 ②' : '나사 ③';
    SCREW_ASM.forEach((t, i) => cAddA('HW_SCREW', nm(i) + ' (' + (i + 1) + ')', I3, t));
    refresh(); if (typeof applyLook === 'function') applyLook(); cOnlyApply();
    focus(V3(X0 + 64, -3, 22), 330, V3(-.2, -.9, .7), 900); toast('조립 모습으로 불러왔어요 — 어긋난 곳이 있으면 이동·회전으로 고쳐서 «조종기 상태 복사» 해 주세요');
  }
  let only = false;
  function cOnlyApply() { items.forEach(it => { it.obj.visible = !only || it.name.indexOf(CPFX) === 0; }); wireG.visible = !only; const b = document.getElementById('bCtrlOnly'); if (b) { b.classList.toggle('on', only); b.textContent = only ? '🎮 로봇도 보기' : '🎮 조종기만 보기'; } }
  function cState() { return serialize().filter(a => a.n.indexOf(CPFX) === 0).map(a => ({ t: a.t, n: a.n, p: [a.p[0] - X0, a.p[1], a.p[2]], r: a.r, d: a.d })); }
  async function cCopy() {
    const arr = cState(); if (!arr.length) { toast('먼저 «조종기 부품 불러오기» 를 눌러 주세요'); return; }
    const txt = '조종기 조립 상태 ' + JSON.stringify(arr);
    try { await navigator.clipboard.writeText(txt); toast('조종기 상태를 복사했어요 (' + arr.length + '개) — 클로드 대화창에 붙여 넣어 주세요'); } catch (_) { window.prompt('아래 글을 모두 복사해 클로드 대화창에 붙여 넣어 주세요', txt); }
  }
  function cPaste() {
    const t = window.prompt('클로드가 준 «조종기 조립 상태» 글을 붙여 넣으세요'); if (!t) return;
    let arr; try { arr = JSON.parse(t.slice(t.indexOf('['))); } catch (_) { toast('글을 읽지 못했어요 — [ 로 시작하는 목록이어야 해요'); return; }
    const n3 = v => Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && isFinite(x));      // 지우기 «전에» 모두 맞는지 본다 — [{}] 를 넣으면 부품을 다 지운 뒤 멈췄다 (공통검토 #145)
    if (!Array.isArray(arr) || !arr.length || !arr.every(a => a && typeof a.t === 'string' && (typeof knownKey !== 'function' || knownKey(a.t)) && typeof a.n === 'string' && a.n.indexOf(CPFX) === 0 && n3(a.p) && (a.r == null || n3(a.r)))) { toast('조종기 상태 글이 아니에요 — 지금 부품은 그대로 두었어요'); return; }
    cClear(); arr.forEach(a => addItem(a.t, { name: a.n, p: [a.p[0] + X0, a.p[1], a.p[2]], r: a.r, dims: a.d }));
    refresh(); if (typeof applyLook === 'function') applyLook(); cOnlyApply(); toast('조종기 상태를 불러왔어요 (' + arr.length + '개)');
  }
  (function addDevButtons() {
    const clr = document.getElementById('bClear'); if (!clr || !clr.parentNode) return; const grp = clr.parentNode;
    const mk = (id, txt, tip, fn, cls) => { const b = document.createElement('button'); b.id = id; b.textContent = txt; b.title = tip; if (cls) b.className = cls; b.onclick = fn; grp.appendChild(b); };
    mk('bCtrlLoad', '🎮 조종기 부품 불러오기', '조종기 부품(STL 4개·마이크로비트·배터리팩·나사 6개)을 조립된 모습으로 로봇 옆에 놓아요 (나사 구멍이 겹치는 자리 기준)', cLoad, 'pri');
    mk('bCtrlOnly', '🎮 조종기만 보기', '로봇을 숨기고 조종기 부품만 보여요', () => { only = !only; cOnlyApply(); });
    mk('bCtrlCopy', '🎮 조종기 상태 복사', '조종기 부품의 지금 자리를 글로 복사해요 (클로드에게 붙여 넣기)', cCopy);
    mk('bCtrlPaste', '🎮 조종기 상태 넣기', '클로드가 준 조종기 상태 글을 붙여 넣어 불러와요', cPaste);
  })();
  (function restoreSavedCtrlParts() {                                              // 이 파일이 늦게 불려 초기 restore() 에서 빠진 저장본의 P_조 계열(및 조종기 부품)을 다시 붙인다
    if (typeof items === 'undefined' || typeof addItem !== 'function') return;
    try {
      const raw = WorkStorage.getItem('robot_assembly_v3'); if (!raw) return;
      const saved = JSON.parse(raw); if (!Array.isArray(saved) || !saved.length) return;
      const isPJo = a => a && typeof a.t === 'string' && a.t.indexOf('P_조') === 0;
      if (!saved.some(isPJo) || items.some(i => i.key && i.key.indexOf('P_조') === 0)) return;
      const hasCtrl = items.some(i => i.name.indexOf(CPFX) === 0);
      const n3 = v => Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && isFinite(x));
      let added = 0;
      saved.forEach(a => {
        if (!a || typeof a.t !== 'string') return;
        const pick = hasCtrl ? isPJo(a) : (isPJo(a) || (typeof a.n === 'string' && a.n.indexOf(CPFX) === 0));
        if (!pick || (typeof knownKey === 'function' && !knownKey(a.t))) return;
        if (!n3(a.p) || (a.r != null && !n3(a.r))) return;
        addItem(a.t, { name: a.n, p: a.p, r: a.r, hidden: !!a.h, dims: a.d }); added++;
      });
      if (added) { if (typeof refresh === 'function') refresh(); if (typeof applyLook === 'function') applyLook(); }
    } catch (_) { }
  })();

  /* ==========================================================================
     🎮 조종 탭 — 3D 로 보는 조종기 (버튼 누름 · 기울임 · LED)
     · 완성된 조종기(본체·홀더·핸들·마이크로비트·배터리팩·나사)를 로봇 앞쪽(-x)에 떨어뜨려 놓고,
       A·B 버튼이 눌리고, 조종기가 기울고, 5×5 LED 에 번호·화살표·글자가 뜨는 모습을 보여 준다.
     · 사용자(조종기를 든 사람)는 -x 쪽에서 +x 를 바라본다: 마이크로비트 위쪽 = +x, 왼쪽 = +y, 오른쪽 = -y.
       → 마이크로비트 모델에서 로컬 x=+17 버튼이 사용자 왼쪽 = «A», x=-17 버튼이 오른쪽 = «B» (makeMicrobit 의 userData.ui)
     · 위로(앞으로) 기울이기 = 위쪽(+x) 모서리가 내려감 = G 를 y축으로 +각도. 오른쪽 기울이기 = 오른쪽(-y) 모서리가 내려감 = G 를 x축으로 +각도.
     ========================================================================== */
  const CT = { x: -330, y: 0, sc: 1.5, tok: 0, st: { a: 0, b: 0, tx: 0, ty: 0 }, lit: null };
  const FONT = {
    '0': ['.###.', '#...#', '#...#', '#...#', '.###.'], '1': ['..#..', '.##..', '..#..', '..#..', '.###.'], '2': ['.###.', '#...#', '..##.', '.#...', '#####'],
    '3': ['####.', '....#', '.###.', '....#', '####.'], '4': ['#..#.', '#..#.', '#####', '...#.', '...#.'], '5': ['#####', '#....', '####.', '....#', '####.'],
    '6': ['.###.', '#....', '####.', '#...#', '.###.'], '7': ['#####', '....#', '...#.', '..#..', '..#..'], '8': ['.###.', '#...#', '.###.', '#...#', '.###.'], '9': ['.###.', '#...#', '.####', '....#', '.###.'],
    '10': ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.###'],
    A: ['.###.', '#...#', '#####', '#...#', '#...#'], B: ['####.', '#...#', '####.', '#...#', '####.'], C: ['.####', '#....', '#....', '#....', '.####'], D: ['####.', '#...#', '#...#', '#...#', '####.'],
    E: ['#####', '#....', '####.', '#....', '#####'], F: ['#####', '#....', '####.', '#....', '#....'], G: ['.####', '#....', '#..##', '#...#', '.###.'],
    N: ['..#..', '.###.', '#.#.#', '..#..', '..#..'], S: ['..#..', '..#..', '#.#.#', '.###.', '..#..'], W: ['..#..', '.#...', '#####', '.#...', '..#..'], E_: ['..#..', '...#.', '#####', '...#.', '..#..'],
    NW: ['#####', '##...', '#.#..', '#..#.', '#...#'], NE: ['#####', '...##', '..#.#', '.#..#', '#...#'], SW: ['#...#', '.#..#', '..#.#', '...##', '#####'], SE: ['#...#', '#..#.', '#.#..', '##...', '#####'],
    ok: ['.....', '....#', '...#.', '#.#..', '.#...'], play: ['..#..', '..##.', '..###', '..##.', '..#..'], blank: ['.....', '.....', '.....', '.....', '.....'],
  };
  function ctGlyph(spec) {                                   // 'num:17' · 'let:A' · 'arr:NE' · 'ok' · 'play' · 'dots:3' · 'blank' → 5줄 글자
    const [k, v] = String(spec || 'blank').split(':');
    if (k === 'num') {                                       // 로봇·조종기 LED 의 번호 표시 방식: 0~9 숫자, 10 은 «10», 11~26 은 점(왼쪽 줄=십의 자리 · 오른쪽 두 줄=일의 자리)
      const n = +v; if (n <= 10) return FONT[String(n)];
      const g = FONT.blank.map(r => r.split('')), t = Math.floor(n / 10), o = n % 10;
      for (let i = 0; i < t; i++) g[i][0] = '#'; for (let i = 0; i < o; i++) g[i % 5][Math.floor(i / 5) + 3] = '#'; return g.map(r => r.join(''));
    }
    if (k === 'let') return FONT[v]; if (k === 'arr') return FONT[v === 'E' ? 'E_' : v];
    if (k === 'dots') { const g = FONT.blank.map(r => r.split('')); for (let i = 0; i < Math.min(+v, 5); i++) g[2][i] = '#'; return g.map(r => r.join('')); }   // B 연타 횟수 점
    return FONT[k] || FONT.blank;
  }
  function ctShowLed(spec) {
    const ui = P.mb && P.mb.userData.ui; if (!ui) return; const rows = ctGlyph(spec); CT.lit = spec;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {                       // 사용자가 보는 칸(c: 왼쪽=0, r: 위=0) → 모델 LED (로컬 x 는 사용자 왼쪽으로 늘어남)
      const m = ui.leds[(4 - c) * 5 + (4 - r)], on = rows[r][c] === '#';
      m.material.color.setHex(on ? 0xff3b3b : 0x3a0c0c); m.material.emissive.setHex(on ? 0xff1a1a : 0x000000); m.material.emissiveIntensity = on ? 1.1 : 0;
    }
  }
  function ctApply() {                                       // 버튼 눌림 · 기울기를 모델에 적용
    const ui = P.mb && P.mb.userData.ui; if (!ui) return; const s = CT.st;
    [[ui.bxp, s.a], [ui.bxn, s.b]].forEach(([m, on]) => { m.position.z = -1.8 + (on ? 1.1 : 0); m.material.color.setHex(on ? 0xffd54a : 0xcccccc); m.material.emissive.setHex(on ? 0xffa000 : 0x000000); });
    const th = 24 * Math.PI / 180; G.rotation.set(th * s.tx, th * s.ty, 0); G.updateMatrixWorld(true);      // tx: 오른쪽(+)/왼쪽(−) · ty: 위로(+)/뒤로(−)
  }
  function ctPlace() { G.scale.setScalar(CT.sc); G.position.set(CT.x, CT.y, PZ * CT.sc + 14); G.updateMatrixWorld(true); }
  const ctLook = ms => focus(V3(CT.x * 0.25, 0, 8), 900, V3(-.8, -.1, .6), ms || 900);      // 조종기 뒤(사용자 자리)에서 앞쪽의 로봇을 바라본다 — 조종기가 로봇과 겹치지 않게 떨어뜨려 놓는다
  function ctShow() {
    build(); alive = true; G.visible = true; if (!loopOn) { loopOn = true; requestAnimationFrame(loop); }
    reset(); CT.tok++; CT.st = { a: 0, b: 0, tx: 0, ty: 0 };
    ['body', 'holder', 'hL', 'hR', 'pack', 'mb'].forEach(k => { setPose(P[k], HOME[k]); P[k].visible = true; }); P.scr.forEach((s, i) => { setPose(s, HOME.scr[i]); s.visible = true; });
    P.jst.visible = false; wireM.forEach(w => w.visible = false);
    ctPlace(); ctApply(); ctShowLed('blank'); ctLook(900);
  }
  function ctHide() { CT.tok++; G.scale.setScalar(1); G.position.set(0, 0, PZ); G.rotation.set(0, 0, 0); G.updateMatrixWorld(true); if (P.mb) { CT.st = { a: 0, b: 0, tx: 0, ty: 0 }; try { ctApply(); } catch (_) { } } try { ctShowLed('blank'); } catch (_) { } G.visible = false; alive = false; clearLabs(); }      // LED 도 끈다 (공통검토 #140)
  function ctTween(ms, fn, tok) { return new Promise(res => { const t0 = performance.now(); (function f(now) { if (tok !== CT.tok) return res(false); const k = Math.min(1, (now - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(f); else res(true); })(t0); }); }
  const ctWait = (ms, tok) => new Promise(res => setTimeout(() => res(tok === CT.tok), ms));
  async function ctPlay(steps, onLabel) {                    // steps: [{a,b,tx,ty,led,ms,hold,label}] — 앞 단계에서 다음 단계로 부드럽게 기울고, 버튼·LED 는 바로 바뀐다
    const tok = ++CT.tok;
    for (const s of steps) {
      if (tok !== CT.tok) return false;
      if (s.label && onLabel) onLabel(s.label);
      CT.st.a = s.a ? 1 : 0; CT.st.b = s.b ? 1 : 0; if (s.led != null) ctShowLed(s.led);
      const f0 = { tx: CT.st.tx, ty: CT.st.ty }, f1 = { tx: s.tx != null ? s.tx : f0.tx, ty: s.ty != null ? s.ty : f0.ty };
      if (!await ctTween(s.ms || 350, k => { const e = k * k * (3 - 2 * k); CT.st.tx = f0.tx + (f1.tx - f0.tx) * e; CT.st.ty = f0.ty + (f1.ty - f0.ty) * e; ctApply(); }, tok)) return false;
      if (s.hold && !await ctWait(s.hold, tok)) return false;
    }
    return tok === CT.tok;
  }
  API.control = {
    hit(x,y) {
      if (!G.visible || !alive) return false;
      const box = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera({ x:2*(x-box.left)/box.width-1, y:1-2*(y-box.top)/box.height },camera);
      return ray.intersectObject(G,true).some(({object})=>{
        for(let node=object;node;node=node.parent) if(!node.visible)return false;
        return true;
      });
    },
    /* 화면 좌표(x,y)가 조종기의 A 버튼 · B 버튼 · 몸통 중 어디인지 알려 준다 ('A' · 'B' · 'body' · null). 버튼은 작아서 주변 몇 픽셀까지 버튼으로 친다 */
    buttons() {
      if (!G.visible || !alive || !P.mb || !P.mb.userData.ui) return null;
      const ui = P.mb.userData.ui, box = renderer.domElement.getBoundingClientRect(), out = {};
      for (const [n, mesh] of [['A', ui.bxp], ['B', ui.bxn]]) { const v = new THREE.Vector3(); mesh.getWorldPosition(v); v.project(camera); out[n] = { x: box.left + (v.x + 1) / 2 * box.width, y: box.top + (1 - v.y) / 2 * box.height }; }
      return out;
    },
    part(x,y,buttonsOnly) {
      if (!G.visible || !alive || !P.mb) return null;
      const ui = P.mb.userData.ui, box = renderer.domElement.getBoundingClientRect();
      if (ui) {
        let best = null, bd = 30;
        for (const [name, m] of [['A', ui.bxp], ['B', ui.bxn]]) {
          if (!m) continue; const v = new THREE.Vector3(); m.getWorldPosition(v); v.project(camera); if (v.z >= 1) continue;
          const d = Math.hypot(x - (box.left + (v.x + 1) / 2 * box.width), y - (box.top + (1 - v.y) / 2 * box.height));
          if (d < bd) { bd = d; best = name; }
        }
        if (best) return best;
      }
      return buttonsOnly ? null : (API.control.hit(x, y) ? 'body' : null);
    },
    show: ctShow, hide: ctHide, play: ctPlay, stop() { CT.tok++; CT.st.a = 0; CT.st.b = 0; CT.st.tx = 0; CT.st.ty = 0; try { ctApply(); } catch (_) { } }, led: ctShowLed, look: ctLook, glyph: ctGlyph,
    set(st) { Object.assign(CT.st, st); ctApply(); }, rest(ms) { return ctPlay([{ a: 0, b: 0, tx: 0, ty: 0, ms: ms || 250 }]); },
  };

  window.CtrlAsm = API;
})();
