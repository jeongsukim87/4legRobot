(function () {
  'use strict';
  const WORLD_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ6C7HcLRfK1vi_11IUKEJywVTHTf4SQTjiNJGZhLZgkd0LzsXyuHNd0Px-jOnATLR9rQIEdgl-im5y/pub?gid=2121750750&single=true&output=csv';
  const page = new URL(location.href);
  const css = document.createElement('style');
  css.textContent = `
    body:not([data-mode="code"]) #galSend {display:none}
    #galSend {margin:6px 0;padding:7px 12px}
    #galDialog {box-sizing:border-box;width:min(360px,92vw);border:1px solid #abb9cd;
      border-radius:14px;padding:18px;color:#172a40;background:white}
    #galDialog::backdrop {background:#15223788}
    #galDialog form {display:grid;gap:12px}
    #galDialog h2 {font-size:17px;margin:0;padding-right:28px}
    #galDialog input[type=text],#galDialog select {box-sizing:border-box;width:100%;padding:6px}
    #galDialog small {line-height:1.5}
    #galCross {position:absolute;right:10px;top:10px}
    #galError {color:#a01521}
    #galError:empty {display:none}
    body.gpreview #main {position:fixed!important;inset:0!important;width:100%!important;height:100%!important}
    body.gpreview :is(#side,#split,#modeTabs,#coach,#pouchBox,#bFeedback,#fbBack),
    body.gpreview #main > :not(#cv),body.gpreview > :not(#app,#galReplay,script,style) {display:none!important}
    #galReplay {position:fixed;top:8px;left:8px;z-index:1000;background:white;color:#172a40;
      border-radius:8px;padding:5px 8px}
    #galReplay button {margin-left:8px}
    #galPanel {font-size:15px;overflow-wrap:anywhere;min-width:0}
    #galPanel :is(button,select,summary) {font-size:14px;min-height:44px;cursor:pointer}
    #galPanel summary {line-height:44px}
    #galPanel .galRow {display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}
    #galPanel [aria-pressed=true] {outline:2px solid #64aaff;outline-offset:-2px}
    #galList {max-height:52vh;overflow:auto;padding:3px}
    #galList .galCard {display:grid;gap:4px;width:100%;text-align:left;margin:5px 0;white-space:normal}
  `;
  document.head.append(css);

  function playPreview() {
    document.body.classList.add('gpreview');
    const label = document.createElement('div');
    label.id = 'galReplay';
    label.hidden = true;
    label.innerHTML = '<span></span><button type="button">다시 보기</button>';
    document.body.append(label);
    let ready = false;
    let last;
    function run() {
      // 미리 보는 동안에는 안내 화면처럼 내 코드를 저장하지 않아요.
      window.__tourDemo = true;
      const input = document.getElementById('pText');
      input.value = last.code;
      input.dispatchEvent(new Event('input', {bubbles:true}));
      document.getElementById('pRun2').click();
      label.firstElementChild.textContent = '▶ ' + last.name;
      label.hidden = false;
    }
    label.querySelector('button').onclick = run;
    window.addEventListener('message', event => {
      const item = event.data;
      if (event.source !== parent || item?.type !== 'gallery-preview' ||
          typeof item.code !== 'string' || typeof item.name !== 'string') return;
      last = item;
      if (ready) run();
    });
    window.addEventListener('load', () => setTimeout(() => {
      document.querySelector('#coach .cSkip')?.click();
      document.querySelector('#modeTabs button[data-m="code"]')?.click();
      window.dispatchEvent(new Event('resize'));
      ready = true;
      if (last) run();
      parent.postMessage({type:'gallery-ready'}, '*');
    }, 1500), {once:true});
  }

  const url = page.searchParams.get('gal');
  const ban = page.searchParams.get('ban')?.trim();
  let room;
  let cid = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  try {
    room = JSON.parse(localStorage.getItem('robot_gallery'));
  } catch (_) {}
  if (url !== null && page.searchParams.has('ban')) {
    if (url.startsWith('https://script.google.com/') && ban) {
      room = {url, ban};
      try { localStorage.setItem('robot_gallery', JSON.stringify(room)); } catch (_) {}
      toast('🖼 ' + ban + ' 반 갤러리에 연결했어요');
    }
    page.searchParams.delete('gal');
    page.searchParams.delete('ban');
    history.replaceState(history.state, '', page.href);
  }
  try {
    const saved = localStorage.getItem('robot_gallery_cid');
    if (saved) cid = saved;
    else localStorage.setItem('robot_gallery_cid', cid);
  } catch (_) {}
  if (page.searchParams.get('gpreview') === '1') {
    playPreview();
    return;
  }

  const connected = !!(room?.url?.startsWith('https://script.google.com/') && room.ban);
  const template = document.getElementById('galleryTab');
  template.replaceWith(template.content);
  const panel = document.createElement('section');
  panel.id = 'galPanel';
  panel.dataset.mode = 'gallery';
  panel.innerHTML = `<div class="galRow"><button id="galClass">🏫 우리 반</button><button id="galWorld">🌏 모두의 갤러리</button></div>
    <p id="galHint">선생님이 준 우리 반 링크로 한 번 열면 우리 반 작품도 보여요</p>
    <div class="galRow"><label>갈래 <select id="galCat"><option>전체</option><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <label>정렬 <select id="galSort"><option>새 작품순</option><option>많이 담은 순</option></select></label><button id="galRefresh">🔄 새로고침</button></div>
    <div id="galStatus" role="status"></div><div id="galList"></div>
    <details id="galSent"><summary>📤 내가 보낸 작품</summary><div id="galStates" role="status"></div></details>
    <p>내 작품도 올리려면 코딩 탭에서 📤 자랑하기</p>`;
  document.getElementById('modeTabs').after(panel);
  const classTab = document.getElementById('galClass');
  const worldTab = document.getElementById('galWorld');
  const category = document.getElementById('galCat');
  const sort = document.getElementById('galSort');
  const refresh = document.getElementById('galRefresh');
  const list = document.getElementById('galList');
  const status = document.getElementById('galStatus');
  const sent = document.getElementById('galSent');
  classTab.hidden = sent.hidden = !connected;
  document.getElementById('galHint').hidden = connected;
  const failure = '불러오지 못했어요. 인터넷을 확인해요';
  const cache = new Map();
  let source = connected ? 'class' : 'world';
  let items = [], selected, request = 0;

  function csvItems(csv) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < csv.length; i++) {
      const ch = csv[i];
      if (ch === '"') {
        if (quoted && csv[i + 1] === '"') { field += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && ch === ',') {
        row.push(field); field = '';
      } else if (!quoted && (ch === '\n' || ch === '\r')) {
        if (ch === '\r' && csv[i + 1] === '\n') i++;
        rows.push([...row, field]); row = []; field = '';
      } else field += ch;
    }
    if (quoted) throw new Error();
    rows.push([...row, field]);
    return rows.slice(1).map(([name, cat, nick, code, t]) => ({name, cat, nick, code, t}));
  }

  async function roomItems(act, ids) {
    const address = new URL(room.url);
    address.searchParams.set('act', act);
    address.searchParams.set('ban', room.ban);
    if (ids) address.searchParams.set('ids', ids.join(','));
    const response = await fetch(address);
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (!result.ok || !Array.isArray(result.items)) throw new Error();
    return result.items;
  }

  function preview(item) {
    if (!ensureRobot()) return;
    ensureFlat();
    window.EXPREVIEW = true;
    runMotion(item.code, Number(document.getElementById('pDelay').value) || 25);
  }

  function bag(item) {
    window.pouchAdd(item.name, item.code);
    if (source !== 'class' || !item.id) return;
    const key = room.ban + '|' + item.id;
    function sendOnce() {
      // 오늘 담은 작품만 기억한다(하루가 지나면 지워서 쌓이지 않게)
      const today = new Date().toDateString();
      try {
        let done = JSON.parse(localStorage.getItem('robot_gallery_bag') || '{}');
        if (done.day !== today) done = {day:today, ids:[]};
        if (done.ids.includes(key)) return;
        done.ids.push(key);
        localStorage.setItem('robot_gallery_bag', JSON.stringify(done));
      } catch (_) { return; }
      fetch(room.url, {method:'POST', headers:{'Content-Type':'text/plain'},
        body:JSON.stringify({act:'bag', id:item.id, cid})}).catch(() => {});
    }
    if (navigator.locks) navigator.locks.request(key, sendOnce);
    else sendOnce();
  }

  function edit(item) {
    setMode('code', true);
    stopMotion();
    const input = document.getElementById('pText');
    exUndoShow(input.value);
    input.value = item.code;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.focus();
    toast('가져왔어요. ↶ 되돌리기를 누르면 원래 코드로 돌아가요');
  }

  function draw() {
    list.replaceChildren();
    const visible = items.filter(item => category.value === '전체' || item.cat === category.value);
    visible.sort((a, b) => (source === 'class' && sort.selectedIndex === 1 ? b.bags - a.bags : 0)
      || (new Date(b.t).getTime() || 0) - (new Date(a.t).getTime() || 0));
    if (items.length) status.textContent = visible.length ? '' : '이 갈래에는 아직 작품이 없어요';
    for (const item of visible) {
      const card = document.createElement('button');
      card.className = 'galCard';
      card.setAttribute('aria-pressed', String(item === selected));
      const title = document.createElement('strong');
      title.textContent = item.name;
      const info = document.createElement('span');
      const date = new Date(item.t);
      info.textContent = [item.nick, item.cat, isNaN(date) ? '' : date.toLocaleDateString('ko-KR'),
        source === 'class' ? '👝 ' + (Number(item.bags) || 0) : ''].filter(Boolean).join(' · ');
      card.append(title, info);
      list.append(card);
      card.onclick = () => {
        selected = item;
        draw();
        list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        preview(item);
      };
      if (item !== selected) continue;
      const actions = document.createElement('div');
      actions.className = 'galRow';
      for (const [label, act] of [['▶ 다시 보기', preview], ['👝 주머니에 담기', bag], ['✏️ 가져와 고치기', edit]]) {
        const button = document.createElement('button');
        button.textContent = label;
        button.onclick = () => act(item);
        actions.append(button);
      }
      list.append(actions);
    }
  }

  async function load(force = false) {
    const turn = ++request, key = source;
    classTab.setAttribute('aria-pressed', String(key === 'class'));
    worldTab.setAttribute('aria-pressed', String(key === 'world'));
    sort.parentElement.hidden = key !== 'class';
    selected = null; items = []; draw();
    refresh.disabled = false;
    if (key === 'world' && !WORLD_CSV) { status.textContent = '모두의 갤러리는 준비 중이에요'; return; }
    status.textContent = '작품을 불러오는 중이에요';
    refresh.disabled = true;
    try {
      let entry = cache.get(key);
      if (force || !entry || Date.now() - entry.t >= 60000) {
        let rows;
        if (key === 'class') rows = await roomItems('list');
        else {
          const response = await fetch(WORLD_CSV);
          if (!response.ok) throw new Error();
          rows = csvItems(await response.text());
        }
        if (turn !== request) return;
        entry = {t:Date.now(), rows:rows.filter(row => typeof row?.code === 'string' && row.code.trim())};
        cache.set(key, entry);
      }
      items = entry.rows;
      status.textContent = items.length ? '' : '아직 작품이 없어요';
      draw();
    } catch (_) { if (turn === request) status.textContent = failure; }
    finally { if (turn === request) refresh.disabled = false; }
  }
  classTab.onclick = worldTab.onclick = event => {
    const next = event.currentTarget === classTab ? 'class' : 'world';
    if (next !== source) { source = next; load(); }
  };
  refresh.onclick = () => load(true);
  category.onchange = sort.onchange = draw;
  let opened = false;
  function onMode() {
    if (document.body.dataset.mode === 'gallery' && !opened) { opened = true; load(); }
  }
  setMode(document.body.dataset.mode, false);
  new MutationObserver(onMode).observe(document.body, {attributes:true, attributeFilter:['data-mode']});
  onMode();

  function sentItems() {
    try {
      const saved = JSON.parse(localStorage.getItem('robot_gallery_sent'));
      return Array.isArray(saved) ? saved.filter(item => item?.id).slice(0, 20) : [];
    } catch (_) { return []; }
  }
  let stateRequest = 0;
  sent.ontoggle = async () => {
    const turn = ++stateRequest;
    if (!sent.open) return;
    const saved = sentItems(), states = document.getElementById('galStates');
    states.textContent = saved.length ? '작품을 확인하는 중이에요' : '아직 보낸 작품이 없어요';
    if (!saved.length) return;
    try {
      const rows = await roomItems('state', saved.map(item => item.id));
      if (turn !== stateRequest) return;
      states.replaceChildren();
      const labels = new Map([['wait','⏳ 선생님이 보는 중'], ['show','✅ 갤러리에 나와요'], ['hidden','🙈 이번엔 안 나와요']]);
      for (const item of saved) {
        const row = rows.find(r => r.id === item.id);
        const line = document.createElement('p');
        line.textContent = item.name + ' · ' + (labels.get(row?.state) || '아직 확인할 수 없어요');
        states.append(line);
      }
    } catch (_) { if (turn === stateRequest) states.textContent = failure; }
  };

  const open = document.createElement('button');
  open.id = 'galSend';
  open.type = 'button';
  open.textContent = '📤 자랑하기';
  document.getElementById('toolsDet').before(open);
  const dialog = document.createElement('dialog');
  dialog.id = 'galDialog';
  dialog.setAttribute('aria-labelledby', 'galTitle');
  dialog.innerHTML = `<form>
    <h2 id="galTitle"></h2><button type="button" id="galCross" aria-label="닫기">✕</button>
    <label>동작 이름 <span id="galCount">0/12</span><input type="text" name="motion" maxlength="12" autofocus></label>
    <label>갈래 <select name="cat"><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <label><input type="checkbox" name="allow"> 다른 학교 친구들에게도 보여도 좋아요</label>
    <small>이름은 받지 않아요. 별명이 자동으로 붙어요. 선생님이 확인한 뒤에 갤러리에 나와요</small>
    <div id="galError" role="alert"></div>
    <div><button type="submit">보내기</button> <button type="button" id="galClose">닫기</button></div>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const error = document.getElementById('galError');
  const send = form.querySelector('[type="submit"]');
  const count = () => { document.getElementById('galCount').textContent = fields.motion.value.length + '/12'; };
  fields.motion.oninput = count;
  document.getElementById('galCross').onclick = document.getElementById('galClose').onclick = () => dialog.close();
  let team;
  open.onclick = () => {
    if (!room?.url?.startsWith('https://script.google.com/') || !room.ban) {
      toast('선생님이 준 우리 반 링크(또는 QR)로 한 번 열어 주세요');
      return;
    }
    team = Number.parseInt(window.TeamNo?.get(), 10) || 0;
    document.getElementById('galTitle').textContent = '📤 내 동작 자랑하기 — ' + room.ban + ' 반 · ' + team + '모둠';
    form.reset();
    count();
    error.textContent = '';
    dialog.showModal();
    fields.motion.focus();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (send.disabled) return;
    const raw = document.getElementById('pText').value;
    const code = raw.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*/g, '')
      .split(/\r?\n/).map(line => line.trimEnd()).filter(line => line.trim()).join('\n').trim();
    const name = fields.motion.value.trim();
    if (!/\bWork\s*\(/.test(code)) { error.textContent = '먼저 코드를 써요'; return; }
    const first = window.lintErrors?.(raw)?.[0];
    if (first) { error.textContent = first.ln + '번째 줄을 먼저 고쳐요'; return; }
    if (!name) { error.textContent = '동작 이름을 써 주세요'; fields.motion.focus(); return; }
    if (code.length > 6000) { error.textContent = '코드가 너무 길어요'; return; }
    send.disabled = open.disabled = true;
    error.textContent = '';
    try {
      const response = await fetch(room.url, {
        method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({act:'submit', ban:room.ban, team, name, cat:fields.cat.value,
          code, allow:fields.allow.checked, cid})
      });
      const result = await response.json();
      if (result.ok) {
        if (result.id) {
          const saved = [{id:result.id, name, t:Date.now()}, ...sentItems().filter(item => item.id !== result.id)];
          try { localStorage.setItem('robot_gallery_sent', JSON.stringify(saved.slice(0, 20))); } catch (_) {}
        }
        dialog.close();
        toast('📤 보냈어요! 선생님이 확인하면 갤러리에 나와요');
      } else error.textContent = result.msg || '보내지 못했어요';
    } catch (_) {
      error.textContent = '보내지 못했어요. 인터넷을 확인하고 다시 눌러요';
    } finally {
      send.disabled = open.disabled = false;
    }
  };
})();
