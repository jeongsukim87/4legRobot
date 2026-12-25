/* 💬 후기 팝업 — 연수생이 화면을 떠나지 않고 좋았던 점·고칠 점을 보낸다.
   보낸 글은 선생님 구글 설문지 «로봇 스튜디오 후기» → 연결된 시트에 쌓인다 (로그인 필요 없음).
   설문지 응답 주소에 조용히 보내므로(no-cors) 화면은 «들어갔는지»를 직접 알 수 없다 — 시트에서 확인한다. */
(function () {
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScf1u_DSE9fjdZoW0E6m3fkDpVLemKJLlvXi-j8N9zM9qdhYw/formResponse';
  const F = { good: 'entry.348222084', fix: 'entry.290259048', star: 'entry.332312717', tab: 'entry.1021301585', ver: 'entry.753095818' };
  const TABS = { asm: '조립', robot: '보정', ctrl: '조종', code: '코딩', show: '공연', lab: '실험', lib: '자료' };
  const DRAFT = 'fb_draft', SENT = 'fb_sent';
  try { localStorage.removeItem(DRAFT); localStorage.removeItem('fb_last'); } catch (e) { }      // 예전 localStorage 에 남은 글·원문 정리

  const css = document.createElement('style');
  css.textContent = '#fbBack{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9000;display:none;align-items:center;justify-content:center}'
    + '#fbBack.fbOn{display:flex}'
    + '#fbBox{background:#1b2131;color:#e8ecf5;border:1px solid #3a4560;border-radius:12px;padding:16px 18px;width:min(440px,92vw);max-height:90vh;overflow-y:auto;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.5);font-size:14px}'
    + '#fbBox h3{margin:0 0 4px;font-size:16px}#fbBox .fbNote{font-size:12px;color:#ffcf6a;margin-bottom:10px}'
    + '#fbBox label{display:block;margin:8px 0 3px;font-weight:600}'
    + '#fbBox textarea{width:100%;box-sizing:border-box;min-height:64px;resize:vertical;background:#0f1420;color:#e8ecf5;border:1px solid #3a4560;border-radius:8px;padding:6px 8px;font:inherit}'
    + '#fbStars{display:flex;gap:4px;align-items:center}#fbStars button{font-size:22px;min-width:36px;min-height:36px;display:inline-flex;align-items:center;justify-content:center;background:none!important;border:none!important;box-shadow:none!important;cursor:pointer;color:#55607a;padding:0}#fbStars button.fbOn{color:#ffcf3a!important}'
    + '#fbBox .fbRow{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;align-items:center}'
    + '#fbMsg{flex:1;font-size:12px}#fbMsg.bad{color:#ff8a8a}#fbMsg.warn{color:#ffcf6a}#fbMsg.ok{color:#7be08a}'
    + '#fbSend{background:#3d6df2;color:#fff;border:none;border-radius:8px;padding:6px 14px;font-weight:700;cursor:pointer}#fbSend:disabled{opacity:.5;cursor:default}';
  document.head.appendChild(css);

  const back = document.createElement('div'); back.id = 'fbBack';
  back.innerHTML = '<div id="fbBox" role="dialog" aria-modal="true" aria-label="후기 보내기">'
    + '<h3>💬 후기 보내기</h3>'
    + '<div class="fbNote">이름·학교·반은 쓰지 말고, 로봇이 어떻게 움직였는지만 알려 주세요 🙏<br><small>예) 앞으로 걷기를 눌렀는데 뒤로 가요</small></div><div id="fbCtx" class="fbNote" style="color:#9ad0ff" hidden></div>'
    + '<label for="fbGood">👍 좋았던 점</label><textarea id="fbGood" maxlength="2000" placeholder="예: 보정 따라 하기가 쉬웠어요"></textarea>'
    + '<label for="fbFix">🛠 고쳤으면 하는 점 / 막혔던 곳</label><textarea id="fbFix" maxlength="2000" placeholder="예: 공연 탭에서 ▶ 를 눌러도 로봇이 안 움직였어요"></textarea>'
    + '<label>⭐ 별점 <small style="font-weight:400;color:#9aa6c0">(안 골라도 돼요)</small></label><div id="fbStars"></div>'
    + '<div class="fbRow"><span id="fbMsg" aria-live="polite"></span><button type="button" id="fbClose">닫기</button><button type="button" id="fbSend" title="좋았던 점이나 고칠 점을 적었으면 후기를 만든 선생님께 보내요.">후기 보내기</button></div>'
    + '</div>';
  document.body.appendChild(back);
  const $ = id => document.getElementById(id);
  let star = 0;
  const stars = $('fbStars');
  for (let i = 1; i <= 5; i++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '★'; b.title = i + '점'; b.setAttribute('aria-label', '별점 ' + i + '점'); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { star = star === i ? 0 : i; paint(); }; stars.appendChild(b); }
  function paint() { [...stars.children].forEach((b, i) => { b.classList.toggle('fbOn', i < star); b.setAttribute('aria-pressed', String(i + 1 === star)); }); }      // 고른 점수를 화면 읽기 프로그램에도 (공통검토 #125)
  function msg(t, c) { const m = $('fbMsg'); m.textContent = t; m.className = c || ''; }

  /* 글자를 NFKC 로 고르게 한 뒤 개인정보·학교 표현을 살핀다 (옛 사파리 호환을 위해 뒤를 보는 정규식은 안 씀). */
  const norm = s => { s = String(s || ''); return s.normalize ? s.normalize('NFKC') : s; };
  const DASH = /[\u2010-\u2015\u2212]/g;
  const PHONE = /(?:^|[^\d.]|(?:^|[^\d])\.)(?:\(?[+]?82\)?[\s.-]*(?:\(?0\)?[\s.-]*|\(0)?|\(?0)(?:1[016789]|2|[3-6][1-5]|70|50\d?)\)?[\s.-]*\(?\d{3,4}\)?[\s.-]*\d{4}(?!\d|\.\d)/;
  const RRN = /(?:^|[^\d])\d{6}[\s.-]*[1-8]\d{6}(?!\d)/;
  const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)*\s*\.\s*[A-Za-z]{2,}/;
  const SCHOOL = /[가-힣A-Za-z○〇]+(?:초등|중|고등)학교|\d+\s*학년\s*\d+\s*반|\d+\s*[-/]\s*\d+\s*반|(?:^|[^가-힣])(?!(?:[가-힣]*(?:수업|연수|작업|실행|로딩|준비|진행|사용|확인|연결|작동|개발|제작|조립|코딩|저장|테스트|보정|재생|편집|실험|공연|설치|전송|굽기|충전|대기|이동|측정|분석|출력|연습|조종|미션|동작|공유|시험|촬영|녹화|감상|구경|고민|수정|점검|검사|계산|생각|통신|회전|반복|시작|복귀|정지|[가-힣]?는)중|[가-힣]*(?:밀리|마이크로|나노)초|(?:최|당|애|기|연|월|식|양|약|잡|화|태|시|원|수|해|건)초|집중|비중|신중|가중|하중|체중|도중|한중|연중|방중|기중|공중|수중|우중|정중|어중|이중|그중|나중)(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))[가-힣○〇]{2,}[초중](?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])(?:[가-힣○〇]{2,}(?:여|외|과|예|체|공|상|농)|[가-힣○〇]+(?:영재|마이스터|자사|정보|디지털|소프트웨어|로봇|항공|해양|국제|자율))고(?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])[가-힣○〇]{2,}고(?=(?:등학교|교|학생|교사|선생|출신|\s*\d+\s*(?:학년|반)))/;
  function hasPriv(s) { const t = norm(s).replace(DASH, '-'), p = t.replace(/\//g, '-'); return PHONE.test(p) || RRN.test(p) || EMAIL.test(t); }
  function hasSchool(s) { return SCHOOL.test(norm(s).replace(DASH, '-')); }
  function hashText(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

  let opener = null, closeT = 0, coolT = 0, sending = false;
  function warnSchool() {
    if (sending) return;
    if (hasSchool($('fbGood').value) || hasSchool($('fbFix').value)) msg('학교·반 이름은 빼 주세요', 'warn');
    else if ($('fbMsg').className === 'warn') msg('');
  }
  let ctx = '';
  function open(c) {
    ctx = typeof c === 'string' ? c : '';      // 막힌 미션 이름 — 사람 정보가 아니라 같이 보낸다
    const cx = $('fbCtx'); cx.hidden = !ctx; cx.textContent = ctx ? '📍 ' + ctx + ' — 같이 보내요' : '';
    clearTimeout(closeT); closeT = 0;      // 방금 보낸 뒤 1.4초 안에 다시 열면 저절로 닫히던 것 (공통검토 #127)
    opener = document.activeElement;      // 닫으면 여기로 초점을 돌려준다 (공통검토 #123)
    if (sending) {
      msg('보내는 중이에요');
    } else {
      try { const d = JSON.parse(sessionStorage.getItem(DRAFT) || '{}'); $('fbGood').value = d.g || ''; $('fbFix').value = d.f || ''; } catch (e) { }
      msg(''); warnSchool();
    }
    back.classList.add('fbOn'); setTimeout(() => (sending ? $('fbClose') : $('fbGood')).focus(), 30);
  }
  function close() { clearTimeout(closeT); closeT = 0; back.classList.remove('fbOn'); if (opener && document.contains(opener) && opener.offsetParent !== null) try { opener.focus({ preventScroll: true }); } catch (e) { } opener = null; }
  function keep() { try { sessionStorage.setItem(DRAFT, JSON.stringify({ g: $('fbGood').value, f: $('fbFix').value })); } catch (e) { } warnSchool(); }
  $('fbGood').oninput = keep; $('fbFix').oninput = keep;
  $('fbClose').onclick = close;
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  window.addEventListener('keydown', e => {
    if (!back.classList.contains('fbOn')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (/^Arrow(Up|Down|Left|Right)$/.test(e.key)) { e.stopPropagation(); if (!e.target || e.target.tagName !== 'TEXTAREA') e.preventDefault(); return; }      // 방향키가 바깥 화면으로 나가지 않게
    if (e.key === 'Tab') { const f = [...back.querySelectorAll('textarea,button')].filter(x => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1];      // 창 안에서만 돈다 (공통검토 #123)
      if (!back.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  }, true);

  function ver() { const s = [...document.scripts].map(x => x.src).find(x => /robot_ui\.js/.test(x)) || ''; const m = s.match(/v=([^&]+)/); return m ? m[1] : ''; }

  $('fbSend').onclick = async () => {
    if (sending) return;
    const g = $('fbGood').value.trim(), f = $('fbFix').value.trim();
    if (!g && !f) { msg('좋았던 점이나 고칠 점 중 하나는 적어 주세요', 'bad'); return; }
    if (hasPriv(g) || hasPriv(f)) { msg('⚠ 전화번호·이메일 같은 개인정보가 보여요 — 지우고 보내 주세요', 'bad'); return; }      // 두 칸을 따로 본다 — 이어 붙이면 칸 사이에서 잘못 걸렸다 (공통검토 #127)
    if (hasSchool(g) || hasSchool(f)) { msg('학교·반 이름은 빼고 보내 주세요', 'bad'); return; }
    const sig = hashText(g + '\0' + f + '\0' + star), len = g.length + f.length;
    try { const prev = JSON.parse(sessionStorage.getItem(SENT) || 'null'); if (prev && prev.h === sig && prev.len === len && Date.now() - prev.t < 60000) { msg('방금 같은 내용을 이미 보냈어요', 'bad'); return; } } catch (e) { }
    const body = new URLSearchParams();
    body.set(F.good, g); body.set(F.fix, f); if (star) body.set(F.star, String(star));
    body.set(F.tab, (TABS[document.body.dataset.mode] || document.body.dataset.mode || '') + (ctx ? ' · ' + ctx : '')); body.set(F.ver, ver());
    if (navigator.onLine === false) { msg('인터넷이 끊겨 있어요 — 적은 글은 남아 있으니 연결된 뒤 다시 눌러요', 'bad'); return; }      // (공통검토 #124)
    const btn = $('fbSend'), tas = [$('fbGood'), $('fbFix')];
    sending = true; clearTimeout(coolT); coolT = 0; btn.disabled = true; tas.forEach(t => { t.readOnly = true; }); msg('보내는 중이에요');      // 보내는 동안 더 쓴 글이 지워지지 않게 잠근다 (공통검토 #127)
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let timedOut = false, timer = 0;
    const timeoutP = new Promise((_, rej) => { timer = setTimeout(() => { timedOut = true; if (ac) try { ac.abort(); } catch (e) { } rej(new Error('timeout')); }, 12000); });
    const opt = { method: 'POST', mode: 'no-cors', body };
    if (ac) opt.signal = ac.signal;
    try {
      const req = fetch(FORM, opt); req.catch(() => { });
      await Promise.race([req, timeoutP]);
      clearTimeout(timer); sending = false;
      try { sessionStorage.setItem(SENT, JSON.stringify({ h: sig, len, t: Date.now() })); sessionStorage.removeItem(DRAFT); } catch (e) { }      // 원문은 남기지 않고 짧은 해시·길이·시각만 기억해 중복 전송을 막는다
      $('fbGood').value = ''; $('fbFix').value = ''; star = 0; paint();
      msg('✅ 고마워요! 보냈어요', 'ok'); clearTimeout(closeT); if (back.classList.contains('fbOn')) closeT = setTimeout(close, 1400);
      coolT = setTimeout(() => { if (!sending) btn.disabled = false; }, 8000);      // 같은 글을 두 번 보내지 않게 — 성공했을 때만 잠깐 막는다
    } catch (e) {
      clearTimeout(timer); sending = false;
      msg(timedOut ? '보내지 못했어요. 다시 눌러 주세요' : '인터넷이 안 돼서 못 보냈어요 — 적은 글은 남아 있으니 나중에 다시 눌러요', 'bad');
      btn.disabled = false;      // 실패하거나 시간이 지나면 바로 다시 누를 수 있게
    } finally { tas.forEach(t => { t.readOnly = false; }); }
  };

  // 단추: 맨 위 «자랑» 뒤 + 자료 탭
  const tt = document.getElementById('bTabTour');
  if (tt) { const b = document.createElement('button'); b.id = 'bFeedback'; b.type = 'button'; b.textContent = '💬 후기 보내기'; b.title = '좋았던 점이나 막힌 곳을 알려 주고 싶을 때 후기 창을 열어요.'; b.onclick = () => open(); const ft = document.querySelector('#side .sbFoot .ft'); if (ft) { b.className = 'sbBig'; (document.getElementById('footActions')||ft).before(b); if(document.getElementById('footActions')) document.getElementById('footActions').prepend(b); } else tt.parentElement.append(b); }
  const lib = document.getElementById('libSec');
  if (lib) { const d = document.createElement('div'); d.className = 'rbNote'; d.innerHTML = '💬 써 보니 어땠나요? <button type="button" id="fbLibBtn">후기 보내기</button>'; d.querySelector('button').onclick = () => open(); const sum = lib.querySelector('summary'); sum.after(d); }
    // 미션 카드: 힌트를 다 본 뒤 한 번만 보이는 작은 링크 (팝업 아님). 눌러 열면 그 미션 이름이 같이 붙는다.
  const askedStuck = new Set();
  window.Feedback = { open, stuckBtn(id, title) {
    if (askedStuck.has(id)) return null;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '💬 막힌 곳 알려주기'; b.title = '아직 어려운가요? 어디서 막혔는지 알려 주면 고칠 때 써요.';
    b.onclick = () => { askedStuck.add(id); b.remove(); open('미션 «' + title + '»'); };
    return b;
  } };
})();
