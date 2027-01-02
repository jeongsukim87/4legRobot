/* pouch.js — 👝 코드 주머니 · 빈 줄 없애기 (2026-12-05 연수 뒤 선생님 제안)
   · 동작 예시를 «주머니에 담기» 하면 카드 한 장(작은 주머니)이 된다. 카드마다 이름 · 반복 ×N · 속도 · 코드 보기·고치기(▾) · 순서(▲▼) · 미리 보기 · 빼기
   · 카드를 줄 세운 목록이 «큰 줄기» — «📥 입력창에 넣기» 로 순서대로 이어 붙이고, 반복은 for 로 감싸 입력창에 넣는다
   · 내 코드(입력창 전체 또는 고른 부분)도 담을 수 있다. 주머니는 이 브라우저(robot_pouch)에 남고 «내 작업» 파일에도 들어간다
   · «빈 줄 없애기»: 입력창의 빈 줄만 지운다 (// 설명 줄은 남긴다). ↶ 되돌리기 가능 */
(function () {
  'use strict';
  const KEY = 'robot_pouch', MAXN = 50, MAX_REPEAT = 4000, $ = id => document.getElementById(id);
  const tst = t => { try { if (typeof toast === 'function') toast(t); } catch (e) { } };
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '코드';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clampN = v => { const count = parseInt(v, 10); return Number.isFinite(count) ? Math.max(0, Math.min(MAXN, count)) : 1; };
  const MIN_SPEED = 0.25, MAX_SPEED = 3;
  const parseSp = (value, fallback = 1) => { const speed = Number(value); return speed >= MIN_SPEED && speed <= MAX_SPEED ? speed : fallback; };
  const cardTag = c => { const sp = parseSp(c.sp); return c.name + (c.n !== 1 ? ' ×' + c.n : '') + (sp !== 1 ? ' · ' + sp + '배' : ''); };
  const waitPattern=/^\s*basic\.pause\(\s*(\d+)\s*\)\s*;?\s*$/;
  const makeCard = (name, code, n = 1, sp = 1) => ({name:clean(name),code,n,sp,orig:code});
  const cardCommand=card=>card.code.replace(/\/\/.*$/m,'').trim();
  const duringTrack=card=>NeoPalette.read(cardCommand(card))?.during?'neo':StudioMatrix.read(cardCommand(card))?.during?'matrix':null;
  function cardInput(card){
    const headers=card.code.trim().split('\n',3).map(line=>readMotionInput(inputLine(line)));
    const [first,second]=headers;
    if(card.group==='input'){
      if(headers.length===1 && first?.type==='handler')return first;
      if(headers.length===2 && first?.type==='threshold' && Number.isFinite(first.thr) &&
        second?.type==='handler' && second.input==='sound')return {...second,thr:first.thr};
    }
    if(headers.length===1 && first?.type==='wait' && !Number.isNaN(first.thr))return first;
  }
  window.updateInputThreshold=(source,value)=>{
    const rows=source.split('\n');
    const first=rows.findIndex(line=>line.trim());
    if(first<0)return source;
    const line=rows[first];
    const command=readMotionInput(inputLine(line));
    if(command?.type==='handler'){
      const threshold=command.code(value).split('\n')[0];
      rows.splice(first,0,/^[ \t]*/.exec(line)[0]+threshold);
    }else if(command?.type==='threshold'||command?.input==='sound'){
      const comment=line.indexOf('//'), before=comment<0?line:line.slice(0,comment);
      rows[first]=before.replace(/\d+(?=\s*\)\s*;?\s*$)/,String(value))+line.slice(before.length);
    }
    return rows.join('\n');
  };
  const inputHandler=card=>card.group==='input' ||
    card.group==='custom' && card.children.length===1 && inputHandler(card.children[0]);
  function readCards(raw) {
    function normalize(list, depth = 0) {
      if (!Array.isArray(list) || depth > 24) return [];
      return list.filter(c => c && typeof c.code === 'string').map(c => {
        const card=makeCard(c.name,c.code,clampN(c.n),parseSp(c.sp));
        if(typeof c.orig==='string') card.orig=c.orig;
        if(typeof c.thumb==='string' && /^data:image\/(?:jpeg|png);base64,/.test(c.thumb) && c.thumb.length<60000) card.thumb=c.thumb;      // «📸 자세 담기» 사진 — 새로고침해도 남게 (공통검토 #268)
        const input=c.group==='input' && cardInput(c)?.type==='handler';
        if((['repeat','custom'].includes(c.group)||c.group==='during'&&duringTrack(c)||input) && Array.isArray(c.children)){
          card.group=c.group;
          if(c.group==='during'){card.n=1;card.end=c.end==='끄기'?'끄기':'켜두기';}
          if(input){card.n=1;card.close=typeof c.close==='string'&&inputClose.test(inputLine(c.close))?c.close:'})';}
          if(c.group==='repeat' && Number.isInteger(c.n))card.n=Math.max(0,Math.min(MAX_REPEAT,c.n));
          card.children=normalize(c.children,depth+1);
        }
        return card;
      });
    }
    try { return normalize(JSON.parse(raw || '[]')); } catch (_) { return []; }
  }
  const MY_KEY='robot_custom_blocks';
  let bag=[], myBlocks=[];
  try { bag=readCards(WorkStorage.getItem(KEY)); myBlocks=readCards(WorkStorage.getItem(MY_KEY)); } catch (_) {}
  let openI=-1, editT=0, editP=null, customDraft=null;
  const pouchUndo=[], pouchRedo=[];
  let historyStep=0;
  window.nextClipHistoryStep=()=>++historyStep;
  function rememberPouch() {
    pouchUndo.push({bag:structuredClone(bag),at:window.nextClipHistoryStep()});
    if(pouchUndo.length>20) pouchUndo.shift();
    pouchRedo.length=0;
    window.clearCanvasRedo?.();
  }
  function restorePouch(redo) {
    const from=redo?pouchRedo:pouchUndo, to=redo?pouchUndo:pouchRedo;
    const item=from.pop();
    if(!item)return;
    to.push({bag:structuredClone(bag),at:window.nextClipHistoryStep()});
    cancelEdit();
    bag=item.bag;
    openI=-1;
    save();
    paint();
    tst(redo?'주머니 변경을 다시 적용했어요.':'주머니를 한 단계 되돌렸어요.');
  }
  window.pouchHistory={
    time:redo=>(redo?pouchRedo:pouchUndo).at(-1)?.at ?? -1,
    clearRedo:()=>{pouchRedo.length=0;},
    restore:restorePouch
  };
  let saveWarned = false;
  function storeCards(key,cards){
    try{WorkStorage.setItem(key,JSON.stringify(cards))}
    catch(error){
      if(error.name!=='QuotaExceededError'&&error.code!==22)throw error;
      WorkStorage.setItem(key,JSON.stringify(cards,(k,v)=>k==='thumb'?undefined:v));
      tst('저장 공간이 부족해 사진을 빼고 동작만 저장했어요.');
    }
  }
  function syncPoseThumbs(card){
    if(card?.thumb&&card.code)window.rememberPoseThumb?.(card.code,card.thumb);
    card?.children?.forEach(syncPoseThumbs);
  }
  const save = () => { setTimeout(followPose); try { bag.length ? storeCards(KEY,bag) : WorkStorage.removeItem(KEY); saveWarned = false; if (window.__unsavedWork) delete window.__unsavedWork[KEY]; } catch (e) { if (window.__unsavedWork) window.__unsavedWork[KEY] = JSON.stringify(bag); window.__markWorkDirty?.(); if (!saveWarned) { saveWarned = true; tst('⚠ 브라우저 저장 공간이 부족해 새로고침하면 사라질 수 있어요. 큰 카드를 빼거나 «💾 저장»으로 남겨요.'); } } };      /* 조용히 사라지던 것 (공통검토 #150) */
  function updateSpeed(input, card) {
    const speed = input.value===""&&!input.validity.badInput?1:parseSp(input.value, null);
    if (speed === null) return false;
    input.classList.toggle('on', speed !== 1);
    if (card.sp !== speed) { rememberPouch(); card.sp = speed; save(); }
    return true;
  }

  const stripSetup = /^\s*(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^)]*\)\s*;?\s*(?:\/\/.*)?$/;
  const workLine = /^(\s*(?:await\s+)?Work\s*\()([^)]*)(\))/;
  const pauseLine = /^(\s*(?:await\s+)?(?:basic\s*\.\s*)?pause\s*\(\s*)(\d+(?:\.\d+)?|\.\d+)(\s*\))/;

  function repeatBody(body, count, keepLoop = false) {
    if (count === 1 && !keepLoop) return body;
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

  window.scaleClipText = (source, speed) => scaleProgram(source.split('\n').map(text => ({text,speed})));
  function compile(list, prefix = '', suffix = '', keepSpeed = false) {
    let setup = '';
    const hasSetup = (prefix + '\n' + suffix).split('\n').some(line => stripSetup.test(line));
    const rows = [];
    const add = (text, speed = 1) => text.split('\n').forEach(line => rows.push({ text: line, speed }));
    if (prefix) add(prefix);
    for (const card of list) {
      const body = (card.children ? compile(card.children,'','',keepSpeed) : card.code).split('\n').filter(line => {
        if (!stripSetup.test(line)) return true;
        if (!setup) setup = line.trim();
        return false;
      }).join('\n').replace(/\s+$/, '').replace(/^\s*\n/, '');
      add('// ▼ ' + card.name);
      const speed=card.children || card.n===0 ? 1 : parseSp(card.sp);
      if(card.group==='during'){
        add(card.code);
        if(body)add(body);
        add(NeoPalette.doneCode(duringTrack(card),card.end));
      }else if(card.group==='input'){
        add(card.code);
        if(body)add(body.split('\n').map(line=>line.trim()?'    '+line:line).join('\n'));
        add(card.close);
      }else if (keepSpeed && card.n===1 && speed!==1) {
        add('// @clip-speed '+JSON.stringify([speed,body]));
        add(window.scaleClipText(body,speed));
      } else add(repeatBody(body,card.n,card.group==='repeat'),speed);
      add('// ▲');
    }
    if (setup && !hasSetup) rows.unshift({ text: setup, speed: 1 });
    const placed = scaleProgram(rows);
    return suffix ? placed + '\n' + suffix : placed;
  }
  let previewOwned = false;      /* 마우스 미리 보기가 직접 시작한 실행인지 — 아니면 멈출 때 남의 실행을 건드리지 않는다 */
  function hoverBusy() {      /* 실행·유튜브·공연·자세 편집 중이면 마우스 미리 보기는 끼어들지 않는다 */
    try {
      if (window.EDPLAYING) return true;
      if (typeof MUS !== 'undefined' && MUS.active) return true;
      if (typeof RUNINFO !== 'undefined' && RUNINFO && !RUNINFO.done && !window.EXPREVIEW) return true;
      if (typeof PH !== 'undefined' && PH.run && !window.EXPREVIEW) return true;      // 물리 모드로 본 코드가 실행 중 (공통검토 #267)
      if (typeof POSE !== 'undefined' && POSE.base) return true;
    } catch (e) { }
    return false;
  }
  function preview(code, what, quiet) {
    if (!code.trim()) return;
    previewOwned = false;
    if (quiet && hoverBusy()) return;
    const steps=parseMotion(code, Number($('pDelay')?.value) || 25);
    if (!steps.length && !steps.handlers?.length) { tst('실행할 동작이 없어요. 0회 반복은 건너뛰어요.'); return; }
    if (typeof ensureRobot === 'function' && !ensureRobot()) return;
    try { if (typeof ensureFlat === 'function') ensureFlat(); } catch (e) { }
    if (typeof lintBlock === 'function' && lintBlock(code)) return;
    if (!quiet) tst('«' + what + '» 미리 보기 — 입력창은 그대로예요');
    /* 불빛 코드가 있으면 네오픽셀을 자동으로 달고 실행한다 (미리 보기 중에는 달지 않던 것을 — 예시 실행은 코드대로 보여 준다) */
    try { if (typeof attachNeoForCode === 'function') { window.EXPREVIEW = false; attachNeoForCode(code); } } catch (e) { }
    window.EXPREVIEW = true; previewOwned = Boolean(quiet); runMotion(code, Number(($('pDelay') || {}).value) || 25);
  }
  function stopPreview() { try { if (!previewOwned) return; previewOwned = false; if (window.EXPREVIEW && typeof stopMotion === 'function') { stopMotion(); window.EXPREVIEW = false; if (typeof RUNPOS !== 'undefined') RUNPOS.active = false; if (typeof PH !== 'undefined' && PH.on && typeof phReset === 'function') phReset(true); else { ensureFlat(); applyD(new Array(12).fill(0)); } } } catch (e) { } }      /* 마우스를 치우면 멈추고 기본 자세로 */
  /* 카드를 한 번 하고 나면 처음 자세와 몇 도 어긋나는지 (Work 는 «얼마나 더 움직일지» 라 반복하면 쌓인다). for·while 이 있으면 계산하지 않는다 */
  function drift(code) {
    code = String(code).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');      /* 주석 속 «복귀()» 설명에 속아 경고가 사라졌다 (공통검토 #163) */
    if (/\b(for|while)\b/.test(code) || /^\s*WorkLst\s*=/m.test(code)) return 0; const t = new Array(12).fill(0);
    for (const m of code.matchAll(/^\s*Work\s*\(([^)]*)\)/gm)) m[1].split(',').slice(0, 12).forEach((a, i) => { const x = Number(a); if (isFinite(x)) t[i] += x; });
    if (/복귀\s*\(/.test(code)) return 0; return Math.max(...t.map(Math.abs));
  }
  function uniq(name) { let n = clean(name), k = 2; const has = x => bag.some(c => c.name === x); if (!has(n)) return n; while (has(n + ' (' + k + ')')) k++; return n + ' (' + k + ')'; }

  const motionCategories = {
    이동: ['앞으로 걷기', '뒤로 걷기', '왼쪽 돌기', '오른쪽 돌기', '앞으로 기어가기', '왼쪽으로 이동', '오른쪽으로 이동', '옆으로 비켜가기'],
    자세: ['앉았다 서기', '앉아 벌리기', '기본 자세로 돌아가기'],
    표현: ['손인사 1', '손인사 2'],
    묘기: ['서서 벌리기', '일어나 만세'],
    안무: [],
    미션: ['장애물 넘어가기', '장애물 연속 넘기', '높은 곳 잔해물 치우기', '창작 예시']
  };
  const extraMotions = {'옆으로 비켜가기':SLOTEX.A, '장애물 연속 넘기':SLOTEX.B, '창작 예시':SLOTEX.E};
  const categories=Object.keys(motionCategories);
  const paletteCategories=[...categories,'불빛','표정·LED','쉬기','반복','입력','내 블록','동작 사전'];
  const categoryColors={이동:'#79b7ff', 자세:'#69e2d0', 표현:'#ffa8d9', 묘기:'#ffd174', 안무:'#b9a8ff', '춤 예제':'#b9a8ff', 미션:'#e2e984',
    불빛:'#ff967e', 쉬기:'#c1cadb', 반복:'#87e889', '표정·LED':'#f5a3ff', 입력:'#7fdac7', '내 블록':'#83d6ff', '동작 사전':'#ddbd9a'};
  const categoryIcons={
    이동:'👣', 자세:'🧍', 표현:'👋', 묘기:'🤸', 안무:'🎵', '춤 예제':'💃', 미션:'🚨',
    불빛:'💡', 쉬기:'⏸️', 반복:'🔁', '표정·LED':'🙂', 입력:'👂', '내 블록':'🧩', '동작 사전':'📚'
  };
  function decorateCategoryButton(button,category){
    colorize(button,category);
    const icon=document.createElement('span');
    icon.className='blockCategoryIcon';
    icon.setAttribute('aria-hidden','true');
    icon.textContent=categoryIcons[category];
    const label=document.createElement('span');      /* 글씨를 따로 감싼다 — 칸이 좁아지면 글씨는 숨기고 아이콘만 크게 */
    label.className='blockCategoryLabel';
    label.append(...[...button.childNodes]);
    if(category==='미션'&&label.textContent==='미션'){label.textContent='구조 동작';button.title='구조 동작';}      // 위쪽 «🎯 미션» 단추와 헷갈리지 않게 이름만 바꾼다
    button.append(icon,label);
    if(!button.title)button.title=category;
  }
  function colorize(node,category){
    if(!categoryColors[category])return;
    node.dataset.blockCategory=category;
    node.style.setProperty('--category-color',categoryColors[category]);
  }
  const danceGroups = () => (window.MOTION_DICT || []).filter(group => group.no > 0 && group.items.length);
  const danceKey = (group, clip) => group.title + ' · ' + clip.id;
  const danceName = (group, item, index) => group.title + ' · ' + window.motionClipName(item,index);
  window.robotClipLibrary = {
    preview: (code, what) => preview(String(code || ''), what, true),
    stopPreview,
    categories,
    paletteCategories,
    decorateCategoryButton,
    colorize,
    customClips:()=>myBlocks.map(card=>({name:card.name,code:compile([card],'','',true)})),
    categoryOf(name) {
      return categories.find(category => motionCategories[category].includes(name)) ||
        (danceGroups().some(group => group.items.some((clip,index) => name === clean(danceName(group,clip,index)) || name === danceKey(group,clip) || name.startsWith(danceKey(group,clip)+' · '))) ? '안무' : null);
    },
    has(name) { return Boolean(this.categoryOf(name)); },
    isCustom(name){return myBlocks.some(card=>card.name===name);},
    fill(category, parent, makeTile) {
      if (category !== '안무') {
        for (const name of motionCategories[category]) {
          parent.append(makeTile({name, code:name === '기본 자세로 돌아가기' ? '복귀()' : extraMotions[name] ?? MACROS[name]}));
        }
        return;
      }
      const songs = danceGroups();
      const song = document.createElement('select'), clips = document.createElement('div');
      song.className = 'clipSongPicker';
      song.setAttribute('aria-label','안무 곡 선택');
      clips.className = 'clipDanceChoices';
      for (const group of songs) song.add(new Option(group.title, String(group.no)));
      function showClips() {
        clips.replaceChildren();
        const group = songs.find(group => String(group.no) === song.value);
        if (!group) return;
        group.items.forEach((clip,index)=>{
          clips.append(makeTile({name:danceName(group,clip,index),label:window.motionClipName(clip,index),code:window.dictCode?.(clip.code) ?? clip.code}));
        });
      }
      song.onchange = showClips;
      window.__clipNeoRefresh = () => { if (clips.isConnected) showClips(); };      // 네오픽셀을 켜고 끄면 색 줄이 들어갈지도 바뀐다 (리스너는 한 번만 달고, 지금 열린 목록만 다시 그린다)
      if (!window.__clipNeoBound) { window.__clipNeoBound = true; document.getElementById('bNeo')?.addEventListener('click', () => setTimeout(() => window.__clipNeoRefresh?.(), 0)); }
      parent.append(song, clips);
      showClips();
    }
  };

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
    + '#pouchBox .pcVisualCard>.pcRow.hasPre{flex-wrap:wrap}'
    + '#pouchBox .pcWaitPresets{display:inline-flex;gap:3px;white-space:nowrap}'
    + '#pouchBox .pcWaitPresets button[aria-pressed="true"]{background:#24518a;color:#fff;border-color:var(--acc)}'
    + '#pouchBox .pcCard.open button[data-k="open"]{color:#ffd166;border-color:#5b86e0}'
    + '#pouchBox .pcAdv>summary{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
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
    + '#pouchBox{position:absolute;top:56px;left:8px;z-index:25;width:390px;container-type:inline-size;min-width:min(220px,calc(100% - 12px));max-width:calc(100% - 12px);display:none;flex-direction:column;background:#141a2b;border:1px solid #4a5d94;border-radius:10px;box-shadow:0 8px 26px #000b;font-size:12.5px;color:#e8ecf5;max-height:var(--pcMaxHeight,calc(100% - 64px))}'
    + 'body:is([data-mode="code"],[data-mode="lab"]) #pouchBox:not(.off),body[data-mode="show"] #pouchBox:not(.off){display:flex}'
    + '#main:not(.dictPaired)>#pouchBox:not([style*="left:"]){max-width:min(44%,calc(100% - 16px))}'
    + 'body.codeCanvasAvailable #main:not(.dictPaired)>#pouchBox:not([style*="left:"]){max-width:min(72%,calc(100% - 16px))}'
    + '#pouchBox .pcBar{display:flex;flex-shrink:0;align-items:center;gap:6px;padding:6px 6px 6px 10px;background:linear-gradient(#2a3658,#1f2944);border-bottom:1px solid #3a4a78;border-radius:10px 10px 0 0;cursor:grab;user-select:none;touch-action:none;font-weight:700;color:#cfe0ff}'
    + '#pouchBox .pcBar:active{cursor:grabbing}#pouchBox .pcTitle{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#pouchBox .pcWinB{width:24px;height:22px;padding:0;min-width:0;border-radius:5px;border:1px solid #44557f;background:#1a2340;color:#cfe0ff;font-size:12px;line-height:1;cursor:pointer}'
    + '#pouchBox .pcWinB:hover{background:#2c3a63}#pouchBox .pcWinB.x:hover{background:#a33;border-color:#c55}'
    + '#pouchBox .pcBody{box-sizing:border-box;padding:7px 8px 13px;overflow:auto;min-height:0;height:460px}'
    + '#pouchBox #pouchLoadRow{display:none}#pouchBox.pcMoreOpen #pouchLoadRow{display:flex}#pouchBox #pouchTrayActions button{white-space:nowrap;word-break:keep-all}#pouchBox #pouchMore{flex:0 0 auto;min-width:40px;padding:4px 10px;font-weight:800;letter-spacing:1px}#pouchBox.pcMoreOpen #pouchMore{background:#2f4f8f}'
    + '#pouchBox.min{border-radius:10px}#pouchBox.min .pcBody{display:none}#pouchBox.min .pcBar{border-bottom:0;border-radius:10px}'
    + '#pouchBox .sbRow{display:flex;gap:4px;margin-top:5px}#pouchBox .sbRow button{flex:1}'
    + '#pouchDock{flex:2!important;min-width:0;white-space:nowrap}.codeEditorTools{flex-wrap:nowrap!important}.codeEditorTools>button{padding-inline:5px!important;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pouchDock.on{border-color:#ffd166}'
    + '#pouchBox .pcSep{display:flex;align-items:center;gap:6px;margin:9px 0 2px;color:#8ea0c8;font-size:11.5px}#pouchBox .pcSep:before,#pouchBox .pcSep:after{content:"";flex:1;border-top:1px dashed #44557f}'
    + '#pouchBox .pcPalette{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}#pouchBox [hidden]{display:none!important}'
    + '#pouchBox .pcSectionTitle{display:block;margin:3px 0 6px;color:#e1ebff;font-size:13px}'
    + '#pouchBox .pcMotionLinks{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0}'
    + '#pouchBox .pcMotionLinks button{padding:4px 6px;font-size:12px}'
    + '#pouchBox .pcScreenReader{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}'
    + 'body.codeCanvasAvailable #pouchBox #pouchX{display:none}'
    + '#pouchBox .pcPlace{display:none}body.codeCanvasAvailable #pouchBox .pcPlace{display:inline-block}'
    + 'body.codeCanvasAvailable #pouchBox .pcNo{cursor:grab}body.codeCanvasAvailable #pouchBox .pcNo:before{content:"⠿ ";color:#b5d9ff}#pouchBox .pcNo{user-select:none}'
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
    + '<button type="button" class="pcWinB pcUndo" id="pouchUndo" title="되돌리기 (Ctrl+Z)" aria-label="되돌리기">↶</button><button type="button" class="pcWinB pcUndo" id="pouchRedo" title="다시 하기 (Ctrl+Y · Ctrl+Shift+Z)" aria-label="다시 하기">↷</button>'
    + '<button type="button" class="pcWinB" id="pouchMin" title="접기 / 펴기" aria-label="주머니 창 접기">─</button><button type="button" class="pcWinB x" id="pouchX" title="닫기 — 왼쪽 «👝 코드 주머니» 단추로 다시 열어요" aria-label="주머니 창 닫기">✕</button></div>'
    + '<div class="pcBody">'
    + '<div id="pouchAdded" class="pcScreenReader" role="status"></div>'
    + '<button type="button" id="pouchCategoryToggle" aria-controls="pouchToolbox" aria-expanded="false">블록 꾸러미</button>'
    + '<div class="pcWorkspace">'
    + '<section id="pouchToolbox" class="pcToolbox" aria-label="블록 종류 목록">'
    + '<div id="pouchMotionCategories" class="blockPaletteCategories" role="group" aria-label="블록 종류">'
    + '<button type="button" id="pouchShowColor" title="로봇에 불빛을 켜고 싶을 때 색이나 불빛 효과를 골라요" aria-expanded="false" aria-controls="pouchColorSlot">불빛</button>'
    + '<button type="button" id="pouchMatrixTool" title="마이크로비트에 보여 줄 표정이나 그림이 필요할 때 골라요" aria-expanded="false" aria-controls="pouchMatrixBox">표정·LED</button>'
    + '<button type="button" id="pouchShowWait" title="동작 사이에 쉬고 싶을 때 0.5초 쉬는 블록을 넣어요">쉬기</button>'
    + '<button type="button" id="repeatTool" title="같은 동작을 여러 번 할 때 동작을 담을 반복 블록을 넣어요">반복</button>'
    + '<button type="button" id="pouchInputTool" title="로고를 누르거나 큰 소리가 날 때 반응하는 블록을 골라요" aria-expanded="false" aria-controls="pouchInputBox">입력</button>'
    + '<button type="button" id="pouchMyBlocks" aria-expanded="false" aria-controls="pouchMyDrawer">내 블록</button>'
    + '<button type="button" id="pouchDictionary">동작 사전</button></div></section>'
    + '<div class="pcWork">'
    + '<div id="pouchOptions" hidden>'
    + '<div id="pouchMotionBox" hidden><div id="pouchBasicMotions" class="pcPalette"></div></div>'
    + '<div id="pouchColorSlot" hidden></div><div id="pouchMatrixBox" class="matrixPicker" hidden></div>'
    + '<div id="pouchInputBox" class="pcPalette" hidden></div>'
    + '<div id="pouchMyDrawer" hidden><div id="pouchMyLibrary" class="pcPalette"></div><p id="pouchMyEmpty">아직 저장한 블록이 없어요.<br>블록을 마우스 오른쪽 단추로 눌러 «내 블록으로 저장» 을 골라요.</p><button type="button" id="pouchSaveAll"></button></div>'
    + '</div>'
    + '<section id="pouchTray" class="pcTray" aria-label="담은 카드" tabindex="0">'
    + '<div class="pcTrayCards"><div class="pcList" id="pouchList"></div><p id="pouchTrayEmpty" title="복사한 코드는 마우스 오른쪽 단추 → «붙여넣기» 로 넣어요">여기에 블록을 담아요</p></div>'
    + '<div class="sbRow" id="pouchLoadRow"><button type="button" id="pouchLoad" title="왼쪽 여러 줄 입력의 코드를 블록으로 바꿔 주머니에 담아요 (입력창은 그대로예요)">📥 입력창 코드를 블록으로 담기</button></div>'
    + '<div class="sbRow" id="pouchTrayActions"><button type="button" id="pouchPlay" title="주머니의 카드만 화면 로봇으로 실행해요">▶ 미리보기</button><button type="button" id="pouchPut" class="sbBlue" title="«입력창에 넣기» — 입력창 맨 뒤나 커서 위치에 주머니 코드를 넣어요">📥 넣기</button><button type="button" id="pouchMore" aria-expanded="false" aria-controls="pouchLoadRow" title="더 보기 — 입력창 코드를 블록으로 담기">···</button></div></section>'
    + '<section id="pocketCustomDraft" aria-label="내 블록 고치기" hidden><div class="pcMineHead"><span aria-hidden="true">✏️</span><input id="pocketName" maxlength="40" required aria-label="내 블록 이름"><b>고치는 중</b></div>'
    + '<div id="pocketDraftItems" class="pcList" tabindex="-1"></div><div class="pcDraftRow"><button type="button" id="pocketTryBlock" title="내 블록을 저장하기 전에 화면 로봇으로 움직임을 확인해요">▶ 미리 보기</button><button type="button" id="pocketSaveBlock" class="sbBlue" title="고친 내용을 내 블록에 저장해요">💾 저장</button><button type="button" id="pocketCancelBlock">취소</button></div></section>'
    + '<div class="pcPoseRow"><button type="button" id="pocketAddPose" title="자세 담기 = 지금 화면 자세를 코드에 담아요. 기본 자세 담기 = 모든 관절이 기본 자세로 돌아오는 동작을 담아요. (위의 «↺ 기본 자세»는 화면 로봇만 되돌려요.)">📸 자세 담기</button><button type="button" id="pocketAddHome" title="자세 담기 = 지금 화면 자세를 코드에 담아요. 기본 자세 담기 = 모든 관절이 기본 자세로 돌아오는 동작을 담아요. (위의 «↺ 기본 자세»는 화면 로봇만 되돌려요.)">↺ 기본 자세 담기</button></div>'
    + '</div></div></div>'
    + '<div class="pcResize pcResizeLeft" title="왼쪽이나 아래로 끌어서 창을 넓혀요"></div>'
    + '<div class="pcResize" title="오른쪽이나 아래로 끌어서 창을 넓혀요"></div>';
  (document.getElementById('main') || document.body).appendChild(box);
  /* 왼쪽 칸에는 창을 열고 닫는 단추만 둔다 */
  const dock = document.createElement('button'); dock.type = 'button'; dock.id = 'pouchDock'; dock.title = '코드 주머니 열기 또는 닫기'; dock.setAttribute('aria-controls','pouchBox');
  editorTools.prepend(dock);      /* «크게 보기»·«빈 줄 없애기» 와 한 줄로 (2026-12-10 선생님) */
  window.dispatchEvent(new Event('studio:pouch-ready'));
  const list = $('pouchList');
  /* 창 다루기: 끌어 옮기기 · 접기 · 닫기 · 크기 — 자리는 이 브라우저에 기억 */
  const WK = 'robot_pouch_win', ls = () => { try { return JSON.parse(localStorage.getItem(WK) || '{}') || {}; } catch (_) { return {}; } }, lsw = o => { try { localStorage.setItem(WK, JSON.stringify(Object.assign(ls(), o))); } catch (_) { } };
  const body = box.querySelector('.pcBody');
  const stage=$('main');
  const fit = () => {
    const parent = box.parentElement;
    const floating=parent===stage && !stage.classList.contains('dictPaired') && box.offsetWidth>0;
    const offset=floating && box.offsetLeft<60 && !box.classList.contains('min') ? box.offsetLeft+box.offsetWidth+8 : 0;      /* 왼쪽에 붙어 있으면 크기를 바꿔도 로봇 화면이 옆으로 비켜 준다 (2026-12-11 선생님: 늘린 주머니가 «처음부터 실행»을 가림) */
    const value=offset ? offset+'px' : '';
    if(stage.style.getPropertyValue('--pcSpace')!==value){
      stage.style.setProperty('--pcSpace',value);
      resize();
    }
    if (!floating) return;
    const bar = $('playBar');
    const bottom = bar && bar.offsetHeight ? bar.offsetTop : parent.clientHeight;
    if (box.style.left) {
      const left = Math.max(0, Math.min(parent.clientWidth - box.offsetWidth, parseFloat(box.style.left)));
      const top = Math.max(0, Math.min(Math.max(0, bottom - 130), parseFloat(box.style.top)));
      box.style.left = left + 'px';
      box.style.top = top + 'px';
    }
    box.style.setProperty('--pcMaxHeight', Math.max(34, bottom - box.offsetTop - 8) + 'px');
  };
  const place = (x, y) => { box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.right = 'auto'; fit(); };
  const showWin = on => { box.classList.toggle('off', !on); dock.classList.toggle('on', on); lsw({ off: !on }); paintDock(); };
  const paintDock = () => {
    { const m = $('pouchMin'), min = box.classList.contains('min'); if (m) { m.title = min ? '펼치기' : '접기'; m.setAttribute('aria-label', min ? '주머니 창 펼치기' : '주머니 창 접기'); } }
    const isOpen = box.parentElement.matches('details') ? box.parentElement.open : !box.classList.contains('off') && !box.classList.contains('min');
    dock.textContent = '👝 코드 주머니' + (bag.length && !document.body.classList.contains('codeCanvasAvailable') ? ' (' + bag.length + ')' : '');
    dock.setAttribute('aria-expanded', String(isOpen));
  };
  { const s = ls(); if (s.x != null) place(s.x, s.y); if (s.w) box.style.width = s.w + 'px'; if (s.h && s.h >= 240) { body.style.height = s.h + 'px'; box.style.height = 'auto'; }      /* 너무 작게 저장된 높이는 무시한다 — 창이 한 줄만 남던 것 */ if (s.min) box.classList.add('min'); if (s.off !== false) box.classList.add('off'); dock.classList.toggle('on', s.off === false); }
  function revealPouch() {
    showPouch();
    if (box.parentElement.matches('details')) box.scrollIntoView({block:'nearest'});
  }
  const blockMode = () => document.body.classList.contains('codeCanvasAvailable');
  const minWin = on => { box.classList.toggle('min', on); lsw({ min: on }); paintDock(); };
  /* 과학 실험실처럼 넓은 창을 열 때 잠깐 접었다가 되돌린다 (선생님·학생이 고른 접기 값은 바꾸지 않는다) */
  window.pouchFold = () => {
    if (box.classList.contains('min') || box.classList.contains('off') || box.parentElement !== $('main')) return null;
    box.classList.add('min'); paintDock();
    return () => { if (box.classList.contains('min') && !ls().min) { box.classList.remove('min'); paintDock(); } };
  };
  dock.onclick = () => {
    if (box.parentElement.matches('details')) {
      if (box.parentElement.open) box.parentElement.open = false;
      else revealPouch();
    } else if (box.classList.contains('off') || box.classList.contains('min')) revealPouch();
    else if (blockMode()) minWin(true);      /* 블록 화면에서는 닫지 않고 접기만 — 주머니가 없으면 코딩을 할 수 없다 */
    else showWin(false);
    paintDock();
  };
  $('pouchX').onclick = () => { showWin(false); if (dock.closest('[inert]')) document.getElementById('sideFold')?.focus(); else dock.focus(); };      /* 왼쪽 창이 접혀 있으면 «펼치기» 단추로 (#260) */
  function showPouch() {
    if (box.parentElement.matches('details')) box.parentElement.open = true;
    if (box.classList.contains('off')) showWin(true);
    if (box.classList.contains('min')) { box.classList.remove('min'); lsw({ min: false }); }
  }
  window.openTourPouch = () => {
    const off = box.classList.contains('off'), min = box.classList.contains('min'), parent = box.closest('details'), open = parent?.open;
    showPouch();
    return () => { minWin(min); showWin(!off); if (parent) parent.open = open; };
  };
  $('compactPouch').addEventListener('toggle', () => { if ($('compactPouch').open && $('compactPouch').contains(box)) showPouch(); paintDock(); });      // 닫아 둔 주머니도 제목을 펼치면 보이게
  $('pouchMin').onclick = () => minWin(!box.classList.contains('min'));
  let drag = null; const bar = box.querySelector('.pcBar');
  bar.addEventListener('pointerdown', e => { if (box.parentElement.matches('details,.dictPaired') || e.target.closest('button')) return; const r = box.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { bar.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault(); });
  bar.addEventListener('pointermove', e => { if (!drag) return; const m = box.parentElement.getBoundingClientRect(); place(e.clientX - drag.dx - m.left, e.clientY - drag.dy - m.top); });
  bar.addEventListener('pointerup', () => { if (!drag) return; drag = null; if (box.style.left) lsw({ x: parseFloat(box.style.left), y: parseFloat(box.style.top) }); });
  bar.addEventListener('dblclick', e => { if (box.parentElement.matches('details,.dictPaired') || e.target.closest('button')) return; box.style.left = box.style.top = box.style.right = box.style.width = ''; body.style.height = ''; lsw({ x: null, y: null, w: null, h: null }); });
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
    box.style.height = 'auto';      /* 기본 높이(680)를 풀어 줘야 창이 작아진다 (2026-12-11 선생님) */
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
  const observer=new ResizeObserver(fit);
  observer.observe(box);
  observer.observe(stage);
  observer.observe($('playBar'));
  new MutationObserver(fit).observe(stage,{attributes:true,attributeFilter:['class']});
  addEventListener('resize', fit);

  const warnTitle = c => { const d = c.n > 1 ? drift(c.code) : 0; return d >= 1 ? '끝나면 처음 자세와 최대 ' + d + '° 달라져 ×' + c.n + '에 ' + d * c.n + '° 쌓여요. 자세가 틀어지면 횟수를 줄이거나 끝에 복귀()를 넣어요.' : ''; };
  const errList = code => { if (typeof window.lintErrors !== 'function') return []; try { const e = window.lintErrors(code); return Array.isArray(e) ? e : []; } catch (_) { return []; } };
  const errText = es => { if (!es || !es.length) return ''; const e0 = es[0]; return e0.ln + '번째 줄: ' + e0.msg + (e0.fix ? ' → ' + e0.fix : '') + (es.length > 1 ? ' (외 ' + (es.length - 1) + '곳)' : ''); };
  function colorDots(code) {
    const body = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const matches = body.matchAll(/(?:neo\.color|strip\.showColor\s*\(\s*neopixel\.rgb)\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g);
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
  let pocketPend = null;      // 카드 고치기 칸에 쓰는 중인 글자
  function flushPocket() { const run = pocketPend; pocketPend = null; if (run) run(); }
  function applyEdit() {
    flushPocket();
    clearTimeout(editT); editT = 0; const p = editP; editP = null; if (!p || !bag[p.i]) return;
    const code = p.ta.value.replace(/\r/g, '');
    if (bag[p.i].code !== code) { rememberPouch(); bag[p.i].code = code; save(); }
    if (p.card && p.card.isConnected) syncCard(p.card, bag[p.i]);
  }
  function toggleOpen(i, focusBtn) {
    if (!bag[i]) return; applyEdit(); openI = openI === i ? -1 : i; paint();
    if (focusBtn) { const ob = list.querySelector('.pcCard[data-i="' + i + '"] button[data-k="open"]'); if (ob) ob.focus(); }
  }

  const motionBox = $('pouchMotionBox'), motionCategoriesBar = $('pouchMotionCategories');
  const categoryToggle = $('pouchCategoryToggle');
  const options = $('pouchOptions'), myDrawer=$('pouchMyDrawer'), myControl=$('pouchMyBlocks'), draftPanel = $('pocketCustomDraft');
  let openCategory = null, repeatTarget = null;
  function expandCategories(open) {
    categoryToggle.setAttribute('aria-expanded',String(open));
    categoryToggle.textContent=open?'꾸러미 접기':'블록 꾸러미';
  }
  categoryToggle.onclick=()=>{
    const open=categoryToggle.getAttribute('aria-expanded')==='false';
    expandCategories(open);
    if(!open){ repeatTarget=null; showTool(); paint(); }
  };
  const exampleButton = document.createElement('button');
  exampleButton.type = 'button';
  exampleButton.textContent = '춤 예제';
  exampleButton.title = '안무=곡의 한 조각 · 춤 예제=곡 전체';
  exampleButton.setAttribute('aria-controls','exBox');
  exampleButton.setAttribute('aria-expanded','false');
  decorateCategoryButton(exampleButton,'춤 예제');
  options.append($('exBox'));
  const tools = [
    [exampleButton, $('exBox')],
    [$('pouchShowColor'), $('pouchColorSlot')],
    [$('pouchMatrixTool'), $('pouchMatrixBox')],
    [$('pouchInputTool'), $('pouchInputBox')],
    [myControl, myDrawer],
  ];
  let optionAnchor=null;
  function positionOptions(){
    if(options.hidden || !optionAnchor)return;
    const work=options.parentElement.getBoundingClientRect();
    const row=optionAnchor.getBoundingClientRect();
    const height=options.offsetHeight, max=work.height-height-4;
    let y=Math.max(0,Math.min(row.top-work.top,max));
    // 동작을 끌기 전에도 반복 안의 빈칸이 보이게 한다.
    for(const gap of box.querySelectorAll('.pocketGap')){
      if(!gap.getClientRects().length)continue;
      const r=gap.getBoundingClientRect(), top=r.top-work.top, bottom=r.bottom-work.top;
      if(top>=0 && bottom<=work.height && y<bottom && y+height>top){
        if(bottom+6<=max) y=bottom+6;
        else if(top>=height+6)y=top-height-6;
        break;
      }
    }
    options.style.top=y+'px';
  }
  new ResizeObserver(positionOptions).observe(options);
  motionCategoriesBar.addEventListener('scroll',positionOptions);
  function showTool(target = null, anchor = null) {
    optionAnchor=anchor;
    options.hidden = !target;
    if(target === myDrawer) paintSaveAll();
    if(!options.hidden)options.scrollTop=0;
    if (target !== motionBox) {
      openCategory = null;
      motionBox.hidden = true;
      for (const category of motionCategoriesBar.querySelectorAll('[aria-controls="pouchMotionBox"]')) category.setAttribute('aria-expanded', 'false');
    }
    for (const [button, panel] of tools) {
      panel.hidden = panel !== target;
      if(panel.hidden&&panel.id==='pouchColorSlot'){ const group=panel.querySelector('.pcAnimations'); if(group)group.open=false; }      // 창을 닫으면 움직이는 불빛도 접는다
      button.setAttribute('aria-expanded', String(!panel.hidden));
    }
    positionOptions();
  }
  // 춤 예제를 고르면(코드가 들어간 뒤) 곡 고르는 창은 저절로 닫는다
  $('songSel')?.addEventListener('change', event => {
    if (!event.currentTarget.value) return;
    setTimeout(() => { if (!$('exBox').hidden) { showTool(); exampleButton.focus({ preventScroll: true }); } }, 150);
  });
  box.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || (!repeatTarget && !event.target.closest('.pcToolbox,#pouchOptions,#pouchMyDrawer'))) return;
    if (repeatTarget) {
      const selected=repeatTarget;
      repeatTarget=null;
      showTool();
      paint();
      renderDraft();
      pocketFaces.get(selected)?.focus();
      event.stopPropagation();
      return;
    }
    const active = tools.find(([, panel]) => !panel.hidden)?.[0] ||
      motionCategoriesBar.querySelector('[aria-expanded="true"]');
    if (!active) return;
    event.stopPropagation();
    showTool();
    (active||myControl).focus();
  });
  function paint() {
    pocketLists.set(list,bag);
    if(repeatTarget && canHold({children:bag},repeatTarget.children) &&
      (!customDraft || canHold(customDraft,repeatTarget.children))) repeatTarget=null;
    $('pouchTrayEmpty').hidden = Boolean(bag.length);
    $('pouchTrayActions').hidden = !bag.length;
    if (openI >= bag.length) openI = -1;
    $('pouchCnt').textContent = bag.length && !document.body.classList.contains('codeCanvasAvailable') ? '(' + bag.length + ')' : ''; paintDock();
    ['pouchPlay', 'pouchPut'].forEach(id => { $(id).disabled = !bag.length; });
    if (true) {      /* 자바스크립트 화면도 블록 화면과 같은 카드 모양으로 (예전 번호·▲▼·🗑 목록은 쓰지 않는다) */
      renderPocket(bag,list);
      return;
    }
    list.innerHTML = bag.map((c, i) => {
      const op = i === openI, wt = warnTitle(c), es = errList(c.code), et = errText(es);
      const info = c.n === 1 ? window.codePouchClipInfo?.(c.code) : {detail:c.n + '회', kind:'repeat'};
      const tag = esc(c.name) + (info ? ' <span data-kind="' + info.kind + '"' +
        (info.color ? ' style="--pocket-color:' + info.color + '"' : '') + '>' + esc(info.detail) + '</span>' : '');
      return '<div class="pcCard' + (op ? ' open' : '') + (et ? ' hasErr' : '') + '" tabindex="0" aria-label="' + esc(c.name) + '" data-i="' + i + '"><div class="pcRow"><button type="button" class="pcClipFace" data-k="place" draggable="true" title="끌어 놓거나 눌러서 꺼내기">' + tag + '</button><span class="pcNo" draggable="true" title="블록 화면에 끌어 놓기">' + (i + 1) + '</span>'
        + '<input class="pcName" value="' + esc(c.name) + '" aria-label="' + (i + 1) + '번 카드 이름" title="이름 — 입력창에 «// ▼ 이름» 으로 들어가요">'
        + colorDots(c.code)
        + (et ? '<span class="pcErrMark" title="' + esc(et) + '">⚠</span>' : '')
        + (wt ? '<span class="pcWarn" title="' + esc(wt) + '">⚠</span>' : '')
        + '<label class="pcRep" title="이 카드를 몇 번 되풀이할지 (0~' + MAXN + ', 0은 건너뛰기)">×<input class="pcN" type="number" min="0" max="' + MAXN + '" value="' + c.n + '" aria-label="' + (i + 1) + '번 카드 반복 횟수"></label>'
        + '<label class="pcSpeed" title="속도를 배수로 입력해요. 짧은 동작이 이어지면 단계 수를 나눠 전체 시간을 맞춰요."><input type="number" inputmode="decimal" class="pcSp' + (c.sp !== 1 ? ' on' : '') + '" min="' + MIN_SPEED + '" max="' + MAX_SPEED + '" step="any" placeholder="1배" value="' + (c.sp===1?'':c.sp) + '" aria-label="' + (i + 1) + '번 카드 속도"></label>'
        + '<button type="button" data-k="open" title="코드 보기·고치기" aria-label="' + (i + 1) + '번 카드 코드 보기·고치기" aria-expanded="' + (op ? 'true' : 'false') + '">' + (op ? '▴' : '▾') + '</button>'
        + '<button type="button" data-k="up" title="위로" aria-label="' + (i + 1) + '번 카드 위로"' + (i ? '' : ' disabled') + '>▲</button>'
        + '<button type="button" data-k="dn" title="아래로" aria-label="' + (i + 1) + '번 카드 아래로"' + (i < bag.length - 1 ? '' : ' disabled') + '>▼</button>'
        + '<button type="button" class="pcPlace" data-k="place" title="선택한 블록 뒤에 놓기" aria-label="' + (i + 1) + '번 카드를 작업 공간에 놓기">놓기</button>'
        + '<button type="button" data-k="pre" title="이 카드만 미리 보기 (반복·속도 포함)" aria-label="' + (i + 1) + '번 카드 미리 보기">▶</button>'
        + '<button type="button" data-k="del" title="주머니에서 빼기" aria-label="' + (i + 1) + '번 카드 빼기">🗑</button></div>'
        + (op ? '<div class="pcEdit"><textarea class="pcCode" rows="6" spellcheck="false" aria-label="' + (i + 1) + '번 카드 코드">' + esc(c.code) + '</textarea>'
          + '<div class="pcFoot"><span class="pcErr" title="' + esc(et) + '">' + esc(et) + '</span>'
          + (typeof c.orig === 'string' ? '<button type="button" class="pcOrig" data-k="orig" title="주머니에 담을 때 코드로 되돌려요">↶ 처음대로</button>' : '')
          + '</div></div>' : '') + '</div>';
    }).join('');
    if (openI >= 0 && bag[openI]) { const ta = list.querySelector('.pcCard[data-i="' + openI + '"] .pcCode'); if (ta) ta.value = bag[openI].code; }      /* 첫 줄이 빈 줄이어도 그대로 보이게 */
  }
  const pouchType='application/x-robot-pouch-card', canvasType='application/x-robot-canvas-block';
  const pocketLists=new WeakMap(), pocketCards=new WeakMap(), pocketFaces=new WeakMap();
  const tray=$('pouchTray'), draftItems=$('pocketDraftItems');
  let draggedPocket=null, highlight=null;
  const foldedGroups=new WeakMap();
  const canHold=(card,dest)=>!card.children || (card.children!==dest && card.children.every(part=>canHold(part,dest)));
  function pocketButton(text, onClick, label=text){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=text;
    button.setAttribute('aria-label',label);
    button.onclick=onClick;
    return button;
  }
  function renderDraft(){
    if(customDraft) renderPocket(customDraft.children,draftItems);
  }
  function editPocket(cards, change, redraw=true){
    if(!customDraft || canHold(customDraft,cards)) rememberPouch();
    change();
    orderPocketCards(pocketRoot(cards));
    if(pocketRoot(cards)===bag)save();
    if(redraw){paint();renderDraft();}
  }
  function pocketRoot(cards){
    return customDraft&&!canHold(customDraft,cards)?customDraft.children:bag;
  }
  function orderPocketCards(cards){
    if(!cards.some(inputHandler))return;
    const handlers=cards.filter(inputHandler);
    cards.splice(0,cards.length,...cards.filter(card=>!inputHandler(card)),...handlers);
  }
  function insertPocketCards(cards,index,incoming){
    cards.splice(index,0,...incoming.filter(card=>!inputHandler(card)));
    pocketRoot(cards).push(...incoming.filter(inputHandler));
  }
  /* 📸 로 담은 모션은 «그 코드가 끝나는 자세» 에서 얼마나 움직였는지로 적는다 */
  const HOME=Array(12).fill(0), samePose=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.06);
  const poseCode=()=>customDraft ? compile(customDraft.children,'','',true) : blockMode() ? $('pText').value : compile(bag,'','',true);
  function poseEnd(source){
    let pose=HOME.slice();
    for(const step of parseMotion(source,Number($('pDelay')?.value)||25)){
      if(step.t==='home')pose=HOME.slice();
      else if(step.t==='work')pose=pose.map((v,i)=>v+step.d[i]);
    }
    return pose;
  }
  let shownPose=null;      /* 화면 로봇이 «코드가 끝나는 자세» 로 서 있을 때 그 자세 — 모션을 지우거나 되돌리면 로봇도 따라간다 */
  function followPose(){
    if(!shownPose)return;
    if((typeof PH!=='undefined'&&PH.on) || !samePose(curD,shownPose)){shownPose=null;return;}
    const end=poseEnd(poseCode());
    if(samePose(end,shownPose))return;
    window.screenPose?.(end);
    shownPose=end;
  }
  function pocketNumber(labelText, value, limits, update, placeholder=''){
    const label=document.createElement('label'), field=document.createElement('input');
    field.type='number';
    Object.assign(field,limits);
    field.value=placeholder && value===1?'':value;
    if(placeholder){
      field.placeholder=placeholder;
      field.setAttribute('aria-label',labelText.trim());
      field.title='속도 (비우면 1배)';
    }
    field.onchange=()=>{
      if(!field.checkValidity() || (!placeholder && !field.value)) {
        field.value=placeholder && value===1?'':value;
        return;
      }
      const next=field.value===''?1:field.valueAsNumber;
      if(next!==value){value=next;update(value);}
    };
    label.append(...(placeholder?[field]:[labelText,field]));
    return label;
  }
  function linkPocketCard(card, block) {
    list.querySelector('.linkedCode')?.remove();
    const ta=$('pText'), rows=ta.value.split('\n');
    const body=compile([card],'','',true).split('\n').filter(line=>!stripSetup.test(line));
    const matches=[];
    for(let i=0;i<=rows.length-body.length;i++){
      if(body.every((line,j)=>line.trim()===rows[i+j].trim()))matches.push(i);
    }
    if(matches.length){
      // 동일한 카드가 여러 번 있으면 마지막으로 넣은 주머니 안에서 해당 순서를 찾는다.
      const flat=[];
      const walk=cards=>cards.forEach(c=>{flat.push(c);if(c.children)walk(c.children);});
      walk(bag);
      const after=flat.slice(flat.indexOf(card)+1).filter(c=>c.name===card.name &&
        compile([c],'','',true)===compile([card],'','',true)).length;
      const start=matches.at(-1-after)??matches.at(-1);
      window.showLinkedLines?.(start+1,Math.max(start+1,start+body.length-2));
    }else{
      window.clearLinkedLines?.();
      const pre=document.createElement('pre');
      pre.className='linkedCode';pre.setAttribute('aria-label','입력창에 넣을 자바스크립트');
      pre.textContent='넣을 코드\n';
      const mark=document.createElement('mark');mark.textContent=body.slice(1,-1).join('\n');
      pre.append(mark);block.append(pre);
    }
  }
  function renderPocket(cards, host){
    pocketLists.set(host,cards);
    host.replaceChildren();
    for(const card of cards){
      const block=document.createElement('div'), row=document.createElement('div');
      block.className='pcCard pcVisualCard'+(card.children?' pocketGroup':'');
      const input=cardInput(card);
      const category=input?'입력':card.group==='during'?(duringTrack(card)==='neo'?'불빛':'표정·LED'):card.group==='repeat'?'반복':card.group==='custom'?'내 블록':
        window.robotClipLibrary.categoryOf(card.name.replace(/ \(\d+\)$/,'')) ||
      ({light:'불빛',bright:'불빛',neoanim:'불빛',pause:'쉬기',matrix:'표정·LED'})[window.codePouchClipInfo?.(card.code)?.kind];
      colorize(block,category);
      pocketCards.set(block,{card,cards});
      row.className='pcRow';
      const blockView=document.body.classList.contains('codeCanvasAvailable');
      const inDraft=Boolean(host.closest?.('#pocketCustomDraft'));      /* 내 블록을 만드는 중에는 눌러도 본 코드에 넣지 않고 미리 보기만 */
      const face=pocketButton('',()=>blockView&&!inDraft?placeCard(card):preview(compile([card]),card.name),
        card.name+(blockView?' 캔버스로 꺼내기':' 미리 보기'));
      const caption=document.createElement('strong');
      caption.className='pcCardName';
      const wait=card.code.match(waitPattern);
      caption.textContent=wait?'쉬기':card.name;
      if(card.thumb){ const img=document.createElement('img'); img.className='pcMotionThumb'; img.src=card.thumb; img.alt=''; face.append(img); }
      face.append(caption);
      pocketFaces.set(card,face);
      face.className='pcClipFace';
      if(!blockView && !inDraft)face.addEventListener('click',()=>linkPocketCard(card,block));
      face.title=card.name+' · 끌어 옮기거나 눌러서 캔버스에 놓기';
      face.draggable=true;
      const badge=document.createElement('span');
      const paintBadge=()=>{
        badge.textContent=card.group==='repeat' || wait || card.thumb ? '' : card.n!==1 ? card.n+'회' : window.codePouchClipInfo?.(card.code)?.detail || '';
      };
      paintBadge();
      face.append(badge);
      if(card.thumb && /\bWork\s*\(/.test(card.code)){      /* 모션: Work 의 13번째 숫자(나눌 단계 — 클수록 천천히)만 고친다 */
        const steps=Number(card.code.match(/,\s*([\d.]+)\s*\)\s*;?\s*$/)?.[1]) || 10;
        const field=pocketNumber('단계',steps,{min:1,max:200,step:1},value=>editPocket(cards,()=>{
          card.code=card.code.replace(/,\s*[\d.]+(\s*\)\s*;?\s*)$/,', '+value+'$1'); card.orig=card.code;
        },false));
        const input=field.querySelector('input'); input.previousSibling?.remove?.(); input.setAttribute('aria-label','나눌 단계'); input.title='나눌 단계 — 클수록 천천히 움직여요';
        field.className='pcClipSpeed pcMotionSteps'; row.append(face,field);
      }
      if(!card.thumb)row.append(face);
      if(input?.input==='sound'){
        const level=pocketNumber('소리 기준',input.thr,{min:0,max:255,step:1,inputMode:'numeric'},
          value=>editPocket(cards,()=>{
            card.code=window.updateInputThreshold(card.code,value);
            const editor=block.querySelector(':scope > .pcAdv textarea');
            if(editor)editor.value=card.code;
          },false));
        level.className='pcWaitDuration';
        level.firstChild.textContent='';
        const field=level.querySelector('input');
        field.setAttribute('aria-label','소리 기준 (0~255)');
        field.title='소리 기준 (0~255)';
        row.append(level);
      }
      row.append(pocketButton('×',()=>{
        editPocket(cards,()=>cards.splice(cards.indexOf(card),1));
        (host.querySelector('.pcClipFace') || dock).focus();
      },card.name+' 빼기'));
      block.append(row);
      if(card.children){
        const body=document.createElement('div'), children=document.createElement('div');
        body.className='pocketGroupBody';
        body.hidden=foldedGroups.get(card) ?? card.group==='custom';
        const toggle=pocketButton(body.hidden?'펼치기':'접기',()=>{
          body.hidden=!body.hidden;
          foldedGroups.set(card,body.hidden);
          toggle.textContent=body.hidden?'펼치기':'접기';
          toggle.setAttribute('aria-expanded',String(!body.hidden));
        },card.name+' 안쪽 동작 보기');
        toggle.setAttribute('aria-expanded',String(!body.hidden));
        row.insertBefore(toggle,row.lastElementChild);
        face.onclick=event=>{if(event.detail===0)toggle.click();};
        face.ondblclick=()=>toggle.click();
        face.setAttribute('aria-label',card.name+' 펼치기 또는 접기');
        face.title='끌어서 옮기기 · 두 번 누르면 펼치거나 접어요';
        const destination=blockView?'캔버스에 놓기':'여러 줄 입력에 넣기';
        const place=pocketButton('↗',()=>{
          if(blockView)placeCard(card);
          else put('add',[card]);
        },card.name+' '+destination);
        place.title=destination;
        row.insertBefore(place,row.lastElementChild);
        if(card.group==='during'){
          const field=document.createElement('label'), end=document.createElement('select');
          end.add(new Option('켜 두기','켜두기')); end.add(new Option('끄기','끄기'));
          end.value=card.end||'켜두기';
          end.onchange=()=>editPocket(cards,()=>{card.end=end.value;},false);
          field.append('끝나면 ',end);
          row.insertBefore(field,toggle);
        }
        if(card.group==='repeat'){
          const count=pocketNumber('반복 횟수',card.n,{min:0,max:MAX_REPEAT,step:1},
            value=>editPocket(cards,()=>{card.n=value;},false));
          const input=count.querySelector('input');
          input.setAttribute('aria-label','반복 횟수');
          input.title='0번이면 건너뛰어요';
          input.previousSibling.remove();
          count.className='pcRepeatCount';
          count.append('번');
          row.insertBefore(count,toggle);
        }
        children.className='pcList';
        renderPocket(card.children,children);
        body.append(children);
        if(card.group==='repeat'||card.group==='during'||card.group==='input') {
          face.setAttribute('aria-keyshortcuts','Alt+Enter');
          face.title+=' · Alt+Enter로 묶음 안에 추가';
          face.addEventListener('keydown',event=>{
            if(!event.altKey || event.key!=='Enter')return;
            event.preventDefault();
            repeatTarget=card;
            expandCategories(true);
            paint();
            renderDraft();
            showTool();
            motionCategoriesBar.querySelector('button').click();
            $('pouchAdded').textContent='묶음 안에 넣을 블록을 골라요.';
          });
          block.classList.toggle('pocketTarget',repeatTarget===card);
        }
        block.append(body);
      }else if(wait){
        const duration=pocketNumber('쉬는 시간(초) ',Number(wait[1])/1000,{min:.001,step:.001,inputMode:'decimal'},
          value=>editPocket(cards,()=>{
            card.code='basic.pause('+Math.round(value*1000)+')';
            const editor=block.querySelector(':scope > .pcAdv textarea');
            if(editor)editor.value=card.code;
          },false));
        const seconds=duration.querySelector('input'), presets=document.createElement('span');
        duration.className='pcWaitDuration';
        duration.firstChild.textContent=''; duration.append('초');      /* 블록 화면처럼 «쉬기 [0.5] 초» */
        seconds.setAttribute('aria-label','쉬는 시간(초)');
        presets.className='pcWaitPresets';
        for(const time of [0.5,1,2]){
          const preset=pocketButton(time+'초',()=>{
            seconds.value=time;
            seconds.dispatchEvent(new Event('change',{bubbles:true}));      /* 숫자칸과 같은 방식으로 고치고 되돌린다 */
          });
          const mark=()=>preset.setAttribute('aria-pressed',String(seconds.valueAsNumber===time));
          seconds.addEventListener('change',mark); mark();
          presets.append(preset);
        }
        row.lastElementChild.before(duration,presets); row.classList.add('hasPre');
      }else if(!card.thumb && /\bWork\s*\(/.test(card.code)){
        const speed=pocketNumber('속도 ',card.sp,{min:MIN_SPEED,max:MAX_SPEED,step:'any',inputMode:'decimal'},
          value=>editPocket(cards,()=>{card.sp=value;},false),'1배');
        speed.className='pcClipSpeed';
        row.insertBefore(speed,row.lastElementChild);
      }
      if (!blockView && !card.children) {
        const advanced=document.createElement('details'), title=document.createElement('summary');
        const name=document.createElement('input'), code=document.createElement('textarea');
        title.textContent='카드 고치기';
        name.value=card.name;
        name.setAttribute('aria-label','카드 이름');
        name.onchange=()=>{pocketPend=null;editPocket(cards,()=>{card.name=clean(name.value);});};
        code.className='pcCode';
        code.value=card.code;
        code.rows=3;
        code.setAttribute('aria-label','카드 코드');
        code.onchange=()=>{pocketPend=null;if(card.code!==code.value)editPocket(cards,()=>{card.code=code.value;},false);};
        /* 커서를 둔 채 저장·새로고침해도 쓰던 글자가 남게 */
        name.oninput=code.oninput=()=>{ pocketPend=()=>{
          const next=clean(name.value);
          if(card.name!==next||card.code!==code.value)editPocket(cards,()=>{card.name=next;card.code=code.value;},false);
        }; window.__markWorkDirty?.(); };
        advanced.append(title,name,pocketNumber('반복 횟수 ',card.n,{min:0,max:MAXN,step:1},
          value=>editPocket(cards,()=>{card.n=value;},false)),code);
        advanced.className='pcAdv';      /* «카드 고치기» 줄은 숨기고 카드를 두 번 누르면 연다 (2026-12-10 선생님) — 글자는 화면 읽기·Tab 용으로만 남김 */
        block.title='두 번 누르면 카드 고치기';
        block.addEventListener('dblclick',event=>{
          if(event.target.closest('input,select,textarea,button:not(.pcClipFace),.pcAdv'))return;
          event.stopPropagation(); event.preventDefault();
          advanced.open=!advanced.open;
          if(advanced.open)name.focus({preventScroll:true});
        });
        block.append(advanced);
      }
      host.append(block);
    }
    if(!cards.length && host!==list){
      const placeholder=document.createElement('span');
      placeholder.className='pocketGap';
      placeholder.textContent='여기에 블록 놓기';
      host.append(placeholder);
    }
  }
  function precedingPocketColor(list,cards,index){
    if(list===cards)return {color:NeoPalette.lastColor(compile(list.slice(0,index)))};
    for(const [i,card] of list.entries()){
      if(!card.children)continue;
      const inside=precedingPocketColor(card.children,cards,index);
      if(inside)return {color:inside.color||NeoPalette.lastColor(compile(list.slice(0,i)))};
    }
  }
  function nestedDuring(cards,incoming){
    const contains=(items,track)=>items.some(c=>c.group==='during' && duringTrack(c)===track || c.children && contains(c.children,track));
    const conflict=items=>items.some(c=>c.children && !canHold(c,cards) &&
      (c.group==='during' && contains(incoming,duringTrack(c)) || conflict(c.children)));
    if(!conflict(pocketRoot(cards)))return false;
    tst('같은 종류의 «하는 동안»은 묶음 밖에 놓아요.');
    return true;
  }
  function insertPocket(card,target,inheritColor=false){
    if(!card)return;
    const cards=target?.cards ?? (draftPanel.hidden ? bag : customDraft.children), copy=structuredClone(card);
    if(nestedDuring(cards,[copy]))return;
    const index=target?.index ?? cards.length;
    if(inheritColor){
      applyEdit();
      const {k,wait,ms,speed,during}=NeoPalette.read(cardCommand(copy));
      if(k!=='rainbow'){
        const root=customDraft&&!canHold(customDraft,cards)?customDraft.children:bag;
        const color=precedingPocketColor(root,cards,index)?.color;
        if(color)copy.orig=copy.code=NeoPalette.playCode(k,color,during?"동안":wait,ms,speed);
      }
    }
    if(cards===bag && !copy.group) copy.name=uniq(copy.name);
    editPocket(cards,()=>insertPocketCards(cards,index,[copy]));
    showPouch();
    $('pouchAdded').textContent=copy.name+' 카드를 담았어요.';
    return copy;
  }
  function addFromPalette(card,inheritColor=false) {
    if (document.body.classList.contains('codeCanvasAvailable') && !repeatTarget && draftPanel.hidden) {      /* 블록 화면: 모음에서 고른 블록은 카드 칸이 아니라 바로 코드(블록 편집기)에 들어간다 */
      placeCard(card,undefined,inheritColor);
      showTool();      /* 하나 고르면 고르는 창은 닫는다 — 위쪽 블록이 가려지지 않게 */
      requestAnimationFrame(()=>{ const f=document.activeElement; if(f?.closest?.('#codeBlockList')) f.scrollIntoView({block:'nearest'}); else { const l=$('codeBlockList'); if(l) l.scrollTop=l.scrollHeight; } });      /* 맨 뒤에 놓였으니 새 블록이 보이게 */
      return null;
    }
    const target=repeatTarget;
    repeatTarget=null;
    showTool();
    const copy=insertPocket(card,target ? {cards:target.children} : undefined,inheritColor);
    (pocketFaces.get(copy) || (target && pocketFaces.get(target)) || tray).focus();
    return copy;
  }
  function add(name,code,target){
    code=String(code||'').replace(/\r/g,'');
    if(!code.trim()){tst('담을 코드가 없어요');return;}
    applyEdit();
    if(target==null && document.body.classList.contains('codeCanvasAvailable')){ showPouch(); addFromPalette(makeCard(name,code)); tst('«'+name+'» 을(를) 코드에 담았어요.'); return; }      /* 블록 화면: 동작 사전 «담기» 도 코드(블록)에 바로 넣는다 — 숨은 카드 칸에 들어가 안 보이던 것 */
    insertPocket(makeCard(name,code),typeof target==='number'?{cards:bag,index:target}:target);
  }
  window.pouchAdd=add;
  window.pouchInsertCard=insertPocket;
  window.makePouchCard=makeCard;
  function placeCard(card,target,inheritColor=false){
    syncPoseThumbs(card);
    applyEdit();
    if(card.sp!==1 && card.n===1 && !card.children) return window.placeSpeedClip?.(card.name,card.code,card.sp,target);
    return window.placeOnCodeCanvas?.(compile([card],'','',true),card.name,target,inheritColor);
  }
  function dragPocket(event,packet){
    draggedPocket=packet;
    event.dataTransfer.effectAllowed=packet.cards?'copyMove':'copy';
    event.dataTransfer.setData(pouchType,'card');
  }
  function paletteTile(button,make,inheritColor=false){
    button.draggable=true;
    button.classList.add('pocketLibraryTile');
    { let timer=0, playing=false;      /* 마우스를 올리면 그 카드를 화면 로봇이 잠깐 보여 준다 */
      const stop=()=>{clearTimeout(timer);if(playing){playing=false;stopPreview();}};
      button.addEventListener('pointerenter',e=>{ if(e.pointerType==='touch')return; clearTimeout(timer); timer=setTimeout(()=>{
        let card=null; try{card=make();}catch(_){}
        if(!card||card.group||!String(card.code||'').trim()||cardInput(card))return;
        playing=true; preview(String(card.code),card.name,true); },250); });
      for(const type of ['pointerleave','blur','pointerdown','dragstart'])button.addEventListener(type,stop); }
    button.ondragstart=event=>{
      const card=make();
      if(!card){event.preventDefault();return;}
      dragPocket(event,{card,inheritColor});
      if(options.contains(button))options.classList.add('draggingChoice');
    };
    return button;
  }
  window.placeDraggedPouchCard=target=>{
    if(draggedPocket) placeCard(draggedPocket.card,target,draggedPocket.inheritColor);
    draggedPocket=null;
  };
  for(const host of [list,draftItems])host.addEventListener('dragstart',event=>{
    const card=event.target.closest('.pcClipFace,.pcNo')?.closest('.pcCard');
    const legacy=card && bag[Number(card.dataset.i)];
    const origin=pocketCards.get(card) || (legacy && {card:legacy,cards:bag});
    if(origin)dragPocket(event,origin);
  });
  function clearPocketDrop(){
    if(highlight)highlight.element.classList.remove(highlight.marker);
    highlight=null;
  }
  function pocketDestination(event){
    const group=event.target.closest('.pocketGroupBody');
    let listNode=event.target.closest('.pcList');
    if(group && !group.contains(listNode))listNode=group.querySelector(':scope > .pcList');
    const cards=pocketLists.get(listNode) || (event.currentTarget===draftItems ? customDraft?.children : bag);
    if(!cards)return null;
    const holder=listNode || (event.currentTarget===draftItems ? draftItems : list);
    const blocks=[...holder.querySelectorAll(':scope > .pcCard')];
    const next=event.currentTarget===dock ? -1 : blocks.findIndex(block=>{
      const bounds=block.getBoundingClientRect();
      return event.clientY < bounds.top+bounds.height/2;
    });
    const index=next<0 ? cards.length : next;
    if(draggedPocket && (!canHold(draggedPocket.card,cards) ||
      (draggedPocket.cards && inputHandler(draggedPocket.card) && cards!==pocketRoot(cards)) ||
      (draggedPocket.cards===cards && [index,index-1].includes(cards.indexOf(draggedPocket.card)))))return null;
    if(event.currentTarget===dock)return {cards,index,element:dock,marker:'pcReceiving'};
    if(next>=0)return {cards,index,element:blocks[next],marker:'pcDropBefore'};
    const last=blocks.at(-1);
    if(last)return {cards,index,element:last,marker:'pcDropAfter'};
    const gap=holder.querySelector(':scope > .pocketGap') || $('pouchTrayEmpty');
    return {cards,index,element:gap,marker:'pcDropEmpty'};
  }
  for(const target of [dock,tray,draftItems]){
    target.addEventListener('dragover',event=>{
      const canvas=event.dataTransfer.types.includes(canvasType);
      if(!canvas&&!draggedPocket)return;
      const dest=pocketDestination(event);
      if(!dest){clearPocketDrop();return;}
      event.preventDefault();
      event.dataTransfer.dropEffect=draggedPocket?.cards && (!customDraft || canHold(customDraft,dest.cards))?'move':'copy';
      if(highlight?.element!==dest.element || highlight?.marker!==dest.marker){
        clearPocketDrop();
        highlight=dest;
        dest.element.classList.add(dest.marker);
      }
    });
    target.addEventListener('dragleave',event=>{if(!target.contains(event.relatedTarget))clearPocketDrop();});
    target.addEventListener('drop',event=>{
      const canvas=event.dataTransfer.types.includes(canvasType), source=draggedPocket;
      if(!canvas&&!source)return;
      const dest=pocketDestination(event);
      clearPocketDrop();
      if(!dest)return;
      event.preventDefault();
      if(canvas)window.copyDraggedClipToPouch?.(dest);
      else if(!source.cards || (customDraft && !canHold(customDraft,dest.cards) && canHold(customDraft,source.cards)))insertPocket(source.card,dest,source.inheritColor);
      else {
        if(nestedDuring(dest.cards,[source.card]))return;
        const old=source.cards.indexOf(source.card);
        editPocket(dest.cards===customDraft?.children?source.cards:dest.cards,()=>{
          source.cards.splice(old,1);
          dest.cards.splice(dest.index-Number(dest.cards===source.cards&&old<dest.index),0,source.card);
        });
      }
      if(options.classList.contains('draggingChoice'))showTool();
      if(target===dock)revealPouch();
    });
  }
  document.addEventListener('dragend',()=>{
    draggedPocket=null;
    clearPocketDrop();
    options.classList.remove('draggingChoice');
  });
  window.addEventListener('studio:block-view',paint);
  /* 블록 화면은 떠 있는 주머니 창 안에서 한다 — 사이드바의 블록 편집기를 이 창으로 옮겨 오고, 자바스크립트 화면에서는 제자리로 돌려 보낸다 */
  {
    const panel=document.getElementById('codeBlocks'), home=panel&&panel.parentNode, homeNext=panel&&panel.nextSibling;
    const work=box.querySelector('.pcWork'), trayBox=$('pouchTray');
    const sync=()=>{
      if(!panel||!work||!trayBox)return;
      const on=document.body.classList.contains('codeCanvasAvailable');
      if(on&&panel.parentNode!==work) work.insertBefore(panel,trayBox);
      else if(!on&&panel.parentNode===work) home.insertBefore(panel,homeNext&&homeNext.parentNode===home?homeNext:null);
      if(on) showPouch();      /* 블록 화면에 들어오면 늘 펼쳐 보인다 */
    };
    document.querySelector('[data-editor="blocks"]')?.addEventListener('click',()=>{ if(blockMode()) revealPouch(); });      /* 접어 둔 채 «블록» 을 다시 눌러도 펼친다 */
    const step=redo=>{      /* 주머니 창의 ↶↷ — 주머니에서 한 일이 더 나중이면 주머니를 되돌린다 */
      if(box.classList.contains('editingMine')){ tst('내 블록 만들기를 마친 뒤 되돌릴 수 있어요.'); return; }
      applyEdit();
      const code=$('pText'), before=code.value, swap=$('exUndo');
      if(!redo&&swap&&!swap.hidden&&window.exUndoAt?.()>window.pouchHistory.time(false)){ if(window.canvasHistory?.(false))return; swap.click(); if(code.value!==before)return; }      /* 예제·새 코드로 통째로 바꾼 것도 여기서 되돌린다 — 블록 화면에는 «되돌리기» 단추가 없다 */
      if(!window.pouchStep?.(redo)) tst(redo?'다시 할 것이 없어요.':'되돌릴 것이 없어요.');
    };
    $('pouchUndo').onclick=()=>step(false); $('pouchRedo').onclick=()=>step(true);
    box.addEventListener('pointerdown',e=>{      /* 블록 화면: 고르는 창 밖(편집 칸 등)을 누르면 창을 닫는다 */
      if(!document.body.classList.contains('codeCanvasAvailable')||options.hidden)return;
      if(e.target.closest('#pouchOptions,.pcToolbox'))return;
      showTool();
    },true);
    window.addEventListener('studio:block-view',()=>{ sync(); paintDock(); paint(); }); sync(); paintDock();
  }
  const cardClipboardType='application/x-robot-studio-pouch-card';
  let copiedCard=null;
  function clipboardTarget(event){
    if(event.target.closest('input,textarea,select,[contenteditable]'))return null;
    const block=event.target.closest('.pcCard');
    if(!block)return {cards:customDraft && draftPanel.contains(event.target) ? customDraft.children : bag};
    return pocketCards.get(block) || {card:bag[Number(block.dataset.i)],cards:bag};
  }
  for(const region of [tray,draftPanel])region.addEventListener('copy',event=>{
    const from=clipboardTarget(event);
    if(!from?.card || !event.clipboardData || window.getSelection()?.toString())return;
    applyEdit();
    const code=compile([from.card],'','',true);
    const data=JSON.stringify([from.card]);
    event.clipboardData.setData('text/plain',code);
    event.clipboardData.setData(cardClipboardType,data);
    event.preventDefault();
    copiedCard={code,data};
    $('pouchAdded').textContent=from.card.name+' 카드를 복사했어요.';
  });
  for(const region of [tray,draftPanel])region.addEventListener('paste',event=>{
    const target=clipboardTarget(event);
    if(!target || !event.clipboardData)return;
    event.preventDefault();
    pasteCode(event.clipboardData.getData('text/plain'),event.clipboardData.getData(cardClipboardType),target);
  });
  function pasteCode(plain,data,target){      /* 복사한 카드는 그대로, 글로 된 코드는 블록으로 바꿔 넣는다 */
    const lines=text=>text.replace(/\r\n?/g,'\n');
    const own=readCards(data || (copiedCard && copiedCard.code===lines(plain) ? copiedCard.data : ''));
    const cards=own.length ? own : window.codeToPouchCards(plain);
    if(!cards.length){tst('로봇 코드를 찾지 못했어요. Work(…) 나 basic.pause(…) 가 있는 코드를 복사해 주세요.');return;}
    applyEdit();
    const into=target?.cards || bag, at=target?.card ? into.indexOf(target.card)+1 : into.length;
    if(nestedDuring(into,cards))return;
    const copies=structuredClone(cards);
    editPocket(into,()=>insertPocketCards(into,at,copies));
    showPouch();
    if(!own.length)tst('코드를 블록 '+cards.length+'개로 바꿔 넣었어요.');
    else $('pouchAdded').textContent=copies[0].name+' 카드를 담았어요.';
    (pocketFaces.get(copies[0])||tray).focus();
  }
  function keyboardReorder(event){
    if(!event.altKey||!event.target.matches('.pcClipFace')||!['ArrowUp','ArrowDown'].includes(event.key))return;
    const {card,cards}=pocketCards.get(event.target.closest('.pcCard'));
    const index=cards.indexOf(card),next=index+(event.key==='ArrowUp'?-1:1);
    if(next<0||next>=cards.length)return;
    event.preventDefault();
    editPocket(cards,()=>{cards.splice(index,1);cards.splice(next,0,card);});
    pocketFaces.get(card)?.focus();
  }
  list.addEventListener('keydown',keyboardReorder);
  draftItems.addEventListener('keydown',keyboardReorder);

  list.addEventListener('click', e => {
    if(e.target.closest('.pcVisualCard'))return;
    const em = e.target.closest('.pcErrMark');
    if (em) { const card = em.closest('.pcCard'); if (card) toggleOpen(+card.dataset.i, false); return; }
    const b = e.target.closest('button[data-k]'); if (!b) return; const card = b.closest('.pcCard'), i = +card.dataset.i, k = b.dataset.k; if (!bag[i]) return;
    if (k === 'place') { placeCard(bag[i]); return; }
    if (k === 'open') { toggleOpen(i, true); return; }
    if (k === 'orig') { const c = bag[i]; if (typeof c.orig !== 'string' || c.code===c.orig) return; rememberPouch(); cancelEdit(); c.code = c.orig; save(); const ta = card.querySelector('.pcCode'); if (ta) ta.value = c.code; syncCard(card, c); tst('«' + c.name + '» 코드를 처음대로 되돌렸어요'); return; }
    if (k === 'del') {
      rememberPouch();
      if (editP && editP.i === i) cancelEdit(); else applyEdit();
      const nm = bag[i].name;
      bag.splice(i, 1);
      if (openI === i) openI = -1; else if (openI > i) openI--;
      save();
      paint();
      tst('«' + nm + '» 를 주머니에서 뺐어요');
      const next = list.querySelector('.pcCard[data-i="' + Math.min(i, bag.length - 1) + '"] button[data-k="del"]');
      (next||dock).focus();
      return;
    }
    applyEdit();
    if (k === 'up' && i > 0) { rememberPouch(); [bag[i - 1], bag[i]] = [bag[i], bag[i - 1]]; if (openI === i) openI = i - 1; else if (openI === i - 1) openI = i; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="up"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="dn"]')).focus(); }
    else if (k === 'dn' && i < bag.length - 1) { rememberPouch(); [bag[i + 1], bag[i]] = [bag[i], bag[i + 1]]; if (openI === i) openI = i + 1; else if (openI === i + 1) openI = i; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="dn"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="up"]')).focus(); }
    else if (k === 'pre') preview(compile([bag[i]]), cardTag(bag[i]));
  });
  list.addEventListener('dblclick', e => {
    if (e.target.closest('.pcVisualCard')) return;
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
    if (e.target.classList.contains('pcN')) { applyEdit(); const next=clampN(e.target.value); if(c.n!==next)rememberPouch(); c.n = next; e.target.value = c.n; save(); syncCard(card, c); }      /* 목록 전체를 다시 그리지 않고 이 카드의 ⚠ 표시만 바꿔 다른 단추 클릭이 씹히지 않게 한다 */
    else if (e.target.classList.contains('pcSp')) {
      if (!updateSpeed(e.target, c)) {
        tst('속도는 ' + MIN_SPEED + '부터 ' + MAX_SPEED + '까지 숫자로 입력해 주세요.');
        e.target.value = c.sp===1?'':c.sp;
      } else if(e.target.value!=='') e.target.value=c.sp;
    }
    else if (e.target.classList.contains('pcName')) { c.name = clean(e.target.value); e.target.value = c.name; save(); }
    else if (e.target.classList.contains('pcCode')) applyEdit();
  });
  list.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); }
    else if (e.key === 'Escape' && e.target.classList.contains('pcCode')) { e.preventDefault(); e.stopPropagation(); const card = e.target.closest('.pcCard'), i = card ? +card.dataset.i : -1; applyEdit(); openI = -1; paint(); const ob = list.querySelector('.pcCard[data-i="' + i + '"] button[data-k="open"]'); if (ob) ob.focus(); }
  });

  for (const category of window.robotClipLibrary.categories) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = category;
    decorateCategoryButton(control,category);
    control.setAttribute('aria-expanded', 'false');
    control.setAttribute('aria-controls', 'pouchMotionBox');
    control.onclick = () => {
      if (openCategory === category) { showTool(); return; }
      showTool(motionBox,control);
      openCategory = category;
      for (const button of motionCategoriesBar.querySelectorAll('[aria-controls="pouchMotionBox"]')) button.setAttribute('aria-expanded', String(button === control));
      const choices = $('pouchBasicMotions');
      choices.replaceChildren();
      window.robotClipLibrary.fill(category, choices, ({name, label, code}) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.textContent = label || name;
        colorize(tile,category);
        tile.classList.add('blockPaletteChoice');
        tile.onclick = () => addFromPalette(makeCard(name,window.firstExampleHint?.(code) ?? code));
        return paletteTile(tile,()=>makeCard(name,code));
      });
      motionBox.hidden = false;
      positionOptions();
      choices.firstElementChild?.focus();
    };
    motionCategoriesBar.insertBefore(control,$('pouchShowColor'));
    if (category === '안무') {
      control.title = exampleButton.title;
      control.after(exampleButton);
    }
  }
  const paletteIds={'불빛':'pouchShowColor','쉬기':'pouchShowWait','반복':'repeatTool','표정·LED':'pouchMatrixTool','입력':'pouchInputTool',
    '내 블록':'pouchMyBlocks','동작 사전':'pouchDictionary'};
  for(const category of paletteCategories){
    const control=$(paletteIds[category]);
    if(control)decorateCategoryButton(control,category);
  }
  $('pouchDictionary').onclick = event => window.openMotionDict?.(event.currentTarget,
    repeatTarget ? item=>addFromPalette(makeCard(item.name,window.firstExampleHint?.(item.code) ?? item.code)) : null);
  for(const [control,drawer] of tools) control.onclick=()=>{
    const open=drawer.hidden;
    showTool(open?drawer:null,control);
    if(open) drawer.querySelector('input,button,select')?.focus();
  };
  for(const input of motionInputs){
    const make=()=>{
      const card=makeCard(input.label,input.code());
      return input.type==='handler'?{...card,group:'input',close:'})',children:[]}:card;
    };
    const tile=paletteTile(pocketButton(input.label,()=>addFromPalette(make())),make);
    tile.classList.add('blockPaletteChoice');
    colorize(tile,'입력');
    $('pouchInputBox').append(tile);
  }
  const waitCard=()=>makeCard('쉬기','basic.pause(500)');
  paletteTile($('pouchShowWait'),waitCard).onclick=()=>addFromPalette(waitCard());
  const repeatCard=()=>({...makeCard('반복','',1),group:'repeat',children:[]});
  paletteTile($('repeatTool'),repeatCard).onclick=()=>{
    showTool();
    if(document.body.classList.contains('codeCanvasAvailable') && !repeatTarget && draftPanel.hidden){      /* 블록 화면: 빈 반복 블록을 바로 코드에 놓는다 */
      { const v=window.freeLoopVar?.()||'i'; window.placeOnCodeCanvas?.('for (let '+v+' = 0; '+v+' < 1; '+v+'++) {\n}','반복'); }
      return;
    }
    const copy=repeatTarget ? addFromPalette(repeatCard()) : insertPocket(repeatCard());
    pocketFaces.get(copy)?.closest('.pocketGroup')?.querySelector('.pcRepeatCount input')?.focus();
  };
  const pinOptions=document.createElement('details');
  pinOptions.style.cssText='flex-basis:100%;font-size:13px;padding:4px';
  pinOptions.innerHTML='<summary style="cursor:pointer">연결 핀 · 기본 P1, P2</summary><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"></div><button type="button">핀 설정 담기</button> <label>불빛 위치 <select><option value="">전체</option></select></label>';
  const target=pinOptions.querySelector('select'), checks=NeoPalette.pins.map((pin,i)=>{
    const label=document.createElement('label');
    label.innerHTML='<input type="checkbox" '+(i<2?'checked':'')+'>P'+pin+' '+['앞왼쪽','앞오른쪽','뒤왼쪽','뒤오른쪽'][i];
    pinOptions.querySelector('div').append(label);
    const input=label.firstChild;
    input.onchange=()=>{if(!checks.some(x=>x.checked))input.checked=true;syncPins();};
    return input;
  });
  function syncPins(){
    const selected=NeoPalette.pins.filter((p,i)=>checks[i].checked);
    const old=target.value;
    target.replaceChildren(new Option('전체',''),...selected.map(p=>new Option('P'+p,p)));
    if(selected.includes(+old))target.value=old;
    pinOptions.querySelector('summary').textContent='연결 핀 · '+selected.map(p=>'P'+p).join(', ');
    return selected;
  }
  syncPins();
  pinOptions.querySelector('button').onclick=()=>{
    const pins=syncPins();
    addFromPalette(makeCard('연결 핀 '+pins.map(p=>'P'+p).join(' '),'neo.pins('+pins.join(', ')+')'));
    window.previewPins?.(pins);
  };
  const aimed=code=>target.value?code.replace(')',', '+target.value+')'):code;
  const atPin=()=>target.value?' P'+target.value:'';
  const colorCard=(name,hex)=>makeCard('불빛 '+name+atPin(),aimed(NeoPalette.apply('',0,hex).code));
  NeoPalette.pick($('pouchColorSlot'),(name,hex)=>addFromPalette(colorCard(name,hex)),
    (tile,hex,name)=>paletteTile(tile,()=>colorCard(name,hex)),'담기',true);
  function duringTile(host,track){
    const neo=track==='neo', name=neo?'✨ 깜빡이기 하는 동안':'🙂 두근두근 하는 동안';
    const card=()=>({...makeCard(name,neo?NeoPalette.playCode('blink',[255,221,0],'동안'):StudioMatrix.duringCode()),
      group:'during',end:'켜두기',children:[]});
    const tile=pocketButton(neo?'✨ ○○ 하는 동안':'🙂 ○○ 하는 동안',()=>addFromPalette(card(),neo));      /* 종류는 놓은 뒤 고른다 (2026-12-10 선생님) */
    paletteTile(tile,card,neo); host.append(tile);
  }
  const animationPanel=NeoPalette.pickAnimations($('pouchColorSlot'),(name,code)=>addFromPalette(makeCard(name,code),true),
    (tile,name,code)=>paletteTile(tile,()=>makeCard(name,code),true),host=>duringTile(host,"neo"));
  { const brightCard=()=>makeCard('밝기'+atPin(),aimed(NeoPalette.brightCode())), b=document.createElement('button');      /* ☀ 밝기 블록 */
    b.type='button'; b.className='pcBrightTile'; b.textContent='☀ 밝기'; b.title='불빛 밝기를 바꿔요 (0~255, 처음 '+NeoPalette.BRIGHT+')';
    paletteTile(b,brightCard).onclick=()=>addFromPalette(brightCard());
    $('pouchColorSlot').append(pinOptions);
    animationPanel.append(b); }      // 처음에는 색만 보여 준다
  StudioMatrix.pick($('pouchMatrixBox'),(name,code)=>addFromPalette(makeCard(name,code)),
    (tile,code)=>paletteTile(tile,()=>{
      const text=code();
      return makeCard(StudioMatrix.read(text).label,text);
    }),null,null,host=>duringTile(host,"matrix"));
  function drawMyCards(){
    const host=$('pouchMyLibrary');
    host.replaceChildren();
    $('pouchMyEmpty').hidden=Boolean(myBlocks.length);
    for(const card of myBlocks){
      const tile=paletteTile(pocketButton(card.name,()=>addFromPalette(card)),()=>card), holder=document.createElement('span');
      const menu=event=>{event.preventDefault();event.stopPropagation();myBlockMenu(event,myBlocks.indexOf(card));};
      tile.classList.add('blockPaletteChoice');
      colorize(tile,'내 블록');
      tile.title='누르면 코드에 넣어요';
      tile.addEventListener('contextmenu',menu);
      const more=pocketButton('⋯',menu,card.name+' 고치기·지우기');
      more.title='고치기 · 지우기';
      holder.className='pcMineTile';
      holder.append(tile,more);
      host.append(holder);
    }
  }
  function storeMine(next){
    try{storeCards(MY_KEY,next);}catch(_){tst('저장 공간을 확인해 주세요.');return false;}
    myBlocks=next;
    drawMyCards();
    return true;
  }
  /* 🧩 내 블록으로 저장: 짜 놓은 블록에 이름만 붙인다 */
  const nameTaken=(name,except=-1)=>{
    if(window.robotClipLibrary.has(name)||/^(동작|쉬기|반복|불빛)$/.test(name)){tst('«'+name+'» 은 이미 있는 동작 이름이에요. 다른 이름을 지어 주세요.');return true;}
    const same=myBlocks.findIndex((card,index)=>index!==except && card.name===name);
    return same>=0 && !confirm('«'+name+'» 내 블록이 이미 있어요. 바꿀까요?');
  };
  let nameBox=null;
  function closeNameBox(){nameBox?.remove();nameBox=null;}
  document.addEventListener('pointerdown',event=>{if(nameBox&&!nameBox.contains(event.target))closeNameBox();},true);
  function saveMine(cards,suggested=''){
    if(!cards.length){tst('저장할 블록이 없어요. 먼저 코드를 만들어 주세요.');return;}
    const children=structuredClone(cards.length===1 && cards[0].group==='custom' ? cards[0].children : cards);
    closeNameBox();
    nameBox=document.createElement('form');
    nameBox.id='pcNameBox';
    nameBox.innerHTML='<label>🧩 내 블록 이름<input maxlength="40" required placeholder="예: 인사하기"></label><div><button type="submit" class="sbBlue">💾 저장</button><button type="button">취소</button></div>';
    const input=nameBox.querySelector('input');
    input.value=suggested;
    nameBox.querySelector('[type="button"]').onclick=closeNameBox;
    nameBox.onkeydown=event=>{event.stopPropagation();if(event.key==='Escape')closeNameBox();};
    nameBox.onsubmit=event=>{
      event.preventDefault();
      if(!input.value.trim())return;
      const name=clean(input.value);
      if(nameTaken(name))return;
      const card={...makeCard(name,''),group:'custom',children}, next=[...myBlocks], same=next.findIndex(item=>item.name===name);
      if(same>=0)next[same]=card; else next.push(card);
      if(!storeMine(next))return;
      closeNameBox();
      tst('«'+name+'» 을(를) 저장했어요 — 왼쪽 «내 블록» 을 눌러 꺼내 써요.');
    };
    document.body.append(nameBox);
    const area=box.getBoundingClientRect();
    nameBox.style.left=Math.max(8,Math.min(innerWidth-nameBox.offsetWidth-8,area.left+(area.width-nameBox.offsetWidth)/2))+'px';
    nameBox.style.top=Math.max(8,Math.min(innerHeight-nameBox.offsetHeight-8,area.top+70))+'px';
    input.select();
    input.focus();
  }
  window.saveCodeAsMine=saveMine;
  const fromBag=()=>!blockMode() && bag.length>0;
  function paintSaveAll(){
    $('pouchSaveAll').textContent=fromBag()?'🧩 주머니 블록을 모두 내 블록으로 저장':'🧩 지금 코드를 모두 내 블록으로 저장';
    $('pouchSaveAll').hidden=Boolean(customDraft);
  }
  $('pouchSaveAll').onclick=()=>{
    const cards=fromBag()?bag:window.codeToPouchCards($('pText').value);
    showTool();
    saveMine(cards);
  };
  let editingIndex=-1, myMenu=null;      /* 내 블록 오른쪽 단추: 고치기(큰 칸에 열기) · 지우기 */
  function closeMyMenu(){ myMenu?.remove(); myMenu=null; }
  document.addEventListener('pointerdown',event=>{ if(myMenu&&!myMenu.contains(event.target))closeMyMenu(); },true);
  function myBlockMenu(event,index){
    closeMyMenu();
    if(index<0)return;
    myMenu=document.createElement('div');
    myMenu.className='pcMyMenu'; myMenu.setAttribute('role','menu');
    const item=(label,run)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=label;b.onclick=()=>{closeMyMenu();run();};myMenu.append(b);return b;};
    item('✏️ 고치기',()=>editMyBlock(index));
    item('🗑 지우기',()=>{
      if(!confirm('«'+myBlocks[index].name+'» 내 블록을 지울까요?\n(코드에 이미 놓은 블록은 그대로예요)'))return;
      if(!storeMine(myBlocks.filter((_,i)=>i!==index)))return;
      if(editingIndex===index)closeBuilder(); else if(editingIndex>index)editingIndex--;
      tst('내 블록을 지웠어요.');
    });
    document.body.append(myMenu);
    const r=event.currentTarget?.getBoundingClientRect?.();
    const x=!event.clientX&&!event.clientY&&r?r.left:event.clientX;
    const y=!event.clientX&&!event.clientY&&r?r.bottom:event.clientY;
    myMenu.style.left=Math.max(8,Math.min(x,innerWidth-myMenu.offsetWidth-8))+'px';
    myMenu.style.top=Math.max(8,Math.min(y,innerHeight-myMenu.offsetHeight-8))+'px';
    myMenu.querySelector('button').focus();
    const opener=event.currentTarget;
    myMenu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeMyMenu();opener?.focus?.();}});
  }
  let draftSnap='';
  const draftKey=()=>JSON.stringify([$('pocketName').value.trim(),customDraft?.children||[]]);
  function editMyBlock(index){
    if(customDraft && editingIndex===index){ showTool(); $('pocketName').focus(); return; }
    if(customDraft && draftKey()!==draftSnap &&
      !confirm('고치던 내 블록이 저장되지 않았어요.\n그만두고 «'+myBlocks[index].name+'» 을(를) 고칠까요?'))return;      // 저장 전 초안이 말없이 사라지던 것 (공통검토 #269)
    customDraft=structuredClone(myBlocks[index]);
    editingIndex=index;
    $('pocketName').value=customDraft.name;
    draftSnap=draftKey();
    repeatTarget=null;
    showTool();
    draftPanel.hidden=false;
    box.classList.add('editingMine');
    renderDraft();
    if(customDraft.children.some(card=>card.thumb)){      /* 이어서 만들 수 있게 마지막 모션의 자세로 */
      shownPose=poseEnd(poseCode());
      window.screenPose?.(shownPose);
    }
    draftItems.focus({preventScroll:true});
  }
  window.openPouchCustomBlocks=()=>{
    revealPouch();
    expandCategories(true);
    showTool(myDrawer,myControl);
    $('pouchSaveAll').focus();
  };
  function closeBuilder(){
    if(repeatTarget && customDraft && !canHold(customDraft,repeatTarget.children))repeatTarget=null;
    if(customDraft?.children.some(card=>card.thumb))window.screenPose?.();      /* 다 고쳤으면 화면 로봇은 기본 자세로 */
    customDraft=null; shownPose=null;
    editingIndex=-1;
    draftPanel.hidden=true;
    box.classList.remove('editingMine');
  }
  function resetPouchPanels(){
    repeatTarget=null;
    showTool();
    paint();
  }
  let currentTab=document.body.dataset.mode;
  new MutationObserver(()=>{
    const next=document.body.dataset.mode;
    if(next===currentTab)return;
    currentTab=next;
    resetPouchPanels();
  }).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
  addEventListener('pageshow',event=>{if(event.persisted)resetPouchPanels();});
  /* 담은 모션이 가는 곳: 고치는 중인 내 블록 · 블록 화면의 코드 · 자바스크립트 화면의 주머니 — 늘 맨 뒤 */
  function addMotion(card){
    if(customDraft){const list=customDraft.children;editPocket(list,()=>list.push(card));draftItems.scrollTop=draftItems.scrollHeight;}
    else if(blockMode()){
      syncPoseThumbs(card);
      window.placeOnCodeCanvas(compile([card],'','',true),card.name,'end');
    }else{editPocket(bag,()=>bag.push(card));list.parentElement.scrollTop=list.parentElement.scrollHeight;}
    shownPose=curD.slice();
  }
  const canAddMotion=()=>{ if(!customDraft && blockMode() && $('pText').readOnly){roMsg();return false;} return true; };
  $('pocketAddPose').onclick=()=>{
    if(!canAddMotion())return;
    const source=poseCode(), motion=window.captureMotion?.(poseEnd(source));
    if(!motion){tst('3D 로봇의 다리를 끌어 자세를 먼저 바꿔 주세요.');return;}
    const n=1+Math.max(0,...[...source.matchAll(/^\s*\/\/ ▼ 모션 (\d+)\s*$/gm)].map(found=>Number(found[1])));      /* 앞 모션을 지워도 이름이 겹치지 않게 */
    addMotion({...makeCard('모션 '+n,motion.code),thumb:motion.thumb});
    tst((window.josa ? window.josa('모션 ' + n, '을', '를') : '모션 ' + n + ('013678'.includes(String(n).slice(-1)) ? '을' : '를')) + ' 맨 뒤에 붙였어요 — 이어서 다리를 끌어 다음 모션을 만들어요.');
  };
  $('pocketAddHome').onclick=()=>{
    const end=poseEnd(poseCode());
    if(samePose(end,HOME) || !canAddMotion()){      /* 담을 움직임이 없으면 화면 로봇만 기본 자세로 돌린다 */
      window.screenPose?.();
      tst('화면 로봇을 기본 자세로 돌려놨어요.');
      return;
    }
    const motion=window.captureHome?.(end);
    if(!motion)return;
    addMotion({...makeCard('기본 자세로 돌아가기',motion.code),...(blockMode()&&!customDraft?{}:{thumb:motion.thumb})});
    tst('기본 자세로 돌아가는 동작을 맨 뒤에 붙였어요.');
  };
  $('pText').addEventListener('input',()=>setTimeout(followPose));
  $('pocketCancelBlock').onclick=()=>{
    if(draftKey()!==draftSnap && !confirm('고친 내용을 버릴까요?'))return;
    closeBuilder();
  };
  $('pocketTryBlock').onclick=()=>{ if(!customDraft?.children.length){tst('먼저 내 블록에 동작을 담아 주세요.');return;} preview(compile(customDraft.children),$('pocketName').value.trim()||'내 블록'); };
  $('pocketSaveBlock').onclick=()=>{
    const name=$('pocketName');
    if(!name.reportValidity()||!name.value.trim())return;
    if(!customDraft.children.length){tst('먼저 내 블록에 동작을 담아 주세요.');return;}
    const title=clean(name.value);
    if(title!==myBlocks[editingIndex].name && nameTaken(title,editingIndex))return;
    customDraft.name=title;
    const next=myBlocks.map((card,index)=>index===editingIndex?structuredClone(customDraft):card).filter((card,index)=>index===editingIndex||card.name!==title);
    if(!storeMine(next))return;
    closeBuilder();
    tst('내 블록을 고쳤어요. 코드에 이미 넣은 블록은 그대로예요.');
  };
  drawMyCards();
  function previewPocket() { applyEdit(); preview(compile(bag), '주머니 전체'); }
  window.pouchGuideState = () => {
    const input = $('pText').value.trim();
    const source = bag.length ? window.orderInputHandlers(compile(bag,'','',true)).trim() : '';
    return { filled: !!bag.length, repeat: bag.some(card => Array.isArray(card.children)),
      inserted: !!source && ('\n'+input+'\n').includes('\n'+source+'\n') };
  };
  window.hasPocketPreview = () => ['code','lab'].includes(document.body.dataset.mode) && bag.length > 0 && !$('pText').value.trim();
  $('pouchPlay').onclick = previewPocket;
  function clearPouch() { if (!bag.length) return; if (!confirm('주머니의 카드 ' + bag.length + '개를 모두 뺄까요?\n(입력창의 코드는 그대로예요)')) return; rememberPouch(); cancelEdit(); openI = -1; bag = []; save(); paint(); tray.focus({preventScroll:true}); tst('주머니를 비웠어요'); }
  function copyCard({card}){
    applyEdit();
    const code=compile([card],'','',true);
    copiedCard={code,data:JSON.stringify([card])};
    (navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(()=>tst('«'+card.name+'» 코드를 복사했어요.'),()=>tst('Ctrl+C로 복사해 주세요.'));
  }
  window.pouchCardActions={canClear:at=>bag.length>0&&!(at&&customDraft&&!canHold(customDraft,at.cards)),saveMine:({card})=>saveMine([card],card.group==='custom'||/^모션 \d+$/.test(card.name)?card.name:''),editing:()=>Boolean(customDraft),clear:clearPouch,target:clipboardTarget,copy:copyCard,paste:(plain,target)=>pasteCode(plain,'',target)};
  { const more=$('pouchMore'), box0=$('pouchBox');      // «입력창 코드를 블록으로 담기» 는 가끔 쓰는 기능이라 ··· 안에 둔다 (2026-12-18 선생님)
    more.onclick=()=>{ const on=!box0.classList.contains('pcMoreOpen'); box0.classList.toggle('pcMoreOpen',on); more.setAttribute('aria-expanded',String(on)); }; }
  $('pouchLoad').onclick=()=>{      /* 자바스크립트 화면: 여러 줄 입력의 코드를 블록 카드로 */
    applyEdit();
    const cards=window.codeToPouchCards($('pText').value);
    if(!cards.length){tst('입력창에 블록으로 바꿀 코드가 없어요.');return;}
    const load=mode=>{
      rememberPouch();
      cancelEdit(); openI=-1;
      bag=mode==='add'?[...bag,...cards]:cards;
      orderPocketCards(bag);
      save(); paint();
      tst('코드를 블록 '+cards.length+'개로 불러왔어요 — 입력창은 그대로예요.');
    };
    if(!bag.length)load('rep');
    else askPlace($('pouchLoad'),'<b>블록 '+cards.length+'개</b>를 어떻게 불러올까요?<br><span>주머니에 담아 둔 블록이 있어요</span>','담아 둔 블록 뒤에 붙여요','주머니를 입력창 코드로 바꿔요 (Ctrl+Z 로 되돌려요)',load,'주머니 바꾸기');
  };

  const roMsg = () => tst(window.CoopUI?.why() || '«📜 전체 코드» 는 보기만 해요 — 시간표에서 넣을 구간을 먼저 눌러요');      // 저장되지 않는 곳에 넣고 «붙였어요» 하던 것 (공통검토 #142)
  // 명령은 한 줄 단위다. 선택한 글자도 지우지 않고 삽입 지점만 정한다.
  function cursorPlace(ta){
    const pos=ta.selectionDirection==='backward'?ta.selectionStart:ta.selectionEnd;
    const rows=ta.value.split('\n'), i=ta.value.slice(0,pos).split('\n').length-1;
    const line=rows[i], left=ta.value.slice(0,pos).split('\n').at(-1);
    const blank=!line.trim(), before=!left.trim() || /^\s*}/.test(line);
    const at=i+(before||blank?0:1);
    const prev=rows[at-1]||'';
    let indent=line.match(/^\s*/)[0];
    if(blank||before && /^\s*}/.test(line)){
      if(/\{\s*(?:\/\/.*)?$/.test(prev))indent=prev.match(/^\s*/)[0]+'    ';
      else if(/^\s*}/.test(line))indent+='    ';
    }else if(!before && /\{\s*(?:\/\/.*)?$/.test(line))indent+='    ';
    const where=blank?'빈 줄':before?'위':'아래';
    return {at,indent,blank,label:(i+1)+'번째 줄 '+where};
  }
  function put(mode,cards=bag,place=null) {
    applyEdit(); const ta = $('pText'); if (!ta || !cards.length) return; if (ta.readOnly) { roMsg(); return; }
    const prev=ta.value, codeTab=['code','lab','show'].includes(document.body.dataset.mode);
    let next, caret;
    if(mode==='cursor' && place){
      const rows=prev.split('\n'), added=compile(cards,'','',codeTab).split('\n');
      const setup=stripSetup.test(added[0])?added.shift():null;
      const block=added.map(line=>line.trim()?place.indent+line:line);
      rows.splice(place.at,place.blank?1:0,...block);
      let end=place.at+block.length;
      if(setup && !rows.some(line=>stripSetup.test(line))){rows.unshift(setup);end++;}
      next=rows.join('\n');
      caret=rows.slice(0,end).join('\n').length;
      // 선택한 위치의 앞뒤 코드는 다시 인코딩하지 않는다.
    }else{
      next=window.orderInputHandlers(compile(cards,prev.trimEnd(),'',codeTab));
      caret=next.length;
    }
    if(!window.applyCodeEditorText?.(next)){
      ta.value=next;
      ta.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(prev.trim()){const u=$('exUndo');if(u)u.title='넣기 전, 내가 쓰던 코드로 되돌립니다';try{exUndoShow(prev);}catch(e){}}
    if(ta.getClientRects().length){
      ta.focus({preventScroll:true});
      ta.setSelectionRange(caret,caret);
      ta.scrollTop=Math.max(0,next.slice(0,caret).split('\n').length*parseFloat(getComputedStyle(ta).lineHeight)-ta.clientHeight+18);
      ta.scrollLeft=0;
      ta.scrollIntoView({block:'nearest'});
    }
    tst('📥 주머니 카드 '+cards.length+'개를 '+(place?place.label+'에 넣었어요':'맨 뒤에 붙였어요'));
  }
  function askPlace(anchor, question, addTip, cursorTip, run, second = '커서 위치에 넣기') {      /* 맨 뒤 또는 커서 위치 */
    const old = $('exPick'); if (old) old.closePick ? old.closePick() : old.remove();
    const pop = document.createElement('div'); pop.id = 'exPick'; pop.setAttribute('role', 'dialog');
    pop.innerHTML = '<div class="exT">' + question + '</div>'
      + '<button type="button" class="pri" data-a="add" title="' + addTip + '">뒤에 붙이기</button><button type="button" data-a="cursor" title="' + cursorTip + '">' + second + '</button><button type="button" data-c="no" style="grid-column:1/-1">취소</button>';
    document.body.appendChild(pop); const r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 6)) + 'px';
    const close = () => { pop.remove(); removeEventListener('pointerdown', outside, true); removeEventListener('keydown', esc1, true); }, outside = e => { if (!pop.contains(e.target)) close(); }, esc1 = e => { if (e.key === 'Escape') { close(); anchor.focus(); } };
    pop.closePick = close;
    setTimeout(() => { if (!pop.isConnected) return; addEventListener('pointerdown', outside, true); addEventListener('keydown', esc1, true); }, 0);
    pop.onclick = e => { const d = e.target.dataset || {}; if (d.c) { close(); anchor.focus(); return; } const a = d.a; if (!a) return; close(); if (a === 'add' || a === 'cursor') run(a); };
    const f = pop.querySelector('button.pri'); if (f) f.focus();
  }
  $('pouchPut').onclick = () => {
    const ta = $('pText'); if (!ta || !bag.length) return; if (ta.readOnly) { roMsg(); return; }
    if (!ta.value.trim()) return put('add');
    const source=ta.value, place=cursorPlace(ta);
    askPlace($('pouchPut'), '<b>주머니 카드 ' + bag.length + '개를 어디에 넣을까요?</b><br><span>커서 위치 · '+place.label+'</span>', '코드 맨 뒤에 붙여요', place.label+'에 넣어요', mode=>{
      if(ta.value!==source){tst('코드가 바뀌었어요. 넣을 곳을 다시 골라요.');return;}
      put(mode,bag,mode==='cursor'?place:null);
    });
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

  // 학생이 직접 조작하는 순간 안내 포인터는 제어를 넘긴다.
  async function walkHint(origin,active){
    const ta=$('pText'), before=ta.value;
    const ready=()=>active() && ['code','lab'].includes(document.body.dataset.mode) &&
      !document.body.classList.contains('codeCanvasAvailable') && !ta.readOnly &&
      ta.value===before && !repeatTarget && draftPanel.hidden && !editP;
    if(!ready()){tst('카드 편집을 마친 뒤 «시범 다시 보기»를 눌러요.');return;}
    if(window.pouchGuideState().inserted || before.includes('// ▼ 앞으로 걷기')){
      tst('앞으로 걷기가 이미 입력창에 있어요. 실행해서 확인해요.');return;
    }
    const cursor=document.createElement('span');
    cursor.id='walkHintCursor';cursor.textContent='👆';cursor.setAttribute('aria-hidden','true');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    cursor.style.cssText='position:fixed;z-index:99999;pointer-events:none;font-size:30px;line-height:1;filter:drop-shadow(0 2px 4px #111);transform:translate(-35%,-8%);';
    const point=el=>{
      const r=el.getBoundingClientRect();
      cursor.style.left=(r.left+r.width*.55)+'px';cursor.style.top=(r.top+r.height*.55)+'px';
    };
    const controller=new AbortController();
    const stop=()=>controller.abort();
    for(const event of ['pointerdown','keydown','wheel','input'])document.addEventListener(event,stop,{capture:true,signal:controller.signal});
    const live=()=>!controller.signal.aborted && ready();
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    let focus;
    async function show(el,press=false){
      if(!live()||!el?.getClientRects().length)return false;
      el.scrollIntoView({block:'nearest',inline:'nearest'});
      await wait(90);
      if(!live())return false;
      point(el);
      await wait(reduced?50:520);
      if(!live()||!el.getClientRects().length)return false;
      focus=el;el.classList.add('walkHintTarget');
      await wait(500);
      if(!live())return false;
      if(press)el.click();
      await wait(350);el.classList.remove('walkHintTarget');
      return live();
    }
    try {
      showPouch();expandCategories(true);
      document.body.append(cursor);point(origin);
      await wait(130);
      if(!reduced)cursor.style.transition='left .48s ease,top .48s ease';
      const cat=motionCategoriesBar.querySelector('[data-block-category="이동"]');
      if(!await show(cat,openCategory!=='이동'))return;
      const tile=[...$('pouchBasicMotions').querySelectorAll('button')].find(b=>b.textContent.trim()==='앞으로 걷기');
      const contains=cards=>cards.some(c=>c.name==='앞으로 걷기'||(c.children&&contains(c.children)));
      const exists=contains(bag);
      if(!await show(tile,!exists))return;
      if(exists)showTool();
      if(!contains(bag))return;
      if(!before.trim() || bag.length!==1 || bag[0].name!=='앞으로 걷기'){
        await show($('pouchPut'));tst('«📥 넣기»는 주머니 속 카드를 모두 넣어요. 먼저 내용을 확인해요.');return;
      }
      if(!await show($('pouchPut'),true))return;
      const append=document.querySelector('#exPick [data-a="add"]');
      if(await show(append))append.focus({preventScroll:true});
    } finally {stop();focus?.classList.remove('walkHintTarget');cursor.remove();}
  }
  window.missionPouch = {
    walkHint,
    previewTools(){
      const expanded=categoryToggle.getAttribute('aria-expanded')==='true';
      showPouch();expandCategories(true);
      return ()=>{showTool();expandCategories(expanded);};
    },
    snapshot() { applyEdit(); return structuredClone(bag); },
    poses() {
      const poses = [];
      function collect(cards) {
        for (const card of cards) {
          if (card.children) collect(card.children);
          else if (card.thumb) {
            const steps = parseMotion(card.code, 25).filter(s => s.t === 'work');
            if (steps.length === 1) poses.push(steps[0].d);
          }
        }
      }
      collect(bag);
      return poses;
    },
    restore(cards) {
      cancelEdit();
      $('exPick')?.remove();
      bag = readCards(JSON.stringify(cards));
      openI = -1;
      pouchUndo.length = pouchRedo.length = 0;
      save();
      resetPouchPanels();
    }
  };
  window.__flushPouch = applyEdit;      // 400ms 기다리던 카드 코드 저장을 바로 실행한다
  addEventListener('pagehide', () => { if (!window.WorkBackup?.replacing()) applyEdit(); });      // 창을 닫거나 새로고침하기 전에 대기 중인 카드 코드 저장을 끝낸다
  paint();
})();
