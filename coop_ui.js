/* 공연 «🤝 같이 만들기» 화면. 방은 두 가지다 — 진짜 방(coop.js 규칙 + coop_link.js 직접 연결 + 구글 우편함)과 연습 방(가짜 친구).
   화면은 room 만 본다. 진짜 방에서는 look() 이 규칙(net.me)을 읽어 room 을 채운다.
   room = { host, no, me, people: Map(번호 → {icon, name, color, way, off}), parts: Map(구간 id → {owner, done, state, at, wait, alts}) }
   state: same · edit · send · box · done · offline · away · alt */
(() => {
  const $ = i => document.getElementById(i), FACE = [['👑', '방장', '#7356c4'], ['🐰', '토끼', '#b5628a'], ['🐢', '거북이', '#2f8a68'], ['🦊', '여우', '#b8692f'], ['🐧', '펭귄', '#3d78b5'], ['🐱', '고양이', '#8c7a2c'], ['🐻', '곰', '#8a5a44']];
  const WAY = { fast: ['⚡', '직접 이어졌어요. 바로 반영돼요'], mail: ['📮', '우편함으로 가요. 10초쯤 걸려요'], wait: ['⏳', '두 컴퓨터를 다시 잇는 중이에요'] };
  const SAY = { edit: ['now', '', '', ''], send: ['ok', 'now', '', ''], box: ['ok', 'ok', 'now', ''], offline: ['ok', 'no', '', '연결이 끊겼어요. 이어지면 저절로 보내요'], away: ['ok', 'ok', 'no', '방장이 자리를 비웠어요. 돌아오면 저절로 반영돼요'], alt: ['ok', 'ok', 'no', '주인이 바뀌어 «다른 안»으로 두었어요'], done: ['ok', 'ok', 'ok', ''] };
  let room = null, net = null, timers = [];
  const E = () => window.ShowCoop, later = (ms, f) => timers.push(setTimeout(f, ms)), part = id => room?.parts.get(id) || { owner: null }, secs = () => E().secs();
  const OK = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,}\/exec$/, secret = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36).padStart(2, '0')).join('');
  const css = document.createElement('style'); css.textContent = `
#coBtn{margin-left:auto}#shSecEd>summary{display:flex;align-items:center;gap:6px}#shSecEd>summary::before{flex:none}
#coBar{margin:4px 6px 8px;padding:8px 10px;border-radius:9px;background:#1a2340;border:1px solid #4a5a88;font-size:13px}#coBar[hidden],#coStep[hidden],#coDlg [hidden]{display:none!important}
#coBar .top{display:flex;align-items:center;flex-wrap:wrap;gap:6px}#coBar .top b{font-size:16px;color:#ffd166;white-space:nowrap}#coBar .top button{margin-left:auto;padding:4px 7px;font-size:12px;white-space:nowrap;width:auto;flex:none}
#coBar .top .lk{margin-left:auto}#coBar .top .lk+button{margin-left:0}#coBar .who span.off{opacity:.45}#coBar .who{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#coBar .who span{padding:3px 9px;border-radius:99px;color:#fff;white-space:nowrap}#coBar .say{margin-top:8px;padding:4px 8px;border-radius:7px;background:#17402b;color:#c9f7dc}#coBar .say.now{background:#5a4108;color:#fff0c9;font-weight:700}#coBar .try{margin-top:6px;color:#ffd9a0;font-size:12px}
#coStep{display:flex;align-items:center;gap:0;font-size:12.5px;flex-wrap:wrap}#coStep button{margin-right:8px;padding:3px 10px!important}#coStep em{font-style:normal;padding:2px 9px;border-radius:99px;background:#232c42;color:#8f9cc0;white-space:nowrap}#coStep em.ok{background:#1f5a3c;color:#c9f7dc}#coStep em.now{background:#6b4d08;color:#ffe6a6}#coStep em.no{background:#6e2a22;color:#ffd3cb}
#coStep u{width:22px;height:3px;background:#2c3a5a;position:relative;overflow:hidden;text-decoration:none}#coStep u.ok{background:#3f9c69}#coStep u.now::after{content:"";position:absolute;inset:0;width:10px;background:#ffd166;animation:coRun .9s linear infinite}@keyframes coRun{from{left:-10px}to{left:22px}}#coStep small{margin-left:8px;color:#cfe0ff}
#coDlg{border:1px solid #4f9cff;border-radius:16px;padding:18px 20px;background:#121a2e;color:#e8ecf5;word-break:keep-all;width:min(560px,calc(92vw / var(--z)));box-sizing:border-box}#coDlg::backdrop{background:#0009}#coDlg h2{margin:0;font-size:18px;display:flex;align-items:center}#coDlg h2 button{margin-left:auto}#coDlg p{margin:10px 0;font-size:14px;line-height:1.6}
#coDlg .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}#coDlg .two>div{border:1px solid #3a4a78;border-radius:12px;padding:14px;text-align:center;background:#182240}#coDlg .two b{display:block;font-size:15px;margin:2px 0 4px}#coDlg .two small{display:block;color:#b8c5e6;font-size:12.5px;min-height:34px}#coDlg .big{font-size:30px}#coDlg .two button{width:100%;margin-top:8px;padding:9px}#coDlg input{width:100%;box-sizing:border-box;padding:7px;font-size:18px;letter-spacing:5px;text-align:center;background:#0d1322;color:#fff;border:1px solid #4a5a88;border-radius:8px}
#coDlg h3{margin:16px 0 8px;font-size:15px}#coDlg .rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-height:250px;overflow:auto}#coDlg .rooms p{grid-column:1/-1;margin:0;padding:14px;border:1px dashed #3a4a78;border-radius:12px;text-align:center;color:#b8c5e6}#coDlg .rooms button{display:flex;flex-direction:column;align-items:center;gap:2px;width:auto;margin:0;padding:12px 8px;border-radius:12px;background:#1d2c55;border:1px solid #4f6fc0;min-width:0}#coDlg .rooms button:hover{background:#294081}#coDlg .rooms i{font-size:34px;font-style:normal;line-height:1.2}#coDlg .rooms b{font-size:15px}#coDlg .rooms small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#b8c5e6;font-size:12px}#coDlg .two.one{grid-template-columns:1fr}#coDlg .two.one small{min-height:0}#coDlg .hi{text-align:center;margin:18px 0}#coDlg .hi div{font-size:64px;line-height:1.2}#coDlg .hi b{font-size:20px}
#coDlg .tip{font-size:12.5px;color:#b8c5e6}#coDlg svg{display:block;width:100%;height:auto;margin-top:12px}#coDlg .sub{margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;color:#b8c5e6}#coDlg pre{max-height:220px;overflow:auto;background:#0d1322;padding:10px;border-radius:8px;font-size:12px}#coDlg .pri{background:#4f9cff;border-color:#4f9cff;color:#fff;font-weight:700}#coDlg .row{display:flex;gap:8px;justify-content:flex-end;background:none;padding:0;border:0}
@keyframes coFly{0%{transform:translate(0,0);opacity:0}15%{opacity:1}80%{transform:translate(var(--x),var(--y));opacity:1}100%{transform:translate(var(--x),var(--y));opacity:0}}#coDlg .fly{animation:coFly 2.8s ease-in-out infinite}
@media(max-width:520px){#coDlg .two{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){#coDlg .fly,#coStep u.now::after{animation:none}}`; document.head.append(css);
  const PIC = `<svg viewBox="0 0 520 118" role="img" aria-label="세 사람이 만든 구간이 방장 컴퓨터에 모여 한 곡이 되는 그림">${[[20, '🐰', '#b5628a'], [108, '🐢', '#2f8a68'], [196, '🦊', '#b8692f']].map(([x, i, c], n) => `<g transform="translate(${x} 22)"><rect width="68" height="44" rx="6" fill="#0d1322" stroke="#5a6a98"/><rect x="12" y="16" width="44" height="13" rx="3" fill="${c}"/><path d="M-6 50h80l-6 8H0z" fill="#33405f"/><text x="34" y="82" font-size="18" text-anchor="middle">${i}</text><rect class="fly" style="--x:${342 + n * 44 - x}px;--y:14px;animation-delay:${n * .5}s" x="12" y="16" width="44" height="13" rx="3" fill="${c}"/></g>`).join('')}<path d="M280 48h34m-9-8 9 8-9 8" stroke="#ffd166" stroke-width="3" fill="none"/><g transform="translate(340 14)"><rect width="160" height="62" rx="8" fill="#0d1322" stroke="#ffd166" stroke-width="2"/>${['#b5628a', '#2f8a68', '#b8692f'].map((c, n) => `<rect x="${14 + n * 44}" y="24" width="42" height="13" rx="3" fill="${c}" opacity=".9"/>`).join('')}<path d="M-8 68h176l-8 9H0z" fill="#33405f"/><text x="80" y="98" font-size="18" text-anchor="middle">👑</text></g></svg>`;

  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'coBtn'; btn.textContent = '🤝 같이 만들기'; btn.title = '구간을 나눠 맡아 여러 컴퓨터에서 같이 만들어요';
  const bar = document.createElement('div'); bar.id = 'coBar'; bar.hidden = true; const step = document.createElement('span'); step.id = 'coStep'; step.hidden = true; const dlg = document.createElement('dialog'); dlg.id = 'coDlg'; document.body.append(dlg);

  /* 방 이름: 번호 대신 그림으로 부른다 (번호는 안에서만 쓴다) */
  const PLACE = '🍎 사과,🍌 바나나,🍇 포도,🍉 수박,🍓 딸기,🥕 당근,🌽 옥수수,🍄 버섯,🌵 선인장,🍩 도넛,🍪 쿠키,🌟 별,🌙 달,🌈 무지개,🚀 로켓,🚗 자동차,⛵ 돛단배,🎈 풍선,🎁 선물,🎸 기타,🥁 북,🏀 농구공,☂ 우산,🔔 종'.split(',').map(x => x.split(' ')), spot = no => PLACE[no % PLACE.length], call = no => spot(no).join(' ') + ' 방', word = no => spot(no)[1] + ' 방';
  /* 편지가 가는 길: 우리 반 링크(갤러리와 같은 곳)가 먼저. 따로 만든 우편함은 그 초대 링크로 왔거나 반 연결이 없을 때만 */
  /* 우리 반 링크가 없는 사람은 «모두의 우편함» (모두의 갤러리와 같은 웹 앱 — 갤러리/Code.gs 의 worldMail_). 방 목록 없이 여섯 자리 번호나 초대 링크로만 들어간다 */
  const PUB = 'https://script.google.com/macros/s/AKfycbz7v0AFVZtDH9pTYNM5BHx1ry0_lzLoENHK_lpQ0khBxnvN4WicdlHXg8FkADzpnjo7/exec';
  let old = false; const via = () => { try { return sessionStorage.getItem('coopVia'); } catch { return ''; } }, onlyMail = () => via() === 'mail';
  function way() {
    const c = window.classLink?.(), u = MAIL(); if (OK.test(PUB) && (via() === 'open' || !c && !onlyMail())) { const w = { id: 'open', pub: true, async send(p, open) { const r = await post(PUB, { act: 'open', mail: open === null ? { ...p, open: 0 } : p }); w.full = !!r?.full; w.off = r?.ok === false && /모두의 우편함|알 수 없는 요청/.test(r.msg); return r?.ok && !r.full ? r : null; } }; return w; }
    if (u && (!c || old || onlyMail())) return { id: u, send: p => post(u, p) }; if (!c) return null;
    const go = async p => { if (!c.local) return post(c.url, { ...p, ban: c.ban, key: c.key }); try { return await c.school(p); } catch (e) { return e?.galleryMessage ? { ok: false, msg: e.galleryMessage } : null; } };
    return { id: c.url + ' ' + c.ban, cls: c, send: async (p, open) => { const r = await go({ act: 'mail', mail: open === undefined ? p : { ...p, open } }); return r?.ok ? r : null; }, rooms: () => go({ act: 'rooms' }) };
  }
  const MAIL = () => { try { const v = localStorage.getItem('coopMail') || ''; return OK.test(v) && v !== PUB ? v : ''; } catch { return ''; } };
  let turn = 0; function show(title, html) { turn++; dlg.oncancel = null; dlg.innerHTML = `<h2><span></span><button type="button" data-x aria-label="닫기">✕</button></h2>${html}`; dlg.querySelector('h2 span').textContent = title; dlg.querySelector('[data-x]').onclick = () => { dlg.oncancel?.(); dlg.close(); }; if (!dlg.open) dlg.showModal(); return s => dlg.querySelector(s); }
  /* 음악이 없으면 방을 못 연다. 단추를 꺼 두면 고장난 것 같으니, 누르면 할 곳으로 데려간다 */
  const needSong = (...bs) => { for (const b of bs) { b.textContent = '🎵 음악 고르러 가기'; b.onclick = () => { dlg.oncancel?.(); dlg.close(); const box = document.getElementById('shSecMusic'), at = document.getElementById('songChoices'); box.open = true; box.scrollIntoView({ block: 'nearest' }); at.classList.add('coachRing', 'coachPulse'); setTimeout(() => at.classList.remove('coachRing', 'coachPulse'), 5000); toast('🎵 여기서 음악을 고르고, ✂ 구간을 나눈 뒤 다시 «🤝 같이 만들기»를 눌러요'); }; } };
  const again = ($d, list) => { for (const s of list) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pri'; b.textContent = `↩ ${call(s.no)}에 이어서 ${s.host ? '(방장)' : ''}`; b.onclick = () => s.host ? openRoom(s) : joinRoom(s.no, s); $d('[data-again]').append(b); } $d('[data-again]').hidden = !list.length; };
  const cutTip = '✂ 방을 열려면 먼저 시간표에서 구간을 나눠 두세요. 한 사람이 하나씩 맡아요.';
  const needSplit = () => { dlg.oncancel?.(); dlg.close(); const at = $('tlCut') || $('shTl'); at?.scrollIntoView({ block: 'nearest' }); at?.classList.add('coachRing', 'coachPulse'); setTimeout(() => at?.classList.remove('coachRing', 'coachPulse'), 5000); window.toast?.(secs().length ? cutTip : '🎵 방을 열려면 먼저 ① 음악을 고르고, ✂ 구간을 나눠 주세요.'); };
  const need = n => n < 2 ? `<p>${n ? cutTip : '🎵 방을 열려면 먼저 ① 음악을 고르고, ✂ 구간을 나눠 주세요.'}</p>` : '';
  const tryOut = () => { if (secs().length < 2) return needSplit(); dlg.close(); practice(true, String(1000 + Math.floor(Math.random() * 9000))); };
  /* 초대 링크로 왔을 때: 어느 방인지 보여 주고 한 번만 누른다 */
  const homeMail = () => { if (via() === 'open' && window.classLink?.()) try { sessionStorage.removeItem('coopVia'); } catch { } };      // 우리 반 학생이 초대를 그만두면 다시 우리 반으로
  function invited(no) { const $d = show('🤝 같이 만들기', `<div class="hi"><div>${spot(no)[0]}</div><b>${word(no)}</b></div><div class="row"><button type="button">다른 방 보기</button><button type="button" class="pri">🚪 들어가기</button></div>`), [a, b] = dlg.querySelectorAll('.row button'); a.onclick = () => { homeMail(); door(); }; dlg.oncancel = homeMail; b.onclick = () => joinRoom(no); b.focus(); }
  /* 우리 반 링크로 이어져 있을 때: 열린 방을 눌러 들어간다. 창이 열려 있는 동안 4초마다 새로 본다 */
  async function classDoor(w) {
    const n = secs().length, list = (await saved()).filter(s => s.via === w.id), $d = show('🤝 같이 만들기', `${PIC}<div data-again class="sub"></div><h3>🚪 우리 반에 열린 방</h3><div class="rooms" role="status"><p>⏳ 찾는 중이에요…</p></div><div class="two one"><div><b>👑 내가 방장 하기</b><small>친구들이 만든 구간이 내 컴퓨터에 모여요</small><button type="button" class="pri" data-open>방 열기</button></div></div>${need(n)}<div class="sub"><button type="button" data-try>🧪 혼자 연습해 보기</button></div>`), t = turn;
    again($d, list); $d('[data-open]').onclick = () => openRoom(); $d('[data-try]').onclick = tryOut; $d('[data-try]').hidden = !n; if (!n) needSong($d('[data-open]'));
    for (let was = ''; dlg.open && t === turn; await nap(4000)) {
      const r = await w.rooms(), box = $d('.rooms'); if (!dlg.open || t !== turn) return;
      if (r && !r.ok && /알 수 없는 요청|반과 주소/.test(r.msg)) { old = true; if (MAIL()) return door(); box.innerHTML = '<p>🔧 아직 준비가 안 됐어요. 선생님이 우리 반 시트를 새 버전으로 바꾸면 쓸 수 있어요.</p>'; $d('[data-open]').disabled = true; return; }
      const rooms = r?.ok ? r.rooms.filter(x => !list.some(s => s.host && s.no === x.no)) : null, key = JSON.stringify(rooms); if (key === was) continue; was = key;
      if (!rooms) { box.innerHTML = '<p></p>'; box.firstChild.textContent = r?.msg || '📡 인터넷을 확인해 주세요. 이어지면 저절로 나와요.'; continue; }
      box.innerHTML = rooms.length ? '' : '<p>아직 없어요. 방장이 방을 열면 여기에 나타나요.</p>';
      for (const x of rooms) { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.innerHTML = `<i>${spot(x.no)[0]}</i><b>${word(x.no)}</b>`; s.textContent = '👥 ' + x.n + '명' + (x.song ? ' · 🎵 ' + x.song : ''); b.append(s); b.onclick = () => joinRoom(x.no); box.append(b); }
    }
  }
  async function door(want = '') {
    const w = way(); if (want && w) return invited(want); if (w?.cls) return classDoor(w);
    const n = secs().length, trial = '<div class="sub"><button type="button" data-try>🧪 혼자 연습해 보기</button></div>';
    if (!w) { const b = show('🤝 같이 만들기', `${PIC}<p>🔗 선생님이 준 우리 반 링크를 먼저 열어 주세요.</p>${need(n)}${trial}`)('[data-try]'); b.disabled = !n; b.onclick = tryOut; return; }
    const old = (await saved()).filter(s => s.via === w.id);
    const $d = show('🤝 같이 만들기', `${PIC}<div data-again class="sub"></div><div class="two"><div><div class="big">👑</div><b>방 열기</b><small>친구들이 만든 구간이 내 컴퓨터에 모여요</small><button type="button" class="pri" data-open>방 열기</button></div><div><div class="big">🚪</div><b>들어가기</b><small><input inputmode="numeric" maxlength="${w.pub ? 6 : 4}" placeholder="${w.pub ? '000000' : '0000'}" aria-label="방 번호 ${w.pub ? '여섯' : '네'} 자리"></small><button type="button" data-join>들어가기</button></div></div>${need(n)}${w.pub ? '<p class="tip">📶 같은 와이파이에 있는 친구와 할 수 있어요.<br>🏫 수업에서는 선생님이 준 우리 반 링크로 들어오면 열린 방이 바로 보여요.</p>' : ''}${trial}`);
    again($d, old);
    const num = $d('.two input'); $d('[data-try]').hidden = !n; $d('[data-try]').onclick = tryOut; $d('[data-open]').onclick = () => openRoom(); if (!n) needSong($d('[data-open]'));
    const join = () => { if (num.value.length !== num.maxLength || /\D/.test(num.value)) { num.value = ''; num.focus(); num.placeholder = w.pub ? '여섯 자리' : '네 자리'; return; } joinRoom(num.value); }; $d('[data-join]').onclick = join; num.onkeydown = e => { if (e.key === 'Enter') join(); };
  }
  function ask(title, text, yes, no, f) { turn++; dlg.innerHTML = `<h2></h2><p></p><div class="row"><button type="button" class="pri"></button><button type="button"></button></div>`; dlg.querySelector('h2').textContent = title; dlg.querySelector('p').textContent = text; const [a, b] = dlg.querySelectorAll('.row button'); a.textContent = yes; b.textContent = no; a.onclick = () => dlg.close(); b.onclick = () => { dlg.close(); f(); }; dlg.showModal(); }

  /* ───── 진짜 방 ─────
     내 화면의 구간(ShowCoop.secs)과 규칙(net.me)을 맞춘다. shown = 마지막으로 서로 같았던 내용 → 이것과 다르면 «내가 고친 것».
     방장: 고친 것은 그대로 원본. 받은 것은 화면에 쓰고 이 컴퓨터에 남긴 뒤에야 «반영됨» 이라고 답한다.
     대원: 내가 맡은 구간에서 고친 것만 보낸다. 나머지는 방장 것을 따라간다.                                   */
  const { Host, Member, BOSS } = window.Coop, HOUR = 36e5, now = () => Date.now(), KEEP = 'coop.room.', man = k => ({ icon: FACE[k][0], name: FACE[k][1], color: FACE[k][2] });
  async function post(url, p) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(p), signal: c.signal })).json(); return r.bad ? null : r; } catch { return null; } finally { clearTimeout(t); } }
  /* 가려진 창에서도 느려지지 않는 시계 */
  let clock; const wake = new Map(); let wid = 0;
  function useTimers() {
    clock?.terminate?.();
    clock = null;
    for (const { resolve, end } of wake.values()) setTimeout(resolve, Math.max(0, end - performance.now()));
    wake.clear();
  }
  function nap(ms) {
    if (clock === undefined) {
      let url;
      try {
        url = URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])']));
        clock = new Worker(url);
        clock.onmessage = e => { wake.get(e.data)?.resolve(); wake.delete(e.data); };
        clock.onerror = e => { e.preventDefault?.(); useTimers(); };
      } catch { useTimers(); }
      finally { if (url) URL.revokeObjectURL(url); }
    }
    return new Promise(resolve => {
      if (!clock) return setTimeout(resolve, ms);
      wake.set(++wid, { resolve, end: performance.now() + ms });
      try { clock.postMessage([wid, ms]); } catch { useTimers(); }
    });
  }
  /* 닫혀도 이어서: 방마다 이 컴퓨터에 남긴다 (6시간). 다른 창에서 쓰고 있는 자리는 빼고 보여 준다 */
  const hold = who => navigator.locks ? new Promise(ok => navigator.locks.request('coop.' + who, { ifAvailable: true }, l => l ? new Promise(free => ok(free)) : ok(null)).catch(() => ok(() => { }))) : Promise.resolve(() => { });
  async function saved(all) {
    const busy = new Set(((await navigator.locks?.query().catch(() => null))?.held || []).map(l => l.name)), out = [];
    for (const key of Object.keys(localStorage).filter(k => k.startsWith(KEEP))) { let s; try { s = JSON.parse(localStorage.getItem(key)); } catch { } if (!s || now() - s.at > 6 * HOUR) { localStorage.removeItem(key); continue; } if (!busy.has('coop.' + s.who) && (all || !s.out)) out.push(s); }
    return out.sort((a, b) => b.at - a.at);
  }
  function keep(N, out = 0) {
    const m = N.me, v = { host: N.host, no: N.no, via: N.via.id, who: m.who, out, ...(N.host ? { n: m.n, people: m.people, alts: m.alts, parts: [...m.parts].map(([id, p]) => ({ id, ...p })), show: E().snapshot() } : { k: m.sure ? m.k : 0, boss: m.boss, mine: [...m.mine], asks: m.asks, ask: m.ask, before: N.before?.name || '', show: N.in ? E().snapshot() : null }) }, t = JSON.stringify(v);
    if (N.kept === t && now() - N.keptAt < 60000) return true; try { localStorage.setItem(KEEP + m.who, JSON.stringify({ at: now(), ...v })); N.kept = t; N.keptAt = now(); return true; } catch { return false; }
  }
  /* 방장은 편지마다 «우리 반에 열린 방» 에 보일 것을 같이 적는다. 닫을 때는 지운다 */
  const sign = N => !N.host || !N.me ? undefined : N.me.over ? null : { song: [...String(N.me.about?.n || '').replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, '').trim()].slice(0, 40).join('') || '이름 없는 곡', n: 1 + Object.values(N.me.people).filter(p => !p.bye).length };
  const base = N => ({ slim: N.via.pub, mail: p => N.via.send(p, sign(N)), now, room: (N.via.pub ? 'open' : 'show') + N.no, who: N.who });
  const waitBox = (title, text) => { const $d = show(title, '<p></p><div class="row"><button type="button">그만두기</button></div>'); $d('p').textContent = text; return $d; };
  const oops = (title, text) => { const $d = show(title, '<p></p><div class="row"><button type="button" class="pri">알겠어요</button></div>'); $d('p').textContent = text; $d('.row button').onclick = () => dlg.close(); };

  async function openRoom(s) {
    if (!s && secs().length < 2) return needSplit();
    const N = { host: true, via: way(), no: s?.no, who: s?.who || secret(), shown: new Map(), typed: new Map(), at: new Map() }; let stop = false; const $d = waitBox('👑 방 열기', '⏳ 방을 여는 중이에요…'); $d('.row button').onclick = () => { stop = true; dlg.close(); }; dlg.oncancel = () => { stop = true; };
    N.free = await hold(N.who); if (!N.free) return oops('👑 방 열기', '이 방은 다른 창에서 열려 있어요.');
    try {
      await E().key();
      if (s && !E().same(s.show)) { await E().backup('이어서 열기 전 작업 ' + stamp()); await E().back({ state: s.show }); await E().key(); }
    } catch (e) { N.free(); return oops('👑 방 열기', e.say || '곡을 준비하지 못했어요. 다시 해 주세요.'); }
    const used = new Set(s || !N.via.cls ? [] : ((await N.via.rooms())?.rooms || []).map(r => spot(r.no)));      // 다른 방과 그림이 겹치지 않게
    for (let i = 0; i < 6 && !stop; i++) {
      let clash = false; if (!s) for (let j = 0; j < 200; j++) { N.no = String((N.via.pub ? 1e5 : 1000) + crypto.getRandomValues(new Uint32Array(1))[0] % (N.via.pub ? 9e5 : 9000)); if (!used.has(spot(N.no))) break; }
      N.me = new Host({ ...base(N), parts: s?.parts || secs().map(x => ({ id: x.id, code: E().body(x) })), people: s?.people, n: s?.n, alts: s?.alts, about: E().about(), busy: () => { clash = true; }, onsave: (id, body, alt) => { if (!alt) { E().write([{ id, body }]); N.shown.set(id, body); } return keep(N); }, oncut: (id, k, t) => recut(N, id, k, t) });
      for (const [id, p] of N.me.parts) N.shown.set(id, p.code); scan(N, true); N.link?.stop(); N.link = window.CoopLink.host(N.me);
      if (await N.me.sync()) {
        if (stop) { N.me.over = 1; await N.me.sync().catch(() => false); break; }
        dlg.oncancel = null; dlg.close(); net = N; room = { host: true, no: N.no, me: 0, people: new Map(), parts: new Map() }; keep(N); tick(N, true); if (s) window.toast?.('↩ ' + call(N.no) + '을 이어서 열었어요'); return run(N); }
      if (!clash || stop) break;
      if (s) {
        s = null; N.who = secret();
        const free = await hold(N.who);
        if (!free) break;
        N.free(); N.free = free;
      }
    }
    N.link?.stop(); N.free(); if (!stop) oops('👑 방 열기', N.via.off ? '지금은 우리 반 링크로 들어왔을 때만 방을 열 수 있어요.' : N.via.full ? '지금은 열린 방이 많아서 더 열 수 없어요. 잠시 뒤에 다시 해 주세요.' : '연결하지 못했어요. 인터넷을 확인하고 다시 해 주세요.');
  }
  const stamp = () => new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\s/g, ' ');

  /* 기다리다 그만두면(quit) 자리를 돌려준다 */
  async function joinRoom(no, s) {
    const t = turn, via = way(), mine = (await saved(true)).filter(x => x.no === no && x.via === via.id);
    if (!dlg.open || t !== turn) return;
    s ||= mine.find(x => !x.host);
    const boss = mine.find(x => x.host && !x.out); if (boss && !(s?.at > boss.at)) return openRoom(boss);      // 내가 방장이던 방의 번호를 넣었다. 대원으로 들어가면 기다릴 방장이 없다
    const N = { host: false, no, via, who: s?.who || secret(), shown: new Map(), typed: new Map(), at: new Map(), own: new Set(), old: s }; const $d = waitBox(call(no), '⏳ 방장을 찾는 중이에요…'), quit = () => { clearInterval(N.lost); N.gone = true; N.link?.stop(); N.free?.(); homeMail(); if (!N.me) return; if (via.pub && N.me.met && !N.me.other) { N.me.bye = 1; N.me.byMail().finally(() => { N.me.dead = true; }); } else N.me.dead = true; };
    $d('.row button').onclick = () => { quit(); dlg.close(); }; dlg.oncancel = quit;
    N.free = await hold(N.who); if (!N.free) { homeMail(); return oops(call(no), '이 방은 다른 창에서 열려 있어요.'); } if (N.gone) return N.free();
    N.me = new Member({ ...base(N), k: s?.k, mine: s?.mine, asks: s?.asks, ask: s?.ask, boss: s?.boss }); N.link = window.CoopLink.member(N.me);
    const from = now(); N.lost = setInterval(() => { if (N.gone) return clearInterval(N.lost); if (now() - from < 15000) return; if (!N.in && !N.gone && dlg.open) $d('p').textContent = via.off ? '지금은 우리 반 링크로 들어왔을 때만 같이 만들 수 있어요.' : !N.me.age ? '📡 인터넷에 이어지는 중이에요. 이어지면 저절로 들어가요.' : (N.me.met || s) && !(N.me.age[0] <= 25) ? '👑 방 번호는 맞아요. 방장이 지금 자리에 없어요. 방장이 방으로 돌아오면 저절로 들어가요.' : via.pub && N.me.sure && N.me.met ? now() - from < 25000 ? '⏳ 방장을 찾았어요. 두 컴퓨터를 잇는 중이에요…' : '👑 방장은 찾았는데 두 컴퓨터가 바로 이어지지 않아요. 같은 와이파이인지 확인해 주세요. 이어지면 저절로 들어가요.' : N.me.miss > 1 ? '📡 연결되지 않아요. 인터넷을 확인해 주세요. 이어지면 저절로 들어가요.' : N.me.met ? '⏳ 방장을 찾았어요. 대답을 기다리는 중이에요…' : '아직 못 찾았어요. ' + (via.cls ? '' : '방 번호가 맞는지, ') + '방장이 방을 열어 두었는지 확인해 주세요. 찾으면 저절로 들어가요.'; }, 1000);
    return run(N);
  }

  async function run(N) {
    while (!N.gone) {
      await N.me.sync(); if (N.gone) break;
      if (!N.host) { if (N.me.full && !N.in) { N.gone = N.me.dead = true; N.link.stop(); N.free(); homeMail(); return oops(call(N.no), '방이 가득 찼어요. 대원은 6명까지 들어갈 수 있어요.'); } try { if (await settle(N) === false) return; } catch (e) { N.gone = N.me.dead = true; N.link.stop(); N.free(); if (net === N) { net = room = null; paint(); E().refresh(); } homeMail(); return oops(call(N.no), e.say || '방장의 곡을 여는 데 실패했어요. 다시 들어와 주세요.'); } }
      if (N.in || N.host) tick(N);
      const t = now(), f = N.me.fast; while (!N.gone && N.me.fast === f && now() - t < N.me.next()) { await nap(150); if (!N.gone && (N.in || N.host)) { scan(N); tick(N); } }
    }
  }

  /* 내가 고친 것 찾기. all 이면 치는 중인 것까지 */
  function scan(N, all) {
    const m = N.me, have = new Set();
    for (const s of secs()) {
      have.add(s.id); const b = E().body(s), old = N.shown.get(s.id); if (b === old) continue;
      if (N.host) { if (!m.parts.has(s.id)) m.add(s.id, b); else if (!all && now() - (N.typed.get(s.id) || 0) < 600) continue; else { m.set(s.id, b); N.at.set(s.id, now()); } N.shown.set(s.id, b); continue; }
      if (m.parts.get(s.id)?.owner === m.k) { if (!all && now() - (N.typed.get(s.id) || 0) < 600) continue; m.edit(s.id, b); N.shown.set(s.id, b); }
      else if (!N.own.has(s.id) && m.parts.has(s.id)) { const p = m.parts.get(s.id).code; N.shown.set(s.id, p); E().write([{ id: s.id, body: p }]); }      // 남의 구간은 방장 것으로 되돌린다
    }
    if (N.host) { for (const id of [...m.parts.keys()]) if (!have.has(id)) { m.parts.delete(id); N.shown.delete(id); } m.about = E().about(); }
  }
  /* 더 이어질 수 없는 방. 방 안이면 평소처럼 나가고, 아직 밖이면 전에 만들던 것을 «저장한 작업»에 남긴다 */
  async function stray(N, inside, why) {
    if (inside) { await out(true, why); return false; } N.gone = N.me.dead = true; clearInterval(N.lost); N.link.stop(); homeMail(); let name = '', now1, moved = false;
    if (N.old?.show) try { const want = '같이 만든 곡 · ' + word(N.no) + ' (' + stamp() + ')'; now1 = await E().backup('같이 만들기 전 작업 ' + stamp()); moved = true; if (await E().back({ state: N.old.show }) && E().same(N.old.show)) { await E().backup(want); name = want; localStorage.removeItem(KEEP + N.who); } } catch { }
    if (moved) try { if (await E().back(now1) && now1) await E().forget(now1.name); } catch { }      // 무슨 일이 있어도 만들던 화면으로
    N.free(); oops(call(N.no), why + (name ? ' 만들던 것은 «저장한 작업»에 «' + name + '»으로 남겨 두었어요.' : '')); return false;
  }
  /* 대원: 방장이 보낸 곡을 화면에 맞춘다 */
  async function settle(N) {
    const m = N.me; if (m.other && !N.in && N.old?.out) { N.gone = m.dead = true; N.link.stop(); localStorage.removeItem(KEEP + N.who); N.free(); joinRoom(N.no); return false; }      // 전에 나온 방과 번호만 같은 새 방
    if (m.other) return stray(N, N.in, '이 번호는 이제 다른 방이에요. 방장에게 새 초대를 받아 주세요.'); if (m.over && !N.in && (!N.old || m.slim && !m.about || !m.sure)) return stray(N, false, '이 방은 방장이 닫았어요.'); if (!m.sure) return; if (!m.about) return;
    const own = new Set([...m.parts].filter(([, p]) => p.owner === m.k).map(([id]) => id)), rows = f => m.about.s.filter(x => m.parts.has(x[0])).map(([id, name, start, end]) => ({ id, name, start, end, body: f(id) }));
    if (!N.in) {
      if (dlg.open && dlg.querySelector('p')) dlg.querySelector('p').textContent = '🎵 곡을 펼치는 중이에요…'; clearInterval(N.lost); dlg.oncancel = e => e?.preventDefault(); dlg.querySelectorAll('button').forEach(b => b.disabled = true);
      const first = rows(id => own.has(id) && m.mine.get(id)?.code || m.parts.get(id).code);
      if (N.old?.show) await E().key();
      N.before = N.old?.show && !N.old.out && E().same(N.old.show) ? N.old.before ? { name: N.old.before } : null : await E().backup('같이 만들기 전 작업 ' + stamp()); if (N.gone) return false;
      net = N; room = { host: false, no: N.no, me: m.k, people: new Map(), parts: new Map() }; await E().open(m.about, first); for (const r of first) N.shown.set(r.id, r.body); N.own = own; N.in = true; clearInterval(N.lost); dlg.oncancel = null; if (dlg.open) dlg.close(); tick(N, true);
      window.toast?.('🤝 ' + call(N.no) + '에 들어왔어요. 만들던 곡은 «저장한 작업»에 있어요'); return;
    }
    if (N.last !== m.n + '.' + m.last[0] || [...own].join() !== [...N.own].join()) {
      N.last = m.n + '.' + m.last[0]; const now1 = new Map(secs().map(s => [s.id, E().body(s)]));
      const list = rows(id => { const mineNow = now1.has(id) && now1.get(id) !== N.shown.get(id); if (mineNow && N.own.has(id)) { if (own.has(id)) return null; m.edit(id, now1.get(id)); } if (own.has(id) && m.mine.has(id)) return null; N.shown.set(id, m.parts.get(id).code); return m.parts.get(id).code; });
      N.own = own; E().write(list, true); E().meta(m.about);
      if (N.cut && !m.asks.some(a => a[1] === 4)) { const b = secs().find(s => s.id === N.cut + 'b'); N.cut = ''; if (b) E().select(b.id); window.toast?.(b ? '✂ 한 번 더 나눴어요. 뒤쪽 구간을 골라 두었어요' : '✂ 방장이 구간을 바꿔서 나누지 못했어요. 다시 해 보세요'); }
    }
    if (m.over) { await out(true); return false; }
  }

  /* 규칙 → 화면 */
  function tick(N, force) {
    if (net !== N || !room) return; const m = N.me; if (!N.host) {
      E().meta(m.about); const a4 = m.asks.find(a => a[1] === 4), a5 = m.asks.find(a => a[1] === 5);
      if (a4) { if (!N.cutAt) N.cutAt = now(); else if (now() - N.cutAt > 20000) { m.asks = m.asks.filter(a => a[1] !== 4); N.cut = ''; N.cutAt = 0; window.toast?.('⏳ 방장 응답이 없어 구간 나누기를 취소했어요'); } } else N.cutAt = 0;
      if (!N.joining && a5) N.joining = { id: a5[0], at: now(), sent: true };
      if (N.joining) {
        const j = N.joining, b = j.id + 'b', ok = m.parts.get(j.id)?.owner === m.k && m.parts.get(b)?.owner === m.k, alt = [j.id, b].some(id => m.note[id]?.ok === false && m.note[id].at >= j.at);
        if (!ok || alt || j.sent && !m.asks.some(a => a[0] === j.id && a[1] === 5)) N.joining = null;
        else if (!j.sent && !m.mine.has(j.id) && !m.mine.has(b)) { m.claim(j.id, 5); j.sent = true; j.at = now(); }
        else if (now() - j.at > 20000) { m.asks = m.asks.filter(a => !(a[0] === j.id && a[1] === 5)); N.joining = null; window.toast?.('⏳ 방장 응답이 없어 다시 합치기를 취소했어요'); }
      }
    }
    const typing = s => E().body(s) !== N.shown.get(s.id); room.me = N.host ? 0 : m.k; room.people = new Map(); room.parts = new Map();
    const seen = k => N.host ? m.near.has(k) || (m.age?.[k] ?? 999) < 60 : k ? true : !!m.fast || !(m.age?.[0] > 25);
    for (const k of [0, ...Object.keys(m.people || {}).map(Number)]) room.people.set(k, { ...man(k), way: (N.host ? m.near.has(k) : m.fast) ? 'fast' : m.slim ? 'wait' : 'mail', off: k !== room.me && (!seen(k) || !!m.people?.[k]?.bye) });
    for (const s of secs()) {
      const p = m.parts.get(s.id), own = p && p.owner === (N.host ? BOSS : m.k); if (!p) continue; let state = N.host ? own && typing(s) ? 'edit' : own && N.at.has(s.id) ? 'done' : 'same' : own && typing(s) ? 'edit' : m.state(s.id);
      const cut = !N.host && (m.asks.some(a => a[1] === 4 && a[0] === s.id || a[1] === 5 && (a[0] === s.id || a[0] + 'b' === s.id)) || !!N.joining && (N.joining.id === s.id || N.joining.id + 'b' === s.id));
      room.parts.set(s.id, { owner: p.owner === BOSS ? 0 : p.owner || null, done: p.done || 0, state, at: N.host ? N.at.get(s.id) : m.note[s.id]?.at, wait: !N.host && m.asks.some(a => a[0] === s.id && a[1] < 2), cut, alts: N.host ? m.alts.filter(a => a.id === s.id).length : 0 });
    }
    const ok = keep(N); if (N.host) m.unsaved = !ok;
    room.trouble = !ok ? (N.host ? '⚠ 저장 공간이 가득 찼어요. «저장한 작업» 에서 안 쓰는 것을 지워 주세요' : '⚠ 저장 공간이 부족해 이 컴퓨터에 보관하지 못했어요. 창을 닫지 말고 맨 위 «💾 저장»으로 받거나 코드를 복사해 두세요') : m.miss > 1 ? '📡 인터넷이 끊겼어요. 쓰던 것은 이 컴퓨터에 남아 있어요. 이어지면 저절로 보내요' : N.host && !m.slim && m.sent.length > 88000 ? '⚠ 곡 코드가 너무 길어서 친구들에게 보내지 못해요. 코드를 줄여 주세요' : !N.host && m.slim && !m.fast ? '📡 방장과 연결이 끊겼어요. 쓰던 것은 이 컴퓨터에 남아 있어요. 이어지면 저절로 보내요' : !N.host && room.people.get(0).off ? '👑 방장이 자리를 비웠어요. 돌아오면 저절로 이어져요' : '';
    const locks = JSON.stringify([...room.parts].map(([id, p]) => [id, p.owner, !!p.cut])), all = JSON.stringify([[...room.parts], [...room.people], room.trouble]); if (force || N.locks !== locks) { N.locks = locks; E().refresh(); } if (force || N.seen !== all) { N.seen = all; paint(); }
  }
  /* 나가기. 대원은 방의 곡을 «저장한 작업»에 남기고 만들던 곡으로 돌아간다 */
  async function out(closed, why) {
    const N = net; if (!N || N.leaving) return; N.leaving = true; if (N.host || !closed) { scan(N, true); if (N.host) N.me.unsaved = !keep(N); else keep(N, 1); } N.gone = true; bar.querySelectorAll('button').forEach(b => b.disabled = true);
    let sent; if (N.host) { N.me.over = 1; sent = await Promise.race([N.me.sync(), nap(9000)]).catch(() => false); if (N.me.near.size) await nap(900); }
    else if (!closed) { N.me.bye = 1; await Promise.race([N.me.sync(), nap(4000)]); }      // 나간다고 알리면서 남은 것도 보낸다
    N.me.dead = true; N.link.stop(); if (N.host && sent) localStorage.removeItem(KEEP + N.who);
    if (!N.host) {
      const left = N.me.mine.size, name = '같이 만든 곡 · ' + word(N.no) + ' (' + stamp() + ')'; let saved = false, ok = true;
      try { saved = !!(await E().backup(name)); if (saved) { if (closed) localStorage.removeItem(KEEP + N.who); room = net = null; if (await E().back(N.before)) { if (N.before) await E().forget(N.before.name); } else ok = false; } } catch { ok = false; }
      room = net = null; oops(why ? call(N.no) : closed ? '👑 방장이 방을 닫았어요' : '🚪 방에서 나왔어요', (why ? why + ' ' : '') + (saved ? '같이 만든 곡은 «저장한 작업»에 «' + name + '»으로 남겨 두었어요.' + (ok ? N.before ? ' 화면은 들어오기 전에 만들던 곡으로 돌아왔어요.' : '' : ' 들어오기 전에 만들던 곡도 «저장한 작업»에 있어요.') : '⚠ 저장 공간이 부족해 같이 만든 곡을 저장하지 못했어요. 지금 화면에서 맨 위 «💾 저장»으로 파일로 저장해 주세요.' + (N.before ? ' 들어오기 전에 만들던 곡은 «저장한 작업»에 있어요.' : '')) + (closed && left ? ' ⚠ 마지막에 고친 것은 방장에게 가지 못했어요.' + (saved ? ' 이 컴퓨터의 «' + name + '»에는 들어 있어요.' : '') : ''));
    }
    if (N.via.pub && window.classLink?.()) sessionStorage.removeItem('coopVia');      // 초대로 «모두의 우편함» 방에 다녀온 우리 반 학생
    N.free(); room = net = null; paint(); E().refresh();
  }
  /* 맡은 구간을 한 번 더 나누기(t초) · 다시 합치기(t 없음). 방장 컴퓨터에서 바꾸고 모두에게 보낸다 */
  function recut(N, id, k, t) {
    const m = N.me, s = secs().find(x => x.id === id); if (!s) return;
    if (t != null) { const b = E().cut(id, t); if (!b) return; m.add(b.id, E().body(b)); m.give(b.id, k); N.shown.set(b.id, E().body(b)); }
    else { const b = E().half(s); if (!b || m.parts.get(b.id)?.owner !== k || !E().join(s)) return; m.set(id, E().body(s), BOSS); m.parts.get(id).done = 0; N.shown.set(id, E().body(s)); m.parts.delete(b.id); N.shown.delete(b.id); }
    m.about = E().about(); if (keep(N) === false) m.unsaved = true;
  }
  const claim = id => { if (!net) { const p = part(id); p.owner = room.me; p.state = 'same'; paint(); E().refresh(); return; } if (net.host) net.me.give(id, BOSS); else net.me.claim(id, 1); tick(net); };
  const finish = (id, on) => { if (!net) { part(id).done = on; paint(); return; } scan(net, true); if (net.host) net.me.parts.get(id).done = on; else net.me.claim(id, on ? 2 : 3); tick(net); };
  const drop = id => { if (!net) { const p = part(id); clearTimeout(p.t); Object.assign(p, { owner: null, state: 'same', done: 0 }); paint(); E().refresh(); return; } scan(net, true); if (net.host) net.me.give(id, 0); else net.me.claim(id, 0); tick(net); };
  /* 주인이 바뀐 뒤 도착한 글: 덮어쓰지 않고 따로 둔 «다른 안» */
  function alts(id) {
    const m = net.me, a = m.alts.find(x => x.id === id), s = secs().find(x => x.id === id); if (!a) return; const who = a.k === 7 ? ['👋', '나간 친구'] : FACE[a.k] || FACE[0], $d = show('📄 다른 안', '<p></p><pre></pre><div class="row"><button type="button" class="pri">이걸로 바꾸기</button><button type="button">버리기</button></div>');
    $d('p').textContent = `${who[0]} ${who[1]}의 «${s?.name || '지워진 구간'}»이에요. ${a.was ? '바꾸기 전 코드예요. 다시 누르면 되돌려요.' : '맡은 사람이 바뀐 뒤에 도착해서 따로 두었어요.'}`; $d('pre').textContent = JSON.parse(a.code)[0] || '(비어 있음)'; const [yes, no] = dlg.querySelectorAll('.row button'), end = () => { keep(net); dlg.close(); tick(net, true); };
    yes.disabled = !s; yes.onclick = () => { const was = E().body(s); m.set(id, a.code); a.code = was; [a.k, a.was] = a.was ? [a.was.k, 0] : [0, { k: a.k }]; N0(id); end(); }; no.onclick = () => { m.alts.splice(m.alts.indexOf(a), 1); end(); };
  }
  const N0 = id => { const c = net.me.parts.get(id).code; net.shown.set(id, c); E().write([{ id, body: c }]); };
  /* 초대 링크에는 방까지 들어 있다. 반 링크로 이어진 방이면 우리 반 연결도 같이 되니 링크 하나로 끝난다 */
  async function invite() { const c = net.via.cls, at = location.origin + location.pathname, u = c ? at + '?' + new URLSearchParams({ gal: c.url, ban: c.ban }) + '#' + new URLSearchParams({ gkey: c.key, room: room.no }) : at + '#' + new URLSearchParams({ coop: net.via.id, room: room.no }); try { await navigator.clipboard.writeText(u); window.toast?.('🔗 복사했어요. 친구에게 보내 주세요'); } catch { const $d = show('🔗 초대 링크', '<p>이 주소를 복사해서 친구에게 보내 주세요.</p><input readonly>'); $d('input').value = u; $d('input').select(); } }

  /* 연습 방: 가짜 친구가 구간을 맡고 다 했다고 한다. 곡과 코드는 바꾸지 않는다 */
  function practice(host, no) {
    if (secs().length < 2) return needSplit();
    const me = host ? 0 : 1, man = k => ({ icon: FACE[k][0], name: FACE[k][1], color: FACE[k][2], way: k === 3 ? 'mail' : 'fast' });
    room = { host, no, me, practice: true, people: new Map(), parts: new Map(secs().map(s => [s.id, { owner: null, state: 'same' }])) }; room.people.set(me, man(me)); if (!host) room.people.set(0, man(0));
    const friends = [1, 2, 3].filter(k => k !== me); friends.forEach((k, n) => later(900 + n * 1100, () => { room.people.set(k, man(k)); paint(); }));
    friends.forEach((k, n) => { const s = secs()[n + 1]; if (!s) return; later(3200 + n * 1200, () => { const p = part(s.id); if (p.owner === null) { p.owner = k; paint(); } }); later(9500 + n * 4000, () => { const p = part(s.id); if (p.owner === k) { p.done = 1; paint(); } }); });
    paint(); E().refresh();
  }
  const mine = id => !!room && part(id).owner === room.me, busy = () => room ? secs().filter(s => ['edit', 'send', 'box', 'offline', 'away'].includes(part(s.id).state)) : [];
  function edited(id) {
    if (net) { net.typed.set(id, now()); if (mine(id)) tick(net); return; }
    if (!mine(id)) return; const p = part(id); p.done = 0; p.state = 'edit'; clearTimeout(p.t); const go = (ms, st, f) => p.t = setTimeout(() => { if (!room) return; p.state = st; if (st === 'done') p.at = new Date(); paint(); f?.(); }, ms);
    if (room.host) go(700, 'done'); else go(900, 'send', () => go(900, 'box', () => go(1800, 'done'))); paint();
  }
  function leave() {
    const b = busy(), left = net?.host ? net.me.alts.filter(a => !a.was).length : 0, others = room.host ? [...room.people].filter(([k, p]) => k && !p.off).length : 0, bye = net ? () => out() : () => { timers.forEach(clearTimeout); timers = []; for (const p of room.parts.values()) clearTimeout(p.t); room = null; paint(); E().refresh(); };
    if (b.length) ask('아직 나가면 안 돼요', '«' + b.map(s => s.name).join('», «') + '» 반영이 아직 안 끝났어요.', '기다릴게요', '그래도 나갈래요', bye); else if (left) ask('«다른 안»이 ' + left + '개 남아 있어요', '방을 닫으면 «다른 안»은 사라져요. 구간을 눌러 «📄 다른 안»에서 먼저 볼 수 있어요.', '먼저 볼게요', '그래도 닫을래요', bye); else if (others) ask('친구 ' + others + '명이 아직 방에 있어요', '방을 닫으면 친구들이 고친 것이 반영되지 않아요.', '계속 할게요', '그래도 닫을래요', bye); else if (net && !room.host) ask('방에서 나갈까요?', '같은 방에 다시 들어오면 이어서 할 수 있어요.', '계속 할게요', '나갈래요', bye); else bye();
  }
  function paint() {
    if (!room) btn.textContent = '🤝 같이 만들기'; btn.hidden = !!room; bar.hidden = !room; document.body.classList.toggle('coOn', !!room);
    const b = busy(); if (room) {
      bar.innerHTML = `<div class="top"><span data-no="${room.no}"><b>${call(room.no)}</b>${net && !net.via.cls ? ` · ${room.no}번` : ''}</span>${net && room.host && !net.via.cls?.local ? '<button type="button" class="lk">🔗 초대</button>' : ''}<button type="button" class="bye">🚪 나가기</button></div><div class="who">${[...room.people].sort((a, b) => a[0] - b[0]).map(([k, p]) => `<span class="${p.off ? 'off' : ''}" style="background:${p.color}" title="${k === room.me ? '나' : p.off ? '자리를 비웠어요' : k === 0 || room.host ? WAY[p.way][1] : ''}">${p.icon} ${p.name}${k === room.me ? ' (나)' : p.off ? ' 💤' : room.host || k === 0 ? ' ' + WAY[p.way][0] : ''}</span>`).join('')}</div><div class="say${b.length || room.trouble ? ' now' : ''}">${room.trouble ? room.trouble : b.length ? '⏳ 반영 중이에요. 창을 닫지 마세요' : room.host ? '👑 친구들 구간이 여기에 저장돼요' : '✔ 내가 고친 것은 모두 반영됐어요'}</div>${room.practice ? '<div class="try">🧪 연습 방 · 친구는 가짜예요</div>' : ''}`; bar.querySelector('.bye').onclick = leave; if (bar.querySelector('.lk')) bar.querySelector('.lk').onclick = invite;
    }
    foot(); E()?.redraw();
  }
  const why = s => !room || !s ? '' : mine(s.id) ? part(s.id).cut ? '⏳ 방장 컴퓨터에서 구간을 바꾸는 중이에요' : '' : part(s.id).owner == null ? '✋ 먼저 시간표 위의 «내가 맡을게요»를 눌러요' : '🔒 ' + (room.people.get(part(s.id).owner)?.name || '친구') + '의 구간이에요. ▶ 재생으로 볼 수 있어요';
  /* 한 번 더 나눈 두 쪽을 모두 내가 맡았으면 앞쪽 구간 */
  const pair = s => { const a = E().half(s) ? s : secs().find(x => E().half(x) === s); return a && mine(a.id) && mine(a.id + 'b') ? a : null; };
  /* 시간표 머리줄: 고른 구간의 주인과 «고침 → 보냄 → 반영됨» */
  function foot() {
    const s = room && E().cur(), empty = $('pouchTrayEmpty'); if (empty) empty.textContent = why(s) || '여기에 블록을 담아요'; step.hidden = !s; if (!s) { step.dataset.k = ''; return; } const p = part(s.id), who = room.people.get(p.owner), v = SAY[p.state], key = [room.me, s.id, s.hasMotion, p.owner, p.done, p.state, +p.at || 0, p.wait, p.cut, p.alts, pair(s)?.id].join(); if (step.dataset.k === key) return; step.dataset.k = key; step.innerHTML = '';
    const add = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; step.append(b); };
    if (p.alts) add('📄 다른 안 ' + p.alts, () => alts(s.id));
    if (p.owner === null || p.owner === undefined) { if (p.wait) { step.insertAdjacentHTML('beforeend', '<small>⏳ 방장에게 맡겠다고 알리는 중이에요</small>'); return; } add('✋ 내가 맡을게요', () => claim(s.id)); step.insertAdjacentHTML('beforeend', '<small>아직 맡은 사람이 없어요</small>'); return; }
    if (p.owner !== room.me) { step.insertAdjacentHTML('beforeend', `<em style="background:${who?.color};color:#fff">${who?.icon} ${who?.name}</em><small>${p.done ? '🙌 다 했어요' : '✏️ 만드는 중'} · 🔒 보기만 해요${p.state === 'alt' ? ' · 내가 고친 것은 방장이 «다른 안»으로 따로 두었어요' : ''}</small>`); if (net?.host) add('🔓 비우기', () => ask('이 구간을 비울까요?', '맡은 사람을 빼고 다른 사람이 맡을 수 있게 해요. 만든 코드는 그대로 있어요.', '그대로 둘게요', '비울래요', () => drop(s.id))); return; }
    if (p.cut) { step.insertAdjacentHTML('beforeend', '<small>⏳ 방장 컴퓨터에서 구간을 바꾸는 중이에요</small>'); return; }
    add(p.done ? '↩ 다시 할게요' : '🙌 다 했어요', () => finish(s.id, p.done ? 0 : 1)); if ((p.state === 'same' || p.state === 'done') && !p.done && !p.wait) add('↪ 그만 맡기', () => drop(s.id)); if (!room.host && pair(s)) add('🔗 다시 합치기', () => CoopUI.uncut(s));
    if (!v) { if (!s.hasMotion) step.insertAdjacentHTML('beforeend', '<small>' + (room.host || E().half(s) || /b$/.test(s.id) ? '내 구간이에요. 동작을 넣어 보세요' : '내 구간이에요. ✂ 나누기로 한 번 더 나눌 수 있어요') + '</small>'); return; }
    step.insertAdjacentHTML('beforeend', ['✏️ 고침', v[1] === 'no' ? '📤 못 보냄' : '📤 보냄', v[2] === 'ok' ? '👑 반영됨 ✔' : '👑 반영'].map((t, i) => (room.host && i === 1 ? '' : (i ? `<u class="${v[i]}"></u>` : '') + `<em class="${v[i]}">${t}</em>`)).join('') + (v[3] ? `<small>${v[3]}</small>` : '')); step.lastElementChild.title = p.state === 'done' && p.at ? new Date(p.at).toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' }) + '에 방장 컴퓨터에 저장됐어요' : p.state === 'box' ? '방장 컴퓨터가 가져가는 중이에요' : '';
  }
  window.CoopUI = {
    on: () => !!room, edited, foot, why: () => why(E().cur()), guest: () => !!room && !room.host,
    /* 곡을 통째로 바꾸는 일은 방에서 나간 뒤에. 대원이 들을 음악 파일을 고르는 것(listen)은 된다 */
    stay(listen) { if (!room || room.practice || listen && !room.host && !net?.me.about?.song?.cut) return false; window.toast?.('🤝 같이 만드는 중이에요. 먼저 🚪 방에서 나간 뒤에 해 주세요.'); return true; },
    /* 구간 합치기: 다른 사람이 맡은 구간은 안 된다 */
    join(...two) { if (!room || two.every(s => part(s.id).owner == null || mine(s.id))) return true; window.toast?.('친구가 맡은 구간은 합칠 수 없어요.'); return false; },
    locked: s => !!room && !!s && (!mine(s.id) || !!part(s.id).cut),
    /* 방장이 나눌 수 없는 구간: 친구가 맡았을 때만 (아무도 안 맡았으면 나눠도 된다) */
    taken: s => !!room && !!s && !mine(s.id) && part(s.id).owner != null,
    /* 대원은 맡은 구간만, 한 번만 더 나눈다 */
    cut(t) {
      const say = x => window.toast?.(x), s = secs().find(x => t >= x.start && t < x.end); if (!s) return; if (!mine(s.id)) return say('✋ 내가 맡은 구간만 나눌 수 있어요.');
      if (part(s.id).cut) return; if (/b$/.test(s.id) || secs().some(x => x.id === s.id + 'b')) return say('✂ 이미 한 번 더 나눈 구간이에요.'); if (!E().canCut(s, t)) return say('✂ 구간 끝에서 0.2초 넘게 떨어진 곳에서 눌러요');
      if (!net) { const b = E().cut(s.id, t); Object.assign(part(b.id), { owner: room.me }); paint(); E().refresh(); } else { scan(net, true); net.me.claim(s.id, 4, t); net.cut = s.id; net.cutAt = now(); tick(net); }
    },
    uncut(s) {
      const a = s && pair(s); if (!a) return window.toast?.('🔗 내가 한 번 더 나눈 구간만 다시 합칠 수 있어요.'); if (part(a.id).cut || part(a.id + 'b').cut || !confirm('나눈 두 구간을 다시 합칠까요?\n두 클립의 코드가 이어 붙어요.')) return;
      if (!net) { E().join(a); paint(); E().refresh(); } else { scan(net, true); net.joining = { id: a.id, at: now(), sent: false }; tick(net); }
    },
    /* 경계를 옮기는 건 방장만 */
    edge(g = {}) { if (!room || room.host) return true; if (g.told) return false; g.told = true; window.toast?.('구간 경계는 👑 방장만 옮길 수 있어요.'); return false; },
    look(s) { if (!room) return null; let p = room.parts.get(s.id); if (!p) room.parts.set(s.id, p = { owner: null, state: 'same' }); const w = room.people.get(p.owner); return w ? { fill: w.color, text: w.icon + ' ' + s.name + (p.done ? '  🙌' : ['send', 'box'].includes(p.state) ? '  📤' : p.state === 'done' ? '  ✔' : '  ✏️') } : { fill: '#26344f', text: '✋ ' + s.name }; }
  };
  addEventListener('beforeunload', e => { if (!net || net.gone) return; scan(net, true); tick(net); if (!keep(net) || busy().length || net.me.mine?.size || room.host && [...room.people].some(([k, p]) => k && !p.off)) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('pagehide', () => { if (net && !net.gone) { scan(net, true); keep(net); } });
  /* 링크(# 뒤 — 서버로 가지 않는 자리)로 받은 우편함 주소와 방 번호 */
  let want = '';
  { const h = new URLSearchParams(location.hash.slice(1)), u = h.get('coop') || ''; if (h.has('coop') || h.has('room')) { const no = h.get('room'), good = /^\d{4}(\d\d)?$/.test(no); h.delete('coop'); h.delete('room'); history.replaceState(history.state, '', location.pathname + location.search + (h.size ? '#' + h : '')); if (!u) { try { sessionStorage.removeItem('coopVia'); } catch { } want = good ? no : 'open'; } else if (u === 'open') { try { sessionStorage.setItem('coopVia', 'open'); } catch { } want = good ? no : 'open'; } else if (OK.test(u) && (!MAIL() || MAIL() === u || confirm('다른 «같이 만들기» 링크예요. 이 링크로 바꿀까요?'))) { try { localStorage.setItem('coopMail', u); sessionStorage.setItem('coopVia', 'mail'); } catch { } want = good ? no : 'open'; } }
    else if (via() === 'open' && /[?&]gal=/.test(performance.getEntriesByType('navigation')[0]?.name || '')) sessionStorage.removeItem('coopVia'); }      // 같은 탭에서 우리 반 링크를 다시 열면 우리 반으로
  function mount() { const sum = $('shSecEd')?.querySelector('summary'), head = $('tlSel'); if (!sum || !head || !window.ShowCoop) return setTimeout(mount, 300); btn.onclick = e => { e.preventDefault(); e.stopPropagation(); door(); }; sum.append(btn); sum.after(bar); head.after(step); paint(); saved().then(l => { if (l.length && !room) { btn.textContent = '↩ ' + call(l[0].no) + '에 이어서'; } }); if (want) { document.querySelector('#modeTabs [data-m="show"]')?.click(); $('shSecEd').open = true; setTimeout(() => door(want === 'open' ? '' : want), 400); } }
  mount();
})();
