/* 마이크로비트 USB 연결 도움말 */
(() => {
  'use strict';

  const cycle = 4000;
  const numbers = ['①', '②', '③', '④'];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byId = id => document.getElementById(id);
  const svg = content => `<svg viewBox="0 0 300 140" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const cursor = (x, y) => `<g transform="translate(${x} ${y})"><path class="ch-cursor" d="M0 0v18l4.4-4 3.7 6.4 3-1.8-3.6-6.1 6-.7Z" fill="#fff" stroke="#10192b" stroke-width="1.4" stroke-linejoin="round"/></g>`;
  const leds = Array.from({ length: 25 }, (_, i) => {
    const x = i % 5, y = Math.floor(i / 5);
    return `<rect x="${198 + x * 4.5}" y="${68 + y * 4.5}" width="2.8" height="2.8" rx=".6" fill="${y === 2 || x === 2 ? '#ff867c' : '#634454'}"/>`;
  }).join('');

  const stages = [
    {
      title: '크롬 자물쇠에서 연결 초기화',
      description: '주소 왼쪽 자물쇠를 눌러 USB 권한을 초기화해요',
      scene: 'reset',
      drawing: svg(`
        <rect x="12" y="12" width="276" height="33" rx="10" fill="#273652" stroke="#4a6389"/>
        <rect x="22" y="17" width="25" height="23" rx="7" fill="#14233d"/>
        <path d="M31 27v-2a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="#e9efff" stroke-width="1.7"/>
        <rect x="29" y="27" width="11" height="8" rx="2" fill="#e9efff"/>
        <text x="55" y="34">로봇 스튜디오</text>
        <circle class="ch-site-ring" cx="34.5" cy="28.5" r="13" fill="none" stroke="#ffd166" stroke-width="2"/>
        <g class="ch-site-menu">
          <path d="m31 52 5-6 5 6" fill="#20304e" stroke="#506d99"/>
          <rect x="21" y="52" width="258" height="68" rx="8" fill="#20304e" stroke="#506d99"/>
          <text x="33" y="76" fill="#c8d8f3">사이트 설정</text>
          <path d="M32 86h236" stroke="#4a6389"/>
          <text x="33" y="107" font-weight="700">USB 기기</text>
          <text class="ch-usb-allowed" x="113" y="107">허용됨</text>
          <text class="ch-usb-ask" x="113" y="107" fill="#ffd166">묻기</text>
          <text x="168" y="107" fill="#acc0e0">·</text>
          <rect class="ch-reset-button" x="186" y="91" width="68" height="23" rx="6" fill="#2a4163" stroke="#ffd166"/>
          <text x="220" y="107" text-anchor="middle">초기화</text>
        </g>
        ${cursor(244, 105)}`)
    },
    {
      title: '새로고침',
      description: 'F5 또는 ⟳ 로 페이지를 새로고침해요',
      scene: 'refresh',
      drawing: svg(`
        <rect x="17" y="37" width="177" height="55" rx="11" fill="#273652" stroke="#4a6389"/>
        <circle class="ch-refresh-ring" cx="48" cy="65" r="17" fill="#1b375a" stroke="#4f9dff" stroke-width="2"/>
        <path class="ch-refresh-arrow" d="M57 63a9.5 9.5 0 1 0-1 8m1-14v6h-6" fill="none" stroke="#e9efff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="74" y="53" width="107" height="23" rx="8" fill="#16233a"/>
        <text x="85" y="70">로봇 스튜디오</text>
        <rect x="217" y="42" width="66" height="51" rx="8" fill="#0a1426" stroke="#4a6389"/>
        <g class="ch-f5">
          <rect x="217" y="37" width="66" height="49" rx="8" fill="#263e60" stroke="#ffd166"/>
          <text x="250" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="#ffd166">F5</text>
        </g>
        ${cursor(254, 73)}`)
    },
    {
      title: '마이크로비트 뺐다 다시 꽂기',
      description: 'USB 선을 뺐다가 3초 뒤 다시 꽂아요',
      scene: 'usb',
      drawing: svg(`
        <rect x="65" y="9" width="176" height="31" rx="5" fill="#253552" stroke="#52739b"/>
        <rect x="73" y="15" width="160" height="20" rx="2" fill="#101c33"/>
        <path d="m65 37-16 5v6h204v-6l-12-5Z" fill="#395177" stroke="#52739b"/>
        <rect x="183" y="42" width="18" height="5" rx="1.5" fill="#0c1629"/>
        <g class="ch-wait">
          <text x="105" y="88" text-anchor="middle" fill="#ffd166" font-weight="700">3초</text>
          <rect x="73" y="97" width="64" height="4" rx="2" fill="#344769"/>
          <rect class="ch-wait-bar" x="73" y="97" width="64" height="4" rx="2" fill="#ffd166"/>
        </g>
        <g class="ch-board">
          <path d="M192 49c0 24 76-3 76 40 0 21-21 27-56 22" fill="none" stroke="#6b8eb7" stroke-width="3"/>
          <rect x="188" y="45" width="8" height="5" rx="1" fill="#c1cce1"/>
          <rect x="186" y="49" width="12" height="7" rx="2" fill="#4f9dff"/>
          <rect x="167" y="59" width="83" height="45" rx="7" fill="#20273c" stroke="#6380a4"/>
          <path d="M170 99h77" stroke="#a77c42" stroke-width="4" stroke-dasharray="4 2"/>
          <rect x="202" y="102" width="14" height="6" rx="1" fill="#a4b2ca"/>
          <path d="M204 107h10" stroke="#16243b" stroke-width="2"/>
          <rect x="205" y="108" width="11" height="6" rx="2" fill="#4f9dff"/>
          <circle cx="181" cy="79" r="8" fill="#384866"/>
          <circle cx="236" cy="79" r="8" fill="#384866"/>
          <text x="181" y="84" text-anchor="middle">A</text>
          <text x="236" y="84" text-anchor="middle">B</text>
          ${leds}
          <circle class="ch-board-led" cx="243" cy="65" r="2.8" fill="#ffd166"/>
        </g>`)
    },
    {
      title: '다시 페어링(연결)',
      description: '«🔌 연결» → 목록에서 micro:bit를 골라 «연결»을 눌러요',
      scene: 'pair',
      drawing: svg(`
        <rect class="ch-pair-start" x="13" y="11" width="95" height="26" rx="7" fill="#264468" stroke="#739fce"/>
        <text x="60" y="29" text-anchor="middle">🔌 연결</text>
        <text class="ch-pair-status" x="123" y="29" fill="#8de5aa" font-weight="700">● 연결됨</text>
        <g class="ch-picker">
          <rect x="13" y="44" width="274" height="85" rx="9" fill="#20304e" stroke="#506d99"/>
          <text x="25" y="65" font-weight="700">연결할 USB 기기</text>
          <rect class="ch-device" x="25" y="72" width="250" height="23" rx="4" fill="#3b6594" stroke="#8dc3ff"/>
          <text x="35" y="88">BBC micro:bit CMSIS-DAP</text>
          <rect class="ch-confirm" x="212" y="101" width="63" height="21" rx="5" fill="#315783" stroke="#ffd166"/>
          <text x="243.5" y="116" text-anchor="middle">연결</text>
        </g>
        ${cursor(263, 114)}`)
    }
  ];

  const css = `
    #cnBox #cnHelpLink {
      border: 0; background: transparent; color: #9cccff; font-size: 13px;
      padding: 4px 5px; text-decoration: underline; text-underline-offset: 3px;
    }
    #cnBox #cnGuideBtn[aria-expanded="true"] { border-color: #ffd166; }
    #connectHelp {
      position: fixed; z-index: 10010; box-sizing: border-box; overflow: auto;
      padding: 11px; background: #17213a; color: #eef3ff;
      border: 1px solid #59749d; border-radius: 12px; box-shadow: 0 7px 24px #0009;
      font: 13px/1.45 "Malgun Gothic", system-ui, sans-serif;
      overflow-wrap: anywhere;
    }
    #connectHelp[hidden], #connectHelp button[hidden] { display: none; }
    #connectHelp p, #connectHelp h2 { margin: 0; }
    #connectHelp .ch-summary { color: #dce7fd; }
    #connectHelp .ch-controls, #connectHelp .ch-tabs {
      display: flex; flex-wrap: wrap; align-items: center; gap: 5px;
    }
    #connectHelp .ch-controls { margin: 9px 0; }
    #connectHelp h2 { font-size: 15px; color: #ffd166; }
    #connectHelp .ch-drawing {
      margin: 5px 0 6px; background: #101a30; border-radius: 8px;
    }
    #connectHelp svg { display: block; width: 100%; height: auto; fill: #eef3ff; }
    #connectHelp svg text { font-size: 15px; }
    #connectHelp svg text[font-size] { font-size: 22px; }
    #connectHelp button {
      display: inline-grid; place-items: center; padding: 0 7px; min-height: 32px;
      border: 1px solid #59749d; border-radius: 6px; color: #eef3ff;
      background: #233454; font: inherit; cursor: pointer;
    }
    #connectHelp button:hover { border-color: #9cccff; }
    #connectHelp button:focus-visible, #cnBox #cnHelpLink:focus-visible {
      outline: 2px solid #9cccff; outline-offset: 2px;
    }
    #connectHelp [role="tab"] {
      width: 34px; height: 34px; padding: 0; border-radius: 50%; font-size: 17px;
    }
    #connectHelp [aria-selected="true"] {
      background: #ffd166; color: #162138; border-color: #ffd166; font-weight: 700;
    }
    #connectHelp .ch-auto:not([hidden]) { margin-left: auto; }
    #connectHelp .ch-close { width: 32px; padding: 0; font-size: 19px; }
    #connectHelp .ch-auto[hidden] + .ch-close { margin-left: auto; }
    #connectHelp .ch-usb-allowed, #connectHelp .ch-site-ring, #connectHelp .ch-wait { opacity: 0; }
    #connectHelp .ch-picker { opacity: .7; }
    #connectHelp .ch-pair .ch-cursor { opacity: 0; }

    @media (prefers-reduced-motion: no-preference) {
      #connectHelp { --ch-cycle: ${cycle}ms; }
      #connectHelp .ch-cursor { animation: var(--ch-cycle) linear infinite; }
      #connectHelp .ch-reset .ch-cursor { animation-name: ch-reset-cursor; }
      #connectHelp .ch-refresh .ch-cursor { animation-name: ch-refresh-cursor; }
      #connectHelp .ch-pair .ch-cursor { animation-name: ch-pair-cursor; }
      #connectHelp .ch-site-ring { animation: ch-site-ring var(--ch-cycle) linear infinite; }
      #connectHelp .ch-site-menu {
        transform-origin: 36px 52px; animation: ch-site-menu var(--ch-cycle) ease-out infinite;
      }
      #connectHelp .ch-usb-allowed { animation: ch-allowed var(--ch-cycle) steps(1) infinite; }
      #connectHelp .ch-usb-ask { animation: ch-ask var(--ch-cycle) steps(1) infinite; }
      #connectHelp .ch-reset-button { animation: ch-press var(--ch-cycle) linear infinite; }
      #connectHelp .ch-refresh-ring { animation: ch-refresh-ring var(--ch-cycle) linear infinite; }
      #connectHelp .ch-refresh-arrow {
        transform-origin: 48px 65px; animation: ch-refresh-arrow var(--ch-cycle) ease-in-out infinite;
      }
      #connectHelp .ch-f5 { animation: ch-f5 var(--ch-cycle) ease-in-out infinite; }
      #connectHelp .ch-board {
        transform-origin: 192px 49px; animation: ch-unplug var(--ch-cycle) ease-in-out infinite;
      }
      #connectHelp .ch-wait { animation: ch-wait var(--ch-cycle) linear infinite; }
      #connectHelp .ch-wait-bar {
        transform-origin: 73px 99px; animation: ch-wait-bar var(--ch-cycle) linear infinite;
      }
      #connectHelp .ch-board-led { animation: ch-board-led var(--ch-cycle) linear infinite; }
      #connectHelp .ch-pair-start { animation: ch-pair-start var(--ch-cycle) linear infinite; }
      #connectHelp .ch-picker { animation: ch-picker var(--ch-cycle) linear infinite; }
      #connectHelp .ch-device { animation: ch-device var(--ch-cycle) linear infinite; }
      #connectHelp .ch-confirm { animation: ch-press var(--ch-cycle) linear infinite; }
      #connectHelp .ch-pair-status { animation: ch-status var(--ch-cycle) ease-out infinite; }
    }
    @keyframes ch-reset-cursor {
      0% { transform: translate(-100px, -39px); }
      19%, 35% { transform: translate(-210px, -77px); }
      25% { transform: translate(-208px, -75px) scale(.85); }
      62%, 100% { transform: translate(0, 0); }
      68% { transform: translate(2px, 2px) scale(.85); }
    }
    @keyframes ch-site-ring {
      0%, 19%, 33%, 100% { opacity: 0; }
      25% { opacity: 1; }
    }
    @keyframes ch-site-menu {
      0%, 25% { opacity: 0; transform: scaleY(.08); }
      37%, 100% { opacity: 1; transform: scaleY(1); }
    }
    @keyframes ch-allowed { 0% { opacity: 1; } 70%, 100% { opacity: 0; } }
    @keyframes ch-ask { 0% { opacity: 0; } 70%, 100% { opacity: 1; } }
    @keyframes ch-press {
      0%, 61% { stroke: #6b94c3; }
      68% { fill: #715514; stroke: #ffd166; }
      77%, 100% { stroke: #ffd166; }
    }
    @keyframes ch-refresh-cursor {
      0% { transform: translate(-143px, 34px); }
      19%, 35% { transform: translate(-207px, -2px); }
      25% { transform: translate(-205px, 0) scale(.85); }
      59%, 100% { transform: translate(0, 0); }
      65% { transform: translate(2px, 3px) scale(.85); }
    }
    @keyframes ch-refresh-ring {
      0%, 19% { opacity: .3; }
      26%, 100% { opacity: 1; }
      27% { fill: #385c88; }
    }
    @keyframes ch-refresh-arrow {
      0%, 24% { transform: rotate(0); }
      48%, 100% { transform: rotate(360deg); }
    }
    @keyframes ch-f5 {
      0%, 58%, 78%, 100% { transform: translateY(0); }
      65%, 71% { transform: translateY(6px); }
    }
    @keyframes ch-unplug {
      0%, 9%, 95%, 100% { transform: translateY(0); }
      16% { transform: translateY(15px) rotate(-4deg); }
      23% { transform: translateY(17px) rotate(2deg); }
      31%, 87% { transform: translateY(17px); }
      92% { transform: translateY(5px) rotate(-2deg); }
    }
    @keyframes ch-wait {
      0%, 14%, 95%, 100% { opacity: 0; }
      17%, 90% { opacity: 1; }
    }
    @keyframes ch-wait-bar {
      0%, 16% { transform: scaleX(0); }
      91%, 100% { transform: scaleX(1); }
    }
    @keyframes ch-board-led {
      0%, 9% { opacity: 1; }
      15%, 91% { opacity: .1; }
      96% { opacity: 1; filter: drop-shadow(0 0 5px #ffd166); }
      100% { opacity: 1; }
    }
    @keyframes ch-pair-cursor {
      0% { transform: translate(-133px, -64px); opacity: 1; }
      14%, 28% { transform: translate(-195px, -91px); }
      19% { transform: translate(-193px, -89px) scale(.85); }
      43%, 51% { transform: translate(-44px, -28px); }
      47% { transform: translate(-42px, -26px) scale(.85); }
      62%, 100% { transform: translate(0, 0); }
      68% { transform: translate(2px, 2px) scale(.85); opacity: 1; }
      82%, 100% { opacity: 0; }
    }
    @keyframes ch-pair-start {
      19% { fill: #73581d; stroke: #ffd166; }
    }
    @keyframes ch-picker {
      0%, 22% { opacity: 0; transform: translateY(-5px); }
      32%, 73% { opacity: 1; transform: translateY(0); }
      84%, 100% { opacity: .7; transform: translateY(0); }
    }
    @keyframes ch-device {
      0%, 44% { opacity: 0; }
      48%, 100% { opacity: 1; }
    }
    @keyframes ch-status {
      0%, 74% { opacity: 0; }
      85%, 100% { opacity: 1; }
    }
  `;

  function init() {
    const connect = byId('cnBtn');
    const guide = byId('cnGuideBtn');
    if (!connect || !guide) return;

    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);

    const link = document.createElement('button');
    link.id = 'cnHelpLink';
    link.type = 'button';
    link.textContent = '연결이 안 돼요?';
    connect.after(link);
    const triggers = [guide, link];

    const dialog = document.createElement('div');
    dialog.id = 'connectHelp';
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-label', '마이크로비트 연결 문제 해결');
    dialog.innerHTML = `
      <p class="ch-summary">연결이 안 되면 ①→④ 순서로 해 봐요. 다른 탭·프로그램(MakeCode·Scratch)이 마이크로비트를 쓰고 있어도 막혀요.</p>
      <div class="ch-controls">
        <div class="ch-tabs" role="tablist" aria-label="연결 문제 해결 단계">
          ${stages.map((stage, i) => `<button type="button" id="chTab${i + 1}" role="tab" aria-selected="false" aria-controls="chStage" aria-label="${i + 1}단계 ${stage.title}">${numbers[i]}</button>`).join('')}
        </div>
        <button class="ch-auto" type="button"></button>
        <button class="ch-close" type="button" aria-label="연결 도움말 닫기">×</button>
      </div>
      <div id="chStage" role="tabpanel">
        <h2></h2>
        <div class="ch-drawing"></div>
        <p></p>
      </div>`;
    guide.after(dialog);

    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    const panel = dialog.querySelector('[role="tabpanel"]');
    const title = panel.querySelector('h2');
    const drawing = panel.querySelector('.ch-drawing');
    const description = panel.querySelector('p');
    const auto = dialog.querySelector('.ch-auto');
    const viewport = window.visualViewport;
    let step = 0, timer = 0, anchor = connect, failureShown = false, restoringFocus = false;

    function position() {
      if (dialog.hidden) return;
      const margin = 8, gap = 6;
      const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
      const width = viewport?.width || document.documentElement.clientWidth;
      const height = viewport?.height || document.documentElement.clientHeight;
      dialog.style.width = `${Math.min(324, width - 2 * margin)}px`;
      dialog.style.maxHeight = `${height - 2 * margin}px`;

      const rect = (anchor.getClientRects().length ? anchor : link).getBoundingClientRect();
      const { width: w, height: h } = dialog.getBoundingClientRect();
      const below = top + height - rect.bottom;
      const above = rect.top - top;
      const y = below >= h + gap + margin || below >= above ? rect.bottom + gap : rect.top - h - gap;
      dialog.style.left = `${Math.max(left + margin, Math.min(rect.right - w, left + width - w - margin))}px`;
      dialog.style.top = `${Math.max(top + margin, Math.min(y, top + height - h - margin))}px`;
    }

    function render(index) {
      step = index;
      const stage = stages[index];
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[index].id);
      title.textContent = stage.title;
      description.textContent = stage.description;
      drawing.className = 'ch-drawing ch-' + stage.scene;
      drawing.innerHTML = stage.drawing;
      position();
    }

    function setAuto(enabled) {
      clearInterval(timer);
      timer = enabled && !motion.matches ? setInterval(() => render((step + 1) % stages.length), cycle) : 0;
      auto.hidden = motion.matches;
      auto.textContent = timer ? 'Ⅱ 멈춰요' : '▶ 자동';
    }

    function open(at) {
      anchor = at;
      triggers.forEach(trigger => trigger.setAttribute('aria-expanded', String(trigger === at)));
      if (!dialog.hidden) {
        position();
        return;
      }
      dialog.hidden = false;
      render(0);
      setAuto(true);
    }

    function close(restore) {
      if (dialog.hidden) return;
      dialog.hidden = true;
      setAuto(false);
      triggers.forEach(trigger => trigger.setAttribute('aria-expanded', 'false'));
      if (restore) {
        restoringFocus = true;
        (anchor.getClientRects().length ? anchor : link).focus({ preventScroll: true });
        restoringFocus = false;
      }
    }

    function select(index) {
      setAuto(false);
      render(index);
      tabs[index].focus({ preventScroll: true });
    }

    for (const trigger of triggers) {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', dialog.id);
      trigger.setAttribute('aria-expanded', 'false');
      trigger.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && !dialog.contains(document.activeElement)) open(trigger);
      });
      trigger.addEventListener('focus', () => {
        if (!restoringFocus) open(trigger);
      });
      trigger.addEventListener('click', event => {
        open(trigger);
        if (event.detail === 0) select(step);
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('focus', () => setAuto(false));
      tab.addEventListener('click', () => select(index));
    });
    dialog.querySelector('.ch-tabs').addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (step + 1) % stages.length; break;
        case 'ArrowLeft': next = (step + stages.length - 1) % stages.length; break;
        case 'Home': next = 0; break;
        case 'End': next = stages.length - 1; break;
        default: return;
      }
      event.preventDefault();
      select(next);
    });
    auto.addEventListener('click', () => {
      if (!timer) render(step);
      setAuto(!timer);
    });
    dialog.querySelector('.ch-close').addEventListener('click', () => close(true));

    function closeFromOutside(event) {
      if (!dialog.contains(event.target) && !triggers.some(trigger => trigger.contains(event.target))) close(false);
    }
    // 터치에서는 단추가 포커스를 받은 뒤 팝오버가 뜨면 click의 대상이 달라질 수 있어요.
    document.addEventListener('pointerdown', closeFromOutside, true);
    document.addEventListener('click', event => {
      if (event.detail === 0) closeFromOutside(event);
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || dialog.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      close(dialog.contains(document.activeElement));
    }, true);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    motion.addEventListener('change', () => {
      if (!dialog.hidden) {
        setAuto(false);
        position();
      }
    });

    window.ConnectHelp = {
      show(at = connect) {
        if (failureShown) return;
        failureShown = true;
        if (dialog.hidden) open(at);
      },
      connected() {
        failureShown = false;
        close(dialog.contains(document.activeElement));
      }
    };
  }

  if (document.readyState === 'loading' || !byId('cnBtn')) {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
