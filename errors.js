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
    code: 'entry.151205428'
  };
  const AUTO_KEY = 'robot_err_auto';
  const MAX_SEND = 5;
  const ASK_MS = 12000;
  const TOAST_MS = 5000;

  // 개인정보 거르기 (feedback.js 와 같은 규칙): 휴대폰·유선전화·이메일·주민/외국인등록번호
  const norm = s => { s = String(s || ''); return s.normalize ? s.normalize('NFKC') : s; };
  const DASH = /[\u2010-\u2015\u2212]/g;
  const PHONE = /(?:^|[^\d.]|(?:^|[^\d])\.)(?:\(?[+]?82\)?[\s.-]*(?:\(?0\)?[\s.-]*|\(0)?|\(?0)(?:1[016789]|2|[3-6][1-5]|70|50\d?)\)?[\s.-]*\(?\d{3,4}\)?[\s.-]*\d{4}(?!\d|\.\d)/;
  const RRN = /(?:^|[^\d])\d{6}[\s.-]*[1-8]\d{6}(?!\d)/;
  const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)*\s*\.\s*[A-Za-z]{2,}/;
  const SCHOOL = /[가-힣A-Za-z○〇]+(?:초등|중|고등)학교|\d+\s*학년\s*\d+\s*반|\d+\s*[-/]\s*\d+\s*반|(?:^|[^가-힣])(?!(?:[가-힣]*(?:수업|연수|작업|실행|로딩|준비|진행|사용|확인|연결|작동|개발|제작|조립|코딩|저장|테스트|보정|재생|편집|실험|공연|설치|전송|굽기|충전|대기|이동|측정|분석|출력|연습|조종|미션|동작|공유|시험|촬영|녹화|감상|구경|고민|수정|점검|검사|계산|생각|통신|회전|반복|시작|복귀|정지|[가-힣]?는)중|[가-힣]*(?:밀리|마이크로|나노)초|(?:최|당|애|기|연|월|식|양|약|잡|화|태|시|원|수|해|건)초|집중|비중|신중|가중|하중|체중|도중|한중|연중|방중|기중|공중|수중|우중|정중|어중|이중|그중|나중)(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))[가-힣○〇]{2,}[초중](?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])(?:[가-힣○〇]{2,}(?:여|외|과|예|체|공|상|농)|[가-힣○〇]+(?:영재|마이스터|자사|정보|디지털|소프트웨어|로봇|항공|해양|국제|자율))고(?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])[가-힣○〇]{2,}고(?=(?:등학교|교|학생|교사|선생|출신|\s*\d+\s*(?:학년|반)))/;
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
  let preview = null;

  // 스타일 붙이기 (화면 아래 가운데, 다른 창을 가리지 않는 작은 상자)
  const css = document.createElement('style');
  css.textContent = '#errAsk,#errBar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9500;background:#1b2131;color:#e8ecf5;border:1px solid #3a4560;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:13px;line-height:1.45;display:none;box-sizing:border-box}'
    + '#errAsk{padding:12px 14px;width:min(440px,calc(92vw / var(--z,1)))}'
    + '#errAsk.errOpen,#errBar.errOpen{display:block}'
    + '#errAsk .erTxt{margin:0 0 8px;word-break:keep-all}'
    + '#errAsk .erRow{display:flex;flex-wrap:wrap;gap:8px}#errAsk .erRow button{flex:1 1 auto;min-height:34px;padding:5px 6px;white-space:nowrap}#errAsk button[hidden]{display:none}'
    + '#errAsk .erChk{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#b8c3de;margin:0 0 10px;cursor:pointer}'
    + '#errAsk .erChk input{margin:0}'
    + '#errAsk button{border-radius:8px;padding:5px 12px;font-size:12.5px;cursor:pointer}'
    + '#errSend{background:#3d6df2;color:#fff;border:1px solid #3d6df2;font-weight:700}'
    + '#errNo{background:#2a3242;color:#e8ecf5;border:1px solid #3a4560}'
    + '#errPreviewBox{margin-top:10px}#errInclude{width:100%;min-height:34px;background:#3d6df2;color:#fff;border:1px solid #3d6df2;font-weight:700}'
    + '#errCodeText{max-height:calc(24vh / var(--z,1));overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;color:#e8ecf5}'
    + '#errBar{padding:7px 14px;font-size:12.5px;max-width:calc(92vw / var(--z,1));white-space:nowrap}'
    + '#errBar a{color:#8fd3ff;margin-left:10px;text-decoration:underline;cursor:pointer}';
  document.head.appendChild(css);

  // 묻기 알림 상자 + 자동 보내기 작은 줄
  const askEl = document.createElement('div');
  askEl.id = 'errAsk';
  askEl.setAttribute('role', 'alert');
  askEl.innerHTML = '<div class="erTxt">앗, 오류가 났어요. 오류 내용과 줄 번호를 보내 고치는 데 도움을 줄까요?</div>'
    + '<label class="erChk"><input type="checkbox" id="errAutoChk"> 다음부터 묻지 않고 보내기</label>'
    + '<div class="erRow">'
    + '<button type="button" id="errNo">안 보내기</button>'
    + '<button type="button" id="errPreview" aria-expanded="false" aria-controls="errPreviewBox" hidden>코드도 보낼래요</button>'
    + '<button type="button" id="errSend">오류 보내기</button>'
    + '</div>'
    + '<div id="errPreviewBox" hidden><div>함께 보낼 코드 (주석 제외)</div><pre id="errCodeText"></pre>'
    + '<button type="button" id="errInclude">위 코드도 함께 보내기</button>'
    + '</div>';

  const barEl = document.createElement('div');
  barEl.id = 'errBar';
  barEl.setAttribute('role', 'status');
  barEl.setAttribute('aria-live', 'polite');

  document.body.appendChild(askEl);
  document.body.appendChild(barEl);

  const chkEl = document.getElementById('errAutoChk');
  const previewButton = document.getElementById('errPreview');
  const previewBox = document.getElementById('errPreviewBox');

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

  function formatErr(msg) {
    const line = shortenUrls(String(msg || '알 수 없는 오류')).split(/\r?\n/)[0].trim();
    return safeField(line).slice(0, 300);      // 자르기 «전에» 거른다 — 300자에서 잘린 이메일은 검사에 안 걸렸다
  }

  // 주석 안의 줄바꿈을 남겨 전송 미리 보기의 줄 번호와 입력창을 맞춘다.
  function stripComments(source) {
    let clean = '', quote = '';
    for (let i = 0; i < source.length; i++) {
      const ch = source[i], next = source[i + 1];
      if (quote) {
        if (quote !== '\x60' && /[\r\n\u2028\u2029]/.test(ch)) return '';
        // 보간식에는 주석을 포함한 복잡한 구문이 올 수 있어 이 코드는 첨부하지 않는다.
        if (quote === '\x60' && ch === '$' && next === '{') return '';
        clean += ch;
        if (ch === '\\' && next) clean += source[++i];
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '\x60') {
        quote = ch;
      } else if (ch === '/') {
        if (next === '/') {
          while (i + 1 < source.length && !/[\r\n]/.test(source[i + 1])) i++;
          continue;
        }
        if (next === '*') {
          clean += ' ';
          for (i += 2; i < source.length && !(source[i] === '*' && source[i + 1] === '/'); i++) {
            if (/[\r\n]/.test(source[i])) clean += source[i];
          }
          i++;
          continue;
        }
        // 나눗셈과 정규식이 섞인 입력은 이 코드 미리 보기에서 다루지 않는다.
        return '';
      }
      clean += ch;
    }
    return quote ? '' : clean;
  }

  function codeExcerpt() {
    const ta = document.getElementById('pText');
    const mode = document.body.dataset.mode;
    if (!ta || !ta.value || (mode !== 'code' && mode !== 'show')) return '';
    const clean = stripComments(ta.value);
    if (!clean) return '';
    const lines = clean.split(/\r\n?|\n/), source = ta.value.split(/\r\n?|\n/);
    let issue;
    try { if (typeof lintMotion === 'function') issue = lintMotion(ta.value).find(x => x.level === 'error'); } catch (_) {}
    const at = issue && issue.ln > 0 ? issue.ln - 1 : ta.value.slice(0, ta.selectionStart || 0).split(/\r\n?|\n/).length - 1;
    const excerpt = lines.slice(Math.max(0, at - 1), at + 2)
      .map((line, index) => {
        const n = Math.max(0, at - 1) + index;
        if (!line.trim() || containsPrivateText(line) || containsPrivateText(source[n])) return '';
        return (n + 1) + '  ' + line.trim().slice(0, 180);
      }).filter(Boolean).join('\n');
    return excerpt;
  }

  // 개인정보처럼 보이면 칸 내용을 바꾼다
  function safeField(text) {
    const s = String(text || '');
    return containsPrivateText(s) ? PRIV_MASK : s;
  }

  function closeAsk() {
    clearTimeout(askTimer);
    askTimer = 0;
    askEl.classList.remove('errOpen');
    pending = null;
    preview = null;
    previewBox.hidden = true;
    previewButton.setAttribute('aria-expanded', 'false');
    document.getElementById('errCodeText').textContent = '';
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
    barEl.classList.add('errOpen');
    toastTimer = setTimeout(() => { barEl.classList.remove('errOpen'); }, TOAST_MS);
  }

  function sendReport(item, moreCount, autoMode, code = '') {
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
      const line = item.loc.match(/:(\d+):\d+$/);
      if (line && Number(line[1]) > 0) body.set(F.loc, line[1]);
      if (code) body.set(F.code, code);
      fetch(FORM, { method: 'POST', mode: 'no-cors', body })
        .then(() => showBar('오류 전송을 요청했어요', autoMode))
        .catch(() => { if (!autoMode) showBar('오류를 보내지 못했어요. 인터넷 연결을 확인해 주세요.', false); });
    } catch (e) { }
  }

  function handleError(msg, loc) {
    try {
      if (sentCount >= MAX_SEND) return;
      const cleanMsg = String(msg || '알 수 없는 오류').trim();
      const cleanLoc = String(loc || '').trim();
      const key = cleanMsg + '\n' + cleanLoc;
      if (seen.has(key)) return;
      seen.add(key);

      const item = { err: formatErr(cleanMsg), loc: cleanLoc };
      if (isAuto()) {
        sendReport(item, 0, true);
        return;
      }
      if (declined || preview) return;      // «안 보내기» 를 누른 페이지에서는 다시 묻지 않는다(수업이 끊기지 않게)

      // 묻는 상자가 이미 열려 있으면 하나만 유지하고 마지막 오류와 건수를 갱신한다
      if (pending) {
        extraCount++;
        pending = item;
      } else {
        pending = item;
        extraCount = 0;
        chkEl.checked = false;
        clearTimeout(toastTimer);
        barEl.classList.remove('errOpen');
        askEl.classList.add('errOpen');
      }
      previewButton.hidden = !codeExcerpt();
      clearTimeout(askTimer);
      askTimer = setTimeout(closeAsk, ASK_MS);
    } catch (e) { }
  }

  let declined = false;
  document.getElementById('errNo').onclick = () => { declined = true; closeAsk(); };
  function confirmReport(withCode) {
    if (!pending || (withCode && !preview)) { closeAsk(); return; }
    const item = pending, more = extraCount, code = withCode ? preview : '';
    const turnAuto = !!chkEl.checked;
    if (turnAuto) setAuto(true);
    closeAsk();
    sendReport(item, more, turnAuto, code);
  }
  document.getElementById('errSend').onclick = () => confirmReport(false);
  document.getElementById('errInclude').onclick = () => confirmReport(true);
  previewButton.onclick = () => {
    if (!pending) return;
    if (preview) {
      preview = null;
      previewBox.hidden = true;
      document.getElementById('errCodeText').textContent = '';
      previewButton.setAttribute('aria-expanded', 'false');
      askTimer = setTimeout(closeAsk, ASK_MS);
      return;
    }
    const code = codeExcerpt();
    if (!code) { previewButton.hidden = true; return; }
    clearTimeout(askTimer);
    preview = code;
    document.getElementById('errCodeText').textContent = code;
    previewBox.hidden = false;
    previewButton.setAttribute('aria-expanded', 'true');
  };

  // 스크립트 오류 + 이미지·스크립트 파일 못 불러옴(자원 오류) 잡기
  window.addEventListener('error', e => {
    try {
      const t = e && e.target;
      if (t && t !== window && t.nodeType === 1) {
        const raw = (t.getAttribute && (t.getAttribute('src') || t.getAttribute('href'))) || t.src || t.href || '';
        if (!raw || /^(blob|data):/i.test(raw) || t.getAttribute?.('src') === '' || shouldDrop('', raw, '')) return;
        try { if (raw && new URL(raw, location.href).origin !== location.origin) return; } catch (_) { }      // 다른 사이트의 그림·스크립트(라이선스 배지·유튜브 등)가 학교망에서 막힌 것은 우리 오류가 아니다
        const name = shortFile(raw) || (t.tagName ? t.tagName.toLowerCase() : '알 수 없음');
        handleError('파일 못 불러옴: ' + name, name);
        return;
      }
      const msg = (e && e.message) || (e && e.error && e.error.message) || '';
      const file = (e && e.filename) || '';
      const stack = (e && e.error && e.error.stack) || '';
      if (shouldDrop(msg, file, stack)) return;
      const fName = shortFile(file);
      const loc = fName ? (fName + ':' + (e.lineno || 0) + ':' + (e.colno || 0)) : locFromStack(stack);
      handleError(msg || '알 수 없는 오류', loc);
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
      handleError(msg, locFromStack(stack));
    } catch (err) { }
  });

  window.ErrorReport = { isAuto, setAuto };
})();
