/* ==========================================================================
   🎬 여러 대 공연 방법 보기 (🎭 공연 탭) — 3D 단계별 애니메이션
   · 실제 로봇·조종기(USB)에는 아무 명령도 보내지 않고 화면 그림만 움직인다
   · 1번 로봇 = 현재 3D 로봇(items), 2·3번 = 같은 모델 복제(끝나면 제거)
   · 조종기 = window.CtrlAsm.control (없으면 단순 상자 모델로 대체)
   ========================================================================== */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const btn = $('mGuideBtn');
  const main = $('main');
  if (!btn || !main) return;

  /* ---------- HUD · 진행 표시 스타일 ---------- */
  const style = document.createElement('style');
  style.textContent = `
#sgHud{display:none;position:absolute;left:50%;top:calc(var(--barB,56px) + 8px);transform:translateX(-50%);z-index:26;padding:7px 16px;border-radius:20px;background:#101626ee;border:1px solid #4f9cff;color:#fff;font-weight:700;font-size:15px;line-height:1.45;pointer-events:none;max-width:min(86%,calc(100% - 160px));text-align:center;word-break:keep-all;box-shadow:0 4px 16px #0008}
#sgProg{display:none;position:absolute;right:12px;top:calc(var(--barB,56px) + 8px);z-index:27;padding:5px 11px;border-radius:16px;background:#101626ee;border:1px solid #4f9cff;color:#ffd166;font-weight:800;font-size:13px;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px #0008}
body.sg-active #main > :not(#cv):not(#bar):not(#sgHud):not(#sgProg),
body.sg-active #pouchBox,
body.sg-active #shTl,
body.sg-active #playBar,
body.sg-active #galWin,
body.sg-active #msnCard{display:none!important}
@media (max-width:1150px),(max-height:660px){
  #sgHud{top:calc(var(--barB,56px) + 40px);max-width:calc(100% - 20px);font-size:13px;padding:6px 12px}
  #sgProg{right:10px;top:calc(var(--barB,56px) + 8px);font-size:12px;padding:4px 9px}
}
`;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.id = 'sgHud';
  hud.setAttribute('role', 'status');
  hud.setAttribute('aria-live', 'polite');
  const prog = document.createElement('div');
  prog.id = 'sgProg';
  main.append(hud, prog);

  const isPlain = () => !!(window.RobotIdentity && typeof window.RobotIdentity.plain === 'function' && window.RobotIdentity.plain());
  const say = (text, stepIdx, total) => {
    hud.textContent = text || '';
    hud.style.display = text ? 'block' : 'none';
    if (text && stepIdx != null && total) {
      prog.textContent = (stepIdx + 1) + ' / ' + total;
      prog.style.display = 'block';
    } else if (!text) {
      prog.style.display = 'none';
    }
  };

  /* ---------- 유틸 ---------- */
  const has3D = () => typeof THREE !== 'undefined' && typeof scene !== 'undefined' && typeof camera !== 'undefined' && typeof orbit !== 'undefined';
  const CA = () => (window.CtrlAsm && window.CtrlAsm.control) || null;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = k => 1 - Math.pow(1 - k, 3);
  const clamp01 = k => Math.max(0, Math.min(1, k));
  const zero12 = () => new Array(12).fill(0);

  function getTeamNo() {
    const el = $('mTeam');
    if (el && el.value !== '' && Number.isFinite(Number(el.value))) {
      return Math.max(0, Math.min(50, Math.floor(Number(el.value))));
    }
    if (window.TeamNo && typeof window.TeamNo.get === 'function') {
      const n = window.TeamNo.get();
      if (Number.isFinite(n)) return Math.max(0, Math.min(50, Math.floor(n)));
    }
    return 1;
  }

  /* ---------- 5×5 LED 글리프 (CtrlAsm 없어도 동작) ---------- */
  const FALLBACK_FONT = {
    '0': ['.###.', '#...#', '#...#', '#...#', '.###.'],
    '1': ['..#..', '.##..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '..##.', '.#...', '#####'],
    '3': ['####.', '....#', '.###.', '....#', '####.'],
    '4': ['#..#.', '#..#.', '#####', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '....#', '####.'],
    '6': ['.###.', '#....', '####.', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '..#..'],
    '8': ['.###.', '#...#', '.###.', '#...#', '.###.'],
    '9': ['.###.', '#...#', '.####', '....#', '.###.'],
    '10': ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.###'],
    ok: ['.....', '....#', '...#.', '#.#..', '.#...'],
    play: ['..#..', '..##.', '..###', '..##.', '..#..'],
    stop: ['.....', '.###.', '.###.', '.###.', '.....'],
    blank: ['.....', '.....', '.....', '.....', '.....'],
  };

  function getGlyph(spec) {
    const c = CA();
    if (c && typeof c.glyph === 'function' && spec !== 'stop') {
      try {
        const g = c.glyph(spec);
        if (Array.isArray(g) && g.length === 5) return g;
      } catch (_) { }
    }
    const [k, v] = String(spec || 'blank').split(':');
    if (k === 'num') {
      const n = Math.max(0, Math.min(50, Math.floor(Number(v) || 0)));
      if (n <= 10) return FALLBACK_FONT[String(n)];
      const rows = FALLBACK_FONT.blank.map(r => r.split(''));
      const t = Math.floor(n / 10), o = n % 10;
      for (let i = 0; i < Math.min(t, 5); i++) rows[i][0] = '#';
      for (let i = 0; i < o; i++) rows[i % 5][Math.floor(i / 5) + 3] = '#';
      return rows.map(r => r.join(''));
    }
    return FALLBACK_FONT[k] || FALLBACK_FONT.blank;
  }

  /* ---------- 3D 오브젝트 생성 도우미 ---------- */
  function stdMat(color, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.08 }, extra || {}));
  }
  function mkBox(w, d, h, color, x, y, z, extra) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), stdMat(color, extra));
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }

  function makeBadge(text, color, bg, sc) {
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    ctx.font = 'bold 46px "Malgun Gothic", sans-serif';
    const w = Math.max(96, Math.ceil(ctx.measureText(text).width) + 48);
    const h = 92;
    cv.width = w;
    cv.height = h;
    ctx.fillStyle = bg || 'rgba(15, 22, 38, 0.92)';
    const r = 20;
    ctx.beginPath();
    ctx.moveTo(r + 4, 4);
    ctx.lineTo(w - r - 4, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, r + 4);
    ctx.lineTo(w - 4, h - r - 4);
    ctx.quadraticCurveTo(w - 4, h - 4, w - r - 4, h - 4);
    ctx.lineTo(r + 4, h - 4);
    ctx.quadraticCurveTo(4, h - 4, 4, h - r - 4);
    ctx.lineTo(4, r + 4);
    ctx.quadraticCurveTo(4, 4, r + 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = color || '#ffd166';
    ctx.stroke();
    ctx.fillStyle = color || '#ffd166';
    ctx.font = 'bold 46px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const scale = sc || 32;
    sp.scale.set(scale * (w / 96), scale * (h / 96), 1);
    sp.renderOrder = 30;
    return sp;
  }

  function makeNoteSprite(ch, color) {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.font = 'bold 88px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.fillText(ch, 64, 68);
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(36, 36, 1);
    sp.renderOrder = 31;
    return sp;
  }

  /* 마이크로비트(기존 makeMicrobit 우선 사용, 없으면 단순 판으로 대체) */
  function makeGuideMB() {
    if (typeof makeMicrobit === 'function') {
      const mb = makeMicrobit();
      setMbLed(mb, 'blank');
      return mb;
    }
    const g = new THREE.Group();
    g.add(mkBox(52, 42, 2.2, 0x206844));
    g.add(mkBox(52, 5, 0.4, 0xd7b45a, 0, -18.5, 1.2));
    g.add(mkBox(52, 5, 0.4, 0xd7b45a, 0, -18.5, -1.2));
    const bxn = mkBox(6, 6, 2, 0xcccccc, -17, 3, -1.8);
    const bxp = mkBox(6, 6, 2, 0xcccccc, 17, 3, -1.8);
    g.add(bxn, bxp);
    g.add(mkBox(15, 15, 0.3, 0x111114, 0, 6, -1.2));
    const leds = [];
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const l = mkBox(1.6, 1.6, 0.4, 0x3a0c0c, -4.8 + i * 2.4, 6 - 4.8 + j * 2.4, -1.35);
        leds.push(l);
        g.add(l);
      }
    }
    g.userData.ui = { bxn, bxp, leds };
    return g;
  }

  function setMbLed(mb, spec) {
    const ui = mb && mb.userData && mb.userData.ui;
    if (!ui || !ui.leds || ui.leds.length < 25) return;
    const rows = getGlyph(spec);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const m = ui.leds[(4 - c) * 5 + (4 - r)];
        if (!m || !m.material) continue;
        const on = rows[r][c] === '#';
        m.material.color.setHex(on ? 0xff3b3b : 0x3a0c0c);
        if (m.material.emissive) {
          m.material.emissive.setHex(on ? 0xff1a1a : 0x000000);
          m.material.emissiveIntensity = on ? 1.2 : 0;
        }
      }
    }
  }

  function setMbBtn(mb, aOn, bOn) {
    const ui = mb && mb.userData && mb.userData.ui;
    if (!ui) return;
    [[ui.bxp, aOn], [ui.bxn, bOn]].forEach(([m, on]) => {
      if (!m) return;
      m.position.z = -1.8 + (on ? 1.1 : 0);
      if (m.material) {
        m.material.color.setHex(on ? 0xffd54a : 0xcccccc);
        if (m.material.emissive) {
          m.material.emissive.setHex(on ? 0xffa000 : 0x000000);
          m.material.emissiveIntensity = on ? 0.9 : 0;
        }
      }
    });
  }

  /* 노트북 컴퓨터 */
  function makeLaptop() {
    const g = new THREE.Group();
    g.add(mkBox(115, 160, 7, 0x394356, 0, 0, 3.5));
    g.add(mkBox(80, 128, 1.2, 0x1e2533, -6, 0, 7.4)); // 키보드
    g.add(mkBox(22, 36, 0.8, 0x2b354a, -40, 0, 7.2)); // 터치패드
    // USB 포트 표시
    g.add(mkBox(6, 12, 4, 0x9aa4b5, -18, -81, 4.5));
    // 화면 뚜껑
    const lid = new THREE.Group();
    lid.position.set(54, 0, 7);
    lid.rotation.y = -0.28;
    lid.add(mkBox(5, 160, 102, 0x2b3344, 0, 0, 51));
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 160;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#131d32';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1f2b45';
    ctx.fillRect(0, 0, 74, 160);
    ctx.fillStyle = '#4f9cff';
    ctx.fillRect(8, 14, 58, 14);
    ctx.fillStyle = '#3ecf8e';
    ctx.fillRect(8, 36, 46, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(8, 54, 52, 10);
    ctx.fillStyle = '#253554';
    ctx.fillRect(84, 108, 162, 42);
    ctx.fillStyle = '#5aa9e6';
    ctx.fillRect(92, 118, 52, 18);
    ctx.fillStyle = '#e88aa8';
    ctx.fillRect(150, 118, 44, 18);
    ctx.fillStyle = '#7bc86c';
    ctx.fillRect(200, 118, 38, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('🎭 공연 스튜디오', 88, 48);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(148, 92),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })
    );
    scr.rotation.y = -Math.PI / 2;
    scr.rotation.z = -Math.PI / 2;
    scr.position.set(-2.8, 0, 51);
    lid.add(scr);
    g.add(lid);
    return g;
  }

  /* 건전지 묶음 */
  function makeBatteries() {
    const g = new THREE.Group();
    const cols = [0x2e86de, 0x26a65b, 0xe67e22, 0x2e86de];
    cols.forEach((col, i) => {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 46, 18), stdMat(col));
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 3, 14), stdMat(0xdce2eb));
      tip.position.y = 24.5;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(7.1, 7.1, 7, 18), stdMat(0x22252c));
      cap.position.y = -19.5;
      b.add(body, tip, cap);
      b.position.set((i - 1.5) * 18, 0, 7);
      g.add(b);
    });
    return g;
  }

  /* 폴백 조종기 (CtrlAsm 없을 때) */
  function makeFallbackController() {
    const g = new THREE.Group();
    g.add(mkBox(76, 128, 16, 0xedf0f5, 0, 0, 8));
    g.add(mkBox(36, 46, 18, 0xdfe4ec, -14, -76, 8));
    g.add(mkBox(36, 46, 18, 0xdfe4ec, -14, 76, 8));
    const mb = makeGuideMB();
    mb.position.set(0, 0, 18);
    mb.rotation.set(Math.PI, 0, Math.PI / 2);
    g.add(mb);
    g.userData.mb = mb;
    return g;
  }

  /* USB 선 (튜브 + 끝 플러그 + 데이터 구슬) */
  function makeUsbCable() {
    const g = new THREE.Group();
    const wireMat = stdMat(0x202736, { roughness: 0.4 });
    const wireMesh = new THREE.Mesh(new THREE.BufferGeometry(), wireMat);
    const plug = new THREE.Group();
    plug.add(mkBox(10, 15, 7, 0x9aa4b5, 0, 0, 0));
    plug.add(mkBox(7, 6, 3, 0xdce2eb, 0, 9.5, 0));
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x5ef0ff })
    );
    dot.visible = false;
    g.add(wireMesh, plug, dot);
    let lastCurve = null;

    function update(pStart, pEnd, frac) {
      const f = clamp01(frac == null ? 1 : frac);
      const mid = pStart.clone().lerp(pEnd, 0.5);
      mid.z = Math.max(pStart.z, pEnd.z) + 42;
      const curEnd = pStart.clone().lerp(pEnd, f);
      const curMid = pStart.clone().lerp(mid, Math.max(0.2, f));
      const curve = new THREE.CatmullRomCurve3([pStart.clone(), curMid, curEnd]);
      lastCurve = curve;
      const old = wireMesh.geometry;
      wireMesh.geometry = new THREE.TubeGeometry(curve, 24, 2.6, 8, false);
      if (old) old.dispose();
      plug.position.copy(curEnd);
      const tan = curve.getTangent(1);
      if (tan.lengthSq() > 1e-6) {
        plug.quaternion.setFromUnitVectors(v3(0, 1, 0), tan.normalize());
      }
      g.visible = f > 0.01;
    }

    function setDot(t) {
      if (!lastCurve || t < 0 || t > 1) {
        dot.visible = false;
        return;
      }
      dot.visible = true;
      dot.position.copy(lastCurve.getPoint(clamp01(t)));
    }

    g.userData = { update, setDot };
    return g;
  }

  /* 3D 진행 막대 */
  function makeProgressBar() {
    const g = new THREE.Group();
    const W = 74;
    const bg = new THREE.Mesh(
      new THREE.BoxGeometry(8, W + 6, 14),
      new THREE.MeshBasicMaterial({ color: 0x101828 })
    );
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(6, W + 10, 18),
      new THREE.MeshBasicMaterial({ color: 0x4f9cff, wireframe: false, transparent: true, opacity: 0.45 })
    );
    const fillGeo = new THREE.BoxGeometry(10, W, 10);
    fillGeo.translate(0, -W / 2, 0); // +Y(화면 왼쪽)에서 -Y(화면 오른쪽)으로 차오르게
    const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0x3ecf8e }));
    fill.position.set(0, W / 2, 0);
    fill.scale.y = 0.001;
    g.add(border, bg, fill);
    g.userData.set = k => {
      fill.scale.y = Math.max(0.001, clamp01(k));
    };
    return g;
  }

  /* 전파 동그라미 링 */
  function makeWaveRing() {
    const geo = new THREE.TorusGeometry(28, 3.2, 10, 44);
    const mat = new THREE.MeshBasicMaterial({ color: 0x5ef0ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return mesh;
  }

  /* ---------- 메모리 해제 (공유 지오메트리·재질 보호) ---------- */
  function disposeOwned(root) {
    if (!root) return;
    root.traverse(obj => {
      if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
        try { obj.geometry.dispose(); } catch (_) { }
      }
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      mats.forEach(m => {
        if (!m) return;
        if (m.map) { try { m.map.dispose(); } catch (_) { } }
        try { m.dispose(); } catch (_) { }
      });
    });
  }

  /* ---------- 가이드 상태 ---------- */
  const BOT_Y = [0, -240, -480]; // 1번(원본), 2번(복제), 3번(복제) — -X에서 볼 때 왼→가운데→오른쪽
  const CTRL_POS = v3(-215, -525, 20); // 로봇 줄 앞 오른쪽, 로봇 1대 크기
  const CTRL_SCALE = 0.92;
  const LAPTOP_WIDE_POS = v3(-155, 165, 0);
  const LAPTOP_WIDE_ROT_Z = -0.35;
  const DEFAULT_BTN_TEXT = btn.textContent;

  let running = false;
  let runTok = 0;
  let ctx3d = null; // 현재 실행 중인 3D 리소스·복원 정보

  function wait(ms, tok) {
    return new Promise(res => setTimeout(() => res(tok === runTok), ms));
  }

  function tween(ms, fn, tok) {
    return new Promise(res => {
      const t0 = performance.now();
      (function step(now) {
        if (tok !== runTok) return res(false);
        const k = clamp01((now - t0) / Math.max(1, ms));
        fn(k);
        if (k < 1) requestAnimationFrame(step);
        else res(true);
      })(t0);
    });
  }

  function camTo(target, dist, dir, ms) {
    if (!has3D()) return;
    const t = target.clone();
    const d = (dir || v3(-0.82, -0.12, 0.56)).clone().normalize();
    if (typeof focus === 'function') {
      focus(t, dist, d, ms || 700);
    } else {
      camera.position.copy(t).addScaledVector(d, dist);
      orbit.target.copy(t);
      orbit.update();
    }
  }

  /* 보이는 오브젝트·점·Box3들을 모아 경계 상자(Box3)를 확장 */
  function expandVisibleBox(box, obj) {
    if (!obj) return;
    if (obj.isVector3) { box.expandByPoint(obj); return; }
    if (obj.isBox3) { if (!obj.isEmpty()) box.union(obj); return; }
    if (!obj.visible) return;
    obj.updateMatrixWorld(true);
    if (obj.isSprite) {
      const p = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld);
      const sx = Math.abs(obj.scale.x) * 0.5;
      const sy = Math.abs(obj.scale.y) * 0.5;
      const r = Math.max(sx, sy);
      box.expandByPoint(v3(p.x - r, p.y - r, p.z - sy));
      box.expandByPoint(v3(p.x + r, p.y + r, p.z + sy));
      return;
    }
    if (obj.isMesh && obj.geometry) {
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const gb = obj.geometry.boundingBox;
      if (gb && !gb.isEmpty() && isFinite(gb.min.x) && isFinite(gb.max.x)) {
        const wb = gb.clone().applyMatrix4(obj.matrixWorld);
        if (isFinite(wb.min.x) && isFinite(wb.max.x)) box.union(wb);
      }
    }
    if (obj.children && obj.children.length) {
      for (let i = 0; i < obj.children.length; i++) {
        expandVisibleBox(box, obj.children[i]);
      }
    }
  }

  /* 물체 목록의 Box3가 3D 화면(#main) 안에 여백 15%를 두고 모두 들어오도록 카메라 거리·목표점 계산 */
  function frame(objects, dir, ms) {
    if (!has3D()) return null;
    const list = Array.isArray(objects) ? objects : [objects];
    const box = new THREE.Box3();
    for (let i = 0; i < list.length; i++) {
      expandVisibleBox(box, list[i]);
    }
    if (box.isEmpty()) return null;

    const rect = main.getBoundingClientRect();
    const vw = Math.max(1, rect.width || (typeof cv !== 'undefined' && cv ? cv.clientWidth : 1));
    const vh = Math.max(1, rect.height || (typeof cv !== 'undefined' && cv ? cv.clientHeight : 1));
    const aspect = vw / vh;
    const vFov = ((camera && camera.fov) ? camera.fov : 40) * Math.PI / 180;
    const tanV0 = Math.tan(vFov * 0.5);
    const tanH0 = tanV0 * aspect;

    // 좌·우·상·하 15% 여백 (상단 HUD가 15%보다 내려오면 그만큼 위 여백 확보)
    const margin = 0.15;
    const usableH = 1 - margin * 2;
    const hudBottom = hud.style.display !== 'none'
      ? Math.max(0, hud.getBoundingClientRect().bottom - rect.top)
      : 0;
    const topMargin = Math.max(margin, Math.min(0.32, (hudBottom + 10) / vh));
    const botMargin = margin;
    const usableV = Math.max(0.4, 1 - topMargin - botMargin);
    const ndcCenterY = botMargin - topMargin;

    const d = (dir || v3(-0.82, -0.10, 0.56)).clone().normalize();
    const fwd = d.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, v3(0, 0, 1));
    if (right.lengthSq() < 1e-6) right.set(0, -1, 0);
    else right.normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    const corners = [
      v3(box.min.x, box.min.y, box.min.z), v3(box.min.x, box.min.y, box.max.z),
      v3(box.min.x, box.max.y, box.min.z), v3(box.min.x, box.max.y, box.max.z),
      v3(box.max.x, box.min.y, box.min.z), v3(box.max.x, box.min.y, box.max.z),
      v3(box.max.x, box.max.y, box.min.z), v3(box.max.x, box.max.y, box.max.z),
    ];

    const target = box.getCenter(new THREE.Vector3());
    const tanH = tanH0 * usableH;
    const tanV = tanV0 * usableV;
    let dist = 300;

    for (let iter = 0; iter < 3; iter++) {
      let req = 120;
      for (let i = 0; i < 8; i++) {
        const rel = corners[i].clone().sub(target);
        const u = rel.dot(right);
        const v = rel.dot(up);
        const w = rel.dot(d);
        req = Math.max(req, w + 20, w + Math.abs(u) / tanH, w + Math.abs(v) / tanV);
      }
      dist = req;

      let minNx = Infinity, maxNx = -Infinity, minNy = Infinity, maxNy = -Infinity;
      for (let i = 0; i < 8; i++) {
        const rel = corners[i].clone().sub(target);
        const z = Math.max(10, dist - rel.dot(d));
        const nx = rel.dot(right) / (z * tanH0);
        const ny = rel.dot(up) / (z * tanV0);
        if (nx < minNx) minNx = nx;
        if (nx > maxNx) maxNx = nx;
        if (ny < minNy) minNy = ny;
        if (ny > maxNy) maxNy = ny;
      }
      const errX = (minNx + maxNx) * 0.5;
      const errY = (minNy + maxNy) * 0.5 - ndcCenterY;
      target.addScaledVector(right, errX * dist * tanH0 * 0.85);
      target.addScaledVector(up, errY * dist * tanV0 * 0.85);
    }

    const nyTopLim = Math.max(0.2, 1 - topMargin * 2);
    const nyBotLim = Math.max(0.2, 1 - botMargin * 2);
    let finalDist = 120;
    for (let i = 0; i < 8; i++) {
      const rel = corners[i].clone().sub(target);
      const u = rel.dot(right);
      const v = rel.dot(up);
      const w = rel.dot(d);
      const rH = w + Math.abs(u) / (tanH0 * usableH);
      const rV = v >= 0 ? (w + v / (tanV0 * nyTopLim)) : (w + (-v) / (tanV0 * nyBotLim));
      finalDist = Math.max(finalDist, w + 20, rH, rV);
    }

    camera.clearViewOffset();
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    const ndcMaxY = hudBottom > 0
      ? Math.max(0.1, Math.min(0.85, 1 - (2 * (hudBottom + 10)) / vh))
      : 0.85;
    const ndcMidY = (-0.85 + ndcMaxY) * 0.5;
    const probe = camera.clone();
    probe.up.copy(camera.up);
    probe.clearViewOffset();
    probe.zoom = 1;
    probe.updateProjectionMatrix();

    for (let iter = 0; iter < 5; iter++) {
      probe.position.copy(target).addScaledVector(d, finalDist);
      probe.lookAt(target);
      probe.updateMatrixWorld(true);

      let minNx = Infinity, maxNx = -Infinity, minNy = Infinity, maxNy = -Infinity, behind = false;
      for (let i = 0; i < 8; i++) {
        const p = corners[i].clone().project(probe);
        if (p.z > 1) behind = true;
        if (p.x < minNx) minNx = p.x;
        if (p.x > maxNx) maxNx = p.x;
        if (p.y < minNy) minNy = p.y;
        if (p.y > maxNy) maxNy = p.y;
      }
      if (!behind && minNx >= -0.85 && maxNx <= 0.85 && minNy >= -0.85 && maxNy <= ndcMaxY) break;

      if (!behind) {
        const offX = (minNx + maxNx) * 0.5;
        const offY = (minNy + maxNy) * 0.5 - ndcMidY;
        target.addScaledVector(right, offX * finalDist * tanH0 * 0.85);
        target.addScaledVector(up, offY * finalDist * tanV0 * 0.85);
      }
      finalDist *= 1.1;
    }

    camTo(target, finalDist, d, ms);
    return { target, dist: finalDist, box };
  }

  function bot1Objs() {
    const out = [];
    if (typeof items !== 'undefined' && Array.isArray(items)) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it || !it.obj || !it.obj.visible) continue;
        if (it.name && it.name.indexOf('조종기') === 0) continue;
        if (it.key === 'HW_MB') continue;
        out.push(it.obj);
      }
    }
    if (ctx3d) {
      if (ctx3d.botMbs[0]) out.push(ctx3d.botMbs[0]);
      if (ctx3d.numBadges[0]) out.push(ctx3d.numBadges[0]);
      if (ctx3d.okBadges[0]) out.push(ctx3d.okBadges[0]);
    }
    return out;
  }

  function allBotsObjs() {
    const out = bot1Objs();
    if (ctx3d) {
      ctx3d.clones.forEach(cl => { if (cl && cl.grp) out.push(cl.grp); });
      if (ctx3d.botMbs[1]) out.push(ctx3d.botMbs[1]);
      if (ctx3d.botMbs[2]) out.push(ctx3d.botMbs[2]);
      if (ctx3d.numBadges[1]) out.push(ctx3d.numBadges[1]);
      if (ctx3d.numBadges[2]) out.push(ctx3d.numBadges[2]);
      if (ctx3d.okBadges[1]) out.push(ctx3d.okBadges[1]);
      if (ctx3d.okBadges[2]) out.push(ctx3d.okBadges[2]);
    }
    return out;
  }

  function ctrlObj() {
    if (!ctx3d) return null;
    return ctx3d.ctrlGroup || ctx3d.fallbackCtrl || null;
  }

  function stageAllObjs() {
    const out = allBotsObjs();
    const co = ctrlObj();
    if (co) out.push(co);
    if (ctx3d) {
      if (ctx3d.laptop) out.push(ctx3d.laptop);
      if (ctx3d.tempGroup) out.push(ctx3d.tempGroup);
    }
    return out;
  }

  /* ---------- 로봇 복제본 관리 ---------- */
  function safeClone(obj) {
    const saved = [];
    obj.traverse(n => {
      saved.push([n, n.userData]);
      n.userData = {};
    });
    try {
      return obj.clone(true);
    } finally {
      for (let i = 0; i < saved.length; i++) {
        saved[i][0].userData = saved[i][1];
      }
    }
  }

  function buildClones(cloneRoot) {
    const robots = []; // index 0 = bot2(y=-240), index 1 = bot3(y=-480)
    if (typeof items === 'undefined' || !Array.isArray(items)) return robots;
    const srcItems = items.filter(it =>
      it && it.obj && it.obj.visible &&
      !(it.name && it.name.indexOf('조종기') === 0) &&
      it.key !== 'HW_MB'
    );
    [BOT_Y[1], BOT_Y[2]].forEach(offY => {
      const grp = new THREE.Group();
      grp.position.set(0, offY, 0);
      const pairs = [];
      srcItems.forEach(it => {
        const c = safeClone(it.obj);
        const srcNodes = [];
        it.obj.traverse(n => { srcNodes.push(n); });
        let ni = 0;
        c.traverse(node => {
          const sn = srcNodes[ni++];
          if (sn && sn.userData && sn.userData.label) node.visible = false;
        });
        c.position.copy(it.obj.position);
        c.quaternion.copy(it.obj.quaternion);
        grp.add(c);
        pairs.push({ src: it.obj, dst: c });
      });
      cloneRoot.add(grp);
      robots.push({ grp, pairs });
    });
    return robots;
  }

  function syncClone(cloneInfo) {
    if (!cloneInfo) return;
    for (let i = 0; i < cloneInfo.pairs.length; i++) {
      const p = cloneInfo.pairs[i];
      p.dst.position.copy(p.src.position);
      p.dst.quaternion.copy(p.src.quaternion);
    }
  }

  function syncBotMb(botIdx) {
    if (!ctx3d || !ctx3d.mbItem || !ctx3d.botMbs || !ctx3d.botMbs[botIdx]) return;
    const m = ctx3d.botMbs[botIdx];
    if (!m.visible) return;
    const p = ctx3d.mbItem.obj.position;
    m.position.set(p.x, p.y + BOT_Y[botIdx], p.z);
  }

  function setBotPose(botIdx, D) {
    if (!ctx3d || typeof applyD !== 'function') return;
    if (botIdx === 0) {
      applyD(D);
      syncBotMb(0);
      return;
    }
    const prevD = (typeof curD !== 'undefined' && Array.isArray(curD)) ? curD.slice() : zero12();
    try {
      applyD(D);
      syncClone(ctx3d.clones[botIdx - 1]);
      syncBotMb(botIdx);
    } finally {
      applyD(prevD);
    }
  }

  function setAllBotsPose(D) {
    if (!ctx3d || typeof applyD !== 'function') return;
    applyD(D);
    if (ctx3d.clones) {
      ctx3d.clones.forEach(syncClone);
      [0, 1, 2].forEach(syncBotMb);
    }
  }

  /* ---------- 조종기 제어 (CtrlAsm 우선, 없으면 폴백 상자) ---------- */
  function findCtrlGroup(prevVis) {
    if (!has3D() || !ctx3d) return null;
    const skip = o => !o || !o.isGroup || o === ctx3d.cloneRoot || o === ctx3d.ownedRoot;
    if (prevVis) {
      const newly = scene.children.find(o => !skip(o) && o.visible && !prevVis.has(o));
      if (newly) return newly;
    }
    return scene.children.find(o =>
      !skip(o) && o.visible &&
      Math.abs(o.position.x + 330) < 2 &&
      Math.abs(o.position.y) < 2 &&
      Math.abs(o.scale.x - 1.5) < 0.08
    ) || null;
  }

  function placeCtrl() {
    if (!ctx3d) return;
    if (ctx3d.ctrlGroup) {
      ctx3d.ctrlGroup.scale.setScalar(CTRL_SCALE);
      ctx3d.ctrlGroup.position.copy(CTRL_POS);
      ctx3d.ctrlGroup.rotation.set(0, 0, 0);
      ctx3d.ctrlGroup.updateMatrixWorld(true);
    }
    if (ctx3d.fallbackCtrl) {
      ctx3d.fallbackCtrl.scale.setScalar(0.88);
      ctx3d.fallbackCtrl.position.copy(CTRL_POS);
      ctx3d.fallbackCtrl.rotation.set(0, 0, 0);
      ctx3d.fallbackCtrl.updateMatrixWorld(true);
    }
  }

  function showCtrl(ledSpec) {
    if (!ctx3d) return;
    const c = CA();
    if (c) {
      if (!ctx3d.ctrlVisible) {
        const prevVis = new Set(scene.children.filter(o => o && o.visible));
        try { c.show(); } catch (_) { }
        ctx3d.ctrlUsed = true;
        ctx3d.ctrlVisible = true;
        if (!ctx3d.ctrlGroup) ctx3d.ctrlGroup = findCtrlGroup(prevVis);
      }
      placeCtrl();
      if (ledSpec) { try { c.led(ledSpec); } catch (_) { } }
    } else if (ctx3d.fallbackCtrl) {
      ctx3d.fallbackCtrl.visible = true;
      ctx3d.ctrlVisible = true;
      placeCtrl();
      if (ledSpec) setMbLed(ctx3d.fallbackCtrl.userData.mb, ledSpec);
    }
  }

  function hideCtrl() {
    if (!ctx3d || !ctx3d.ctrlVisible) return;
    const c = CA();
    if (c && ctx3d.ctrlUsed) {
      try { c.stop(); c.hide(); } catch (_) { }
    }
    if (ctx3d.fallbackCtrl) ctx3d.fallbackCtrl.visible = false;
    ctx3d.ctrlVisible = false;
  }

  /* ---------- 3D 장면 준비 · 정리 ---------- */
  function setup3D() {
    if (!has3D()) return null;

    const savedCam = { pos: camera.position.clone(), target: orbit.target.clone() };
    const savedGrid = typeof grid !== 'undefined' ? grid.visible : true;
    const savedArrow = typeof frontArrow !== 'undefined' ? frontArrow.visible : true;

    // 음악 재생·화면 동작·물리 모드 잠시 정지 (실제 로봇에는 명령 보내지 않음)
    const au = $('edAudio');
    if (au && !au.paused) { try { au.pause(); } catch (_) { } }
    if (typeof stopMotion === 'function') { try { stopMotion(); } catch (_) { } }
    const wasPhys = !!(typeof PH !== 'undefined' && PH && PH.on);
    if (wasPhys && typeof phOff === 'function') { try { phOff(true); } catch (_) { } }
    if (typeof ensureRobot === 'function') { try { ensureRobot(); } catch (_) { } }
    if (typeof ensureFlat === 'function') { try { ensureFlat(); } catch (_) { } }

    const savedD = (typeof curD !== 'undefined' && Array.isArray(curD)) ? curD.slice() : zero12();
    const savedItems = (typeof items !== 'undefined' && Array.isArray(items))
      ? items.filter(it => it && it.obj).map(it => ({
        it,
        pos: it.obj.position.clone(),
        quat: it.obj.quaternion.clone(),
        vis: it.obj.visible,
      }))
      : [];

    const cloneRoot = new THREE.Group();
    const ownedRoot = new THREE.Group();
    const ctx = {
      wasPhys, savedCam, savedD, savedGrid, savedArrow, savedItems,
      mbItem: null, savedMbVis: true, mbSlotPos: null, mbSlotQuat: null,
      cloneRoot, ownedRoot, tempGroup: null, clones: [],
      botMbs: [], extraMb: null, numBadges: [], okBadges: [],
      laptop: null, batteries: null, usb: null, progBar: null, waves: [], notes: [], fallbackCtrl: null,
      ctrlGroup: null, ctrlUsed: false, ctrlVisible: false,
    };
    ctx3d = ctx;

    if (typeof applyD === 'function') applyD(zero12());
    if (typeof frontArrow !== 'undefined') frontArrow.visible = false;

    const mbItem = (typeof items !== 'undefined' && Array.isArray(items))
      ? items.find(it => it && it.obj && !(it.name && it.name.indexOf('조종기') === 0) && (it.key === 'HW_MB' || /^Q /.test(it.name || '')))
      : null;
    const savedMbVis = mbItem ? mbItem.obj.visible : true;
    const mbSlotPos = mbItem ? mbItem.obj.position.clone() : v3(-21, 1, 56);
    const mbSlotQuat = mbItem ? mbItem.obj.quaternion.clone() : new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, Math.PI / 2, 0, 'XYZ'));
    ctx.mbItem = mbItem;
    ctx.savedMbVis = savedMbVis;
    ctx.mbSlotPos = mbSlotPos;
    ctx.mbSlotQuat = mbSlotQuat;

    // 1번 원본 로봇의 마이크로비트를 잠깐 숨기고, LED·버튼 제어 가능한 3D 마이크로비트를 3대에 각각 올린다
    if (mbItem) mbItem.obj.visible = false;

    scene.add(cloneRoot, ownedRoot);

    const clones = buildClones(cloneRoot);
    ctx.clones = clones;

    // 로봇 1·2·3용 마이크로비트 + 조종기용(준비물 표시용) 4번째 마이크로비트
    const botMbs = [0, 1, 2].map(i => {
      const m = makeGuideMB();
      m.position.set(mbSlotPos.x, mbSlotPos.y + BOT_Y[i], mbSlotPos.z);
      m.quaternion.copy(mbSlotQuat);
      ownedRoot.add(m);
      return m;
    });
    const extraMb = makeGuideMB();
    extraMb.visible = false;
    ownedRoot.add(extraMb);

    // 로봇 1·2·3 번호 배지
    const numBadges = BOT_Y.map((y, i) => {
      const sp = makeBadge(String(i + 1), '#8fd3ff', 'rgba(18, 28, 52, 0.92)', 24);
      sp.position.set(0, y, mbSlotPos.z + 52);
      ownedRoot.add(sp);
      return sp;
    });

    // 로봇 위 체크(✓) 배지
    const okBadges = BOT_Y.map(y => {
      const sp = makeBadge('✓', '#7CFC9a', 'rgba(18, 52, 34, 0.94)', 26);
      sp.position.set(0, y, mbSlotPos.z + 82);
      sp.visible = false;
      ownedRoot.add(sp);
      return sp;
    });

    // 동적 소품(컴퓨터 · 건전지 · USB 선 · 진행 막대 · 전파 링 · 음표 · 폴백 조종기)
    const laptop = makeLaptop();
    laptop.visible = false;
    ownedRoot.add(laptop);

    const batteries = makeBatteries();
    batteries.visible = false;
    ownedRoot.add(batteries);

    const usb = makeUsbCable();
    usb.visible = false;
    ownedRoot.add(usb);

    const progBar = makeProgressBar();
    progBar.visible = false;
    ownedRoot.add(progBar);

    const waves = [0, 1, 2].map(() => {
      const w = makeWaveRing();
      ownedRoot.add(w);
      return w;
    });

    const notes = [
      ['🎵', '#ffd166'], ['🎶', '#7ce0ff'], ['♪', '#ff9ad5'],
      ['🎵', '#8ff5a5'], ['🎶', '#ffd166'], ['♪', '#b69cff'],
    ].map(([ch, col]) => {
      const n = makeNoteSprite(ch, col);
      n.visible = false;
      ownedRoot.add(n);
      return n;
    });

    let fallbackCtrl = null;
    if (!CA()) {
      fallbackCtrl = makeFallbackController();
      fallbackCtrl.position.copy(CTRL_POS);
      fallbackCtrl.scale.setScalar(0.88);
      fallbackCtrl.visible = false;
      ownedRoot.add(fallbackCtrl);
    }

    // 장면별 임시 스프라이트(번호·라벨) 보관 그룹
    const tempGroup = new THREE.Group();
    ownedRoot.add(tempGroup);

    Object.assign(ctx, {
      tempGroup, botMbs, extraMb, numBadges, okBadges,
      laptop, batteries, usb, progBar, waves, notes, fallbackCtrl,
    });
    return ctx;
  }

  function clearTemp() {
    if (!ctx3d || !ctx3d.tempGroup) return;
    while (ctx3d.tempGroup.children.length) {
      const ch = ctx3d.tempGroup.children[0];
      ctx3d.tempGroup.remove(ch);
      disposeOwned(ch);
    }
  }

  function addTempBadge(text, color, pos, sc) {
    if (!ctx3d) return null;
    const sp = makeBadge(text, color, 'rgba(16, 22, 38, 0.94)', sc || 28);
    sp.position.copy(pos);
    ctx3d.tempGroup.add(sp);
    return sp;
  }

  function resetProps() {
    if (!ctx3d) return;
    clearTemp();
    ctx3d.extraMb.visible = false;
    ctx3d.laptop.visible = false;
    ctx3d.batteries.visible = false;
    ctx3d.usb.visible = false;
    ctx3d.usb.userData.setDot(-1);
    ctx3d.progBar.visible = false;
    ctx3d.waves.forEach(w => { w.visible = false; });
    ctx3d.notes.forEach(n => { n.visible = false; });
  }

  function cleanup(immediate) {
    if (!ctx3d) return;
    const c = ctx3d;
    ctx3d = null;

    if (c.ctrlUsed && CA() && document.body.dataset.mode !== 'ctrl') {
      try { CA().stop(); CA().hide(); } catch (_) { }
    }
    if (c.cloneRoot) scene.remove(c.cloneRoot);
    if (c.ownedRoot) {
      scene.remove(c.ownedRoot);
      disposeOwned(c.ownedRoot);
    }
    if (typeof grid !== 'undefined') grid.visible = c.savedGrid;
    if (typeof frontArrow !== 'undefined') frontArrow.visible = c.savedArrow;
    if (typeof applyD === 'function' && c.savedD) {
      try { applyD(c.savedD); } catch (_) { }
    }
    if (Array.isArray(c.savedItems)) {
      c.savedItems.forEach(s => {
        if (!s || !s.it || !s.it.obj) return;
        s.it.obj.position.copy(s.pos);
        s.it.obj.quaternion.copy(s.quat);
        s.it.obj.visible = s.vis;
        s.it.obj.updateMatrixWorld(true);
      });
    }
    if (c.mbItem && c.mbItem.obj) c.mbItem.obj.visible = c.savedMbVis;
    if (typeof updateWires === 'function' && typeof wState !== 'undefined' && (wState.servo || wState.bat)) {
      try { updateWires(); } catch (_) { }
    }
    if (typeof StudioMatrix !== 'undefined' && typeof StudioMatrix.cancel === 'function') {
      try { StudioMatrix.cancel(); } catch (_) { }
    }
    if (has3D() && c.savedCam) {
      if (immediate) {
        camera.position.copy(c.savedCam.pos);
        orbit.target.copy(c.savedCam.target);
        orbit.update();
      } else {
        const dir = c.savedCam.pos.clone().sub(c.savedCam.target);
        const dist = Math.max(10, dir.length());
        if (typeof focus === 'function') focus(c.savedCam.target, dist, dir, 550);
        else {
          camera.position.copy(c.savedCam.pos);
          orbit.target.copy(c.savedCam.target);
          orbit.update();
        }
      }
    }
    if (c.wasPhys && document.body.dataset.mode === 'show' && typeof phOn === 'function') {
      try { phOn(true).catch(() => { }); } catch (_) { }
    }
  }

  function slotPosOf(i) {
    return v3(ctx3d.mbSlotPos.x, ctx3d.mbSlotPos.y + BOT_Y[i], ctx3d.mbSlotPos.z);
  }
  function usbPortOfLaptop() {
    ctx3d.laptop.updateMatrixWorld(true);
    return ctx3d.laptop.localToWorld(v3(-18, -81, 5));
  }

  /* ---------- 11개 장면(0~10) ---------- */
  function buildScenes() {
    const team = getTeamNo();
    const plain = isPlain();

    return [
      /* 0. 준비물 (3.8초 · 전체 넓은 구도) */
      {
        text: '준비물: 로봇 3대, 마이크로비트 4개(로봇 3 + 조종기 1), USB 선, 건전지예요',
        async run(tok) {
          resetProps();
          setAllBotsPose(zero12());
          ctx3d.okBadges.forEach(b => { b.visible = false; });
          ctx3d.numBadges.forEach(b => { b.visible = true; });
          ctx3d.clones.forEach(cl => { cl.grp.visible = true; });

          // 마이크로비트 4개를 로봇들 앞에 가지런히 놓는다
          const mbTargets = [
            v3(-195, -80, 10),
            v3(-195, -145, 10),
            v3(-195, -210, 10),
            v3(-195, -275, 10),
          ];
          const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, Math.PI / 2, 'XYZ'));
          const all4 = [...ctx3d.botMbs, ctx3d.extraMb];
          all4.forEach((m, i) => {
            m.visible = true;
            m.scale.setScalar(1);
            m.quaternion.copy(flatQ);
            m.position.copy(mbTargets[i]);
            setMbLed(m, 'blank');
            setMbBtn(m, 0, 0);
          });

          ctx3d.laptop.visible = true;
          ctx3d.laptop.scale.setScalar(1);
          ctx3d.laptop.position.copy(LAPTOP_WIDE_POS);
          ctx3d.laptop.rotation.set(0, 0, LAPTOP_WIDE_ROT_Z);

          ctx3d.batteries.visible = true;
          ctx3d.batteries.scale.setScalar(1);
          ctx3d.batteries.position.set(-205, -365, 0);
          ctx3d.batteries.rotation.set(0, 0, 0.15);

          ctx3d.usb.visible = true;
          ctx3d.usb.userData.update(usbPortOfLaptop(), v3(-195, -20, 10), 1);

          showCtrl('blank');

          addTempBadge('컴퓨터', '#7CFC9a', v3(LAPTOP_WIDE_POS.x, LAPTOP_WIDE_POS.y, 128), 24);
          addTempBadge('USB 선', '#cfe0ff', v3(-195, 38, 62), 22);
          addTempBadge('마이크로비트 ×4', '#8fd3ff', v3(-195, -178, 44), 24);
          addTempBadge('건전지', '#ffd166', v3(-205, -365, 38), 22);
          addTempBadge('조종기', '#ffb470', v3(CTRL_POS.x, CTRL_POS.y, CTRL_POS.z + 62), 24);

          frame([...stageAllObjs(), ctx3d.extraMb, ctx3d.batteries, ctx3d.usb], v3(-0.80, -0.08, 0.59), 700);

          const popObjs = [...all4, ctx3d.laptop, ctx3d.batteries];
          const ok = await tween(650, k => {
            const s = 0.25 + 0.75 * ease(k);
            popObjs.forEach(o => o.scale.setScalar(s));
          }, tok);
          if (!ok) return false;
          popObjs.forEach(o => o.scale.setScalar(1));
          return wait(3150, tok);
        },
      },

      /* 1. 공연곡 완성 (3.8초) */
      {
        text: '먼저 공연곡을 완성해요 — «🎵 음악 파일 고르기»로 음악을 넣고 춤 코드를 만든 뒤 «📌 목록에 저장» (또는 맨 위 «💾 저장»)',
        async run(tok) {
          resetProps();
          hideCtrl();
          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.scale.setScalar(1);
            m.position.copy(slotPosOf(i));
            m.quaternion.copy(ctx3d.mbSlotQuat);
            setMbLed(m, 'blank');
          });
          ctx3d.laptop.visible = true;
          ctx3d.laptop.scale.setScalar(1);
          ctx3d.laptop.position.copy(LAPTOP_WIDE_POS);
          ctx3d.laptop.rotation.set(0, 0, LAPTOP_WIDE_ROT_Z);

          const basePos = [
            v3(-40, 95, 55), v3(-10, 45, 70), v3(15, -20, 62),
            v3(-30, -55, 50), v3(10, 15, 85), v3(-55, 130, 75),
          ];
          ctx3d.notes.forEach((n, i) => {
            n.visible = true;
            n.position.copy(basePos[i]);
          });

          frame([...bot1Objs(), ctx3d.laptop, ...ctx3d.notes, v3(-20, 40, 175)], v3(-0.82, -0.22, 0.52), 700);

          const ok = await tween(3800, k => {
            const t = k * Math.PI * 2;
            ctx3d.notes.forEach((n, i) => {
              const phase = (k * 1.4 + i * 0.19) % 1;
              n.position.set(
                basePos[i].x + Math.sin(t + i) * 14,
                basePos[i].y + Math.cos(t * 0.8 + i) * 12,
                basePos[i].z + phase * 95
              );
              n.material.opacity = Math.sin(phase * Math.PI);
            });
            // 리듬에 맞춰 로봇 1이 살짝 들썩
            const bounce = Math.sin(k * Math.PI * 6) * 12;
            setBotPose(0, [bounce * 0.6, bounce, 0, -bounce * 0.6, -bounce, 0, -bounce * 0.6, -bounce, 0, bounce * 0.6, bounce, 0]);
          }, tok);
          if (!ok) return false;
          setBotPose(0, zero12());
          return true;
        },
      },

      /* 2. 번호 정하기 (3.8초 · 전체 넓은 구도 · 조종기는 앞 오른쪽 로봇 1대 크기) */
      {
        text: '📡 번호를 하나 정해요 (⑤ «📡 우리 번호»). 로봇에 넣기 전에 정해야 그 번호가 같이 들어가요',
        async run(tok) {
          resetProps();
          setAllBotsPose(zero12());
          showCtrl('num:' + team);
          ctx3d.laptop.visible = true;
          ctx3d.laptop.scale.setScalar(1);
          ctx3d.laptop.position.copy(LAPTOP_WIDE_POS);
          ctx3d.laptop.rotation.set(0, 0, LAPTOP_WIDE_ROT_Z);
          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.position.copy(slotPosOf(i));
            m.quaternion.copy(ctx3d.mbSlotQuat);
            setMbLed(m, 'num:' + team);
          });

          const badges = [
            addTempBadge('📡 ' + team + '번', '#ffd166', v3(0, BOT_Y[0], ctx3d.mbSlotPos.z + 88), 30),
            addTempBadge('📡 ' + team + '번', '#ffd166', v3(0, BOT_Y[1], ctx3d.mbSlotPos.z + 88), 30),
            addTempBadge('📡 ' + team + '번', '#ffd166', v3(0, BOT_Y[2], ctx3d.mbSlotPos.z + 88), 30),
            addTempBadge('📡 ' + team + '번', '#ffd166', v3(CTRL_POS.x, CTRL_POS.y, CTRL_POS.z + 64), 30),
          ];
          const baseZ = badges.map(b => b.position.z);
          const origScale = badges.map(b => b.scale.clone());

          frame(stageAllObjs(), v3(-0.82, -0.08, 0.56), 700);

          return tween(3800, k => {
            const pop = ease(Math.min(1, k * 4));
            const bob = Math.sin(k * Math.PI * 4) * 6;
            badges.forEach((b, i) => {
              b.position.z = baseZ[i] + bob;
              b.scale.copy(origScale[i]).multiplyScalar(0.2 + 0.8 * pop);
            });
          }, tok);
        },
      },

      /* 3. 로봇 1: 마이크로비트 슬롯에 꽂기 → USB 연결 (3.7초) */
      {
        text: '로봇 1: 마이크로비트를 로봇 슬롯에 꽂고 USB 로 연결해요 (맨 위 «연결»)',
        async run(tok) {
          resetProps();
          hideCtrl();
          setAllBotsPose(zero12());
          // 로봇 2·3은 아직 마이크로비트 꽂기 전
          ctx3d.botMbs[1].visible = false;
          ctx3d.botMbs[2].visible = false;

          const mb1 = ctx3d.botMbs[0];
          const fin = slotPosOf(0);
          mb1.visible = true;
          mb1.quaternion.copy(ctx3d.mbSlotQuat);
          setMbLed(mb1, 'blank');
          mb1.position.copy(fin).add(v3(0, 0, 82));

          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.set(-130, 165, 0);
          ctx3d.laptop.rotation.set(0, 0, -0.42);
          frame([...bot1Objs(), ctx3d.laptop, fin.clone().add(v3(0, 0, 96))], v3(-0.78, -0.28, 0.55), 650);

          // 슬롯으로 내려 꽂힘
          const ok1 = await tween(1200, k => {
            mb1.position.copy(fin).add(v3(0, 0, 82 * (1 - ease(k))));
          }, tok);
          if (!ok1) return false;

          // USB 선 연결
          const usbStart = usbPortOfLaptop();
          const usbEnd = fin.clone().add(v3(0, 0, 25));
          ctx3d.usb.visible = true;
          const ok2 = await tween(1100, k => {
            ctx3d.usb.userData.update(usbStart, usbEnd, ease(k));
          }, tok);
          if (!ok2) return false;

          addTempBadge('🔌 USB 연결', '#7ce0ff', fin.clone().add(v3(0, 35, 62)), 26);
          return wait(1400, tok);
        },
      },

      /* 4. 로봇 1 보정 (3.8초) */
      {
        text: '🎯 보정 탭에서 기본 자세를 맞추고, 이름을 붙여 «✔ 이 로봇 값 저장»해요',
        async run(tok) {
          resetProps();
          hideCtrl();
          ctx3d.botMbs[0].visible = true;
          ctx3d.botMbs[0].position.copy(slotPosOf(0));
          ctx3d.botMbs[1].visible = false;
          ctx3d.botMbs[2].visible = false;
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.set(-130, 165, 0);
          ctx3d.laptop.rotation.set(0, 0, -0.42);
          ctx3d.usb.visible = true;
          ctx3d.usb.userData.update(usbPortOfLaptop(), slotPosOf(0).add(v3(0, 0, 25)), 1);

          // 살짝 틀어진 다리 자세 → 기본 자세(0)로 부드럽게 보정
          const skewed = [18, 26, 14, -22, -24, -12, -16, -22, 14, 20, 25, -14];
          setBotPose(0, skewed);
          frame([...bot1Objs(), ctx3d.laptop, ctx3d.usb, v3(0, 0, ctx3d.mbSlotPos.z + 102)], v3(-0.84, -0.24, 0.48), 600);
          if (!await wait(350, tok)) return false;

          const ok = await tween(2100, k => {
            const e = ease(k);
            const D = skewed.map((v, idx) => {
              const step = clamp01((e * 1.4) - (Math.floor(idx / 3) * 0.1));
              return v * (1 - ease(step));
            });
            setBotPose(0, D);
          }, tok);
          if (!ok) return false;

          setBotPose(0, zero12());
          addTempBadge('✔ 기본 자세 저장', '#7CFC9a', v3(0, 0, ctx3d.mbSlotPos.z + 86), 28);
          return wait(1350, tok);
        },
      },

      /* 5. 로봇 1 넣기 + USB 빼기 (3.8초) */
      {
        text: '④ «🤖 로봇에 넣기»로 공연 코드를 넣고 USB 를 빼요',
        async run(tok) {
          resetProps();
          hideCtrl();
          setBotPose(0, zero12());
          ctx3d.botMbs[0].visible = true;
          ctx3d.botMbs[0].position.copy(slotPosOf(0));
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.set(-130, 165, 0);
          ctx3d.laptop.rotation.set(0, 0, -0.42);
          const usbStart = usbPortOfLaptop();
          const usbEnd = slotPosOf(0).add(v3(0, 0, 25));
          ctx3d.usb.visible = true;
          ctx3d.usb.userData.update(usbStart, usbEnd, 1);

          ctx3d.progBar.visible = true;
          ctx3d.progBar.position.set(0, 0, ctx3d.mbSlotPos.z + 84);
          ctx3d.progBar.userData.set(0);
          frame([...bot1Objs(), ctx3d.laptop, ctx3d.usb, ctx3d.progBar], v3(-0.80, -0.28, 0.52), 600);

          // 진행 막대 차오르기 + 데이터 구슬 전송
          const ok1 = await tween(1750, k => {
            ctx3d.progBar.userData.set(k);
            ctx3d.usb.userData.setDot((k * 3) % 1);
          }, tok);
          if (!ok1) return false;

          ctx3d.usb.userData.setDot(-1);
          ctx3d.progBar.visible = false;
          ctx3d.okBadges[0].visible = true;
          if (!await wait(550, tok)) return false;

          // USB 빼기
          const ok2 = await tween(950, k => {
            ctx3d.usb.userData.update(usbStart, usbEnd, 1 - ease(k));
          }, tok);
          if (!ok2) return false;
          ctx3d.usb.visible = false;
          return wait(550, tok);
        },
      },

      /* 6. 로봇 2·3 반복 (5.0초 · 8초 이내) */
      {
        text: '로봇 2, 3 도 똑같이 — 보정은 로봇마다 달라서 한 대씩 넣어요 (×3)',
        async run(tok) {
          resetProps();
          hideCtrl();
          ctx3d.okBadges[0].visible = true;
          ctx3d.okBadges[1].visible = false;
          ctx3d.okBadges[2].visible = false;
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.set(-160, BOT_Y[1] + 95, 0);
          ctx3d.laptop.rotation.set(0, 0, -0.2);

          frame(
            [...allBotsObjs(), ctx3d.laptop, v3(-160, BOT_Y[2] + 95, 110), v3(0, BOT_Y[2], ctx3d.mbSlotPos.z + 100)],
            v3(-0.82, -0.14, 0.55),
            600
          );

          for (const idx of [1, 2]) {
            const mb = ctx3d.botMbs[idx];
            const fin = slotPosOf(idx);
            ctx3d.laptop.position.set(-160, BOT_Y[idx] + 95, 0);
            const usbStart = usbPortOfLaptop();
            const usbEnd = fin.clone().add(v3(0, 0, 25));

            // 1) 슬롯에 꽂기 (0.45초)
            mb.visible = true;
            mb.quaternion.copy(ctx3d.mbSlotQuat);
            setMbLed(mb, 'blank');
            const okA = await tween(450, k => {
              mb.position.copy(fin).add(v3(0, 0, 72 * (1 - ease(k))));
            }, tok);
            if (!okA) return false;

            // 2) USB 연결 + 빠른 보정 움직임 (0.65초)
            ctx3d.usb.visible = true;
            const skew = idx === 1
              ? [14, 22, 10, -16, -20, -10, -14, -18, 10, 16, 20, -10]
              : [-14, -20, -10, 16, 22, 10, 14, 18, -10, -16, -20, 10];
            const okB = await tween(650, k => {
              const e = ease(k);
              ctx3d.usb.userData.update(usbStart, usbEnd, Math.min(1, e * 1.4));
              const w = Math.sin(k * Math.PI);
              setBotPose(idx, skew.map(v => v * w));
            }, tok);
            if (!okB) return false;
            setBotPose(idx, zero12());

            // 3) 진행 막대 0→100% + 완료 ✓ (0.65초)
            ctx3d.progBar.visible = true;
            ctx3d.progBar.position.set(0, BOT_Y[idx], ctx3d.mbSlotPos.z + 84);
            const okC = await tween(650, k => {
              ctx3d.progBar.userData.set(k);
              ctx3d.usb.userData.setDot((k * 2) % 1);
            }, tok);
            if (!okC) return false;

            ctx3d.usb.userData.setDot(-1);
            ctx3d.progBar.visible = false;
            ctx3d.okBadges[idx].visible = true;

            // 4) USB 빼기 (0.35초)
            const okD = await tween(350, k => {
              ctx3d.usb.userData.update(usbStart, usbEnd, 1 - ease(k));
            }, tok);
            if (!okD) return false;
            ctx3d.usb.visible = false;
          }
          ctx3d.laptop.visible = false;
          return wait(800, tok);
        },
      },

      /* 7. 조종기 USB 연결 + 번호 넣기 (3.8초) */
      {
        text: '조종기를 USB 로 연결하고(«🔌 조종기 연결») «조종기에 넣기»로 같은 번호를 넣어요',
        async run(tok) {
          resetProps();
          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.position.copy(slotPosOf(i));
            setMbLed(m, 'blank');
          });
          showCtrl('blank');
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.set(-215, -310, 0);
          ctx3d.laptop.rotation.set(0, 0, -0.3);

          const usbStart = usbPortOfLaptop();
          const usbEnd = CTRL_POS.clone().add(v3(18, 0, 14));
          frame(
            [ctrlObj(), ctx3d.laptop, usbStart, usbEnd, v3(CTRL_POS.x, CTRL_POS.y, CTRL_POS.z + 82)],
            v3(-0.76, -0.22, 0.60),
            650
          );

          ctx3d.usb.visible = true;
          const ok1 = await tween(1050, k => {
            ctx3d.usb.userData.update(usbStart, usbEnd, ease(k));
          }, tok);
          if (!ok1) return false;

          // 데이터 전송
          const ok2 = await tween(1050, k => {
            ctx3d.usb.userData.setDot((k * 2) % 1);
          }, tok);
          if (!ok2) return false;
          ctx3d.usb.userData.setDot(-1);

          showCtrl('num:' + team);
          addTempBadge('📡 ' + team + '번 ✓', '#7CFC9a', v3(CTRL_POS.x, CTRL_POS.y, CTRL_POS.z + 64), 28);
          return wait(1700, tok);
        },
      },

      /* 8. 전원 ON · 번호 · A+B 확정 (4.5초 · 전체 넓은 구도) */
      {
        text: '로봇을 나란히 세우고 켜요. 번호가 뜨면 로봇마다 A+B 를 같이 눌러 확정 ✓',
        async run(tok) {
          resetProps();
          setAllBotsPose(zero12());
          ctx3d.okBadges.forEach(b => { b.visible = false; });
          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.position.copy(slotPosOf(i));
            setMbLed(m, 'blank');
            setMbBtn(m, 0, 0);
          });
          showCtrl('num:' + team);
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.copy(LAPTOP_WIDE_POS);
          ctx3d.laptop.rotation.set(0, 0, LAPTOP_WIDE_ROT_Z);

          // 로봇 3대 + 조종기 + 컴퓨터 전체가 보이고 앞면 LED·A/B가 잘 보이는 시점
          frame(
            [...stageAllObjs(), v3(0, BOT_Y[0], ctx3d.mbSlotPos.z + 102), v3(0, BOT_Y[2], ctx3d.mbSlotPos.z + 102)],
            v3(-0.88, -0.06, 0.46),
            650
          );
          if (!await wait(350, tok)) return false;

          for (let i = 0; i < 3; i++) {
            const mb = ctx3d.botMbs[i];
            // 전원 ON → LED 번호
            setMbLed(mb, 'num:' + team);
            const onTag = addTempBadge('ON · ' + team + '번', '#ffd166', v3(0, BOT_Y[i], ctx3d.mbSlotPos.z + 86), 24);
            if (!await wait(400, tok)) return false;

            // A+B 함께 누르기
            setMbBtn(mb, 1, 1);
            if (onTag) {
              ctx3d.tempGroup.remove(onTag);
              disposeOwned(onTag);
            }
            const abTag = addTempBadge('A+B 꾹!', '#ffcf6a', v3(0, BOT_Y[i], ctx3d.mbSlotPos.z + 86), 25);
            if (!await wait(450, tok)) return false;

            // 확정 ✓
            setMbBtn(mb, 0, 0);
            setMbLed(mb, 'ok');
            if (abTag) {
              ctx3d.tempGroup.remove(abTag);
              disposeOwned(abTag);
            }
            ctx3d.okBadges[i].visible = true;
            if (!await wait(300, tok)) return false;
          }
          return wait(700, tok);
        },
      },

      /* 9. 플레이: 전파 파동 + 3대 동시 춤 (4.5초 · 전체 넓은 구도) */
      {
        text: plain
          ? '«▶ 공연 시작»을 누르면 조종기 신호가 3대에 한꺼번에 가서 함께 춤춰요'
          : '«▶ 공연 시작»을 누르면 조종기 신호가 3대에 한꺼번에 가서 함께 춤춰요 🎉',
        async run(tok) {
          resetProps();
          ctx3d.okBadges.forEach(b => { b.visible = false; });
          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.position.copy(slotPosOf(i));
            setMbLed(m, 'ok');
            setMbBtn(m, 0, 0);
          });
          showCtrl('play');
          ctx3d.laptop.visible = true;
          ctx3d.laptop.position.copy(LAPTOP_WIDE_POS);
          ctx3d.laptop.rotation.set(0, 0, LAPTOP_WIDE_ROT_Z);

          frame(stageAllObjs(), v3(-0.82, -0.08, 0.56), 650);

          // 전파 동그라미가 조종기에서 퍼져 3대에 닿음
          ctx3d.waves.forEach(w => {
            w.visible = true;
            w.position.set(CTRL_POS.x, CTRL_POS.y, CTRL_POS.z + 18);
            w.scale.setScalar(0.3);
          });

          const ok1 = await tween(1300, k => {
            ctx3d.waves.forEach((w, idx) => {
              const p = clamp01((k * 1.4) - idx * 0.2);
              w.visible = p > 0 && p < 1;
              const sc = 0.4 + p * 21;
              w.scale.setScalar(sc);
              w.material.opacity = (1 - p) * 0.85;
            });
          }, tok);
          if (!ok1) return false;
          ctx3d.waves.forEach(w => { w.visible = false; });

          ctx3d.botMbs.forEach(m => setMbLed(m, 'play'));

          // 3대 동시 춤 동작 (3.2초: 앉았다 일어서기 + 좌우 스웨이 + 인사 리듬)
          const ok2 = await tween(3200, k => {
            const ph = k * Math.PI * 4;
            const squat = Math.sin(ph) * 24;
            const sway = Math.cos(ph * 0.5) * 26;
            const wave = Math.max(0, Math.sin(ph)) * 32;
            const D = [
              squat * 0.5, squat, sway,
              -squat * 0.5, -squat - wave * 0.8, sway + wave * 0.6,
              -squat * 0.5, -squat, sway,
              squat * 0.5, squat, sway,
            ];
            setAllBotsPose(D);
          }, tok);
          if (!ok2) return false;
          setAllBotsPose(zero12());
          return true;
        },
      },

      /* 10. 멈출 때 & 시작 시차 (3.8초) */
      {
        text: '멈출 때는 로봇마다 A+B 를 눌러요 («■ 중지»는 음악만 멈춰요). 로봇이 음악보다 빠르면 ④ «⋯» 의 «시작 시차 (ms)»를 올려요',
        async run(tok) {
          resetProps();
          hideCtrl();
          setAllBotsPose(zero12());
          ctx3d.okBadges.forEach(b => { b.visible = false; });

          ctx3d.botMbs.forEach((m, i) => {
            m.visible = true;
            m.position.copy(slotPosOf(i));
            setMbLed(m, 'stop');
            setMbBtn(m, 1, 1);
            addTempBadge('A+B 정지', '#ff9a8f', v3(0, BOT_Y[i], ctx3d.mbSlotPos.z + 86), 24);
          });

          frame([...allBotsObjs(), ctx3d.tempGroup], v3(-0.92, -0.06, 0.38), 600);

          const ok1 = await wait(1800, tok);
          if (!ok1) return false;
          ctx3d.botMbs.forEach(m => {
            setMbBtn(m, 0, 0);
            setMbLed(m, 'blank');
          });
          return wait(2000, tok);
        },
      },
    ];
  }

  let origResize = null;

  function onGuideResize() {
    if (!running) return;
    setTimeout(() => {
      if (!running || !has3D()) return;
      camera.clearViewOffset();
      camera.zoom = 1;
      camera.updateProjectionMatrix();
    }, 0);
  }

  /* ---------- 시작 · 멈추기 ---------- */
  function stop(immediate) {
    if (!running && !ctx3d && !document.body.classList.contains('sg-active') && !origResize) return;
    runTok++;
    running = false;
    window.removeEventListener('resize', onGuideResize);
    if (origResize) {
      window.resize = origResize;
      origResize = null;
    }
    btn.textContent = DEFAULT_BTN_TEXT;
    say('');
    document.body.classList.remove('sg-active');
    cleanup(!!immediate);
    if (typeof window.resize === 'function') { try { window.resize(); } catch (_) { } }
  }

  async function start() {
    if (running) {
      stop(false);
      return;
    }
    const tok = ++runTok;
    running = true;
    btn.textContent = '■ 멈추기';
    document.body.classList.add('sg-active');
    if (!origResize && typeof window.resize === 'function') {
      const fn = window.resize;
      origResize = fn;
      window.resize = function () {
        const r = fn.apply(this, arguments);
        if (running && has3D()) {
          camera.clearViewOffset();
          camera.zoom = 1;
          camera.updateProjectionMatrix();
        }
        return r;
      };
    }
    window.addEventListener('resize', onGuideResize);
    if (typeof window.resize === 'function') { try { window.resize(); } catch (_) { } }
    if (has3D()) {
      camera.clearViewOffset();
      camera.zoom = 1;
      camera.updateProjectionMatrix();
    }

    try {
      ctx3d = setup3D();
      const scenes = buildScenes();
      for (let i = 0; i < scenes.length; i++) {
        if (tok !== runTok) return;
        say(scenes[i].text, i, scenes.length);
        if (ctx3d) {
          const ok = await scenes[i].run(tok);
          if (!ok || tok !== runTok) return;
        } else {
          if (!await wait(3500, tok)) return;
        }
      }
      if (tok === runTok) stop(false);
    } catch (err) { console.error("[ShowGuide]", err);
      if (tok === runTok) stop(true);
    }
  }

  btn.addEventListener('click', () => {
    if (running) stop(false);
    else start();
  });

  /* 탭을 바꾸면 멈춘다 */
  new MutationObserver(() => {
    if (running && document.body.dataset.mode !== 'show') stop(true);
  }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });

  /* Esc 키로 멈추기 (다른 모달이 없을 때) */
  addEventListener('keydown', e => {
    if (!running || e.key !== 'Escape' || e.defaultPrevented) return;
    const ae = document.activeElement;
    if (ae && (/INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable)) return;
    stop(false);
  });

  window.ShowGuide = { start, stop, running: () => running };
})();
