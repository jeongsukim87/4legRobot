/* A tab edits its own workspace. Published revisions live in the browser's work library. */
(() => {
  'use strict';
  const tabKey = 'robot_doc_workspace_v2', migrationKey = 'robot_doc_workspace_migrated';
  const signalKey = 'robot_doc_revision_signal';
  const revisions = typeof BroadcastChannel === 'function' ? new BroadcastChannel(signalKey) : null;
  const workKey = /^(robot_cal_(saved|working|base|done(?::.*)?)$|robot_slot_code$|robot_assembly_v3$|robot_ctrl_step$|show_delay$|show_robot_offset_ms$|show_team$|team_no$|robot_lvl_|robot_code_draft$|robot_code_delay$|robot_pouch$|robot_first_motion_hint$)/;
  const viewKey = /^(robot_color|robot_speed|robot_lineSee|robot_mode|robot_sw|robot_phHide|robot_phDetail|robot_slot_card_pos|robot_slot_card_min)$/;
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
  let state;
  try { state = JSON.parse(sessionStorage.getItem(tabKey)); } catch (_) {}
  const legacy = !state && (() => { try { return !localStorage.getItem(migrationKey); } catch (_) { return false; } })();
  if (!state || !validId(state.id) || !validId(state.view)) {
    state = { id: sid(), view: sid(), rev: 0, name: '', dirty: false, ls: {} };
    if (legacy) {
      try {
        state.ls = values(Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)])));
        state.name = localStorage.getItem('robot_doc_name') || '';
        state.dirty = localStorage.getItem('robot_doc_dirty') === '1';
      } catch (_) {}
    }
  }
  function update(fields) {
    const next = { ...state, ...fields };
    sessionStorage.setItem(tabKey, JSON.stringify(next));
    state = next;
  }
  const storage = key => scoped(key) ? WorkStorage : localStorage;
  const showName = id => 'robot_show_workspace_' + id;
  // A duplicated tab inherits sessionStorage. Claim a workspace before opening its audio/project DB.
  function claim(view) {
    if (!navigator.locks) return Promise.resolve(false);
    return new Promise(resolve => {
      navigator.locks.request(showName(view), { ifAvailable: true }, lock => {
        resolve(Boolean(lock));
        if (lock) return new Promise(release => addEventListener('pagehide', event => {
          if (!event.persisted) release();
        }));
      }).catch(() => resolve(false));
    });
  }
  const ready = (async () => {
    const previous = state.view;
    const sameView = await claim(previous);
    if (!sameView) {
      const fresh = sid();
      await claim(fresh);
      update({ view: fresh });
    } else update({});
    const target = showName(state.view);
    if (legacy || !sameView) {
      const source = await openShowDb(legacy ? 'robot_show' : showName(previous));
      try {
        const data = await readShow(source);
        const db = await openShowDb(target);
        try { await writeShow(db, data); } finally { db.close(); }
      } finally { source.close(); }
    }
    if (legacy) localStorage.setItem(migrationKey, '1');
    return target;
  })();
  ready.catch(() => {});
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
  async function commit(draft) {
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
  const WorkStorage = {
    workKey, legacy, sid, validId, update, values, storage, read, list, commit, markFileSaved, readShow, writeShow,
    get active() { return state; },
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
