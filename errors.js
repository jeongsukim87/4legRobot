/* 오류 자동 수집 — 화면에서 뜻밖의 오류가 나면 만든 분께 보낼지 먼저 묻는다.
   사용자가 «보내기» 를 눌러야만 구글 설문지로 보낸다(로그인 필요 없음, no-cors).
   전화번호·이메일 같은 개인정보는 보내기 전에 자동으로 걸러 낸다. */
(function () {
  'use strict';

  // 미리보기 모드(?gpreview=1)에서는 묻지 않고 아무것도 보내지 않는다
  if (new URLSearchParams(location.search).get('gpreview') === '1') return;

  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSd1HsoaSugF3wPF8Iy_z7SH_7Nd1hYZpLey0t50kCro1d7ZIA/formResponse';
  const F = {
    err: 'entry.1177790941',
    loc: 'entry.749948671',
    tab: 'entry.1090365320',
    env: 'entry.1376573058',
    ver: 'entry.1250053770',
    robot: 'entry.1715841733',
    code: 'entry.151205428'
  };
  const AUTO_KEY = 'robot_err_auto';
  const MAX_SEND = 5;
  const ASK_MS = 12000;
  const TOAST_MS = 5000;

  // 개인정보 거르기 (feedback.js 와 같은 규칙): 휴대폰·유선전화·이메일·주민/외국인등록번호
  const norm = s => { s = String(s || ''); return s.normalize ? s.normalize('NFKC') : s; };
  const DASH = /[\u2010-\u2015\u2212]/g;
  const PHONE = /(?:^|[^\d.]|(?:^|[^\d])\.)(?:\(?[+]?82\)?[\s.-]*(?:\(?0\)?[\s.-]*|\(0)?|\(?0)(?:1[016789]|2|[3-6][1-5]|70|50\d?)\)?[\s.-]*\d{3,4}[\s.-]*\d{4}(?!\d|\.\d)/;
  const RRN = /(?:^|[^\d])\d{6}[\s.-]*[1-8]\d{6}(?!\d)/;
  const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)*\s*\.\s*[A-Za-z]{2,}/;
  const SCHOOL = /[가-힣A-Za-z○〇]+(?:초등|중|고등)학교|\d+\s*학년\s*\d+\s*반|\d+\s*[-/]\s*\d+\s*반|(?:^|[^가-힣])(?!(?:그리고|아니고|그렇고|어떻고|이렇고|저렇고|[가-힣]+(?:하|했|였|았|었|겠|있|없|같|않|되|돼|려|누르|만들|움직이|보내|지우|바꾸|기다리|고치|멈추)고|[가-힣]*(?:수업|연수|작업|실행|로딩|준비|진행|사용|확인|연결|작동|개발|제작|조립|코딩|저장|테스트|[가-힣]?는)중)(?:$|[\s,.!?\)]))[가-힣]{2,}[초중](?=$|[\s,.!?\)])/;
  function hasPriv(s) { const t = norm(s).replace(DASH, '-'), p = t.replace(/\//g, '-'); return PHONE.test(p) || RRN.test(p) || EMAIL.test(t); }
  function hasSchool(s) { return SCHOOL.test(norm(s).replace(DASH, '-')); }
  function containsPrivateText(value) { return hasPriv(value) || hasSchool(value); }
  const PRIV_MASK = '(개인정보처럼 보여 뺐어요)';
  const EXT_RE = /(?:chrome|moz|safari|edge)-extension:\/\//i;

  const seen = new Set();
  let sentCount = 0;
  let pending = null;
  let extraCount = 0;
  let askTimer = 0;
  let toastTimer = 0;

  // 스타일 붙이기 (화면 아래 가운데, 다른 창을 가리지 않는 작은 상자)
  const css = document.createElement('style');
  css.textContent = '#errAsk,#errBar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9500;background:#1b2131;color:#e8ecf5;border:1px solid #3a4560;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:13px;line-height:1.45;display:none;box-sizing:border-box}'
    + '#errAsk{padding:12px 14px;width:min(440px,92vw)}'
    + '#errAsk.on,#errBar.on{display:block}'
    + '#errAsk .erTxt{margin:0 0 8px;word-break:keep-all}'
    + '#errAsk .erRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}'
    + '#errAsk .erChk{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#b8c3de;margin-right:auto;cursor:pointer}'
    + '#errAsk .erChk input{margin:0}'
    + '#errAsk button{border-radius:8px;padding:5px 12px;font-size:12.5px;cursor:pointer}'
    + '#errSend{background:#3d6df2;color:#fff;border:1px solid #3d6df2;font-weight:700}'
    + '#errNo{background:#2a3242;color:#e8ecf5;border:1px solid #3a4560}'
    + '#errBar{padding:7px 14px;font-size:12.5px;max-width:92vw;white-space:nowrap}'
    + '#errBar a{color:#8fd3ff;margin-left:10px;text-decoration:underline;cursor:pointer}';
  document.head.appendChild(css);

  // 묻기 알림 상자 + 자동 보내기 작은 줄
  const askEl = document.createElement('div');
  askEl.id = 'errAsk';
  askEl.setAttribute('role', 'alert');
  askEl.innerHTML = '<div class="erTxt">앗, 오류가 났어요 😥 고치는 데 쓰도록 만든 분께 보낼까요? (이름·학교는 안 보내요)</div>'
    + '<div class="erRow">'
    + '<label class="erChk"><input type="checkbox" id="errAutoChk"> 다음부터 묻지 않고 보내기</label>'
    + '<button type="button" id="errNo">안 보내기</button>'
    + '<button type="button" id="errSend">보내기</button>'
    + '</div>';

  const barEl = document.createElement('div');
  barEl.id = 'errBar';
  barEl.setAttribute('role', 'status');
  barEl.setAttribute('aria-live', 'polite');

  document.body.appendChild(askEl);
  document.body.appendChild(barEl);

  const chkEl = document.getElementById('errAutoChk');

  function isAuto() {
    try { return localStorage.getItem(AUTO_KEY) === '1'; } catch (e) { return false; }
  }
  function setAuto(on) {
    try {
      if (on) localStorage.setItem(AUTO_KEY, '1');
      else localStorage.removeItem(AUTO_KEY);
    } catch (e) { }
  }

  // 주소에서 쿼리를 빼고 파일 이름만 남긴다
  function shortFile(url) {
    if (!url) return '';
    const s = String(url).trim();
    if (/^data:/i.test(s)) return 'data';
    const noQ = s.split(/[?#]/)[0];
    const parts = noQ.split('/');
    const raw = parts[parts.length - 1] || parts[parts.length - 2] || '';
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }

  // 스택 글자에서 첫 번째 위치(파일이름:줄:칸)를 찾는다
  function locFromStack(stack) {
    if (!stack) return '';
    const lines = String(stack).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/(?:https?:\/\/|file:\/\/\/|\/)[^\s)'"]+:(\d+):(\d+)/);
      if (m) {
        const raw = m[0].replace(/:\d+:\d+$/, '');
        return shortFile(raw) + ':' + m[1] + ':' + m[2];
      }
    }
    return '';
  }

  // 버릴 오류인지 확인한다 (다른 사이트 Script error, ResizeObserver, 브라우저 확장)
  function shouldDrop(msg, file, stack) {
    const m = String(msg || '').trim();
    if (/^Script error\.?$/i.test(m)) return true;
    if (/ResizeObserver loop/i.test(m)) return true;
    if (EXT_RE.test(m) || EXT_RE.test(String(file || '')) || EXT_RE.test(String(stack || ''))) return true;
    return false;
  }

  // 주소에서 폴더와 쿼리를 지우고 파일 이름과 줄·칸만 남긴다
  function shortenUrls(text) {
    return text.replace(/(?:https?|file):\/\/[^\s"'<>]+/gi, match => {
      const url = match.replace(/[),.;]+$/, '');
      const pos = url.match(/:\d+(?::\d+)?$/);
      const base = pos ? url.slice(0, -pos[0].length) : url;
      let name = '';
      try { name = shortFile(new URL(base).pathname); } catch (e) { }
      return (name || '파일') + (pos ? pos[0] : '') + match.slice(url.length);
    });
  }

  // 오류 칸 글자: 메시지(300자까지) + 스택 앞 5줄
  function formatErr(msg, stack) {
    const head = shortenUrls(String(msg || '알 수 없는 오류')).replace(/\r\n?/g, '\n').trim().slice(0, 300);
    if (!stack) return head;
    const lines = String(stack).replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 5).map(shortenUrls);
    return lines.length ? head + '\n' + lines.join('\n') : head;
  }

  // 긴 UA 대신 짧은 환경 정보만 만든다 (브라우저·운영체제·화면크기·언어)
  function getEnv() {
    const ua = navigator.userAgent || '';
    let br = '기타';
    const bm = ua.match(/Whale\/([\d.]+)/) || ua.match(/Edg(?:e|A|iOS)?\/([\d.]+)/)
      || ua.match(/OPR\/([\d.]+)/) || ua.match(/SamsungBrowser\/([\d.]+)/)
      || ua.match(/Firefox\/([\d.]+)/) || ua.match(/(?:Chrome|CriOS)\/([\d.]+)/)
      || (ua.includes('Safari') && ua.match(/Version\/([\d.]+)/));
    if (bm) {
      const tag = /Whale/.test(bm[0]) ? 'Whale' : /Edg/.test(bm[0]) ? 'Edge'
        : /OPR/.test(bm[0]) ? 'Opera' : /Samsung/.test(bm[0]) ? 'Samsung'
        : /Firefox/.test(bm[0]) ? 'Firefox' : /Chrome|CriOS/.test(bm[0]) ? 'Chrome' : 'Safari';
      br = tag + ' ' + bm[1].split('.').slice(0, 2).join('.');
    }
    let os = '기타';
    let om = null;
    if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11';
    else if ((om = ua.match(/Windows NT ([\d.]+)/))) os = 'Windows ' + om[1];
    else if (/CrOS/.test(ua)) os = 'ChromeOS';
    else if ((om = ua.match(/Android\s*([\d.]+)?/))) os = 'Android' + (om[1] ? ' ' + om[1] : '');
    else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
    else if ((om = ua.match(/Mac OS X\s*([\d_]+)?/))) os = 'macOS' + (om[1] ? ' ' + om[1].replace(/_/g, '.').split('.').slice(0, 2).join('.') : '');
    else if (/Linux/.test(ua)) os = 'Linux';
    const size = window.innerWidth + '×' + window.innerHeight;
    const lang = navigator.language || '';
    return [br, os, size, lang].filter(Boolean).join(' / ');
  }

  // 주요 스크립트 버전(?v=...)만 모아 적는다
  function getVer() {
    const names = ['robot_ui', 'studio_ui', 'gallery', 'pouch'];
    const srcs = [...document.scripts].map(s => s.src || '');
    const out = [];
    names.forEach(nm => {
      const re = new RegExp('(?:^|/)' + nm + '\\.js\\?[^#]*\\bv=([^&#]+)');
      for (let i = 0; i < srcs.length; i++) {
        const m = srcs[i].match(re);
        if (m) { out.push(nm + '=' + m[1]); break; }
      }
    });
    return out.join(',');
  }

  // 로봇 연결 상태 확인
  function getRobot() {
    try {
      if (window.RobotUI && typeof window.RobotUI.connected === 'function') {
        return window.RobotUI.connected() ? '연결됨' : '안 됨';
      }
      if (window.RobotUI && window.RobotUI.link && typeof window.RobotUI.link.ready === 'boolean') {
        return window.RobotUI.link.ready ? '연결됨' : '안 됨';
      }
      if (window.RobotLink && typeof window.RobotLink.connected === 'function') {
        return window.RobotLink.connected() ? '연결됨' : '안 됨';
      }
      if (window.RobotLink && typeof window.RobotLink.ready === 'boolean') {
        return window.RobotLink.ready ? '연결됨' : '안 됨';
      }
    } catch (e) { }
    return '모름';
  }

  // 코드 입력창(#pText)에서 주석을 빼고 앞 2000자만 가져온다
  function getCode() {
    const ta = document.getElementById('pText');
    if (!ta || !ta.value) return '';
    return ta.value
      .replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
      .replace(/\/\/[^\r\n]*/g, '')
      .trim()
      .slice(0, 2000);
  }

  // 개인정보처럼 보이면 칸 내용을 바꾼다
  function safeField(text) {
    const s = String(text || '');
    return containsPrivateText(s) ? PRIV_MASK : s;
  }

  function closeAsk() {
    clearTimeout(askTimer);
    askTimer = 0;
    askEl.classList.remove('on');
    pending = null;
    extraCount = 0;
  }

  // 5초짜리 작은 알림 줄 (자동 모드일 때는 «자동 보내기 끄기» 링크를 함께 보여 준다)
  function showBar(text, withOffLink) {
    clearTimeout(toastTimer);
    barEl.innerHTML = '';
    barEl.appendChild(document.createTextNode(text));
    if (withOffLink) {
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = '자동 보내기 끄기';
      a.onclick = e => {
        e.preventDefault();
        setAuto(false);
        showBar('자동 보내기를 껐어요', false);
      };
      barEl.appendChild(a);
    }
    barEl.classList.add('on');
    toastTimer = setTimeout(() => { barEl.classList.remove('on'); }, TOAST_MS);
  }

  function sendReport(item, moreCount, autoMode) {
    if (sentCount >= MAX_SEND) return;
    if (navigator.onLine === false) {
      if (!autoMode) showBar('인터넷이 끊겨 있어 보내지 못했어요', false);
      return;
    }
    sentCount++;
    try {
      const errFull = moreCount > 0 ? item.err + '\n(외 ' + moreCount + '건)' : item.err;
      const body = new URLSearchParams();
      body.set(F.err, safeField(errFull));
      body.set(F.loc, safeField(item.loc));
      body.set(F.tab, (document.body && document.body.dataset && document.body.dataset.mode) || '');
      body.set(F.env, getEnv());
      body.set(F.ver, getVer());
      body.set(F.robot, getRobot());
      body.set(F.code, safeField(getCode()));
      fetch(FORM, { method: 'POST', mode: 'no-cors', body }).catch(() => { });
      showBar('오류 기록을 보냈어요', autoMode);
    } catch (e) { }
  }

  function handleError(msg, loc, stack) {
    try {
      if (sentCount >= MAX_SEND) return;
      const cleanMsg = String(msg || '알 수 없는 오류').trim();
      const cleanLoc = String(loc || '').trim();
      const key = cleanMsg + '\n' + cleanLoc;
      if (seen.has(key)) return;
      seen.add(key);

      const item = { err: formatErr(cleanMsg, stack), loc: cleanLoc };
      if (isAuto()) {
        sendReport(item, 0, true);
        return;
      }
      if (declined) return;      // «안 보내기» 를 누른 페이지에서는 다시 묻지 않는다(수업이 끊기지 않게)

      // 묻는 상자가 이미 열려 있으면 하나만 유지하고 마지막 오류와 건수를 갱신한다
      if (pending) {
        extraCount++;
        pending = item;
      } else {
        pending = item;
        extraCount = 0;
        chkEl.checked = false;
        clearTimeout(toastTimer);
        barEl.classList.remove('on');
        askEl.classList.add('on');
      }
      clearTimeout(askTimer);
      askTimer = setTimeout(closeAsk, ASK_MS);
    } catch (e) { }
  }

  let declined = false;
  document.getElementById('errNo').onclick = () => { declined = true; closeAsk(); };
  document.getElementById('errSend').onclick = () => {
    if (!pending) { closeAsk(); return; }
    const item = pending;
    const more = extraCount;
    const turnAuto = !!chkEl.checked;
    if (turnAuto) setAuto(true);
    closeAsk();
    sendReport(item, more, turnAuto);
  };

  // 스크립트 오류 + 이미지·스크립트 파일 못 불러옴(자원 오류) 잡기
  window.addEventListener('error', e => {
    try {
      const t = e && e.target;
      if (t && t !== window && t.nodeType === 1) {
        const raw = (t.getAttribute && (t.getAttribute('src') || t.getAttribute('href'))) || t.src || t.href || '';
        if (shouldDrop('', raw, '')) return;
        try { if (raw && new URL(raw, location.href).origin !== location.origin) return; } catch (_) { }      // 다른 사이트의 그림·스크립트(라이선스 배지·유튜브 등)가 학교망에서 막힌 것은 우리 오류가 아니다
        const name = shortFile(raw) || (t.tagName ? t.tagName.toLowerCase() : '알 수 없음');
        handleError('파일 못 불러옴: ' + name, name, '');
        return;
      }
      const msg = (e && e.message) || (e && e.error && e.error.message) || '';
      const file = (e && e.filename) || '';
      const stack = (e && e.error && e.error.stack) || '';
      if (shouldDrop(msg, file, stack)) return;
      const fName = shortFile(file);
      const loc = fName ? (fName + ':' + (e.lineno || 0) + ':' + (e.colno || 0)) : locFromStack(stack);
      handleError(msg || '알 수 없는 오류', loc, stack);
    } catch (err) { }
  }, true);

  // 처리되지 않은 비동기(Promise) 오류 잡기
  window.addEventListener('unhandledrejection', e => {
    try {
      const r = e && e.reason;
      let msg = '';
      let stack = '';
      if (r instanceof Error) {
        msg = (r.name ? r.name + ': ' : '') + (r.message || '');
        stack = r.stack || '';
      } else if (typeof r === 'string') {
        msg = r;
      } else if (r && typeof r === 'object') {
        msg = r.message ? String(r.message) : '';
        stack = r.stack ? String(r.stack) : '';
        if (!msg) { try { msg = JSON.stringify(r); } catch (_) { msg = String(r); } }
      } else {
        msg = r == null ? '알 수 없는 비동기 오류' : String(r);
      }
      if (shouldDrop(msg, '', stack)) return;
      handleError(msg, locFromStack(stack), stack);
    } catch (err) { }
  });

  window.ErrorReport = { isAuto, setAuto };
})();
