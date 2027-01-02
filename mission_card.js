/* 🎯 공통 미션 카드 — 조종·공연(그리고 앞으로 조립·보정) 미션이 같은 모양·같은 단추로 보이게 한다 (2026-12-18)
   · 코드 탭의 «코딩 미션» 카드(missions.js)와 같은 색·자리·단추 이름(💡 힌트 1/2 · ☰ 목록 · ▴ 접기 · ✕ 닫기)을 쓴다.
   · 점수는 없다. 완료 ✓ 와 장 배지만 센다. 힌트를 써도 불이익이 없다. 진짜 로봇이 필요한 «선택» 미션은 n/N 에 넣지 않는다.
   · 장(章)을 모두 끝내면 1~2초 조용한 축하(🎉 야호!)가 뜬다 — 소리 없음, 수업을 방해하지 않게. (window.MissionCard.cheer 는 코드 미션도 쓴다)
   사용: const mc = MissionCard.create({ mode:'ctrl', key:'ctrl_mission_done', btnId:'ctMisBtn', missions:[{id,chapter,title,story,goal,checks,hints,done,optional}], onStart(i), onStop() });
         mc.update([true,false,…]) — 지금 미션의 체크 칸 상태(한 번 켜지면 유지). */
(function () {
  const $ = id => document.getElementById(id), main = $('main');
  if (!main || window.MissionCard) return;
  const css = document.createElement('style');
  css.textContent = `
.mCard{position:absolute;z-index:30;top:calc(var(--barB,50px) + 6px);left:50%;transform:translateX(-50%);width:min(380px,calc(100% - 24px));background:#17213aee;border:1px solid #4a63a0;border-radius:10px;padding:8px 10px;font-size:13px;box-shadow:0 6px 18px #0008;display:none}
.mCard.win{border-color:#3fbf7a;background:#173528ee}.mCard .top{display:flex;align-items:center;gap:6px}.mCard .top b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mCard .top button{padding:1px 7px}.mCard .meta{display:flex;gap:6px;margin-top:4px}.mCard .learn{font-size:11px;color:#9fd4ff;border:1px solid #3d5d8f;border-radius:9px;padding:0 6px;flex:none}
.mCard .story{color:#a9b8d8;margin:4px 0 2px;font-size:12px}.mCard .story.who{display:flex;gap:7px;align-items:flex-start}.mCard .story .pxFace{width:36px;height:36px;border-width:1px}
.mCard .goal{font-weight:700;color:#fff}
.mCard .body{max-height:calc(calc(100vh / var(--z)) - 140px);max-height:calc(calc(100dvh / var(--z)) - 140px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
#side :is(.mCard,#msnCard){position:static!important;transform:none!important;width:auto!important;margin:0 0 9px}
.mCard .mArt{margin:6px 0 2px;line-height:0}
.mCard .say{margin-top:5px;padding:4px 7px;border-radius:6px;background:#3a2d10;border:1px solid #b5862c;font-size:12px;color:#ffd166;line-height:1.4}
.mBadge{font-size:11px;font-weight:700;color:#e9fff3;background:#1f6b45;border:1px solid #3fbf7a;border-radius:9px;padding:0 6px;flex:none;white-space:nowrap}.mPick .row b .mBadge{margin-left:5px}.mCard .need{display:flex;gap:5px;flex-wrap:wrap;margin:5px 0 2px}
.mCard .need span{padding:1px 8px;border-radius:10px;background:#1b2540;border:1px solid #3a4a6e;font-size:12px;color:#cfe0ff}.mCard .need span.ok{background:#16603f;border-color:#54debb;color:#fff}
.mCard .hint{margin-top:5px;font-size:12px;color:#bfe3ff}.mCard .acts{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap}
.mCard .acts button{padding:3px 6px;font-size:11.5px;white-space:nowrap;flex:none}.mCard .acts .list{margin-left:auto}.mCard.fold .body{display:none}
.mBtn{white-space:nowrap}.mBtn.on{background:#4f9cff;color:#071427}
.mPick{position:fixed;z-index:60;width:min(320px,calc(92vw / var(--z)));max-height:min(calc(70vh / var(--z)),520px);overflow:auto;background:#17213a;border:1px solid #3b4d7a;border-radius:10px;padding:8px 10px;box-shadow:0 10px 30px #000a;font-size:13px}
.mPick h4{margin:0 0 6px;font-size:13px;color:#cfe0ff}.mPick .row{display:flex;align-items:center;gap:6px;margin:5px 0}
.mPick .row b{flex:none;width:96px;color:#9fb3da;font-weight:600;font-size:12px}.mPick .chips{display:flex;flex-wrap:wrap;gap:4px}
.mPick .chips button{min-width:30px;padding:3px 7px;border-radius:14px;font-size:12px}.mPick .chips button.done{background:#1f5a3a;border-color:#3fbf7a}.mPick .chips button.cur{outline:2px solid #ffd166}
.mPick .tip{color:#8fa0c4;font-size:11.5px;margin-top:6px}
.mReset{position:fixed;z-index:70;width:250px;background:#17213a;border:1px solid #a05050;border-radius:10px;padding:9px 10px;font-size:12.5px;color:#d7def0;box-shadow:0 10px 30px #000a}
.mReset b{display:block;margin-bottom:4px;color:#ffb0b0}.mReset .row{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}.mReset .danger{background:#7a2626;border-color:#c05050;color:#fff}
#mcCheer{position:fixed;right:16px;top:56px;transform-origin:right top;z-index:99990;pointer-events:none;text-align:left;font-weight:800;color:#fff;text-shadow:0 2px 12px #000c;animation:mcPop 1.9s ease both}
#mcCheer .big{font-size:32px}#mcCheer .sm{font-size:15px;margin-top:4px;color:#ffe08a}
@keyframes mcPop{0%{opacity:0;transform:translateY(-10px) scale(.7)}15%{opacity:1;transform:scale(1.06)}30%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-8px) scale(1)}}
@media (prefers-reduced-motion:reduce){#mcCheer{animation:mcFade 1.9s ease both}@keyframes mcFade{0%,100%{opacity:0}15%,80%{opacity:1}}}`;
  document.head.appendChild(css);

  /* 장 클리어 축하 — 소리 없이 1~2초 */
  function flyStars(card, score, flights) {
    if (!score?.offsetWidth || !card?.offsetWidth || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = card.getBoundingClientRect(), b = score.getBoundingClientRect();
    const x = b.left + 21, y = b.top + b.height / 2;
    const dx = a.right - 24 - x, dy = a.top + 32 - y;
    for (let i = 0; i < 4; i++) {
      const star = document.createElement('span');
      star.textContent = '⭐';
      star.setAttribute('aria-hidden', 'true');
      star.style.cssText = 'position:fixed;pointer-events:none;z-index:99991;font-size:20px;line-height:20px;left:' + (x-10) + 'px;top:' + (y-10) + 'px';
      document.body.append(star);
      const frames = Array.from({length: 17}, (_, j) => {
        const t = j / 16, u = 1 - t;
        return {transform: 'translate(' + (dx*u) + 'px,' + (dy*u - (100+i*42)*u*t) + 'px) scale(' + (0.6 + 0.6*Math.sin(Math.PI*t)) + ')'};
      });
      const flight = star.animate(frames, {duration: 580, delay: i*45, fill: 'both'});
      flights.push(flight);
      flight.oncancel = () => star.remove();
      flight.onfinish = () => {
        star.remove();
        if (i === 3 && score.offsetWidth) score.animate({scale: ['1','1.2','1']}, 260);
      };
    }
  }

  /* 휴대폰(세로)에서는 카드를 3D 위가 아니라 왼쪽(아래) 칸 맨 위에 둔다 — 3D 를 다 덮지 않게 */
  const phone = matchMedia('(max-width:900px) and (orientation:portrait)');
  window.PhoneSeat = el => {
    const side = $('side'), line = $('stageLine');
    if (phone.matches) {
      if (el.parentElement !== side) { if (line?.parentElement === side) line.after(el); else side.prepend(el); el.scrollIntoView({ block: 'nearest' }); }
      return true;
    }
    if (el.parentElement === side) main.append(el);
    return false;
  };

  let stopCheer;
  function cheer(chapterName, card, score) {
    stopCheer?.();
    const d = document.createElement('div'); d.id = 'mcCheer'; d.setAttribute('role', 'status');
    d.innerHTML = '<div class="big">🎉 야호!</div><div class="sm">' + String(chapterName).replace(/</g, '&lt;') + ' 클리어 🏅</div>';
    document.body.append(d);
    const place = () => {
      const mr = main.getBoundingClientRect();
      d.style.right = (innerWidth - mr.right + 16) + 'px';
      let top = mr.top + 56;
      const obstacles = [...document.querySelectorAll('#main > button, .mCard, #msnCard, #msnBoard')]
        .map(el => el.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      for (const r of obstacles) {
        if (r.width && r.right > mr.right - d.offsetWidth - 24 && r.top < top + d.offsetHeight + 6) top = Math.max(top, r.bottom + 12);
      }
      d.style.top = top + 'px';
    };
    place();
    const flights = [];
    flyStars(card, score, flights);
    const timer = setInterval(place, 100);
    const cleanup = () => {
      observer.disconnect();
      clearInterval(timer);
      clearTimeout(end);
      for (const flight of flights) {
        flight.onfinish = null;
        flight.effect.target.remove();
        flight.cancel();
      }
      d.remove();
      stopCheer = null;
    };
    const mode = document.body.dataset.mode;
    const observer = new MutationObserver(() => {
      if (document.body.dataset.mode !== mode) cleanup();
    });
    observer.observe(document.body, {attributes: true, attributeFilter: ['data-mode']});
    const end = setTimeout(cleanup, 2000);
    stopCheer = cleanup;
  }

  const wsMissions = window.WorkStorage?.active?.missions;
  const hasWsMissions = Boolean(wsMissions && typeof wsMissions === 'object');
  const cardReaders = new Map();
  function snapshot() {
    const out = hasWsMissions ? { ...wsMissions } : {};
    for (const [key, read] of cardReaders) {
      const list = read();
      if (list.length) out[key] = JSON.stringify(list);
      else delete out[key];
    }
    return out;
  }

  function create(o) {
    const MIS = o.missions, core = () => MIS.filter(m => !m.optional);
    const load = () => {
      try {
        const raw = hasWsMissions ? wsMissions[o.key] : localStorage.getItem(o.key);
        const parsed = JSON.parse(raw || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) { return []; }
    };
    const doneSet = new Set(load().filter(id => MIS.some(m => m.id === id)));
    const syncWs = () => { if (window.WorkStorage) try { WorkStorage.update({ missions: snapshot() }); } catch (_) { } };
    const save = () => {
      syncWs();      // 이 탭의 기록. 다른 탭이 새 작업을 열어도 지워지지 않는다
      try { localStorage.setItem(o.key, JSON.stringify([...doneSet])); } catch (_) { }      // 다음에 새 탭을 열 때 이어 갈 기록
      window.__markWorkDirty?.();
    };
    cardReaders.set(o.key, () => [...doneSet]);
    window.MissionCard.keys.push(o.key);      // 작업 파일에 완료 기록도 함께 담는다 (work_backup.js)
    if (!hasWsMissions) syncWs();
    const chapters = []; MIS.forEach(m => { let c = chapters.find(x => x.name === m.chapter); if (!c) chapters.push(c = { name: m.chapter, list: [], optional: !!m.optional }); c.list.push(m); });
    const hide = 'body:not([data-mode="' + o.mode + '"]) #' + o.btnId + ',body:not([data-mode="' + o.mode + '"]) #' + o.cardId + '{display:none!important}';
    const st = document.createElement('style'); st.textContent = hide; document.head.appendChild(st);
    const card = document.createElement('div'); card.id = o.cardId; card.className = 'mCard'; card.setAttribute('aria-live', 'polite'); main.appendChild(card);
    const btn = document.createElement('button'); btn.type = 'button'; btn.id = o.btnId; btn.className = 'mBtn'; btn.title = (o.title || '이야기를 따라 미션을 풀며 익혀요. 아무 미션이나 골라 시작할 수 있어요.') + ' (오른쪽 클릭: 처음부터 다시 하기)';
    const tour = $('bTabTour'); if (tour) tour.parentElement.insertBefore(btn, tour.nextSibling); else main.appendChild(btn);
    let cur = -1, got = [], hintN = 0, finished = false, notice = '', pick = null;
    /* 코드 주머니가 떠 있으면 그 옆 빈 곳에 놓는다 (코드 탭 미션 카드와 같은 자리). 왼쪽 창 안에 들어간 카드는 그대로 */
    const place = () => {
      const low = cur >= 0 && o.mode !== 'design' && window.PhoneSeat(card);
      if (cur < 0 || document.hidden || low) return;
      const box = $('pouchBox'), m = main.getBoundingClientRect(), p = card.parentElement === main && box && box.offsetParent && box.parentElement === main ? box.getBoundingClientRect() : null;
      let left = '', width = '', top = '';
      if (p && p.width) {
        const right = m.right - p.right, side = right >= p.left - m.left, room = side ? right : p.left - m.left;
        if (room >= 250) { const w = Math.min(380, room - 16); width = Math.round(w) + 'px'; left = Math.round((side ? p.right - m.left : 0) + room / 2) + 'px'; }
      }
      const lab = o.mode === 'lab' && $('labWrap');
      if (lab && lab.offsetParent && !lab.classList.contains('hide') && lab.parentElement === main) {      // 실험 창의 막대와 접기 단추를 가리지 않게 왼쪽 빈 곳에
        const room = lab.getBoundingClientRect().left - m.left - 34;      // 34 = 창 옆 접기 단추
        if (room >= 220) { const w = Math.min(380, room - 16); width = Math.round(w) + 'px'; left = Math.round(8 + w / 2) + 'px'; }
        if (p && p.height < 80) top = Math.round(p.bottom - m.top + 8) + 'px';      // 접어 둔 코드 주머니 아래
      }
      if (o.mode === 'ctrl' && m.width >= 760) left = '202px';      // 로봇과 3D 조종기가 가운데에 있으니 왼쪽에 놓는다
      if (card.style.left !== left) card.style.left = left;
      if (o.mode !== 'ctrl' && card.style.top !== top) card.style.top = top;
      if (card.style.width !== width) card.style.width = width;
    };
    setInterval(place, 300);
    const nDone = () => core().filter(m => doneSet.has(m.id)).length;
    const refreshBtn = () => { btn.textContent = cur >= 0 ? '🎯 미션 닫기' : '🎯 미션 (' + nDone() + '/' + core().length + ')'; btn.classList.toggle('on', cur >= 0); };
    const closePick = () => { pick?.remove(); pick = null; };
    function openPick() {
      if (pick) return closePick();
      pick = document.createElement('div'); pick.className = 'mPick'; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', '미션 고르기');
      pick.innerHTML = '<h4>🕷 ' + (o.heading || '미션') + ' · ' + nDone() + ' / ' + core().length + ' 완료</h4>';
      chapters.forEach((c, ci) => {
        const all = c.list.every(m => doneSet.has(m.id)), row = document.createElement('div'); row.className = 'row';
        row.innerHTML = '<b>' + (all ? '🏅 ' : '') + (c.optional ? '★ ' : '') + c.name.replace(/</g, '&lt;') + (c.list.every(m => m.badge) ? ' <span class="mBadge">' + c.list[0].badge + '</span>' : '') + '</b>';
        const chips = document.createElement('div'); chips.className = 'chips';
        c.list.forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.textContent = String(MIS.indexOf(m) + 1); b.title = m.title; if (doneSet.has(m.id)) b.classList.add('done'); if (MIS.indexOf(m) === cur) b.classList.add('cur'); b.onclick = () => { closePick(); start(MIS.indexOf(m)); }; chips.appendChild(b); });
        row.appendChild(chips); pick.appendChild(row);
      });
      const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '아무 미션이나 골라도 돼요. 힌트를 써도 괜찮아요.' + (chapters.some(c => c.optional) ? (o.optionalTip || ' ★ 는 안 해도 되는 선택 미션이에요.') : ''); pick.appendChild(tip);
      document.body.appendChild(pick);
      const r = btn.getBoundingClientRect(); pick.style.left = Math.max(8, Math.min(innerWidth - pick.offsetWidth - 8, r.left)) + 'px'; pick.style.top = (r.bottom + 6) + 'px';
    }
    function draw() {
      refreshBtn();
      if (cur < 0) { card.style.display = 'none'; return; }
      const m = MIS[cur], fold = card.classList.contains('fold'), next = MIS[cur + 1];
      card.style.display = 'block'; card.className = 'mCard' + (finished ? ' win' : '') + (fold ? ' fold' : '');
      card.textContent = '';
      const top = document.createElement('div'); top.className = 'top';
      top.innerHTML = '<span>' + (finished ? '✅' : '🎯') + '</span><b></b>';
      const meta = document.createElement('div'); meta.className = 'meta';
      meta.innerHTML = '<span class="learn"></span>' + (m.badge ? '<span class="mBadge"></span>' : '');
      if (m.badge) meta.querySelector('.mBadge').textContent = m.badge;
      top.querySelector('b').textContent = (cur + 1) + '. ' + m.title; meta.querySelector('.learn').textContent = m.chapter + (m.optional ? ' · 선택' : '');
      const f = document.createElement('button'); f.type = 'button'; f.textContent = fold ? '▾' : '▴'; f.title = '접기/펴기'; f.onclick = () => { card.classList.toggle('fold'); draw(); };
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = '미션 카드 닫기 (🎯 미션에서 다시 열 수 있어요)'; x.onclick = () => start(-1);
      top.append(f, x); card.append(top);
      const body = document.createElement('div'); body.className = 'body';
      const add = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; body.append(d); return d; };
      body.append(meta);
      const sd = add('story', m.story); if (m.who !== false && window.PixelFace) { sd.insertAdjacentHTML('afterbegin', window.PixelFace(m.who || 'dr')); sd.classList.add('who'); }
      if (finished) add('goal', '🎉 성공! ' + m.done);
      else {
        add('goal', m.goal);
        if (m.note) add('missionNote', m.note);
        if (m.art && window.MissionArt?.html) {
          const artHtml = window.MissionArt.html(m.art);
          if (artHtml) { const ad = document.createElement('div'); ad.className = 'mArt'; ad.innerHTML = artHtml; body.append(ad); }
        } else {
          const small = window.HowStrip?.mission(o.mode, m.id);
          if (small) { const ad = document.createElement('div'); ad.className = 'mArt'; ad.innerHTML = small; body.append(ad); }
        }
        const need = document.createElement('div'); need.className = 'need'; m.checks.forEach((c, i) => { const s = document.createElement('span'); if (got[i]) s.className = 'ok'; s.textContent = (got[i] ? '✓ ' : '') + c; need.append(s); }); body.append(need);
        if (notice) { const sn = add('say', notice); sn.setAttribute('role', 'status'); }
        m.hints.slice(0, hintN).forEach((h, i) => add('hint', '💡 ' + (i + 1) + '단계 · ' + h));
      }
      const acts = document.createElement('div'); acts.className = 'acts';
      const act = (cls, label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; if (cls) b.className = cls; b.textContent = label; b.title = title; b.onclick = fn; acts.append(b); return b; };
      if (!finished && hintN < m.hints.length) act('', '💡 힌트 ' + (hintN + 1) + '/' + m.hints.length, '힌트를 봐도 괜찮아요. 완료 표시는 똑같아요.', () => { hintN++; draw(); });
      if (!finished && hintN >= m.hints.length) { const sb = window.Feedback?.stuckBtn?.(o.key + ':' + m.id, m.title); if (sb) acts.append(sb); }
      const prev = MIS[cur - 1];      // 코드 탭 미션과 같이: ◀ 이전 · 건너뛰기/다음 미션 ▶ · ☰ 목록
      if (prev) act('', '◀ 이전 ' + cur, cur + '. ' + prev.title, () => start(cur - 1));
      if (next) act(finished ? 'pri' : '', (finished ? '다음 미션 ▶ ' : '건너뛰기 ▶ ') + (cur + 2), (cur + 2) + '. ' + next.title, () => start(cur + 1));
      if (finished) act(next ? '' : 'pri', next ? '카드 닫기' : '✔ 모든 미션 끝내기', '미션 카드를 닫아요', () => start(-1));
      act('list', '☰ 목록', '다른 미션 고르기', openPick);
      body.append(acts); card.append(body);
    }
    function start(i) { closePick(); cur = i; got = i >= 0 ? MIS[i].checks.map(() => false) : []; hintN = 0; finished = false; notice = ''; card.classList.remove('fold'); draw(); if (i >= 0) o.onStart?.(i); else o.onStop?.(); }
    function say(text) {
      if (cur < 0 || finished) return;
      const next = text ? String(text) : '';
      if (notice === next) return;
      notice = next;
      draw();
    }
    function update(arr) {
      if (cur < 0 || finished) return;
      let changed = false; arr.forEach((v, i) => { if (v && !got[i]) { got[i] = true; changed = true; } });
      if (changed) notice = '';
      if (got.length && got.every(Boolean)) {
        finished = true; notice = ''; const m = MIS[cur], fresh = !doneSet.has(m.id); doneSet.add(m.id); save(); changed = true;
        const c = chapters.find(x => x.name === m.chapter);
        if (fresh) cheer(c?.list.every(x => doneSet.has(x.id)) ? c.name : m.title);
      }
      if (changed) draw();
    }
    /* 오른쪽 클릭 → 처음부터 다시 하기 (완료 기록 지우기). 카드와 🎯 단추 둘 다에서 열린다 */
    let rs = null; const closeReset = () => { rs?.remove(); rs = null; };
    function askReset(e) {
      e.preventDefault(); closeReset(); closePick();
      rs = document.createElement('div'); rs.className = 'mReset'; rs.setAttribute('role', 'dialog'); rs.setAttribute('aria-label', '처음부터 다시 하기');
      rs.innerHTML = doneSet.size > 0
        ? '<b>↺ 처음부터 다시 하기</b>' + (o.heading || '미션') + ' 완료 기록 ' + doneSet.size + '개를 지우고 처음부터 다시 할까요?<div class="row"><button type="button" class="no">취소</button><button type="button" class="danger yes">↺ 다시 하기</button></div>'
        : '<b>↺ 처음부터 다시 하기</b>아직 완료한 기록이 없어요.<div class="row"><button type="button" class="no">닫기</button></div>';
      document.body.appendChild(rs);
      rs.style.left = Math.max(8, Math.min(innerWidth - 258, e.clientX)) + 'px'; rs.style.top = Math.max(8, Math.min(innerHeight - rs.offsetHeight - 8, e.clientY)) + 'px';
      rs.querySelector('.no').onclick = closeReset;
      const yes = rs.querySelector('.yes'); if (yes) yes.onclick = () => { doneSet.clear(); save(); closeReset(); start(0); };
    }
    card.addEventListener('contextmenu', askReset); btn.addEventListener('contextmenu', askReset);
    document.addEventListener('pointerdown', e => { if (rs && !rs.contains(e.target)) closeReset(); }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeReset(); closePick(); } });
    btn.addEventListener('click', () => { if (cur >= 0) return start(-1); const first = MIS.findIndex(m => !doneSet.has(m.id)); start(first < 0 ? 0 : first); });
    document.addEventListener('pointerdown', e => { if (pick && !pick.contains(e.target) && e.target !== btn && !e.target.closest?.('.mCard .list')) closePick(); }, true);
    new MutationObserver(() => { if (document.body.dataset.mode !== o.mode) { closeReset(); closePick(); if (cur >= 0) start(-1); } }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
    refreshBtn();
    return { start, update, say, current: () => cur, finished: () => finished };
  }
  window.MissionCard = { create, cheer, keys: [], snapshot };
})();
