/* 팀 번호(채널, 0~50) — 조종기와 로봇을 «처음부터 그 번호의 그룹»으로 시작하게 만든다.
   조종기·로봇 프로그램(hex) 속의 "TEAM=00" 글자(숫자 두 자리)를 고른 번호로 바꿔서 넣어 주면,
   켜자마자 그 번호의 무선 그룹(번호 × 4)에 있어서 A+B 만 누르면 확정된다.
   · 번호는 한 곳(localStorage team_no)에 저장하고, 화면의 «팀 번호» 칸(class="teamSel") 은 모두 같이 움직인다.
   · 내려받기 링크(data-team-hex)·«조종기 코드 넣기»·로봇 굽기가 모두 이 번호를 넣는다.
   · 예전 hex 처럼 "TEAM=" 이 없으면 아무것도 바꾸지 않는다(그대로 0 번에서 시작). */
(function () {
  'use strict';
  const KEY = 'team_no', MAXN = 50, DEF = 1;
  const clamp = n => Math.max(0, Math.min(MAXN, Math.floor(Number(n)) || 0));
  const get = () => { try { const v = localStorage.getItem(KEY); if (v != null && v !== '') return clamp(v); const o = localStorage.getItem('show_team'); if (o != null && o !== '') return clamp(o); } catch (e) { } return DEF; };
  const subs = [];
  function set(n) { n = clamp(n); try { localStorage.setItem(KEY, String(n)); } catch (e) { } document.querySelectorAll('select.teamSel').forEach(s => { if (Number(s.value) !== n) s.value = String(n); }); subs.forEach(f => { try { f(n); } catch (e) { } }); return n; }
  const onChange = f => subs.push(f);
  const two = n => String(clamp(n)).padStart(2, '0');

  /* hex 글자 속 "TEAM=NN" 을 같은 길이로 바꾼다. 찾았으면 새 글자, 못 찾았으면 null */
  function patchBinary(text, n) {
    const nl = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const L = text.split(/\r?\n/), ents = []; let sec = 0, ela = 0;
    L.forEach((x, li) => {
      if (x.length < 11) return; const c = parseInt(x.substr(1, 2), 16), a = parseInt(x.substr(3, 4), 16), t = x.substr(7, 2);
      if (t === '0A') { sec++; return; } if (t === '04') { ela = parseInt(x.substr(9, 4), 16) * 65536; return; }
      if (t === '00' || t === '0D') for (let k = 0; k < c; k++) ents.push({ sec, addr: ela + a + k, li, pos: 9 + 2 * k, ch: String.fromCharCode(parseInt(x.substr(9 + 2 * k, 2), 16)) });
    });
    const txt = ents.map(e => e.ch).join(''), re = /TEAM=\d\d/g, hits = []; let m;
    while ((m = re.exec(txt))) { const run = ents.slice(m.index, m.index + m[0].length); if (run.every((e, i) => i === 0 || (e.sec === run[0].sec && e.addr === run[i - 1].addr + 1))) hits.push(run); }
    if (!hits.length || hits.length > 2) return null;      // 로봇 hex(V2 전용)는 1곳, 조종기 hex(V1·V2 겸용)는 2곳 — 모두 바꾼다
    const want = 'TEAM=' + two(n), touched = new Set();
    hits.forEach(run => run.forEach((e, i) => { const b = want.charCodeAt(i).toString(16).toUpperCase().padStart(2, '0'); L[e.li] = L[e.li].substr(0, e.pos) + b + L[e.li].substr(e.pos + 2); touched.add(e.li); }));
    touched.forEach(li => { const x = L[li]; let sum = 0; for (let i = 1; i < x.length - 2; i += 2) sum += parseInt(x.substr(i, 2), 16); L[li] = x.substr(0, x.length - 2) + ((256 - (sum & 255)) & 255).toString(16).toUpperCase().padStart(2, '0'); });
    return L.join(nl);
  }
  /* 번호를 넣은 hex 글자를 돌려준다. 못 찾으면 null. MakeCode 로 열어 볼 때 보이는 원본 코드도 같은 번호로 바꾼다(실패해도 프로그램에는 영향 없다). */
  async function patchChecked(text, n) {
    n = n == null ? get() : clamp(n);
    const out = patchBinary(text, n); if (out == null) return null;
    try {
      if (window.LZMA) { const mod = await import(new URL('robot_link.js?v=20261205b', document.baseURI).href); const p = await mod.RobotLink.patchSource(out, f => { Object.keys(f).forEach(k => { if (typeof f[k] === 'string') f[k] = f[k].replace(/TEAM=\d\d/g, 'TEAM=' + two(n)); }); }); if (p) return p; }
    } catch (e) { /* 원본 반영은 건너뜀 */ }
    return out;
  }
  async function patch(text, n) { const out = await patchChecked(text, n); return out == null ? text : out; }
  async function fetchPatched(url, n) {
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = 0;
    const timeoutP = new Promise((_, rej) => { timer = setTimeout(() => { if (ac) try { ac.abort(); } catch (e) { } rej(new Error('인터넷이 끊겨 hex 를 만들지 못했어요')); }, 20000); });
    const opt = { cache: 'no-cache' };      /* 바뀌었을 때만 새로 받는다 (매번 새 주소로 받아 캐시를 못 썼다 — 공통검토 #120) */
    if (ac) opt.signal = ac.signal;
    try {
      const req = fetch(url, opt).then(r => { if (!r.ok) throw new Error('인터넷이 끊겨 hex 를 만들지 못했어요'); return r.text(); });
      req.catch(() => { });
      const text = await Promise.race([req, timeoutP]);
      clearTimeout(timer);
      const out = await patchChecked(text, n);
      if (out == null) { const err = new Error('번호를 넣지 못했어요'); err.code = 'PATCH'; throw err; }
      return out;
    } catch (err) {
      clearTimeout(timer);
      if (err && err.code === 'PATCH') throw err;
      throw new Error('인터넷이 끊겨 hex 를 만들지 못했어요');
    }
  }
  function saveBlob(text, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }

  function fill(sel) { sel.setAttribute('aria-label', '우리 모둠 번호'); if (sel.options.length) return; for (let i = 0; i <= MAXN; i++) sel.add(new Option(i + ' 번', i)); sel.value = String(get()); sel.addEventListener('change', () => set(sel.value)); }
  function init() {
    document.querySelectorAll('select.teamSel').forEach(fill);
    /* 내려받기 링크: 번호를 넣은 hex 를 만들어서 내려준다 */
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[data-team-hex]'); if (!a) return;
      if (location.protocol === 'file:') { if (window.toast) toast('파일로 열면 번호가 안 들어간 원본 hex 를 받아요 — 조종기에서 번호를 직접 맞춰 주세요'); return; }      // fetch 가 막혀 받기 자체가 실패했다 — 원래 링크로 받게 둔다 (공통검토 #120)
      e.preventDefault(); if (a.dataset.busy) return; a.dataset.busy = '1';
      const n = get();      // 누르는 순간 번호를 고정해 패치와 파일 이름에 같이 쓴다
      const url = a.getAttribute('data-team-hex'), name = a.getAttribute('download') || url; const old = a.innerHTML; a.textContent = '⏳ 만드는 중…';
      fetchPatched(url, n).then(t => saveBlob(t, name.replace(/\.hex$/i, '') + '_' + two(n) + '번.hex')).catch(err => alert(err && err.code === 'PATCH' ? '번호를 넣지 못했어요' : '인터넷이 끊겨 hex 를 만들지 못했어요')).finally(() => { a.innerHTML = old; delete a.dataset.busy; });
    }, true);
  }
  window.TeamNo = { get, set, onChange, patch, fetchPatched, saveBlob, two, MAX: MAXN };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
