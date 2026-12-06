/* 💬 후기 팝업 — 연수생이 화면을 떠나지 않고 좋았던 점·고칠 점을 보낸다.
   보낸 글은 선생님 구글 설문지 «로봇 스튜디오 후기» → 연결된 시트에 쌓인다 (로그인 필요 없음).
   설문지 응답 주소에 조용히 보내므로(no-cors) 화면은 «들어갔는지»를 직접 알 수 없다 — 시트에서 확인한다. */
(function () {
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScf1u_DSE9fjdZoW0E6m3fkDpVLemKJLlvXi-j8N9zM9qdhYw/formResponse';
  const F = { good: 'entry.348222084', fix: 'entry.290259048', star: 'entry.332312717', tab: 'entry.1021301585', ver: 'entry.753095818' };
  const TABS = { asm: '조립', robot: '보정', ctrl: '조종', code: '코딩', show: '공연', lab: '실험', lib: '자료' };
  const DRAFT = 'fb_draft';

  const css = document.createElement('style');
  css.textContent = '#fbBack{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9000;display:none;align-items:center;justify-content:center}'
    + '#fbBack.fbOn{display:flex}'
    + '#fbBox{background:#1b2131;color:#e8ecf5;border:1px solid #3a4560;border-radius:12px;padding:16px 18px;width:min(440px,92vw);max-height:90vh;overflow-y:auto;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.5);font-size:14px}'
    + '#fbBox h3{margin:0 0 4px;font-size:16px}#fbBox .fbNote{font-size:12px;color:#ffcf6a;margin-bottom:10px}'
    + '#fbBox label{display:block;margin:8px 0 3px;font-weight:600}'
    + '#fbBox textarea{width:100%;box-sizing:border-box;min-height:64px;resize:vertical;background:#0f1420;color:#e8ecf5;border:1px solid #3a4560;border-radius:8px;padding:6px 8px;font:inherit}'
    + '#fbStars button{font-size:20px;background:none!important;border:none!important;box-shadow:none!important;cursor:pointer;color:#55607a;padding:0 2px}#fbStars button.fbOn{color:#ffcf3a!important}'
    + '#fbBox .fbRow{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;align-items:center}'
    + '#fbMsg{flex:1;font-size:12px}#fbMsg.bad{color:#ff8a8a}#fbMsg.ok{color:#7be08a}'
    + '#fbSend{background:#3d6df2;color:#fff;border:none;border-radius:8px;padding:6px 14px;font-weight:700;cursor:pointer}#fbSend:disabled{opacity:.5;cursor:default}';
  document.head.appendChild(css);

  const back = document.createElement('div'); back.id = 'fbBack';
  back.innerHTML = '<div id="fbBox" role="dialog" aria-modal="true" aria-label="후기 보내기">'
    + '<h3>💬 후기 보내기</h3>'
    + '<div class="fbNote">이름·학교·학생 정보는 적지 마세요 — 개발에 그대로 쓰여요 🙏</div>'
    + '<label for="fbGood">👍 좋았던 점</label><textarea id="fbGood" maxlength="2000" placeholder="예: 보정 따라 하기가 쉬웠어요"></textarea>'
    + '<label for="fbFix">🛠 고쳤으면 하는 점 / 막혔던 곳</label><textarea id="fbFix" maxlength="2000" placeholder="예: 공연 탭에서 ▶ 를 눌러도 로봇이 안 움직였어요"></textarea>'
    + '<label>⭐ 별점 <small style="font-weight:400;color:#9aa6c0">(안 골라도 돼요)</small></label><div id="fbStars"></div>'
    + '<div class="fbRow"><span id="fbMsg" aria-live="polite"></span><button type="button" id="fbClose">닫기</button><button type="button" id="fbSend">보내기</button></div>'
    + '</div>';
  document.body.appendChild(back);
  const $ = id => document.getElementById(id);
  let star = 0;
  const stars = $('fbStars');
  for (let i = 1; i <= 5; i++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '★'; b.title = i + '점'; b.setAttribute('aria-label', '별점 ' + i + '점'); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { star = star === i ? 0 : i; paint(); }; stars.appendChild(b); }
  function paint() { [...stars.children].forEach((b, i) => { b.classList.toggle('fbOn', i < star); b.setAttribute('aria-pressed', String(i + 1 === star)); }); }      // 고른 점수를 화면 읽기 프로그램에도 (공통검토 #125)
  function msg(t, c) { const m = $('fbMsg'); m.textContent = t; m.className = c || ''; }

  let opener = null, closeT = 0;
  function open() {
    clearTimeout(closeT); closeT = 0;      // 방금 보낸 뒤 1.4초 안에 다시 열면 저절로 닫히던 것 (공통검토 #127)
    opener = document.activeElement;      // 닫으면 여기로 초점을 돌려준다 (공통검토 #123)
    try { const d = JSON.parse(localStorage.getItem(DRAFT) || '{}'); $('fbGood').value = d.g || ''; $('fbFix').value = d.f || ''; } catch (e) { }
    msg(''); back.classList.add('fbOn'); setTimeout(() => $('fbGood').focus(), 30);
  }
  function close() { clearTimeout(closeT); closeT = 0; back.classList.remove('fbOn'); if (opener && document.contains(opener) && opener.offsetParent !== null) try { opener.focus({ preventScroll: true }); } catch (e) { } opener = null; }
  function keep() { try { localStorage.setItem(DRAFT, JSON.stringify({ g: $('fbGood').value, f: $('fbFix').value })); } catch (e) { } }
  $('fbGood').oninput = keep; $('fbFix').oninput = keep;
  $('fbClose').onclick = close;
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  document.addEventListener('keydown', e => { if (!back.classList.contains('fbOn')) return; if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') { const f = [...back.querySelectorAll('textarea,button')].filter(x => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1];      // 창 안에서만 돈다 (공통검토 #123)
      if (!back.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });

  function ver() { const s = [...document.scripts].map(x => x.src).find(x => /robot_ui\.js/.test(x)) || ''; const m = s.match(/v=([^&]+)/); return m ? m[1] : ''; }
  /* 개인정보 거르기 (공통검토 #127): 휴대폰(괄호·공백·+82) · 유선전화(02·031·070 …) · 이메일 · 주민/외국인등록번호(공백 포함).
     숫자 앞뒤에 다른 숫자가 붙어 있으면(긴 숫자·버전 번호) 전화번호로 보지 않는다 */
  const PRIV = /(?<!\d|\d\.)(?:\+?82[\s-]*\(?0?|\(?0)(?:1[016789]|2|[3-6][1-5]|70|50\d?)\)?[\s.-]*\d{3,4}[\s.-]*\d{4}(?!\d|\.\d)|[\w.+-]+@[\w-]+\.[\w.]+|(?<!\d)\d{6}[\s-]*[1-8]\d{6}(?!\d)/;

  $('fbSend').onclick = async () => {
    const g = $('fbGood').value.trim(), f = $('fbFix').value.trim();
    if (!g && !f) { msg('좋았던 점이나 고칠 점 중 하나는 적어 주세요', 'bad'); return; }
    if (PRIV.test(g) || PRIV.test(f)) { msg('⚠ 전화번호·이메일 같은 개인정보가 보여요 — 지우고 보내 주세요', 'bad'); return; }      // 두 칸을 따로 본다 — 이어 붙이면 칸 사이에서 잘못 걸렸다 (공통검토 #127)
    const body = new URLSearchParams();
    body.set(F.good, g); body.set(F.fix, f); if (star) body.set(F.star, String(star));
    body.set(F.tab, TABS[document.body.dataset.mode] || document.body.dataset.mode || ''); body.set(F.ver, ver());
    if (navigator.onLine === false) { msg('인터넷이 끊겨 있어요 — 적은 글은 남아 있으니 연결된 뒤 다시 눌러요', 'bad'); return; }      // (공통검토 #124)
    const btn = $('fbSend'), tas = [$('fbGood'), $('fbFix')]; btn.disabled = true; tas.forEach(t => { t.readOnly = true; }); msg('보내는 중…');      // 보내는 동안 더 쓴 글이 지워지지 않게 잠근다 (공통검토 #127)
    try {
      await fetch(FORM, { method: 'POST', mode: 'no-cors', body });
      try { localStorage.setItem('fb_last', JSON.stringify({ g, f, t: Date.now() })); localStorage.removeItem(DRAFT); } catch (e) { }      // 구글이 받았는지는 화면이 알 수 없어서(no-cors) 보낸 글을 따로 남겨 둔다 — 받은 쪽은 정기 확인 때 클로드가 설문지에서 본다 (공통검토 #124)
      $('fbGood').value = ''; $('fbFix').value = ''; star = 0; paint();
      msg('✅ 고마워요! 보냈어요', 'ok'); clearTimeout(closeT); closeT = setTimeout(close, 1400);
      setTimeout(() => { btn.disabled = false; }, 8000);      // 같은 글을 두 번 보내지 않게 — 성공했을 때만 잠깐 막는다
    } catch (e) {
      msg('인터넷이 안 돼서 못 보냈어요 — 적은 글은 남아 있으니 나중에 다시 눌러요', 'bad');
      btn.disabled = false;      // 실패하면 바로 다시 누를 수 있게 (공통검토 #127)
    } finally { tas.forEach(t => { t.readOnly = false; }); }
  };

  // 단추: 맨 위 «안내» 옆 + 자료 탭
  const tt = document.getElementById('bTabTour');
  if (tt) { const b = document.createElement('button'); b.id = 'bFeedback'; b.type = 'button'; b.textContent = '💬 후기'; b.title = '좋았던 점·고칠 점을 적어 보내요 — 개발에 큰 도움이 돼요'; b.onclick = open; tt.after(b); }
  const lib = document.getElementById('libSec');
  if (lib) { const d = document.createElement('div'); d.className = 'rbNote'; d.innerHTML = '💬 써 보니 어땠나요? <button type="button" id="fbLibBtn">후기 보내기</button>'; d.querySelector('button').onclick = open; const sum = lib.querySelector('summary'); sum.after(d); }
  window.Feedback = { open };
})();
