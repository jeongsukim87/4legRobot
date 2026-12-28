/* 스튜디오의 블록 편집기(vendor/studio/blocks.js)가 스튜디오 화면에 부탁하던 일을 대신한다. 편집기보다 먼저 읽힌다.
   편집기는 #pText 글을 읽고 쓰기만 한다 — 저장·재생은 player.js 가 한다. */
(function () {
  const box = k => 'bigshow.' + k, MY = 'bigshow.blocks', say = m => window.BlocksHost.say?.(m);
  const WorkStorage = { getItem: k => localStorage.getItem(box(k)), setItem: (k, v) => localStorage.setItem(box(k), v), removeItem: k => localStorage.removeItem(box(k)) };
  let myBlocks = []; try { const saved = JSON.parse(localStorage.getItem(MY)); if (Array.isArray(saved)) myBlocks = saved; } catch { /* 처음 */ }
  window.BlocksHost = { toast: say, WorkStorage, myBlocks, hide: ['입력', '동작 사전'], preview: (code, name) => window.BlocksHost.peek?.(code, name), stopPreview: () => window.BlocksHost.peek?.(null) };
  let step = 0; window.nextClipHistoryStep = () => ++step;
  window.pouchHistory = { time: () => -1, clearRedo() {}, restore() {} };      // 카드 주머니는 여기 없다 — 코드 되돌리기만 있다
  window.makePouchCard = (name, code, n = 1, sp = 1) => ({ name: String(name).replace(/\s+/g, ' ').trim().slice(0, 40) || '코드', code, n, sp, orig: code });
  window.saveCodeAsMine = (cards, name) => {
    if (window.BlocksHost.dialogBlocked?.()) return;
    const title = prompt('내 블록 이름을 정해 주세요', name || '내 동작'); if (!title?.trim()) return;
    const one = cards.length === 1 ? { ...cards[0], name: title.trim().slice(0, 40) } : { ...window.makePouchCard(title, ''), group: 'custom', children: cards }, at = myBlocks.findIndex(c => c.name === one.name); if (at < 0) myBlocks.push(one); else myBlocks[at] = one;
    try { localStorage.setItem(MY, JSON.stringify(myBlocks)); } catch { /* 자리가 없으면 이번만 */ } say('«' + one.name + '»을 내 블록에 넣었어요 — 🧩 내 블록에서 꺼내 써요');
  };
  window.openPouchCustomBlocks = () => say('블록을 오른쪽 단추로 누르고 «내 블록으로 저장»을 골라요');
  window.clearStudioCode = () => window.applyCodeEditorText('');
  window.pouchInsertCard = window.placeDraggedPouchCard = window.openMotionDict = () => false;
  window.pouchCardActions = { clear() {}, canClear: () => false, target: () => null, paste() {}, copy() {}, editing: () => false, saveMine() {} };
})();
