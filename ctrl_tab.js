/* ==========================================================================
   🎮 조종 탭 — 번호(채널) 맞추기 · 조종기로 걷게 하기 · 기능 키를 3D 조종기로 보여 준다
   · 3D 조종기(버튼 누름 · 기울임 · LED)는 조종기조립.js 의 CtrlAsm.control
   · 로봇이 하는 동작은 코딩 탭의 «코드 칸»(저장해 둔 내 코드가 있으면 그것, 없으면 기본 동작)과 같다
   · 번호 규칙(로봇펌웨어/main.ts · 조종기_코드.txt): 번호 0~50 (51개) · 실제 라디오 그룹 = 번호 × 4
       홈페이지에서 고른 번호(team_no.js)가 hex 속 "TEAM=00" 자리에 들어가요. 켜자마자 LED 에 뜬 번호를 보고 둘 다 A+B 로 확정해요.
       번호가 다르면 프로그램을 다시 넣어요. 다시 넣기 어려울 때만 버튼으로 고쳐요.
       조종기 B 짧게 1번 +1 · B 빠르게 5번 이상 −1 / 로봇 A 한 번 −1 · B 한 번 +1. 0 에서 1 을 내리면 50 이에요.
   ========================================================================== */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), CA = () => (window.CtrlAsm && CtrlAsm.control) || null;
  const css = document.createElement('style');
  css.textContent = `
#side #ctPad button{flex:1;font-size:13px}
#ctPad [aria-pressed=true]{background:#4f9cff;color:#071427}
#ctPad #ctUsb[aria-pressed=true]{background:#54debb}
#ctPad .ctHead{font-size:13px;font-weight:800;color:#dbe8ff;margin:6px 8px 0}
#ctState{font-size:12.5px;line-height:1.65;white-space:pre-line;margin:3px 8px 6px;color:#bcd4ef}
#side #ctNav{display:grid!important;grid-template-columns:repeat(4,1fr);gap:5px;overflow:visible}#side #ctNav button{width:100%;min-width:0;padding:5px 2px;white-space:nowrap;text-align:center}#side #ctNav[style*="display: none"]{display:none!important}
#side #ctDirs .mid{font-size:12px;color:#8fe9d6;background:none;border:0;opacity:1}
#side #ctDirs button.diag{border-style:dashed;opacity:.8}#side #ctDirs button.diag small{color:#8fb8ff}
#side #ctDirs button.playing,#side #ctFns button.playing{opacity:1;background:#21496a;box-shadow:inset 0 0 0 2px #54debb;transform:translateY(2px)}
#side #ctFns.direct{grid-template-columns:repeat(2,1fr)}
#side #ctFns button[hidden],#side #ctSec1[hidden],#side #ctSource[hidden]{display:none!important}
#side #ctPad.direct ~ #ctNav{display:none!important}
#side #ctSource{margin:6px;font-size:12px;color:#abc6ef}
#side #ctPad.direct ~ #ctSec2 .sbSub,#side #ctPad.direct ~ #ctSec3 .sbSub{display:none}
#side #ctPad.direct ~ #ctSec2 #ctDirs button{padding:4px 0;font-size:16px}
#side #ctPad.direct ~ #ctSec2 #ctDirs{gap:3px}
#side #ctPad.direct ~ #ctSec2 #ctDirs .mid{font-size:12px}
#ctSource pre{margin:0;max-height:min(calc(19vh / var(--z)),155px);border:0;border-top:1px solid #334362;border-radius:0 0 9px 9px}
#ctSource pre{position:relative;background:#05070b;overflow:auto;padding:5px 0;font:12px/1.55 Consolas,monospace;color:#a0e0ff;counter-reset:line}
#ctSource pre span{display:block;white-space:pre-wrap;overflow-wrap:anywhere;padding:0 6px 0 34px;text-indent:-28px}
#ctSource pre span:before{counter-increment:line;content:counter(line);display:inline-block;width:23px;margin-right:5px;text-align:right;color:#8192ab;text-indent:0}
#ctSource pre .current{background:#16465d;color:white;box-shadow:inset 3px 0 #54debb}
#side .ctTxt{margin:4px 6px;font-size:13px;line-height:1.55;color:#d6def5}
#side .ctTip{margin:6px;padding:7px 9px;border-radius:8px;border-left:4px solid #ffd166;background:#2a2616;color:#ffe9a8;font-size:13px;line-height:1.55}
#side .ctRow{display:flex;gap:8px;align-items:center;margin:6px;flex-wrap:wrap}#side .ctRow label{font-size:13px}#side .ctRow input{width:68px;padding:4px 6px;font-size:15px;text-align:center}
#side .ctOut{margin:4px 6px 6px;padding:8px 9px;border-radius:8px;background:#171e2f;font-size:13px;line-height:1.6;color:#dbe4ff}
#side .ctOut .big{font-size:16px;color:#ffd166}#side .ctOut .warn{color:#ffb084}
#side .ctOut .step{display:block;margin:6px 0}#side .ctOut .step>b{display:block;white-space:nowrap;color:#9fd4ff;margin-bottom:1px}#side .ctOut .step>span{display:block}
#side .ctNote{margin:5px 8px;font-size:12px;line-height:1.5;color:#9aa6c4}
#side .ctList{margin:4px 8px 8px 24px;padding:0;font-size:13px;line-height:1.55;color:#d6def5}#side .ctList li{margin:4px 0}
#side .ctDirs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px}
#side .ctDirs button{padding:9px 0;font-size:20px;line-height:1.1}#side .ctDirs button small{display:block;font-size:11px;color:#9aa6c4;margin-top:2px}
#side .ctDirs button.mid{visibility:hidden}
#side .ctFns{display:grid;grid-template-columns:1fr;gap:6px;margin:6px}
#side .ctFns button{text-align:left;padding:7px 9px;font-size:13px;line-height:1.4}#side .ctFns button b{color:#ffd166}#side .ctFns button small{display:block;color:#9aa6c4}
#side .ctLedEx{display:inline-grid;grid-template-columns:repeat(5,13px);gap:3px;margin:4px 8px 8px;padding:6px;background:#111;border-radius:6px}
#side .ctLedEx i{width:13px;height:13px;border-radius:3px;background:#3a0c0c}#side .ctLedEx i.on{background:#ff3b3b;box-shadow:0 0 6px #ff3b3b}
#ctrlHud{display:none;position:absolute;left:50%;top:calc(var(--barB,56px) + 8px);transform:translateX(-50%);z-index:25;padding:7px 16px;border-radius:20px;background:#101626ee;border:1px solid #4f9cff;color:#fff;font-weight:700;font-size:15px;pointer-events:none;max-width:86%;text-align:center}
`;
  document.head.appendChild(css);
  const main = $('main'), hud = document.createElement('div'); hud.id = 'ctrlHud'; if (main) main.appendChild(hud);
  /* 이 안내 상자가 떠 있으면 녹색 알림은 그 아래에 뜬다 (겹쳐서 둘 다 못 읽었다) */
  new ResizeObserver(() => { for (const id of ['toast', 'flashPop']) $(id)?.style.setProperty('--hudH', hud.offsetHeight ? hud.offsetHeight + 8 + 'px' : '0px'); }).observe(hud);
  let sayT = 0; const say = t => { clearTimeout(sayT); hud.textContent = t || ''; hud.style.display = t ? 'block' : 'none'; };      // 새 자막이 나오면 앞 지우기 예약을 취소 (공통검토 #112)
  const sayLater = ms => { clearTimeout(sayT); sayT = setTimeout(() => say(''), ms); };

  /* ---------- 로봇이 하는 동작 (코드 칸 = 저장해 둔 내 코드, 없으면 기본 동작) ---------- */
  const savedSlots = () => { try { return JSON.parse(WorkStorage.getItem('robot_slot_code') || '{}'); } catch (_) { return {}; } };
  const codeOf = k => { const s = savedSlots()[k]; if (s != null && String(s).trim()) return s; return (typeof SLOTEX !== 'undefined' && SLOTEX[k]) || ''; };
  let demoTok = 0, enterT = 0, shown = false;
  const clearEnter = () => { if (enterT) { clearTimeout(enterT); enterT = 0; } };
  const noCtrl = () => { try { if (typeof toast === 'function') toast('조종기 그림을 불러오지 못했어요. 새로고침해 보세요'); } catch (_) { } };
  const needCtrl = () => { const c = CA(); if (!c) { noCtrl(); return null; } clearEnter(); if (!shown) { c.show(); shown = true; } return c; };
  const stopMotionNow = () => { try { stopMotion(); } catch (_) { } try { if (typeof PH !== 'undefined' && PH && PH.run) { PH.run = null; PH.paused = false; } } catch (_) { } };
  const SPD = [{ms:20,nm:'느림'},{ms:10,nm:'빠름'},{ms:5,nm:'더 빠름'}];
  let spd = 0;
  const robotStop = () => { demoTok++; stopMotionNow(); };      // 물리 실행(PH.run)은 stopMotion 으로 안 멈춰 탭을 떠나도 걸었다 (공통검토 #112)
  async function robotDo(k, code = codeOf(k)) {
    if (!code) return 'empty';
    const tok = ++demoTok, dead = () => tok !== demoTok || !inCtrl();
    try {
      if (typeof ensureRobot === 'function' && !ensureRobot()) return 'err';
      if (typeof lintBlock === 'function' && lintBlock(code)) return 'err';
      const hasSteps = typeof parseMotion === 'function' ? parseMotion(code, SPD[spd].ms).some(s => s.t === 'work' || s.t === 'home' || (s.t === 'pause' && s.ms > 0)) : true;
      stopMotionNow();
      const hasPh = typeof PH !== 'undefined' && PH;
      if (hasPh && !PH.userOff && !PH.on) {
        if (PH.starting) { try { await PH.starting; } catch (_) { } }
        if (dead()) return 'cancel';
        if (!PH.on && typeof phOn === 'function') { try { await phOn(true); } catch (_) { } }
        if (dead()) return 'cancel';
        await Promise.resolve();
        if (dead()) return 'cancel';
        stopMotionNow();
      }
      ensureFlat();
      if (!hasPh || !PH.on) applyD(new Array(12).fill(0));
      const startOnce = () => { const p = runMotion(code, SPD[spd].ms); if (p && typeof p.catch === 'function') p.catch(() => { }); };
      if (hasPh && !PH.userOff && PH.on) {
        startOnce();
        if (hasSteps && !PH.run) {      // busy 로 무시된 경우: 앞 동작을 멈추고 새 동작을 시작한다
          stopMotionNow();
          if (PH.starting) { try { await PH.starting; } catch (_) { } }
          await new Promise(r => requestAnimationFrame(r));
          if (dead()) return 'cancel';
          stopMotionNow();
          startOnce();
          if (!PH.run && typeof phRun === 'function') phRun(code, SPD[spd].ms);
        }
        return true;
      }
      const m0 = typeof motionTok === 'number' ? motionTok : null;
      startOnce();
      if (hasSteps && m0 !== null) {
        if (hasPh && !PH.userOff && PH.starting) { try { await PH.starting; } catch (_) { } }
        await Promise.resolve();
        if (dead()) return 'cancel';
        for (let i = 0; i < 4 && motionTok === m0 && !(hasPh && PH.run); i++) {      // busy 로 무시된 경우: 앞 동작을 멈추고 다음 프레임에 새 동작을 시작한다
          stopMotionNow();
          await new Promise(r => requestAnimationFrame(r));
          if (dead()) return 'cancel';
          const m1 = motionTok;
          startOnce();
          if (hasPh && !PH.userOff && PH.starting) { try { await PH.starting; } catch (_) { } }
          await Promise.resolve();
          if (dead()) return 'cancel';
          if (motionTok !== m1 || (hasPh && PH.run)) break;
        }
      }
      return true;
    } catch (e) { return 'err'; }
  }

  /* ---------- ① 번호 ---------- */
  let lastN = window.TeamNo ? window.TeamNo.get() : 5;
  const mod27 = a => ((Math.floor(a) % 51) + 51) % 51;      // (이름은 그대로 — 번호는 0~50, 51개)
  const att = () => { const el = $('ctAtt'); if (!el) return lastN; const raw = el.value.trim(); if (!raw) return lastN; const v = Number(raw); return Number.isFinite(v) && v >= 0 ? Math.floor(v) : lastN; };
  const curNum = () => mod27(att());
  const syncLed = n => { const c = CA(); if (c && inCtrl()) c.led('num:' + n); };
  const josa = (w, a, b) => window.josa ? window.josa(w, a, b) : w + ('013678'.includes(String(w).replace(/[^0-9]+$/, '').slice(-1)) ? a : b);
  function numOut() {
    const a = att(), n = mod27(a), box = $('ctNumOut'); if (!box) return n;
    let h = '<div class="big">우리 번호 = <b>' + n + '</b></div>';
    if (a > 50) h += '<div class="ctNote">50 다음은 다시 0 이에요. ' + a + '번은 한 바퀴 돌아서 <b>' + n + '번</b>이 돼요.</div>';
    h += '<div class="ctNote">둘 다 <b>' + n + '</b>번이 뜨면 각각 <b>A+B</b>를 눌러요.<br>다르면 <b>🔧 조립</b> 탭에서 다시 넣어요.</div>';
    const emergency = $('ctEmergencyNote');
    if (emergency) emergency.textContent = 'LED 가 ' + n + '번이 되면 8초 안에 A+B 를 같이 눌러요. 늦으면 원래 번호로 돌아가요.';
    box.innerHTML = h;
    const ex = $('ctLedEx'); if (ex && CA()) { const rows = CA().glyph('num:' + n); ex.innerHTML = rows.map(r => r.split('').map(c => '<i class="' + (c === '#' ? 'on' : '') + '"></i>').join('')).join(''); }
    return n;
  }
  function seqNumber(n, emergency) {
    const start = emergency ? mod27(n + 1) : n;
    const q = [{ a: 0, b: 0, tx: 0, ty: 0, led: 'num:' + start, ms: 300, hold: 1500,
      label: emergency ? '조종기에 ' + start + '번이 떠요. 우리 번호 ' + n + '번으로 고쳐요.' : '켜자마자 조종기와 로봇 LED 에 우리 번호 ' + n + '번이 떠요.' }];
    if (emergency) {
      for (let k = 1; k <= 5; k++) {
        q.push({ b: 1, led: 'dots:' + (k - 1), ms: 110, label: k === 1 ? 'B 를 빠르게 5번 누르면 번호가 1 내려가요.' : null });
        q.push({ b: 0, led: 'dots:' + k, ms: 110 });
      }
      q.push({ led: 'dots:5', ms: 300 });
      q.push({ led: 'num:' + n, ms: 150, hold: 1000, label: start + '번에서 ' + n + '번으로 바뀌었어요.' });
    }
    q.push({ a: 1, b: 1, led: 'num:' + n, ms: 300, hold: 1100, label: '번호가 맞으면 조종기와 로봇에서 각각 A+B 를 같이 눌러요.' });
    q.push({ a: 0, b: 0, led: 'ok', ms: 300, hold: 900, label: '✓ 가 뜨면 우리 번호 ' + n + '번으로 확정됐어요.' });
    q.push({ led: 'num:' + n, ms: 300 });
    return q;
  }

  /* ---------- ② 방향 ---------- */
  const DIRS = [
    { k: 'NW', ar: '↖', tx: -.85, ty: .85, slot: '5' }, { k: 'N', ar: '↑', tx: 0, ty: 1, slot: '1', nm: '앞으로' }, { k: 'NE', ar: '↗', tx: .85, ty: .85, slot: '6' },
    { k: 'W', ar: '←', tx: -1, ty: 0, slot: '3', nm: '왼쪽으로' }, { k: 'mid' }, { k: 'E', ar: '→', tx: 1, ty: 0, slot: '4', nm: '오른쪽으로' },
    { k: 'SW', ar: '↙', tx: -.85, ty: -.85, slot: '7' }, { k: 'S', ar: '↓', tx: 0, ty: -1, slot: '2', nm: '뒤로' }, { k: 'SE', ar: '↘', tx: .85, ty: -.85, slot: '8' },
  ];
  async function playDir(d) {
    const c = needCtrl(); if (!c) return;
    robotStop(); const tok = demoTok, n = curNum();
    const ok = await c.play([
      { a: 0, b: 0, tx: 0, ty: 0, led: 'num:' + n, ms: 250, label: '평평하게 들고 시작해요' },
      { a: 1, led: 'blank', ms: 250, hold: 250, label: 'A 버튼을 눌러요' },
      { a: 1, tx: d.tx, ty: d.ty, led: 'arr:' + d.k, ms: 600, label: d.nm ? 'A 를 누른 채 ' + d.ar + ' 로 기울이면 로봇이 ' + d.nm + ' 걸어요' : 'A 를 누른 채 ' + d.ar + ' 로 기울여요 (칸 ' + d.slot + ')' },
    ], say);
    if (!ok || tok !== demoTok || !inCtrl()) return;
    const res = await robotDo(d.slot);
    if (res === 'cancel' || !inCtrl()) return;
    const moved = res === true;
    if (res === 'empty') say(josa('칸 ' + d.slot, '은', '는') + ' 아직 비어 있어요 — 🤖 «내 코드를 진짜 로봇에 넣기» 에서 코드를 넣으면 움직여요');
    if (!await c.play([{ a: 1, tx: d.tx, ty: d.ty, ms: 200, hold: moved ? 2200 : 1800 }], say)) return;
    robotStop();      // 안내대로 A 에서 손을 떼는 단계에 로봇을 멈춘다
    if (await c.play([{ a: 0, tx: 0, ty: 0, led: 'num:' + n, ms: 500, hold: 300, label: 'A 에서 손을 떼고 평평하게 하면 멈춰요' }], say)) sayLater(1800);      /* 다른 단추로 취소된 시범은 새 자막을 지우지 않게 (공통검토 #175) */
  }

  /* ---------- ③ 기능 키 ---------- */
  const FNS = [
    { id: 'A', dir: DIRS[1], how: 'B + ↑ 기울이기', nm: '옆으로 비켜가기' }, { id: 'B', dir: DIRS[5], how: 'B + → 기울이기', nm: '장애물 넘어가기' },
    { id: 'C', dir: DIRS[7], how: 'B + ↓ 기울이기', nm: '낮은 터널 통과하기' }, { id: 'D', dir: DIRS[3], how: 'B + ← 기울이기', nm: '높은 곳 잔해물 치우기' },
    { id: 'E', taps: 2, how: 'B 짧게 2번', nm: '창작 · 1곡 모드' }, { id: 'F', taps: 3, how: 'B 짧게 3번', nm: '일어나 만세' }, { id: 'G', taps: 4, how: 'B 짧게 4번', nm: '속도 조절 (느림 → 빠름 → 더 빠름)' },
  ];
  async function playFn(f) {
    const c = needCtrl(); if (!c) return;
    robotStop(); const tok = demoTok, n = curNum(), L = 'let:' + f.id; let ok;
    if (f.dir) {
      ok = await c.play([
        { a: 0, b: 0, tx: 0, ty: 0, led: 'num:' + n, ms: 250, label: '평평하게 들고 시작해요' },
        { b: 1, led: 'blank', ms: 250, hold: 250, label: 'B 버튼을 눌러요 (기울이기 전에!)' },
        { b: 1, tx: f.dir.tx, ty: f.dir.ty, led: 'blank', ms: 550, hold: 150, label: f.dir.ar + ' 로 기울여요' },
        { b: 1, led: L, ms: 100, hold: 700, label: '글자 ' + f.id + ' 가 뜨면' },
        { b: 0, led: 'play', ms: 250, hold: 300, label: 'B 를 떼면 기능 ' + f.id + ' 실행!' },
      ], say);
    } else {
      const q = [{ a: 0, b: 0, tx: 0, ty: 0, led: 'num:' + n, ms: 250, label: '평평하게 들고 시작해요' }];
      for (let k = 1; k <= f.taps; k++) { q.push({ b: 1, led: 'dots:' + k, ms: 150, label: k === 1 ? 'B 를 짧게 ' + f.taps + '번 눌러요' : null }); q.push({ b: 0, led: 'dots:' + k, ms: 170 }); }
      q.push({ b: 0, led: 'dots:' + f.taps, ms: 100, hold: 500, label: '잠깐 기다리면…' }); q.push({ led: L, ms: 100, hold: 900, label: '기능 ' + f.id + ' 실행!' });
      ok = await c.play(q, say);
    }
    if (!ok || tok !== demoTok || !inCtrl()) return;
    if (f.id === 'G') { spd = (spd + 1) % 3; say('속도 ' + (spd + 1) + '단계 · ' + SPD[spd].nm); }
    else {
      const res = await robotDo(f.id);
      if (res === 'cancel' || !inCtrl()) return;
      if (res === 'empty') say('기능 칸 ' + f.id + ' 는 비어 있어요 — ⌨ 코드 탭 «🤖 내 코드를 진짜 로봇에 넣기» 에서 코드를 넣으면 움직여요');      // (공통검토 #60)
      else if (res === true && f.id === 'E') say('기능 E 실행! (로봇 몸통의 마이크로비트에서 A 를 빠르게 두 번 눌러도 돼요 — 조종기의 A 는 아니에요)');      // «A 빠르게 2번» 은 로봇 본체 기능이라 조종기 시범에서 뺐다 (공통검토 #16)
    }
    if (await c.play([{ ms: 1500 }, { a: 0, b: 0, tx: 0, ty: 0, led: 'num:' + n, ms: 400 }], null)) sayLater(1500);      /* (공통검토 #175) */
  }

  /* ---------- 화면 만들기 ---------- */
  function build() {
    const dv = $('ctDirs'); if (dv && !dv.children.length) DIRS.forEach(d => { const b = document.createElement('button'); b.type = 'button'; if (d.k === 'mid') { b.className = 'mid'; b.textContent = '·'; } else { b.innerHTML = d.ar + '<small>' + (d.nm || '내 동작') + '</small>'; b.title = 'A + ' + d.ar + ' 기울이기' + (d.nm ? '' : ' — 비어 있는 칸이에요. 코드 탭에서 내 코드를 넣으면 실행돼요 (칸 ' + d.slot + ')'); if (!d.nm) b.classList.add('diag'); } dv.appendChild(b); });
    const fv = $('ctFns'); if (fv && !fv.children.length) FNS.forEach(f => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>기능 ' + f.id + '</b> · ' + f.how + '<small>' + f.nm + '</small>'; fv.appendChild(b); });
    const pn = $('ctPlayNum'), pe = $('ctPlayEmergency');
    let playing = null;
    function numberChanged(n) {
      if (pending != null || tapN) { resetNumber(); act('복귀'); }
      if (playing && playing.n !== n) {
        CA()?.stop(); playing.button.textContent = playing.label; playing = null;
        say('번호 시범을 멈췄어요. 지금 번호는 ' + n + '번이에요.'); sayLater(1800);
      }
      syncLed(n);
    }
    async function playNumber(button) {
      const c = needCtrl(); if (!c) return;
      if (playing?.button === button) {
        c.stop(); c.led('num:' + curNum()); robotStop();
        button.textContent = playing.label; playing = null;
        say('번호 시범을 멈췄어요.'); sayLater(1800);
        return;
      }
      robotStop();
      if (playing) playing.button.textContent = playing.label;
      const n = numOut(), demo = { button, n, label: button.textContent };
      playing = demo; button.textContent = '■ 멈추기';
      try { if (await c.play(seqNumber(n, button === pe), say)) sayLater(1800); }
      finally { if (playing === demo) { playing = null; button.textContent = demo.label; } }
    }
    if (pn) pn.onclick = () => playNumber(pn);
    if (pe) pe.onclick = () => playNumber(pe);
    const ai = $('ctAtt');
    if (ai) {
      if (window.TeamNo) {
        lastN = window.TeamNo.get(); ai.value = String(lastN);
        window.TeamNo.onChange(n => { lastN = n; if (ai.value.trim() === '' || mod27(att()) !== n) { ai.value = String(n); numOut(); } numberChanged(n); });
      } else { lastN = curNum(); }
      // 숫자 칸의 기본 ▼가 0에서도 작동하도록 한 칸을 더 둔다.
      ai.min = '-1';
      // 숫자 단추를 누르는 동안만 경계를 넘긴다. 직접 쓴 51은 그대로 안내한다.
      let stepping = false;
      ai.addEventListener('pointerdown', e => { stepping = e.button === 0; });
      const endStep = () => { stepping = false; };
      window.addEventListener('pointerup', endStep, true);
      window.addEventListener('pointercancel', endStep, true);
      window.addEventListener('blur', endStep);
      ai.addEventListener('keydown', e => {
        endStep();
        if ((e.key === 'ArrowDown' && ai.valueAsNumber === 0) || (e.key === 'ArrowUp' && ai.valueAsNumber === 50)) {
          e.preventDefault();
          ai.value = e.key === 'ArrowDown' ? '50' : '0';
          ai.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      ai.addEventListener('input', () => {
        if (stepping && ai.value === '-1') ai.value = '50';
        else if (stepping && ai.value === '51') ai.value = '0';
        const raw = ai.value.trim(); if (!raw) return;      // 칸이 비어 있는 동안에는 TeamNo.set 을 하지 않는다
        const v = Number(raw); if (!Number.isFinite(v) || v < 0) return;
        const n = numOut(); lastN = n; numberChanged(n);
        if (window.TeamNo) window.TeamNo.set(n);
      });
      ai.addEventListener('blur', () => {
        const raw = ai.value.trim(), v = Number(raw);
        if (!raw || !Number.isFinite(v) || v < 0) { const orig = window.TeamNo ? window.TeamNo.get() : lastN; ai.value = String(orig); const n = numOut(); lastN = n; syncLed(n); }
      });
    }
    numOut();
  }
  const coachOpen = () => { const c = $('coach'); return !!c && c.getClientRects().length > 0; };      // 안내 창이 «있기만» 한 것과 «보이는 것» 은 다르다
  const inCtrl = () => document.body.dataset.mode === 'ctrl';      // 새로고침 직후 0.3초 안에 다른 탭으로 가면 조종기가 그 탭에 남던 것 (공통검토 #140)
  function onEnter(doShow) {
    clearEnter();
    if (!inCtrl() || direct) return;
    const c = CA();
    if (c) { if (doShow && !shown) c.show(); shown = true; c.led('num:' + curNum()); }
    numOut();
    status(hint());
  }
  function onLeave() { resetNumber(); practice(); clearEnter(); shown = false; ovHover = null; const cv = $('cv'); if (cv) cv.style.cursor = ''; say(''); robotStop(); const c = CA(); if (c) try { c.stop(); } catch (_) { } }
  let direct = null, running = null, monitor;
  /* 평소 안내는 바로 위 그림이 보여 준다. 글 줄은 지금 상태를 알릴 때만 나온다 */
  const status = text => { $('ctState').textContent = text; $('ctState').hidden = hintTexts.has(text); };
  const hintTexts = new Set();
  const hint = () => { const t = hintText(); hintTexts.add(t); return t; };
  const hintText = () => '• A 를 누르고 기울이기 → 걷기\n• B 를 누르고 기울이기 → 기능 A~D\n• B 를 연달아 누르기 → 기능 E·F·G\n• ' + (window.RobotUI?.connected?.() ? '로봇도 같이 움직여요' : '로봇을 연결하면 진짜 로봇도 같이 움직여요');
  const buttons = new Map();
  const names = new Map();
  const valid = () => !!direct && inCtrl() && !document.hidden && RobotUI.connected() &&
    RobotUI.link === direct.link && RobotUI.deviceId() === direct.id && direct.conn === direct.link.conn;
  function source(key,code) {
    const panel = $('ctSource'), pre = panel.querySelector('pre');
    panel.hidden = true;      // 이 단계에서는 코드를 보여 주지 않는다 — 동작 이름만 알려 준다
    if (panel.open) requestAnimationFrame(()=>{if (!panel.hidden && direct && panel.getBoundingClientRect().top < innerHeight) panel.scrollIntoView({block:'nearest'});});
    panel.querySelector('summary').textContent = names.get(key) + ' · 실행 코드';
    pre.replaceChildren();
    for (const text of String(code || '이 칸은 비어 있어요.').split(/\r?\n/)) {
      const row = document.createElement('span');
      row.textContent = text || ' ';
      pre.appendChild(row);
    }
    pre.scrollTop = 0;
    let current;
    return n => {
      if (!Number.isInteger(n)) return;
      current?.classList.remove('current');
      current = pre.children[n];
      if (!current) return;
      current.classList.add('current');
      const y = current.offsetTop;
      if (y < pre.scrollTop || y + current.offsetHeight > pre.scrollTop + pre.clientHeight)
        pre.scrollTop = Math.max(0,y - pre.clientHeight / 2);
    };
  }
  function paint() {
    const usb = !!direct;
    if (usb) tilt(DIRS.find(d=>d.slot && d.slot===running?.key));
    $('ctDirs').title = usb ? '한 번 누르면 동작 한 묶음을 실행해요.' : 'A를 누른 채 기울이면 그 방향으로 걸어요.';
    const mid = $('ctDirs').querySelector('.mid');
    mid.disabled = true;
    mid.textContent = running ? '실행 중' : '준비';
    mid.style.visibility = usb ? 'visible' : 'hidden';
    for (const [k,b] of buttons) {
      b.disabled = !!running;
      b.classList.toggle('playing',running?.key === k);
      b.title = !usb ? b.dataset.tip : k === 'G' ? '누를 때마다 속도가 한 단계씩 바뀌어요' : names.get(k) + ' 한 번 실행';
    }
    $('ctFns').classList.toggle('direct',usb);
    for (const [i,f] of FNS.entries()) {
      const b = $('ctFns').children[i];
      b.querySelector('b').nextSibling.textContent = usb ? '' : ' · ' + f.how;
      b.querySelector('small').textContent = usb && f.id !== 'G' && savedSlots()[f.id] ? '내 동작' : f.nm;
    }
  }
  function practice(message) {
    drop(false);
    clearInterval(monitor);
    const restore = direct && inCtrl();
    if (direct) {
      $('ctSec3').open = direct.functions;
      $('ctSec2').open = direct.directions;
    }
    direct = null;
    if (running) RobotUI.padCancel();
    if (restore) { robotStop(); tilt(null); }
    running = null;
    $('ctSource').hidden = true;
    paint();
    status(message || hint());
  }
  function enable() {
    if (!inCtrl() || direct) return;
    if (coachOpen()) return status('안내를 닫은 뒤 다시 끌어 주세요.');
    const why = window.RobotUI?.padReady?.();
    if (why || !window.RobotUI?.connected()) return status(why || '먼저 로봇을 연결해 주세요.');
    clearEnter(); robotStop(); CA()?.stop(); if (!shown) onEnter(true); say('');
    direct = {directions:$('ctSec2').open, functions:$('ctSec3').open,link:RobotUI.link, conn:RobotUI.link.conn, id:RobotUI.deviceId()};
    $('ctSource').hidden = true;
    status(hint());
    paint();
    monitor = setInterval(()=>{ if (!valid()) practice('USB 연결이 바뀌어 화면에서만 움직여요. 다시 끌면 이어져요.'); },250);
  }
  function press(key, demo) {
    if (!inCtrl() || running || drag) return;
    tryLive();      // 로봇이 연결돼 있으면 3D 조종기를 먼저 만지지 않아도 같이 움직인다
    if (key === 'G' && direct) { speedUp(); return; }      // 속도 조절은 동작이 아니다 — 3D 조종기의 B 네 번과 같은 길로 (연결 전에는 아래 시범)
    const code = codeOf(key);
    if (buttons.get(key)?.classList.contains('diag')) {
      if (!code) {
        const msg = '아직 코드가 없어요. 내 동작을 저장하면 이 칸이 채워져요.';
        if (typeof toast === 'function') toast(msg);
        else { say(msg); sayLater(3000); }
        act('대각선');
        return;
      }
      if (!direct || valid()) act('대각선');
    }
    if (!direct) return demo();
    if (!valid()) return practice('로봇 연결을 확인해 주세요.');
    const line = source(key,code);
    if (!code) return status('빈 칸이에요. 코드 탭에서 동작을 담아 주세요.');
    const session = direct;
    const job = running = {
      key, code, target:session.link, line, delay:SPD[spd].ms,
      valid:()=>running === job && session === direct && valid(),
      screen:()=>{ if (job.valid()) robotDo(key,code); },
      done:message=>{
        if (running !== job) return;
        running = null;
        paint();
        status(message);
        if (!job.target.ready) practice('USB 연결이 끊어졌어요.');
      }
    };
    paint();
    status(names.get(key) + ' · 실행 중');
    say(names.get(key) + ' · 실행 중'); sayLater(3000);
    RobotUI.padPlay(job).catch(()=>{ if (job === running) practice('로봇 연결과 코드를 확인해 주세요.'); });
  }
  // Choose a direction relative to the grab point, then commit once on release.
  let drag = null;
  /* 3D 조종기 위 안내: 버튼 옆 이름표 + 끌 때 방향 화살표 (화면 좌표는 3D 버튼 위치를 따라간다) */
  const ov = document.createElement('div'); ov.id = 'ctOv'; if (main) main.appendChild(ov);
  const ovCss = document.createElement('style');
  ovCss.textContent = `#ctOv{position:fixed;left:0;top:0;width:0;height:0;z-index:24;pointer-events:none;display:none}
@keyframes ctGlow{50%{box-shadow:0 0 16px 6px #ffd166}}
@keyframes ctFlow{to{stroke-dashoffset:-90}}
#ctOv .ctGlow{position:absolute;transform:translate(-50%,-50%);width:32px;height:32px;border:3px solid gold;border-radius:50%}
@media(prefers-reduced-motion:no-preference){
#ctOv .ctGlow,body.ctTourOn:not(#_) #side #ctDirs .diag:not(.filled){animation:ctGlow 1s infinite}
#ctOv line{animation:ctFlow 1.5s linear infinite}}
@media(prefers-reduced-motion:reduce){#ctOv svg{display:none}}
#ctOv .tag{position:absolute;transform:translate(-50%,0);white-space:nowrap;padding:3px 8px;border-radius:12px;background:#101626ee;border:1px solid #3a4a6e;color:#dbe4ff;font-size:12px;line-height:1.35;text-align:center}
#ctOv .tag b{color:#ffd166}#ctOv .tag.a{border-color:#4f9cff}#ctOv .tag.b{border-color:#54debb}
#ctOv .spd{position:absolute;transform:translate(-100%,0);padding:4px 10px;border-radius:12px;background:#101626cc;border:1px solid #3a4a6e;color:#bcd4ef;font-size:12px;white-space:nowrap}
#ctOv .spd i{font-style:normal;letter-spacing:2px;color:#ffd166}
#ctOv .sub{position:absolute;transform:translate(-50%,-100%);width:max-content;text-align:center;word-break:keep-all;font-size:12px;color:#8fa0c4;opacity:.8;text-shadow:0 1px 3px #000}
#ctOv .ar{position:absolute;transform:translate(-50%,-50%);min-width:26px;padding:2px 5px;border-radius:9px;background:#10162699;border:1px solid #3a4a6e;color:#9fb4d8;font-size:12px;text-align:center;white-space:nowrap}
#ctOv .abBtn{position:absolute;transform:translate(-50%,0);pointer-events:auto;cursor:pointer;padding:5px 16px;border-radius:14px;background:#ffd166;border:2px solid #fff;color:#241a00;font-size:14px;font-weight:800;animation:ctAB 1.1s ease-in-out infinite}
@keyframes ctAB{50%{box-shadow:0 0 14px 4px #ffd166bb}}
#ctOv .ar.on{background:#4f9cff;color:#071427;border-color:#fff;font-weight:700}`;
  document.head.appendChild(ovCss);
  const RING = [['N','↑','앞',0,-1],['NE','↗','',.7,-.7],['E','→','오른',1,0],['SE','↘','',.7,.7],['S','↓','뒤',0,1],['SW','↙','',-.7,.7],['W','←','왼',-1,0],['NW','↖','',-.7,-.7]];
  const FN4 = {N:'A',E:'B',S:'C',W:'D'};
  let ovHover = null;
  function ovDraw() {
    requestAnimationFrame(ovDraw);
    const tour = $('ctTourModel');
    if ($('ctTourGrid') && !ov._grid) {
      for (const [key, button] of buttons) {
        if (button.classList.contains('diag')) button.classList.toggle('filled', !!codeOf(key));
      }
    }
    ov._grid = !!$('ctTourGrid');
    const pos = inCtrl() && (tour || !coachOpen()) ? CA()?.buttons?.() : null;
    if (!pos) { if (ov._tour) { ov.replaceChildren(); ov._h = ''; ov._tour = false; } ov.style.display = 'none'; return; }
    ov.style.display = 'block';
    ov._tour = !!tour;
    { const r = $('cv').getBoundingClientRect(), clip = 'polygon('+[[r.left,r.top],[r.right,r.top],[r.right,r.bottom],[r.left,r.bottom]].map(p => p.map(v => Math.round(v)+'px').join(' ')).join(',')+')';
      if (ov._clip !== clip) ov.style.clipPath = ov._clip = clip; }      // 3D 화면을 옆으로 밀어도 설명이 왼쪽 창 위로 나오지 않게 (공통검토 #492)
    if (tour) {
      const r = $('cv').getBoundingClientRect();
      const x = (pos.A.x + pos.B.x)/2, y = (pos.A.y + pos.B.y)/2;
      const html = [pos.A,pos.B].map(p => '<i class="ctGlow" style="left:'+p.x+'px;top:'+p.y+'px"></i>').join('') +
        '<svg style="position:fixed;inset:0;width:100%;height:100%"><line stroke="#ffd166" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 14" x1="'+x+'" y1="'+y+'" x2="'+(r.left+r.width*.5)+'" y2="'+(r.top+r.height*.37)+'"/></svg>';
      if (ov._h !== html) { ov.innerHTML = html; ov._h = html; }
      return;
    }
    const btn = drag?.btn || ovHover, parts = [];
    const tag = (n, cls, dx, html) => parts.push('<div class="tag '+cls+'" style="left:'+(pos[n].x+dx)+'px;top:'+(pos[n].y-92)+'px">'+html+'</div>');
    {
      const r = $('cv').getBoundingClientRect();
      parts.push('<div class="spd" title="B 를 짧게 4번 누르면 바뀌어요" style="left:'+(r.right-14)+'px;top:calc(var(--barB,50px) + 7px)">속도 <i>'+'●'.repeat(spd+1)+'○'.repeat(2-spd)+'</i> '+SPD[spd].nm+'</div>');
    }
    if (!drag) {
      const r = $('cv').getBoundingClientRect();
      parts.push('<div class="sub" style="left:'+(r.left+r.width/2)+'px;top:'+(r.bottom-12)+'px;max-width:'+(r.width-16)+'px">🖱 버튼을 누른 채 끌면 조종기가 기울어져요 · 로봇을 연결하면 진짜 로봇이 움직여요</div>');
    }
    if (pending != null && !tapN) parts.push('<button type="button" class="abBtn" style="left:'+pos.B.x+'px;top:'+(pos.B.y+30)+'px">A+B</button>');
    if (!btn) {
      tag('A','a',-62,'<b>A</b> 누르고 기울이기<br>→ 걷기 (4방향)');
      tag('B','b',62,'<b>B</b> 누르고 기울이기 → 기능 A~D<br>연달아 누르기 → E·F·G');
    }
    if (btn) for (const [k,ar,nm,dx,dy] of RING) {
      if (btn === 'B' && !FN4[k]) continue;
      const label = btn === 'A' ? ar + (nm ? ' ' + nm : '') : ar + ' ' + FN4[k];
      parts.push('<div class="ar'+(drag?.dir?.k===k?' on':'')+'" style="left:'+(pos[btn].x+dx*66)+'px;top:'+(pos[btn].y+dy*66)+'px">'+label+'</div>');
    }
    const html = parts.join('');
    if (ov._h !== html) { ov.innerHTML = html; ov._h = html; }
  }
  requestAnimationFrame(ovDraw);
  ov.addEventListener('click', e => { if (!e.target.closest('.abBtn') || pending == null || tapN) return;
    const n = pending;
    resetNumber();
    act('확정');
    $('ctAtt').value = String(n);
    $('ctAtt').dispatchEvent(new Event('input', { bubbles:true }));
    const c = CA(); if (c) { c.set({a:1,b:1,tx:0,ty:0}); c.led('num:' + curNum()); setTimeout(() => c.set({a:0,b:0}), 400); } say('A+B 를 같이 눌렀어요 — 번호 ' + curNum() + '번 확정!'); sayLater(3000); });
  const ring = ['E','SE','S','SW','W','NW','N','NE'];
  function tilt(d, btn = 'A', led) {
    const c = CA();
    if (!c) return;
    c.set({a:d && btn==='A'?1:0,b:btn==='B'?1:0,tx:d?.tx || 0,ty:d?.ty || 0});
    c.led(led || (d && btn==='A' ? 'arr:'+d.k : btn==='B' ? 'blank' : 'num:'+(pending ?? curNum())));
  }
  const CARD = {N:'A', E:'B', S:'C', W:'D'};      // B + 위·오른쪽·아래·왼쪽 = 기능 A·B·C·D (조종기 펌웨어와 같다)
  const TAPS = {2:'E', 3:'F', 4:'G'};            // B 짧게 2·3·4번 = 기능 E·F·G
  let tapN = 0, tapT = 0;
  const act = a => window.dispatchEvent(new CustomEvent('ctrl:act', {detail: a}));
  // 로봇이 연결돼 있으면 모드를 고르지 않아도 바로 로봇까지 움직인다
  function tryLive() { if (!direct && inCtrl() && window.RobotUI?.connected?.()) enable(); }
  async function screenRun(key) {
    say(names.get(key) + ' · 실행 중'); sayLater(3000);
    const res = await robotDo(key);
    if (res === 'empty') { say(josa(names.get(key) || key, '은', '는') + ' 아직 비어 있어요 — 코드 탭에서 코드를 담으면 움직여요'); sayLater(3000); }
  }
  // 속도 단계를 한 칸 올린다(화면 로봇). 로봇이 연결돼 있으면 진짜 로봇의 단계도 같이 바꾼다
  let spdWait = false;
  async function speedUp() {
    if (spdWait) return;      // 앞의 답이 오기 전에 또 누르면 단계가 되돌아갔다
    const link = window.RobotUI?.connected?.() ? window.RobotUI.link : null;
    const why = link && window.RobotUI.padReady?.();
    if (why) { say(why); sayLater(3000); return; }
    spd = (spd + 1) % 3;
    let tail = '';
    if (link?.spd) {
      let r = null; spdWait = true;
      try { r = await link.spd(spd); } catch (_) { } finally { spdWait = false; }
      if (r === 'old') tail = ' · 로봇 프로그램이 예전 버전이라 화면만 바뀌었어요';
      else if (Number.isInteger(r)) { spd = r; tail = ' · 로봇도 같아요'; }
      else tail = ' · 로봇에는 전달하지 못했어요';
    }
    say('속도 ' + (spd + 1) + '단계 · ' + SPD[spd].nm + (tail || ' (화면 로봇)')); sayLater(3000);
  }
  function fire(key) {
    if (!inCtrl() || running) return;
    if (key === 'G') { speedUp(); return; }
    tryLive();
    if (direct) buttons.get(key)?.click(); else screenRun(key);
  }
  let pending = null, expiry = 0;
  function resetNumber() {
    clearTimeout(expiry);
    clearTimeout(tapT);
    pending = null;
    tapN = 0;
    syncLed(curNum());
  }
  window.addEventListener('ctrl:resetNumber', resetNumber);
  function changeNumber(delta) {
    pending = mod27((pending ?? curNum()) + delta);
    clearTimeout(expiry);
    syncLed(pending);
    say('임시 번호 ' + pending + '번 · 8초 안에 A+B로 확정해요.');
    expiry = setTimeout(() => {
      resetNumber();
      act('복귀');
      say('↩ 원래 번호 ' + curNum() + '번으로 돌아왔어요.');
      sayLater(2500);
    }, 8000);
    act(delta > 0 ? '+1' : '-1');
  }
  function tapB() {
    const c = CA(); tapN++;
    if (c) { c.set({a:0,b:1,tx:0,ty:0}); c.led('dots:' + tapN); setTimeout(()=>{ if (!drag) c.set({b:0}); },130); }
    say('B ' + tapN + '번');
    clearTimeout(tapT);
    tapT = setTimeout(()=>{
      const n = tapN; tapN = 0; if (!inCtrl() || document.hidden) return;
      tilt(null, 'A'); say(''); act('B연타:' + n);
      if (TAPS[n]) return fire(TAPS[n]);
      changeNumber(n === 1 ? 1 : -1);
    },400);
  }
  function drop(commit) {
    if (!drag) return;
    const {id,dir,btn,moved} = drag;
    drag = null;
    try { $('cv').releasePointerCapture(id); } catch (_) { }
    say('');
    if (commit && dir) { tilt(null, 'A'); act((btn === 'A' ? 'A끌기:' : 'B끌기:') + dir.k); return fire(btn === 'A' ? dir.slot : CARD[dir.k]); }
    if (commit && btn === 'B' && !moved) return tapB();
    tilt(null, 'A');
  }
  function bindModel() {
    $('ctSec2').before($('ctSource'));
    const canvas = $('cv');
    const move = e => {
      if (!drag || drag.id !== e.pointerId) return;
      e.stopImmediatePropagation();
      const x=e.clientX-drag.x, y=e.clientY-drag.y, far = Math.hypot(x,y) >= 24;
      if (far) drag.moved = true;
      const key = ring[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8];
      let d = far ? DIRS.find(item=>item.k===key) : null;
      if (d && drag.btn === 'B' && !CARD[d.k]) d = null;      // B 는 위·아래·좌·우만 (대각선은 취소 — 실제 조종기와 같다)
      if (drag.dir===d && drag.far===far) return;
      drag.dir = d; drag.far = far;
      if (drag.btn === 'A') {
        tilt(d, 'A');
        say(d ? d.ar+' '+names.get(d.slot)+(codeOf(d.slot)?' · 놓으면 실행':' · 빈 칸') : '걷고 싶은 방향으로 끌어 기울여 보세요');
      } else {
        tilt(d, 'B', d ? 'let:'+CARD[d.k] : 'blank');
        say(d ? names.get(CARD[d.k])+' · 놓으면 실행' : (far ? '위·아래·왼쪽·오른쪽으로만 기울여요 (대각선은 취소)' : '기능을 고르려면 끌어 기울여 보세요 · 짧게 누르면 연타 횟수가 세져요'));
      }
    };
    canvas.addEventListener('pointerdown',e=>{
      if (!inCtrl() || running || drag || !e.isPrimary || e.button!==0) return;
      const btn = CA()?.part(e.clientX,e.clientY,true);
      if (btn !== 'A' && btn !== 'B') return;      // 버튼이 아닌 곳은 화면 돌리기에 맡긴다
      e.preventDefault();e.stopImmediatePropagation();
      CA()?.stop(); robotStop();
      tryLive();
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,btn,dir:null,moved:false,far:false};
      if (btn === 'B') CA().set({a:0,b:1}); else CA().set({a:1,b:0});
      move(e);
    },true);
    canvas.addEventListener('pointermove',e=>{
      move(e);
      if (!drag && inCtrl()) { const p = CA()?.part(e.clientX,e.clientY,true); ovHover = p; canvas.style.cursor = p ? 'grab' : ''; }
    },true);
    canvas.addEventListener('pointerup',e=>{
      if (drag?.id!==e.pointerId) return;
      move(e);
      const r=canvas.getBoundingClientRect();
      drop(e.clientX>=r.left && e.clientX<r.right && e.clientY>=r.top && e.clientY<r.bottom);
    },true);
    for (const event of ['pointercancel','lostpointercapture'])
      canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drop(false);},true);
  }

  function bindPad() {
    bindModel();
    window.addEventListener('studio:guide',()=>{if (direct) practice();});
    for (const [i,d] of DIRS.entries()) {
      if (!d.slot) continue;
      const b = $('ctDirs').children[i];
      b.dataset.tip = b.title;
      names.set(d.slot,d.nm ? d.nm + ' 걷기' : '비스듬히 걷기');
      buttons.set(d.slot,b);
      b.onclick = ()=>press(d.slot,()=>playDir(d));
    }
    for (const [i,f] of FNS.entries()) {
      const b = $('ctFns').children[i];
      names.set(f.id,'기능 ' + f.id + ' · ' + f.nm);
      buttons.set(f.id,b);
      b.dataset.tip = b.title;
      b.onclick = ()=>press(f.id,()=>playFn(f));
    }
    const keys = {ArrowUp:'1',ArrowDown:'2',ArrowLeft:'3',ArrowRight:'4'};
    let tabByKey = false;      // 탭 줄을 키보드로 옮기는 중인가
    window.addEventListener('pointerdown',()=>{ tabByKey = false; },true);
    window.addEventListener('keydown',e=>{
      if (e.key==='Tab' || !inCtrl() && e.target.closest?.('[role="tablist"]')) tabByKey = true;
      if (drag && e.key==='Escape') { drop(false); return; }
      if (!inCtrl() || (!direct && !window.RobotUI?.connected?.()) || e.isComposing || e.ctrlKey || e.altKey || e.metaKey ||
          e.target.closest?.('input,select,textarea,[contenteditable="true"]') ||
          window.studioPopup?.() || document.getElementById('coach')?.getClientRects().length) return;
      if (keys[e.code] && (e.target.closest?.('[role="menu"]') || tabByKey && e.target.closest?.('[role="tablist"]'))) return;      // 키보드로 탭을 고르는 화살표가 진짜 로봇을 움직였다 (마우스로 탭을 누른 뒤의 화살표는 로봇 조종)
      const key = keys[e.code] || (/^Key[A-G]$/.test(e.code) && e.code.slice(3));
      if (!key && !(e.code==='Enter' && e.target.closest?.('#ctDirs,#ctFns'))) return;
      if (!key && !e.repeat) return;
      if (key && !e.repeat && !running) tryLive();
      if (!direct) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (key && !e.repeat && !running) buttons.get(key).click();
    },true);
    const exit = ()=>{
      if (tapN) { clearTimeout(tapT); tapN = 0; tilt(null,'A'); say(''); }      // 세고 있던 B 연타를 버린다 — 창을 떠난 뒤 로봇이 움직일 수 있었다
      if (direct) practice();
    };
    window.addEventListener('studio:usbGone',exit);
    window.addEventListener('blur',exit);
    window.addEventListener('pagehide',exit);
    document.addEventListener('visibilitychange',()=>{if (document.hidden) exit();});
    paint();
  }

  setInterval(() => { if (inCtrl() && !drag && !running && hintTexts.has($('ctState').textContent)) { const t = hint(); if ($('ctState').textContent !== t) status(t); } }, 1000);
  build(); bindPad();
  let was = document.body.dataset.mode;
  new MutationObserver(() => { const now = document.body.dataset.mode; if (now === was) return; if (now === 'ctrl') onEnter(false); else if (was === 'ctrl') onLeave(); was = now; }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  if (was === 'ctrl') enterT = setTimeout(() => { enterT = 0; onEnter(true); }, 300);        // 이 탭에서 새로고침했을 때 (그전에 시범을 누르면 needCtrl 이 취소)
})();
