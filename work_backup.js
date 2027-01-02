/* Open and export portable work files, and keep recoverable browser revisions. */
(() => {
  'use strict';
  const W = window.WorkStorage;
  const FMT = '4leg-work', VER = 2, DOCDB = 'robot_doc';
  const SEAT_LOCAL = ['robot_known_v1', 'robot_cal_dev', 'robot_cal_recent_usb_v1', 'robot_gallery', 'robot_gallery_cid', 'robot_gallery_sent', 'robot_gallery_total', 'robot_gallery_bag', 'robot_err_auto', 'fb_draft', 'fb_last'];
  const SEAT_SESSION = ['fb_draft', 'fb_sent', 'robot_seat_ok', 'coopVia'];
  const $ = id => document.getElementById(id);
  const initialTime = Date.now();
  let userEdited = false, replacing = false, leavingSeat = false, busy = false, conflict = false;
  let edit = 0, publishedEdit = -1, pending = 0, queue = Promise.resolve();
  for (const type of ['input', 'change', 'click']) addEventListener(type, event => {
    if (event.isTrusted && (!event.target.closest?.('#modeTabs,#libTab,#designPanel,#wkBox') || event.target.closest?.('#animalD,#memoD,#shelfBox,[data-dz="clear"]'))) userEdited = true;
  }, true);
  function say(message) {
    const node = $('wkNote');
    if (node) node.textContent = message;
  }
  function paint() {
    const name = $('wkName'), state = $('wkState'), bar = $('wkConflict');
    if (!name) return;
    const work = W.active;
    name.textContent = work.name || '이름 없는 작업';
    state.className = work.dirty ? 'wkDirty' : (work.name ? 'wkOk' : '');
    state.textContent = work.dirty ? '● 파일로 저장 안 한 변경' : (work.name ? '✓ 저장 완료' : '아직 파일로 저장하지 않았어요');
    $('wkSave').classList.toggle('wkNeedSave', Boolean(work.dirty));
    bar.hidden = !conflict;
    for (const key of ['wkSave', 'wkSaveAs', 'wkAudio', 'wkLatest', 'wkCopy', 'wkOpen', 'wkNew', 'wkSeat']) {
      $(key).disabled = busy || window.RobotUI?.flashing?.() || (conflict && (key === 'wkSave' || key === 'wkSaveAs'));
    }
  }
  function markDirty() {
    if (replacing || (Date.now() - initialTime < 5000 && !userEdited)) return;
    edit++;
    if (!W.active.dirty || !W.active.needsCommit) W.update({ dirty: true, needsCommit: true });
    schedule();
    paint();
  }
  window.__markWorkDirty = markDirty;
  const hasDesign = () => {
    const D = window.DesignTab;
    if (!D) return false;
    if (D.custom?.()) return true;
    const d = D.peek?.()?.d;
    return Boolean(d?.memo || d?.animal || $('animalD')?.value.trim() || $('memoD')?.value.trim());
  };
  setTimeout(() => {      // 설계를 작업에 함께 담기 전에 만들어 둔 다리도 한 번은 작업에 담는다
    try {
      if (localStorage.getItem('design_in_work')) return;
      localStorage.setItem('design_in_work', '1');
      if (hasDesign()) markDirty();
    } catch (_) {}
  }, 7000);
  function schedule() {
    clearTimeout(pending);
    if (!replacing && !conflict) pending = setTimeout(autoSave, 850);
  }
  function serialized(action) {
    const result = queue.then(action);
    queue = result.catch(() => {});
    return result;
  }
  function autoSave() {
    clearTimeout(pending);
    pending = 0;
    if (replacing || conflict || busy || edit === publishedEdit) return;
    serialized(async () => {
      if (replacing || conflict || busy || edit === publishedEdit) return;
      const snapshot = await capture();
      if (snapshot.edit !== edit) { schedule(); return; }
      if (snapshot.warn.length) throw new Error('작업 일부를 읽지 못했어요');
      if (edit === 0 && !snapshot.draft.name && !Object.keys(snapshot.draft.ls).length && !snapshot.draft.idb?.projects.length) { W.completeMigration(); return; }
      const record = await publish(snapshot);
      if (record) W.completeMigration();
    }).catch(() => say('브라우저에 자동 저장하지 못했어요. «저장»으로 작업 파일을 받아 두세요.'));
  }
  addEventListener('beforeunload', event => {
    if (!leavingSeat && !replacing && W.active.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pending) autoSave();
    else if (!document.hidden) syncConflict().catch(() => {});
  });

  /* Browser records use structured clones. Portable files encode audio as base64. */
  const blobToB64 = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  async function encode(value) {
    if (value instanceof Blob) return { __blob: true, type: value.type, data: await blobToB64(value) };
    if (Array.isArray(value)) return Promise.all(value.map(encode));
    if (value && typeof value === 'object') {
      return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, part]) => [key, await encode(part)])));
    }
    return value;
  }
  function decode(value) {
    if (value?.__blob === true) return new Blob([Uint8Array.from(atob(value.data || ''), char => char.charCodeAt(0))], { type: value.type || '' });
    if (Array.isArray(value)) return value.map(decode);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, decode(part)]));
    return value;
  }
  async function capture(includeAudio = true) {
    window.__flushDraft?.();
    window.__flushPouch?.();
    const generation = edit;
    const work = W.active;
    const warn = [];
    let live = null;
    try { await window.__flushShow?.({ includeAudio }); }
    catch (_) { live = await window.__liveShow?.().catch(() => null); if (!live) warn.push('공연 자동 저장'); }      // 저장 공간이 가득 차도 화면의 공연은 파일에 담는다
    let idb;
    try {
      const db = await W.getShowDb();
      try { idb = db ? await W.readShow(db) : W.readTemporary(); } finally { db?.close(); }
    } catch (_) {
      warn.push('공연 작업·음악');
    }
    if (live && idb) {
      const swap = (rows, row) => [...rows.filter(old => old.key !== row.key), row];
      idb = { projects: swap(idb.projects, live.row), audio: live.audio ? swap(idb.audio, live.audio) : idb.audio };
    }
    /* 설계 탭의 다리와 미션 완료 기록도 작업에 함께 담는다 (2026-12-25) */
    const extra = { missions: window.MissionCard?.snapshot ? window.MissionCard.snapshot() : Object.fromEntries((window.MissionCard?.keys || []).map(key => [key, localStorage.getItem(key)]).filter(row => row[1])) };
    if (window.DesignTab?.pack) {
      try { extra.design = await window.DesignTab.pack(); } catch (_) { warn.push('설계'); }
    }
    return { edit: generation, draft: { ...extra, id: work.id, rev: work.rev, name: work.name, dirty: work.dirty, ls: { ...work.ls, ...window.__unsavedWork }, idb }, warn };
  }
  async function captureCurrent(includeAudio = true) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const snapshot = await capture(includeAudio);
      if (snapshot.edit === edit) return snapshot;
    }
    throw new Error('편집을 마친 뒤 다시 저장해 주세요');
  }
  async function makeFile(draft, includeAudio) {
    const projects = draft.idb?.projects || [], audio = draft.idb?.audio || [];
    const keys = new Set(projects.map(row => row.value?.state?.audioKey || row.value?.state?.songName));
    const selected = includeAudio ? audio.filter(row => keys.has(row.key)) : [];
    const stored = new Set(selected.map(row => row.key));
    const list = projects.map(row => {
      const value = row.value, state = value?.state;
      if (!state?.songName) return row;
      const audioOmitted = !stored.has(state.audioKey || state.songName);
      if (!audioOmitted && !state.audioOmitted) return row;
      return { ...row, value: { ...value, state: { ...state, audioOmitted } } };
    });
    const design = draft.design && DesignShelf.toFile(draft.design);
    return {
      format: FMT, version: design?.meshes ? VER : 1, workId: draft.id, revision: draft.rev, savedAt: new Date().toISOString(), ls: draft.ls,
      idb: await encode({ projects: list, audio: selected }), design, missions: draft.missions
    };
  }
  async function collect(includeAudio = false) {
    const snapshot = await captureCurrent(includeAudio);
    const data = await makeFile(snapshot.draft, includeAudio);
    Object.defineProperty(data, '_warn', { value: snapshot.warn });
    return data;
  }
  const cleanMissions = raw => raw && typeof raw === 'object' && !Array.isArray(raw)
    ? Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string')) : null;
  const summary = data => {
    const ls = data.ls, idb = data.idb || {};
    let cals = 0, pouch = 0;
    try { cals = Object.keys(JSON.parse(ls.robot_cal_saved || '{}')).length; } catch (_) {}
    try { pouch = JSON.parse(ls.robot_pouch || '[]').length; } catch (_) {}
    return { 보정저장: cals, 초안: ls.robot_code_draft?.trim() ? 1 : 0, 코드칸: ls.robot_slot_code ? 1 : 0, 공연작업: idb.projects?.length || 0, 음악: idb.audio?.length || 0, 주머니: pouch, 설정: Object.keys(ls).length, 설계: data.design ? (data.design.doc ? 1 : 0) + (data.design.shelf?.length || 0) : 0 };
  };
  const summaryText = s => '보정 ' + s.보정저장 + '개 · 공연 ' + s.공연작업 + '개 · 음악 ' + s.음악 + '개 · 코딩 초안 ' + (s.초안 ? '있음' : '없음') + ' · 코드 칸 ' + (s.코드칸 ? '있음' : '없음') + (s.주머니 ? ' · 주머니 ' + s.주머니 + '개' : '') + (s.설계 ? ' · 설계 ' + s.설계 + '개' : '');
  function parse(text) {
    let data;
    try { data = JSON.parse(text); } catch (_) { throw new Error('작업 파일을 읽을 수 없어요'); }
    if (data?.format !== FMT || !(data.version <= VER) || !data.ls || typeof data.ls !== 'object') {
      throw new Error('이 스튜디오에서 열 수 있는 작업 파일인지 확인해 주세요');
    }
    return data;
  }
  async function syncConflict() {
    const { id } = W.active;
    const record = await W.read(id).catch(error => { if (!W.blocked(error)) throw error; return null; });
    if (id !== W.active.id || replacing) return;
    conflict = Boolean(record && record.rev > W.active.rev);
    if (conflict) { clearTimeout(pending); pending = 0; }
    paint();
  }
  W.onRevision(id => { if (id === W.active.id) syncConflict().catch(() => {}); });
  async function publish(snapshot, fork = false, name, locked = false) {
    if (snapshot.warn.length) return null;
    const current = snapshot.draft;
    const draft = fork ? {
      ...current, id: W.sid(), rev: 0,
      name: name || (current.name ? current.name.replace(/(\.json)?$/i, '_사본.json') : '이름 없는 작업 사본.json')
    } : current;
    // 다른 반 작업을 다시 보관할 때도 처음 붙인 표시를 지킨다. 파일에는 넣지 않는다.
    const source = W.active.classTag || window.classLink?.();
    const classTag = source ? { ban: source.ban, url: source.url } : null;
    const revision = await W.commit({ ...draft, classTag }, locked);
    if (!revision) {
      conflict = true;
      paint();
      return null;
    }
    conflict = false;
    publishedEdit = snapshot.edit;
    W.update({ id: revision.id, rev: revision.rev, name: revision.name, classTag, needsCommit: snapshot.edit !== edit });
    paint();
    return revision;
  }
  async function restore(record, dirty = false) {
    if (window.RobotUI?.flashing?.()) throw new Error('로봇에 프로그램을 다 넣은 뒤에 작업을 바꿔 주세요.');
    replacing = true;
    try {
      await queue;
      await window.__holdShow?.();
      const db = await W.getShowDb();
      if (!W.canReload) { db?.close(); throw new Error('이 화면에서 작업을 다시 여는 데 필요한 저장소가 막혀 있어요. 로봇 스튜디오를 새 탭에서 직접 열어 주세요.'); }
      const contents = () => db ? W.readShow(db) : W.readTemporary();
      const write = data => db ? W.writeShow(db, data) : W.writeTemporary(data);
      const old = W.active;
      const nextMissions = 'missions' in record ? cleanMissions(record.missions) : null;
      try {
        const before = await contents();
        const data = record.idb || { projects: [], audio: [] };
        const audio = [...(data.audio || [])], knownAudio = new Set(audio.map(row => row.key));
        const needed = new Set((data.projects || []).map(row => row.value?.state)
          .filter(state => state?.audioOmitted).map(state => state.audioKey || state.songName));
        for (const row of before.audio) if (needed.has(row.key) && !knownAudio.has(row.key)) audio.push(row);
        await write({ projects: data.projects, audio });
        try { W.update({ id: record.id, rev: record.rev, name: record.name, classTag: record.classTag || null, dirty, needsCommit: false, ls: W.values(record.ls), ...(nextMissions ? { missions: nextMissions } : {}) }); }
        catch (error) {
          await write(before);
          W.update(old);
          throw error;
        }
      } finally { db?.close(); }
      if (nextMissions) try {
        for (const key of window.MissionCard?.keys || []) {
          if (key in nextMissions) localStorage.setItem(key, nextMissions[key]); else localStorage.removeItem(key);
        }
      } catch (_) {}
      if ('design' in record) {
        try { await window.DesignTab?.unpack?.(record.design); }
        catch (_) { alert('설계는 열지 못했어요. 브라우저 저장 공간을 확인해 주세요.'); }
      }
    } catch (error) {
      replacing = false;
      window.__releaseShow?.();
      throw error;
    }
  }
  async function openRecord(id) {
    await queue;
    const record = await W.read(id);
    if (!record) throw new Error('저장된 작업을 찾지 못했어요');
    if (W.active.dirty && !confirm('이 탭의 저장하지 않은 변경을 대신해 선택한 작업을 열까요?')) return;
    const doneBusy = window.studioBusy?.('📂 여는 중…');
    try {
      await restore(record, Boolean(record.dirty));
      location.reload();
    } finally {
      doneBusy?.();
    }
  }

  async function handleFor(id, value) {
    try {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(DOCDB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore('h');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        return await new Promise((resolve, reject) => {
          const writing = value !== undefined, tx = db.transaction('h', writing ? 'readwrite' : 'readonly');
          const store = tx.objectStore('h');
          const key = id === 'cur' ? id : W.active.view + ':' + id;
          const request = writing ? (value ? store.put(value, key) : store.delete(key)) : store.get(key);
          tx.oncomplete = () => resolve(request.result);
          tx.onabort = () => reject(tx.error);
        });
      } finally { db.close(); }
    } catch (_) { return null; }
  }
  const types = [{ description: '내 작업 파일', accept: { 'application/json': ['.json'] } }];
  const defaultName = () => '내작업_' + new Date().toISOString().slice(0, 10) + '.json';
  function download(blob, name) {
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function saveDoc(asNew, includeAudio = includesAudio(), selectedHandle = null) {
    const doneBusy = window.studioBusy?.('💾 파일 만드는 중…');
    return serialized(() => {
      const save = async () => {
        if (replacing) throw new Error('열고 있는 작업을 기다려 주세요');
        const snapshot = await captureCurrent(includeAudio);
        if (snapshot.warn.length) throw new Error('저장하지 못한 내용이 있어요 — ' + snapshot.warn.join(' · '));
        const old = snapshot.draft;
        const prior = await W.read(old.id).catch(error => { if (!W.blocked(error)) throw error; return null; });
        if (prior && prior.rev > old.rev) {
          conflict = true; paint();
          throw new Error('다른 탭에서 저장한 작업이 있어요. 최신 작업이나 복사본을 선택해 주세요.');
        }
        let h = selectedHandle || (!asNew && await handleFor(old.id));
        const newId = asNew && old.name ? W.sid() : old.id;
        const name = h?.name || (asNew && old.name ? old.name.replace(/(\.json)?$/i, '_사본.json') : old.name) || defaultName();
        const draft = { ...old, ls: { ...old.ls, robot_file_audio: includeAudio && old.idb?.audio?.length ? '1' : '0' }, id: newId, rev: newId === old.id ? old.rev : 0, name, dirty: false };
        const data = await makeFile({ ...draft, rev: draft.rev + 1 }, includeAudio);
        if (!asNew && old.ls.robot_file_audio === '1' && (!includeAudio || !data.idb.audio.length || data.idb.projects.some(row => row.value?.state?.audioOmitted)) && !confirm('저장했던 음악이 빠질 수 있어요. 이대로 파일을 바꿀까요?')) throw new DOMException('저장 취소', 'AbortError');
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        if (h) {
          try {
            const writer = await h.createWritable({ mode: 'exclusive' });
            try { await writer.write(blob); await writer.close(); }
            catch (error) { await writer.abort().catch(() => {}); throw error; }
          } catch (error) {
            if (!['SecurityError', 'NotAllowedError', 'NotSupportedError', 'NotFoundError'].includes(error.name)) throw error;
            if (newId === old.id) await handleFor(old.id, null);
            h = null;
          }
        }
        if (!h) download(blob, name);
        const saved = await publish({ ...snapshot, draft }, false, name, true).catch(() => null);
        W.update({ ls: { ...W.active.ls, robot_file_audio: draft.ls.robot_file_audio } });
        if (h) await handleFor(newId, h);
        if (!saved && !conflict) {
          W.update({ id: newId, rev: draft.rev, name });
        }
        if (edit === snapshot.edit) {
          publishedEdit = snapshot.edit;
          W.update({ dirty: false, needsCommit: false });
        } else schedule();
        paint();
        return { name, summary: summary(data), data, warn: [], bytes: blob.size, downloaded: !h, browserStored: Boolean(saved) };
      };
      return W.withLock(W.active.id, save);
    }).finally(() => doneBusy?.());
  }
  async function chooseFile(asNew) {
    if (!window.showSaveFilePicker) return null;
    if (!asNew && await handleFor(W.active.id)) return null;
    try { return await showSaveFilePicker({ suggestedName: W.active.name || defaultName(), types }); }
    catch (e) {
      if (['SecurityError', 'NotAllowedError', 'NotSupportedError'].includes(e.name)) return null;
      throw e;
    }
  }
  const includesAudio = () => $('wkAudio')?.checked ?? true;
  async function onSave(asNew) {
    if (busy || conflict) return;
    await perform(async () => {
      const h = await chooseFile(asNew);
      const saved = await saveDoc(asNew, includesAudio(), h);
      say((saved.downloaded ? '✅ 다운로드로 저장했어요 · ' : '✅ 파일에 저장했어요 · ') + saved.name + ' · ' + (saved.browserStored ? summaryText(saved.summary) : '브라우저에 자동 저장하지 못했어요. 저장한 파일을 보관해 주세요.'));
      if (saved.data.idb.projects.some(row => row.value?.state?.songName && row.value.state.audioOmitted)) {
        toast('곡은 파일에 안 들어갔어요 — 공연 탭의 «음원도 함께 저장»을 켜면 들어가요');
      }
    });
  }
  async function copyWork() {
    await serialized(async () => {
      const snapshot = await captureCurrent();
      if (snapshot.warn.length) throw new Error('공연까지 읽지 못했어요. 잠시 뒤 복사본 저장을 다시 눌러 주세요.');
      snapshot.draft.dirty = true;
      const saved = await publish(snapshot, true);
      if (!saved) throw new Error('복사본을 저장하지 못했어요');
      W.update({ dirty: true });
      if (edit !== snapshot.edit) schedule();
      say('이 브라우저에 복사본을 저장했어요. «저장»을 누르면 작업 파일을 받을 수 있어요.');
    });
  }

  async function importText(text, options = {}) {
    const data = parse(text);
    if (data.version === 2 && data.design) data.design = DesignDraw.fromFile(data.design);
    if (!options.skipConfirm && !confirm('이 탭에서 선택한 작업 파일을 열까요?')) return { cancelled: true };
    let id = W.validId(data.workId) ? data.workId : W.sid();
    let rev = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
    const latest = await W.read(id).catch(error => { if (!W.blocked(error)) throw error; return null; });
    const forked = Boolean(latest && latest.rev > rev);
    if (forked) { id = W.sid(); rev = 0; }
    const record = { id, rev, name: options.name || '', ls: W.values(data.ls), idb: decode(data.idb || {}) };
    for (const key of ['design', 'missions']) if (key in data) record[key] = data[key];
    record.ls.robot_file_audio = record.idb.audio?.length ? '1' : '0';
    await restore(record);
    return { ok: true, summary: summary(data), forked };
  }
  async function loadFile(file, handle) {
    if (W.active.dirty && !confirm('이 탭의 저장하지 않은 변경을 대신해 파일을 열까요?')) return;
    const doneBusy = window.studioBusy?.('📂 여는 중…');
    try {
      const imported = await importText(await file.text(), { skipConfirm: true, name: file.name });
      await handleFor(W.active.id, imported.forked ? null : handle || null);
      location.reload();
    } finally {
      doneBusy?.();
    }
  }
  async function onOpen() {
    if (window.showOpenFilePicker) {
      try {
        const [h] = await showOpenFilePicker({ types });
        await loadFile(await h.getFile(), h);
        return;
      } catch (error) {
        if (!['SecurityError', 'NotAllowedError', 'NotSupportedError'].includes(error.name)) throw error;
      }
    }
    $('wkFile').click();
  }
  async function onNew(seat = false, afterClear) {
    await queue;
    await syncConflict();
    window.__flushDraft?.(); window.__flushPouch?.();      // 방금 넣은 줄까지 담고 나서 새 작업으로
    if (!seat && (W.active.name || W.active.dirty || W.active.rev) && !confirm('이 탭에서 새 작업을 시작할까요? 아직 파일로 저장하지 않은 변경은 브라우저에 보관해요.')) return;
    const oldId = W.active.id;
    // 새로 열기만 한 빈 작업은 보관하지 않는다. 반이 바뀔 때마다 목록에 쌓인다.
    const blank = !W.active.rev && !W.active.name && !W.active.dirty && !W.active.needsCommit && !W.legacy && !window.ShowCtl?.snapshot?.().secs.length && !hasDesign();
    if ((seat && !blank) || W.active.needsCommit || hasDesign()) {
      const snapshot = await captureCurrent();
      if (snapshot.warn.length || !(await publish(snapshot, conflict)) || snapshot.edit !== edit) throw new Error('현재 작업을 보관하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    }
    await restore({ id: W.sid(), rev: 0, name: '', ls: {}, design: null, missions: {} });
    if (seat) {
      leavingSeat = true;
      W.completeMigration();
      await handleFor(oldId, null);
      try {
        SEAT_LOCAL.concat(window.MissionCard?.keys || [], Object.keys(localStorage).filter(key => key === 'coopMail' || key.startsWith('coop.'))).forEach(key => localStorage.removeItem(key));
        SEAT_SESSION.forEach(key => sessionStorage.removeItem(key));
        afterClear?.();
      } catch (_) { alert('반 기록을 다 지우지 못했어요. 선생님께 알려 주세요.'); }
    }
    window.RobotMissions?.resetForNewWork();
    location.reload();
  }
  function leaveSeat() {
    if (confirm('지금 작업은 이 PC에 보관하고 새 작업을 열까요? 저장 파일 연결과 반 연결, 보낸 기록, 오류 자동 전송 설정, 후기 초안을 지워요.')) return onNew(true);
  }
  function changeSeat(afterClear) {
    return perform(async () => {
      try { await onNew(true, afterClear); }
      catch (_) { alert('지금 작업을 보관하고 자리를 바꾸지 못했어요. 반 연결은 그대로예요. 잠시 뒤 다시 해 주세요.'); }
    });
  }
  async function perform(action) {
    if (window.RobotUI?.flashing?.()) { say('로봇에 프로그램을 넣고 있어요. 잠시 기다려 주세요.'); return; }
    if (busy || replacing) return;
    busy = true;
    paint();
    clearTimeout(pending);
    pending = 0;
    try { await action(); }
    catch (error) { say(error.name === 'AbortError' ? '' : '⚠ ' + (error.message || error)); }
    finally {
      busy = false;
      if (!replacing && W.active.dirty && !conflict && edit !== publishedEdit) schedule();
      paint();
    }
  }
  async function openChoices() {
    const list = $('wkList');
    if (!list.hidden) { list.hidden = true; return; }
    await perform(async () => {
      const records = (await W.list().catch(() => [])).filter(record => record.id !== W.active.id);
      if (!records.length) return onOpen();

      const file = document.createElement('button');
      file.type = 'button';
      file.textContent = '작업 파일 열기';
      file.onclick = () => { list.hidden = true; perform(onOpen); };

      const recovery = document.createElement('details'), heading = document.createElement('summary');
      heading.textContent = '자동 저장한 작업';
      recovery.append(heading);
      const other = document.createElement('details');
      other.innerHTML = '<summary>다른 반 작업</summary>';
      const here = window.classLink?.();
      // W.list()에는 번호와 이름, 시각만 있다.
      const tags = await Promise.all(records.map(record => W.read(record.id).then(full => full?.classTag, () => null)));
      for (const [i, record] of records.entries()) {
        const tag = tags[i];
        const outside = tag && (tag.ban !== here?.ban || tag.url !== here?.url);
        const b = document.createElement('button');
        b.type = 'button';
        b.style.overflowWrap = 'anywhere';
        b.textContent = (tag ? tag.ban + ' 반 · ' : '') + (record.name || '이름 없는 작업') + ' · ' + new Date(record.updated).toLocaleString('ko-KR');
        b.onclick = () => perform(() => openRecord(record.id));
        (outside ? other : recovery).append(b);
      }
      list.replaceChildren(file);
      if (recovery.childElementCount > 1) list.append(recovery);
      if (other.childElementCount > 1) list.append(other);
      list.hidden = false;
      file.focus();
    });
  }
  function init() {
    const tabs = $('modeTabs');
    if (!tabs || $('wkSave')) return;
    const style = document.createElement('style');
    style.textContent = '#wkBox{margin:2px 0 8px;padding:6px 8px;border:1px solid #2f3b5c;border-radius:8px;background:#141b2e;font-size:12px}#wkBox [hidden]{display:none!important}#wkBox .wkTitle,#wkBox .wkSub,#wkConflict{display:flex;flex-wrap:wrap;gap:5px 8px;margin-bottom:5px}#wkName{font-weight:700;overflow-wrap:anywhere}#wkState,#wkNote{color:#a8b8d8}#wkState.wkDirty,#wkConflict{color:#ffd37a}#wkState.wkOk{color:#8fd19e}#wkBox .wkBtns{display:flex;gap:6px;margin-bottom:5px}#wkBox .wkBtns button{flex:1}#wkConflict{padding:6px;border:1px solid #987139;border-radius:5px}#wkConflict span{width:100%}#wkList{display:grid;gap:4px;max-height:11rem;overflow:auto;margin:5px 0}#wkNote{margin-top:4px}';
    document.head.append(style);
    const box = document.createElement('div');
    box.id = 'wkBox';
    box.innerHTML = '<div class="wkTitle"><span>📄</span><span id="wkName"></span><span id="wkState"></span></div>'
      + '<div class="wkBtns"><button id="wkOpen" type="button" title="이어서 작업할 때 저장한 파일이나 자동 저장 작업을 열어요.">📂 열기</button><button id="wkSave" type="button" title="작업을 파일로 저장해요 (Ctrl+S)">💾 저장</button></div>'
      + '<div class="wkSub"><button id="wkSaveAs" class="sbLink" type="button">다른 이름으로 저장</button><button id="wkNew" class="sbLink" type="button">📄 새 작업</button><button id="wkSeat" class="sbLink" type="button" title="공용 PC를 다음 사람에게 넘길 때 반 연결과 제출 기록 등을 지워요.">🧹 반 연결·기록 지우기</button></div>'
      + '<div id="wkList" hidden></div><label id="wkAudioOption"><input id="wkAudio" type="checkbox" checked> 음원도 함께 저장</label>'
      + '<div id="wkConflict" hidden><span role="status">다른 탭에서 이 작업을 저장했어요.</span><button id="wkLatest" type="button">최신 작업 열기</button><button id="wkCopy" type="button">복사본으로 저장</button></div>'
      + '<div id="wkNote" role="status"></div><input id="wkFile" type="file" accept=".json,application/json" hidden>';
    tabs.after(box);
    $('wkSave').onclick = () => onSave(false);
    $('wkSaveAs').onclick = () => onSave(true);
    $('wkOpen').onclick = openChoices;
    $('wkNew').onclick = () => perform(onNew);
    $('wkLatest').onclick = () => perform(() => openRecord(W.active.id));
    $('wkCopy').onclick = () => perform(copyWork);
    $('wkSeat').onclick = () => perform(leaveSeat);
    $('wkFile').onchange = event => {
      const file = event.target.files[0]; event.target.value = '';
      if (file) perform(() => loadFile(file, null));
    };
    addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!conflict) onSave(false);
        else $('wkLatest').focus();
      }
    });
    paint();
    syncConflict().catch(() => {});
    if (W.legacy && W.active.name) {
      const { id } = W.active;
      handleFor('cur').then(handle => {
        if (handle && W.active.id === id) return handleFor(id, handle);
      }).catch(() => {});
    }
    if (W.active.needsCommit || W.legacy) schedule();
  }
  window.WorkBackup = { changeSeat, switching: () => busy || replacing, refreshLocks: paint, collect, saveDoc, importText, summary, isDirty: () => W.active.dirty, markDirty, replacing: () => replacing, includesAudio };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
