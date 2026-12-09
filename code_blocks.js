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
  const isLightSetup = node => node.kind === 'text' && /^(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^()\n]+\)\s*;?$/.test(node.raw.trim());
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
  const blockPositions = new WeakMap(), listElements = new WeakMap(), repeatFaces = new WeakMap();
  let activeNode = null, activeBlock = null, choosing = false;
  const selectMode = document.getElementById('codeCanvasSelect');
  function selectBlock(node, block) {
    if (activeBlock && activeBlock !== block) {
      activeBlock.classList.remove('is-active');
      activeBlock.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.setAttribute('aria-expanded','false');
    }
    activeNode = node;
    activeBlock = block;
    if (block) {
      block.classList.add('is-active');
      block.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.setAttribute('aria-expanded','true');
    }
  }
  selectMode.onclick = () => {
    choosing = !choosing;
    panel.classList.toggle('choosing', choosing);
    selectMode.setAttribute('aria-pressed', String(choosing));
    if (!choosing) {
      selected.clear();
      area.querySelectorAll('.codeBlockChoose input').forEach(check => { check.checked = false; });
    }
  };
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
  function store(next, keepHistory = true, undoFocus = null) {
    if (text.value === next) return;
    if (keepHistory) {
      undo.push({source:text.value, focus:undoFocus});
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
  function changed(message, target, undoFocus) {
    store(encode(nodes), true, undoFocus);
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
  const repeatOf = node => node.kind === 'repeat' ? node :
    node.kind === 'bundle' && node.children.length === 1 && node.children[0].kind === 'repeat' ? node.children[0] : null;
  const blockName = node => node.name || (node.kind === 'repeat' ? '반복 묶음' : kinds[node.kind]) || '텍스트';
  function namedBundle(name, node, indent) {
    return {kind:'bundle', name, raw:indent + '// ▼ ' + name + '\n', children:[node], close:indent + '// ▲\n'};
  }
  function editGroup(position, id, block, creating = false) {
    if (!visible() || text.readOnly || !window.pouchEditGroup) return;
    const {list, index, node} = position, repeat = repeatOf(node);
    const before = text.value, root = nodes, name = blockName(node);
    const cards = repeat.children.map(child => ({name:blockName(child), code:encode([child])}));
    const face = () => area.querySelector('[data-block-focus="' + id + '"]');
    const opened = window.pouchEditGroup({name, count:repeatCount(repeat), cards}, revised => {
      if (!visible() || text.readOnly || nodes !== root || (!creating && list[index] !== node) || text.value !== before) {
        announce.textContent = '캔버스가 바뀌었어요. 취소한 뒤 묶음을 다시 열어 주세요.';
        toast(announce.textContent);
        return false;
      }
      if (!creating && revised.name === name && revised.count === repeatCount(repeat) &&
          cards.length === revised.cards.length && cards.every((card, i) => card.code === revised.cards[i].code)) return true;
      if (creating) list.splice(index, 0, node);
      if (revised.name !== name) {
        if (node.kind === 'bundle') {
          node.raw = node.raw.replace(/(\/\/ ▼ )[^\r\n]+/, (_, prefix) => prefix + revised.name);
          node.name = revised.name;
        } else {
          list[index] = namedBundle(revised.name, repeat, /^[ \t]*/.exec(repeat.raw)[0]);
        }
      }
      if (revised.count !== repeatCount(repeat)) {
        const end = repeat.start + revised.count - (repeat.loop[4] === '<=' ? 1 : 0);
        const prefix = end < 0 ? repeat.loop[1].replace(/<=\s*$/, '< ') : repeat.loop[1];
        repeat.end = Math.max(0, end);
        repeat.raw = prefix + repeat.end + repeat.loop[6];
        repeat.loop = repeat.raw.match(loopSyntax);
      }
      const body = revised.cards.map(card => card.code).reduce((out, code) =>
        out + (out && !out.endsWith('\n') ? '\n' : '') + code, '');
      repeat.children = decode(body);
      if (revised.setup) {
        nodes.unshift({kind:'text', raw:revised.setup + '\n'});
      }
      activeNode = list.find(item => repeatOf(item) === repeat);
      changed('«' + revised.name + '» 묶음에 적용했어요.');
      render();
      return true;
    }, () => {
      panel.inert = false;
      block?.classList.remove('editingRepeat');
      const edited = repeatFaces.get(repeat);
      if (visible()) (edited?.isConnected ? edited : (creating ? newRepeat : face()))?.focus();
    });
    if (opened !== false) {
      panel.inert = true;
      block?.classList.add('editingRepeat');
    }
  }
  const newRepeat = document.getElementById('codeNewRepeat');
  newRepeat.onclick = () => {
    const group = namedBundle('반복 묶음', decode(emptyRepeat)[0], '');
    const index = activeBlock ? topBlocks().indexOf(rootBlock(activeBlock)) + 1 : nodes.length;
    editGroup({list:nodes, index, node:group}, String(index), null, true);
  };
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
  function nestedGroupEditors(owner, repeat, parent) {
    const details = element('details', '', 'nestedRepeatList');
    details.append(element('summary', '안쪽 반복 묶음'));
    const visit = list => list.forEach((node, index) => {
      const inner = repeatOf(node);
      if (inner) {
        const label = blockName(node) + ' · ' + repeatCount(inner) + '회';
        const edit = button(label, () => editGroup({list, index, node}, '', edit), label + ' 묶음 고치기');
        repeatFaces.set(inner, edit);
        details.append(edit);
        nestedGroupEditors(node, inner, details);
      } else if (node.children) visit(node.children);
    });
    visit(repeat.children);
    if (details.childElementCount === 1) return;
    details.open = expandedBundles.has(owner);
    details.ontoggle = () => {
      if (details.open) expandedBundles.add(owner);
      else expandedBundles.delete(owner);
    };
    parent.append(details);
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
    const wrapped = list.splice(first, indexes.length, namedBundle('반복 묶음', group, indent));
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
  function canMoveBlock(position, destination) {
    const {list, index, node} = position;
    return visible() && !text.readOnly && list[index] === node && destination !== index &&
      destination >= 0 && destination < list.length && (list !== nodes || (!isLightSetup(node) && !isLightSetup(list[destination])));
  }
  function moveBlock(position, destination) {
    const {list, index, node, path, name} = position;
    if (!canMoveBlock(position, destination)) return false;
    list.splice(index, 1);
    list.splice(destination, 0, node);
    for (const item of list) {
      if (item.kind === 'bundle' && !item.close) item.close = /^[ \t]*/.exec(item.raw)[0] + '// ▲';
    }
    activeNode = node;
    const order = list.slice(0, destination + 1).filter(item => list !== nodes || !isLightSetup(item)).length;
    changed(name + ' 블록을 ' + order + '번째로 옮겼어요.', [...path, destination].join('-'), [...path, index].join('-'));
    return true;
  }
  function drawList(list, parent, path = [], indent = '') {
    const ordered = element('ol', '', 'codeBlockItems');
    listElements.set(list, ordered);
    list.forEach((node, index) => {
      const nextPath = [...path, index], id = nextPath.join('-'), name = blockName(node);
      const block = element('li', '', 'codeBlock');
      block.dataset.kind = node.kind;
      const position = {list, index, node, path, name};
      blockPositions.set(block, position);
      if (!path.length && isLightSetup(node)) block.classList.add('codeBlockSetup');
      const row = element('div', '', 'codeBlockRow');
      const heading = button('', () => {
        if (activeNode === node) {
          block.classList.remove('is-active');
          heading.setAttribute('aria-expanded','false');
          selectBlock(null, null);
        } else selectBlock(node, block);
      }, name);
      heading.className = 'codeBlockFace';
      if (!block.classList.contains('codeBlockSetup')) {
        heading.draggable = true;
        heading.title = '끌어서 순서 바꾸기 · Alt + ↑/↓';
        heading.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown');
      }
      heading.dataset.blockFocus = id;
      heading.setAttribute('aria-expanded', 'false');
      heading.append(element('strong', name));
      const repeat = repeatOf(node);
      const badge = element('span', '', 'codeBlockBadge');
      if (node.kind === 'pause') badge.textContent = Number(node.args[0]) + ' ms';
      if (node.kind === 'light') {
        const hex = '#' + node.args.map(v => Number(v).toString(16).padStart(2, '0')).join('').toUpperCase();
        badge.textContent = hex;
        badge.style.setProperty('--block-light', hex);
      }
      if (repeat) {
        repeatFaces.set(repeat, heading);
        block.classList.add('repeatPacket');
        block.dataset.repeat = String(repeatCount(repeat));
        badge.textContent = repeatCount(repeat) ? repeatCount(repeat) + '회' : '0회 · 건너뜀';
      }
      if (badge.textContent) {
        heading.append(badge);
        heading.setAttribute('aria-label', name + ' · ' + badge.textContent);
      }
      row.append(heading);
      const choose = element('label', '', 'codeBlockChoose');
      const check = element('input'); check.type = 'checkbox'; check.checked = selected.has(node);
      check.setAttribute('aria-label', path.concat(index).map(i => i + 1).join('-') + '번 ' + name + ' 블록 선택');
      check.onchange = () => { if (check.checked) selected.add(node); else selected.delete(node); };
      choose.append(check, document.createTextNode('선택'));
      row.append(choose);
      const editor = element('div', '', 'codeBlockEditor');
      dimensions(node, editor, block);
      editor.addEventListener('change', () => {
        if (node.kind === 'pause') badge.textContent = Number(node.args[0]) + ' ms';
        if (node.kind === 'light') {
          const hex = '#' + node.args.map(v => Number(v).toString(16).padStart(2, '0')).join('').toUpperCase();
          badge.textContent = hex;
          badge.style.setProperty('--block-light', hex);
        }
        if (badge.textContent) heading.setAttribute('aria-label', name + ' · ' + badge.textContent);
      });
      const actions = element('div', '', 'codeBlockActions');
      if (repeat) {
        const open = () => editGroup(position, id, block);
        const edit = button('묶음 고치기', open, name + ' 묶음 고치기');
        edit.className = 'repeatEdit';
        heading.title = '두 번 누르거나 Enter로 묶음 고치기 · Alt + ↑/↓로 옮기기';
        heading.addEventListener('dblclick', open);
        heading.addEventListener('keydown', event => {
          if (event.key !== 'Enter' || event.ctrlKey || event.metaKey || event.altKey) return;
          event.preventDefault();
          if (!event.repeat) open();
        });
        row.append(edit);
        row.addEventListener('contextmenu', event => {
          if (event.target.closest('input,summary')) return;
          selectBlock(node, block);
          groupMenu(event, edit, open);
        });
      }
      for (const [delta, label] of [[-1, '위로'], [1, '아래로']]) {
        const b = button(label, () => moveBlock(position, index + delta), name + ' 블록 ' + label);
        b.title = label + (delta < 0 ? ' (Alt+↑)' : ' (Alt+↓)');
        b.disabled = !canMoveBlock(position, index + delta); actions.append(b);
      }
      actions.append(button('삭제', () => {
        list.splice(index, 1);
        if (activeNode === node) activeNode = null;
        selected.delete(node);
        const neighbor = list.length ? [...path, Math.min(index, list.length - 1)].join('-') : path.join('-');
        changed(name + ' 블록을 삭제했어요.');
        render();
        (neighbor ? area.querySelector('[data-block-focus="' + neighbor + '"]') : popUndo)?.focus();
      }, name + ' 블록 삭제'));
      editor.append(actions); block.append(row, editor); ordered.append(block);
      if (activeNode === node) selectBlock(node, block);
      if (repeat) {
        const names = repeat.children.map(blockName);
        const summary = names.slice(0, 3).join(' → ') + (names.length > 3 ? ' 외 ' + (names.length - 3) + '개' : '');
        block.append(element('div', summary || '묶음 고치기에서 블록을 담아요', 'repeatSequence'));
        nestedGroupEditors(node, repeat, block);
      } else if (node.kind === 'bundle') {
        const details = element('details', '', 'codeBundleDetails');
        details.open = expandedBundles.has(node);
        details.ontoggle = () => {
          if (details.open) expandedBundles.add(node);
          else expandedBundles.delete(node);
        };
        details.append(element('summary', '자세히 보기'));
        block.append(details);
        drawList(node.children, details, nextPath, indent);
      } else if (node.children) drawList(node.children, block, nextPath, indent + '  ');
    });
    parent.append(ordered);
    repeatAction(parent, list, path, indent);
  }
  function render() {
    activeBlock = null;
    area.replaceChildren();
    if (!nodes.some(node => !isLightSetup(node))) area.append(element('p','주머니의 카드를 여기에 놓아요.', 'codeCanvasEmpty'));
    drawList(nodes, area);
    popUndo.disabled = !undo.length;
  }
  function refresh() {
    if (!visible() || draft === text.value) return;
    if (draft !== null) undo.length = 0;
    selected.clear();
    activeNode = null;
    draft = text.value;
    nodes = decode(draft);
    render();
  }
  function sync() {
    const coding = document.body.dataset.mode === 'code';
    modes.hidden = !coding;
    panel.hidden = !visible();
    document.body.classList.toggle('codeCanvasAvailable', visible());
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
    store(previous.source, false);
    nodes = decode(previous.source);
    activeNode = null;
    selected.clear();
    render();
    announce.textContent = '이전 코드로 되돌렸어요.';
    const restored = previous.focus && area.querySelector('[data-block-focus="' + previous.focus + '"]');
    if (restored) {
      for (let parent = restored.parentElement; parent && parent !== area; parent = parent.parentElement) {
        if (parent.matches('.codeBundleDetails')) parent.open = true;
      }
      restored.focus();
    } else if (popUndo.disabled) modes.querySelector('[data-editor="blocks"]').focus();
  };
  const topBlocks = () => [...area.querySelectorAll(':scope > .codeBlockItems > .codeBlock')];
  const rootBlock = element => element?.closest('#codeBlockList > .codeBlockItems > .codeBlock');
  window.placeOnCodeCanvas = (build, name, at) => {
    if (!visible() || text.readOnly) return false;
    const index = at ?? (activeBlock ? topBlocks().indexOf(rootBlock(activeBlock)) + 1 : nodes.length);
    const prefix = encode(nodes.slice(0,index)), suffix = encode(nodes.slice(index));
    const next = build(prefix, suffix);
    if (next === text.value) return false;
    const focusWasInCanvas = area.contains(document.activeElement);
    store(next);
    nodes = decode(next);
    activeNode = null;
    selected.clear();
    render();
    if (focusWasInCanvas) {
      const entries = topBlocks();
      const placed = entries.slice(index).find(block => block.querySelector(':scope > .codeBlockRow strong')?.textContent === name);
      (placed || entries[index])?.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.focus();
    }
    announce.textContent = name + ' 카드를 작업 공간에 놓았어요.';
    return true;
  };
  const canvasDragType = 'application/x-robot-canvas-block';
  const pouchDragType = 'application/x-robot-pouch-card';
  let draggedBlock = null, dropBlock = null;
  const dropLabel = element('span', '여기에 놓기', 'codeDropLabel');
  dropLabel.setAttribute('aria-hidden', 'true');
  function clearDrop() {
    dropBlock?.classList.remove('dropBefore','dropAfter');
    dropBlock = null;
    dropLabel.remove();
    area.classList.remove('placing');
  }
  function placement(event, moving) {
    const list = moving?.list || nodes, ordered = listElements.get(list);
    let block = moving ? event.target.closest('.codeBlock') : rootBlock(event.target);
    const underPointer = event.target.closest('.codeBlockItems');
    if (moving && underPointer && underPointer !== ordered) {
      announce.textContent = '같은 묶음 안에서만 옮길 수 있어요.';
      return null;
    }
    if (moving && list !== nodes && !underPointer) return null;
    if (block?.parentElement !== ordered) block = null;
    function aboveCenter(item) {
      const bounds = item.getBoundingClientRect();
      return event.clientY < bounds.top + bounds.height / 2;
    }
    if (!block && ordered) {
      const visibleBlocks = [...ordered.children].filter(item => !item.classList.contains('codeBlockSetup'));
      block = visibleBlocks.find(aboveCenter) || visibleBlocks.at(-1);
    }
    const before = Boolean(block && aboveCenter(block));
    const slot = block ? blockPositions.get(block).index + (before ? 0 : 1) : list.length;
    const index = moving && slot > moving.index ? slot - 1 : slot;
    return !moving || canMoveBlock(moving, index) ? {block, before, index} : null;
  }
  area.addEventListener('dragstart', event => {
    const face = event.target.closest('.codeBlockFace[draggable="true"]');
    if (!face || !visible() || text.readOnly) return;
    draggedBlock = face.closest('.codeBlock');
    draggedBlock.classList.add('moving');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(canvasDragType, 'block');
  });
  function dragSource(event) {
    const {types} = event.dataTransfer;
    if (draggedBlock?.isConnected && types.includes(canvasDragType)) return blockPositions.get(draggedBlock);
    return types.includes(pouchDragType) ? null : undefined;
  }
  area.addEventListener('dragover', event => {
    const moving = dragSource(event);
    if (moving === undefined) return;
    const target = placement(event, moving);
    if (!target) { clearDrop(); return; }
    event.preventDefault();
    event.dataTransfer.dropEffect = moving ? 'move' : 'copy';
    const {block,before} = target;
    const edge = before ? 'dropBefore' : 'dropAfter';
    if (block === dropBlock && (block ? block.classList.contains(edge) : area.classList.contains('placing'))) return;
    clearDrop();
    dropBlock = block;
    if (block) {
      block.classList.add(edge);
      block.append(dropLabel);
    } else {
      area.classList.add('placing');
      area.append(dropLabel);
    }
  });
  area.addEventListener('dragleave', event => {
    if (!area.contains(event.relatedTarget)) clearDrop();
  });
  area.addEventListener('drop', event => {
    const moving = dragSource(event);
    if (moving === undefined) return;
    event.preventDefault();
    const target = placement(event, moving);
    clearDrop();
    if (!target) return;
    if (moving) moveBlock(moving, target.index);
    else window.placeDraggedPouchCard?.(target.index);
  });
  document.addEventListener('dragend', () => {
    clearDrop();
    draggedBlock?.classList.remove('moving');
    draggedBlock = null;
  });
  panel.addEventListener('keydown', event => {
    const face = event.target.closest('.codeBlockFace');
    if (face && event.altKey && ['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const position = blockPositions.get(face.closest('.codeBlock'));
      const next = position.index + (event.key === 'ArrowUp' ? -1 : 1);
      if (!moveBlock(position, next))
        announce.textContent = event.key === 'ArrowUp' ? '이미 맨 위에 있어요.' : '이미 맨 아래에 있어요.';
    } else if (face && ['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const visibleFaces = [...area.querySelectorAll('.codeBlockFace')].filter(item => item.getClientRects().length);
      const offset = event.key === 'ArrowUp' ? -1 : 1;
      visibleFaces[visibleFaces.indexOf(face) + offset]?.focus();
    }
    if (face && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      popUndo.click();
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      document.getElementById('pRun').click();
    }
  });
  text.addEventListener('input', () => { if (!applying) refresh(); });
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  sync();
})();
