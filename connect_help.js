/* 마이크로비트 USB 연결 도움말 */
(() => {
  'use strict';

  const site = 'jeongsukim87.github.io';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byId = id => document.getElementById(id);
  const svg = content => `<svg viewBox="0 0 310 250" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const cursor = '<path class="ch-cursor" d="M0 0v18l4.4-4 3.7 6.4 3-1.8-3.6-6.1 6-.7Z" fill="#fff" stroke="#202124" stroke-width="1.4" stroke-linejoin="round"/>';
  const toolbar = `
    <rect width="310" height="40" fill="#fff"/>
    <path d="M0 39.5h310" stroke="#e0e4ec"/>
    <rect x="81" y="6" width="224" height="28" rx="14" fill="#eef1f8"/>
    <circle class="ch-refresh-hit" cx="66" cy="20" r="12" fill="#d5dce9" opacity="0"/>
    <circle class="ch-tune-hit" cx="97" cy="20" r="11" fill="#d5dce9" opacity="0"/>
    <g class="ch-chrome-icon">
      <path d="M22 20H11m5-5-5 5 5 5"/>
      <path d="M35 20h11m-5-5 5 5-5 5" stroke="#9aa0a6"/>
      <path class="ch-refresh-arrow" d="M72 19a6 6 0 1 0-.8 4m1-9v5h-5"/>
      <path d="M91 17h12m-12 6h12"/>
      <circle cx="95" cy="17" r="1.6" fill="#eef1f8"/>
      <circle cx="99" cy="23" r="1.6" fill="#eef1f8"/>
    </g>
    <text class="ch-address" x="107" y="24.5">${site}<tspan fill="#5f6368">/4legRobot/</tspan></text>`;
  const leds = Array.from({ length: 25 }, (_, i) => {
    const x = i % 5, y = Math.floor(i / 5);
    return `<rect x="${198 + x * 4.5}" y="${68 + y * 4.5}" width="2.8" height="2.8" rx=".6" fill="${y === 2 || x === 2 ? '#ff867c' : '#634454'}"/>`;
  }).join('');

  const stages = [
    {
      title: '크롬에서 USB 권한 재설정',
      description: '주소창 왼쪽 아이콘 → USB 항목의 «권한 재설정»(또는 ✕)을 눌러요',
      scene: 'reset',
      duration: 6200,
      drawing: svg(`
        ${toolbar}
        <g class="ch-site-menu">
          <rect class="ch-window ch-site-card" x="9" y="39" width="292" height="202" rx="12"/>
          <text class="ch-window-title" x="24" y="62">${site}</text>
          <g class="ch-chrome-icon">
            <path d="m277 53 8 8m0-8-8 8"/>
            <rect x="22" y="84" width="12" height="9" rx="2"/>
            <path d="M24 84v-2a4 4 0 0 1 8 0v2m246-1 4 4-4 4"/>
          </g>
          <text x="44" y="92">이 연결은 안전합니다.</text>
          <path d="M10 105.5h290" stroke="#e0e4ec"/>
          <g class="ch-usb-device">
            <g class="ch-chrome-icon">
              <path d="M28 141v-21m-2 2 2-3 2 3m-2 14-5-5v-3m5 6 5-5v-4M277 126l8 8m0-8-8 8"/>
              <circle cx="28" cy="141" r="1.7" fill="#fff"/>
              <circle cx="23" cy="127" r="1.5" fill="#fff"/>
              <rect x="31.5" y="123" width="3" height="3" fill="#fff"/>
            </g>
            <text x="44" y="128" font-weight="700">BBC micro:bit CMSIS-DAP</text>
            <text x="44" y="145" fill="#5f6368">USB 기기</text>
          </g>
          <g class="ch-reset-actions">
            <rect class="ch-reset-button" x="43" y="154" width="100" height="26" rx="13" fill="#fff" stroke="#8ab4f8"/>
            <text x="93" y="172" text-anchor="middle" fill="#0b57d0">권한 재설정</text>
          </g>
          <g class="ch-permission-ask">
            <rect x="43" y="142" width="132" height="22" rx="11" fill="#e8f0fe"/>
            <text x="109" y="157" text-anchor="middle" fill="#174ea6">권한을 다시 물어봐요</text>
          </g>
          <g class="ch-site-footer">
            <path d="M10 187.5h290" stroke="#e0e4ec"/>
            <g class="ch-chrome-icon">
              <path d="M34 201a6 6 0 1 1-6-6 3 3 0 0 0 6 6Zm-8 0h.1m3 3h.1m249-7 4 4-4 4"/>
              <path d="M34 222v8H22v-11h8m0 0h5v5m0-5-7 7m251-7h6v6m0-6-8 8"/>
            </g>
            <text x="44" y="206">쿠키 및 사이트 데이터</text>
            <text x="44" y="230">사이트 설정</text>
          </g>
        </g>
        ${cursor}`)
    },
    {
      title: '새로고침',
      description: 'F5 키 또는 주소창 옆 ⟳로 새로고침해요',
      scene: 'refresh',
      duration: 4000,
      drawing: svg(`
        ${toolbar}
        <path d="M66 43v76h135" fill="none" stroke="#a9b6ca" stroke-dasharray="3 4"/>
        <g transform="translate(0 38)">
          <rect x="201" y="61" width="56" height="49" rx="9" fill="#dce3ef" stroke="#a9b6ca"/>
          <g class="ch-f5">
            <rect x="201" y="57" width="56" height="48" rx="9" fill="#fff" stroke="#a9b6ca"/>
            <text x="229" y="88" text-anchor="middle" font-size="22" font-weight="700" fill="#174ea6">F5</text>
          </g>
        </g>
        ${cursor}`)
    },
    {
      title: '마이크로비트 뺐다 다시 꽂기',
      description: 'USB 선을 뺐다가 3초 뒤 다시 꽂아요',
      scene: 'usb',
      duration: 4000,
      drawing: svg(`
        <g transform="translate(-4 59)">
          <rect x="65" y="9" width="176" height="31" rx="5" fill="#c8d1e1" stroke="#8796af"/>
          <rect x="73" y="15" width="160" height="20" rx="2" fill="#fff"/>
          <path d="m65 37-16 5v6h204v-6l-12-5Z" fill="#e2e7f0" stroke="#8796af"/>
          <rect x="183" y="42" width="18" height="5" rx="1.5" fill="#48546b"/>
          <g class="ch-wait">
            <text x="105" y="88" text-anchor="middle" fill="#174ea6" font-weight="700">3초</text>
            <rect x="73" y="97" width="64" height="4" rx="2" fill="#dce3ef"/>
            <rect class="ch-wait-bar" x="73" y="97" width="64" height="4" rx="2" fill="#1a73e8"/>
          </g>
          <g class="ch-board">
            <path d="M192 49c0 24 76-3 76 40 0 21-21 27-56 22" fill="none" stroke="#5f6e86" stroke-width="3"/>
            <rect x="188" y="45" width="8" height="5" rx="1" fill="#aab7cb"/>
            <rect x="186" y="49" width="12" height="7" rx="2" fill="#1a73e8"/>
            <rect x="167" y="59" width="83" height="45" rx="7" fill="#2c3444" stroke="#687b98"/>
            <path d="M170 99h77" stroke="#c89a53" stroke-width="4" stroke-dasharray="4 2"/>
            <rect x="202" y="102" width="14" height="6" rx="1" fill="#a4b2ca"/>
            <path d="M204 107h10" stroke="#16243b" stroke-width="2"/>
            <rect x="205" y="108" width="11" height="6" rx="2" fill="#1a73e8"/>
            <circle cx="181" cy="79" r="8" fill="#48546b"/>
            <circle cx="236" cy="79" r="8" fill="#48546b"/>
            <text x="181" y="84" text-anchor="middle" fill="#fff">A</text>
            <text x="236" y="84" text-anchor="middle" fill="#fff">B</text>
            ${leds}
            <circle class="ch-board-led" cx="243" cy="65" r="2.8" fill="#ffd166"/>
          </g>
        </g>`)
    },
    {
      title: '다시 페어링(연결)',
      description: '앱에서 «연결» → 목록에서 micro:bit를 골라 «연결»을 눌러요',
      scene: 'pair',
      duration: 5200,
      drawing: svg(`
        ${toolbar}
        <rect x="0" y="40" width="310" height="36" fill="#17213a"/>
        <rect class="ch-pair-start" x="15" y="45" width="75" height="26" rx="6" fill="#264468" stroke="#739fce"/>
        <text x="52" y="63" text-anchor="middle" fill="#eef3ff">연결</text>
        <text class="ch-pair-status" x="102" y="63" fill="#8de5aa" font-weight="700">● 연결됨</text>
        <g transform="translate(0 10)">
          <g class="ch-picker">
            <rect class="ch-window" x="9" y="72" width="292" height="155" rx="12"/>
            <text class="ch-window-title" x="23" y="97">${site}에서 다음<tspan x="23" dy="18">기기에 연결하려고 합니다</tspan></text>
            <rect x="23" y="127" width="264" height="42" rx="5" fill="#fff" stroke="#dadce0"/>
            <rect class="ch-device" x="26" y="131" width="258" height="34" rx="3" fill="#e8f0fe"/>
            <text x="35" y="153">BBC micro:bit CMSIS-DAP</text>
            <rect class="ch-confirm" x="159" y="184" width="60" height="29" rx="14.5" fill="#0b57d0"/>
            <text x="189" y="203" text-anchor="middle" fill="#fff">연결</text>
            <rect x="227" y="184" width="60" height="29" rx="14.5" fill="#fff" stroke="#747775"/>
            <text x="257" y="203" text-anchor="middle" fill="#0b57d0">취소</text>
          </g>
        </g>
        ${cursor}`)
    }
  ];

  const css = `
    #cnBox #cnGuideBtn.chGlow { outline: 2px solid #ffd166; outline-offset: 2px; }
    @media (prefers-reduced-motion: no-preference) {
      #cnBox #cnGuideBtn.chGlow {
        position: relative; z-index: 2;
        box-shadow: 0 0 0 3px #ffd16655, 0 0 14px 4px #ffd166aa;
        animation: chGlowPulse 1.2s ease-in-out infinite;
      }
    }
    @keyframes chGlowPulse {
      50% { box-shadow: 0 0 0 5px #ffd16633, 0 0 22px 8px #ffd166cc; outline-offset: 4px; }
    }
    #cnBox #cnGuideBtn[aria-expanded="true"] { border-color: #ffd166; }
    #connectHelp {
      position: fixed; z-index: 10010; box-sizing: border-box; overflow: auto;
      padding: 11px; background: #17213a; color: #eef3ff;
      border: 1px solid #59749d; border-radius: 12px; box-shadow: 0 7px 24px #0009;
      font: 14px/1.45 "Malgun Gothic", system-ui, sans-serif;
      overflow-wrap: anywhere;
    }
    #connectHelp[hidden], #connectHelp button[hidden] { display: none; }
    #connectHelp p, #connectHelp h2 { margin: 0; word-break: keep-all; }
    #connectHelp .ch-summary { margin-top: 8px; color: #b9c8e2; font-size: 13px; }
    #connectHelp .ch-controls, #connectHelp .ch-tabs {
      display: flex; align-items: center;
    }
    #connectHelp .ch-controls { justify-content: flex-end; gap: 6px; }
    #connectHelp .ch-tabs { justify-content: center; gap: 12px; margin: 4px 0 10px; }
    #connectHelp h2 { font-size: 16px; font-weight: 700; color: #ffd166; }
    #connectHelp .ch-drawing {
      margin: 6px 0 8px; overflow: hidden; background: #eef1f8; border-radius: 8px;
    }
    #connectHelp svg {
      display: block; width: 100%; height: auto; fill: #202124;
      font: 13px Arial, "Malgun Gothic", system-ui, sans-serif;
    }
    #connectHelp .ch-address { font-size: 12.5px; }
    #connectHelp .ch-window-title { font-size: 14px; font-weight: 700; }
    #connectHelp .ch-chrome-icon {
      fill: none; stroke: #5f6368; stroke-width: 1.5;
      stroke-linecap: round; stroke-linejoin: round;
    }
    #connectHelp .ch-window {
      fill: #fff; stroke: #d5dae3; filter: drop-shadow(0 2px 4px #3c40433b);
    }
    #connectHelp button {
      display: inline-grid; place-items: center; padding: 0 7px;
      border: 1px solid #59749d; border-radius: 6px; color: #eef3ff;
      background: transparent; font: inherit; cursor: pointer;
    }
    #connectHelp button:hover { border-color: #9cccff; }
    #connectHelp button:focus-visible {
      outline: 2px solid #9cccff; outline-offset: 2px;
    }
    #connectHelp [role="tab"] {
      box-sizing: border-box; width: 30px; height: 30px;
      padding: 0; border-radius: 50%; font-weight: 700;
    }
    #connectHelp [aria-selected="true"] {
      background: #ffd166; color: #162138; border-color: #ffd166; font-weight: 700;
    }
    #connectHelp .ch-controls button {
      box-sizing: border-box; height: 24px; min-height: 24px; font-size: 13px;
    }
    #connectHelp .ch-controls .ch-close { width: 24px; padding: 0; font-size: 16px; }
    #connectHelp .ch-cursor, #connectHelp .ch-permission-ask { opacity: 0; }

    @media (prefers-reduced-motion: no-preference) {
      #connectHelp .ch-reset .ch-cursor { animation: ch-reset-cursor var(--ch-cycle) linear infinite; }
      #connectHelp .ch-refresh .ch-cursor { animation: ch-refresh-cursor var(--ch-cycle) linear infinite; }
      #connectHelp .ch-pair .ch-cursor { animation: ch-pair-cursor var(--ch-cycle) linear infinite; }
      #connectHelp .ch-reset .ch-tune-hit { animation: ch-tune-hit var(--ch-cycle) linear infinite; }
      #connectHelp .ch-site-menu {
        transform-box: fill-box; animation: ch-site-menu var(--ch-cycle) ease-out infinite;
      }
      #connectHelp .ch-site-card { animation: ch-site-card var(--ch-cycle) ease-in-out infinite; }
      #connectHelp .ch-usb-device { animation: ch-usb-device var(--ch-cycle) linear infinite; }
      #connectHelp .ch-reset-actions { animation: ch-reset-actions var(--ch-cycle) ease-in-out infinite; }
      #connectHelp .ch-site-footer { animation: ch-site-footer var(--ch-cycle) ease-in-out infinite; }
      #connectHelp .ch-permission-ask { animation: ch-permission-ask var(--ch-cycle) linear infinite; }
      #connectHelp .ch-reset-button { animation: ch-reset-button var(--ch-cycle) linear infinite; }
      #connectHelp .ch-refresh .ch-refresh-hit { animation: ch-refresh-hit var(--ch-cycle) linear infinite; }
      #connectHelp .ch-refresh .ch-refresh-arrow {
        transform-origin: 66px 20px; animation: ch-refresh-arrow var(--ch-cycle) ease-out infinite;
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
      #connectHelp .ch-confirm { animation: ch-confirm var(--ch-cycle) linear infinite; }
      #connectHelp .ch-pair-status { animation: ch-status var(--ch-cycle) ease-out infinite; }
    }
    @keyframes ch-reset-cursor {
      0% { transform: translate(151px, 32px); opacity: 1; }
      12%, 24% { transform: translate(97px, 20px); }
      16% { transform: translate(97px, 20px) scale(.82); }
      40% { transform: translate(131px, 95px); }
      54%, 66% { transform: translate(128px, 169px); }
      61% { transform: translate(128px, 169px) scale(.82); }
      74% { transform: translate(128px, 127px); opacity: 1; }
      82%, 100% { transform: translate(128px, 127px); opacity: 0; }
    }
    @keyframes ch-tune-hit {
      0%, 12% { opacity: 0; }
      16%, 100% { opacity: 1; }
    }
    @keyframes ch-site-menu {
      0%, 16% { opacity: 0; clip-path: inset(-10px -10px 100%); }
      28%, 100% { opacity: 1; clip-path: inset(-10px); }
    }
    @keyframes ch-site-card {
      0%, 65% { height: 202px; }
      75%, 100% { height: 182px; }
    }
    @keyframes ch-usb-device {
      0%, 62% { opacity: 1; transform: translateY(0); }
      68%, 100% { opacity: 0; transform: translateY(-6px); }
    }
    @keyframes ch-reset-actions {
      0%, 66% { transform: translateY(0); }
      75%, 100% { transform: translateY(-42px); }
    }
    @keyframes ch-site-footer {
      0%, 65% { transform: translateY(0); }
      75%, 100% { transform: translateY(-20px); }
    }
    @keyframes ch-permission-ask {
      0%, 74% { opacity: 0; }
      81%, 100% { opacity: 1; }
    }
    @keyframes ch-reset-button {
      0%, 57% { fill: #fff; stroke: #8ab4f8; }
      61% { fill: #c7d9fb; stroke: #1a73e8; }
      69%, 100% { fill: #e8f0fe; stroke: #65a0f5; }
    }
    @keyframes ch-refresh-cursor {
      0% { transform: translate(107px, 50px); opacity: 1; }
      16%, 36% { transform: translate(66px, 20px); }
      22% { transform: translate(66px, 20px) scale(.82); }
      61%, 91% { transform: translate(244px, 124px); opacity: 1; }
      70% { transform: translate(244px, 129px) scale(.82); }
      100% { transform: translate(244px, 124px); opacity: 0; }
    }
    @keyframes ch-refresh-hit {
      0%, 16%, 48%, 100% { opacity: 0; }
      22%, 32% { opacity: 1; }
    }
    @keyframes ch-refresh-arrow {
      0%, 22% { transform: rotate(0); }
      52%, 100% { transform: rotate(360deg); }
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
      0% { transform: translate(115px, 86px); opacity: 1; }
      13%, 25% { transform: translate(80px, 61px); }
      17% { transform: translate(80px, 61px) scale(.82); }
      41%, 49% { transform: translate(211px, 159px); }
      45% { transform: translate(211px, 159px) scale(.82); }
      62%, 74% { transform: translate(207px, 211px); opacity: 1; }
      69% { transform: translate(207px, 211px) scale(.82); }
      81%, 100% { transform: translate(207px, 211px); opacity: 0; }
    }
    @keyframes ch-pair-start {
      0%, 12%, 24%, 100% { fill: #264468; }
      17% { fill: #3a6b9a; }
    }
    @keyframes ch-picker {
      0%, 18% { opacity: 0; transform: translateY(-5px); }
      28%, 74% { opacity: 1; transform: translateY(0); }
      81%, 100% { opacity: 0; transform: translateY(-4px); }
    }
    @keyframes ch-device {
      0%, 43% { opacity: 0; }
      47%, 100% { opacity: 1; }
    }
    @keyframes ch-confirm {
      0%, 43% { fill: #747775; }
      47%, 64% { fill: #0b57d0; }
      69%, 75%, 100% { fill: #0842a0; }
    }
    @keyframes ch-status {
      0%, 74% { opacity: 0; }
      85%, 100% { opacity: 1; }
    }
  `;

  function init() {
    const guide = byId('cnGuideBtn');
    if (!guide) return;

    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);

    const dialog = document.createElement('div');
    dialog.id = 'connectHelp';
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-label', '마이크로비트 연결 문제 해결');
    dialog.innerHTML = `
      <div class="ch-controls">
        <button class="ch-auto" type="button"></button>
        <button class="ch-close" type="button" aria-label="연결 도움말 닫기">✕</button>
      </div>
      <div class="ch-tabs" role="tablist" aria-label="연결 문제 해결 단계">
        ${stages.map((stage, i) => `<button type="button" id="chTab${i + 1}" role="tab" aria-selected="false" aria-controls="chStage" aria-label="${i + 1}단계 ${stage.title}">${i + 1}</button>`).join('')}
      </div>
      <div id="chStage" role="tabpanel">
        <h2></h2>
        <div class="ch-drawing"></div>
        <p></p>
      </div>
      <p class="ch-summary">다른 탭이나 앱(MakeCode·Scratch)이 마이크로비트를 쓰고 있으면 연결이 막힐 수 있어요.</p>`;
    guide.after(dialog);

    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    const panel = dialog.querySelector('[role="tabpanel"]');
    const title = panel.querySelector('h2');
    const drawing = panel.querySelector('.ch-drawing');
    const description = panel.querySelector('p');
    const auto = dialog.querySelector('.ch-auto');
    const viewport = window.visualViewport;
    let step = 0, timer = 0;
    let hoverTimer = 0, glowTimer = 0, glowCount = 0;

    function position() {
      if (dialog.hidden) return;
      const margin = 8, gap = 6;
      const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
      const width = viewport?.width || document.documentElement.clientWidth;
      const height = viewport?.height || document.documentElement.clientHeight;
      dialog.style.width = `${Math.min(360, width - 2 * margin)}px`;
      dialog.style.maxHeight = `${height - 2 * margin}px`;

      const rect = guide.getBoundingClientRect();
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
      title.textContent = `${index + 1}단계 · ${stage.title}`;
      description.textContent = stage.description;
      drawing.className = 'ch-drawing ch-' + stage.scene;
      drawing.style.setProperty('--ch-cycle', `${stage.duration}ms`);
      drawing.innerHTML = stage.drawing;
      position();
    }

    function setAuto(enabled) {
      clearTimeout(timer);
      timer = 0;
      if (enabled && !motion.matches) {
        timer = setTimeout(() => {
          render((step + 1) % stages.length);
          setAuto(true);
        }, stages[step].duration);
      }
      auto.hidden = motion.matches;
      auto.textContent = timer ? 'Ⅱ 멈춰요' : '▶ 자동';
    }

    function cancelHover() {
      clearTimeout(hoverTimer);
      hoverTimer = 0;
    }

    function clearGlow() {
      clearTimeout(glowTimer);
      glowTimer = 0;
      guide.classList.remove('chGlow');
    }

    function clearHint() {
      clearGlow();
      guide.removeAttribute('title');
    }

    function open() {
      cancelHover();
      if (!dialog.hidden) {
        position();
        return;
      }
      dialog.hidden = false;
      guide.setAttribute('aria-expanded', 'true');
      render(0);
      setAuto(true);
    }

    function close(restore) {
      if (dialog.hidden) return;
      dialog.hidden = true;
      setAuto(false);
      guide.setAttribute('aria-expanded', 'false');
      if (restore) guide.focus({ preventScroll: true });
    }

    function select(index) {
      setAuto(false);
      render(index);
      tabs[index].focus({ preventScroll: true });
    }

    guide.setAttribute('aria-haspopup', 'dialog');
    guide.setAttribute('aria-controls', dialog.id);
    guide.setAttribute('aria-expanded', 'false');
    guide.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && dialog.hidden && !hoverTimer) {
        hoverTimer = setTimeout(open, 4000);
      }
    });
    guide.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') cancelHover();
    });
    guide.addEventListener('click', event => {
      clearHint();
      open();
      if (event.detail === 0) select(step);
    });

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
      if (!dialog.contains(event.target) && !guide.contains(event.target)) close(false);
    }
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
      hint() {
        guide.title = '연결이 안 되나요? 눌러 보세요';
        if (glowTimer || glowCount >= 3) return;
        glowCount++;
        guide.classList.add('chGlow');
        glowTimer = setTimeout(clearGlow, 20000);
      },
      connected() {
        clearHint();
        glowCount = 0;
        close(dialog.contains(document.activeElement));
      }
    };
  }

  if (document.readyState === 'loading' || !byId('cnGuideBtn')) {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
