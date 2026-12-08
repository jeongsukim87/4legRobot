(() => {
  'use strict';
  const text = document.getElementById('pText'), sourceBox = text?.closest('.taWrap');
  const panel = document.getElementById('codeBlocks'), modes = document.getElementById('codeEditorModes');
  if (!sourceBox || !panel || !modes) return;

  const number = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
  const lines = source => source.match(/[^\n]*\n|[^\n]+$/g) || [];
  const trail = '[ \\t]*;?[ \\t]*(?://[^\\n]*)?(?:\\n|$)';
  const call = (start, end = '') => new RegExp('^([ \\t]*' + start + '[ \\t]*)([^()\\n]*?)(' + end + trail + ')$');
  const syntax = {
    work: call('(?:await[ \\t]+)?Work[ \\t]*\\(', '\\)'),
    pause: call('(?:basic\\.)?pause[ \\t]*\\(', '\\)'),
    light: call('strip\\.showColor[ \\t]*\\([ \\t]*neopixel\\.rgb[ \\t]*\\(', '\\)[ \\t]*\\)'),
  };
  const loopSyntax = /^([ \t]*for\s*\(\s*(?:(?:let|var|const)\s+)?(\w+)\s*=\s*(\d+)\s*;\s*\2\s*(<=|<)\s*)(\d+)(\s*;\s*\2\s*(?:\+\+|\+=\s*1)\s*\)\s*\{[ \t]*(?:\/\/[^\n]*)?(?:\n|$))$/;
  const endLoop = /^[ \t]*}[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const home = /^[ \t]*복귀\s*\(\s*\)[ \t]*;?[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const kinds = { work: '동작', pause: '쉬기', light: '불빛', home: '복귀', repeat: '반복' };
  const emptyRepeat = 'for (let i = 0; i < 2; i++) {\n}';
  function readCall(line) {
    for (const [kind, pattern] of Object.entries(syntax)) {
      const match = line.match(pattern);
      if (!match) continue;
      const args = match[2].split(',');
      if (!args.every(arg => number.test(arg.trim()) && Number.isFinite(Number(arg)))) continue;
      const argsOK = kind === 'work' ? args.length === 12 || args.length === 13
        : kind === 'pause' ? args.length === 1 && /^[0-9.]+$/.test(args[0].trim())
        : args.length === 3 && args.every(arg => /^\d+$/.test(arg.trim()) && Number(arg) <= 255);
      if (argsOK) return { kind, raw: line, args, prefix: match[1], suffix: match[3] };
    }
    return home.test(line) ? { kind: 'home', raw: line } : null;
  }
  function decode(source) {
    const sourceLines = lines(source), masked = lines(noBlockCmt(source));
    const stack = [{ children: [] }];
    let opaqueDepth = 0;
    for (const [i, line] of sourceLines.entries()) {
      const parent = stack.at(-1);
      // Keep comments, unsupported syntax and unfinished constructs as exact source.
      if (line !== masked[i]) {
        parent.children.push({ kind: 'text', raw: line });
        continue;
      }
      const loop = line.match(loopSyntax);
      const uncommented = line.replace(/(["'`])(?:\\.|(?!\1).)*\1|\/\/[^\n]*/g, '');
      const opens = (uncommented.match(/\{/g) || []).length, closes = (uncommented.match(/\}/g) || []).length;
      if (opaqueDepth > 0 || (opens > closes && (!loop || stack.length > 24))) {
        opaqueDepth = Math.max(0, opaqueDepth + opens - closes);
        parent.children.push({ kind: 'text', raw: line });
      } else if (loop && stack.length <= 24) {
        const node = { kind: 'repeat', raw: line, loop, start: Number(loop[3]), end: Number(loop[5]), children: [] };
        stack.push(node);
      } else if (endLoop.test(line) && stack.length > 1) {
        parent.close = line;
        stack.pop();
        stack.at(-1).children.push(parent);
      } else {
        parent.children.push(readCall(line) || { kind: 'text', raw: line });
      }
    }
    while (stack.length > 1) {
      const unclosed = stack.pop();
      stack.at(-1).children.push({ kind: 'text', raw: unclosed.raw + encode(unclosed.children) });
    }
    function group(nodes) {
      const root = [], parents = [root];
      for (const node of nodes) {
        const open = node.kind === 'text' && node.raw.match(/^[ \t]*\/\/ ▼ ([^\r\n]+)(?:\r?\n|$)$/);
        const close = node.kind === 'text' && /^[ \t]*\/\/ ▲[ \t]*(?:\r?\n|$)$/.test(node.raw);
        if (open) {
          const packet = {kind:'bundle', name:open[1], raw:node.raw, close:'', children:[]};
          parents.at(-1).push(packet);
          parents.push(packet.children);
        } else if (close && parents.length > 1) {
          parents.pop();
          parents.at(-1).at(-1).close = node.raw;
        } else {
          if (node.children) node.children = group(node.children);
          const list = parents.at(-1), previous = list.at(-1);
          if (node.kind === 'text' && previous?.kind === 'text') previous.raw += node.raw;
          else list.push(node);
        }
      }
      // Older card exports have a heading without an end marker. Treat each such
      // heading as a new card so consecutive older exports stay independently editable.
      function closeLegacy(list) {
        for (let i = 0; i < list.length; i++) {
          const packet = list[i];
          if (packet.kind !== 'bundle' || packet.close) continue;
          const firstNext = packet.children.findIndex(child => child.kind === 'bundle');
          if (firstNext >= 0) {
            const next = packet.children.splice(firstNext);
            list.splice(i + 1, 0, ...next);
          }
        }
      }
      closeLegacy(root);
      return root;
    }
    return group(stack[0].children);
  }
  function encode(nodes) {
    let out = '';
    for (const node of nodes) {
      if (out && !out.endsWith('\n')) out += '\n';
      out += node.raw;
      if (node.children) {
        const inner = encode(node.children);
        out += inner + (inner && node.close && !inner.endsWith('\n') ? '\n' : '') + node.close;
      }
    }
    return out;
  }
  const popUndo = document.getElementById('codeBlockUndo');
  const area = document.getElementById('codeBlockList');
  const announce = document.getElementById('codeBlockStatus');
  let view = 'text', nodes = [], applying = false, draft = null;
  const undo = [], selected = new Set(), expandedBundles = new WeakSet();
  let closeMenu = null;
  try { if (WorkStorage.getItem('robot_code_editor') === 'blocks') view = 'blocks'; } catch (_) {}
  const visible = () => document.body.dataset.mode === 'code' && view === 'blocks';
  const element = (tag, label, className) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  };
  function button(label, action, ariaLabel = label) {
    const b = element('button', label);
    b.type = 'button'; b.setAttribute('aria-label', ariaLabel);
    b.onclick = action;
    return b;
  }
  function store(next, keepHistory = true) {
    if (text.value === next) return;
    if (keepHistory) {
      undo.push(text.value);
      if (undo.length > 30) undo.shift();
    }
    draft = next;
    applying = true;
    try {
      text.value = next;
      text.dispatchEvent(new Event('input', { bubbles: true }));
      window.__flushDraft?.();
    } finally { applying = false; }
    popUndo.disabled = !undo.length;
  }
  function changed(message, target) {
    store(encode(nodes));
    if (message) announce.textContent = message;
    if (target) { render(); area.querySelector('[data-block-focus="' + target + '"]')?.focus(); }
  }
  function field(label, value, limits, edit) {
    const wrap = element('label', label, 'codeBlockField');
    const input = element('input');
    input.type = 'number'; input.value = value;
    for (const [key, val] of Object.entries(limits)) input[key] = val;
    let lastValue = input.value;
    input.onchange = () => {
      if (!input.value.trim() || !input.checkValidity() || !Number.isFinite(input.valueAsNumber)) {
        announce.textContent = label + '에 입력할 수 있는 숫자를 써 주세요.';
        input.value = lastValue;
        return;
      }
      lastValue = input.value;
      edit(lastValue);
    };
    wrap.append(input);
    return wrap;
  }
  function modifyArg(node, i, val) {
    if (i === node.args.length) node.args.push(' ' + val);
    else node.args[i] = node.args[i].replace(numberToken, val);
    node.raw = node.prefix + node.args.join(',') + node.suffix;
    changed();
  }
  const numberToken = /[+-]?(?:\d+(?:\.\d+)?|\.\d+)/;

  const repeatCount = node => Math.max(0, node.end - node.start + (node.loop[4] === '<=' ? 1 : 0));
  function editGroup(node, indent, id) {
    if (!visible() || !window.pouchEditGroup) return;
    const root = nodes;
    let before = text.value;
    const innerIndent = indent + '  ';
    const code = encode(node.children).split('\n').map(line => line.startsWith(innerIndent) ? line.slice(innerIndent.length) : line).join('\n');
    window.pouchEditGroup(code, revised => {
      if (!visible() || nodes !== root || text.value !== before) {
        announce.textContent = '코딩 화면의 구간이 바뀌었어요. 그 구간에서 편집을 다시 열어 주세요.';
        toast(announce.textContent);
        return false;
      }
      node.children = decode(revised.split('\n').map(line => line.trim() ? innerIndent + line : line).join('\n'));
      changed('코드 주머니에서 편집한 내용을 적용했어요.');
      before = text.value;
      render();
      return true;
    }, () => area.querySelector('[data-block-focus="' + id + '"]')?.focus());
  }
  function groupMenu(event, anchor, action) {
    event.preventDefault();
    event.stopPropagation();
    closeMenu?.();
    const menu = element('div', '', 'codeBlockMenu');
    menu.append(button('코드 주머니에서 편집', () => { closeMenu?.(); action(); }));
    document.body.append(menu);
    menu.style.left = Math.min(event.clientX, innerWidth - menu.offsetWidth - 4) + 'px';
    menu.style.top = Math.min(event.clientY, innerHeight - menu.offsetHeight - 4) + 'px';
    const outside = e => { if (!menu.contains(e.target)) closeMenu?.(); };
    const escape = e => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu?.(); anchor.focus(); } };
    closeMenu = () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
      menu.remove();
      closeMenu = null;
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    menu.firstElementChild.focus();
  }
  function dimensions(node, target, block) {
    if (node.kind === 'work') {
      const details = element('details', '', 'codeBlockWork');
      const count = node.args.slice(0, 12).filter(arg => Number(arg)).length;
      const summary = element('summary', '모터 각도 · ' + count + '개 움직임');
      details.append(summary);
      const fields = element('div', '', 'codeBlockFields');
      for (let i = 0; i < 12; i++) {
        fields.append(field('모터 ' + (i + 1) + ' (°)', Number(node.args[i]), { step: 'any' }, val => {
          modifyArg(node, i, val);
          summary.textContent = '모터 각도 · ' + node.args.slice(0, 12).filter(arg => Number(arg)).length + '개 움직임';
        }));
      }
      details.append(fields, field('나눌 단계', Number(node.args[12] ?? 10), { min: 1, step: 'any' }, val => modifyArg(node, 12, val)));
      target.append(details);
    }
    if (node.kind === 'pause') target.append(field('시간 (ms)', Number(node.args[0]), { min: 0, step: 'any' }, val => modifyArg(node, 0, val)));
    if (node.kind === 'light') {
      const color = element('input'); color.type = 'color';
      color.setAttribute('aria-label', '불빛 색');
      color.value = '#' + node.args.map(v => Number(v).toString(16).padStart(2, '0')).join('');
      color.onchange = () => {
        const rgb = color.value.slice(1).match(/../g).map(v => String(parseInt(v, 16)));
        node.args = node.args.map((value, i) => value.replace(numberToken, rgb[i]));
        node.raw = node.prefix + node.args.join(',') + node.suffix;
        changed();
      };
      target.append(color);
    }
    if (node.kind === 'repeat') {
      const note = element('span', '0회 · 실행 건너뛰기');
      note.hidden = repeatCount(node) !== 0;
      block.dataset.repeat = String(repeatCount(node));
      target.append(field('횟수', repeatCount(node), { min: 0, max: 4000, step: 1 }, val => {
        const finish = node.start + Number(val) - (node.loop[4] === '<=' ? 1 : 0);
        if (finish < 0) {
          node.raw = node.loop[1].replace(/<=\s*$/, '< ') + '0' + node.loop[6];
          node.loop = node.raw.match(loopSyntax);
          node.end = 0;
        } else {
          node.end = finish;
          node.raw = node.loop[1] + node.end + node.loop[6];
        }
        block.dataset.repeat = String(repeatCount(node));
        note.hidden = repeatCount(node) !== 0;
        changed();
      }), note);
    }
    if (node.kind === 'text') {
      const details = element('details', '', 'codeBlockRaw');
      details.append(element('summary', '원문 보기'), element('pre', node.raw));
      target.append(details);
    }
  }
  function wrapSelection(list, path, indent) {
    const indexes = list.flatMap((node, i) => selected.has(node) ? [i] : []);
    if (!indexes.length) { announce.textContent = '반복할 블록에 체크해 주세요.'; return; }
    const first = indexes[0], last = indexes.at(-1);
    if (last - first + 1 !== indexes.length) {
      announce.textContent = '서로 이어져 있는 블록을 선택해 주세요.';
      return;
    }
    const group = decode(emptyRepeat.split('\n').map(line => indent + line).join('\n'))[0];
    const wrapped = list.splice(first, indexes.length, group);
    for (const node of wrapped) selected.delete(node);
    group.children = decode(encode(wrapped).split('\n').map(line => line.trim() ? '  ' + line : line).join('\n'));
    changed('선택한 블록을 2번 반복하도록 묶었어요.', [...path, first].join('-'));
  }
  function repeatAction(parent, list, path, indent) {
    if (!list.length) return;
    const controls = element('div', '', 'codeBlockAdd');
    controls.append(button('선택한 블록 2번 반복', () => wrapSelection(list, path, indent)));
    parent.append(controls);
  }
  function drawList(list, parent, path = [], indent = '', coveredRepeat = null) {
    const ordered = element('ol', '', 'codeBlockItems');
    list.forEach((node, index) => {
      const nextPath = [...path, index], id = nextPath.join('-'), name = node.name || kinds[node.kind] || '텍스트';
      const block = element('li', '', 'codeBlock');
      block.dataset.kind = node.kind;
      const row = element('div', '', 'codeBlockRow');
      const heading = element('strong', name);
      heading.tabIndex = -1; heading.dataset.blockFocus = id; row.append(heading);
      const choose = element('label', '', 'codeBlockChoose');
      const check = element('input'); check.type = 'checkbox'; check.checked = selected.has(node);
      check.setAttribute('aria-label', path.concat(index).map(i => i + 1).join('-') + '번 ' + name + ' 블록 선택');
      check.onchange = () => { if (check.checked) selected.add(node); else selected.delete(node); };
      choose.append(check, document.createTextNode('선택'));
      row.append(choose);
      dimensions(node, row, block);
      const actions = element('div', '', 'codeBlockActions');
      const repeat = node.kind === 'repeat' ? node :
        node.kind === 'bundle' && node.children.length === 1 && node.children[0].kind === 'repeat' ? node.children[0] : null;
      if (repeat && repeat !== coveredRepeat) {
        const edit = button('주머니에서 편집', () => editGroup(repeat, indent, id), '반복 구간을 코드 주머니에서 편집');
        row.addEventListener('contextmenu', event => {
          if (event.target.closest('input,button,summary')) return;
          groupMenu(event, edit, () => editGroup(repeat, indent, id));
        });
        actions.append(edit);
      }
      for (const [delta, label] of [[-1, '위로'], [1, '아래로']]) {
        const b = button(label, () => {
          const destination = index + delta;
          [list[index], list[destination]] = [list[destination], list[index]];
          changed(name + ' 블록을 옮겼어요.', [...path, destination].join('-'));
        }, name + ' 블록 ' + label);
        b.disabled = !list[index + delta]; actions.append(b);
      }
      actions.append(button('삭제', () => {
        list.splice(index, 1);
        selected.delete(node);
        const neighbor = list.length ? [...path, Math.min(index, list.length - 1)].join('-') : path.join('-');
        changed(name + ' 블록을 삭제했어요.');
        render();
        (neighbor ? area.querySelector('[data-block-focus="' + neighbor + '"]') : popUndo)?.focus();
      }, name + ' 블록 삭제'));
      row.append(actions); block.append(row); ordered.append(block);
      if (node.kind === 'bundle') {
        const details = element('details', '', 'codeBundleDetails');
        details.open = expandedBundles.has(node);
        details.ontoggle = () => {
          if (details.open) expandedBundles.add(node);
          else expandedBundles.delete(node);
        };
        details.append(element('summary', '자세히 보기'));
        block.append(details);
        drawList(node.children, details, nextPath, indent, repeat);
      } else if (node.children) drawList(node.children, block, nextPath, indent + '  ');
    });
    parent.append(ordered);
    repeatAction(parent, list, path, indent);
  }
  function render() {
    area.replaceChildren();
    drawList(nodes, area);
    popUndo.disabled = !undo.length;
  }
  function refresh() {
    if (!visible() || draft === text.value) return;
    if (draft !== null) undo.length = 0;
    selected.clear();
    draft = text.value;
    nodes = decode(draft);
    render();
  }
  function sync() {
    const coding = document.body.dataset.mode === 'code';
    modes.hidden = !coding;
    panel.hidden = !visible();
    if (!visible()) closeMenu?.();
    sourceBox.classList.toggle('blockSourceHidden', visible());
    for (const b of modes.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.editor === view));
    if (visible()) refresh();
  }
  for (const b of modes.querySelectorAll('button')) b.onclick = () => {
    view = b.dataset.editor;
    delete text.dataset.selS; delete text.dataset.selE;
    try { WorkStorage.setItem('robot_code_editor', view); } catch (_) {}
    sync();
  };
  popUndo.onclick = () => {
    const previous = undo.pop();
    if (previous == null) return;
    store(previous, false);
    nodes = decode(previous);
    selected.clear();
    render();
    announce.textContent = '이전 코드로 되돌렸어요.';
    if (popUndo.disabled) modes.querySelector('[data-editor="blocks"]').focus();
  };
  panel.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      document.getElementById('pRun').click();
    }
  });
  text.addEventListener('input', () => { if (!applying) refresh(); });
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  sync();
})();
