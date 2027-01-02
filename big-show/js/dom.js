/* 화면 만들기 도우미. 글자는 늘 글자로만 넣는다 — 학생이 쓴 제목·코드가 화면 코드로 바뀌지 않게 */
let dialogBlocked = () => false;
export function setDialogGuard(guard) { dialogBlocked = guard; }
export function confirmIdle(message) { return !dialogBlocked() && confirm(message); }

export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) { if (v == null) continue; if (k.startsWith('aria-')) { e.setAttribute(k, v); continue; } if (v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
let toastT; export const toast = (m, bad) => { const t = $('toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, Math.min(bad ? 10000 : 7000, Math.max(bad ? 4000 : 1800, m.length * 70))); };
export async function copyText(text) {
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; } } catch { /* 아래 방법으로 한 번 더 */ }
  const ta = h('textarea', { value: text, style: 'position:fixed;opacity:0;pointer-events:none' }); document.body.append(ta); ta.select();
  const ok = document.execCommand?.('copy'); ta.remove();
  if (ok) return;
  /* 브라우저가 막으면 글을 보여 주고 직접 복사하게 한다 */
  const area = h('textarea', { value: text, readOnly: true, rows: 6, 'aria-label': '복사할 글', style: 'width:100%' });
  const box = h('dialog', { class: 'sheet', 'aria-label': '직접 복사하기', onclose: () => box.remove() }, h('h2', {}, '📋 직접 복사해 주세요'), h('p', {}, '아래 글을 모두 고른 뒤 복사해요. 컴퓨터는 Ctrl+C, 휴대폰은 길게 눌러 «복사»를 골라요.'), area, h('div', { class: 'row' }, h('span', { class: 'grow' }), h('button', { type: 'button', class: 'big', onclick: () => box.close() }, '닫기')));
  document.body.append(box); box.showModal(); area.focus(); area.select();
  throw Object.assign(new Error('복사하지 못했어요. 창에 나온 글을 직접 복사해 주세요.'), { told: true });
}
/* 단추 하나 = 일 하나: 끝날 때까지 잠그고, 오류는 말로 알려 준다 */
/* 일이 끝나면 단추를 다시 켠다. 따로 잠가 둘 까닭이 있는 단추는 b.locked 로 알려 준다 */
export const act = fn => async e => { e?.preventDefault?.(); const b = e?.submitter || e?.currentTarget, lock = b?.tagName === 'BUTTON' || b?.tagName === 'SELECT' || b?.type === 'checkbox'; if (lock) b.disabled = true; try { await fn(e); } catch (x) { console.error(x); if (!x.told) toast(x.message || String(x), true); } finally { if (lock) b.disabled = !!b.locked?.(); } };
export const btn = (label, fn, cls, more) => h('button', { type: 'button', class: cls, onclick: act(fn), ...more }, label);
