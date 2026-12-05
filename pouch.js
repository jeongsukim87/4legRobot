/* pouch.js — 👝 코드 주머니 · 빈 줄 없애기 (2026-12-05 연수 뒤 선생님 제안)
   · 동작 예시를 «주머니에 담기» 하면 카드 한 장(작은 주머니)이 된다. 카드마다 이름 · 반복 ×N · 순서(▲▼) · 미리 보기 · 빼기
   · 카드를 줄 세운 목록이 «큰 줄기» — «📥 입력창에 넣기» 로 순서대로 이어 붙이고, 반복은 for 로 감싸 입력창에 넣는다
   · 내 코드(입력창 전체 또는 고른 부분)도 담을 수 있다. 주머니는 이 브라우저(robot_pouch)에 남고 «내 작업» 파일에도 들어간다
   · «빈 줄 없애기»: 입력창의 빈 줄만 지운다 (// 설명 줄은 남긴다). ↶ 되돌리기 가능 */
(function () {
  'use strict';
  const KEY = 'robot_pouch', MAXN = 50, $ = id => document.getElementById(id);
  const tst = t => { try { if (typeof toast === 'function') toast(t); } catch (e) { } };
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '코드';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clampN = v => Math.max(1, Math.min(MAXN, parseInt(v, 10) || 1));
  let bag = [];
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) bag = v.filter(c => c && typeof c.code === 'string').map(c => ({ name: clean(c.name), code: c.code, n: clampN(c.n) })); } catch (e) { }
  let saveWarned = false;
  const save = () => { try { bag.length ? localStorage.setItem(KEY, JSON.stringify(bag)) : localStorage.removeItem(KEY); saveWarned = false; } catch (e) { if (!saveWarned) { saveWarned = true; tst('⚠ 주머니를 이 브라우저에 저장하지 못했어요 (저장 공간 부족) — 새로고침하면 사라질 수 있어요. 큰 카드를 빼거나 «💾 저장» 으로 파일에 남겨요'); } } };      /* 조용히 사라지던 것 (공통검토 #150) */

  /* 카드 → 코드. 반복이 2 이상이면 for 로 감싼다 (안쪽 for 와 헷갈리지 않게 변수는 r) */
  function compile(list) {
    return list.map(c => {
      const body = c.code.replace(/\s+$/, '').replace(/^\s*\n/, ''), head = '// ▼ ' + c.name + (c.n > 1 ? ' ×' + c.n : '');
      if (c.n <= 1) return head + '\n' + body;
      if (/^\s*WorkLst\s*=/m.test(body)) return head + '\n' + Array.from({ length: c.n }, () => body).join('\n');      /* 반복문 안의 WorkLst 는 로봇이 못 읽는다 — 그대로 N번 이어 붙인다 (공통검토 #150) */
      let v = 'r', k = 2; while (new RegExp('\\b' + v + '\\b').test(body)) v = 'r' + k++;      /* 다시 담은 카드 안의 for (let r …) 와 겹치지 않게 (공통검토 #150) */
      return head + '\nfor (let ' + v + ' = 0; ' + v + ' < ' + c.n + '; ' + v + '++) {\n' + body.split('\n').map(l => l.trim() ? '    ' + l : l).join('\n') + '\n}';
    }).join('\n');
  }
  function preview(code, what) {
    if (!code.trim()) return;
    if (typeof ensureRobot === 'function' && !ensureRobot()) return;
    try { if (typeof ensureFlat === 'function') ensureFlat(); } catch (e) { }
    window.EXPREVIEW = true; runMotion(code, Number(($('pDelay') || {}).value) || 25);
    tst('«' + what + '» 미리 보기 — 입력창은 그대로예요');
  }
  /* 카드를 한 번 하고 나면 처음 자세와 몇 도 어긋나는지 (Work 는 «얼마나 더 움직일지» 라 반복하면 쌓인다). for·while 이 있으면 계산하지 않는다 */
  function drift(code) {
    if (/\b(for|while)\b/.test(code) || /^\s*WorkLst\s*=/m.test(code)) return 0; const t = new Array(12).fill(0);
    for (const m of code.matchAll(/^\s*Work\s*\(([^)]*)\)/gm)) m[1].split(',').slice(0, 12).forEach((a, i) => { const x = Number(a); if (isFinite(x)) t[i] += x; });
    if (/복귀\s*\(/.test(code)) return 0; return Math.max(...t.map(Math.abs));
  }
  function uniq(name) { let n = clean(name), k = 2; const has = x => bag.some(c => c.name === x); if (!has(n)) return n; while (has(n + ' (' + k + ')')) k++; return n + ' (' + k + ')'; }

  /* ---------- 화면 ---------- */
  const css = document.createElement('style');
  css.textContent = '#pouchBox .pcList{display:flex;flex-direction:column;gap:4px;margin:4px 0}'
    + '#pouchBox .pcCard{display:flex;align-items:center;gap:3px;background:#1b2338;border:1px solid #33416a;border-radius:8px;padding:3px 4px}'
    + '#pouchBox .pcNo{min-width:16px;text-align:center;font-size:11px;color:#9aa6c4}'
    + '#pouchBox .pcName{flex:1;min-width:0;font-size:12.5px;padding:2px 4px;background:#11182a;color:#e8ecf5;border:1px solid #2b3858;border-radius:5px}'
    + '#pouchBox .pcRep{display:flex;align-items:center;font-size:12px;color:#ffd166;gap:1px}'
    + '#pouchBox .pcN{width:38px;font-size:12px;padding:1px 2px;background:#11182a;color:#ffd166;border:1px solid #2b3858;border-radius:5px;text-align:center}'
    + '#pouchBox .pcCard button{padding:1px 5px;font-size:12px;min-width:0;line-height:1.4}'
    + '#pouchBox .pcEmpty{font-size:12px;color:#9aa6c4;line-height:1.5;margin:4px 0}'
    + '#pouchBox .pcCnt{color:#ffd166;font-weight:700}'
    + '#pouchBox .pcWarn{color:#ffb347;font-size:13px;cursor:help}';
  document.head.appendChild(css);

  const ex = $('exBox'); if (!ex) return;
  const box = document.createElement('details'); box.id = 'pouchBox'; box.className = 'sbSub sbEx';
  box.innerHTML = '<summary title="동작 예시·내 코드를 카드로 모아, 순서와 반복을 정한 뒤 한 번에 입력창에 넣어요">👝 코드 주머니 <span class="pcCnt" id="pouchCnt"></span></summary>'
    + '<div class="sbExIn"><div class="pcEmpty" id="pouchEmpty">비어 있어요. 위 <b>📚 예시 가져오기</b>에서 동작을 누르고 <b>«👝 주머니에 담기»</b>, 또는 아래 <b>«＋ 내 코드 담기»</b>.<br>카드마다 <b>×반복</b>을 정하고 ▲▼ 로 순서를 바꾼 뒤 <b>«📥 입력창에 넣기»</b>.</div>'
    + '<div class="pcList" id="pouchList"></div>'
    + '<div class="sbRow"><button type="button" id="pouchMine" title="입력창의 코드(일부를 골라 두면 고른 부분만)를 카드로 담아요">＋ 내 코드 담기</button><button type="button" id="pouchPlay" title="주머니 전체를 순서대로 로봇이 해 봐요 — 입력창은 그대로예요">▶ 전체 미리 보기</button></div>'
    + '<div class="sbRow"><button type="button" id="pouchPut" class="sbBlue" title="카드를 순서대로 이어 붙여(반복은 for 로 감싸서) 입력창에 넣어요">📥 입력창에 넣기</button><button type="button" id="pouchClear" title="주머니의 카드를 모두 빼요">비우기</button></div></div>';
  ex.after(box);
  const list = $('pouchList');

  function paint() {
    $('pouchCnt').textContent = bag.length ? '(' + bag.length + ')' : '';
    $('pouchEmpty').hidden = bag.length > 0;
    ['pouchPlay', 'pouchPut', 'pouchClear'].forEach(id => { $(id).disabled = !bag.length; });
    list.innerHTML = bag.map((c, i) => '<div class="pcCard" data-i="' + i + '"><span class="pcNo">' + (i + 1) + '</span>'
      + '<input class="pcName" value="' + esc(c.name) + '" aria-label="' + (i + 1) + '번 카드 이름" title="이름 — 입력창에 «// ▼ 이름» 으로 들어가요">'
      + (c.n > 1 && drift(c.code) >= 1 ? '<span class="pcWarn" title="이 동작은 끝나면 처음 자세와 최대 ' + drift(c.code) + '° 달라요 — ×' + c.n + ' 하면 최대 ' + drift(c.code) * c.n + '° 쌓여요. 반복 뒤 자세가 이상하면 횟수를 줄이거나 카드 끝에 복귀() 를 넣어요">⚠</span>' : '')
      + '<label class="pcRep" title="이 카드를 몇 번 되풀이할지 (1~' + MAXN + ')">×<input class="pcN" type="number" min="1" max="' + MAXN + '" value="' + c.n + '" aria-label="' + (i + 1) + '번 카드 반복 횟수"></label>'
      + '<button type="button" data-k="up" title="위로" aria-label="' + (i + 1) + '번 카드 위로"' + (i ? '' : ' disabled') + '>▲</button>'
      + '<button type="button" data-k="dn" title="아래로" aria-label="' + (i + 1) + '번 카드 아래로"' + (i < bag.length - 1 ? '' : ' disabled') + '>▼</button>'
      + '<button type="button" data-k="pre" title="이 카드만 미리 보기 (반복 포함)" aria-label="' + (i + 1) + '번 카드 미리 보기">▶</button>'
      + '<button type="button" data-k="del" title="주머니에서 빼기" aria-label="' + (i + 1) + '번 카드 빼기">🗑</button></div>').join('');
  }
  function add(name, code) {
    code = String(code || '').replace(/\r/g, ''); if (!code.trim()) { tst('담을 코드가 없어요'); return; }
    bag.push({ name: uniq(name), code, n: 1 }); save(); paint(); box.open = true;
    tst('👝 «' + bag[bag.length - 1].name + '» 를 주머니에 담았어요 (' + bag.length + '개)');
  }
  window.pouchAdd = add;

  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return; const card = b.closest('.pcCard'), i = +card.dataset.i, k = b.dataset.k; if (!bag[i]) return;
    if (k === 'up' && i > 0) { [bag[i - 1], bag[i]] = [bag[i], bag[i - 1]]; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="up"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i - 1) + '"] button[data-k="dn"]')).focus(); }
    else if (k === 'dn' && i < bag.length - 1) { [bag[i + 1], bag[i]] = [bag[i], bag[i + 1]]; save(); paint(); const nb = list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="dn"]'); (nb && !nb.disabled ? nb : list.querySelector('.pcCard[data-i="' + (i + 1) + '"] button[data-k="up"]')).focus(); }
    else if (k === 'pre') preview(compile([bag[i]]), bag[i].name + (bag[i].n > 1 ? ' ×' + bag[i].n : ''));
    else if (k === 'del') { const nm = bag[i].name; bag.splice(i, 1); save(); paint(); tst('«' + nm + '» 를 주머니에서 뺐어요'); const nx = list.querySelector('.pcCard[data-i="' + Math.min(i, bag.length - 1) + '"] button[data-k="del"]'); if (nx) nx.focus(); }
  });
  list.addEventListener('change', e => {
    const card = e.target.closest('.pcCard'); if (!card) return; const c = bag[+card.dataset.i]; if (!c) return;
    if (e.target.classList.contains('pcN')) { c.n = clampN(e.target.value); e.target.value = c.n; save(); paint(); const f = list.querySelector('.pcCard[data-i="' + card.dataset.i + '"] .pcN'); if (f) f.focus(); return; }      /* ⚠ 표시를 바로 다시 그린다 */
    else if (e.target.classList.contains('pcName')) { c.name = clean(e.target.value); e.target.value = c.name; }
    save();
  });
  list.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });

  $('pouchMine').onclick = () => {
    const ta = $('pText'); if (!ta) return;
    const sel = (ta.dataset.selS != null && +ta.dataset.selE > +ta.dataset.selS) ? ta.value.slice(+ta.dataset.selS, +ta.dataset.selE) : '';
    add(sel.trim() ? '고른 코드' : '내 코드', sel.trim() ? sel : ta.value);
  };
  /* 단추를 누르면 입력창의 선택이 풀리기 전에 기억해 둔다 */
  (function () { const ta = $('pText'); if (!ta) return; const keep = () => { ta.dataset.selS = ta.selectionStart; ta.dataset.selE = ta.selectionEnd; };
    ['select', 'keyup', 'mouseup', 'input'].forEach(ev => ta.addEventListener(ev, keep)); })();
  $('pouchPlay').onclick = () => preview(compile(bag), '주머니 전체');
  $('pouchClear').onclick = () => { if (!bag.length) return; if (!confirm('주머니의 카드 ' + bag.length + '개를 모두 뺄까요?\n(입력창의 코드는 그대로예요)')) return; bag = []; save(); paint(); tst('주머니를 비웠어요'); };

  const roMsg = () => tst('«📜 전체 코드» 는 보기만 해요 — 시간표에서 넣을 섹션을 먼저 눌러요');      // 저장되지 않는 곳에 넣고 «붙였어요» 하던 것 (공통검토 #142)
  function put(mode) {
    const ta = $('pText'); if (!ta || !bag.length) return; if (ta.readOnly) { roMsg(); return; } const prev = ta.value, code = compile(bag);
    ta.value = mode === 'add' ? prev.replace(/\s+$/, '') + '\n' + code : code;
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

  addEventListener('storage', e => { if (e.key === KEY) { try { const v = JSON.parse(e.newValue || '[]'); bag = Array.isArray(v) ? v.filter(c => c && typeof c.code === 'string').map(c => ({ name: clean(c.name), code: c.code, n: clampN(c.n) })) : []; } catch (_) { bag = []; } paint(); } });      // 다른 탭에서 바꾼 주머니
  paint();
})();
