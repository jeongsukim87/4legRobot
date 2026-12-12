/* A tab edits its own workspace. Published revisions live in the browser's work library. */
(() => {
  'use strict';
  const tabKey = 'robot_doc_workspace_v2', migrationKey = 'robot_doc_workspace_migrated';
  const signalKey = 'robot_doc_revision_signal';
  let revisions;
  try { if (typeof BroadcastChannel === 'function') revisions = new BroadcastChannel(signalKey); } catch (_) {}
  const workKey = /^(robot_cal_(saved|working|base|horn_v2|done(?::.*)?)$|robot_slot_code$|robot_assembly_v3$|robot_ctrl_step$|show_delay$|show_robot_offset_ms$|show_team$|team_no$|robot_lvl_|robot_code_draft$|robot_(?:pro_)?mission_code$|robot_(?:pro_)?missions$|robot_file_audio$|robot_neo_manual_off$|robot_code_delay$|robot_pouch$|robot_custom_blocks$|robot_first_motion_hint$)/;
  const viewKey = /^(robot_color|robot_code_editor|robot_speed|robot_lineSee|robot_mode|robot_sw|robot_side_folded|robot_phHide|robot_phDetail|robot_slot_card_pos|robot_slot_card_min)$/;
  const scoped = key => workKey.test(key) || viewKey.test(key);
  const sid = () => crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint32Array(4))].map(n => n.toString(16).padStart(8, '0')).join('');
  const validId = value => typeof value === 'string' && /^[a-f0-9-]{32,64}$/i.test(value);
  const stores = ['projects', 'audio'];
  const open = (name, setup) => new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => setup(request.result);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const openShowDb = name => open(name, db => {
    db.createObjectStore('projects', { keyPath: 'name' });
    db.createObjectStore('audio');
  });
  const writeShow = (db, data) => new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error('공연 작업을 저장하지 못했어요'));
    try {
      for (const name of stores) {
        const store = tx.objectStore(name);
        store.clear();
        for (const { key, value } of data[name] || []) {
          if (store.keyPath == null) store.put(value, key);
          else store.put(value);
        }
      }
    } catch (_) { tx.abort(); }
  });
  const readShow = db => new Promise((resolve, reject) => {
    const data = { projects: [], audio: [] };
    const tx = db.transaction(stores, 'readonly');
    tx.oncomplete = () => resolve(data);
    tx.onabort = () => reject(tx.error || new Error('공연 작업을 읽지 못했어요'));
    for (const name of stores) {
      const req = tx.objectStore(name).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) { data[name].push({ key: cursor.key, value: cursor.value }); cursor.continue(); }
      };
    }
  });
  const values = ls => Object.fromEntries(Object.entries(ls || {}).filter(([key, value]) => scoped(key) && typeof value === 'string'));
  const blocked = error => ['SecurityError', 'NotAllowedError', 'InvalidStateError', 'NotSupportedError'].includes(error?.name);
  let state, sessionAvailable = true, memoryOnly = false;
  const memoryShow = { projects: [], audio: [] };
  function showInMemory(name, action) {
    const rows = memoryShow[name], find = key => rows.findIndex(row => JSON.stringify(row.key) === JSON.stringify(key));
    return action({
      get: key => ({ result: structuredClone(rows[find(key)]?.value) }),
      getAll: () => ({ result: rows.map(row => structuredClone(row.value)) }),
      getAllKeys: () => ({ result: rows.map(row => row.key) }),
      put(value, key = value.name) {
        const index = find(key), row = { key, value: structuredClone(value) };
        if (index < 0) rows.push(row); else rows[index] = row;
        return { result: key };
      },
      delete(key) { const index = find(key); if (index >= 0) rows.splice(index, 1); }
    })?.result;
  }
  try { state = JSON.parse(sessionStorage.getItem(tabKey)); } catch (_) {}
  const hadWorkspace = validId(state?.view);
  const legacy = Boolean(state?.migrationPending) || (!state && (() => { try { return !localStorage.getItem(migrationKey); } catch (_) { return false; } })());
  if (!state || !validId(state.id) || !validId(state.view)) {
    state = { id: sid(), view: sid(), rev: 0, name: '', dirty: false, ls: {} };
    if (legacy) {
      state.migrationPending = true;
      try {
        state.ls = values(Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)])));
        state.name = localStorage.getItem('robot_doc_name') || '';
        state.dirty = localStorage.getItem('robot_doc_dirty') === '1';
      } catch (_) {}
    }
  }
  function update(fields) {
    const next = { ...state, ...fields };
    try { sessionStorage.setItem(tabKey, JSON.stringify(next)); }
    catch (error) { if (!blocked(error)) throw error; sessionAvailable = false; }
    state = next;
  }
  const storage = key => scoped(key) ? WorkStorage : localStorage;
  const showName = id => 'robot_show_workspace_' + id;
  // A duplicated tab inherits sessionStorage. Claim a workspace before opening its audio/project DB.
  function claim(view) {
    if (!navigator.locks) return Promise.resolve(null);
    return new Promise(resolve => {
      navigator.locks.request(showName(view), { ifAvailable: true }, lock => {
        resolve(Boolean(lock));
        if (lock) return new Promise(release => addEventListener('pagehide', event => {
          if (!event.persisted) release();
        }));
      }).catch(() => resolve(null));
    });
  }
  const ready = (async () => {
    const previous = state.view;
    const claimed = await claim(previous).catch(() => null);
    const nav = performance.getEntriesByType('navigation')[0]?.type;
    const sameView = claimed === true || (claimed === null && (nav === 'reload' || nav === 'back_forward' || !hadWorkspace));
    if (!sameView) {
      const fresh = sid();
      await claim(fresh).catch(() => null);
      update({ view: fresh });
    } else update({});
    const target = showName(state.view);
    const seedLegacy = legacy && !state.migrationSeeded;
    if (seedLegacy || !sameView) {
      const source = await openShowDb(seedLegacy ? 'robot_show' : showName(previous));
      try {
        const data = await readShow(source);
        const db = await openShowDb(target);
        try { await writeShow(db, data); } finally { db.close(); }
      } finally { source.close(); }
    }
    if (seedLegacy) update({ migrationSeeded: true });
    return target;
  })().catch(error => {
    if (!blocked(error)) throw error;
    memoryOnly = true;
    return null;
  });
  ready.catch(() => {});
  /* 닫은 탭의 공연 DB(음원 포함)가 계속 쌓이던 것 (공통검토 #250): 처음 본 뒤 14일 동안 아무 탭도 쓰지 않은 DB 만 지운다.
     열린 탭은 자기 DB 이름으로 잠금을 쥐고 있어 지워지지 않고, 닫은 탭을 다시 열어도(14일 안) 그대로 남는다. */
  const seenKey = 'robot_show_workspace_seen', KEEP_MS = 14 * 864e5;
  const readSeen = () => { try { return JSON.parse(localStorage.getItem(seenKey) || '{}') || {}; } catch (_) { return {}; } };
  const touchSeen = () => { if (memoryOnly || !state.view) return; const seen = readSeen(); seen[state.view] = Date.now(); try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch (_) {} };
  addEventListener('pagehide', touchSeen); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') touchSeen(); });      // 오래 열어 둔 탭도 닫을 때의 시각으로 (Codex 전체 검토 #2)
  ready.then(name => new Promise(r => setTimeout(r, 8000)).then(async () => {
    if (!name || memoryOnly || !indexedDB.databases || !navigator.locks) return;
    let seen = readSeen();
    const now = Date.now(), prefix = showName(''); seen[state.view] = now;
    const live = new Set((await indexedDB.databases()).map(d => d.name).filter(n => n && n.startsWith(prefix)).map(n => n.slice(prefix.length)));
    for (const id of Object.keys(seen)) if (!live.has(id)) delete seen[id];
    for (const id of live) {
      if (id === state.view) continue;
      if (!seen[id]) { seen[id] = now; continue; }
      if (now - seen[id] < KEEP_MS) continue;
      await navigator.locks.request(showName(id), { ifAvailable: true }, async lock => {
        if (!lock) { seen[id] = now; return; }
        const latest = readSeen()[id]; if (latest && Date.now() - latest < KEEP_MS) { seen[id] = latest; return; }      // 그사이 다른 탭이 고쳐 쓴 시각
        await new Promise(done => { const q = indexedDB.deleteDatabase(showName(id)); q.onsuccess = q.onerror = q.onblocked = () => done(); });
        delete seen[id];
      });
    }
    try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch (_) {}
  })).catch(() => {});
  const openLibrary = () => open('robot_work_library', db => db.createObjectStore('works', { keyPath: 'id' }));
  async function inLibrary(mode, action) {
    const db = await openLibrary();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('works', mode);
        let result;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error || new Error('브라우저에 작업을 저장하지 못했어요'));
        action(tx.objectStore('works'), value => { result = value; });
      });
    } finally { db.close(); }
  }
  const read = id => inLibrary('readonly', (store, result) => {
    const req = store.get(id);
    req.onsuccess = () => result(req.result);
  });
  const list = () => inLibrary('readonly', (store, result) => {
    const records = [];
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const { id, name, updated } = cursor.value;
        records.push({ id, name, updated });
        cursor.continue();
      } else result(records.sort((a, b) => b.updated - a.updated));
    };
  });
  async function commit(draft, locked = false) {
    if (!locked) return withLock(draft.id, () => commit(draft, true));
    const next = await inLibrary('readwrite', (store, result) => {
      const req = store.get(draft.id);
      req.onsuccess = () => {
        const prior = req.result;
        if (prior && prior.rev > draft.rev) { result(null); return; }
        const record = { ...draft, rev: draft.rev + 1, updated: Date.now() };
        store.put(record);
        result(record);
      };
    });
    if (next) {
      try { revisions?.postMessage(next.id); } catch (_) {}
      try { localStorage.setItem(signalKey, next.id + ':' + next.rev); } catch (_) {}
    }
    return next;
  }
  function markFileSaved(id, rev) {
    return inLibrary('readwrite', store => {
      const request = store.get(id);
      request.onsuccess = () => {
        const current = request.result;
        if (current?.rev === rev) store.put({ ...current, dirty: false });
      };
    });
  }
  async function withLock(id, action) {
    let entered = false;
    try {
      if (navigator.locks) return await navigator.locks.request('robot-work-file-' + id, () => { entered = true; return action(); });
    } catch (error) { if (entered || !blocked(error)) throw error; }
    return action();
  }
  async function getShowDb() {
    if (memoryOnly) return null;
    try {
      const name = await ready;
      return name ? await openShowDb(name) : null;
    } catch (error) {
      if (!blocked(error)) throw error;
      memoryOnly = true;
      return null;
    }
  }
  function completeMigration() {
    if (!state.migrationPending || memoryOnly || !sessionAvailable) return;
    try {
      localStorage.setItem(migrationKey, '1');
      update({ migrationPending: false });
    } catch (_) {}
  }
  const WorkStorage = {
    workKey, legacy, sid, validId, update, values, storage, read, list, commit, markFileSaved, readShow, writeShow,
    blocked, withLock, getShowDb, completeMigration,
    get temporary() { return memoryOnly; },
    get canReload() { return sessionAvailable && !memoryOnly; },
    get active() { return state; },
    showInMemory,
    readTemporary: () => structuredClone(memoryShow),
    writeTemporary(data) { for (const name of stores) memoryShow[name] = structuredClone(data[name] || []); },
    getItem(key) { return Object.hasOwn(state.ls, key) ? state.ls[key] : null; },
    setItem(key, value) {
      value = String(value);
      if (this.getItem(key) === value) return;
      update({ ls: { ...state.ls, [key]: value } });
      if (workKey.test(key)) window.__markWorkDirty?.();
    },
    removeItem(key) {
      if (this.getItem(key) === null) return;
      const ls = { ...state.ls }; delete ls[key]; update({ ls });
      if (workKey.test(key)) window.__markWorkDirty?.();
    },
    async openShow() { return openShowDb(await ready); },
    onRevision(handler) {
      revisions?.addEventListener('message', event => handler(event.data));
      addEventListener('storage', event => {
        if (event.key === signalKey && event.newValue) handler(event.newValue.split(':')[0]);
      });
    }
  };
  window.WorkStorage = WorkStorage;
})();
