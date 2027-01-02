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
  const WORLD_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ6C7HcLRfK1vi_11IUKEJywVTHTf4SQTjiNJGZhLZgkd0LzsXyuHNd0Px-jOnATLR9rQIEdgl-im5y/pub?gid=2121750750&single=true&output=csv';
  const page = new URL(location.href);
  const css = document.createElement('style');
  css.textContent = `
    body:not([data-mode="code"]):not([data-mode="show"]) #galSend {display:none}
    #galKinds[hidden],#galDialog [hidden]{display:none!important}
    #galKinds button[aria-pressed="true"]{background:#285792;border-color:#7ab8ff}
    .performance small{color:#b1c7e9}
    .performance .score{display:flex;gap:2px;height:7px;border-radius:4px;overflow:hidden}
    .performance .score i{min-width:1px;background:#69b8ff}
    .performance .score i:nth-child(even){background:#9f89ed}
    .performance footer a{display:grid;place-items:center;box-sizing:border-box;border:1px solid #3b5274;border-radius:7px;color:#cfe0ff;text-decoration:none}.performance footer button:last-child:not(.pri){flex:none}
    .performance footer{display:flex;gap:6px;flex-wrap:wrap}
    body[data-mode="show"] #galSend{display:inline-flex}
    body:not([data-mode="show"]) #giveOpen{display:none}
    #giveOpen{font-size:13px;padding:4px 7px}
    body[data-mode="show"] .grp.giveGroup{flex-wrap:wrap}
    #giveDialog form{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr) auto;gap:5px}
    #giveDialog input{min-width:0;width:100%;box-sizing:border-box}
    #giveDialog h3{margin:0 0 10px;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #seatAsk{text-align:center;overflow-wrap:anywhere}
    #seatAsk h3{margin:0 0 12px}
    #giveDialog small{display:block;min-height:24px;margin-top:5px}
    #giveList{max-height:216px;overflow:auto;font-size:13px}
    #giveList div{display:flex;align-items:center;gap:5px;height:36px;box-sizing:border-box;border-top:1px solid #43516d;white-space:nowrap}
    #giveList span{flex:1;overflow:hidden;text-overflow:ellipsis}
    #giveList button{padding:3px 6px}
    #seatAsk,#giveDialog,#galDialog {box-sizing:border-box;width:min(360px,calc(92vw / var(--z)));border:1px solid #526387;
      border-radius:14px;padding:18px;color:#eef3ff;background:#1b2237;box-shadow:0 8px 26px #0009}
    #galDialog::backdrop {background:#15223788}
    #galDialog form {display:grid;gap:12px}
    #galDialog h2 {font-size:17px;margin:0;padding-right:28px}
    #galDialog input[type=text],#galDialog select {box-sizing:border-box;width:100%;padding:6px}
    #galDialog small {line-height:1.5;color:#b1c7e9}
    #galCross {position:absolute;right:10px;top:10px}
    #galError {color:#ffb4a6;font-size:13px;line-height:1.5}
    #galError.note {color:#b1c7e9}
    #galError:empty {display:none}
    body.gpreview #main {position:fixed!important;inset:0!important;width:100%!important;height:100%!important}
    body.gpreview :is(#side,#split,#modeTabs,#coach,#pouchBox,#bFeedback,#fbBack),
    body.gpreview #main > :not(#cv),body.gpreview > :not(#app,#galReplay,script,style) {display:none!important}
    #galReplay {position:fixed;top:8px;left:8px;z-index:1000;background:white;color:#172a40;
      border-radius:8px;padding:5px 8px}
    #galReplay button {margin-left:8px}
    #galPanel {font-size:15px;overflow-wrap:anywhere;min-width:0}
    #galPanel :is(button,select,summary) {font-size:13px;min-height:32px;cursor:pointer}
    #galPanel .galOpenBtn{display:block;width:100%;min-height:32px;padding:5px 10px;font-size:13px;line-height:1.3}
    #galPanel summary {line-height:32px}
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
    .galActions {display:flex;gap:4px;margin-top:3px}
    .galActions button,.performance footer>*{flex:1;min-height:30px;padding:3px 6px;font-size:13px;white-space:nowrap}
    #galWin:is(.pouchPair,.clipInsert) .galActions {display:none;position:absolute;inset:7px 7px auto;flex-wrap:wrap;gap:3px;margin:0;padding:4px;background:#152034eb}
    #galWin:is(.pouchPair,.clipInsert) .galCard:focus-within .galActions {display:flex}
    @media(hover:hover){#galWin:is(.pouchPair,.clipInsert) .galCard:hover .galActions {display:flex}}
    @media(hover:none){#galWin:is(.pouchPair,.clipInsert) .galCard .galActions {display:flex}}
    .galArt::after{content:'▶';position:absolute;right:7px;top:7px;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:#0d1526b8;color:#dfe9ff;font-size:11px}
    .galCard:hover .galArt::after{opacity:0}
    .galCard{border:1px solid #33425f;transition:border-color .15s,transform .15s}.galCard:hover,.galCard:focus-visible{border-color:#74baff;transform:translateY(-2px)}
    .galCard>span,.galCard>small{color:#a9bbdc;font-size:12.5px}
    #galPanel #galTabs{display:flex;flex-direction:column;gap:3px;margin:8px 0}
    #galTabs button{display:flex;align-items:center;gap:8px;min-height:33px;padding:0 10px;border:0;border-left:5px solid var(--cat);border-radius:0 8px 8px 0;background:#161e30;color:var(--cat);font-size:13px;text-align:left}
    #galTabs button:hover{background:color-mix(in srgb,var(--cat) 14%,#161e30)}
    #galTabs button[aria-pressed=true]{background:color-mix(in srgb,var(--cat) 26%,#161e30);font-weight:700;outline:0}
    #galTabs i{font-style:normal;width:22px;text-align:center}#galTabs small{margin-left:auto;color:#8fa3c8;font-size:11.5px;font-weight:400}
    #galPanel #galDevice{margin-top:9px}
    #galBrag{margin:7px 0 6px}#galBrag>summary{list-style:none;min-height:33px;line-height:33px!important;border-radius:9px;background:#4c9bff;color:#fff;font-weight:700;text-align:center}#galBrag>summary::-webkit-details-marker{display:none}
    #galBrag>div{display:flex;gap:6px;margin-top:6px}#galBrag>div button{flex:1}
    #galPanel #galSent>summary{padding:0 10px;font-size:13px;color:#b9c8e6}
    #galTop{min-height:36px}#galKinds,#galChips{display:flex;gap:4px;min-width:0}#galKinds{padding:3px;border-radius:10px;background:#0f1728}#galKinds button{min-width:84px;border:0;background:none}#galKinds button[aria-pressed=true]{background:#2f6fc4;outline:0;font-weight:700}
    #galChips{overflow-x:auto;scrollbar-width:none}#galChips[hidden]{display:none}#galChips button{border-radius:99px;padding:4px 12px;white-space:nowrap}#galChips button[aria-pressed=true]{background:#e8f1ff;color:#17305c;outline:0}
    .galGap{flex:1}.galHide{display:none!important}#galPager{justify-content:center;margin-top:12px}
    .galBlank{grid-column:1/-1;display:grid;justify-items:center;gap:12px;padding:max(24px,calc(9vh / var(--z))) 12px;text-align:center}.galBlank .hsPic{width:min(250px,calc(62vw / var(--z)))!important;height:auto!important;max-width:none!important}.galBlank p{margin:0;font-size:16px;word-break:keep-all}.galBlank div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.galBlank button{min-height:33px;padding:4px 14px}.galBlank button:first-child{background:#4c9bff;border-color:#4c9bff;color:#fff}
    #galWin.blank #galStatus{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    #galNow,#galNowActs{display:none}#galWin.fold :is(#galNow,#galNowActs){display:flex;align-items:center;gap:8px}#galNow small{color:#a9bbdc}
    .galOnlyPhone{display:none!important}
    @media(min-width:700px){
      body[data-mode=gallery] #galWin:not(.fold){inset:0!important;width:100%!important;height:100%!important;resize:none;border:0;border-radius:0;box-shadow:none}
      body[data-mode=gallery] #galBar{cursor:default}body[data-mode=gallery] :is(#galFold,#galExit){display:none}
    }
    body[data-mode=gallery] #galWin.fold{left:10px!important;right:auto!important;top:8px!important;bottom:auto!important;max-width:calc(100% - 20px)}
    body[data-mode=gallery] #galWin.fold #galExit{display:none}body.galWatch #bar{visibility:hidden}
    #galWin.galHome{animation:galHome .35s ease-out}@keyframes galHome{from{opacity:0;transform:scale(.97)}}
    #galWin.fold #galBack{background:#4c9bff;border-color:#4c9bff;color:#fff}
    @media(max-width:699px){
      .galOnlyPhone{display:block!important}#galBody #galTabs{display:flex;gap:6px;margin:0 -10px 8px;padding:0 10px;overflow-x:auto;scrollbar-width:none}
      #galBody #galTabs button{flex:none;border-left-width:5px;padding:0 10px}#galBody #galTabs small{display:none}#galBody #galBrag{margin:0 0 8px}#galBody #galBrag>summary{cursor:pointer;min-height:38px;line-height:38px!important}
      body[data-mode=gallery] #galWin{z-index:36}#galWin.fold #galBar{justify-content:flex-start}
    }
    #galWin:is(.pouchPair,.clipInsert) :is(#galTabs,#galBrag),body:not([data-mode=gallery]) #galWin :is(#galTabs,#galBrag){display:none}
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
      #main.dictPaired>#pouchBox{top:8px!important}#galWin.pouchPair:not(.fold){top:8px}
      #main.dictPaired>#pouchBox,#galWin.pouchPair:not(.fold){height:calc(100% - 8px - var(--dict-bottom,58px));max-height:calc(100% - 8px - var(--dict-bottom,58px))}
    }
  `;
  document.head.append(css);

  const hasColor = code => /\b(?:strip\.showColor|neo\.(?:color|play))\s*\(/.test(code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,''));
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
  let room, nextRoom;
  const fromLink = isGalUrl(url) && ban && validKey(linkKey);
  const seatId = r => JSON.stringify([r.url, r.ban]);
  function rememberSeat(r) {
    try { sessionStorage.setItem('robot_seat_ok', seatId(r)); } catch (_) {}
  }
  let cid = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  try {
    room = JSON.parse(localStorage.getItem('robot_gallery'));
  } catch (_) {}
  if (url === null && savedBridge?.url === room?.url && savedBridge?.ban === room?.ban) bridgeChannel = savedBridge?.id;
  if (url !== null && page.searchParams.has('ban')) {
    if (fromLink) {
      const hasRoom = !!(isGalUrl(room?.url) && room.ban && validKey(room.key));
      const diff = hasRoom && (room.url !== url || room.ban !== ban);
      const target = {url, ban, key:linkKey, localOnly:linkState.get('gscope') === 'local'};
      if (!diff) {
        room = target;
        try { localStorage.setItem('robot_gallery', JSON.stringify(room)); } catch (_) {}
        toast('🖼 ' + ban + ' 반 갤러리에 연결했어요');
      } else if (confirm('지금 «' + room.ban + '» 반에 연결돼 있어요. «' + ban + '» 반으로 바꿀까요?\n지금 작업은 이 컴퓨터에 보관해요.')) {
        nextRoom = { target, channel: bridgeChannel };
        bridgeChannel = null;
      } else bridgeChannel = null;
      rememberSeat(room);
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
    if (bridgeChannel) historyState.robotGalleryChannel = { id: bridgeChannel, url, ban };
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
  // 주소에서 링크를 지우고 작업 도구가 준비된 뒤, 이전 반으로 보관을 마쳐야 연결을 바꾼다.
  addEventListener('DOMContentLoaded', () => {
    if (nextRoom) {
      if (!sameRoom() || window.RobotUI?.flashing?.() || WorkBackup.switching()) {
        alert('지금은 반을 바꿀 수 없어요. 잠시 뒤 반 링크를 다시 열어 주세요.');
        return;
      }
      WorkBackup.changeSeat(() => {
        localStorage.setItem('robot_gallery', JSON.stringify(nextRoom.target));
        rememberSeat(nextRoom.target);
        if (nextRoom.channel) history.replaceState({ ...history.state, robotGalleryChannel: { id: nextRoom.channel, url, ban } }, '');
      });
      return;
    }
    try {
      if (sessionStorage.getItem('robot_seat_left')) {
        sessionStorage.removeItem('robot_seat_left');
        if (!connected) toast('선생님이 준 우리 반 링크를 열어 주세요');
      }
      if (connected && sessionStorage.getItem('robot_seat_ok') === seatId(room)) return;
    } catch (_) {}
    // 첫 사용 안내(#coach)는 시작 1.2초 뒤에 열린다.
    if (connected && !fromLink && !linkState.has('coop') && !linkState.has('room')) setTimeout(askSeat, 1250);
  }, { once:true });
  function askSeat() {
    if (!connected || !sameRoom()) return;
    if (document.querySelector('dialog[open], #coach') || window.RobotUI?.flashing?.() || WorkBackup.switching()) {
      setTimeout(askSeat, 250);
      return;
    }
    const dlg = document.createElement('dialog');
    dlg.id = 'seatAsk';
    dlg.innerHTML = '<h3></h3><button class="pri">맞아요</button> <button>아니에요</button>';
    dlg.querySelector('h3').textContent = room.ban + ' 반 맞아요?';
    const [yes, no] = dlg.querySelectorAll('button');
    // 크롬은 Esc 를 두 번 누르면 막아도 닫는다. 답하기 전에 닫히면 다시 연다.
    let done = false;
    dlg.oncancel = e => e.preventDefault();
    dlg.onclose = () => { if (done) dlg.remove(); else dlg.showModal(); };
    yes.onclick = () => { rememberSeat(room); done = true; dlg.close(); };
    no.onclick = async () => {
      if (!sameRoom()) { done = true; dlg.close(); return; }
      yes.disabled = no.disabled = true;
      await WorkBackup.changeSeat(() => {
        const state = { ...history.state };
        delete state.robotGalleryChannel;
        history.replaceState(state, '');
        sessionStorage.setItem('robot_seat_left', '1');
      });
      yes.disabled = no.disabled = false;
    };
    document.body.append(dlg);
    dlg.showModal();
  }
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
    if (!bridgeOrigin) throw Object.assign(new Error(),{galleryMessage:'학교 계정으로 로그인한 뒤 선생님이 알려 준 학교 갤러리 링크를 다시 열어 주세요.'});
    return new Promise((resolve,reject) => {
      const id = ++bridgeId;
      const timer = setTimeout(() => { bridgeRequests.delete(id); reject(new Error('timeout')); },15000);
      bridgeRequests.set(id,result => { clearTimeout(timer); bridgeRequests.delete(id); resolve(result); });
      parent.postMessage({type:'robot-school-gallery',channel:bridgeChannel,id,payload},bridgeOrigin);
    });
  }
  /* 공연 «같이 만들기» 도 우리 반 연결을 그대로 쓴다 */
  window.classLink = () => connected ? { url: room.url, ban: room.ban, key: room.key, local: !!room.localOnly, school: callSchool } : null;
  const readOk = response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); };
  window.classRobot = async payload => {
    if (!connected || !sameRoom()) throw new Error();
    return room.localOnly ? callSchool(payload) : timedFetch(room.url, {
      method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({...payload,ban:room.ban,key:room.key})
    }, readOk);
  };
  const template = document.getElementById('galleryTab');
  template.replaceWith(template.content);
  const panel = document.createElement('section');
  panel.id = 'galPanel';
  panel.dataset.mode = 'gallery';
  panel.innerHTML = '<button class="galOpenBtn galOnlyPhone" title="친구의 작품을 눌러 크게 봐요">🖼 갤러리 창 열기</button>';
  /* 왼쪽은 «어디 작품을 볼까», 오른쪽은 작품만 (2026-12-25 — 코덱스·안티와 같이 정함) */
  const places = document.createElement('nav');
  places.id = 'galTabs';
  places.setAttribute('aria-label','누구의 작품을 볼까요');
  places.innerHTML = [['galClass','#6fb1ff','🧑‍🤝‍🧑','우리 반'],['galSchool','#c3a0ff','🏫','우리 학교'],['galWorld','#5fd6c4','🌏','모두의 갤러리'],['galDict','#ffd06b','📚','동작 사전'],['galDevice','#ff9fc6','💾','내 공연 보관함']]
    .map(([id,color,icon,name]) => `<button type="button" id="${id}" style="--cat:${color}"><i>${icon}</i><span>${name}</span><small></small></button>`).join('');
  const brag = document.createElement('details');
  brag.id = 'galBrag';
  brag.innerHTML = '<summary>✨ 내 작품 자랑하기</summary><div><button type="button">🤖 내 동작</button><button type="button">🎭 내 공연</button></div>';
  panel.append(places, brag);
  const gifHelp = document.querySelector('#toolsDet .gifHelp');
  if (gifHelp) {      // 자랑할 때 GIF 로도 보낼 수 있게 받는 단추와 설명을 같이 둔다
    const get = document.createElement('button');
    get.type = 'button'; get.className = 'galOpenBtn gifGo'; get.style.marginTop = '6px'; get.textContent = '⬇ 내 동작을 GIF로 받기';
    get.title = '⌨ 코드 탭에 있는 내 동작을 움직이는 그림으로 받아요';
    get.onclick = () => gifExport();
    panel.append(get, gifHelp.cloneNode(true));
  }
  const win = document.createElement('section');
  win.id = 'galWin';
  win.hidden = true;
  win.setAttribute('aria-label','갤러리');
  win.innerHTML = `<header id="galBar"><strong>🖼 갤러리</strong><button id="galBack">← 목록으로</button><span id="galNow"></span><span id="galNowActs"></span>
    <button id="galTour" type="button" title="갤러리 쓰는 법을 차근차근 알려 줘요">🖼 갤러리 안내</button><button id="galHelp" type="button" aria-label="그림이 안 움직일 때" aria-expanded="false" title="카드 그림이 움직이지 않을 때 어떻게 하는지 알려 줘요">?</button><button id="galFold" aria-label="접기" title="3D 화면을 넓게 보고 싶을 때 갤러리 창을 접어요.">▁</button><button id="galExit" aria-label="닫기" title="갤러리 보기를 마쳤을 때 창을 닫아요.">✕</button></header>
    <div id="galHelpBox" hidden><b>카드 그림이 안 움직여요</b><br>컴퓨터의 «애니메이션 효과»가 꺼져 있을 때 그래요. 잘못하신 게 아닙니다.<ol><li>키보드에서 <b>Windows 키 + I</b> (설정)</li><li><b>접근성</b> → <b>시각 효과</b></li><li><b>애니메이션 효과</b>를 <b>켬</b>으로</li><li>이 화면에서 <b>Ctrl+F5</b></li></ol><small>맥은 «손쉬운 사용 → 디스플레이 → 동작 줄이기»를 꺼요.</small></div>
    <div id="galBody"><div class="galRow" id="galTop"><div id="galKinds" role="group" aria-label="작품 종류"><button type="button" id="galMotion">🤖 동작</button><button type="button" id="galShow">🎭 공연</button></div>
    <div id="galChips" role="group" aria-label="동작 종류"></div>
    <label hidden>🎵 <select id="galSong" aria-label="곡 고르기"><option value="">전체 곡</option></select></label>
    <label class="galHide">종류 <select id="galCat"><option>전체</option><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <span class="galGap"></span><label><select id="galSort" aria-label="순서"><option>새 작품순</option><option>많이 담은 순</option></select></label><button type="button" id="galRefresh" title="새로 올라온 작품을 다시 불러와요">🔄</button></div>
    <div id="galStatus" role="status"></div>
    <div id="galList"></div>
    <div id="galPager" class="galRow" hidden><label class="galHide">한 페이지 <select id="galSize"><option value="auto">자동</option><option value="9">9개</option><option value="16">16개</option><option value="25">25개</option></select></label>
      <button type="button" id="galPrev">‹ 이전</button><span id="galPage" role="status"></span><button type="button" id="galNext">다음 ›</button></div></div><button id="galSizeGrip" type="button" aria-label="동작 사전 크기 조절" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" title="끌거나 화살표로 크기 조절">◢</button>`;
  document.getElementById('main').append(win);
  document.getElementById('modeTabs').after(panel);
  const sentBox = document.createElement('details');
  sentBox.id = 'galSent';
  sentBox.innerHTML = '<summary>📤 내가 보낸 작품</summary><div id="galStates" role="status"></div>';
  places.after(sentBox);
  /* 휴대폰은 갤러리가 화면을 다 덮으니 «어디 작품» 줄을 창 안으로 옮긴다 */
  const phone = matchMedia('(max-width:699px)');
  const seatPlaces = () => { if (phone.matches) win.querySelector('#galBody').prepend(places, brag); else panel.querySelector('.galOpenBtn').after(places, sentBox, brag); };
  phone.addEventListener('change', seatPlaces); seatPlaces();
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
    return pageSize.value === 'auto' ? (win.clientWidth >= 900 ? 16 : 9) : Number(pageSize.value);
  }
  function columns() {
    const width = win.querySelector('#galBody').clientWidth;
    list.style.setProperty('--gal-cols', Math.max(1, Math.min(Math.sqrt(gallerySize()), Math.floor((width - 10) / 160))));
  }
  const sent = document.getElementById('galSent');
  sent.hidden = !connected;
  function connectionHelp(error, school = true) {
    if (error?.galleryMessage) return error.galleryMessage;
    if (navigator.onLine === false) return '갤러리는 인터넷 연결이 필요해요. 연결한 뒤 다시 눌러 보세요.';
    if (school) return room?.localOnly
      ? '학교 계정으로 로그인했는지 확인하고 선생님이 알려 준 우리 반 링크를 다시 열어 보세요.'
      : '갤러리에 연결하지 못했어요. 인터넷을 확인하고 선생님이 알려 준 새 우리 반 링크를 다시 열어 보세요.';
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
    if (document.body.classList.contains('galWatch')) {      // 마지막 자세를 잠깐 보여 주고 돌아간다. 3D 화면을 돌려 보는 중이면 손을 뗄 때까지 기다린다
      const say = win.querySelector('#galNow small');
      if (say) say.textContent = '👏 끝! 곧 목록으로 돌아가요';
      let until = performance.now() + 1300, held = false;
      const view = renderer.domElement, hold = () => { held = true; }, free = () => { if (held) { held = false; until = performance.now() + 1300; } };
      view.addEventListener('pointerdown', hold); view.addEventListener('wheel', hold, {passive:true}); view.addEventListener('wheel', free, {passive:true});
      addEventListener('pointerup', free); addEventListener('pointercancel', free);
      while (watching === watch && (held || performance.now() < until)) await new Promise(requestAnimationFrame);
      view.removeEventListener('pointerdown', hold); view.removeEventListener('wheel', hold); view.removeEventListener('wheel', free);
      removeEventListener('pointerup', free); removeEventListener('pointercancel', free);
      if (watching !== watch) return;
      win.classList.add('galHome'); setTimeout(() => win.classList.remove('galHome'), 400);
    }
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
    if(item.show)return runMotion(item.code,item.show.tempo,item.show.scale);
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
      } catch (_) { return; }
      const payload = {act:'bag',id:item.id,cid};
      try {
        const res = room.localOnly ? await callSchool(payload)
          : await timedFetch(room.url, {method:'POST', headers:{'Content-Type':'text/plain'},
              body:JSON.stringify({...payload,ban:room.ban,key:room.key})},
              async response => response.ok ? response.json() : null);
        if (!res?.ok && !/이미 담았/.test(res?.msg)) return;
      } catch (_) { return; }
      if (!sameRoom()) return;
      try {
        let done = JSON.parse(localStorage.getItem('robot_gallery_bag') || '{}');
        if (done.day !== today) done = {day:today, ids:[]};
        if (!done.ids.includes(key)) done.ids.push(key);
        localStorage.setItem('robot_gallery_bag', JSON.stringify(done));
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
    if (source !== 'dict' && source !== 'world' && !checkRoom()) return;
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
  }, {root:win.querySelector('#galBody'), rootMargin:'500px 0px'});      // 내리기 전에 미리 만든다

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

  /* 카드 그림은 두 단계로 만든다 (한 장 보려고 움직임 40장을 다 기다리던 것 — 2026-12-25 선생님).
     1) 대표 그림 한 장(가장 많이 움직인 모습)을 보이는 카드 모두에 먼저 띄우고
     2) 움직임은 마우스를 올린 카드부터, 나머지는 한가할 때 만든다 */
  const posters = new Map(), MAX_POSTERS = 240;
  let frameView = null;      // 로봇이 화면 가운데 오는 카메라 자리 — 모든 카드가 같다
  function planBake({code,show}) {
    const steps = parseMotion(code, show?.tempo || Number(document.getElementById('pDelay').value) || 25, show?.scale)
      .filter(s => ['work','home','pause','led'].includes(s.t));
    const count = Math.min(40, steps.length + 1);
    const shots = new Set(Array.from({length:count}, (_,i) => Math.round(i * steps.length / Math.max(1, count - 1))));
    const poses = [];
    let angles = Array(12).fill(0), color = steps.some(s => s.t === 'led') ? 'black' : null;
    for (let i = 0; i <= steps.length; i++) {
      const step = steps[i-1];
      if (step?.t === 'work') angles = angles.map((v,j) => v + step.d[j]);
      if (step?.t === 'led') color = 'rgb(' + step.c.join(',') + ')';
      if (step?.t === 'home') angles = Array(12).fill(0);
      if (shots.has(i)) poses.push({angles, color, score:angles.reduce((a,v) => a + Math.abs(v), 0)});
    }
    return poses;
  }
  const bestPose = poses => poses.reduce((a,b) => b.score > a.score ? b : a);
  function startBake(card, key, item) {
    return {card, key, poses:planBake(item), pictures:[], done:false};
  }
  function shoot(pose) {
    applyD(pose.angles);
    renderer.render(scene,camera);
    const picture = document.createElement('canvas');
    picture.width = 240; picture.height = 180;
    const ctx = picture.getContext('2d');
    ctx.drawImage(renderer.domElement,0,0,240,180);
    if (pose.color) {
      ctx.fillStyle = ctx.shadowColor = pose.color; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(18,162,7,0,7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffffaa'; ctx.stroke();
    }
    picture.score = pose.score;      // 가장 많이 움직인 모습을 첫 그림으로 쓰려고
    return picture;
  }
  /* 화면 로봇을 잠깐 빌려 그림을 찍고 그대로 돌려놓는다 */
  function inStudio(work) {
    ensureFlat();
    const pos = camera.position.clone(), rotation = camera.quaternion.clone();
    const aspect = camera.aspect, target = orbit.target.clone(), saved = curD.slice();
    const parts = items.map(it => [it.obj,it.obj.position.clone(),it.obj.quaternion.clone()]);
    const overlays = [frontArrow, ...(typeof PH === 'undefined' ? [] : [PH.ov, PH.sg])].filter(Boolean).map(obj => [obj, obj.visible]);
    try {
      for (const [obj] of overlays) obj.visible = false;
      renderer.setSize(240,180,false);
      camera.aspect = 4/3;
      camera.updateProjectionMatrix();
      if (!frameView) {
        applyD(Array(12).fill(0));
        const bounds = new THREE.Box3();
        for (const it of items) bounds.union(meshBox(it.obj));
        bounds.getCenter(orbit.target);
        aimStudioCamera('iso',Math.max(100,bounds.getSize(new THREE.Vector3()).length()*1.2));
        frameView = {target:orbit.target.clone(), pos:camera.position.clone()};
      }
      orbit.target.copy(frameView.target);
      camera.position.copy(frameView.pos);
      camera.lookAt(orbit.target);
      work();
    } finally {
      curD = saved;
      for (const [obj, visible] of overlays) obj.visible = visible;
      for (const [obj,p,q] of parts) {
        obj.position.copy(p); obj.quaternion.copy(q); obj.updateMatrixWorld(true);
      }
      if (wState.servo || wState.bat) updateWires();
      orbit.target.copy(target); camera.position.copy(pos); camera.quaternion.copy(rotation);
      camera.aspect = aspect; camera.updateProjectionMatrix();
      restoreScreen();
    }
  }
  function stepBake(job, batch = BAKE_BATCH) {
    if (!ensureRobot()) { job.done = true; return; }
    inStudio(() => {
      for (let n = 0; n < batch && job.pictures.length < job.poses.length; n++) job.pictures.push(shoot(job.poses[job.pictures.length]));
    });
    job.done = job.pictures.length >= job.poses.length;
  }
  /* 보이는 차례대로: 화면 안 위쪽부터, 화면 밖은 나중 */
  function waiting(test) {
    const edge = win.querySelector('#galBody').getBoundingClientRect(), line = [];
    for (const card of onscreen) {
      const view = cards.get(card);
      if (!view || !test(view)) continue;
      const r = card.getBoundingClientRect();
      line.push([r.bottom < edge.top ? 1e5 - r.top : r.top + r.left / 1e4, card, view]);
    }
    return line.sort((a,b) => a[0] - b[0]);
  }
  function makePosters(room) {
    const line = waiting(view => !posters.has(view.key) && !baked.has(view.key));
    if (!line.length || !ensureRobot()) return false;
    inStudio(() => {
      const until = performance.now() + room;
      for (const [, , view] of line) {
        try { posters.set(view.key, shoot(bestPose(planBake(view.item)))); }
        catch (error) { console.error(error); setBaked(view.key, []); }
        if (performance.now() > until) break;
      }
    });
    while (posters.size > MAX_POSTERS) posters.delete(posters.keys().next().value);
    return true;
  }

  const hovered = () => list.querySelector('.galCard:hover') || document.activeElement?.closest?.('.galCard');
  function pickVisibleBake() {
    const card = hovered(), view = cards.get(card);
    if (view && !baked.has(view.key)) return [card, view];
    return waiting(view => !baked.has(view.key))[0]?.slice(1) || null;
  }

  function schedule() {
    if (!frame && onscreen.size && !document.hidden && !win.hidden && !win.classList.contains('fold'))
      frame = requestAnimationFrame(tick);
  }
  function paintCard(view, picture) {
    if (!view.canvas) {
      view.canvas = document.createElement('canvas');
      view.canvas.width = 240; view.canvas.height = 180;
      view.art.replaceChildren(view.canvas);
    }
    view.canvas.getContext('2d').drawImage(picture,0,0);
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
    if (!bakeTimer && !gifBusy) {      // 로봇이 움직이는 중에도 조금씩 만든다 — 기다리기만 하면 «준비 중» 이 끝나지 않는다
      if (bakeJob && (!onscreen.has(bakeJob.card) || baked.has(bakeJob.key))) bakeJob = null;
      const want = cards.get(hovered());
      if (bakeJob && want && want.key !== bakeJob.key && !baked.has(want.key)) bakeJob = null;      // 마우스를 올린 카드 먼저
      const more = makePosters(busy ? 1 : 28);
      if (more) { bakeJob = null; bakeTimer = setTimeout(() => { bakeTimer = 0; schedule(); }, busy ? 60 : 0); }
      if (!more && !bakeJob) {
        const picked = pickVisibleBake();
        if (picked) {
          const [card, view] = picked;
          try { bakeJob = startBake(card, view.key, view.item); }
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
    const animated = hovered();
    for (const card of onscreen) {
      const view = cards.get(card);
      if (!view) continue;
      let pictures = getBaked(view.key);
      if (!pictures) {      // 움직임이 아직이면 대표 그림이나 지금까지 만든 만큼
        const poster = posters.get(view.key), part = card === animated && bakeJob?.key === view.key && bakeJob.pictures.length > 3 ? bakeJob.pictures : null;
        if (!part) { if (poster && view.last !== 'poster') { paintCard(view, poster); view.last = 'poster'; } continue; }
        pictures = part;
      }
      if (!pictures.length) {
        if (view.last !== -1) view.art.textContent = '그림을 만들지 못했어요';
        view.last = -1;
        continue;
      }
      const index = card === animated ? Math.floor(now/125) % pictures.length : posterIndex(pictures);      /* «애니메이션 줄이기» 가 켜진 컴퓨터에서도 올려 보면 움직이게, 평소 그림은 가장 많이 움직인 모습 */
      if (index === view.last) continue;
      view.last = index;
      paintCard(view, pictures[index]);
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
  const GIVE_MAX=45000;      // 시트 한 칸이 5만 자까지라 긴 곡도 통째로 나눠 줄 수 있다
  function unpack(code,giving=false){
    if(typeof code!=='string'||!code.startsWith(signature)||code.length>(giving?GIVE_MAX:6000))return null;
    try{
      const {id,start,end,delay,scale,sections,tempo}=JSON.parse(code);
      const gift=giving && id===null && start===0;
      if((!gift && (typeof id!=='string'||!/^[\w-]{11}$/.test(id)))||!Number.isFinite(start)||start<0||!Number.isFinite(end)||
          end-start<1||end-start>180.00001||!Array.isArray(sections)||!sections.length||sections.length>900||
          !Number.isFinite(delay)||Math.abs(delay)>2000||!Number.isFinite(scale)||scale<.2||scale>5||![20,25].includes(tempo))return null;
      let from=0;
      const secs=sections.map(([to,off,text],i)=>{
        if(!Number.isFinite(to)||to<=from||to>end-start+.01||!Number.isFinite(off)||Math.abs(off)>180000||
           typeof text!=='string'||hasPriv(text)||(text && window.lintErrors?.(text)?.length))throw Error();
        const sec={id:i+1,name:'구간 '+(i+1),start:from,end:to,off,code:text};
        from=to;return sec;
      });
      if(Math.abs(from-(end-start))>.01)return null;
      if(giving && !secs.some(s=>/\bWork\s*\(/.test(s.code)))return null;
      return {...(gift?{gift:true}:{youtube:{id,start,end}}),delayMs:delay,scale,secs,cur:1,nextId:secs.length+1,tempo};
    }catch{return null;}
  }
  const NEED_YT='공연 자랑은 🎭 공연 탭에서 «▶ YouTube 불러오기»로 고른 음악만 돼요';
  function pack(giving=false){
    const st=window.ShowCtl.snapshot();
    if(!st.youtube && !giving)throw Error(NEED_YT);
    const {id,start,end}=st.youtube || {id:null,start:0,end:st.secs.at(-1)?.end};
    if(giving && end-start>180.00001)throw Error('공연은 3분까지 공유할 수 있어요.');
    const sections=st.secs.map((sec,i)=>{
      const text=String(sec.code||'');
      if(hasPriv(text))throw Error('구간 '+(i+1)+'에 전화번호나 이메일이 있는지 확인해 주세요.');
      const clean=text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,' ').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).join('\n');
      if(clean && window.lintErrors?.(clean)?.length)throw Error('구간 '+(i+1)+'의 코드 오류를 먼저 고쳐 주세요.');
      return [sec.end,sec.off||0,clean];
    });
    if(!sections.some(row=>/\bWork\s*\(/.test(row[2])))throw Error('공연에 로봇 동작을 하나 이상 넣어 주세요.');
    const code=JSON.stringify({format:'show1',id,start,end,delay:st.delayMs,scale:st.scale,tempo:st.tempo,sections});
    if(code.length>(giving?GIVE_MAX:6000))throw Error('공연이 너무 길어요. 구간과 코드를 줄여 주세요. (최대 '+(giving?'45,000':'6,000')+'자)');
    if(!unpack(code,giving))throw Error('구간 길이와 코드를 확인해 주세요.');
    return code;
  }
  function showCard(item){
    const st=unpack(item.code);
    if(!st)return;
    const card=document.createElement('article');
    card.className='galCard performance';card.tabIndex=0;
    card.innerHTML='<div class="galArt">🤖 준비 중…</div><div class="score"></div><strong></strong><small></small><footer><button class="pri">🎭 가져오기</button><a target="_blank" rel="noopener noreferrer"></a></footer>';
    const v=st.youtube,mine=kind==='galDevice';
    card.querySelector('strong').textContent=item.name;
    card.querySelector('small').textContent=[mine?'':item.nick||'공유 공연',Math.round(v.end-v.start)+'초',st.secs.length+'구간'].filter(Boolean).join(' · ');
    for(const sec of st.secs){
      const bar=document.createElement('i');bar.style.flex=String(sec.end-sec.start);bar.title=sec.name;
      card.querySelector('.score').append(bar);
    }
    /* 공연도 동작처럼 움직이는 그림으로: 구간의 동작을 차례로 이어서 보여 준다 */
    const parts=[];
    let delay=st.tempo, elapsed=0;
    for(const sec of st.secs){
      if(!sec.code.trim())continue;
      const at=(sec.start-st.secs[0].start)*1000+sec.off;
      const gap=Math.round(at-elapsed);
      if(gap>0){parts.push('basic.pause('+gap+')');elapsed+=gap;}
      parts.push(sec.code);
      const steps=parseMotion(sec.code,delay,st.scale);
      delay=steps.endDelay??delay;
      for(const step of steps)elapsed+=motionStepMs(step,st.scale);
    }
    const moves=parts.join('\n'),take=()=>card.querySelector('.pri').click();
    const watch=()=>{nowBar(item.name,'🔇 음악 없이 동작만 보여요',[['🎭 가져오기',take]]);fold(true);playCardPreview({item:{name:item.name,code:moves,show:st},card,returnToList:true});};
    card.onclick=e=>{if(!e.target.closest('footer'))watch();};
    card.onkeydown=e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();watch();}};
    cards.set(card,{item:{code:moves,show:st},key:'show:'+codeHash(item.code),art:card.querySelector('.galArt')});observer.observe(card);
    const link=card.querySelector('a');
    link.href='https://www.youtube.com/watch?v='+v.id+'&t='+Math.floor(v.start)+'s';
    link.textContent='▶ 유튜브';link.title='유튜브에서 원래 음악을 들어요';
    card.querySelector('button').onclick=async e=>{
      if(!mine && source!=='world' && !checkRoom())return;
      const btn=e.currentTarget;btn.disabled=true;
      const doneBusy=window.studioBusy?.('⬇ 가져오는 중…');
      try{await window.ShowCtl.copyShow(st,item.name);}catch{toast('공연을 열지 못했어요. 저장 공간과 구간을 확인해 주세요.');}
      finally{doneBusy?.();btn.disabled=false;}
    };
    if(mine){
      const del=document.createElement('button');del.textContent='🗑';del.title='보관함에서 지우기';
      del.onclick=()=>{if(confirm('«'+item.name+'» 공연을 보관함에서 지울까요?')){localStorage.setItem(localKey,JSON.stringify(deviceRows().filter(r=>r.t!==item.t)));count5();draw();}};
      card.querySelector('footer').append(del);
    }
    list.append(card);
  }
  document.getElementById('galDevice').onclick=()=>{kind='galDevice';if(source==='dict')source='world';load();};
  kinds.onclick=e=>{
    if(!e.target.closest('button'))return;
    kind=e.target.closest('button').id;pageIndex=0;load();
  };
  function codeHash(code) {
    let hash = 2166136261;
    for (const ch of code) hash = Math.imul(hash ^ ch.codePointAt(0),16777619);
    return hash;
  }
  /* 크게 볼 때 위에 뜨는 막대: ← 목록으로 · 이름 · 담기 */
  function nowBar(name, info, acts) {
    const title = document.createElement('b'), small = document.createElement('small');
    title.textContent = name; small.textContent = info;
    win.querySelector('#galNow').replaceChildren(title, small);
    win.querySelector('#galNowActs').replaceChildren(...acts.map(([label, act]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label; b.onclick = () => act();
      return b;
    }));
  }
  /* 작품이 없을 때: 그림 + 한 줄 + 다음에 할 일 */
  let mood = 'ok';
  const jump = id => document.getElementById(id).click();
  function blank(art, words, ...acts) {
    const box = document.createElement('div');
    box.className = 'galBlank';
    box.innerHTML = (window.HowStrip?.pic(art) || '') + '<p></p><div></div>';
    box.querySelector('p').textContent = words;
    for (const [label, act] of acts) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label; b.onclick = act;
      box.lastChild.append(b);
    }
    list.append(box);
  }
  function drawBlank() {
    const world = ['🌏 모두의 갤러리 보기', () => jump('galWorld')], dict = ['📚 동작 사전 보기', () => jump('galDict')], show = ['✨ 내 작품 자랑하기', () => { brag.open = true; brag.querySelector('button').focus(); }];
    if (mood === 'off') blank('invite','선생님이 알려 준 링크로 들어오면 우리 반 작품이 보여요', world, dict);
    else if (mood === 'changed') blank('invite', roomChanged, world, dict);
    else if (mood === 'error') blank('offline','작품을 불러오지 못했어요', ['🔄 다시 불러오기', () => load(true)], dict);
    else if (kind === 'galDevice') blank('stage','공연을 만들고 «📤 자랑»에서 여기에 담아 둬요', ['🎭 공연 만들러 가기', () => document.querySelector('#modeTabs [data-m="show"]').click()]);
    else if (artworks.length && category.value !== '전체' && kind === 'galMotion') blank('frame','이 종류는 아직 없어요', ['전체 보기', () => { category.value = '전체'; category.onchange(); }]);
    else blank('frame', kind === 'galShow' ? '아직 공연이 없어요. 첫 무대의 주인공이 되어 볼까요?' : '아직 작품이 없어요. 첫 작품의 주인공이 되어 볼까요?', show, ...(source === 'world' ? [dict] : [world]));
  }
  const PLACE = {class:'🧑‍🤝‍🧑 우리 반', school:'🏫 우리 학교', world:'🌏 모두의 갤러리', dict:'📚 동작 사전'};
  const chips = document.getElementById('galChips');
  for (const option of category.options) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = option.value;
    b.onclick = () => { category.value = option.value; category.onchange(); };
    chips.append(b);
  }
  function count5() {      // 왼쪽 갈래의 작은 글씨
    const put = (id, words) => { document.querySelector('#' + id + ' small').textContent = words; };
    put('galClass', connected ? '' : '🔗 링크 필요'); put('galSchool', connected ? '' : '🔗 링크 필요');
    put('galDict', (window.MOTION_DICT || []).reduce((n, g) => n + g.items.length, 0) + '개');
    put('galDevice', deviceRows().length ? deviceRows().length + '개' : '');
  }
  function draw() {
    cancelBake();
    chips.hidden = source === 'dict' || kind !== 'galMotion' || mood !== 'ok' || !artworks.length;
    for (const b of chips.children) b.setAttribute('aria-pressed', String(b.textContent === category.value));
    if (!win.classList.contains('pouchPair') && !dictInsert) win.querySelector('#galBar strong').textContent = kind === 'galDevice' ? '💾 내 공연 보관함' : PLACE[source];
    observer.disconnect(); cards.clear(); onscreen.clear();
    list.replaceChildren();
    const rows=kind==='galDevice'?deviceRows():artworks;
    const visible = source === 'dict' ? artworks : kind!=='galMotion'? rows.filter(item=>unpack(item.code)) : artworks.filter(item=>!item.code.startsWith(signature)).filter(item => category.value === '전체' || item.cat === category.value);
    if (source !== 'dict') visible.sort((a, b) => (source !== 'world' && sort.selectedIndex === 1 ? b.bags - a.bags : 0)
      || (new Date(b.t).getTime() || 0) - (new Date(a.t).getTime() || 0));
    win.classList.toggle('blank', !visible.length && mood !== 'loading');
    const size = shownSize = gallerySize(), totalPages = Math.max(1, Math.ceil(visible.length / size));
    pageIndex = Math.min(pageIndex, totalPages - 1);
    pager.hidden = totalPages < 2;
    if (!visible.length && mood !== 'loading') drawBlank();
    pageLabel.textContent = (pageIndex + 1) + ' / ' + totalPages; pageLabel.title = '모두 ' + visible.length + '개';
    prevPage.setAttribute('aria-disabled', String(pageIndex === 0));
    nextPage.setAttribute('aria-disabled', String(pageIndex + 1 >= totalPages));
    columns();
    const fromDictionary = source === 'dict';
    const fromWorld = source === 'world';
    const small = win.classList.contains('pouchPair') || Boolean(dictInsert);      // 코드 탭의 좁은 사전 창
    const returnToList = true;      // 다 보면 저절로 목록으로 돌아온다 (2026-12-25 선생님)
    const pouchOnly = fromWorld || (fromDictionary && win.classList.contains('pouchPair'));
    for (const item of visible.slice(pageIndex * size, (pageIndex + 1) * size)) {
      if(!fromDictionary && kind!=='galMotion'){showCard(item);continue;}
      const card = document.createElement('article');
      card.className = small ? 'galCard directPreview' : 'galCard'; card.tabIndex = 0;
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
        nowBar(item.name, info.textContent, buttons);
        fold(true);
        playCardPreview({item, card, returnToList});
      };
      const buttons = [['👝 담기',() => bag(item)]];
      if (!pouchOnly) buttons.push([dictInsert&&fromDictionary?'＋ 여기에 넣기':'✏️ 가져오기',() => edit(item)]);
      for (const [label,act] of buttons) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = event => { event.stopPropagation(); act(); };
        actions.append(b);
      }
      card.onclick = () => watch();
      card.onkeydown = e => {
        if (e.target !== card || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        watch();
      };
      card.append(art,title,info,actions); list.append(card);
      const hash = codeHash(item.code);
      const key = source === 'dict' ? 'dict:' + item.id : source !== 'world' ? 'class:' + item.id : 'world:' + item.name + ':' + hash;
      cards.set(card,{item,key,art}); observer.observe(card);
    }
  }

  let loadedOnce = false;
  async function load(force = false) {
    const turn = ++request, key = source;
    if (key === 'dict') kind = 'galMotion';
    pageIndex = 0; mood = 'ok'; count5(); status.textContent = '';
    const mine = kind === 'galDevice';
    for (const [tab, name] of [[classTab,'class'],[schoolTab,'school'],[worldTab,'world']]) tab.setAttribute('aria-pressed', String(!mine && key === name));
    document.getElementById('galDevice').setAttribute('aria-pressed', String(mine));
    const dictionary = key === 'dict';
    kinds.hidden=dictionary||mine;
    for(const btn of kinds.children)btn.setAttribute('aria-pressed',String(kind===btn.id));
    dictTab.setAttribute('aria-pressed', String(dictionary));
    song.parentElement.hidden = !dictionary;
    sort.parentElement.hidden = dictionary || key === 'world';
    category.parentElement.hidden = refresh.hidden = dictionary;
    sent.hidden = !connected;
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
    artworks = []; mood = mine ? 'ok' : 'loading'; draw();
    refresh.disabled = false;
    if(kind!=='galMotion'){category.parentElement.hidden=sort.parentElement.hidden=true;}
    if(kind==='galDevice'){refresh.hidden=true;mood='ok';draw();return;}
    if (key === 'world' && !WORLD_CSV) { status.textContent = '모두의 갤러리는 준비 중이에요'; return; }
    if (key !== 'world' && !connected) { status.textContent = ''; mood = sameRoom() ? 'off' : 'changed'; refresh.hidden = sort.parentElement.hidden = true; draw(); return; }
    status.textContent = '작품을 불러오는 중이에요';
    refresh.disabled = true;
    const needFetch = key !== 'world' || force || !worldCache || Date.now() - worldCache.t >= 60000;
    const doneBusy = (loadedOnce || force) && needFetch ? window.studioBusy?.('⬇ 가져오는 중…') : null;
    try {
      let rows;
      if (key !== 'world') {
        rows = await roomItems('list', null, key === 'school' ? 'school' : '');
      } else if (needFetch) {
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
      if (key !== 'world' && !sameRoom()) { checkRoom(); return; }
      artworks = rows.filter(row => typeof row?.code === 'string' && row.code.trim());
      status.textContent = artworks.length ? '' : '아직 작품이 없어요';
      mood = 'ok'; draw();
    } catch (err) { if (turn === request) { mood = 'error'; draw(); status.textContent = connectionHelp(err,key !== 'world'); } }
    finally { loadedOnce = true; doneBusy?.(); if (turn === request) refresh.disabled = false; }
  }
  classTab.onclick = schoolTab.onclick = worldTab.onclick = event => {
    const next = event.currentTarget === classTab ? 'class' : event.currentTarget === schoolTab ? 'school' : 'world';
    if(kind==='galDevice'){kind='galMotion';source=next;load();return;}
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
    win.querySelector('#galBar strong').textContent=dictionary?'📚 동작 사전':kind==='galDevice'?'💾 내 공연 보관함':PLACE[source];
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
    setWindowTitle(true);
    if (opened) load();
    show();
    song.focus();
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
    document.body.classList.toggle('galWatch',small&&document.body.dataset.mode==='gallery');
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
  const openGallery = panel.querySelector('.galOpenBtn');
  win.querySelector('#galBack').onclick = () => {
    show();
    (source==='dict'?song:document.querySelector('#galTabs [aria-pressed="true"]'))?.focus();
  };
  function closeGallery(returnFocus=true){
    stopGalleryPreview();
    restoreBar();
    win.hidden=true;
    document.body.classList.remove('galWatch');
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
    const doneBusy = window.studioBusy?.('⬇ 가져오는 중…');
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
    finally { doneBusy?.(); }
  };

  window.TeamNo?.onChange(() => { if (sent.open) sent.ontoggle(); });
  const open = document.createElement('button');
  open.id = 'galSend';
  open.type = 'button';
  open.textContent = '📤 자랑';
  open.title = '내 동작을 반 갤러리에 올리기';
  document.getElementById('bTabTour').after(open);
  if(connected) setupGive();
  function setupGive(){
    const el=tag=>document.createElement(tag), btn=el('button'), dlg=el('dialog');
    btn.id='giveOpen';btn.type='button';btn.textContent='🎁 우리 반 공유';open.after(btn);
    btn.parentElement.classList.add('giveGroup');
    dlg.id='giveDialog';dlg.setAttribute('aria-label','우리 반 공유');
    dlg.innerHTML='<button style="float:right" aria-label="닫기">✕</button><h3></h3>'+
      '<form><input aria-label="제목" placeholder="제목"><input aria-label="만든 사람 (선택)" placeholder="만든 사람(선택)"><button class="pri">공유</button></form>'+
      '<small role="status"></small><h3>우리 반 공연 받기</h3><div id="giveList" aria-live="polite"></div>';
    dlg.querySelector('h3').textContent=room.ban+' 반에 공유하기';
    document.body.append(dlg);
    const form=dlg.querySelector('form'), [title,by,send]=form.elements;
    const note=dlg.querySelector('small'), list=dlg.querySelector('#giveList'), close=dlg.firstChild;
    let busy=false, outdated=false, sentOnce=false;
    function lock(on){
      busy=on; close.disabled=on;
      dlg.querySelectorAll('form button,input,#giveList button').forEach(b=>b.disabled=on||outdated);
      if(sentOnce)send.disabled=true;
    }
    dlg.oncancel=e=>{if(busy)e.preventDefault();};
    close.onclick=()=>dlg.close();
    async function request(payload){
      const r=await window.classRobot(payload);
      if(!r?.ok){
        if(/알 수 없는 요청|반과 주소를 확인|unknown act/i.test(r?.msg)){
          outdated=true;list.textContent='선생님 시트를 새로 바꾸면 쓸 수 있어요';note.textContent='';
        }
        throw Object.assign(new Error(),{galleryMessage:r?.msg});
      }
      if(!connected || !sameRoom())throw Error();
      return r;
    }
    function age(t){
      const now=new Date(), then=new Date(t), m=Math.floor((now-t)/60000);
      if(m<60)return m<1?'방금':m+'분 전';
      const days=Math.round((now.setHours(0,0,0,0)-then.setHours(0,0,0,0))/86400000);
      return days===0?'오늘':days===1?'어제':days+'일 전';
    }
    async function load(){
      list.textContent='불러오는 중…';
      try{
        const {items}=await request({act:'gives'});
        list.textContent=items.length?'':'아직 없어요';
        for(const item of items){
          const row=el('div'), label=el('span'), get=el('button');
          label.textContent=[item.title,item.by].filter(Boolean).join(' · ');
          get.textContent='받기';
          get.onclick=async()=>{
            if(busy)return;
            lock(true);get.textContent='받는 중…';note.textContent='';
            try{
              const {code}=await request({act:'giveGet',id:item.id});
              const st=unpack(code,true);
              if(!st)throw Error();
              if(await window.ShowCtl.receiveShow(st,item.title))dlg.close();
            }catch{if(!outdated)note.textContent='못 받았어요. 다시 받아 보세요.';}
            finally{get.textContent='받기';lock(false);}
          };
          row.append(label,age(item.time),get);list.append(row);
        }
      }catch{if(!outdated)list.textContent='목록을 못 열었어요. 다시 열어 주세요.';}
    }
    btn.onclick=async()=>{
      if(busy)return;
      title.value=document.getElementById('edProjName').value.replace(/^🎁 /,'');
      note.textContent='';send.textContent='공유';outdated=sentOnce=false;
      dlg.showModal();lock(true);await load();lock(false);
    };
    form.oninput=()=>{if(!busy&&!outdated){sentOnce=send.disabled=false;send.textContent='공유';note.textContent='';}};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy||outdated||sentOnce)return;
      const t=title.value.trim(), b=by.value.trim();
      if(!t || [...t].length>20 || [...b].length>10){note.textContent='제목은 1~20자, 만든 사람은 10자까지예요.';return;}
      if(hasPriv(t)||hasPriv(b)){note.textContent='제목이나 만든 사람에서 전화번호나 이메일을 빼 주세요.';return;}
      let code;
      try{code=pack(true);}catch(err){note.textContent=err.message;return;}
      lock(true);note.textContent='공유하는 중…';
      try{
        await request({act:'give',title:t,by:b,code});
        sentOnce=true;note.textContent='공유했어요 ✔';send.textContent='공유';await load();
      }catch(err){if(!outdated){note.textContent=connectionHelp(err);send.textContent='다시';}}
      finally{lock(false);}
    };
  }
  const dialog = document.createElement('dialog');
  dialog.id = 'galDialog';
  dialog.setAttribute('aria-labelledby', 'galTitle');
  dialog.innerHTML = `<form>
    <h2 id="galTitle"></h2><button type="button" id="galCross" aria-label="닫기">✕</button>
    <label>동작 이름 <span id="galCount">0/12</span><input type="text" name="motion" maxlength="12" autofocus></label>
    <label>만든 사람 <input type="text" name="maker" maxlength="12" autocomplete="off" placeholder="비우면 별명이 붙어요"></label>
    <label>종류 <select name="cat"><option>걷기</option><option>춤</option><option>인사</option><option>묘기</option><option>기타</option></select></label>
    <label><input type="checkbox" name="allow" aria-describedby="galWorldUse"> 다른 학교 친구들에게도 보여도 좋아요</label>
    <small id="galWorldUse">선생님 승인 후 모두의 갤러리에 공개된 동작 코드는 로봇 스튜디오 기능 개선에 활용될 수 있어요.</small>
    <small id="galMakerUse">만든 사람은 우리 반·우리 학교에만 보여요. 전화번호·이메일은 쓰지 않아요.</small>
    <div id="galError" role="alert"></div>
    <div><button type="submit" class="pri" title="동작 이름과 종류를 정했으면 반 갤러리에 작품을 보내요.">작품 보내기</button> <button type="button" id="galClose">닫기</button></div>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const error = document.getElementById('galError');
  const send = form.querySelector('[type="submit"]');
  const count = () => { document.getElementById('galCount').textContent = fields.motion.value.length + '/12'; };
  fields.motion.oninput = count;
  fields.allow.onchange = () => { document.getElementById('galWorldUse').hidden = !fields.allow.checked; };
  document.getElementById('galCross').onclick = document.getElementById('galClose').onclick = () => dialog.close();
  let sending = false;      // 보내는 동안에는 창을 닫거나 다시 열지 않는다
  const lockSend = on => { sending = on; send.disabled = open.disabled = localSave.disabled = on; for (const id of ['galCross','galClose']) document.getElementById(id).disabled = on; };
  dialog.oncancel = e => { if (sending) e.preventDefault(); };
  dialog.onclose = () => { if (sending) dialog.showModal(); };
  const roomChanged = '반 연결이 바뀌었어요. 작업을 저장한 뒤 새로고침하고 반을 확인해 주세요.';
  function sameRoom() {
    try { return JSON.stringify(JSON.parse(localStorage.getItem('robot_gallery'))) === JSON.stringify(room ?? null); }
    catch (_) { return false; }
  }
  function checkRoom() {
    if (sameRoom()) return true;
    const wasConnected = connected;
    connected = false;
    stateRequest++;
    document.getElementById('giveOpen')?.remove();
    document.getElementById('giveDialog')?.close();
    sent.hidden = true;
    count5();
    const classView = (source === 'class' || source === 'school') && kind !== 'galDevice';
    if (classView) {
      request++;
      artworks = [];
      if (win.classList.contains('fold')) fold(false);
      else stopGalleryPreview();
      mood = 'changed';
      refresh.hidden = sort.parentElement.hidden = true;
      draw();
      status.textContent = roomChanged;
    }
    error.textContent = roomChanged;
    if (wasConnected || classView) toast(roomChanged);
    return false;
  }
  addEventListener('storage', event => { if (event.key === 'robot_gallery' || event.key === null) checkRoom(); });
  const localSave=document.createElement('button');
  localSave.type='button';localSave.textContent='💾 내 보관함에 두기';localSave.title='이 컴퓨터의 이 브라우저에만 남아요';localSave.hidden=true;
  form.append(localSave);
  let team,sharingShow=false;
  const showMode=()=>document.body.dataset.mode==='show';
  function updateSend(){
    open.textContent=showMode()?'📤 자랑':'📤 자랑';
    open.title=showMode()?'유튜브 구간과 공연 코드 공유':'내 동작을 반 갤러리에 올리기';
  }
  new MutationObserver(updateSend).observe(document.body,{attributes:true,attributeFilter:['data-mode']});updateSend();
  localSave.onclick=()=>{
    error.className='';
    try{
      const name=fields.motion.value.trim();
      if(!name)throw Error('공연 이름을 적어 주세요.');
      if(hasPriv(name))throw Error('전화번호나 이메일은 빼 주세요.');
      const row={name,code:pack(),t:Date.now()};
      const previous=deviceRows();
      if(previous.length>=20)throw Error('보관함 20개가 찼어요. 필요 없는 공연을 먼저 삭제해 주세요.');
      localStorage.setItem(localKey,JSON.stringify([row,...previous]));
      dialog.close();kind='galDevice';source='world';opened=false;
      document.querySelector('#modeTabs [data-m="gallery"]').click();
    }catch(err){error.textContent=err.message;}
  };
  const [bragMotion, bragShow] = brag.querySelectorAll('button');
  bragMotion.title = '⌨ 코드 탭에 있는 내 동작을 보내요'; bragShow.title = '🎭 공연 탭에 있는 내 공연을 보내요';
  bragMotion.onclick = () => {
    if (!/\bWork\s*\(/.test(document.getElementById('pText').value)) { toast('먼저 ⌨ 코드 탭에서 내 동작을 만들어 주세요'); return; }
    startSend(false);
  };
  bragShow.onclick = () => {
    startSend(true);
  };
  open.onclick = () => startSend(showMode());
  function startSend(show) {
    if (sending || !checkRoom()) return;
    if (show && !window.ShowCtl?.snapshot?.()?.youtube) { toast(NEED_YT); return; }      // 이름을 다 적은 뒤에야 못 보낸다고 하지 않게
    sharingShow=show;
    if (!connected && !sharingShow) {
      toast('선생님이 알려 준 링크로 들어와 주세요');
      return;
    }
    team = Number.parseInt(window.TeamNo?.get(), 10) || 0;
    document.getElementById('galTitle').textContent = '📤 자랑하기 — ' + room?.ban + ' 반 · ' + team + '모둠';
    form.reset();
    fields.allow.closest('label').hidden = !!room?.localOnly;
    document.getElementById('galWorldUse').hidden = true;      // «다른 학교» 를 켰을 때만 알려 준다
    document.getElementById('galWorldUse').textContent=sharingShow?'다른 학교에는 별명만 보여요. 선생님 승인 후 다른 학교에도 유튜브 영상 정보와 공연 코드가 함께 공개될 수 있어요.':'다른 학교에는 별명만 보여요. 선생님 승인 후 모두의 갤러리에 공개된 동작 코드는 로봇 스튜디오 기능 개선에 활용될 수 있어요.';
    fields.motion.parentElement.firstChild.textContent=sharingShow?'공연 이름 ':'동작 이름 ';
    fields.cat.parentElement.hidden=sharingShow;
    fields.maker.parentElement.hidden=document.getElementById('galMakerUse').hidden=!connected;
    localSave.hidden=!sharingShow;send.hidden=!connected;
    send.title=sharingShow?'반 갤러리에 공연을 보내요':'반 갤러리에 동작을 보내요';
    if(sharingShow){
      document.getElementById('galTitle').textContent='🎭 공연 자랑하기';
      fields.cat.value='춤';
      fields.allow.closest('label').hidden=!connected||!!room?.localOnly;
    }
    count();
    error.className='note';error.textContent = sharingShow?'유튜브 구간과 동작 코드를 함께 담아요.'+(!connected?' 우리 반에 보내려면 선생님이 알려 준 링크로 들어와요.':''):'';
    dialog.showModal();
    fields.motion.focus();
  }
  form.onsubmit = async event => {
    event.preventDefault();error.className='';
    if(sharingShow && !connected){localSave.click();return;}
    if (send.disabled || !checkRoom() || !connected) return;
    let raw=document.getElementById('pText').value;
    if(sharingShow){try{raw=pack();}catch(err){error.textContent=err.message;return;}}
    const code = sharingShow?raw:raw.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*/g, '')
      .split(/\r?\n/).map(line => line.trimEnd()).filter(line => line.trim()).join('\n').trim();
    const name = fields.motion.value.trim();
    const maker = fields.maker.value.trim(), wide = fields.allow.checked && !room.localOnly;
    if ([name,maker,raw,code].some(hasPriv)) { error.textContent = '전화번호나 이메일은 보낼 수 없어요'; return; }
    if (wide && [name,code].some(hasSchool)) { error.textContent = '다른 학교에도 보이려면 학교·반 이름을 빼 주세요'; return; }
    if (wide && [...maker].length > 1 && (name+'\n'+code).replace(/\s/g,'').includes(maker.replace(/\s/g,''))) { error.textContent = '다른 학교에도 보이려면 작품 이름에서 만든 사람을 빼 주세요'; return; }
    if (!/\bWork\s*\(/.test(code)) { error.textContent = '먼저 코드를 써요'; return; }
    const first = !sharingShow && window.lintErrors?.(raw)?.[0];
    if (first) { error.style.whiteSpace = 'pre-line'; error.textContent = [first.ln + '번째 줄을 먼저 고쳐요', first.msg, first.fix].filter(Boolean).join('\n'); return; }
    if (!name) { error.textContent = sharingShow?'공연 이름을 써 주세요':'동작 이름을 써 주세요'; fields.motion.focus(); return; }
    if (code.length > 6000) { error.textContent = '코드가 너무 길어요'; return; }
    lockSend(true);
    error.textContent = '';
    const doneBusy = window.studioBusy?.('⬆ 보내는 중…');
    try {
      const payload = {act:'submit',team,name,maker,cat:fields.cat.value,code,allow:fields.allow.checked,cid};
      const result = room.localOnly ? await callSchool(payload) : await timedFetch(room.url, {
        method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({...payload,ban:room.ban,key:room.key})
      }, readOk);
      if (!checkRoom()) return;
      if (!result) throw new Error();
      if (result.ok) {
        if(sharingShow){
          source='class';kind='galShow';
          opened=document.body.dataset.mode==='gallery';
          if(opened)load();
        }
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
        if (maker && !result.maker) toast('작품은 보냈지만 이름은 못 넣었어요. 선생님 시트가 예전 버전이에요');
      } else if (result.wait || /잠시 뒤/.test(result.msg || '')) {
        error.textContent = (Math.ceil(Number(result.wait)) || 60) + '초 뒤에 다시 보내 주세요.';
      } else if (/^전화번호나 이메일/.test(result.msg || '') && [name,code].some(hasSchool)) error.textContent = '선생님 시트가 예전 버전이라 학교·반 이름은 아직 못 보내요. 빼고 보내 주세요';      // 새 시트는 학교·반을 막지 않는다
      else error.textContent = result.msg || '보내지 못했어요';
    } catch (err) {
      error.textContent = connectionHelp(err);
    } finally {
      doneBusy?.();
      lockSend(false);
    }
  };
})();
