/* 내 작업 — 워드·엑셀처럼 «파일을 열고, 고치고, 저장» 한다.
   · 📂 열기 / 💾 저장(같은 파일에 덮어쓰기) / 다른 이름으로 저장 / 📄 새 작업
   · 저장 안 한 변경이 있으면 «● 저장 안 한 변경» 표시, 창을 닫으려 하면 경고
   · 파일 안: 보정 로봇 목록 · 공연 작업 · 내 코드 · 조립 진행 등 (음원은 선택)
   · 파일 모양: { format:'4leg-work', version:1, savedAt, ls:{키:값}, idb:{ 저장소:[{key,value}] } }  (음악 같은 Blob 은 base64)
   · 브라우저에 자동으로 쌓이는 작업은 «복구용 임시 보관함». 진짜 보관은 이 파일이다. */
(function () {
  'use strict';
  const FMT = '4leg-work', VER = 1, DBN = 'robot_show', DOCDB = 'robot_doc';
  const NAME = 'robot_doc_name', DIRTY = 'robot_doc_dirty', LAST = 'robot_backup_at';
  const SEAT_LOCAL = ['robot_gallery', 'robot_gallery_cid', 'robot_gallery_sent', 'robot_gallery_bag', 'robot_err_auto', 'fb_draft', 'fb_last'];
  const SEAT_SESSION = ['fb_draft', 'fb_sent'];
  /* 이 컴퓨터에서만 의미 있는 값 · 문서 상태 표시용 값은 파일에 넣지 않는다 */
  /* robot_err_auto · robot_gallery_* 는 작업 파일로 다른 학생에게 넘어가면 안 되는 이 컴퓨터 전용 값 */
  const APP = /^(robot_|show_|team_no|fb_)/;      // 우리 앱 키만 다룬다 — 같은 주소의 다른 앱 값은 담지도 지우지도 않는다
  const DENY = /^(robot_fw_|robot_slot_dev$|robot_slot_sent$|robot_start_ms$|robot_coach$|robot_dev$|robot_teacher$|robot_backup_at$|robot_doc_|robot_tut_|fb_draft$|fb_last$|robot_err_auto$|robot_gallery(?:_|$)|robot_cal_dev$|robot_pouch_win$|show_tl_height$|show_phys_on$|show_terms_seen$)/;      // 갤러리 연결·후기 초안·보낸 글 · 기기·화면 상태는 작업 파일에 넣지 않는다 (공통검토 #126)
  const ownKey = k => APP.test(k) && !DENY.test(k);
  /* 사용자가 «작업» 으로 만든 값 — 이 값이 바뀌면 «저장 안 한 변경» 으로 본다 (화면 모양·접기 같은 것은 제외) */
  const WORKKEY = /^(robot_cal_(saved|working|base|done)$|robot_slot_code$|robot_assembly_v3$|show_delay$|show_robot_offset_ms$|show_team$|team_no$|robot_lvl_|robot_code_draft$|robot_code_delay$|robot_pouch$|robot_first_motion_hint$)/;      /* robot_pouch: 👝 코드 주머니 */
  const $ = id => document.getElementById(id);
  const t0 = Date.now(); let applying = false, userEdited = false, leavingSeat = false;
  /* 처음 5초는 앱이 스스로 하는 복원·저장이라 무시하지만, 그 사이 사용자가 직접 고친 것(진짜 키보드·입력 이벤트)은 변경으로 본다 (2026-12-03) */
  ['input', 'change'].forEach(ev => addEventListener(ev, e => { if (e.isTrusted) userEdited = true; }, true));
  /* 단추로 코드를 바꾸는 것(«복귀() 추가»·동작 예시 등)도 사용자의 편집이다. 다만 탭 바꾸기·이 상자(열기·저장) 단추는 앱이 스스로 값을 맞추는 것이라 빼 둔다 */
  addEventListener('click', e => { if (!e.isTrusted) return; const b = e.target && e.target.closest && e.target.closest('button,[role="button"],input,select,a'); if (b && !b.closest('#modeTabs,#wkBox')) userEdited = true; }, true);
  const say = t => { const n = $('wkNote'); if (n) { n.textContent = t; n.title = ''; n.classList.remove('wkWarn'); } try { if (typeof toast === 'function') toast(String(t).replace(/<[^>]*>/g, '')); } catch (e) { } };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem;
  const lsSetRaw = (k, v) => { try { _set.call(localStorage, k, v); } catch (e) { } };

  /* ---------- 저장 안 한 변경 표시 ---------- */
  const isDirty = () => lsGet(DIRTY) === '1';
  const NUDGE = '⚠ 아직 파일로 저장 안 했어요 — 끝나기 전에 «💾 저장»';      // 길던 안내를 한 줄로 — 자세한 설명은 마우스를 올리면 (공통검토 #68)
  const NUDGE_TIP = '지금 작업은 이 브라우저에만 저장돼 있어요 (새로고침은 괜찮아요). 브라우저를 바꾸거나 기록을 지우면 사라지니, 끝나기 전에 «💾 저장» 으로 파일을 만들어 두세요.';
  function nudge() { const n = $('wkNote'); if (n && !n.textContent && !lsGet(NAME)) { n.textContent = NUDGE; n.title = NUDGE_TIP; n.classList.add('wkWarn'); } }
  function markDirty() { if (applying || (Date.now() - t0 < 5000 && !userEdited)) return; if (!isDirty()) { lsSetRaw(DIRTY, '1'); } paintDoc(); nudge(); }      // 페이지를 읽는 처음 5초는 앱이 스스로 하는 저장이라 무시
  window.__markWorkDirty = markDirty;      // 공연 편집처럼 «조금 뒤에» 저장하는 곳이, 편집한 그 순간 표시를 올리도록 (공통검토 #4)
  Storage.prototype.setItem = function (k, v) { if (this === localStorage && WORKKEY.test(k) && this.getItem(k) !== String(v)) markDirty(); return _set.apply(this, arguments); };
  Storage.prototype.removeItem = function (k) { if (this === localStorage && WORKKEY.test(k) && this.getItem(k) != null) markDirty(); return _rem.apply(this, arguments); };
  ['put', 'add', 'delete', 'clear'].forEach(m => { const o = IDBObjectStore.prototype[m]; IDBObjectStore.prototype[m] = function () { try { if (this.transaction && this.transaction.db && this.transaction.db.name === DBN) markDirty(); } catch (e) { } return o.apply(this, arguments); }; });
  addEventListener('beforeunload', e => { if (!leavingSeat && isDirty()) { e.preventDefault(); e.returnValue = ''; return ''; } });

  /* ---------- 브라우저 DB (공연 탭이 쓰는 것과 같은 모양) ---------- */
  const openDb = () => new Promise((ok, no) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'name' }); if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const blobToB64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = () => no(f.error); f.readAsDataURL(b); });
  async function enc(v) {
    if (v instanceof Blob) return { __blob: true, type: v.type || '', data: await blobToB64(v) };
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await enc(x)); return a; }
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = await enc(v[k]); return o; }
    return v;
  }
  function dec(v) {
    if (v && v.__blob) { const bin = atob(v.data || ''), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: v.type || '' }); }
    if (Array.isArray(v)) return v.map(dec);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = dec(v[k]); return o; }
    return v;
  }
  function readStore(db, name) {
    return new Promise((ok, no) => {
      const out = [], tx = db.transaction(name, 'readonly'), c = tx.objectStore(name).openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { out.push({ key: cur.key, value: cur.value }); cur.continue(); } };
      tx.oncomplete = () => ok(out); tx.onerror = () => no(tx.error);
    });
  }

  /* ---------- 문서 파일 손잡이(같은 파일에 덮어쓰기용) — 크롬·엣지 ---------- */
  const openDocDb = () => new Promise((ok, no) => { const r = indexedDB.open(DOCDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function putHandle(h) { try { const db = await openDocDb(); await new Promise(ok => { const tx = db.transaction('h', 'readwrite'); if (h) tx.objectStore('h').put(h, 'cur'); else tx.objectStore('h').delete('cur'); tx.oncomplete = ok; tx.onerror = ok; }); db.close(); } catch (e) { } }
  async function getHandle() { try { const db = await openDocDb(), h = await new Promise(ok => { const r = db.transaction('h', 'readonly').objectStore('h').get('cur'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); db.close(); return h || null; } catch (e) { return null; } }

  /* ---------- 모으기 / 적용하기 ---------- */
  async function collect(includeAudio = false) {
    try { if (typeof window.__flushDraft === 'function') window.__flushDraft(); } catch (e) { }      // 코딩창 초안을 먼저 저장해 둔다
    try { window.__flushPouch && window.__flushPouch(); } catch (e) { }      // 코드 주머니에서 방금 고친 카드 코드도 먼저 저장해 둔다
    const warn = [];      // 빠진 것이 있으면 «저장 성공» 으로 처리하지 않는다 (공통검토 #5)
    try { if (typeof window.__flushShow === 'function') await window.__flushShow({ includeAudio }); } catch (e) { warn.push('방금 고친 공연 내용(자동 저장 실패)'); }
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ownKey(k)) ls[k] = localStorage.getItem(k); }
    const idb = {};
    try {
      const db = await openDb();
      const names = Array.from(db.objectStoreNames), raw = {};
      for (const name of names) raw[name] = name === 'audio' && !includeAudio ? [] : await readStore(db, name);
      db.close();
      let keepAudio = null;
      if (raw.projects && raw.audio) {
        const existing = new Set(raw.audio.map(r => r.key));
        keepAudio = new Set();
        for (const r of raw.projects) {
          const s = r.value && r.value.state || {};
          if (s.audioKey && existing.has(s.audioKey)) keepAudio.add(s.audioKey);
          else if (s.songName && existing.has(s.songName)) keepAudio.add(s.songName);
        }
      }
      for (const name of names) {
        idb[name] = [];
        for (const r of raw[name]) {
          if (name === 'audio' && keepAudio && !keepAudio.has(r.key)) continue;
          let value = r.value;
          if (name === 'projects' && value && value.state && value.state.songName && !includeAudio) {
            value = { ...value, state: { ...value.state, audioOmitted: true } };
          }
          idb[name].push({ key: r.key, value: await enc(value) });
        }
      }
    } catch (e) { warn.push('공연 작업·음악(브라우저 저장소를 읽지 못함)'); }      // 이 브라우저에서 DB 를 못 쓰면 DB 부분은 빈 채로 — 대신 알린다
    const out = { format: FMT, version: VER, savedAt: new Date().toISOString(), ls, idb };
    Object.defineProperty(out, '_warn', { value: warn, enumerable: false });      // 파일(JSON)에는 들어가지 않는다
    return out;
  }
  const summary = d => {
    const ls = d.ls || {}, p = (d.idb && d.idb.projects) || [], a = (d.idb && d.idb.audio) || [];
    let cals = 0; try { cals = Object.keys(JSON.parse(ls.robot_cal_saved || '{}')).length; } catch (e) { }
    return { 보정저장: cals, 초안: ls.robot_code_draft && ls.robot_code_draft.trim() ? 1 : 0, 코드칸: ls.robot_slot_code ? 1 : 0, 공연작업: p.length, 음악: a.length, 주머니: (() => { try { return JSON.parse(ls.robot_pouch || '[]').length; } catch (e) { return 0; } })(), 설정: Object.keys(ls).length };
  };
  const fmtSum = s => '보정 저장 ' + s.보정저장 + '개 · 공연 작업 ' + s.공연작업 + '개 · 음악 ' + s.음악 + '개 · 코딩 초안 ' + (s.초안 ? '있음' : '없음') + ' · 로봇 코드 칸 ' + (s.코드칸 ? '있음' : '없음') + (s.주머니 ? ' · 코드 주머니 ' + s.주머니 + '개' : '');      /* 주머니도 요약에 (공통검토 #150) */      // 초안만 쓴 학생이 «내 코드 칸 없음» 을 저장 실패로 읽었다 (공통검토 #66)
  function check(d) {
    if (!d || d.format !== FMT) throw new Error('이 파일은 «내 작업» 파일이 아니에요');
    if (!(d.version <= VER)) throw new Error('더 새로운 버전에서 만든 파일이에요. 사이트를 새로 고친 뒤 다시 해 보세요');
    if (!d.ls || typeof d.ls !== 'object') throw new Error('파일 안에 저장된 작업이 없어요');
  }
  async function applyData(d) {
    const before = new Map();
    let changed = false, db;
    function replaceLocal(entries) {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (ownKey(key)) _rem.call(localStorage, key);
      }
      for (const [key, value] of entries) {
        if (ownKey(key)) _set.call(localStorage, key, value);
      }
    }
    applying = true;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (ownKey(key)) before.set(key, localStorage.getItem(key));
      }
      const entries = Object.entries(d.ls);
      if (d.idb && typeof d.idb === 'object') {
        db = await openDb();
        const names = Array.from(db.objectStoreNames);
        const incoming = names.map(name => (Array.isArray(d.idb[name]) ? d.idb[name] : [])
          .map(row => ({ key: row.key, value: dec(row.value) })));
        // 두 저장소의 원래 값은 트랜잭션이 보관한다. 중단하면 공연과 음악이 함께 복원된다.
        await new Promise((ok, no) => {
          const tx = db.transaction(names, 'readwrite');
          tx.oncomplete = ok;
          tx.onabort = () => no(tx.error || new Error());
          function writeIncoming() {
            try {
              names.forEach((name, i) => {
                const store = tx.objectStore(name);
                store.clear();
                for (const row of incoming[i]) {
                  if (store.keyPath == null) store.put(row.value, row.key);
                  else store.put(row.value);
                }
              });
              changed = true;
              replaceLocal(entries);
            } catch (_) { tx.abort(); }
          }
          const audio = incoming[names.indexOf('audio')], projects = incoming[names.indexOf('projects')] || [];
          const present = new Set((audio || []).map(row => row.key));
          const keys = [...new Set(projects.map(row => row.value && row.value.state)
             .filter(state => state?.audioOmitted)
            .map(state => state.audioKey || state.songName)
            .filter(key => typeof key === 'string' && key && !present.has(key)))];
          if (!audio || !keys.length) { writeIncoming(); return; }
          let left = keys.length;
          for (const key of keys) {
            const read = tx.objectStore('audio').get(key);
            read.onerror = () => tx.abort();
            read.onsuccess = () => {
              if (read.result instanceof Blob) audio.push({ key, value: read.result });
              if (!--left) writeIncoming();
            };
          }
        });
      } else {
        changed = true;
        replaceLocal(entries);
      }
    } catch (_) {
      if (changed) replaceLocal(before);
      throw new Error('파일을 열지 못했어요 — 저장 공간이 부족해요. 원래 작업은 그대로예요');
    } finally {
      if (db) db.close();
      applying = false;
    }
  }
  async function hasWork() {
    try { if (['robot_cal_saved', 'robot_slot_code', 'robot_cal_working', 'robot_code_draft', 'robot_pouch'].some(k => (lsGet(k) || '').length > 5)) return true; } catch (e) { }
    try { const db = await openDb(), n = await new Promise(ok => { const r = db.transaction('projects', 'readonly').objectStore('projects').count(); r.onsuccess = () => ok(r.result); r.onerror = () => ok(0); }); db.close(); return n > 0; } catch (e) { return false; }
  }

  /* ---------- 화면 표시 ---------- */
  function paintDoc() {
    const nm = $('wkName'), st = $('wkState'); if (!nm || !st) return;
    const name = lsGet(NAME), dirty = isDirty();
    nm.textContent = name || '이름 없는 작업';
    st.className = dirty ? 'wkDirty' : (name ? 'wkOk' : '');
    st.textContent = dirty ? '● 저장 안 한 변경이 있어요' : (name ? '✓ 저장 완료' : '아직 파일로 저장하지 않았어요');
  }
  const sizeText = b => b / 1048576 < 1 ? Math.max(1, Math.round(b / 1024)) + 'KB' : (b / 1048576).toFixed(1) + 'MB';
  const stamp = () => { const dt = new Date(), p2 = n => String(n).padStart(2, '0'); return dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()); };
  const pickerTypes = [{ description: '내 작업 파일', accept: { 'application/json': ['.json'] } }];

  /* ---------- 저장 ---------- */
  /* 이 탭이 연 파일 이름 — 다른 탭에서 다른 파일을 열면(작업 보관함은 브라우저 하나에 하나라 같이 바뀐다) 이 탭의 «💾 저장» 이 그 파일을 경고 없이 덮어썼다 (공통검토 #133) */
  let tabDoc = lsGet(NAME) || '';
  const otherTab = () => (lsGet(NAME) || '') !== tabDoc;
  addEventListener('storage', e => { if (e.key === NAME && (e.newValue || '') !== tabDoc) { const n = $('wkNote'); if (n) { n.textContent = '⚠ 다른 탭에서 다른 작업을 열었어요 — 이 탭은 새로고침(F5)해 주세요'; n.title = '작업은 브라우저 하나에 하나만 열려요. 이 탭에서 저장하면 다른 탭에서 연 파일을 덮어쓸 수 있어요.'; n.classList.add('wkWarn'); } } });
  async function saveDoc(asNew, includeAudio = false) {
    if (otherTab()) {
      if (!confirm('⚠ 다른 탭에서 다른 작업(«' + (lsGet(NAME) || '새 작업') + '»)을 열었어요.\n이 탭은 예전 화면이라 그대로 저장하면 그 파일을 덮어써요.\n\n[취소] 를 누르고 이 탭을 새로고침(F5)하기를 권해요.\n그래도 «다른 이름으로» 저장할까요?')) { const e = new Error('다른 탭'); e.kept = true; throw e; }
      asNew = true;
    }
    const d = await collect(includeAudio), blob = new Blob([JSON.stringify(d)], { type: 'application/json' }), warn = d._warn || [];
    let name = lsGet(NAME) || ('내작업_' + stamp() + '.json');
    let h = window.showSaveFilePicker && !asNew ? await getHandle() : null;
    let copy = false, downloaded = false;
    if (h || (window.showSaveFilePicker && asNew)) {
      /* 빠진 것이 있으면 열어 둔 (정상) 파일에 덮어쓰지 않는다 — 덮어쓴 뒤에야 알려서 마지막 정상본을 잃을 수 있었다 (공통검토 #28) */
      if (h && warn.length) {
        if (!confirm('⚠ 다음을 담지 못했어요: ' + warn.join(' · ') + ' — 다른 이름으로 «불완전한 사본» 을 저장할까요?\n(취소 = 저장 안 함 · «' + (h.name || name) + '» 파일은 그대로예요. 잠시 뒤 다시 «💾 저장»)')) { const e = new Error('취소'); e.name = 'AbortError'; e.kept = true; throw e; }
        h = null; copy = true; name = name.replace(/(\.json)?$/i, '_일부빠짐.json');
      }
      if (h) {      // 이미 열어 둔 파일이면 같은 파일에 덮어쓴다 (크롬이 허락을 다시 물을 수 있다)
        try { let p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted') p = await h.requestPermission({ mode: 'readwrite' }); if (p !== 'granted') h = null; } catch (e) { h = null; }
      }
      try {
        if (!h) h = await showSaveFilePicker({ suggestedName: name, types: pickerTypes });
        const w = await h.createWritable(); await w.write(blob); await w.close(); name = h.name;
      } catch (error) {
        // 브라우저가 파일 선택기 접근을 막으면 같은 작업 파일을 내려받는다.
        if (!error || !['SecurityError', 'NotAllowedError', 'NotSupportedError'].includes(error.name)) throw error;
        h = null;
      }
    }
    if (!h) {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      downloaded = true;
    }
    if (copy) return { name, bytes: blob.size, summary: summary(d), data: d, warn, copy, downloaded };
    if (window.showSaveFilePicker) await putHandle(h);
    lsSetRaw(NAME, name); tabDoc = name; if (!warn.length) { lsSetRaw(DIRTY, '0'); lsSetRaw(LAST, String(Date.now())); } paintDoc();      // 빠진 것이 있으면 «저장 안 한 변경» 을 그대로 둔다
    return { name, bytes: blob.size, summary: summary(d), data: d, warn, downloaded };
  }
  async function onSave(asNew) {
    const b = $('wkSave'), as = $('wkSaveAs'), audio = $('wkAudio'); if (b.disabled) return;
    b.disabled = as.disabled = audio.disabled = true;
    try {
      const r = await saveDoc(asNew, audio.checked);
      if (r.copy) { say('⚠ 기존 파일은 그대로 두고 «' + r.name + '» 에 불완전한 사본을 저장했어요 (빠진 것: ' + r.warn.join(' · ') + ') — 잠시 뒤 다시 «💾 저장» 을 눌러 주세요'); const n = $('wkNote'); if (n) n.classList.add('wkWarn'); }
      else if (r.warn.length) { say('⚠ «' + r.name + '» 에 저장했지만 빠진 것이 있어요: ' + r.warn.join(' · ') + ' — 잠시 뒤 다시 «💾 저장» 을 눌러 주세요'); const n = $('wkNote'); if (n) n.classList.add('wkWarn'); }
      else say('✅ 저장 완료 · «' + r.name + '» ' + (r.downloaded ? '다운로드를 시작했어요' : '파일로 저장했어요') + ' (' + sizeText(r.bytes) + ') — ' + fmtSum(r.summary));
    }
    catch (e) { if (e && e.kept) say('저장하지 않았어요 — 기존 파일은 그대로예요. 잠시 뒤 다시 «💾 저장» 을 눌러 주세요'); else if (e && e.name === 'AbortError') say('저장을 취소했어요'); else say('⚠ 저장하지 못했어요: ' + (e && e.message || e)); }
    finally { b.disabled = as.disabled = audio.disabled = false; }
  }

  /* ---------- 열기 ---------- */
  async function importText(text, opt) {
    let d; try { d = JSON.parse(text); } catch (e) { throw new Error('파일을 읽을 수 없어요 (내 작업 파일이 맞는지 확인해 주세요)'); }
    check(d);
    const s = summary(d), when = d.savedAt ? new Date(d.savedAt).toLocaleString('ko-KR') : '';
    if (!(opt && opt.skipConfirm) && !confirm('이 파일을 열까요? (저장한 때: ' + when + ')\n' + fmtSum(s) + '\n⚠ 지금 이 브라우저의 작업이 파일 내용으로 바뀌어요')) return { cancelled: true };
    await applyData(d);
    return { ok: true, summary: s };
  }
  async function askLeave() {      // 열기·새 작업 전에: 지금 작업이 사라져도 되는지
    if (isDirty()) return confirm('저장하지 않은 변경이 있어요 — 이대로 하면 사라져요. 계속할까요?\n(취소하고 먼저 «💾 저장» 을 누를 수 있어요)');
    if (!lsGet(NAME) && await hasWork()) return confirm('파일로 저장한 적 없는 작업이 있어요 — 이대로 하면 사라져요. 계속할까요?\n(취소하고 먼저 «💾 저장» 을 누를 수 있어요)');
    return true;
  }
  let replacingWork = false;
  async function loadFile(f, handle) {
    try {
      if (!(await askLeave())) { say('취소했어요'); return; }
      try { if (window.__holdShow) await window.__holdShow(); } catch (e) { }      // 공연 자동 저장을 먼저 멈춘다 (공통검토 #30)
      replacingWork = true;
      const r = await importText(await f.text(), { skipConfirm: true });
      lsSetRaw(NAME, f.name); lsSetRaw(DIRTY, '0'); lsSetRaw(LAST, String(Date.now())); await putHandle(handle || null);
      say('✅ «' + f.name + '» 을 열었어요 — ' + fmtSum(r.summary) + ' · 잠시 뒤 화면을 새로 고쳐요');
      setTimeout(() => location.reload(), 1200);
    } catch (e) { replacingWork = false; try { if (window.__releaseShow) window.__releaseShow(); } catch (_) { } say('⚠ ' + (e && e.message || e)); }      // 잘못된 파일이면 멈췄던 공연 자동 저장을 다시 켠다 (공통검토 #98)
  }
  async function onOpen() {
    if (window.showOpenFilePicker) {
      try { const [h] = await showOpenFilePicker({ types: pickerTypes }); await loadFile(await h.getFile(), h); }
      catch (e) {
        if (['SecurityError', 'NotAllowedError', 'NotSupportedError'].includes(e?.name)) $('wkFile').click();
        else if (e?.name !== 'AbortError') say('⚠ ' + (e && e.message || e));
      }
    } else $('wkFile').click();
  }
  async function onNew() {
    if (!(await askLeave())) return;
    if (!confirm('새 작업을 시작할까요? 보정 로봇 목록·공연·내 코드가 모두 지워져요.\n(저장해 둔 파일은 그대로예요)')) return;
    try { if (window.__holdShow) await window.__holdShow(); } catch (e) { }      // 공연 자동 저장을 먼저 멈춘다 (공통검토 #30)
    replacingWork = true;
    try { await applyData({ ls: {}, idb: { projects: [], audio: [] } }); }
    catch (e) { replacingWork = false; try { if (window.__releaseShow) window.__releaseShow(); } catch (_) { } say('⚠ 새 작업을 시작하지 못했어요 — 새로고침(F5) 뒤 다시 눌러요 (' + (e && e.message || e) + ')'); return; }      // 실패하면 자동 저장이 멈춘 채 남았다 (공통검토 #104)
    _rem.call(localStorage, NAME); lsSetRaw(DIRTY, '0'); await putHandle(null);
    say('새 작업을 시작해요 — 잠시 뒤 화면을 새로 고쳐요'); setTimeout(() => location.reload(), 900);
  }

  function leaveSeat() {
    if (!confirm('이 PC의 반 연결·보낸 기록·오류 자동 전송 설정·후기 초안을 지우고 화면을 다시 열까요?')) return;
    try {
      SEAT_LOCAL.forEach(key => _rem.call(localStorage, key));
      SEAT_SESSION.forEach(key => sessionStorage.removeItem(key));
    } catch (_) {
      say('⚠ 이 PC의 기록을 끝까지 정리하지 못했어요. 다시 시도해 주세요.');
      return;
    }
    leavingSeat = true;
    location.reload();
  }

  /* ---------- 화면 ---------- */
  function init() {
    const tabs = $('modeTabs'); if (!tabs || $('wkSave')) return;
    const st = document.createElement('style');
    st.textContent = '#wkBox{margin:2px 0 8px;padding:6px 8px;border:1px solid #2f3b5c;border-radius:8px;background:#141b2e}#wkBox .wkTitle{font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline;margin-bottom:5px}#wkName{font-weight:700;word-break:break-all}#wkState{font-size:11.5px;color:#9fb0d4}#wkState.wkDirty{color:#ffd37a}#wkState.wkOk{color:#8fd19e}#wkBox .wkBtns{display:flex;gap:6px}#wkBox .wkBtns button{flex:1;padding:6px 4px;font-size:12.5px;cursor:pointer}#wkBox .wkSub{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:3px}#wkBox .wkSub button{margin:0;font-size:11.5px}#wkBox .wkAudio{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;margin-top:4px}#wkNote{font-size:11.5px;color:#9fb0d4;margin-top:4px;line-height:1.4}';
    document.head.appendChild(st);
    const box = document.createElement('div'); box.id = 'wkBox';
    box.innerHTML = '<div class="wkTitle"><span>📄</span><span id="wkName"></span><span id="wkState"></span></div>'
      + '<div class="wkBtns"><button id="wkOpen" type="button" title="저장해 둔 «내 작업» 파일을 열어요 — 다음에 이어 쓸 때, 다른 컴퓨터에서 쓸 때">📂 열기</button><button id="wkSave" type="button" title="내 작업을 파일로 저장해요 (Ctrl+S). 브라우저는 기록을 잊어버릴 수 있어서, 끝나기 전에 꼭 눌러요. 열어 둔 파일이 있으면 같은 파일에 덮어써요">💾 저장</button></div>'
      + '<div class="wkSub"><button id="wkSaveAs" class="sbLink" type="button" title="다른 이름이나 다른 위치에 저장해요">다른 이름으로 저장</button><button id="wkNew" class="sbLink" type="button" title="이 브라우저의 작업을 지우고 새로 시작해요">📄 새 작업</button></div>'
      + '<label class="wkAudio"><input id="wkAudio" type="checkbox"> 음원도 함께 저장</label>'
      + '<div id="wkNote" role="status"></div><input id="wkFile" type="file" accept=".json,application/json" hidden>';
    tabs.after(box);
    const seat = document.createElement('button');
    seat.id = 'wkSeat'; seat.type = 'button'; seat.className = 'sbLink'; seat.textContent = '🧹 자리 비우기';
    box.querySelector('.wkSub').append(seat); seat.onclick = leaveSeat;
    $('wkSave').onclick = () => onSave(false); $('wkSaveAs').onclick = () => onSave(true); $('wkOpen').onclick = onOpen; $('wkNew').onclick = onNew;
    $('wkFile').onchange = ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (f) loadFile(f, null); };
    addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 's') { e.preventDefault(); onSave(false); } });
    paintDoc();
    if (!lsGet(NAME)) hasWork().then(h => { if (h) nudge(); });
  }
  window.WorkBackup = { collect, saveDoc, importText, summary, isDirty, markDirty, replacing: () => replacingWork, includesAudio: () => !!$('wkAudio')?.checked };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
