/* pouch.js — 👝 코드 주머니 · 빈 줄 없애기 (2026-12-05 연수 뒤 선생님 제안)
   · 동작 예시를 «주머니에 담기» 하면 카드 한 장(작은 주머니)이 된다. 카드마다 이름 · 반복 ×N · 배속 · 코드 보기·고치기(▾) · 순서(▲▼) · 미리 보기 · 빼기
   · 카드를 줄 세운 목록이 «큰 줄기» — «📥 입력창에 넣기» 로 순서대로 이어 붙이고, 반복은 for 로 감싸 입력창에 넣는다
   · 내 코드(입력창 전체 또는 고른 부분)도 담을 수 있다. 주머니는 이 브라우저(robot_pouch)에 남고 «내 작업» 파일에도 들어간다
   · «빈 줄 없애기»: 입력창의 빈 줄만 지운다 (// 설명 줄은 남긴다). ↶ 되돌리기 가능 */
(function () {
  'use strict';
  const KEY = 'robot_pouch', MAXN = 50, $ = id => document.getElementById(id);
  const tst = t => { try { if (typeof toast === 'function') toast(t); } catch (e) { } };
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '코드';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clampN = v => { const count = parseInt(v, 10); return Number.isFinite(count) ? Math.max(0, Math.min(MAXN, count)) : 1; };
  const MIN_SPEED = 0.25, MAX_SPEED = 3;
  const parseSp = (value, fallback = 1) => { const speed = Number(value); return speed >= MIN_SPEED && speed <= MAX_SPEED ? speed : fallback; };
  const cardTag = c => { const sp = parseSp(c.sp); return c.name + (c.n !== 1 ? ' ×' + c.n : '') + (sp !== 1 ? ' · ' + sp + '배속' : ''); };
  const parseBag = raw => { try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v.filter(c => c && typeof c.code === 'string').map(c => { const o = { name: clean(c.name), code: c.code, n: clampN(c.n), sp: parseSp(c.sp) }; if (typeof c.orig === 'string') o.orig = c.orig; return o; }) : []; } catch (_) { return []; } };
  let bag = [], openI = -1, editT = 0, editP = null;
  try { bag = parseBag(WorkStorage.getItem(KEY)); } catch (e) { }
  let saveWarned = false;
  const save = () => { try { bag.length ? WorkStorage.setItem(KEY, JSON.stringify(bag)) : WorkStorage.removeItem(KEY); saveWarned = false; } catch (e) { if (!saveWarned) { saveWarned = true; tst('⚠ 브라우저 저장 공간이 부족해 새로고침하면 사라질 수 있어요. 큰 카드를 빼거나 «💾 저장»으로 남겨요.'); } } };      /* 조용히 사라지던 것 (공통검토 #150) */
  function updateSpeed(input, card) {
    const speed = parseSp(input.value, null);
    if (speed === null) return false;
    input.classList.toggle('on', speed !== 1);
    if (card.sp !== speed) { card.sp = speed; save(); }
    return true;
  }

  const stripSetup = /^\s*(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^)]*\)\s*;?\s*(?:\/\/.*)?$/;
  const workLine = /^(\s*(?:await\s+)?Work\s*\()([^)]*)(\))/;
  const pauseLine = /^(\s*(?:await\s+)?(?:basic\s*\.\s*)?pause\s*\(\s*)(\d+(?:\.\d+)?|\.\d+)(\s*\))/;

  function repeatBody(body, count) {
    if (count === 1) return body;
    if (count > 1 && /^\s*WorkLst\s*=/m.test(body)) return Array(count).fill(body).join('\n');
    let name = 'r', suffix = 2;
    while (new RegExp('\\b' + name + '\\b').test(body)) name = 'r' + suffix++;
    return 'for (let ' + name + ' = 0; ' + name + ' < ' + count + '; ' + name + '++) {\n'
      + body.split('\n').map(line => line.trim() ? '    ' + line : line).join('\n') + '\n}';
  }

  function rewriteSpeed(row, target) {
    if (row.speed === 1) return row.text;
    const work = row.syntax.match(workLine);
    if (work) {
      const values = work[2].split(',');
      if (values.length < 12 || values.length > 13 || !values.slice(0, 12).every(value => value.trim() && Number.isFinite(Number(value)))) return row.text;
      const raw = values.length === 13 ? values[12].trim() : '10';
      if (!raw || !Number.isFinite(Number(raw))) return row.text;
      const speed = target ?? Math.max(1, Math.round((Math.max(1, Math.floor(Number(raw))) + 1) / row.speed) - 1);
      const close = work[0].length - 1;
      if (values.length === 12) {
        const separator = /^\s/.test(values[1]) ? ', ' : ',';
        return row.text.slice(0, close) + separator + speed + row.text.slice(close);
      }
      const at = close - values[12].length + values[12].indexOf(raw);
      return row.text.slice(0, at) + speed + row.text.slice(at + raw.length);
    }
    const pause = row.syntax.match(pauseLine);
    if (!pause) return row.text;
    const ms = target ?? Math.max(1, Math.round(Number(pause[2]) / row.speed));
    return row.text.slice(0, pause[1].length) + ms + row.text.slice(pause[1].length + pause[2].length);
  }

  function canRepeatLine(line) {
    if (!line || motionReset.test(line)) return true;
    const call = line.match(/^(?:await\s+)?(?:Work|(?:basic\s*\.\s*)?pause|strip\s*\.\s*setBrightness)\s*\(([^()]*)\)\s*;?$/);
    if (call) return call[1].split(',').every(arg => arg.trim() && Number.isFinite(Number(arg)));
    return /^(?:delay\s*=\s*\d+|복귀\s*\(\s*\)|strip\s*\.\s*showColor\s*\(\s*neopixel\s*\.\s*rgb\s*\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)\s*\))\s*;?$/.test(line);
  }

  // 같은 for 줄에서 서로 다른 단계 수가 필요할 때만 해당 반복을 다시 쓴다.
  function renderVariableLoops(rows) {
    const root = { children: [], safe: true };
    const stack = [root];
    function add(node) {
      const parent = stack[stack.length - 1];
      parent.children.push(node);
      parent.varies = parent.varies || node.varies;
      parent.safe = parent.safe && node.safe;
    }
    for (const row of rows) {
      const line = row.syntax.trim();
      const loop = line.match(motionFor);
      if (loop) {
        if (loop[1] !== loop[3] || loop[1] !== loop[6]) return null;
        stack.push({
          opener: row.text, count: Math.max(0, Number(loop[5]) - Number(loop[2]) + (loop[4] === '<=' ? 1 : 0)),
          children: [], safe: !/\/\*|\*\//.test(row.text),
        });
      } else if (line === '}' && stack.length > 1) {
        const closed = stack.pop();
        closed.closer = row.text;
        closed.safe = closed.safe && !/\/\*|\*\//.test(row.text);
        if (closed.varies && !closed.safe) return null;
        add(closed);
      } else {
        row.varies = row.plan.some(value => value !== row.plan[0]);
        row.safe = canRepeatLine(line);
        add(row);
      }
    }
    if (stack.length !== 1) return null;

    function render(nodes) {
      return nodes.map(node => {
        if (!node.children) {
          const value = node.varies ? node.plan[node.next++] : node.plan[0];
          return rewriteSpeed(node, value);
        }
        if (!node.varies) return [node.opener, render(node.children), node.closer].join('\n');
        const chunks = [];
        for (let i = 0; i < node.count; i++) {
          const body = render(node.children);
          const last = chunks[chunks.length - 1];
          if (last && last.body === body) last.count++;
          else chunks.push({ body, count: 1 });
        }
        return chunks.map(chunk => repeatBody(chunk.body, chunk.count)).join('\n');
      }).join('\n');
    }
    return render(root.children);
  }

  function scaleProgram(rows) {
    const source = rows.map(row => row.text).join('\n');
    if (rows.every(row => row.speed === 1)) return source;
    const steps = parseMotion(source, Number(($('pDelay') || {}).value) || 25);
    const syntax = noBlockCmt(source).split('\n');
    rows.forEach((row, i) => { row.syntax = syntax[i].replace(/\/\/.*$/, ''); row.plan = []; row.next = 0; });
    if (steps.cutLine) return rows.map(row => rewriteSpeed(row)).join('\n');

    let previousSpeed = 1, remainingMs = 0;
    for (const step of steps) {
      if (step.t !== 'work' && step.t !== 'pause') continue;
      const row = rows[step.ln];
      if (step.t === 'pause' && !pauseLine.test(row.syntax)) continue;
      if (row.speed !== previousSpeed) remainingMs = 0;
      previousSpeed = row.speed;
      if (row.speed === 1) continue;

      const isWork = step.t === 'work';
      const originalUnits = isWork ? Math.floor(step.sp) + 1 : step.ms;
      const ideal = originalUnits / row.speed;
      const unitMs = isWork ? step.ms / originalUnits : 1;
      const minimum = isWork ? 2 : 1;
      const low = Math.max(minimum, Math.floor(ideal)), high = Math.max(minimum, Math.ceil(ideal));
      // Choose the closest running total, accounting for the duration of this command's unit.
      const units = remainingMs + (ideal - (low + high) / 2) * unitMs >= -1e-9 ? high : low;
      remainingMs += (ideal - units) * unitMs;
      row.plan.push(isWork ? units - 1 : units);
    }

    if (rows.some(row => row.plan.some(value => value !== row.plan[0]))) {
      // Keep unsupported loop bodies intact and use the original one-line rounding there.
      return renderVariableLoops(rows) ?? rows.map(row => rewriteSpeed(row)).join('\n');
    }
    return rows.map(row => rewriteSpeed(row, row.plan[0])).join('\n');
  }

  function compile(list, prefix = '', suffix = '') {
    let setup = '';
    const hasSetup = (prefix + '\n' + suffix).split('\n').some(line => stripSetup.test(line));
    const rows = [];
    const add = (text, speed = 1) => text.split('\n').forEach(line => rows.push({ text: line, speed }));
    if (prefix) add(prefix);
    for (const card of list) {
      const body = card.code.split('\n').filter(line => {
        if (!stripSetup.test(line)) return true;
        if (!setup) setup = line.trim();
        return false;
      }).join('\n').replace(/\s+$/, '').replace(/^\s*\n/, '');
      add('// ▼ ' + card.name);
      add(repeatBody(body, card.n), card.n === 0 ? 1 : parseSp(card.sp));
      add('// ▲');
    }
    if (setup && !hasSetup) rows.unshift({ text: setup, speed: 1 });
    const placed = scaleProgram(rows);
    return suffix ? placed + '\n' + suffix : placed;
  }
  function preview(code, what) {
    if (!code.trim()) return;
    if (!parseMotion(code, Number($('pDelay')?.value) || 25).length) { tst('실행할 동작이 없어요. 0회 반복은 건너뛰어요.'); return; }
    if (typeof ensureRobot === 'function' && !ensureRobot()) return;
    try { if (typeof ensureFlat === 'function') ensureFlat(); } catch (e) { }
    if (typeof lintBlock === 'function' && lintBlock(code)) return;
    tst('«' + what + '» 미리 보기 — 입력창은 그대로예요');
    window.EXPREVIEW = true; runMotion(code, Number(($('pDelay') || {}).value) || 25);
  }
  /* 카드를 한 번 하고 나면 처음 자세와 몇 도 어긋나는지 (Work 는 «얼마나 더 움직일지» 라 반복하면 쌓인다). for·while 이 있으면 계산하지 않는다 */
  function drift(code) {
    code = String(code).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');      /* 주석 속 «복귀()» 설명에 속아 경고가 사라졌다 (공통검토 #163) */
    if (/\b(for|while)\b/.test(code) || /^\s*WorkLst\s*=/m.test(code)) return 0; const t = new Array(12).fill(0);
    for (const m of code.matchAll(/^\s*Work\s*\(([^)]*)\)/gm)) m[1].split(',').slice(0, 12).forEach((a, i) => { const x = Number(a); if (isFinite(x)) t[i] += x; });
    if (/복귀\s*\(/.test(code)) return 0; return Math.max(...t.map(Math.abs));
  }
  function uniq(name) { let n = clean(name), k = 2; const has = x => bag.some(c => c.name === x); if (!has(n)) return n; while (has(n + ' (' + k + ')')) k++; return n + ' (' + k + ')'; }

  /* ---------- 화면 ---------- */
  const css = document.createElement('style');
  css.textContent = '#pouchBox .pcList{display:flex;flex-direction:column;gap:4px;margin:4px 0}'
    + '#pouchBox .pcCard{display:flex;flex-direction:column;background:#1b2338;border:1px solid #33416a;border-radius:8px;padding:3px 4px;touch-action:manipulation}'      /* 태블릿에서 카드를 두 번 눌러도 화면이 확대되지 않게 */
    + '#pouchBox .pcCard.open{border-color:#5b86e0}'
    + '#pouchBox .pcCard.hasErr{border-color:#a34848}'
    + '#pouchBox .pcCard.open.hasErr{border-color:#d9534f}'
    + '#pouchBox .pcRow{display:flex;flex-wrap:wrap;align-items:center;gap:3px}'
    + '#pouchBox .pcNo{min-width:16px;text-align:center;font-size:11px;color:#9aa6c4}'
    + '#pouchBox .pcName{flex:1;min-width:min(92px,45%);font-size:12.5px;padding:2px 4px;background:#11182a;color:#e8ecf5;border:1px solid #2b3858;border-radius:5px}'
    + '#pouchBox .pcRep{display:flex;align-items:center;font-size:12px;color:#ffd166;gap:1px}'
    + '#pouchBox .pcN{width:38px;font-size:12px;padding:1px 2px;background:#11182a;color:#ffd166;border:1px solid #2b3858;border-radius:5px;text-align:center}'
    + '#pouchBox .pcSpeed{display:flex;align-items:center;flex:none;gap:2px;font-size:11.5px;color:#cfe0ff}'
    + '#pouchBox .pcSp{width:49px;font-size:inherit;padding:1px 3px;background:#11182a;color:inherit;border:1px solid #2b3858;border-radius:5px;text-align:right;appearance:textfield}'
    + '#pouchBox .pcSp::-webkit-inner-spin-button,#pouchBox .pcSp::-webkit-outer-spin-button{appearance:none;margin:0}'
    + '#pouchBox .pcSp.on{color:#ffd166;border-color:#5b86e0}'
    + '#pouchBox .pcCard button{padding:1px 5px;font-size:12px;min-width:0;line-height:1.4}'
    + '#pouchBox .pcCard.open button[data-k="open"]{color:#ffd166;border-color:#5b86e0}'
    + '#pouchBox .pcEdit{margin-top:4px;padding-top:4px;border-top:1px dashed #33416a}'
    + '#pouchBox .pcCode{display:block;width:100%;box-sizing:border-box;background:#0e121a;color:#e8ecf5;border:1px solid #3a4560;border-radius:6px;padding:5px 6px;font:12px/1.4 Consolas,ui-monospace,monospace;resize:vertical;white-space:pre;tab-size:4}'
    + '#pouchBox .pcFoot{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;margin-top:4px;min-height:20px}'
    + '#pouchBox .pcErr{flex:1;min-width:0;font-size:11.5px;color:#ff8a80;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}'
    + '#pouchBox .pcCard .pcOrig{flex:none;font-size:11.5px;padding:1px 6px;color:#ffd166;border-color:#5a4a24;background:#262015}'
    + '#pouchBox .pcCard .pcOrig:hover{background:#3a2f1a;border-color:#ffd166}'
    + '#pouchBox .pcCnt{color:#ffd166;font-weight:700}'
    + '#pouchBox .pcWarn{color:#ffb347;font-size:13px;cursor:help}'
    + '#pouchBox .pcErrMark{color:#ff8a80;font-size:13px;cursor:pointer;line-height:1}'
    /* 창: 3D 화면 오른쪽에 떠 있는 메모장 — 제목 줄을 끌어 옮기고, ─ 접기 · ✕ 닫기, 오른쪽 아래 모서리로 크기 바꾸기 (2026-12-06 선생님) */
    + '#pouchBox{position:absolute;top:56px;right:12px;z-index:25;width:340px;min-width:min(220px,calc(100% - 12px));max-width:calc(100% - 12px);display:none;flex-direction:column;background:#141a2b;border:1px solid #4a5d94;border-radius:10px;box-shadow:0 8px 26px #000b;font-size:12.5px;color:#e8ecf5;max-height:var(--pcMaxHeight,calc(100% - 64px))}'
    + 'body[data-mode="code"] #pouchBox:not(.off),body[data-mode="show"] #pouchBox:not(.off){display:flex}'
    + '#pouchBox .pcBar{display:flex;flex-shrink:0;align-items:center;gap:6px;padding:6px 6px 6px 10px;background:linear-gradient(#2a3658,#1f2944);border-bottom:1px solid #3a4a78;border-radius:10px 10px 0 0;cursor:grab;user-select:none;touch-action:none;font-weight:700;color:#cfe0ff}'
    + '#pouchBox .pcBar:active{cursor:grabbing}#pouchBox .pcTitle{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#pouchBox .pcWinB{width:24px;height:22px;padding:0;min-width:0;border-radius:5px;border:1px solid #44557f;background:#1a2340;color:#cfe0ff;font-size:12px;line-height:1;cursor:pointer}'
    + '#pouchBox .pcWinB:hover{background:#2c3a63}#pouchBox .pcWinB.x:hover{background:#a33;border-color:#c55}'
    + '#pouchBox .pcBody{box-sizing:border-box;padding:6px 8px 22px;overflow:auto;min-height:0;height:390px}'
    + '#pouchBox.min{border-radius:10px}#pouchBox.min .pcBody{display:none}#pouchBox.min .pcBar{border-bottom:0;border-radius:10px}'
    + '#pouchBox .sbRow{display:flex;gap:4px;margin-top:5px}#pouchBox .sbRow button{flex:1}'
    + '#pouchDock{width:100%;margin:4px 0}#pouchDock.on{border-color:#ffd166}'
    /* 입력창에 바로 — «🛠 도구» 안에 접혀 있어 잘 안 쓰던 단추를 늘 떠 있는 창에 (2026-12-06 선생님). 공연 탭(클립 코드)에서는 숨긴다 */
    + '#pouchBox .pcSep{display:flex;align-items:center;gap:6px;margin:9px 0 2px;color:#8ea0c8;font-size:11.5px}#pouchBox .pcSep:before,#pouchBox .pcSep:after{content:"";flex:1;border-top:1px dashed #44557f}'
    + '#pouchBox .pcQuick button{font-size:12px;padding:4px 2px}#pouchBox .pcQuick .pcDanger{border-color:#a34848;color:#ffb3b3}#pouchBox .pcQuick .pcDanger:hover{background:#4a1f26}'
    + 'body[data-mode="show"] #pouchBox .pcQuick{display:none}'
    + '#pouchBox .pcPalette{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}#pouchBox [hidden]{display:none!important}'
    + '#pouchBox .pcToolbox{margin-bottom:9px;border-bottom:1px solid #34415d;padding-bottom:8px}'
    + '#pouchBox .pcSectionTitle{display:block;margin:3px 0 6px;color:#e1ebff;font-size:13px}'
    + '#pouchBox .pcCategories{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}'
    + '#pouchBox .pcCategories button{padding:5px 2px;min-width:0;border-bottom:2px solid #7eacff}'
    + '#pouchBox #pouchShowColor{border-bottom-color:#ed8bb5}#pouchBox #pouchShowFlow{border-bottom-color:#76d6b0}'
    + '#pouchBox .pcCategories [aria-expanded="true"]{background:#34496e;color:#fff}'
    + '#pouchBox .pcDrawer{max-height:185px;overflow:auto;margin-top:5px;padding:4px 2px}'
    + '#pouchBox .pcMotionLinks{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0}'
    + '#pouchBox .pcMotionLinks button{padding:4px 6px;font-size:12px}'
    + '#pouchBox .pcScreenReader{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}'
    + '#pouchBox .pcPlace{display:none}body.codeCanvasAvailable #pouchBox .pcPlace{display:inline-block}'
    + 'body.codeCanvasAvailable #pouchBox .pcNo{cursor:grab}body.codeCanvasAvailable #pouchBox .pcNo:before{content:"⠿ ";color:#b5d9ff}#pouchBox .pcNo{user-select:none}'
    + '#pouchRepeatBox{padding:6px;margin:5px 0;border:1px solid #3a4a78;border-radius:6px}#pouchRepeatChoices label{display:block;overflow-wrap:anywhere}'
    + '#pouchBox .pcWait{align-items:center;flex-wrap:wrap}#pouchBox .pcWait label{display:flex;align-items:center;gap:4px;font-size:12px}#pouchBox .pcWait input{width:5.5em}'
    + '#pouchBox .pcResize{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;touch-action:none;z-index:2;border-radius:0 0 10px 0}'
    + '#pouchBox .pcResize::after{content:"";position:absolute;right:4px;bottom:4px;width:10px;height:10px;background:linear-gradient(135deg,transparent 35%,#6a7eb0 35%,#6a7eb0 48%,transparent 48%,transparent 65%,#6a7eb0 65%,#6a7eb0 78%,transparent 78%)}'
    + '#pouchBox .pcResizeLeft{left:0;right:auto;cursor:nesw-resize;transform:scaleX(-1)}'
    + '#pouchBox.min .pcResize{display:none}'
    + '@media (pointer:coarse){#pouchBox .pcName{min-width:80px}#pouchBox .pcCard button{min-width:32px;min-height:32px;padding:4px 6px}#pouchBox .pcWinB{min-width:32px;min-height:32px;width:32px;height:32px}#pouchBox .pcBody{padding-bottom:32px}#pouchBox .pcResize{width:32px;height:32px}}';
  document.head.appendChild(css);

  const editorTools = document.querySelector('.codeEditorTools'); if (!editorTools) return;
  const box = document.createElement('div'); box.id = 'pouchBox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '코드 주머니');
  box.innerHTML = '<div class="pcBar" title="끌어서 옮겨요 · 두 번 누르면 제자리로"><span class="pcTitle">👝 코드 주머니 <span class="pcCnt" id="pouchCnt"></span></span>'
    + '<button type="button" class="pcWinB" id="pouchMin" title="접기 / 펴기" aria-label="주머니 창 접기">─</button><button type="button" class="pcWinB x" id="pouchX" title="닫기 — 왼쪽 «👝 코드 주머니» 단추로 다시 열어요" aria-label="주머니 창 닫기">✕</button></div>'
    + '<div class="pcBody"><section id="pouchGroupEditor" aria-labelledby="pouchGroupTitle" hidden>'
    + '<strong class="pcSectionTitle" id="pouchGroupTitle"></strong><div class="pcGroupFields">'
    + '<label>묶음 이름 <input id="pouchGroupName" maxlength="40" required></label>'
    + '<label>반복 횟수 <input id="pouchGroupCount" type="number" min="0" max="4000" step="1" required> 회</label></div></section>'
    + '<section class="pcToolbox" aria-label="블록 꾸러미"><strong class="pcSectionTitle">블록 꾸러미</strong>'
    + '<div class="pcCategories" role="group" aria-label="블록 종류">'
    + '<button type="button" id="pouchAddMotion" aria-expanded="true" aria-controls="pouchMotionBox">동작</button>'
    + '<button type="button" id="pouchShowColor" aria-expanded="false" aria-controls="pouchColorSlot">불빛</button>'
    + '<button type="button" id="pouchShowFlow" aria-expanded="false" aria-controls="pouchFlowBox">쉬기·반복</button></div>'
    + '<div id="pouchMotionBox" class="pcDrawer"><div id="pouchBasicMotions" class="pcPalette"></div>'
    + '<div class="pcMotionLinks"><button type="button" id="pouchAddHome">복귀 담기</button><button type="button" id="pouchDictionary">갤러리에서 고르기</button></div>'
    + '<details><summary>다른 동작</summary><div id="pouchOtherMotions" class="pcPalette"></div></details></div>'
    + '<div id="pouchColorSlot" class="pcDrawer" hidden></div>'
    + '<div id="pouchFlowBox" class="pcDrawer" hidden><div class="pcPalette">'
    + '<button type="button" id="pouchShowWait" aria-expanded="false" aria-controls="pouchWaitBox">쉬기 담기</button>'
    + '<button type="button" id="pouchShowRepeat" aria-expanded="false" aria-controls="pouchRepeatBox">반복으로 묶기</button></div>'
    + '<div id="pouchWaitBox" class="sbRow pcWait" hidden><label>쉬는 시간(ms) <input id="pouchWaitMs" type="number" min="1" step="1" required value="500"></label><button id="pouchWaitAdd" type="button">담기</button></div>'
    + '<div id="pouchRepeatBox" hidden><div id="pouchRepeatChoices"></div><button id="pouchRepeatAdd" type="button">고른 카드 2번 반복</button><p id="pouchRepeatNote" role="status"></p></div></div>'
    + '</section><div id="pouchAdded" class="pcScreenReader" role="status"></div>'
    + '<section class="pcTray" aria-labelledby="pouchTrayTitle"><strong class="pcSectionTitle" id="pouchTrayTitle">담은 카드</strong>'
    + '<div class="pcList" id="pouchList"></div><ol id="pouchGroupCards" hidden></ol>'
    + '<p id="pouchTrayEmpty">여기에 블록을 담아요</p></section>'
    + '<div id="pouchGroupActions" hidden><button type="button" id="pouchGroupCancel">취소</button><button id="pouchGroupApply" class="pri" type="button">이 묶음에 적용</button></div>'
    + '<div class="sbRow"><button type="button" id="pouchMine" title="입력창의 코드(일부를 골라 두면 고른 부분만)를 카드로 담아요">＋ 내 코드 담기</button><button type="button" id="pouchPlay" title="주머니 전체를 순서대로 로봇이 해 봐요 — 입력창은 그대로예요">▶ 전체 미리 보기</button></div>'
    + '<div class="sbRow"><button type="button" id="pouchPut" class="sbBlue" title="카드를 순서대로 이어 붙여(반복은 for 로 감싸고 배속도 맞춰서) 입력창에 넣어요">📥 입력창에 넣기</button><button type="button" id="pouchClear" title="주머니의 카드를 모두 빼요">비우기</button></div>'
    + '<div class="pcQuick"><div class="pcSep">입력창에 바로</div><div class="sbRow">'
    + '<button type="button" id="pqFix" title="모터별 합계가 0이 되도록 되돌리는 Work 한 줄을 입력창 끝에 붙여요">보정 Work</button>'
    + '<button type="button" id="pqClear" class="pcDanger" title="입력창의 코드를 모두 지워요 (지운 뒤 «↶ 되돌리기» 로 되돌릴 수 있어요)">입력 지우기</button></div></div></div>'
    + '<div class="pcResize pcResizeLeft" title="왼쪽이나 아래로 끌어서 창을 넓혀요"></div>'
    + '<div class="pcResize" title="오른쪽이나 아래로 끌어서 창을 넓혀요"></div>';
  (document.getElementById('main') || document.body).appendChild(box);
  /* 왼쪽 칸에는 창을 열고 닫는 단추만 둔다 */
  const dock = document.createElement('button'); dock.type = 'button'; dock.id = 'pouchDock'; dock.title = '코드 주머니 창을 열거나 닫아요 — 창은 3D 화면 오른쪽에 떠 있어요';
  editorTools.after(dock);
  window.dispatchEvent(new Event('studio:pouch-ready'));
  const list = $('pouchList');
  /* 창 다루기: 끌어 옮기기 · 접기 · 닫기 · 크기 — 자리는 이 브라우저에 기억 */
  const WK = 'robot_pouch_win', ls = () => { try { return JSON.parse(localStorage.getItem(WK) || '{}') || {}; } catch (_) { return {}; } }, lsw = o => { try { localStorage.setItem(WK, JSON.stringify(Object.assign(ls(), o))); } catch (_) { } };
  const body = box.querySelector('.pcBody');
  const fit = () => {
    const parent = box.parentElement;
    if (parent.id === 'compactPouch' || !box.offsetWidth) return;
    if (box.style.left) {
      const left = Math.max(0, Math.min(parent.clientWidth - box.offsetWidth, parseFloat(box.style.left)));
      const top = Math.max(0, Math.min(parent.clientHeight - 130, parseFloat(box.style.top)));
      box.style.left = left + 'px';
      box.style.top = top + 'px';
    }
    box.style.setProperty('--pcMaxHeight', Math.max(34, parent.clientHeight - box.offsetTop - 8) + 'px');
  };
  const place = (x, y) => { box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.right = 'auto'; fit(); };
  const showWin = on => { box.classList.toggle('off', !on); dock.classList.toggle('on', on); lsw({ off: !on }); paintDock(); };
  const paintDock = () => { dock.textContent = '👝 코드 주머니' + (bag.length ? ' (' + bag.length + ')' : '') + (box.classList.contains('off') ? ' — 창 열기' : ' — 창 닫기'); };
  { const s = ls(); if (s.x != null) place(s.x, s.y); if (s.w) box.style.width = s.w + 'px'; if (s.h) body.style.height = s.h + 'px'; if (s.min) box.classList.add('min'); if (s.off) box.classList.add('off'); dock.classList.toggle('on', !s.off); }
  dock.onclick = () => { const open = box.classList.contains('off'); showWin(open); if (open) { box.classList.remove('min'); lsw({ min: false }); } else closeGroup(); };
  const groupEditor = $('pouchGroupEditor'), groupCards = $('pouchGroupCards');
  const groupName = $('pouchGroupName'), groupCount = $('pouchGroupCount');
  const tray = list.closest('.pcTray'), toolbox = box.querySelector('.pcToolbox');
  let groupDraft = null;
  function renderGroup(focusIndex, action) {
    const cards = groupDraft.cards;
    groupCards.replaceChildren();
    $('pouchTrayEmpty').hidden = Boolean(cards.length);
    cards.forEach((card, index) => {
      const row = document.createElement('li'), details = document.createElement('details');
      const summary = document.createElement('summary'), code = document.createElement('textarea');
      summary.textContent = (index + 1) + '. ' + card.name;
      code.className = 'pcCode';
      code.setAttribute('aria-label', card.name + ' 코드');
      code.rows = 3;
      code.value = card.code;
      code.oninput = () => { card.code = code.value; };
      details.append(summary, code);
      row.append(details);
      for (const [offset, label, symbol] of [[-1,'위로','↑'],[1,'아래로','↓'],[0,'빼기','×']]) {
        const dest = index + offset, btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = symbol;
        btn.dataset.action = label;
        btn.setAttribute('aria-label', card.name + ' ' + label);
        btn.title = label;
        btn.disabled = dest < 0 || dest >= cards.length;
        btn.onclick = () => {
          cards.splice(index, 1);
          if (offset) cards.splice(dest, 0, card);
          renderGroup(Math.min(dest, cards.length - 1), label);
        };
        row.append(btn);
      }
      groupCards.append(row);
    });
    if (focusIndex !== undefined) {
      const row = groupCards.children[focusIndex];
      (row?.querySelector('[data-action="' + action + '"]:enabled') || row?.querySelector('summary') || groupName).focus();
    }
  }
  function closeGroup() {
    if (!groupDraft) return;
    const {onClose, previousTool} = groupDraft;
    groupDraft = null;
    box.classList.remove('editingGroup');
    groupEditor.hidden = groupCards.hidden = $('pouchGroupActions').hidden = true;
    groupCards.replaceChildren();
    list.hidden = false;
    $('pouchTrayTitle').textContent = '담은 카드';
    $('pouchShowFlow').textContent = '쉬기·반복';
    $('pouchTrayEmpty').hidden = Boolean(bag.length);
    $('pouchGroupActions').before(tray);
    showTool(previousTool);
    onClose();
  }
  $('pouchX').onclick = () => { showWin(false); closeGroup(); };
  $('pouchGroupCancel').onclick = closeGroup;
  $('pouchGroupApply').onclick = () => {
    groupName.setCustomValidity(groupName.value.trim() ? '' : '묶음 이름을 입력해 주세요.');
    if (!groupName.reportValidity() || !groupCount.reportValidity()) return;
    const cards = groupDraft.cards;
    const setup = cards.find(card => card.setup)?.setup;
    const hasSetup = $('pText').value.split('\n').some(line => stripSetup.test(line));
    const name = groupName.value === groupDraft.name ? groupDraft.name : clean(groupName.value);
    if (groupDraft.apply({name, count:groupCount.valueAsNumber, cards, setup:hasSetup ? null : setup})) closeGroup();
  };
  groupName.oninput = () => groupName.setCustomValidity('');
  box.addEventListener('keydown', event => {
    if (groupDraft && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeGroup();
    }
  }, true);
  window.pouchEditGroup = ({name, count, cards}, apply, onClose) => {
    if (groupDraft) { groupName.focus(); return false; }
    applyEdit();
    const previousTool = tools.find(([, drawer]) => !drawer.hidden)?.[1];
    groupDraft = {name, cards:cards.map(card => ({...card})), apply, onClose, previousTool};
    box.classList.add('editingGroup');
    groupEditor.hidden = groupCards.hidden = $('pouchGroupActions').hidden = false;
    list.hidden = true;
    $('pouchGroupTitle').textContent = '«' + name + '» 묶음 편집 중';
    $('pouchTrayTitle').textContent = '이 묶음에 담은 블록';
    $('pouchShowFlow').textContent = '쉬기';
    toolbox.before(tray);
    groupName.value = name;
    groupName.setCustomValidity('');
    groupCount.value = count;
    showFlowTool();
    showTool();
    renderGroup();
    showPouch();
    body.scrollTop = 0;
    groupName.focus();
    groupName.select();
    return true;
  };
  new MutationObserver(() => {
    if (groupDraft && !document.body.classList.contains('codeCanvasAvailable')) closeGroup();
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
  function showPouch() {
    if (box.parentElement.id === 'compactPouch') box.parentElement.open = true;
    else if (box.classList.contains('off')) showWin(true);
    if (box.classList.contains('min')) { box.classList.remove('min'); lsw({ min: false }); }
  }
  $('pouchMin').onclick = () => { box.classList.toggle('min'); lsw({ min: box.classList.contains('min') }); };
  let drag = null; const bar = box.querySelector('.pcBar');
  bar.addEventListener('pointerdown', e => { if (box.parentElement.id === 'compactPouch' || e.target.closest('button')) return; const r = box.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { bar.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault(); });
  bar.addEventListener('pointermove', e => { if (!drag) return; const m = box.parentElement.getBoundingClientRect(); place(e.clientX - drag.dx - m.left, e.clientY - drag.dy - m.top); });
  bar.addEventListener('pointerup', () => { if (!drag) return; drag = null; if (box.style.left) lsw({ x: parseFloat(box.style.left), y: parseFloat(box.style.top) }); });
  bar.addEventListener('dblclick', e => { if (box.parentElement.id === 'compactPouch' || e.target.closest('button')) return; box.style.left = box.style.top = box.style.right = box.style.width = ''; body.style.height = ''; lsw({ x: null, y: null, w: null, h: null }); });
  let rsz = null;
  const startRsz = e => {
    if (rsz || !e.isPrimary || e.button !== 0) return;
    if (!box.style.left) place(box.offsetLeft, box.offsetTop);
    rsz = { id: e.pointerId, x: e.clientX, y: e.clientY, left: box.offsetLeft, width: box.offsetWidth, height: body.offsetHeight, fromLeft: e.currentTarget.classList.contains('pcResizeLeft') };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault(); e.stopPropagation();
  };
  const moveRsz = e => {
    if (!rsz || e.pointerId !== rsz.id) return;
    const canvasWidth = box.parentElement.clientWidth;
    const right = rsz.left + rsz.width;
    const available = rsz.fromLeft ? right : canvasWidth - rsz.left;
    const width = rsz.width + (e.clientX - rsz.x) * (rsz.fromLeft ? -1 : 1);
    box.style.width = Math.max(0, Math.min(available, width)) + 'px';
    if (rsz.fromLeft) box.style.left = right - box.offsetWidth + 'px';
    body.style.height = Math.max(90, rsz.height + e.clientY - rsz.y) + 'px';
    fit();
  };
  const endRsz = e => {
    if (!rsz || e.pointerId !== rsz.id) return;
    rsz = null;
    lsw({ x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: body.offsetHeight });
  };
  for (const grip of box.querySelectorAll('.pcResize')) {
    grip.addEventListener('pointerdown', startRsz);
    grip.addEventListener('pointermove', moveRsz);
    grip.addEventListener('pointerup', endRsz);
    grip.addEventListener('pointercancel', endRsz);
    grip.addEventListener('lostpointercapture', endRsz);
  }
  if (typeof ResizeObserver === 'function') { const observer = new ResizeObserver(fit); observer.observe(box); observer.observe(box.parentElement); }
  addEventListener('resize', fit);

  const warnTitle = c => { const d = c.n > 1 ? drift(c.code) : 0; return d >= 1 ? '끝나면 처음 자세와 최대 ' + d + '° 달라져 ×' + c.n + '에 ' + d * c.n + '° 쌓여요. 자세가 틀어지면 횟수를 줄이거나 끝에 복귀()를 넣어요.' : ''; };
  const errList = code => { if (typeof window.lintErrors !== 'function') return []; try { const e = window.lintErrors(code); return Array.isArray(e) ? e : []; } catch (_) { return []; } };
  const errText = es => { if (!es || !es.length) return ''; const e0 = es[0]; return e0.ln + '번째 줄: ' + e0.msg + (e0.fix ? ' → ' + e0.fix : '') + (es.length > 1 ? ' (외 ' + (es.length - 1) + '곳)' : ''); };
  function colorDots(code) {
    const body = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const matches = body.matchAll(/strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g);
    const isMotion = /\bWork\s*\(|복귀\s*\(/.test(body);
    const colors = [];
    for (const match of matches) {
      colors.push('#' + match.slice(1).map(n => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('').toUpperCase());
      if (isMotion || colors.length === 5) break;
    }
    if (!colors.length) return '';
    const label = (isMotion ? '시작 색 ' : '불빛 색상 ') + colors.join(' → ');
    return '<span class="pcColor" title="' + label + '" aria-label="' + label + '">' + colors.map(hex => '<span aria-hidden="true" style="color:' + hex + ';text-shadow:0 0 2px #888">●</span>').join('') + '</span>';
  }
  function syncCard(card, c) {      /* 커서가 날아가지 않게 paint() 없이 그 카드의 ⚠·오류 안내만 갱신 */
    card.querySelector('.pcColor')?.remove();
    const nm = card.querySelector('.pcName');
    if (nm) nm.insertAdjacentHTML('afterend', colorDots(c.code));
    const es = errList(c.code), et = errText(es), em = card.querySelector('.pcErrMark');
    card.classList.toggle('hasErr', es.length > 0);
    if (et) { if (em) em.title = et; else { const sp = document.createElement('span'); sp.className = 'pcErrMark'; sp.textContent = '⚠'; sp.title = et; const anc = card.querySelector('.pcColor') || nm; if (anc) anc.after(sp); } }
    else if (em) em.remove();
    const wt = warnTitle(c), w = card.querySelector('.pcWarn');
    if (wt) { if (w) w.title = wt; else { const sp = document.createElement('span'); sp.className = 'pcWarn'; sp.textContent = '⚠'; sp.title = wt; const anc = card.querySelector('.pcErrMark') || card.querySelector('.pcColor') || nm; if (anc) anc.after(sp); } }
    else if (w) w.remove();
    const er = card.querySelector('.pcErr');
    if (er) { er.textContent = et; er.title = et; }
  }
  function cancelEdit() { clearTimeout(editT); editT = 0; editP = null; }
  function applyEdit() {
    clearTimeout(editT); editT = 0; const p = editP; editP = null; if (!p || !bag[p.i]) return;
    const code = p.ta.value.replace(/\r/g, '');
    if (bag[p.i].code !== code) { bag[p.i].code = code; save(); }
    if (p.card && p.card.isConnected) syncCard(p.card, bag[p.i]);
  }
  function toggleOpen(i, focusBtn) {
    if (!bag[i]) return; applyEdit(); openI = openI === i ? -1 : i; paint();
    if (focusBtn) { const ob = list.querySelector('.pcCard[data-i="' + i + '"] button[data-k="open"]'); if (ob) ob.focus(); }
  }

  const repeatBox = $('pouchRepeatBox'), repeatChoices = $('pouchRepeatChoices');
  const repeatNote = $('pouchRepeatNote'), repeatAdd = $('pouchRepeatAdd');
  const repeatSelection = new WeakSet();
  const tools = [
    [$('pouchAddMotion'), $('pouchMotionBox')],
    [$('pouchShowColor'), $('pouchColorSlot')],
    [$('pouchShowFlow'), $('pouchFlowBox')],
  ];
  function showTool(target = null) {
    for (const [button, panel] of tools) {
      panel.hidden = panel !== target;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
  box.querySelector('.pcToolbox').addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const active = tools.find(([, panel]) => !panel.hidden);
    if (!active) return;
    event.stopPropagation();
    showTool();
    active[0].focus();
  });
  function showFlowTool(target = null) {
    for (const [id, panel] of [['pouchShowWait', $('pouchWaitBox')], ['pouchShowRepeat', repeatBox]]) {
      panel.hidden = panel !== target;
      $(id).setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
  function paintRepeatChoices() {
    if (repeatBox.hidden) return;
    repeatChoices.replaceChildren();
    bag.forEach((card, index) => {
      const label = document.createElement('label'), check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = repeatSelection.has(card);
      check.onchange = () => {
        if (check.checked) repeatSelection.add(card);
        else repeatSelection.delete(card);
        repeatNote.textContent = '';
      };
      label.append(check, ' ' + (index + 1) + '. ' + card.name);
      repeatChoices.append(label);
    });
    repeatAdd.disabled = !bag.length;
    repeatNote.textContent = '';
  }

  function paint() {
    if (!groupDraft) $('pouchTrayEmpty').hidden = Boolean(bag.length);
    paintRepeatChoices();
    if (openI >= bag.length) openI = -1;
    $('pouchCnt').textContent = bag.length ? '(' + bag.length + ')' : ''; paintDock();
    ['pouchPlay', 'pouchPut', 'pouchClear'].forEach(id => { $(id).disabled = !bag.length; });
    list.innerHTML = bag.map((c, i) => {
      const op = i === openI, wt = warnTitle(c), es = errList(c.code), et = errText(es);
      return '<div class="pcCard' + (op ? ' open' : '') + (et ? ' hasErr' : '') + '" data-i="' + i + '"><div class="pcRow"><span class="pcNo" draggable="true" title="블록 화면에 끌어 놓기">' + (i + 1) + '</span>'
        + '<input class="pcName" value="' + esc(c.name) + '" aria-label="' + (i + 1) + '번 카드 이름" title="이름 — 입력창에 «// ▼ 이름» 으로 들어가요">'
        + colorDots(c.code)
        + (et ? '<span class="pcErrMark" title="' + esc(et) + '">⚠</span>' : '')
        + (wt ? '<span class="pcWarn" title="' + esc(wt) + '">⚠</span>' : '')
        + '<label class="pcRep" title="이 카드를 몇 번 되풀이할지 (0~' + MAXN + ', 0은 건너뛰기)">×<input class="pcN" type="number" min="0" max="' + MAXN + '" value="' + c.n + '" aria-label="' + (i + 1) + '번 카드 반복 횟수"></label>'
        + '<label class="pcSpeed" title="배속을 직접 입력해요. 짧은 동작이 이어지면 단계 수를 나눠 전체 시간을 맞춰요."><input type="number" inputmode="decimal" class="pcSp' + (c.sp !== 1 ? ' on' : '') + '" min="' + MIN_SPEED + '" max="' + MAX_SPEED + '" step="any" value="' + c.sp + '" aria-label="' + (i + 1) + '번 카드 배속"><span aria-hidden="true">배</span></label>'
        + '<button type="button" data-k="open" title="코드 보기·고치기" aria-label="' + (i + 1) + '번 카드 코드 보기·고치기" aria-expanded="' + (op ? 'true' : 'false') + '">' + (op ? '▴' : '▾') + '</button>'
        + '<button type="button" data-k="up" title="위로" aria-label="' + (i + 1) + '번 카드 위로"' + (i ? '' : ' disabled') + '>▲</button>'
        + '<button type="button" data-k="dn" title="아래로" aria-label="' + (i + 1) + '번 카드 아래로"' + (i < bag.length - 1 ? '' : ' disabled') + '>▼</button>'
        + '<button type="button" class="pcPlace" data-k="place" title="선택한 블록 뒤에 놓기" aria-label="' + (i + 1) + '번 카드를 작업 공간에 놓기">놓기</button>'
        + '<button type="button" data-k="pre" title="이 카드만 미리 보기 (반복·배속 포함)" aria-label="' + (i + 1) + '번 카드 미리 보기">▶</button>'
        + '<button type="button" data-k="del" title="주머니에서 빼기" aria-label="' + (i + 1) + '번 카드 빼기">🗑</button></div>'
        + (op ? '<div class="pcEdit"><textarea class="pcCode" rows="6" spellcheck="false" aria-label="' + (i + 1) + '번 카드 코드">' + esc(c.code) + '</textarea>'
          + '<div class="pcFoot"><span class="pcErr" title="' + esc(et) + '">' + esc(et) + '</span>'
          + (typeof c.orig === 'string' ? '<button type="button" class="pcOrig" data-k="orig" title="주머니에 담을 때 코드로 되돌려요">↶ 처음대로</button>' : '')
          + '</div></div>' : '') + '</div>';
    }).join('');
    if (openI >= 0 && bag[openI]) { const ta = list.querySelector('.pcCard[data-i="' + openI + '"] .pcCode'); if (ta) ta.value = bag[openI].code; }      /* 첫 줄이 빈 줄이어도 그대로 보이게 */
  }
  function add(name, code) {
    code = String(code || '').replace(/\r/g, ''); if (!code.trim()) { tst('담을 코드가 없어요'); return; }
    if (groupDraft) {
      const lines = code.split('\n'), setup = lines.find(line => stripSetup.test(line));
      const body = lines.filter(line => !stripSetup.test(line)).join('\n');
      groupDraft.cards.push({name:clean(name), code:'// ▼ ' + clean(name) + '\n' + body + '\n// ▲\n', setup});
      renderGroup();
      $('pouchAdded').textContent = name + ' 추가. 이 묶음에 담은 블록 ' + groupDraft.cards.length + '개.';
      return;
    }
    applyEdit();
    const card = { name: uniq(name), code, n: 1, sp: 1, orig: code };
    bag.push(card);
    save(); paint(); showPouch();
    $('pouchAdded').textContent = card.name + ' 카드 담았어요. 모두 ' + bag.length + '개.';
    tst('👝 «' + bag[bag.length - 1].name + '» 를 주머니에 담았어요 (' + bag.length + '개)');
  }
  window.pouchAdd = add;
  function placeCard(card, index) {
    applyEdit();
    return window.placeOnCodeCanvas?.((prefix, suffix) => compile([card], prefix, suffix), card.name, index);
  }
  let draggedCard = null;
  list.addEventListener('dragstart', event => {
    const handle = event.target.closest('.pcNo');
    if (!handle || !document.body.classList.contains('codeCanvasAvailable')) { event.preventDefault(); return; }
    draggedCard = bag[+handle.closest('.pcCard').dataset.i];
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('application/x-robot-pouch-card', 'card');
  });
  list.addEventListener('dragend', () => { draggedCard = null; });
  window.placeDraggedPouchCard = index => {
    if (draggedCard && bag.includes(draggedCard)) placeCard(draggedCard, index);
    draggedCard = null;
  };

  list.addEventListener('click', e => {
    const em = e.target.closest('.pcErrMark');
    if (em) { const card = em.closest('.pcCard'); if (card) toggleOpen(+card.dataset.i, false); return; }
    const b = e.target.closest('button[data-k]'); if (!b) return; const card = b.closest('.pcCard'), i = +card.dataset.i, k = b.dataset.k; if (!bag[i]) return;
    if (k === 'place') { placeCard(bag[i]); return; }
    if (k === 'open') { toggleOpen(i, true); return; }
    if (k === 'orig') { const c = bag[i]; if (typeof c.orig !== 'string') return; cancelEdit(); c.code = c.orig; save(); const ta = card.querySelector('.pcCode'); if (ta) ta.value = c.code; syncCard(card, c); tst('«' + c.name + '» 코드를 처음대로 되돌렸어요'); return; }
    if (k === 'del') {
      if (editP && editP.i === i) cancelEdit(); else applyEdit();
      const nm = bag[i].name;
      bag.splice(i, 1);
      if (openI === i) openI = -1; else if (openI > i) openI--;
      save();
      paint();
      tst('«' + nm + '» 를 주머니에서 뺐어요');
      const next = list.querySelector('.pcCard[data-i="' + Math.min(i, bag.length - 1) + '"] button[data-k="del"]');
      (next || $('pouchMine')).focus();
      return;
    }
    applyEdit();
    if (k === 'up' && i > 0) { [bag[i - 1], bag[i]] = [bag[i], bag[i - 1]]; if (openI === i) openI = i - 1; else if (openI === i - 1) openI = i; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="up"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="dn"]')).focus(); }
    else if (k === 'dn' && i < bag.length - 1) { [bag[i + 1], bag[i]] = [bag[i], bag[i + 1]]; if (openI === i) openI = i + 1; else if (openI === i + 1) openI = i; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="dn"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="up"]')).focus(); }
    else if (k === 'pre') preview(compile([bag[i]]), cardTag(bag[i]));
  });
  list.addEventListener('dblclick', e => {
    if (e.target.closest('input,select,button,textarea')) return;
    const card = e.target.closest('.pcCard'); if (!card) return;
    toggleOpen(+card.dataset.i, false);
  });
  list.addEventListener('input', e => {
    const card = e.target.closest('.pcCard'); if (!card) return; const i = +card.dataset.i; if (!bag[i]) return;
    if (e.target.classList.contains('pcCode')) {
      clearTimeout(editT); editP = { i, ta: e.target, card }; editT = setTimeout(applyEdit, 400);
    } else if (e.target.classList.contains('pcSp')) {
      updateSpeed(e.target, bag[i]);
    }
  });
  list.addEventListener('change', e => {
    const card = e.target.closest('.pcCard'); if (!card) return; const c = bag[+card.dataset.i]; if (!c) return;
    if (e.target.classList.contains('pcN')) { applyEdit(); c.n = clampN(e.target.value); e.target.value = c.n; save(); syncCard(card, c); }      /* 목록 전체를 다시 그리지 않고 이 카드의 ⚠ 표시만 바꿔 다른 단추 클릭이 씹히지 않게 한다 */
    else if (e.target.classList.contains('pcSp')) {
      if (!updateSpeed(e.target, c)) tst('배속은 ' + MIN_SPEED + '부터 ' + MAX_SPEED + '까지 숫자로 입력해 주세요.');
      e.target.value = c.sp;
    }
    else if (e.target.classList.contains('pcName')) { c.name = clean(e.target.value); e.target.value = c.name; save(); }
    else if (e.target.classList.contains('pcCode')) applyEdit();
  });
  list.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); }
    else if (e.key === 'Escape' && e.target.classList.contains('pcCode')) { e.preventDefault(); e.stopPropagation(); const card = e.target.closest('.pcCard'), i = card ? +card.dataset.i : -1; applyEdit(); openI = -1; paint(); const ob = list.querySelector('.pcCard[data-i="' + i + '"] button[data-k="open"]'); if (ob) ob.focus(); }
  });

  const motionBox = $('pouchMotionBox');
  const beginnerMotions = ['앉았다 서기', '앞으로 걷기', '뒤로 걷기', '손인사 1', '왼쪽 돌기', '오른쪽 돌기'];
  function motionButton(name, code, target) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = () => add(name, code);
    target.append(button);
  }
  for (const name of beginnerMotions) motionButton(name, MACROS[name], $('pouchBasicMotions'));
  for (const [name, code] of Object.entries(MACROS)) {
    if (!beginnerMotions.includes(name)) motionButton(name, code, $('pouchOtherMotions'));
  }
  $('pouchAddMotion').onclick = () => {
    const open = motionBox.hidden;
    showTool(open ? motionBox : null);
    if (open) motionBox.querySelector('button')?.focus();
  };
  $('pouchAddHome').onclick = () => add('복귀', '복귀()');
  $('pouchDictionary').onclick = event => window.openMotionDict?.(event.currentTarget);
  $('pouchShowFlow').onclick = () => {
    const panel = $('pouchFlowBox'), open = panel.hidden;
    showTool(open ? panel : null);
    if (open) $('pouchShowWait').focus();
  };
  const waitMs = $('pouchWaitMs');
  $('pouchShowWait').onclick = () => {
    const open = $('pouchWaitBox').hidden;
    showFlowTool(open ? $('pouchWaitBox') : null);
    if (open) { waitMs.focus(); waitMs.select(); }
  };
  $('pouchShowColor').onclick = () => {
    const panel = $('pouchColorSlot'), open = panel.hidden;
    showTool(open ? panel : null);
    if (open) panel.querySelector('button')?.focus();
  };
  $('pouchShowRepeat').onclick = () => {
    const open = repeatBox.hidden;
    applyEdit();
    showFlowTool(open ? repeatBox : null);
    if (open) {
      paintRepeatChoices();
      repeatChoices.querySelector('input')?.focus();
    }
  };
  repeatAdd.onclick = () => {
    applyEdit();
    const count = bag.filter(card => repeatSelection.has(card)).length;
    if (!count) { repeatNote.textContent = '반복할 카드에 체크해 주세요.'; return; }
    const first = bag.findIndex(card => repeatSelection.has(card));
    const picked = bag.slice(first, first + count);
    if (!picked.every(card => repeatSelection.has(card))) {
      repeatNote.textContent = '서로 이어진 카드에 체크해 주세요.';
      return;
    }
    const code = compile(picked);
    bag.splice(first, count, {name:uniq('반복'), code, n:2, sp:1, orig:code});
    openI = first;
    showFlowTool();
    save(); paint();
    list.querySelector('.pcCard.open .pcN')?.focus();
    tst('카드 ' + count + '개를 2번 반복으로 묶었어요.');
  };
  $('pouchWaitAdd').onclick = () => {
    if (!waitMs.reportValidity()) return;
    const ms = waitMs.valueAsNumber;
    if (!Number.isSafeInteger(ms)) { tst('쉬는 시간을 정수로 입력해 주세요.'); return; }
    add('쉬기 ' + ms + 'ms', 'basic.pause(' + ms + ')');
    waitMs.focus(); waitMs.select();
  };
  $('pouchMine').onclick = () => {
    const ta = $('pText'); if (!ta) return;
    const sel = (ta.dataset.selS != null && +ta.dataset.selE > +ta.dataset.selS) ? ta.value.slice(+ta.dataset.selS, +ta.dataset.selE) : '';
    add(sel.trim() ? '고른 코드' : '내 코드', sel.trim() ? sel : ta.value);
    delete ta.dataset.selS; delete ta.dataset.selE;      /* 담은 뒤에는 잊는다 — 다음엔 전체를 담으려 해도 예전 조각이 담겼다 (공통검토 #185) */
  };
  /* 단추를 누르면 입력창의 선택이 풀리기 전에 기억해 둔다 */
  (function () { const ta = $('pText'); if (!ta) return; const keep = () => { ta.dataset.selS = ta.selectionStart; ta.dataset.selE = ta.selectionEnd; };
    ['select', 'keyup', 'mouseup', 'input'].forEach(ev => ta.addEventListener(ev, keep));
    document.addEventListener('pointerdown', e => { const t = e.target; if (t === ta || (t.closest && t.closest('#pouchMine'))) return; delete ta.dataset.selS; delete ta.dataset.selE; }, true); })();      /* 입력창 밖을 누르면 고른 것을 잊는다 (공통검토 #185) */
  $('pouchPlay').onclick = () => { applyEdit(); preview(compile(bag), '주머니 전체'); };
  /* «🛠 도구» 의 원래 단추를 그대로 누른다 — 두 곳이 늘 같게 움직이도록 */
  const via = id => () => $(id)?.click();
  $('pqFix').onclick = via('pAddFix');
  $('pqClear').onclick = via('pClear');
  $('pouchClear').onclick = () => { if (!bag.length) return; if (!confirm('주머니의 카드 ' + bag.length + '개를 모두 뺄까요?\n(입력창의 코드는 그대로예요)')) return; cancelEdit(); openI = -1; bag = []; save(); paint(); tst('주머니를 비웠어요'); };

  const roMsg = () => tst('«📜 전체 코드» 는 보기만 해요 — 시간표에서 넣을 섹션을 먼저 눌러요');      // 저장되지 않는 곳에 넣고 «붙였어요» 하던 것 (공통검토 #142)
  function put(mode) {
    applyEdit(); const ta = $('pText'); if (!ta || !bag.length) return; if (ta.readOnly) { roMsg(); return; } const prev = ta.value;
    ta.value = compile(bag, mode === 'add' ? prev.trimEnd() : '');
    ta.dispatchEvent(new Event('input'));
    if (prev.trim()) { const u = $('exUndo'); if (u) u.title = '넣기 전, 내가 쓰던 코드로 되돌립니다'; try { exUndoShow(prev); } catch (e) { } }
    tst('📥 주머니 ' + bag.length + '개를 입력창' + (mode === 'add' ? ' 뒤에 붙였어요' : '에 넣었어요') + ' — ▶ 실행으로 확인해요');
  }
  $('pouchPut').onclick = () => {
    const ta = $('pText'); if (!ta || !bag.length) return; if (ta.readOnly) { roMsg(); return; }
    if (!ta.value.trim()) return put('rep');
    const old = $('exPick'); if (old) old.remove();
    const pop = document.createElement('div'); pop.id = 'exPick'; pop.setAttribute('role', 'dialog');
    pop.innerHTML = '<div class="exT"><b>주머니 ' + bag.length + '개</b>를 어떻게 넣을까요?<br><span>입력창에 내가 쓴 코드가 있어요</span></div>'
      + '<button type="button" class="pri" data-a="add" title="내 코드 맨 뒤에 붙여요">뒤에 붙이기</button><button type="button" data-a="rep" title="입력창을 주머니 코드로 바꿔요 (↶ 되돌리기 가능)">바꾸기</button><button type="button" data-c="no" style="grid-column:1/-1">취소</button>';
    document.body.appendChild(pop); const r = $('pouchPut').getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 6)) + 'px';
    const close = () => { pop.remove(); removeEventListener('pointerdown', outside, true); removeEventListener('keydown', esc1, true); }, outside = e => { if (!pop.contains(e.target)) close(); }, esc1 = e => { if (e.key === 'Escape') { close(); $('pouchPut').focus(); } };
    setTimeout(() => { addEventListener('pointerdown', outside, true); addEventListener('keydown', esc1, true); }, 0);
    pop.onclick = e => { const d = e.target.dataset || {}; if (d.c) { close(); $('pouchPut').focus(); return; } const a = d.a; if (!a) return; close(); if (a === 'add' || a === 'rep') put(a); };
    const f = pop.querySelector('button.pri'); if (f) f.focus();
  };

  /* ---------- 빈 줄 없애기 ---------- */
  const bb = $('bNoBlank');
  if (bb) bb.onclick = () => {
    const ta = $('pText'); if (!ta) return; if (ta.readOnly) { roMsg(); return; } const prev = ta.value, L = prev.split('\n'), keep = L.filter(l => l.trim() !== ''), n = L.length - keep.length - (prev.endsWith('\n') ? 1 : 0);
    if (n <= 0) { tst('지울 빈 줄이 없어요'); return; }
    ta.value = keep.join('\n'); ta.dispatchEvent(new Event('input'));
    const u = $('exUndo'); if (u) u.title = '빈 줄을 지우기 전으로 되돌립니다'; try { exUndoShow(prev); } catch (e) { }
    tst('빈 줄 ' + n + '개를 지웠어요 (↶ 되돌리기 가능)');
  };

  window.__flushPouch = applyEdit;      // 400ms 기다리던 카드 코드 저장을 바로 실행한다
  addEventListener('pagehide', () => { if (!window.WorkBackup?.replacing()) applyEdit(); });      // 창을 닫거나 새로고침하기 전에 대기 중인 카드 코드 저장을 끝낸다
  paint();
})();
