(function () {
  'use strict';
  const norm = s => { s = String(s || '').replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g,''); return s.normalize ? s.normalize('NFKC') : s; };
  const DASH = /[\u2010-\u2015\u2212]/g;
  const PHONE = /(?:^|[^\d.]|(?:^|[^\d])\.)(?:\(?[+]?82\)?[\s.-]*(?:\(?0\)?[\s.-]*|\(0)?|\(?0)(?:1[016789]|2|[3-6][1-5]|70|50\d?)\)?[\s.-]*\(?\d{3,4}\)?[\s.-]*\d{4}(?!\d|\.\d)/;
  const RRN = /(?:^|[^\d])\d{6}[\s.-]*[1-8]\d{6}(?!\d)/;
  const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)*\s*\.\s*[A-Za-z]{2,}/;
  const SCHOOL = /[가-힣A-Za-z○〇]+(?:초등|중|고등)학교|\d+\s*학년\s*\d+\s*반|\d+\s*[-/]\s*\d+\s*반|(?:^|[^가-힣])(?!(?:[가-힣]*(?:수업|연수|작업|실행|로딩|준비|진행|사용|확인|연결|작동|개발|제작|조립|코딩|저장|테스트|보정|재생|편집|실험|공연|설치|전송|굽기|충전|대기|이동|측정|분석|출력|연습|조종|미션|동작|공유|시험|촬영|녹화|감상|구경|고민|수정|점검|검사|계산|생각|통신|회전|반복|시작|복귀|정지|[가-힣]?는)중|[가-힣]*(?:밀리|마이크로|나노)초|(?:최|당|애|기|연|월|식|양|약|잡|화|태|시|원|수|해|건)초|집중|비중|신중|가중|하중|체중|도중|한중|연중|방중|기중|공중|수중|우중|정중|어중|이중|그중|나중)(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))[가-힣○〇]{2,}[초중](?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])(?:[가-힣○〇]{2,}(?:여|외|과|예|체|공|상|농)|[가-힣○〇]+(?:영재|마이스터|자사|정보|디지털|소프트웨어|로봇|항공|해양|국제|자율))고(?=(?:(?:에서부터|에서는|에서도|에서|으로|이나|까지|부터|처럼|보다|라고|이고|입니다|이에요|예요|에요|이랑|랑|하고|에게|한테|께|로|에|의|은|는|이|가|을|를|과|와|도|만|야)?(?:$|[^가-힣A-Za-z0-9])|\d))|(?:^|[^가-힣])[가-힣○〇]{2,}고(?=(?:등학교|교|학생|교사|선생|출신|\s*\d+\s*(?:학년|반)))/;
  function hasPriv(s) { const t = norm(s).replace(DASH, '-'), p = t.replace(/\//g, '-'); return PHONE.test(p) || RRN.test(p) || EMAIL.test(t); }
  function hasSchool(s) { return SCHOOL.test(norm(s).replace(DASH, '-')); }
  function containsPrivateText(value) { return hasPriv(value) || hasSchool(value); }
  const WORLD_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ6C7HcLRfK1vi_11IUKEJywVTHTf4SQTjiNJGZhLZgkd0LzsXyuHNd0Px-jOnATLR9rQIEdgl-im5y/pub?gid=2121750750&single=true&output=csv';
  const page = new URL(location.href);
  const css = document.createElement('style');
  css.textContent = `
    body:not([data-mode="code"]):not([data-mode="show"]) #galSend {display:none}
    #galKinds[hidden],#galDialog [hidden]{display:none!important}
    #galKinds button[aria-pressed="true"]{background:#285792;border-color:#7ab8ff}
    #galList .performance {padding:14px;gap:9px;background:linear-gradient(140deg,#243754,#192338);border:1px solid #3b5274;border-radius:10px}
    .performance small{color:#b1c7e9}
    .performance .score{display:flex;gap:2px;height:12px;border-radius:4px;overflow:hidden}
    .performance .score i{min-width:1px;background:#69b8ff}
    .performance .score i:nth-child(even){background:#9f89ed}
    .performance a{color:#96ceff}
    .performance footer{display:flex;gap:6px;flex-wrap:wrap}
    body[data-mode="show"] #galSend{display:inline-flex}
    #galDialog {box-sizing:border-box;width:min(360px,92vw);border:1px solid #abb9cd;
      border-radius:14px;padding:18px;color:#172a40;background:white}
    #galDialog::backdrop {background:#15223788}
    #galDialog form {display:grid;gap:12px}
    #galDialog h2 {font-size:17px;margin:0;padding-right:28px}
    #galDialog input[type=text],#galDialog select {box-sizing:border-box;width:100%;padding:6px}
    #galDialog small {line-height:1.5}
    #galCross {position:absolute;right:10px;top:10px}
    #galError {color:#a01521}
    #galError:empty {display:none}
    body.gpreview #main {position:fixed!important;inset:0!important;width:100%!important;height:100%!important}
    body.gpreview :is(#side,#split,#modeTabs,#coach,#pouchBox,#bFeedback,#fbBack),
    body.gpreview #main > :not(#cv),body.gpreview > :not(#app,#galReplay,script,style) {display:none!important}
    #galReplay {position:fixed;top:8px;left:8px;z-index:1000;background:white;color:#172a40;
      border-radius:8px;padding:5px 8px}
    #galReplay button {margin-left:8px}
    #galPanel {font-size:15px;overflow-wrap:anywhere;min-width:0}
    #galPanel :is(button,select,summary) {font-size:14px;min-height:44px;cursor:pointer}
    #galPanel .galOpenBtn{display:block;width:100%;min-height:32px;padding:6px 10px;font-size:13px;line-height:1.3}
    #galPanel summary {line-height:44px}
    #galPanel .galRow {display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}
    #galPanel [aria-pressed=true] {outline:2px solid #64aaff;outline-offset:-2px}
    #galWin {position:absolute;z-index:30;left:2%;top:2%;width:96%;height:96%;max-width:100%;max-height:100%;
      box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;resize:both;background:#151e30;
      color:#eef3ff;border:1px solid #526387;border-radius:12px;box-shadow:0 8px 26px #0009}
    #galWin[hidden],#galWin.fold #galBody {display:none}
    #galWin.fold {left:auto!important;top:auto!important;bottom:10px;right:10px;width:auto!important;height:auto!important;resize:none}
    #galBar,#galWin .galRow {display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    #galBar {padding:6px 10px;background:#293853;cursor:grab;touch-action:none;user-select:none}
    #galBar strong {margin-right:auto}
    #galBack,#galWin.fold #galBar strong,#galWin.fold #galFold,#galWin.fold #galHelp,#galWin.fold #galTour,#galWin.fold #galHelpBox {display:none}
    #galTour{white-space:nowrap;font-size:12px;padding:3px 9px}
    #galHelp{min-width:26px;border-radius:50%;font-weight:700}
    #galHelpBox{margin:0;padding:8px 12px;background:#1f2b42;border-bottom:1px solid #3a4a6a;font-size:13px;line-height:1.5;color:#e6edf8}
    #galHelpBox ol{margin:4px 0 4px 18px;padding:0}
    #galHelpBox small{color:#9fb0cc}
    #galWin.fold #galBack {display:block}
    #galBody {padding:10px;overflow:auto;min-height:0;scrollbar-gutter:stable}
    #galBody .galRow,#galSent {margin-bottom:8px}
    #galPager[hidden],#galWorldUse[hidden]{display:none}
    #galPager button[aria-disabled="true"]{opacity:.45;cursor:default}
    #galWin [aria-pressed=true] {outline:2px solid #74baff}
    #galList {display:grid;grid-template-columns:repeat(var(--gal-cols,3),minmax(0,1fr));gap:10px}
    .galCard {position:relative;display:grid;align-content:start;gap:4px;min-width:0;overflow-wrap:anywhere;
      padding:7px;border-radius:9px;background:#26334b;cursor:pointer}
    .galArt {position:relative;aspect-ratio:4/3;background:#414a59;display:grid;place-items:center;border-radius:6px;overflow:hidden}
    .galArt canvas {position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
    .galActions {display:none;position:absolute;inset:7px 7px auto;flex-wrap:wrap;gap:3px;padding:4px;background:#152034eb}
    .galCard:focus-within .galActions,.galCard.touch .galActions {display:flex}
    @media(hover:hover){.galCard:hover .galActions {display:flex}}
    @media(hover:none){.galCard.directPreview .galActions {display:flex}}
    #main.dictPaired{--dict-pocket:clamp(min(48%,180px),33%,350px)}
    #main.dictPaired>#pouchBox{left:auto!important;right:8px!important;top:52px!important;width:var(--dict-pocket)!important;
      min-width:0;max-height:calc(100% - 52px - var(--dict-bottom,110px))}
    #main.dictPaired>#pouchBox .pcBody{padding-inline:5px}
    #main.dictPaired>#pouchBox .pcTray{padding-inline:4px}
    #main.dictPaired>#pouchBox .pcVisualCard{padding:3px 4px}
    #main.dictPaired>#pouchBox .pocketGroupBody{padding:2px 0 0 3px;margin-inline-start:2px}
    #main.dictPaired>#pouchBox .pcRow>button{white-space:nowrap}
    #main.dictPaired>#pouchBox .pcRepeatCount input{width:35px}
    #main.dictPaired>#pouchBox .pcClipSpeed input{width:44px;text-align:center;padding-inline:1px}
    #main.dictPaired>#pouchBox #pouchTrayActions button{padding:4px 2px;word-break:keep-all}
    #main.dictPaired>#pouchBox .pcBar{cursor:default}
    #main.dictPaired>#pouchBox .pcResize,#galWin:is(.pouchPair,.clipInsert) #galTabs{display:none}
    #galWin.pouchPair:not(.fold){left:8px;top:52px;width:calc(100% - var(--dict-pocket) - 24px);
      max-width:calc(100% - var(--dict-pocket) - 16px);height:calc(100% - 52px - var(--dict-bottom,110px));max-height:calc(100% - var(--dict-bottom,110px));resize:none}
    #galWin.pouchPair.fold {bottom:62px}
    #galSizeGrip{display:none}
    #galWin.pouchPair:not(.fold) #galSizeGrip{display:block;position:absolute;bottom:0;right:0;width:23px;height:23px;
      min-width:0;padding:0;cursor:nwse-resize;touch-action:none;border-radius:6px 0 11px 0;color:#bdccee}
    @media(max-width:699px){#galWin:not(.fold,.pouchPair){position:fixed;inset:0!important;width:100%!important;height:100%!important;resize:none}}
    @media(max-width:699px) and (orientation:portrait){
      #main.dictPaired>#pouchBox,#galWin.pouchPair:not(.fold){top:8px}
      #main.dictPaired>#pouchBox,#galWin.pouchPair:not(.fold){height:calc(100% - 8px - var(--dict-bottom,58px));max-height:calc(100% - 8px - var(--dict-bottom,58px))}
    }
  `;
  document.head.append(css);

  const hasColor = code => /\bstrip\.showColor\s*\(/.test(code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,''));
  let addedBar = false;
  /* 동작 사전 코드를 가져올 때: 네오픽셀 단추를 «직접» 켜 둔 때만 색 줄(strip.showColor)을 같이 넣는다.
     꺼 두었으면 색 줄만 빼고 움직임만 넣는다. (미리보기가 잠깐 켠 것은 켠 걸로 치지 않는다) */
  const neoOn = () => { const b = document.getElementById('bNeo'); return !!b && b.classList.contains('on') && !addedBar; };
  const dictCode = (code, keep = neoOn()) => keep ? code : String(code).split('\n').filter(l => !/^\s*strip\s*\.\s*showColor\b/.test(l)).join('\n');
  window.dictCode = code => dictCode(code);
  document.getElementById('bNeo')?.addEventListener('click', e => { if (e.isTrusted) addedBar = false; });      // 사용자가 직접 누르면 «미리보기가 켠 것»이 아니라 «내가 켠/끈 것»
  function restoreBar() {
    const b = document.getElementById('bNeo');
    if (addedBar && b.classList.contains('on')) b.click();
    addedBar = false;
  }
  function showBar(code) {
    const b = document.getElementById('bNeo');
    if (!hasColor(code)) restoreBar();
    else if (!b.classList.contains('on')) {
      b.click();
      addedBar = b.classList.contains('on');
    }
  }
  function playPreview() {
    document.body.classList.add('gpreview');
    const label = document.createElement('div');
    label.id = 'galReplay';
    label.hidden = true;
    label.innerHTML = '<span></span><button type="button">다시 보기</button>';
    document.body.append(label);
    let ready = false;
    let last;
    function run() {
      // 미리 보는 동안에는 안내 화면처럼 내 코드를 저장하지 않아요.
      window.__tourDemo = true;
      const input = document.getElementById('pText');
      showBar(last.code);
      input.value = last.code;
      input.dispatchEvent(new Event('input', {bubbles:true}));
      document.getElementById('pRun2').click();
      label.firstElementChild.textContent = '▶ ' + last.name;
      label.hidden = false;
    }
    label.querySelector('button').onclick = run;
    function allowedPreviewOrigin(origin) {
      if (!origin || origin === 'null') return false;
      if (origin === location.origin || origin === 'https://script.google.com') return true;
      try {
        const u = new URL(origin);
        return u.protocol === 'https:' && !u.port && u.hostname.endsWith('.googleusercontent.com');
      } catch (_) { return false; }
    }
    window.addEventListener('message', event => {
      const item = event.data;
      if (!allowedPreviewOrigin(event.origin) || event.source !== parent || item?.type !== 'gallery-preview' ||
          typeof item.code !== 'string' || typeof item.name !== 'string') return;
      last = item;
      if (ready) run();
    });
    window.addEventListener('load', () => setTimeout(() => {
      document.querySelector('#coach .cSkip')?.click();
      document.querySelector('#modeTabs button[data-m="code"]')?.click();
      aimStudioCamera('iso',560);
      orbit.update();
      window.dispatchEvent(new Event('resize'));
      ready = true;
      if (last) run();
      parent.postMessage({type:'gallery-ready'}, '*');
    }, 1500), {once:true});
  }

  const isGalUrl = u => {
    if (typeof u !== 'string') return false;
    try {
      const p = new URL(u);
      const webAppPath = /^\/(?:macros\/s\/|a\/macros\/[a-z0-9.-]+\/s\/|a\/[a-z0-9.-]+\/macros\/s\/)[\w-]+\/exec$/i;
      return p.origin === 'https://script.google.com' && webAppPath.test(p.pathname)
        && !p.username && !p.password && !p.search && !p.hash;
    } catch (_) { return false; }
  };
  const url = page.searchParams.get('gal');
  const ban = page.searchParams.get('ban')?.trim();
  const linkState = new URLSearchParams(page.hash.slice(1));
  const linkKey = linkState.get('gkey');
  const savedBridge = window.history.state?.robotGalleryChannel;
  let bridgeChannel = linkState.get('gbridge');
  const validKey = key => typeof key === 'string' && /^[a-f0-9]{64}$/.test(key);
  let room;
  let cid = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  try {
    room = JSON.parse(localStorage.getItem('robot_gallery'));
  } catch (_) {}
  if (url === null && savedBridge?.url === room?.url && savedBridge?.ban === room?.ban) bridgeChannel = savedBridge?.id;
  if (url !== null && page.searchParams.has('ban')) {
    if (isGalUrl(url) && ban && validKey(linkKey)) {
      const hasRoom = !!(isGalUrl(room?.url) && room.ban);
      const diff = hasRoom && (room.url !== url || room.ban !== ban);
      if (!diff || confirm('지금 «' + room.ban + '» 반 갤러리에 연결돼 있어요. «' + ban + '» 반 갤러리로 바꿀까요?')) {
        room = {url, ban, key:linkKey, localOnly:linkState.get('gscope') === 'local'};
        try { localStorage.setItem('robot_gallery', JSON.stringify(room)); } catch (_) {}
        toast('🖼 ' + ban + ' 반 갤러리에 연결했어요');
      } else bridgeChannel = null;
    } else {
      bridgeChannel = null;
      toast('선생님에게 최신 반 갤러리 링크를 받아 다시 열어 주세요');
    }
    page.searchParams.delete('gal');
    page.searchParams.delete('ban');
    if (linkState.has('gkey') || linkState.has('gscope') || linkState.has('gbridge')) {
      for (const key of ['gkey','gscope','gbridge']) linkState.delete(key);
      page.hash = linkState.toString();
    }
    const historyState = {...window.history.state};
    if (bridgeChannel) historyState.robotGalleryChannel = { id: bridgeChannel, url: room.url, ban: room.ban };
    else delete historyState.robotGalleryChannel;
    window.history.replaceState(historyState, '', page.href);
  }
  try {
    const saved = localStorage.getItem('robot_gallery_cid');
    if (saved) cid = saved;
    else localStorage.setItem('robot_gallery_cid', cid);
  } catch (_) {}
  if (page.searchParams.get('gpreview') === '1') {
    playPreview();
    return;
  }

  let connected = !!(isGalUrl(room?.url) && room.ban && validKey(room.key));
  window.hasClassGallery = () => connected;
  let bridgeOrigin = '';
  try {
    const parentPage = new URL(document.referrer);
    if (bridgeChannel && room?.localOnly && parent !== window && parentPage.protocol === 'https:'
      && (parentPage.hostname === 'script.google.com' || /^[a-z0-9-]+-script\.googleusercontent\.com$/.test(parentPage.hostname))) bridgeOrigin = parentPage.origin;
  } catch (_) {}
  const bridgeRequests = new Map();
  let bridgeId = 0;
  if (bridgeOrigin) addEventListener('message',event => {
    const d = event.data;
    if (event.source !== parent || event.origin !== bridgeOrigin || d?.type !== 'robot-school-gallery-reply' || d.channel !== bridgeChannel) return;
    bridgeRequests.get(d.id)?.(d.result);
  });
  function callSchool(payload) {
    if (!bridgeOrigin) throw Object.assign(new Error(),{galleryMessage:'학교 계정으로 로그인한 뒤 선생님이 준 학교 갤러리 링크를 다시 열어 주세요.'});
    return new Promise((resolve,reject) => {
      const id = ++bridgeId;
      const timer = setTimeout(() => { bridgeRequests.delete(id); reject(new Error('timeout')); },15000);
      bridgeRequests.set(id,result => { clearTimeout(timer); bridgeRequests.delete(id); resolve(result); });
      parent.postMessage({type:'robot-school-gallery',channel:bridgeChannel,id,payload},bridgeOrigin);
    });
  }
  const template = document.getElementById('galleryTab');
  template.replaceWith(template.content);
  const panel = document.createElement('section');
  panel.id = 'galPanel';
  panel.dataset.mode = 'gallery';
  panel.innerHTML = '<button class="galOpenBtn" title="친구의 작품을 눌러 크게 봐요">🖼 갤러리 창 열기</button>';
  const gifHelp = document.querySelector('#toolsDet .gifHelp');
  if (gifHelp) panel.append(gifHelp.cloneNode(true));
  const win = document.createElement('section');
  win.id = 'galWin';
  win.hidden = true;
  win.setAttribute('aria-label','갤러리');
  win.innerHTML = `<header id="galBar"><strong>🖼 갤러리</strong><button id="galBack">🖼 갤러리로 돌아가기</button>
    <button id="galTour" type="button" title="갤러리 쓰는 법을 차근차근 알려 줘요">🖼 갤러리 안내</button><button id="galHelp" type="button" aria-label="그림이 안 움직일 때" aria-expanded="false" title="카드 그림이 움직이지 않을 때 어떻게 하는지 알려 줘요">?</button><button id="galFold" aria-label="접기" title="3D 화면을 넓게 보고 싶을 때 갤러리 창을 접어요.">▁</button><button id="galExit" aria-label="닫기" title="갤러리 보기를 마쳤을 때 창을 닫아요.">✕</button></header>
    <div id="galHelpBox" hidden><b>카드 그림이 안 움직여요</b><br>컴퓨터의 «애니메이션 효과»가 꺼져 있을 때 그래요. 잘못하신 게 아닙니다.<ol><li>키보드에서 <b>Windows 키 + I</b> (설정)</li><li><b>접근성</b> → <b>시각 효과</b></li><li><b>애니메이션 효과</b>를 <b>켬</b>으로</li><li>이 화면에서 <b>Ctrl+F5</b></li></ol><small>맥은 «손쉬운 사용 → 디스플레이 → 동작 줄이기»를 꺼요.</small></div>
    <div id="galBody"><div class="galRow" id="galTabs"><button id="galClass">🧑‍🤝‍🧑 우리 반</button><button id="galSchool">🏫 우리 학교</button><button id="galWorld">🌏 모두의 갤러리</button><button id="galDict">📚 동작 사전</button></div>
    <div id="galKinds" class="galRow"><button id="galMotion">🤖 동작</button><button id="galShow">🎭 공연</button><button id="galDevice">이 기기 공연</button></div><p id="galHint">선생님이 준 우리 반 링크로 한 번 열면 우리 반과 우리 학교 작품도 보여요</p>
    <div class="galRow"><label hidden>곡 고르기 <select id="galSong"><option value="">전체 곡</option></select></label><label>종류 <select id="galCat"><option>전체</option><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <label>정렬 <select id="galSort"><option>새 작품순</option><option>많이 담은 순</option></select></label><button id="galRefresh">🔄 새로고침</button></div>
    <details id="galSent"><summary>📤 내가 보낸 작품</summary><div id="galStates" role="status"></div></details>
    <div id="galStatus" role="status"></div>
    <div id="galPager" class="galRow" hidden>
      <label>한 페이지 <select id="galSize"><option value="auto">자동</option><option value="9">9개</option><option value="16">16개</option><option value="25">25개</option></select></label>
      <button type="button" id="galPrev">이전</button><span id="galPage" role="status"></span><button type="button" id="galNext">다음</button>
    </div><div id="galList"></div></div><button id="galSizeGrip" type="button" aria-label="동작 사전 크기 조절" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" title="끌거나 화살표로 크기 조절">◢</button>`;
  document.getElementById('main').append(win);
  document.getElementById('modeTabs').after(panel);
  const classTab = document.getElementById('galClass');
  const schoolTab = document.getElementById('galSchool');
  const worldTab = document.getElementById('galWorld');
  const dictTab = document.getElementById('galDict');
  const song = document.getElementById('galSong');
  for (const group of window.MOTION_DICT || []) {
    song.add(new Option(group.title, String(group.no)));
  }
  const category = document.getElementById('galCat');
  const sort = document.getElementById('galSort');
  const refresh = document.getElementById('galRefresh');
  const list = document.getElementById('galList');
  const status = document.getElementById('galStatus');
  const pager = win.querySelector('#galPager'), pageSize = win.querySelector('#galSize');
  const prevPage = win.querySelector('#galPrev'), nextPage = win.querySelector('#galNext'), pageLabel = win.querySelector('#galPage');
  let pageIndex = 0, shownSize = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function gallerySize() {
    return pageSize.value === 'auto' ? (win.clientWidth >= 1080 && win.clientHeight >= 680 ? 16 : 9) : Number(pageSize.value);
  }
  function columns() {
    const width = win.querySelector('#galBody').clientWidth;
    list.style.setProperty('--gal-cols', Math.max(1, Math.min(Math.sqrt(gallerySize()), Math.floor((width - 10) / 160))));
  }
  const sent = document.getElementById('galSent');
  sent.hidden = !connected;
  document.getElementById('galHint').hidden = connected;
  function connectionHelp(error, school = true) {
    if (error?.galleryMessage) return error.galleryMessage;
    if (navigator.onLine === false) return '갤러리는 인터넷 연결이 필요해요. 연결한 뒤 다시 눌러 보세요.';
    if (school) return room?.localOnly
      ? '학교 계정으로 로그인했는지 확인하고 선생님이 준 반 링크를 다시 열어 보세요.'
      : '갤러리에 연결하지 못했어요. 인터넷을 확인하고 선생님이 준 최신 반 링크를 다시 열어 보세요.';
    return '모두의 갤러리에 연결하지 못했어요. 인터넷을 확인하고 다시 눌러 보세요.';
  }
  async function timedFetch(input, init, read, ms = 15000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const response = await fetch(input, { ...init, signal: ctrl.signal });
      return read ? await read(response) : response;
    } catch (err) {
      if (ctrl.signal.aborted) {
        const e = new Error('timeout');
        e.name = 'AbortError';
        e.timeout = true;
        throw e;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  let worldCache;
  let source = connected ? 'class' : 'world';
  let artworks = [], request = 0;

  function csvItems(csv) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < csv.length; i++) {
      const ch = csv[i];
      if (ch === '"') {
        if (quoted && csv[i + 1] === '"') { field += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && ch === ',') {
        row.push(field); field = '';
      } else if (!quoted && (ch === '\n' || ch === '\r')) {
        if (ch === '\r' && csv[i + 1] === '\n') i++;
        rows.push([...row, field]); row = []; field = '';
      } else field += ch;
    }
    if (quoted) throw new Error();
    rows.push([...row, field]);
    return rows.slice(1).map(([name, cat, nick, code, t]) => ({name, cat, nick, code, t}));
  }

  async function roomItems(act, ids, scope) {
    const address = new URL(room.url);
    address.searchParams.set('act', act);
    address.searchParams.set('ban', room.ban);
    address.searchParams.set('key', room.key);
    if (scope) address.searchParams.set('scope', scope);
    if (ids) address.searchParams.set('ids', ids.join(','));
    const result = room.localOnly ? await callSchool({act,ids:ids?.join(','),scope}) : await timedFetch(address, {cache:'no-store'}, async response => {
      if (!response.ok) throw new Error();
      return response.json();
    });
    if (!result.ok || !Array.isArray(result.items)) throw Object.assign(new Error(),{galleryMessage:result.msg});
    return result.items;
  }

  // 갤러리 작품을 크게 보는 동안에는 «▶ 처음부터 실행» 이 입력창 코드가 아니라 그 작품을 다시 보여 준다
  let watching = null, previousView = null;
  document.getElementById('pRun')?.addEventListener('click', e => {
    if (!watching || !win.classList.contains('fold') || (source !== 'dict' && document.body.dataset.mode !== 'gallery')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    document.getElementById('pStop')?.click();
    playCardPreview({...watching});
  }, true);

  async function playCardPreview(watch) {
    watching = watch;
    const previousRun = PH.run;
    try {
      await preview(watch.item);
      if (!watch.returnToList || watching !== watch) return;
      const physicsRun = PH.run;
      while (watching === watch && PH.on && physicsRun && physicsRun !== previousRun && PH.run === physicsRun)
        await new Promise(requestAnimationFrame);
    } catch (error) {
      console.error(error);
    }
    if (!watch.returnToList || watching !== watch) return;
    const focus = document.activeElement;
    fold(false, false);
    fit();
    if (focus === document.body || win.contains(focus))
      (watch.card.isConnected ? watch.card : source === 'dict' ? song : worldTab).focus({preventScroll:true});
  }

  function preview(item) {
    if (!ensureRobot()) return;
    ensureFlat();
    if (!previousView) {
      previousView = {position:camera.position.clone(), target:orbit.target.clone()};
      const bounds = new THREE.Box3();
      for (const part of items) bounds.union(meshBox(part.obj));
      bounds.getCenter(orbit.target);
      aimStudioCamera('iso', Math.max(420,bounds.getSize(new THREE.Vector3()).length()*1.5));
      orbit.update();
    }
    window.EXPREVIEW = true;
    showBar(item.code);
    return runMotion(item.code, Number(document.getElementById('pDelay').value) || 25);
  }

  function bag(item) {
    if (source !== 'dict' && source !== 'world' && !checkRoom()) return;      // 다른 창에서 반을 바꾼 뒤 이전 반 작품을 담지 않게
    if(source==='dict' && dictInsert && win.classList.contains('pouchPair')) {
      edit(item);
      return;
    }
    window.pouchAdd(item.name, source === 'dict' ? window.firstExampleHint?.(dictCode(item.code)) ?? dictCode(item.code) : item.code);
    if (source === 'dict' || source === 'world' || !item.id) return;
    const key = room.ban + '|' + item.id;
    async function sendOnce() {
      if (!checkRoom() || !connected) return;
      // 오늘 담은 작품만 기억한다(하루가 지나면 지워서 쌓이지 않게)
      const today = new Date().toDateString();
      try {
        let done = JSON.parse(localStorage.getItem('robot_gallery_bag') || '{}');
        if (done.day !== today) done = {day:today, ids:[]};
        if (done.ids.includes(key)) return;
        done.ids.push(key);
        localStorage.setItem('robot_gallery_bag', JSON.stringify(done));
      } catch (_) { return; }
      const payload = {act:'bag',id:item.id,cid};
      try {
        if (room.localOnly) await callSchool(payload);
        else await timedFetch(room.url, {method:'POST', headers:{'Content-Type':'text/plain'},
          body:JSON.stringify({...payload,ban:room.ban,key:room.key})});
      } catch (_) {}
    }
    if (navigator.locks) navigator.locks.request(key, sendOnce);
    else sendOnce();
  }

  function stopGalleryPreview(stopPlayback = true) {
    if (!watching) return;
    watching = null;
    if (stopPlayback) document.getElementById('pStop')?.click();
    window.EXPREVIEW = false;
    if (previousView) {
      orbit.target.copy(previousView.target);
      camera.position.copy(previousView.position);
      orbit.update();
      previousView = null;
    }
  }

  function edit(item) {
    const keepColor = neoOn();      // 미리보기를 멈추기(restoreBar) 전에 «내가 켠 것인지» 본다
    if(source==='dict'&&dictInsert){
      const insert=dictInsert;
      closeGallery(false);
      insert({...item, code: dictCode(item.code, keepColor)});
      return;
    }
    stopGalleryPreview();
    restoreBar();
    win.hidden = true;
    setPouchPair(false);
    dictOpener = null;
    setMode('code', true);
    const input = document.getElementById('pText');
    const previous = input.value;
    if (source === 'dict') {
      const dcode = dictCode(item.code, keepColor), code = window.firstExampleHint?.(dcode) ?? dcode;
      input.value = '// ▼ ' + item.name.replace(/\s+/g, ' ') + '\n' + code + '\n// ▲';
    } else input.value = item.code;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    exUndoShow(previous);
    if (input.closest('.blockSourceHidden')) document.querySelector('#codeBlockList [data-block-focus]')?.focus();
    else input.focus();
    toast('가져왔어요. ↶ 되돌리기를 누르면 원래 코드로 돌아가요');
  }

  const MAX_BAKED = 60;
  const BAKE_BATCH = 4;
  const baked = new Map();
  const cards = new Map();
  const onscreen = new Set();
  let frame = 0;
  let bakeJob = null;
  let bakeTimer = 0;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && cards.has(entry.target)) onscreen.add(entry.target);
      else onscreen.delete(entry.target);
    }
    schedule();
  }, {root:win.querySelector('#galBody')});

  function getBaked(key) {
    if (!baked.has(key)) return undefined;
    const pics = baked.get(key);
    baked.delete(key);
    baked.set(key, pics);
    return pics;
  }
  function setBaked(key, pictures) {
    if (baked.has(key)) baked.delete(key);
    baked.set(key, pictures);
    while (baked.size > MAX_BAKED) {
      const oldest = baked.keys().next().value;
      const oldPics = baked.get(oldest);
      baked.delete(oldest);
      if (Array.isArray(oldPics)) {
        for (const c of oldPics) { c.width = 0; c.height = 0; }
      }
    }
  }
  function cancelBake() {
    bakeJob = null;
    if (bakeTimer) { clearTimeout(bakeTimer); bakeTimer = 0; }
  }

  function startBake(card, key, code) {
    const steps = parseMotion(code, Number(document.getElementById('pDelay').value) || 25)
      .filter(s => ['work','home','pause','led'].includes(s.t));
    const count = Math.min(40, steps.length + 1);
    const shots = new Set(Array.from({length:count}, (_,i) => Math.round(i * steps.length / Math.max(1, count - 1))));
    return {
      card, key, steps, shots,
      i: 0,
      angles: Array(12).fill(0),
      color: hasColor(code) ? 'black' : null,
      pictures: [],
      camTarget: null,
      camPos: null,
      done: false
    };
  }

  function stepBake(job, batch = BAKE_BATCH) {
    if (!ensureRobot()) { job.done = true; return; }
    ensureFlat();
    const size = renderer.getSize(new THREE.Vector2());
    const pos = camera.position.clone(), rotation = camera.quaternion.clone();
    const aspect = camera.aspect, target = orbit.target.clone(), saved = curD.slice();
    const parts = items.map(it => [it.obj,it.obj.position.clone(),it.obj.quaternion.clone()]);
    const overlays = typeof PH === 'undefined' ? [] : [PH.ov, PH.sg].filter(Boolean).map(obj => [obj, obj.visible]);
    try {
      for (const [obj] of overlays) obj.visible = false;
      renderer.setSize(240,180,false);
      camera.aspect = 4/3;
      camera.updateProjectionMatrix();
      if (job.camTarget && job.camPos) {
        orbit.target.copy(job.camTarget);
        camera.position.copy(job.camPos);
        camera.lookAt(orbit.target);
      }
      let drawn = 0;
      while (job.i <= job.steps.length && drawn < batch) {
        const i = job.i++;
        const step = job.steps[i-1];
        if (step?.t === 'work') job.angles = job.angles.map((v,j) => v + step.d[j]);
        if (step?.t === 'led') job.color = 'rgb(' + step.c.join(',') + ')';
        if (step?.t === 'home') job.angles.fill(0);
        if (!job.shots.has(i)) continue;
        applyD(job.angles);
        if (i === 0) {
          const bounds = new THREE.Box3();
          for (const it of items) bounds.union(meshBox(it.obj));
          bounds.getCenter(orbit.target);
          const distance = Math.max(100,bounds.getSize(new THREE.Vector3()).length()*1.2);
          aimStudioCamera('iso',distance);
          job.camTarget = orbit.target.clone();
          job.camPos = camera.position.clone();
        }
        renderer.render(scene,camera);
        const picture = document.createElement('canvas');
        picture.width = 240; picture.height = 180;
        const ctx = picture.getContext('2d');
        ctx.drawImage(renderer.domElement,0,0,240,180);
        if (job.color) {
          ctx.fillStyle = 'white'; ctx.fillRect(8,161,54,11);
          ctx.fillStyle = job.color; ctx.fillRect(9,162,52,9);
        }
        picture.score = job.angles.reduce((a,v) => a + Math.abs(v), 0);      // 가장 많이 움직인 모습을 첫 그림으로 쓰려고
        job.pictures.push(picture);
        drawn++;
      }
      if (job.i > job.steps.length) job.done = true;
    } finally {
      curD = saved;
      for (const [obj, visible] of overlays) obj.visible = visible;
      for (const [obj,p,q] of parts) {
        obj.position.copy(p); obj.quaternion.copy(q); obj.updateMatrixWorld(true);
      }
      if (wState.servo || wState.bat) updateWires();
      orbit.target.copy(target); camera.position.copy(pos); camera.quaternion.copy(rotation);
      camera.aspect = aspect; camera.updateProjectionMatrix();
      renderer.setSize(size.x,size.y,false);
      renderer.render(scene,camera);
    }
  }

  function pickVisibleBake() {
    let bestCard = null, bestView = null, bestTop = Infinity;
    const animated = list.querySelector('.galCard:hover') || document.activeElement?.closest?.('.galCard');
    for (const card of onscreen) {
      const view = cards.get(card);
      if (!view || baked.has(view.key)) continue;
      const top = card.getBoundingClientRect().top;
      if (top < bestTop) { bestTop = top; bestCard = card; bestView = view; }
    }
    return bestCard ? [bestCard, bestView] : null;
  }

  function schedule() {
    if (!frame && onscreen.size && !document.hidden && !win.hidden && !win.classList.contains('fold'))
      frame = requestAnimationFrame(tick);
  }
  function posterIndex(pictures) {
    if (pictures.poster == null) { let best = 0; pictures.forEach((c,i) => { if ((c.score||0) > (pictures[best].score||0)) best = i; }); pictures.poster = best; }
    return pictures.poster;
  }
  function tick(now) {
    frame = 0;
    if (document.hidden || win.hidden || win.classList.contains('fold')) return;
    const busy = (RUNINFO?.tok === motionTok && !RUNINFO.done) || PH.run ||
      window.MUSKIN?.tok === motionTok || window.RobotUI?.active?.();
    if (!bakeTimer) {      // 로봇이 움직이는 중에도 조금씩 만든다 — 기다리기만 하면 «준비 중» 이 끝나지 않는다
      if (bakeJob && (!onscreen.has(bakeJob.card) || baked.has(bakeJob.key))) bakeJob = null;
      if (!bakeJob) {
        const picked = pickVisibleBake();
        if (picked) {
          const [card, view] = picked;
          try { bakeJob = startBake(card, view.key, view.item.code); }
          catch (error) { console.error(error); setBaked(view.key, []); }
        }
      }
      if (bakeJob) {
        try {
          stepBake(bakeJob, busy ? 1 : BAKE_BATCH);
          if (bakeJob.done) { setBaked(bakeJob.key, bakeJob.pictures); bakeJob = null; }
        } catch (error) {
          console.error(error);
          setBaked(bakeJob.key, []);
          bakeJob = null;
        }
        bakeTimer = setTimeout(() => { bakeTimer = 0; schedule(); }, busy ? 60 : 0);
      }
    }
    const animated = list.querySelector('.galCard:hover') || document.activeElement?.closest?.('.galCard');
    for (const card of onscreen) {
      const view = cards.get(card);
      if (!view) continue;
      const pictures = getBaked(view.key);
      if (!pictures) { view.last = -2; continue; }
      if (!pictures.length) {
        if (view.last !== -1) view.art.textContent = '그림을 만들지 못했어요';
        view.last = -1;
        continue;
      }
      const index = card === animated ? Math.floor(now/125) % pictures.length : posterIndex(pictures);      /* «애니메이션 줄이기» 가 켜진 컴퓨터에서도 올려 보면 움직이게, 평소 그림은 가장 많이 움직인 모습 */
      if (index === view.last) continue;
      view.last = index;
      if (!view.canvas) {
        view.canvas = document.createElement('canvas');
        view.canvas.width = 240; view.canvas.height = 180;
        view.art.replaceChildren(view.canvas);
      }
      view.canvas.getContext('2d').drawImage(pictures[index],0,0);
    }
    schedule();
  }
  document.addEventListener('visibilitychange',schedule);

  const kinds=document.getElementById('galKinds');
  let kind='galMotion';
  const localKey='studio_show_gallery_v1';
  const signature='{"format":"show1",';
  function deviceRows(){
    try{const rows=JSON.parse(localStorage.getItem(localKey));if(Array.isArray(rows))return rows.slice(0,20);}catch{}
    return [];
  }
  function unpack(code){
    if(typeof code!=='string'||!code.startsWith(signature)||code.length>6000)return null;
    try{
      const {id,start,end,delay,scale,sections,tempo}=JSON.parse(code);
      if(typeof id!=='string'||!/^[\w-]{11}$/.test(id)||!Number.isFinite(start)||start<0||!Number.isFinite(end)||
          end-start<1||end-start>180.00001||!Array.isArray(sections)||!sections.length||sections.length>900||
          !Number.isFinite(delay)||Math.abs(delay)>2000||!Number.isFinite(scale)||scale<.2||scale>5||![20,25].includes(tempo))return null;
      let from=0;
      const secs=sections.map(([to,off,text],i)=>{
        if(!Number.isFinite(to)||to<=from||to>end-start+.01||!Number.isFinite(off)||Math.abs(off)>180000||
           typeof text!=='string'||containsPrivateText(text)||(text && window.lintErrors?.(text)?.length))throw Error();
        const sec={id:i+1,name:'구간 '+(i+1),start:from,end:to,off,code:text};
        from=to;return sec;
      });
      if(Math.abs(from-(end-start))>.01)return null;
      return {youtube:{id,start,end},delayMs:delay,scale,secs,cur:1,nextId:secs.length+1,tempo};
    }catch{return null;}
  }
  function pack(){
    const st=window.ShowCtl.snapshot();
    if(!st.youtube)throw Error('공연 탭에서 YouTube 음악을 먼저 불러와 주세요.');
    const {id,start,end}=st.youtube;
    const sections=st.secs.map((sec,i)=>{
      const text=String(sec.code||'');
      if(containsPrivateText(text))throw Error('개인 정보가 있는지 구간 '+(i+1)+'을 확인해 주세요.');
      const clean=text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,' ').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).join('\n');
      if(clean && window.lintErrors?.(clean)?.length)throw Error('구간 '+(i+1)+'의 코드 오류를 먼저 고쳐 주세요.');
      return [sec.end,sec.off||0,clean];
    });
    if(!sections.some(row=>/\bWork\s*\(/.test(row[2])))throw Error('공연에 로봇 동작을 하나 이상 넣어 주세요.');
    const code=JSON.stringify({format:'show1',id,start,end,delay:st.delayMs,scale:st.scale,tempo:Number(document.getElementById('pDelay').value),sections});
    if(code.length>6000)throw Error('공연이 너무 길어요. 구간과 코드를 줄여 주세요. (최대 6,000자)');
    if(!unpack(code))throw Error('구간 길이와 코드를 확인해 주세요.');
    return code;
  }
  function showCard(item){
    const st=unpack(item.code);
    if(!st)return;
    const card=document.createElement('article');
    card.className='galCard performance';
    card.innerHTML='<small></small><strong></strong><div class="score"></div><a target="_blank" rel="noopener noreferrer"></a><footer><button class="pri">가져와서 편집</button></footer>';
    const v=st.youtube;
    card.querySelector('strong').textContent=item.name;
    card.querySelector('small').textContent='🎭 '+(kind==='galDevice'?'이 기기':item.nick||'공유 공연')+' · '+Number((v.end-v.start).toFixed(2))+'초 · '+st.secs.length+'구간';
    for(const sec of st.secs){
      const bar=document.createElement('i');bar.style.flex=String(sec.end-sec.start);bar.title=sec.name;
      card.querySelector('.score').append(bar);
    }
    const link=card.querySelector('a');
    link.href='https://www.youtube.com/watch?v='+v.id+'&t='+Math.floor(v.start)+'s';
    link.textContent='▶ YouTube 원본 보기 ↗';
    card.querySelector('button').onclick=async e=>{
      const btn=e.currentTarget;btn.disabled=true;
      try{await window.ShowCtl.copyShow(st,item.name);}catch{toast('공연을 열지 못했어요. 저장 공간과 구간을 확인해 주세요.');}
      finally{btn.disabled=false;}
    };
    if(kind==='galDevice'){
      const del=document.createElement('button');del.textContent='삭제';
      del.onclick=()=>{if(confirm('이 기기에서 이 공연을 지울까요?')){localStorage.setItem(localKey,JSON.stringify(deviceRows().filter(r=>r.t!==item.t)));draw();}};
      card.querySelector('footer').append(del);
    }
    list.append(card);
  }
  kinds.onclick=e=>{
    if(!e.target.closest('button'))return;
    kind=e.target.closest('button').id;pageIndex=0;load();
  };
  function draw() {
    cancelBake();
    observer.disconnect(); cards.clear(); onscreen.clear();
    list.replaceChildren();
    const rows=kind==='galDevice'?deviceRows():artworks;
    const visible = source === 'dict' ? artworks : kind!=='galMotion'? rows.filter(item=>unpack(item.code)) : artworks.filter(item=>!item.code.startsWith(signature)).filter(item => category.value === '전체' || item.cat === category.value);
    if (source !== 'dict') visible.sort((a, b) => (source !== 'world' && sort.selectedIndex === 1 ? b.bags - a.bags : 0)
      || (new Date(b.t).getTime() || 0) - (new Date(a.t).getTime() || 0));
    if (source!=='dict' && kind!=='galMotion')status.textContent=visible.length?'가져오면 내 공연으로 복사돼요.':kind==='galDevice'?'공연 탭에서 📤 자랑 → 이 기기에 저장을 눌러 보세요.':'아직 공유한 공연이 없어요.';else if (artworks.length) status.textContent = visible.length ? '' : '이 종류에는 아직 작품이 없어요';
    const size = shownSize = gallerySize(), totalPages = Math.max(1, Math.ceil(visible.length / size));
    pageIndex = Math.min(pageIndex, totalPages - 1);
    pager.hidden = !visible.length;
    pageLabel.textContent = '페이지 ' + (pageIndex + 1) + ' / ' + totalPages + ' · 총 ' + visible.length + '개';
    prevPage.setAttribute('aria-disabled', String(pageIndex === 0));
    nextPage.setAttribute('aria-disabled', String(pageIndex + 1 >= totalPages));
    columns();
    const fromDictionary = source === 'dict';
    const fromWorld = source === 'world';
    const returnToList = fromDictionary || fromWorld;
    const pouchOnly = fromWorld || (fromDictionary && win.classList.contains('pouchPair'));
    for (const item of visible.slice(pageIndex * size, (pageIndex + 1) * size)) {
      if(!fromDictionary && kind!=='galMotion'){showCard(item);continue;}
      const card = document.createElement('article');
      card.className = returnToList ? 'galCard directPreview' : 'galCard'; card.tabIndex = 0;
      const art = document.createElement('div');
      art.className = 'galArt'; art.textContent = '🤖 준비 중…';
      const title = document.createElement('strong');
      title.textContent = item.name;
      if (hasColor(item.code)) {
        const badge = document.createElement('span');
        badge.textContent = ' 💡'; badge.title = '네오픽셀 색이 들어 있어요';
        title.append(badge);
      }
      const info = document.createElement('span');
      info.textContent = source === 'dict' ? item.songTitle : [item.nick,source === 'school' ? item.ban : '',item.cat,source !== 'world' ? '👝 ' + (Number(item.bags)||0) : ''].filter(Boolean).join(' · ');
      const actions = document.createElement('div');
      actions.className = 'galActions';
      const watch = () => {
        fold(true);
        playCardPreview({item, card, returnToList});
      };
      const buttons = [['👝 담기',bag]];
      if (!returnToList) buttons.unshift(['▶ 크게 보기',watch]);
      if (!pouchOnly) buttons.push([dictInsert&&fromDictionary?'＋ 여기에 넣기':'✏️ 가져오기',edit]);
      for (const [label,act] of buttons) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = event => { event.stopPropagation(); act(item); };
        actions.append(b);
      }
      let touch = false;
      card.onpointerdown = e => { touch = e.pointerType === 'touch'; };
      card.onclick = () => {
        if (!returnToList && touch && !card.classList.contains('touch')) {
          list.querySelector('.touch')?.classList.remove('touch');
          card.classList.add('touch');
        } else watch();
      };
      card.onkeydown = e => {
        if (e.target !== card || (e.key !== 'Enter' && !(returnToList && e.key === ' '))) return;
        e.preventDefault();
        watch();
      };
      card.append(art,title,info,actions); list.append(card);
      let hash = 2166136261;
      for (const ch of item.code) hash = Math.imul(hash ^ ch.codePointAt(0),16777619);
      const key = source === 'dict' ? 'dict:' + item.id : source !== 'world' ? 'class:' + item.id : 'world:' + item.name + ':' + hash;
      cards.set(card,{item,key,art}); observer.observe(card);
    }
  }

  async function load(force = false) {
    const turn = ++request, key = source;
    pageIndex = 0;
    classTab.setAttribute('aria-pressed', String(key === 'class'));
    schoolTab.setAttribute('aria-pressed', String(key === 'school'));
    worldTab.setAttribute('aria-pressed', String(key === 'world'));
    const dictionary = key === 'dict';
    kinds.hidden=dictionary;
    for(const btn of kinds.children)btn.setAttribute('aria-pressed',String(kind===btn.id));
    dictTab.setAttribute('aria-pressed', String(dictionary));
    song.parentElement.hidden = !dictionary;
    sort.parentElement.hidden = dictionary || key === 'world';
    category.parentElement.hidden = refresh.hidden = dictionary;
    sent.hidden = dictionary || !connected;
    document.getElementById('galHint').hidden = dictionary || connected;
    if (dictionary) {
      artworks = (window.MOTION_DICT || [])
        .filter(group => !song.value || String(group.no) === song.value)
        .flatMap(group => group.items.map((item,index) => ({
          id:item.id, name:window.motionClipName(item,index), code:item.code,
          songTitle:group.title
        })));
      status.textContent = window.MOTION_DICT ? '' : '동작 사전을 불러오지 못했어요';
      draw();
      return;
    }
    artworks = []; draw();
    refresh.disabled = false;
    if(kind!=='galMotion'){category.parentElement.hidden=sort.parentElement.hidden=true;}
    if(kind==='galDevice'){refresh.hidden=true;sent.hidden=true;document.getElementById('galHint').hidden=true;return;}
    if (key === 'world' && !WORLD_CSV) { status.textContent = '모두의 갤러리는 준비 중이에요'; return; }
    if (key !== 'world' && !connected) { status.textContent = '선생님이 준 최신 우리 반 링크(또는 QR)를 열어 주세요.'; return; }
    status.textContent = '작품을 불러오는 중이에요';
    refresh.disabled = true;
    try {
      let rows;
      if (key !== 'world') {
        rows = await roomItems('list', null, key === 'school' ? 'school' : '');
      } else if (force || !worldCache || Date.now() - worldCache.t >= 60000) {
        const text = await timedFetch(WORLD_CSV, undefined, async response => {
          if (!response.ok) throw new Error();
          return response.text();
        });
        rows = csvItems(text);
        if (turn === request) worldCache = {t:Date.now(), rows};
      } else {
        rows = worldCache.rows;
      }
      if (turn !== request) return;
      artworks = rows.filter(row => typeof row?.code === 'string' && row.code.trim());
      status.textContent = artworks.length ? '' : '아직 작품이 없어요';
      draw();
    } catch (err) { if (turn === request) status.textContent = connectionHelp(err,key !== 'world'); }
    finally { if (turn === request) refresh.disabled = false; }
  }
  classTab.onclick = schoolTab.onclick = worldTab.onclick = event => {
    const next = event.currentTarget === classTab ? 'class' : event.currentTarget === schoolTab ? 'school' : 'world';
    if(kind==='galDevice'){kind='galShow';source=next;load();return;}
    if (next !== source || next !== 'world') { source = next; load(); }
  };
  dictTab.onclick = () => { source = 'dict'; load(); };
  song.onchange = () => load();
  let dictOpener = null, dictMode = null, dictInsert=null, normalPosition = '';
  const playBar=document.getElementById('playBar');
  const pairBottom=()=>Math.max(14,playBar.offsetHeight+19);
  function fitPairBottom(){
    if(win.classList.contains('pouchPair'))win.parentElement.style.setProperty('--dict-bottom',pairBottom()+'px');
  }
  new ResizeObserver(fitPairBottom).observe(playBar);
  function setWindowTitle(dictionary){
    win.setAttribute('aria-label',dictionary?'동작 사전':'갤러리');
    win.querySelector('#galBar strong').textContent=dictionary?'📚 동작 사전':'🖼 갤러리';
    win.querySelector('#galBack').textContent=dictionary?'📚 동작 사전으로 돌아가기':'🖼 갤러리로 돌아가기';
  }
  function setPouchPair(enabled){
    const parent=win.parentElement;
    if(win.classList.contains('pouchPair')===enabled)return;
    if(enabled){
      normalPosition=win.style.cssText;
      win.style.cssText='';
    }else win.style.cssText=normalPosition;
    win.classList.toggle('pouchPair',enabled);
    parent.classList.toggle('dictPaired',enabled);
    setWindowTitle(enabled||Boolean(dictInsert));
    dockCompactTools();
    fitPairBottom();
  }
  window.openMotionDict = (opener,insert=null) => {
    dictOpener = opener;
    dictInsert=insert;
    win.classList.toggle('clipInsert',Boolean(insert));
    dictMode = document.body.dataset.mode;
    source = 'dict';
    const paired=Boolean(opener?.closest('#pouchBox'));
    setPouchPair(paired);
    setWindowTitle(paired||Boolean(insert));
    if (opened) load();
    show();
    (insert||win.classList.contains('pouchPair')?song:dictTab).focus();
  };
  refresh.onclick = () => load(true);
  category.onchange = sort.onchange = pageSize.onchange = () => { pageIndex = 0; draw(); };
  prevPage.onclick = () => { if (prevPage.getAttribute('aria-disabled') === 'false') { pageIndex--; draw(); } };
  nextPage.onclick = () => { if (nextPage.getAttribute('aria-disabled') === 'false') { pageIndex++; draw(); } };
  let opened = false;
  const bar = win.querySelector('#galBar');
  const body = win.querySelector('#galBody');
  const mobile = matchMedia('(max-width:699px)');
  let scroll = 0, drag = null;
  function fold(small, stopPlayback = true) {
    if (!small) { stopGalleryPreview(stopPlayback); restoreBar(); }
    if (small) scroll = body.scrollTop;
    const returnFocus = small && win.contains(document.activeElement);
    win.classList.toggle('fold',small);
    if (returnFocus) win.querySelector('#galBack').focus();
    if (!small) { body.scrollTop = scroll; schedule(); }
  }
  function show() {
    const reopening = win.hidden;      // 크게 보기(fold)에서 돌아올 때는 보던 쪽·스크롤을 그대로 둔다
    win.hidden = false;
    if (win.classList.contains('fold')) fold(false);
    fit();
    if (!opened || (reopening && (source === 'class' || source === 'school'))) {
      opened = true;
      load();
    }
    schedule();
  }
  function dictionaryRight(){
    const main=win.parentElement;
    if(!win.classList.contains('pouchPair'))return main.clientWidth;
    const pouch=document.getElementById('pouchBox');
    return pouch.offsetWidth?pouch.offsetLeft-8:main.clientWidth;
  }
  function place(x,y) {
    const main = win.parentElement;
    win.style.left = Math.max(0,Math.min(x,dictionaryRight()-win.offsetWidth)) + 'px';
    win.style.top = Math.max(0,Math.min(y,main.clientHeight-win.offsetHeight)) + 'px';
  }
  function fit() {
    if (!win.hidden && (!mobile.matches || win.classList.contains('pouchPair')) && !win.classList.contains('fold') && win.style.left)
      place(parseFloat(win.style.left),parseFloat(win.style.top));
  }
  function remember() {
    if (mobile.matches || win.hidden || win.classList.contains('fold') || win.classList.contains('pouchPair')) return;
    try { localStorage.setItem('robot_gallery_win',JSON.stringify({
      x:win.offsetLeft,y:win.offsetTop,w:win.style.width,h:win.style.height
    })); } catch (_) {}
  }
  try {
    const saved = JSON.parse(localStorage.getItem('robot_gallery_win'));
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      Object.assign(win.style,{left:saved.x+'px',top:saved.y+'px',width:saved.w,height:saved.h});
    }
  } catch (_) {}
  bar.onpointerdown = e => {
    if (e.target.closest('button') || (mobile.matches && !win.classList.contains('pouchPair')) || win.classList.contains('fold')) return;
    drag = [e.clientX-win.offsetLeft,e.clientY-win.offsetTop];
    bar.setPointerCapture(e.pointerId);
  };
  bar.onpointermove = e => { if (drag) place(e.clientX-drag[0],e.clientY-drag[1]); };
  bar.onlostpointercapture = () => { drag = null; remember(); };
  const grip=win.querySelector('#galSizeGrip');
  function setDictionarySize(width,height){
    const maxWidth=dictionaryRight()-win.offsetLeft, maxHeight=win.parentElement.clientHeight-win.offsetTop-pairBottom();
    win.style.width=Math.min(maxWidth,Math.max(165,width))+'px';
    win.style.height=Math.min(maxHeight,Math.max(142,height))+'px';
  }
  let sizing=null;
  grip.onpointerdown=event=>{
    if(event.button!==0)return;
    sizing={x:event.clientX,y:event.clientY,w:win.offsetWidth,h:win.offsetHeight};
    grip.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  grip.onpointermove=event=>{
    if(sizing)setDictionarySize(sizing.w+event.clientX-sizing.x,sizing.h+event.clientY-sizing.y);
  };
  grip.onlostpointercapture=()=>{sizing=null;};
  grip.onkeydown=event=>{
    const delta={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
    if(!delta)return;
    event.preventDefault();
    setDictionarySize(win.offsetWidth+delta[0],win.offsetHeight+delta[1]);
  };
  new ResizeObserver(() => {
    fit();
    if (win.style.width) remember();
    if (win.hidden || win.classList.contains('fold') || (kind!=='galDevice'&&!artworks.length)) return;
    columns();
    if (shownSize !== gallerySize()) {
      pageIndex = Math.floor(pageIndex * shownSize / gallerySize());
      draw();
    }
  }).observe(win);
  new ResizeObserver(fit).observe(win.parentElement);
  win.querySelector('#galFold').onclick = () => fold(true);
  win.querySelector('#galTour').onclick = e => { e.stopPropagation(); window.coachStart?.('gallery'); };      // 갤러리 안내 — 왼쪽 «🖼 갤러리 안내» 와 같은 안내를 동작 사전 창에서도 바로 연다
  { const hb = win.querySelector('#galHelp'), box = win.querySelector('#galHelpBox'); hb.onclick = e => { e.stopPropagation(); box.hidden = !box.hidden; hb.setAttribute('aria-expanded', String(!box.hidden)); }; }
  const openGallery = panel.querySelector('button');
  win.querySelector('#galBack').onclick = () => {
    show();
    (dictInsert||win.classList.contains('pouchPair')?song:win.querySelector('button[aria-pressed="true"]'))?.focus();
  };
  function closeGallery(returnFocus=true){
    stopGalleryPreview();
    restoreBar();
    win.hidden=true;
    setPouchPair(false);
    if(returnFocus)(dictOpener||openGallery).focus();
    dictOpener=dictInsert=null;
    win.classList.remove('clipInsert');
    setWindowTitle(false);
  }
  win.querySelector('#galExit').onclick = () => closeGallery();
  openGallery.onclick = show;
  function onMode() {
    if (dictOpener && document.body.dataset.mode === dictMode) return;
    if(document.body.dataset.mode==='gallery'){
      setPouchPair(false);
      dictOpener=dictInsert=null;
      win.classList.remove('clipInsert');
      setWindowTitle(false);
      show();
    }else closeGallery(false);
  }
  setMode(document.body.dataset.mode, false);
  new MutationObserver(onMode).observe(document.body, {attributes:true, attributeFilter:['data-mode']});
  onMode();

  const currentTeam = () => Number.parseInt(window.TeamNo?.get(), 10) || 0;
  const historyKey = team => JSON.stringify([room.url, room.ban, team]);
  function submissionHistory() {
    const saved = JSON.parse(localStorage.getItem('robot_gallery_sent') || '{}');
    if (!Array.isArray(saved)) return saved || {};
    const groups = {};
    for (const item of saved) {
      if (!item?.id) continue;
      const key = JSON.stringify([item.url || room.url, item.ban || room.ban, item.team ?? currentTeam()]);
      (groups[key] ||= []).push(item);
    }
    localStorage.setItem('robot_gallery_sent', JSON.stringify(groups));
    return groups;
  }
  if (connected) { try { submissionHistory(); } catch (_) {} }
  function sentItems() {
    try { return submissionHistory()[historyKey(currentTeam())] || []; } catch (_) { return []; }
  }
  let stateRequest = 0;
  sent.ontoggle = async () => {
    const turn = ++stateRequest;
    if (!sent.open) return;
    const saved = sentItems(), states = document.getElementById('galStates');
    states.textContent = saved.length ? '작품을 확인하는 중이에요' : '아직 보낸 작품이 없어요';
    if (!saved.length) return;
    try {
      const rows = await roomItems('state', saved.map(item => item.id));
      if (turn !== stateRequest) return;
      states.replaceChildren();
      const labels = new Map([['wait','⏳ 선생님이 보는 중'], ['show','✅ 갤러리에 나와요'], ['hidden','🙈 이번엔 안 나와요']]);
      for (const item of saved) {
        const row = rows.find(r => r.id === item.id);
        const line = document.createElement('p');
        line.textContent = item.name + ' · ' + (labels.get(row?.state) || '아직 확인할 수 없어요');
        states.append(line);
      }
    } catch (err) { if (turn === stateRequest) states.textContent = connectionHelp(err); }
  };

  window.TeamNo?.onChange(() => { if (sent.open) sent.ontoggle(); });
  const open = document.createElement('button');
  open.id = 'galSend';
  open.type = 'button';
  open.textContent = '📤 자랑';
  open.title = '내 동작을 반 갤러리에 올리기';
  document.getElementById('bTabTour').after(open);
  const dialog = document.createElement('dialog');
  dialog.id = 'galDialog';
  dialog.setAttribute('aria-labelledby', 'galTitle');
  dialog.innerHTML = `<form>
    <h2 id="galTitle"></h2><button type="button" id="galCross" aria-label="닫기">✕</button>
    <label>동작 이름 <span id="galCount">0/12</span><input type="text" name="motion" maxlength="12" autofocus></label>
    <label>종류 <select name="cat"><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <label><input type="checkbox" name="allow" aria-describedby="galWorldUse"> 다른 학교 친구들에게도 보여도 좋아요</label>
    <small id="galWorldUse">선생님 승인 후 모두의 갤러리에 공개된 동작 코드는 로봇 스튜디오 기능 개선에 활용될 수 있어요.</small>
    <small>이름은 받지 않아요. 별명이 자동으로 붙어요. 같은 컴퓨터에서는 모둠을 바꿔도 1분 뒤에 다시 보낼 수 있어요.</small>
    <div id="galError" role="alert"></div>
    <div><button type="submit" title="동작 이름과 종류를 정했으면 반 갤러리에 작품을 보내요.">작품 보내기</button> <button type="button" id="galClose">닫기</button></div>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const error = document.getElementById('galError');
  const send = form.querySelector('[type="submit"]');
  const count = () => { document.getElementById('galCount').textContent = fields.motion.value.length + '/12'; };
  fields.motion.oninput = count;
  document.getElementById('galCross').onclick = document.getElementById('galClose').onclick = () => dialog.close();
  const roomChanged = '반 연결이 바뀌었어요. 작업을 저장한 뒤 새로고침하고 반을 확인해 주세요.';
  function sameRoom() {
    try { return JSON.stringify(JSON.parse(localStorage.getItem('robot_gallery'))) === JSON.stringify(room ?? null); }
    catch (_) { return false; }
  }
  function checkRoom() {
    if (sameRoom()) return true;
    connected = false;
    sent.hidden = true;
    status.textContent = error.textContent = roomChanged;
    toast(roomChanged);
    return false;
  }
  addEventListener('storage', event => { if (event.key === 'robot_gallery' || event.key === null) checkRoom(); });
  const localSave=document.createElement('button');
  localSave.type='button';localSave.textContent='이 기기에 저장';localSave.hidden=true;
  form.append(localSave);
  let team,sharingShow=false;
  const showMode=()=>document.body.dataset.mode==='show';
  function updateSend(){
    open.textContent=showMode()?'📤 자랑':'📤 자랑';
    open.title=showMode()?'유튜브 구간과 공연 코드 공유':'내 동작을 반 갤러리에 올리기';
  }
  new MutationObserver(updateSend).observe(document.body,{attributes:true,attributeFilter:['data-mode']});updateSend();
  localSave.onclick=()=>{
    try{
      const name=fields.motion.value.trim();
      if(!name||containsPrivateText(name))throw Error('개인 정보 없이 공연 이름을 적어 주세요.');
      const row={name,code:pack(),t:Date.now()};
      const previous=deviceRows();
      if(previous.length>=20)throw Error('이 기기의 공연 20개가 찼어요. 필요 없는 공연을 먼저 삭제해 주세요.');
      localStorage.setItem(localKey,JSON.stringify([row,...previous]));
      dialog.close();kind='galDevice';source='world';opened=false;
      document.querySelector('#modeTabs [data-m="gallery"]').click();
    }catch(err){error.textContent=err.message;}
  };
  open.onclick = () => {
    if (!checkRoom()) return;
    sharingShow=showMode();
    if (!connected && !sharingShow) {
      toast('선생님이 준 우리 반 링크(또는 QR)로 한 번 열어 주세요');
      return;
    }
    team = Number.parseInt(window.TeamNo?.get(), 10) || 0;
    document.getElementById('galTitle').textContent = '📤 내 동작 자랑하기 — ' + room?.ban + ' 반 · ' + team + '모둠';
    form.reset();
    fields.allow.closest('label').hidden = !!room?.localOnly;
    document.getElementById('galWorldUse').hidden = !!room?.localOnly;
    document.getElementById('galWorldUse').textContent=sharingShow?'선생님 승인 후 다른 학교에도 유튜브 영상 정보와 공연 코드가 함께 공개될 수 있어요.':'선생님 승인 후 모두의 갤러리에 공개된 동작 코드는 로봇 스튜디오 기능 개선에 활용될 수 있어요.';
    fields.motion.parentElement.firstChild.textContent=sharingShow?'공연 이름 ':'동작 이름 ';
    fields.cat.parentElement.hidden=sharingShow;
    localSave.hidden=!sharingShow;send.hidden=!connected;
    send.title=sharingShow?'반 갤러리에 공연을 보내요':'반 갤러리에 동작을 보내요';
    if(sharingShow){
      document.getElementById('galTitle').textContent='🎭 공연 자랑하기';
      fields.cat.value='춤';
      fields.allow.closest('label').hidden=!connected||!!room?.localOnly;
      document.getElementById('galWorldUse').hidden=!connected||!!room?.localOnly;
    }
    count();
    error.textContent = sharingShow?'유튜브 구간과 동작 코드를 함께 저장해요. 주석과 구간 이름은 제외돼요.'+(!connected?' 반에 보내려면 선생님이 준 링크로 열어요.':''):'';
    dialog.showModal();
    fields.motion.focus();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if(sharingShow && !connected){localSave.click();return;}
    if (send.disabled || !checkRoom() || !connected) return;
    let raw=document.getElementById('pText').value;
    if(sharingShow){try{raw=pack();}catch(err){error.textContent=err.message;return;}}
    const code = sharingShow?raw:raw.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*/g, '')
      .split(/\r?\n/).map(line => line.trimEnd()).filter(line => line.trim()).join('\n').trim();
    const name = fields.motion.value.trim();
    if (containsPrivateText(name) || containsPrivateText(raw) || containsPrivateText(code)) {
      error.textContent = '전화번호, 이메일, 학교·학년반 같은 글은 보낼 수 없어요';
      return;
    }
    if (!/\bWork\s*\(/.test(code)) { error.textContent = '먼저 코드를 써요'; return; }
    const first = !sharingShow && window.lintErrors?.(raw)?.[0];
    if (first) { error.style.whiteSpace = 'pre-line'; error.textContent = [first.ln + '번째 줄을 먼저 고쳐요', first.msg, first.fix].filter(Boolean).join('\n'); return; }
    if (!name) { error.textContent = sharingShow?'공연 이름을 써 주세요':'동작 이름을 써 주세요'; fields.motion.focus(); return; }
    if (code.length > 6000) { error.textContent = '코드가 너무 길어요'; return; }
    send.disabled = open.disabled = true;
    error.textContent = '';
    try {
      const payload = {act:'submit',team,name,cat:fields.cat.value,code,allow:fields.allow.checked,cid};
      const result = room.localOnly ? await callSchool(payload) : await timedFetch(room.url, {
        method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({...payload,ban:room.ban,key:room.key})
      }, response => response.json());
      if (!checkRoom()) return;
      if (result.ok) {
        if(sharingShow){source='class';kind='galShow';opened=false;}
        if (result.id) {
          try {
            const groups = submissionHistory(), key = historyKey(team);
            const total = Number(localStorage.getItem('robot_gallery_total')) || Object.values(groups).flat().length;
            localStorage.setItem('robot_gallery_total', String(total + 1));
            groups[key] = [{id:result.id, name, t:Date.now()}, ...(groups[key] || []).filter(item => item.id !== result.id)].slice(0,20);
            localStorage.setItem('robot_gallery_sent', JSON.stringify(groups));
            if (sent.open) sent.ontoggle();
          } catch (_) {}
        }
        dialog.close();
        toast(({wait:'선생님 확인을 기다려요', ban:'우리 반에 공개됐어요', school:'우리 학교에 공개됐어요'})[result.shown] || '작품을 보냈어요');
      } else if (result.wait || /잠시 뒤/.test(result.msg || '')) {
        error.textContent = (Math.ceil(Number(result.wait)) || 60) + '초 뒤에 다시 보내 주세요.';
      } else error.textContent = result.msg || '보내지 못했어요';
    } catch (err) {
      error.textContent = connectionHelp(err);
    } finally {
      send.disabled = open.disabled = false;
    }
  };
})();
