/* 공연 «👥 같이 만들기» 화면. 지금은 «연습 방»(가짜 친구)만 있다 — 진짜 연결은 room 을 채우는 쪽만 바꿔 끼운다.
   room = { host, no, me, people: Map(번호 → {icon, name, color, way}), parts: Map(구간 id → {owner, done, state, at}) }
   state: same · edit · send · box · done · offline · away · alt */
(() => {
  const $ = i => document.getElementById(i), FACE = [['👑', '방장', '#7356c4'], ['🐰', '토끼', '#b5628a'], ['🐢', '거북이', '#2f8a68'], ['🦊', '여우', '#b8692f'], ['🐧', '펭귄', '#3d78b5'], ['🐱', '고양이', '#8c7a2c'], ['🐻', '곰', '#8a5a44']];
  const WAY = { fast: ['⚡', '직접 이어졌어요. 바로 반영돼요'], mail: ['📮', '우편함으로 가요. 10초쯤 걸려요'] };
  const SAY = { edit: ['now', '', '', ''], send: ['ok', 'now', '', ''], box: ['ok', 'ok', 'now', ''], offline: ['ok', 'no', '', '인터넷이 끊겼어요. 이어지면 저절로 보내요'], away: ['ok', 'ok', 'no', '방장이 자리를 비웠어요. 돌아오면 저절로 반영돼요'], alt: ['ok', 'ok', 'no', '주인이 바뀌어 «다른 안»으로 두었어요'], done: ['ok', 'ok', 'ok', ''] };
  let room = null, timers = [];
  const E = () => window.ShowCoop, later = (ms, f) => timers.push(setTimeout(f, ms)), part = id => room?.parts.get(id) || { owner: null }, secs = () => E().secs();
  const css = document.createElement('style'); css.textContent = `
#coBtn{margin-left:auto}#shSecEd>summary{display:flex;align-items:center;gap:6px}#shSecEd>summary::before{flex:none}
#coBar{margin:4px 6px 8px;padding:8px 10px;border-radius:9px;background:#1a2340;border:1px solid #4a5a88;font-size:13px}#coBar[hidden],#coStep[hidden],#coDlg [hidden]{display:none!important}
#coBar .top{display:flex;align-items:center;gap:8px}#coBar .top b{font-size:17px;letter-spacing:2px;color:#ffd166}#coBar .top button{margin-left:auto;padding:4px 10px;font-size:12.5px}
#coBar .who{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#coBar .who span{padding:3px 9px;border-radius:99px;color:#fff;white-space:nowrap}#coBar .say{margin-top:8px;padding:4px 8px;border-radius:7px;background:#17402b;color:#c9f7dc}#coBar .say.now{background:#5a4108;color:#fff0c9;font-weight:700}#coBar .try{margin-top:6px;color:#ffd9a0;font-size:12px}
#coStep{display:flex;align-items:center;gap:0;font-size:12.5px;flex-wrap:wrap}#coStep button{margin-right:8px;padding:3px 10px!important}#coStep em{font-style:normal;padding:2px 9px;border-radius:99px;background:#232c42;color:#8f9cc0;white-space:nowrap}#coStep em.ok{background:#1f5a3c;color:#c9f7dc}#coStep em.now{background:#6b4d08;color:#ffe6a6}#coStep em.no{background:#6e2a22;color:#ffd3cb}
#coStep u{width:22px;height:3px;background:#2c3a5a;position:relative;overflow:hidden;text-decoration:none}#coStep u.ok{background:#3f9c69}#coStep u.now::after{content:"";position:absolute;inset:0;width:10px;background:#ffd166;animation:coRun .9s linear infinite}@keyframes coRun{from{left:-10px}to{left:22px}}#coStep small{margin-left:8px;color:#cfe0ff}
#coDlg{border:1px solid #4f9cff;border-radius:16px;padding:18px 20px;background:#121a2e;color:#e8ecf5;word-break:keep-all;width:min(560px,92vw);box-sizing:border-box}#coDlg::backdrop{background:#0009}#coDlg h2{margin:0;font-size:18px;display:flex;align-items:center}#coDlg h2 button{margin-left:auto}#coDlg p{margin:10px 0;font-size:14px;line-height:1.6}
#coDlg .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}#coDlg .two>div{border:1px solid #3a4a78;border-radius:12px;padding:14px;text-align:center;background:#182240}#coDlg .two b{display:block;font-size:15px;margin:2px 0 4px}#coDlg .two small{display:block;color:#b8c5e6;font-size:12.5px;min-height:34px}#coDlg .big{font-size:30px}#coDlg .two button{width:100%;margin-top:8px;padding:9px}#coDlg input{width:100%;box-sizing:border-box;padding:7px;font-size:18px;letter-spacing:5px;text-align:center;background:#0d1322;color:#fff;border:1px solid #4a5a88;border-radius:8px}
#coDlg svg{display:block;width:100%;height:auto;margin-top:12px}#coDlg .pri{background:#4f9cff;border-color:#4f9cff;color:#fff;font-weight:700}#coDlg .row{display:flex;gap:8px;justify-content:flex-end}
@keyframes coFly{0%{transform:translate(0,0);opacity:0}15%{opacity:1}80%{transform:translate(var(--x),var(--y));opacity:1}100%{transform:translate(var(--x),var(--y));opacity:0}}#coDlg .fly{animation:coFly 2.8s ease-in-out infinite}
@media(max-width:520px){#coDlg .two{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){#coDlg .fly,#coStep u.now::after{animation:none}}`; document.head.append(css);
  const PIC = `<svg viewBox="0 0 520 118" role="img" aria-label="세 사람이 만든 구간이 방장 컴퓨터에 모여 한 곡이 되는 그림">${[[20, '🐰', '#b5628a'], [108, '🐢', '#2f8a68'], [196, '🦊', '#b8692f']].map(([x, i, c], n) => `<g transform="translate(${x} 22)"><rect width="68" height="44" rx="6" fill="#0d1322" stroke="#5a6a98"/><rect x="12" y="16" width="44" height="13" rx="3" fill="${c}"/><path d="M-6 50h80l-6 8H0z" fill="#33405f"/><text x="34" y="82" font-size="18" text-anchor="middle">${i}</text><rect class="fly" style="--x:${342 + n * 44 - x}px;--y:14px;animation-delay:${n * .5}s" x="12" y="16" width="44" height="13" rx="3" fill="${c}"/></g>`).join('')}<path d="M280 48h34m-9-8 9 8-9 8" stroke="#ffd166" stroke-width="3" fill="none"/><g transform="translate(340 14)"><rect width="160" height="62" rx="8" fill="#0d1322" stroke="#ffd166" stroke-width="2"/>${['#b5628a', '#2f8a68', '#b8692f'].map((c, n) => `<rect x="${14 + n * 44}" y="24" width="42" height="13" rx="3" fill="${c}" opacity=".9"/>`).join('')}<path d="M-8 68h176l-8 9H0z" fill="#33405f"/><text x="80" y="98" font-size="18" text-anchor="middle">👑</text></g></svg>`;

  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'coBtn'; btn.textContent = '🤝 같이 만들기'; btn.title = '구간을 나눠 맡아 여러 컴퓨터에서 같이 만들어요';
  const bar = document.createElement('div'); bar.id = 'coBar'; bar.hidden = true; const step = document.createElement('span'); step.id = 'coStep'; step.hidden = true; const dlg = document.createElement('dialog'); dlg.id = 'coDlg'; document.body.append(dlg);

  function door() {
    const n = secs().length;
    dlg.innerHTML = `<h2>🤝 같이 만들기 <button type="button" data-x aria-label="닫기">✕</button></h2>${PIC}<div class="two"><div><div class="big">👑</div><b>방 열기</b><small>친구들이 만든 구간이 내 컴퓨터에 모여요</small><button type="button" class="pri" data-open>방 열기</button></div><div><div class="big">🚪</div><b>들어가기</b><small><input inputmode="numeric" maxlength="4" placeholder="0000" aria-label="방 번호 네 자리"></small><button type="button" data-join>들어가기</button></div></div>${n < 2 ? `<p>${n ? '✂ 먼저 시간표에서 구간을 나눠 두면 한 사람이 하나씩 맡을 수 있어요.' : '🎵 먼저 ① 음악을 고르고, ✂ 구간을 나눠 주세요.'}</p>` : ''}<p style="color:#ffd9a0">🧪 지금은 연습 방이에요. 다른 컴퓨터와는 아직 이어지지 않아요.</p>`;
    dlg.querySelector('[data-x]').onclick = () => dlg.close(); dlg.querySelectorAll('[data-open],[data-join]').forEach(b => b.disabled = !n); dlg.querySelector('[data-open]').onclick = () => { dlg.close(); practice(true, String(1000 + Math.floor(Math.random() * 9000))); };
    const num = dlg.querySelector('input'), join = () => { if (!/^\d{4}$/.test(num.value)) { num.focus(); num.placeholder = '네 자리'; return; } dlg.close(); practice(false, num.value); }; dlg.querySelector('[data-join]').onclick = join; num.onkeydown = e => { if (e.key === 'Enter') join(); }; dlg.showModal();
  }
  function ask(title, text, yes, no, f) { dlg.innerHTML = `<h2></h2><p></p><div class="row"><button type="button" class="pri"></button><button type="button"></button></div>`; dlg.querySelector('h2').textContent = title; dlg.querySelector('p').textContent = text; const [a, b] = dlg.querySelectorAll('.row button'); a.textContent = yes; b.textContent = no; a.onclick = () => dlg.close(); b.onclick = () => { dlg.close(); f(); }; dlg.showModal(); }

  /* 연습 방: 가짜 친구가 구간을 맡고 다 했다고 한다. 곡과 코드는 바꾸지 않는다 */
  function practice(host, no) {
    const me = host ? 0 : 1, man = k => ({ icon: FACE[k][0], name: FACE[k][1], color: FACE[k][2], way: k === 3 ? 'mail' : 'fast' });
    room = { host, no, me, practice: true, people: new Map(), parts: new Map(secs().map(s => [s.id, { owner: null, state: 'same' }])) }; room.people.set(me, man(me)); if (!host) room.people.set(0, man(0));
    const friends = [1, 2, 3].filter(k => k !== me); friends.forEach((k, n) => later(900 + n * 1100, () => { room.people.set(k, man(k)); paint(); }));
    friends.forEach((k, n) => { const s = secs()[n + 1]; if (!s) return; later(3200 + n * 1200, () => { const p = part(s.id); if (p.owner === null) { p.owner = k; paint(); } }); later(9500 + n * 4000, () => { const p = part(s.id); if (p.owner === k) { p.done = 1; paint(); } }); });
    paint(); E().refresh();
  }
  const mine = id => !!room && part(id).owner === room.me, busy = () => room ? secs().filter(s => ['edit', 'send', 'box', 'offline', 'away'].includes(part(s.id).state)) : [];
  function edited(id) {
    if (!mine(id)) return; const p = part(id); p.done = 0; p.state = 'edit'; clearTimeout(p.t); const go = (ms, st, f) => p.t = setTimeout(() => { if (!room) return; p.state = st; if (st === 'done') p.at = new Date(); paint(); f?.(); }, ms);
    if (room.host) go(700, 'done'); else go(900, 'send', () => go(900, 'box', () => go(1800, 'done'))); paint();
  }
  function leave() {
    const b = busy(), others = room.host ? room.people.size - 1 : 0, out = () => { timers.forEach(clearTimeout); timers = []; for (const p of room.parts.values()) clearTimeout(p.t); room = null; paint(); E().refresh(); };
    if (b.length) ask('아직 나가면 안 돼요', '«' + b.map(s => s.name).join('», «') + '» 반영이 아직 안 끝났어요.', '기다릴게요', '그래도 나갈래요', out); else if (others) ask('친구 ' + others + '명이 아직 방에 있어요', '방을 닫으면 친구들이 고친 것이 반영되지 않아요.', '계속 할게요', '그래도 닫을래요', out); else out();
  }
  function paint() {
    btn.hidden = !!room; bar.hidden = !room; document.body.classList.toggle('coOn', !!room);
    const b = busy(); if (room) {
      bar.innerHTML = `<div class="top">🤝 방 <b>${room.no}</b> ${room.host ? '👑 방장' : '대원'}<button type="button">🚪 나가기</button></div><div class="who">${[...room.people].sort((a, b) => a[0] - b[0]).map(([k, p]) => `<span style="background:${p.color}" title="${k === room.me ? '나' : k === 0 || room.host ? WAY[p.way][1] : ''}">${p.icon} ${p.name}${k === room.me ? ' (나)' : room.host || k === 0 ? ' ' + WAY[p.way][0] : ''}</span>`).join('')}</div><div class="say${b.length ? ' now' : ''}">${b.length ? '⏳ 반영 중이에요. 창을 닫지 마세요' : room.host ? '👑 친구들 구간이 여기에 저장돼요' : '✔ 내가 고친 것은 모두 반영됐어요'}</div>${room.practice ? '<div class="try">🧪 연습 방 · 친구는 가짜예요</div>' : ''}`; bar.querySelector('button').onclick = leave;
    }
    foot(); E()?.redraw();
  }
  /* 시간표 머리줄: 고른 구간의 주인과 «고침 → 보냄 → 반영됨» */
  function foot() {
    const s = room && E().cur(); step.hidden = !s; if (!s) return; const p = part(s.id), who = room.people.get(p.owner), v = SAY[p.state], key = [s.id, p.owner, p.done, p.state, +p.at || 0].join(); if (step.dataset.k === key) return; step.dataset.k = key; step.innerHTML = '';
    const add = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; step.append(b); };
    if (p.owner === null || p.owner === undefined) { add('✋ 내가 맡을게요', () => { p.owner = room.me; p.state = 'same'; paint(); E().refresh(); }); step.insertAdjacentHTML('beforeend', '<small>아직 맡은 사람이 없어요</small>'); return; }
    if (p.owner !== room.me) { step.insertAdjacentHTML('beforeend', `<em style="background:${who?.color};color:#fff">${who?.icon} ${who?.name}</em><small>${p.done ? '🙌 다 했어요' : '✏️ 만드는 중'} · 🔒 보기만 해요</small>`); return; }
    add(p.done ? '↩ 다시 할게요' : '🙌 다 했어요', () => { p.done = p.done ? 0 : 1; paint(); });
    if (!v) { if (!s.hasMotion) step.insertAdjacentHTML('beforeend', '<small>내 구간이에요. 동작을 넣어 보세요</small>'); return; }
    step.insertAdjacentHTML('beforeend', ['✏️ 고침', v[1] === 'no' ? '📤 못 보냄' : '📤 보냄', v[2] === 'ok' ? '👑 반영됨 ✔' : '👑 반영'].map((t, i) => (room.host && i === 1 ? '' : (i ? `<u class="${v[i]}"></u>` : '') + `<em class="${v[i]}">${t}</em>`)).join('') + (v[3] ? `<small>${v[3]}</small>` : '')); step.lastElementChild.title = p.state === 'done' && p.at ? p.at.toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' }) + '에 방장 컴퓨터에 저장됐어요' : p.state === 'box' ? '방장 컴퓨터가 가져가는 중이에요' : '';
  }
  window.CoopUI = {
    on: () => !!room, edited, foot,
    locked: s => !!room && !!s && !mine(s.id),
    /* 구간을 나누고 옮기는 건 방장만 */
    edge(g = {}) { if (!room || room.host) return true; if (g.told) return false; g.told = true; window.toast?.('구간 나누기와 옮기기는 👑 방장만 할 수 있어요.'); return false; },
    look(s) { if (!room) return null; let p = room.parts.get(s.id); if (!p) room.parts.set(s.id, p = { owner: null, state: 'same' }); const w = room.people.get(p.owner); return w ? { fill: w.color, text: w.icon + ' ' + s.name + (p.done ? '  🙌' : ['send', 'box'].includes(p.state) ? '  📤' : p.state === 'done' ? '  ✔' : '  ✏️') } : { fill: '#26344f', text: '✋ ' + s.name }; }
  };
  addEventListener('beforeunload', e => { if (room && !room.practice && busy().length) { e.preventDefault(); e.returnValue = ''; } });
  function mount() { const sum = $('shSecEd')?.querySelector('summary'), head = $('tlSel'); if (!sum || !head || !window.ShowCoop) return setTimeout(mount, 300); btn.onclick = e => { e.preventDefault(); e.stopPropagation(); door(); }; sum.append(btn); sum.after(bar); head.after(step); paint(); }
  mount();
})();
