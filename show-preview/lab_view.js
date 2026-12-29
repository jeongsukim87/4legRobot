/* 🔬 실험 탭 화면 — 궁금한 것 고르기 → 내 생각 → 해 보기 → 알아낸 것.
   계산은 show-preview.html 의 과학 실험실(LAB·PH)과 부하 분석(LD)이 하고, 여기서는 «보여 주는 일»만 한다. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), pic = n => window.HowStrip ? HowStrip.pic(n) : '';
  const has = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 > 0 : /[lmnr013678]$/i.test(w); };
  const jo = (w, a, b) => w + (has(w) ? a : b);

  /* ---------- 궁금한 것 ---------- */
  const ASK = [
    ['com', 'lift', '다리를 들면<br>넘어질까?'], ['cargo', 'cargo', '짐은 어디에<br>실어야 할까?'],
    ['grav', 'moon', '달에서는<br>힘이 덜 들까?'], ['mu', 'ice', '얼음 위도<br>걸을 수 있을까?'],
    ['slope', 'hill', '비탈 몇 도에서<br>미끄러질까?'], ['wind', 'wind', '바람에<br>안 밀리려면?'],
    ['torque', 'spread', '다리를 벌리면<br>더 힘들까?'], ['tip', 'foot', '발끝을<br>바꾸면?'],
    ['mass', 'heavy', '몸이<br>무거워지면?'], ['motor', 'motor', '센 모터를<br>달면?'],
    ['speed', 'fast', '빨리 움직이면<br>더 힘들까?'], ['energy', 'battery', '배터리는<br>얼마나 갈까?']
  ];
  const FIRST = 6;
  /* q 물음 · c 고를 답 · r 답마다 뜻(늘었다·같다·줄었다). 맞았는지는 정해 두지 않고 real() 이 실제로 잰 값으로 가린다 */
  const GUESS = {
    com: { q: '어느 쪽 다리를 들면 더 잘 넘어질까요?', c: ['왼쪽', '오른쪽', '똑같아요'] },
    cargo: { q: '앞다리를 들려면 짐을 어디에 실을까요?', c: ['앞쪽', '가운데', '뒤쪽'] },
    grav: { q: '달에서는 힘이 얼마나 들까요?', c: ['훨씬 덜 들어요', '똑같아요', '더 들어요'], r: ['down', 'same', 'up'] },
    mu: { q: '책상보다 얼음 위에서 더 멀리 갈까요?', c: ['더 멀리 가요', '똑같아요', '덜 가요'], r: ['up', 'same', 'down'] },
    slope: { q: '책상을 기울이면 몇 도쯤에서 미끄러질까요?', c: ['5°', '15°', '30°'] },
    wind: { q: '바람을 버틸 때 도움이 가장 적은 것은 뭘까요?', c: ['다리 벌리기', '짐 싣기', '거친 바닥'] },
    torque: { q: '다리를 넓게 벌리면 힘이 어떻게 될까요?', c: ['덜 들어요', '똑같아요', '더 들어요'], r: ['down', 'same', 'up'] },
    tip: { q: '발판만 넓히면 더 멀리 갈까요?', c: ['더 멀리 가요', '거의 똑같아요'], r: ['up', 'same'] },
    mass: { q: '몸무게가 2배가 되면 힘이 더 들까요?', c: ['똑같아요', '더 들어요'], r: ['same', 'up'] },
    motor: { q: '센 모터로 바꾸면 어떻게 될까요?', c: ['힘에 여유가 생겨요', '똑같아요'], r: ['down', 'same'] },
    speed: { q: '빨리 움직이면 힘이 어떻게 될까요?', c: ['덜 들어요', '똑같아요', '더 들어요'], r: ['down', 'same', 'up'] },
    energy: { q: '쉬지 않고 움직이면 배터리가 얼마나 갈까요?', c: ['10분쯤', '2시간쯤', '하루 종일'] }
  };
  const GOAL = {
    cargo: '앞왼쪽 다리를 들어도 안 넘어지는 짐 자리를 찾아요', grav: '달나라 배달부! 모터 힘 50% 안에서 가장 무거운 짐을 날라요',
    slope: '비탈길 탐험대! 바닥을 바꿔 더 가파른 비탈에서 버텨요', wind: '태풍(17 m/s)에도 안 밀리는 로봇을 만들어요'
  };
  const BASE = { grav: '지구', mu: '책상', tip: '기본 발끝', mass: '무게 ×1', motor: 'MG90S', speed: '보통', wind: '그대로', torque: '벌리기 0%' };      // 견줄 때 기준
  const FOCUS = { grav: '달', mu: '얼음', tip: '넓은 발판', mass: '무게 ×2', motor: 'MG996R', speed: '아주 빠르게', wind: '다리 벌리기', torque: '벌리기 100%' };      // «내 생각» 에서 물어본 것
  /* 견줄 값: 무엇을 막대로 그릴까 */
  const load = { name: '가장 힘든 모터가 쓴 힘 (낼 수 있는 힘의 몇 %)', unit: '%', get: r => r.load, max: 100, color: v => ldPctColor(v), less: '힘이 덜 들어요', up: '힘이 더 들어요', down: '힘이 덜 들어요' };
  const go = { name: '앞으로 간 거리', unit: 'mm', get: r => Math.max(0, r.fwd), more: '더 멀리 가요', up: '더 멀리 가요', down: '덜 가요' };
  const METRIC = {
    torque: load, grav: load, mass: load, motor: { ...load, less: '힘에 여유가 있어요', down: '힘에 여유가 있어요' }, speed: load, mu: go, tip: go,
    slope: { name: '미끄러진 거리', unit: 'mm', get: r => r.slide == null ? null : Math.abs(r.slide), color: v => v > 15 ? '#d93a2b' : '#2f8a58' },
    wind: { name: '버틴 바람', unit: 'm/s', get: r => r.v, more: '더 센 바람을 버텨요', up: '더 센 바람을 버텨요', down: '더 약한 바람에 밀려요' },
    energy: { name: '배터리로 움직이는 시간', unit: '분', get: r => r.en && r.en.avgA > 0 ? 1800 / (r.en.avgA * 1000) * 60 : null, more: '더 오래 가요' }
  };
  const muName = () => LAB_MU.find(a => Math.abs(PH.mu - a[1]) < 1e-6)?.[0] || '미끄럼 ' + PH.mu;
  const cargoName = () => PH.cargo.m ? '짐 ' + PH.cargo.m + 'g' : '';
  function tag(e) {
    const up = LAB.lifts.map((p, i) => p >= 50 ? LAB_LEGS[i][0] : '').filter(Boolean);
    return ({
      com: () => up.length ? up.join('·') + ' 들기' : '네 발로 서기', cargo: () => PH.cargo.m ? PH.cargo.m + 'g ' + labPosTxt(PH.cargo.x, PH.cargo.y).replaceAll('mm', '') : '짐 없음',
      torque: () => '벌리기 ' + LAB.pose + '%', grav: () => [LAB.gName, cargoName()].filter(Boolean).join(' · '), mu: muName, tip: () => LAB_TIPS.find(t => t[0] === LAB.tip)[1],
      mass: () => '무게 ×' + PH.massK, motor: () => LAB.motor, speed: () => LAB_DELAYS.find(d => d[0] === LAB.delay)?.[1] || LAB.delay + 'ms',
      slope: () => LAB.slope + '° 걷기', energy: () => labShort(labCodeName(LAB.codeBy.energy)),
      wind: () => [PH.mu !== .3 && muName(), LAB.pose > 0 && '다리 벌리기', cargoName()].filter(Boolean).join(' · ') || '그대로'
    })[e]();
  }

  /* ---------- 오른쪽 실험 창 ---------- */
  const rowsOf = e => LAB.rows.filter(r => r.exp === e);
  function bars(e, rows) {
    const M = METRIC[e], shown = rows.filter(r => M.get(r) != null && isFinite(M.get(r))).slice(-8); if (!shown.length) return '';
    const top = M.max || Math.max(1, ...shown.map(M.get));
    return '<div class="lvUnit">' + M.name + '</div>' + shown.map(r => { const v = M.get(r); return '<div class="lvBar"><b>' + (r.tag || '') + '</b><span><i style="width:' + Math.max(2, Math.min(100, v / top * 100)).toFixed(0) + '%;background:' + (M.color ? M.color(v) : '#4c82f0') + '"></i></span><em>' + (r.end === '넘어짐' ? '🚩 ' : '') + Math.round(v) + M.unit + '</em></div>'; }).join('') + (shown.some(r => r.end === '넘어짐') ? '<div class="lvUnit">🚩 넘어졌어요</div>' : '');
  }
  const topic = t => '«' + t + '»' + (has(t) ? '은' : '는'), pair = (x, y, M) => ' (' + Math.round(x) + M.unit + ' ↔ ' + Math.round(y) + M.unit + ')';
  const near = (x, y) => Math.abs(x - y) < Math.max(2, Math.max(x, y) * .06);
  /* 실제로 잰 결과가 고를 답의 몇 번째인가. 견줄 기록이 모자라면 null, 고를 답에 없는 결과면 -1 */
  function real(e, rows) {
    const M = METRIC[e], last = t => rows.findLast(r => r.tag === t), val = r => { const v = r && M ? M.get(r) : null; return v != null && isFinite(v) ? v : null; };
    const nearest = (v, list) => list.reduce((b, x, i) => Math.abs(x - v) < Math.abs(list[b] - v) ? i : b, 0);
    if (e === 'com') {
      const n = LAB_LEGS.map(l => last(l[0] + ' 들기')); if (n.some(r => !r)) return null;
      const bad = w => n.filter((r, i) => LAB_LEGS[i][0].endsWith(w) && !r.ok).length, l = bad('왼쪽'), r = bad('오른쪽'); return l > r ? 0 : r > l ? 1 : 2;
    }
    if (e === 'cargo') {
      const front = r => r.legs[0] + r.legs[1], base = rows.find(r => !r.m), tried = rows.filter(r => r.m); if (!base || !tried.length) return null;
      const best = Math.max(...tried.map(front)); if (best <= front(base)) return null;
      const spots = [...new Set(tried.filter(r => front(r) === best).map(r => r.x < 0 ? 0 : r.x > 0 ? 2 : 1))]; return spots.length === 1 ? spots[0] : null;
    }
    if (e === 'slope') { const k = rows.find(r => r.slide != null && Math.abs(r.slide) > 15); if (k && !k.plain) return null; return k ? nearest(parseFloat(k.tag), [5, 15, 30]) : null; }
    if (e === 'wind') { const v = ['그대로', '다리 벌리기', '짐 200g', '고무 매트'].map(t => val(last(t))); if (v.includes(null)) return null; const up = v.slice(1).map(x => x - v[0]); return up.indexOf(Math.min(...up)); }
    if (e === 'energy') { const v = val(rows.at(-1)); return v ? nearest(Math.log(v), [10, 120, 1440].map(Math.log)) : null; }
    const x = val(last(FOCUS[e])), y = val(last(BASE[e])); if (x == null || y == null) return null;
    return GUESS[e].r.indexOf(near(x, y) ? 'same' : x > y ? 'up' : 'down');
  }
  function find(e, rows) {
    if (e === 'com') { const bad = rows.filter(r => !r.ok), good = rows.filter(r => r.ok); return bad.length && good.length ? '무게중심 ●이 발 사이 모양 밖으로 나가면 넘어져요.' : ''; }
    if (e === 'cargo') {
      const b = rows.find(r => r.tag === '짐 없음') || rows[0], l = rows.at(-1); if (rows.length < 2 || b === l) return '';
      const diff = (x, y) => LAB_LEGS.filter((_, i) => x.legs[i] && !y.legs[i]).map(a => a[0]).join('·'), gain = diff(l, b), lost = diff(b, l);
      return gain ? '이제 ' + gain + ' 다리를 들 수 있어요!' + (lost ? ' 대신 ' + lost + ' 다리를 들면 넘어져요.' : '') : lost ? lost + ' 다리를 들면 넘어지게 됐어요.' : '아직 그대로예요. 짐을 더 무겁게, 더 멀리 옮겨 봐요.';
    }
    if (e === 'slope') { const s = rows.filter(r => r.slide != null), k = s.find(r => Math.abs(r.slide) > 15); const on = s[0]?.on ? s[0].on + '에서는 ' : ''; return k ? on + k.tag + '부터 미끄러졌어요.' : s.length > 3 ? on + '끝까지 안 미끄러졌어요!' : ''; }
    const M = METRIC[e], a = rows.filter(r => M.get(r) != null && isFinite(M.get(r)));
    const F = a.findLast(r => r.tag === FOCUS[e]), B = a.findLast(r => r.tag === BASE[e]);
    if (F && B && F !== B) { const x = M.get(F), y = M.get(B), n = pair(x, y, M); return topic(F.tag) + ' ' + (near(x, y) ? '«' + B.tag + '»' + (has(B.tag) ? '과' : '와') + ' 거의 같아요.' : '«' + B.tag + '»보다 ' + (x > y ? M.up : M.down) + '.') + n; }      // 물어본 것에 바로 답한다
    const sorted = a.slice(-8).sort((x, y) => M.get(x) - M.get(y));
    if (sorted.length < 2 || sorted[0].tag === sorted.at(-1).tag) return '';
    const lo = sorted[0], hi = sorted.at(-1), best = M.less ? lo : hi, base = sorted.find(r => r.tag === BASE[e]), other = base && base !== best ? base : M.less ? hi : lo;
    if (near(M.get(hi), M.get(lo))) return '바꿔도 거의 똑같았어요.';
    return topic(best.tag) + ' «' + other.tag + '»보다 ' + (M.less || M.more) + '.' + pair(M.get(best), M.get(other), M);
  }
  function found(e) {
    const rows = rowsOf(e), g = GUESS[e], mine = LAB.guess?.[e], say = find(e, rows);
    let h = '';
    if (e === 'com') h = rows.slice(-8).map(r => '<div class="lvBar two"><b>' + r.tag + '</b><em class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '✅ 서 있어요' : '❌ 넘어져요') + '</em></div>').join('');
    else if (e === 'cargo') h = (rows.length ? '<div class="lvUnit">앞왼쪽 · 앞오른쪽 · 뒤왼쪽 · 뒤오른쪽</div>' : '') + rows.slice(-6).map(r => '<div class="lvBar two"><b>' + r.tag + '</b><em>' + r.legs.map((o, i) => '<span title="' + LAB_LEGS[i][0] + '">' + (o ? '✅' : '❌') + '</span>').join(' ') + '</em></div>').join('');
    else { h = bars(e, rows); if (e === 'slope') { const w = rows.filter(r => r.slide == null); if (w.length) h += '<div class="lvUnit">비탈에서 걸은 거리 (위로 +)</div>' + w.slice(-4).map(r => '<div class="lvBar two"><b>' + r.tag + '</b><em>' + Math.round(r.fwd) + 'mm</em></div>').join(''); } }
    const fact = mine == null ? null : real(e, rows), done = fact != null;
    return '<section class="lvStep"><h4><i>3</i>알아낸 것' + (rows.length ? '<button type="button" class="labMini" onclick="LAB.rows=LAB.rows.filter(r=>r.exp!==LAB.exp);labRender()">지우기</button>' : '') + '</h4>'
      + (h || '<div class="lvEmpty">' + pic('compare') + '<span>해 보면 여기에<br>결과가 나란히 쌓여요</span></div>')
      + (say ? '<p class="lvSay">💡 ' + say + '</p>' : rows.length ? '<p class="lvHint">값을 바꿔 한 번 더 해 보면 견줄 수 있어요.</p>' : '')
      + (done ? '<p class="lvMine ' + (mine === fact ? 'ok' : '') + '">' + (mine === fact ? '👏 내 생각과 같았어요!' : '🔎 내 생각과 달랐어요. 새로 알아냈네요!') + '</p>' : '') + '</section>';
  }
  function page(e, ctl, run, busy) {
    const b = $('#labBox'), open = k => b.querySelector('.lvMore[data-k="' + k + '"][open]') ? ' open' : '', g = GUESS[e], mine = LAB.guess?.[e], card = ASK.find(a => a[0] === e);
    return '<div class="lvHead">' + pic(card[1]) + '<b>' + card[2].replace('<br>', ' ') + '</b><button type="button" class="labHeadReset" onclick="labReset()"' + busy + ' title="바꾼 값을 처음으로 되돌려요">↺ 처음 값</button><button type="button" class="lvX" onclick="labClose()" aria-label="창 닫기" title="닫기 (기록은 남아요)">✕</button></div>'
      + '<section class="lvStep"><h4><i>1</i>내 생각</h4><p class="lvQ">' + g.q + '</p><div class="lvPick">' + g.c.map((t, i) => '<button type="button" data-lab-focus="guess-' + e + i + '" class="' + (mine === i ? 'on' : '') + '" aria-pressed="' + (mine === i) + '" onclick="LabView.pick(' + i + ')">' + t + '</button>').join('') + '</div></section>'
      + '<section class="lvStep"><h4><i>2</i>해 보기</h4>' + ctl + run + (GOAL[e] ? '<p class="lvGoal">🎯 ' + GOAL[e] + '</p>' : '') + '</section>' + found(e)
      + '<details class="lvMore" data-k="why"' + open('why') + '><summary>💡 왜 그럴까? · 숫자로 보기</summary>' + why(e) + (e === 'mu' ? '<div class="labRow"><label>미끄럼 막는 정도 μ <input type="number" id="labMu" step="0.05" min="0.05" max="1.2" value="' + PH.mu + '" style="width:64px"></label> <span class="lbDim">클수록 덜 미끄러워요</span></div>' : '') + (e === 'cargo' ? '<div id="labPred" class="labPred"></div>' : '') + map(e) + '<div id="labLive" class="labLive"></div><div class="labNote">지금 조건: <span id="labCurrentSetting">' + labSettingText() + '</span></div><span id="labChg" class="labChgBox"></span></details>'
      + '<details class="lvMore" data-k="tb"' + open('tb') + '><summary>📋 표로 보기</summary>' + labTable() + '</details>';
  }
  const map = e => /^c/.test(e) ? '<canvas id="labMap" width="320" height="190"></canvas><div class="labKeys"><span><i style="--c:#fff" class="dot"></i>닿은 발</span><span><i style="--c:#7fe3ff"></i>무게중심이 간 길</span><span><i style="--c:#ef4444"></i>벗어난 길</span></div>' : '';
  function why(e) {
    const easy = labWhyLv() === 'easy';
    return '<div class="labWhyLv"><button type="button" class="' + (easy ? 'on' : '') + '" onclick="labSetWhyLv(\'easy\')">쉽게</button><button type="button" class="' + (easy ? '' : 'on') + '" onclick="labSetWhyLv(\'full\')">자세히</button></div><ul class="labWhy">' + (easy && LAB_EASY[e] ? LAB_EASY[e] : LAB_TXT[e][1]).map(t => '<li>' + t + '</li>').join('') + '</ul>';
  }
  function pick(i) { (LAB.guess ||= {})[LAB.exp] = i; labRender(); }

  /* 새 결과가 생기면 «알아낸 것» 이 보이게 창을 내린다 */
  function reveal() {
    const b = $('#labBox'), s = b?.querySelector('section:last-of-type'); if (!s) return; if (labPhone.matches) { s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const r = s.getBoundingClientRect(), B = b.getBoundingClientRect(), d = Math.min(r.bottom - B.bottom + 8, r.top - B.top - 8); if (d > 0) b.scrollBy({ top: d, behavior: 'smooth' });
  }
  /* 만든 동작이 없을 때: 막다른 안내 대신 갈 곳 두 곳 */
  function empty() {
    let el = $('#ldEmpty'); if (!el) { el = document.createElement('div'); el.id = 'ldEmpty'; $('#pLoad').after(el); }
    el.innerHTML = '<b>아직 만든 동작이 없어요</b><div><button type="button" class="pri">▶ 예제로 해 보기</button><button type="button">⌨ 동작 만들러 가기</button></div>'; const [ex, go] = el.querySelectorAll('button');
    ex.hidden = typeof exMine === 'function' && exMine(); ex.onclick = () => { showCode(labCode('일어나 만세')); if (typeof exMark === 'function') exMark(); el.remove(); $('#pLoad').click(); };
    go.onclick = () => { el.remove(); $('#modeTabs button[data-m="code"]').click(); }; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- 왼쪽: 궁금한 것 카드 ---------- */
  function ask() {
    const el = $('#labAsk'); if (!el) return;
    const card = a => '<button type="button" class="lvAsk" data-e="' + a[0] + '">' + pic(a[1]) + '<span>' + a[2] + '</span></button>';
    el.innerHTML = '<div class="lvAsks">' + ASK.slice(0, FIRST).map(card).join('') + '</div><details class="lvRest"><summary>실험 ' + (ASK.length - FIRST) + '개 <span class="m">더 보기</span><span class="l">접기</span></summary><div class="lvAsks">' + ASK.slice(FIRST).map(card).join('') + '</div></details>';
    el.onclick = async ev => { const b = ev.target.closest('.lvAsk'); if (!b) return; if (b.dataset.e === LAB.exp && LAB.open) { if (LAB.hide) labSetHide(false); else labClose(); return; }      // 열린 카드를 다시 누르면 닫힌다
      labSetExp(b.dataset.e); if (LAB.exp !== b.dataset.e) return; if (!LAB.open) await labOpen(); else { labSetHide(false); $('#labWrap').style.display = 'block'; } if (labPhone.matches) $('#labWrap').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  }
  function mark() { document.querySelectorAll('.lvAsk').forEach(b => { const on = LAB.open && b.dataset.e === LAB.exp; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }

  /* ---------- 3D 바닥에 그리는 발 사이 모양과 무게중심 · 바람 ---------- */
  const floorG = new THREE.Group(), windG = new THREE.Group(); floorG.visible = windG.visible = false; scene.add(floorG, windG);
  function wipe(g) { while (g.children.length) { const c = g.children[0]; g.remove(c); disposeTree(c); } }
  function floor(m, support, col) {
    if (!support) { floorG.visible = false; return; }
    wipe(floorG); floorG.visible = true; const z = PH.floor * 10 + 1.2, H = support.stF?.hull || [], c = new THREE.Color(col);
    if (H.length > 2) {
      const s = new THREE.Shape(H.map(p => new THREE.Vector2(p[0] * 10, p[1] * 10))), f = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false })); f.position.z = z; floorG.add(f);
      const pts = H.concat([H[0]]).map(p => new THREE.Vector3(p[0] * 10, p[1] * 10, z + .3)); floorG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c })));
    }
    const b = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); b.renderOrder = 998; b.position.set(m.cg.x * 10, m.cg.y * 10, z + 1); floorG.add(b);
    floorG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(m.cg.x * 10, m.cg.y * 10, z), new THREE.Vector3(m.cg.x * 10, m.cg.y * 10, m.cg.z * 10)]), new THREE.LineBasicMaterial({ color: c })));
  }
  /* 바람 힘(N) = ½ × 공기 밀도 × 저항 × 옆 넓이 × 속도² — 옆 넓이 약 120cm² 로 어림 */
  const windN = v => .5 * 1.2 * 1.1 * .012 * v * v;
  const windName = v => v < 1 ? '바람 없음' : v < 6 ? '산들바람' : v < 11 ? '나뭇가지가 흔들려요' : v < 17 ? '우산이 뒤집혀요' : v < 33 ? '태풍' : '아주 센 태풍';
  let windRaf = 0, blow0 = null;      /* blow0: 이번 바람의 {처음 자리, 끝났는지} */
  const GONE = 350;      /* 이만큼(mm) 밀리면 «휙!» 하고 멈춘 뒤 제자리로 — 두면 3 m 밖 바닥 끝에서 떨어졌다 (2026-12-25) */
  const windSay = document.createElement('div'); windSay.id = 'windSay'; windSay.hidden = true; $('#main').append(windSay);
  function windStop() { cancelAnimationFrame(windRaf); PH.slow = 1; windG.visible = false; windSay.hidden = true; blow0 = null; wipe(windG); }
  function blow() { labRebuild(); labCenter(); wind(LAB.wind); }
  function wind(v) {
    const on = v >= 1 && LAB.open && LAB.exp === 'wind';
    windStop(); PH.wind = on ? windN(v) * 1e5 : 0; if (v < 1 && PH.on && PH.start && LAB.open && LAB.exp === 'wind' && !LAB.busy) { const p = PH.body.rb.translation(); if (Math.hypot(p.x - PH.start.x, p.y - PH.start.y) * 10 > 30) { labRebuild(); labCenter(); } }      /* 바람을 끄면 제자리로 */
    if (!on) return;
    if (PH.on && PH.start && !LAB.busy) { const p = PH.body.rb.translation(); if (Math.hypot(p.x - PH.start.x, p.y - PH.start.y) * 10 > 30) { labRebuild(); labCenter(); } }      /* 밀려난 채로 바람을 바꾸면 처음 자리부터 다시 */
    const long = 26 + v * 3, streak = new THREE.BoxGeometry(1.5, long, 1.5);
    for (let i = 0; i < 22; i++) { const l = new THREE.Mesh(streak, new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .2 + i % 3 * .2, depthWrite: false })); l.userData = { x: (i % 6 - 2.5) * 52, z: 14 + (i * 37 % 120), y: i * 53 % 520 }; windG.add(l); }
    const home = new THREE.Mesh(new THREE.RingGeometry(96, 101, 48), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); home.userData.home = true; windG.add(home);
    windG.visible = true; let last = performance.now(), hold = 0;
    const f = now => {
      if (!windG.visible) return; windRaf = requestAnimationFrame(f); const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!PH.on || !PH.body || LAB.busy) { PH.slow = 1; windSay.hidden = true; return; }
      if (blow0?.start !== PH.start) { blow0 = { start: PH.start, gone: false }; PH.wind = windN(LAB.wind) * 1e5; PH.slow = 1; }      /* 바닥·짐을 바꿔 새로 섰으면 처음부터 */
      const p = PH.body.rb.translation(), s = PH.start, far = Math.hypot(p.x - s.x, p.y - s.y) * 10, z = PH.floor * 10, sp = PH.body.rb.linvel(), fast = Math.hypot(sp.x, sp.y) * 10;
      if (!blow0.gone) PH.slow = far > 12 ? Math.min(1, 260 / Math.max(1, fast)) : 1;      /* 휙 사라지지 않게, 빨리 밀릴수록 느린 화면으로 */
      if (far > GONE && !blow0.gone) { blow0.gone = true; hold = now + 1900; PH.slow = 0; PH.wind = 0; }
      if (blow0.gone && now > hold && !blow0.back) { labRebuild(); labCenter(); blow0 = { start: PH.start, gone: true, back: true }; PH.wind = 0; PH.slow = 1; windG.children.forEach(l => { l.visible = !!l.userData.home; }); return; }
      if (!blow0.back) windG.children.forEach(l => { l.visible = true; });
      windG.children.forEach(l => { const u = l.userData; if (u.home) { l.position.set(s.x * 10, s.y * 10, z + 1); return; } u.y = (u.y + dt * (90 + LAB.wind * 26)) % 520; l.position.set(p.x * 10 + u.x, p.y * 10 + u.y - 260, z + u.z); });
      const say = blow0.back ? '🌬 이 바람은 못 버텨요' : blow0.gone ? '💨 휙! 밀려났어요' : far > 12 ? '💨 ' + (far / 10).toFixed(0) + ' cm 밀렸어요' : '💪 버티고 있어요';
      if (windSay.textContent !== say) windSay.textContent = say; windSay.className = blow0.gone ? 'bad' : far > 12 ? 'slip' : 'good'; windSay.hidden = false;
      const c = $('#cv').getBoundingClientRect(), m = windSay.parentElement.getBoundingClientRect(), q = new THREE.Vector3(p.x * 10, p.y * 10, p.z * 10 + 95).project(camera);
      windSay.style.left = c.left - m.left + (q.x + 1) / 2 * c.width + 'px'; windSay.style.top = Math.max(70, c.top - m.top + (1 - q.y) / 2 * c.height) + 'px';
    };
    windRaf = requestAnimationFrame(f);
  }
  function hideMarks() { floorG.visible = false; wind(0); }

  /* ---------- 🩺 내 동작 점검: 힘을 로봇 몸에 바로 표시 ---------- */
  const rings = document.createElement('div'); rings.id = 'ldRings'; rings.hidden = true; $('#main').append(rings);
  let ringRaf = 0; const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion();
  function ringsOn(V) {
    rings.innerHTML = V.rows.map((r, k) => '<button type="button" data-k="' + k + '" title="' + r.part + '"><b></b><span>' + r.part + '</span></button>').join(''); rings.hidden = false;
    rings.onclick = e => { const b = e.target.closest('button'); if (b) choose(V.joint === +b.dataset.k ? null : +b.dataset.k); };
    cancelAnimationFrame(ringRaf); let last = 0;
    const f = now => {
      if (LD.view !== V || !shown()) { rings.hidden = true; return; } ringRaf = requestAnimationFrame(f);
      const off = !PH.on || !PH.joints || !!PH.seeking;      /* 값이 undefined 면 toggle 이 매번 뒤집어 깜박였다 (2026-12-25) */ rings.classList.toggle('off', off); if (off) return;
      const R = renderer.domElement, W = R.clientWidth, H = R.clientHeight, text = now - last > 200; if (text) last = now;
      const live = PH.run && !PH.paused && PH.run.code === V.code, val = k => live ? PH.joints[k].tqs / PHF : V.sel != null ? V.LV[V.sel][k] : V.peak[k];
      const clip = live && PH.clip?.run === PH.run, hs = k => clip ? V.LV[PH.clip.k][k] : live ? 0 : val(k); let hot = -1, hv = 0; for (let k = 0; k < 12; k++) if (hs(k) > hv) { hv = hs(k); hot = k; }      /* 움직이는 동안 이름표가 이리저리 튀지 않게 */
      PH.joints.forEach((J, k) => {
        const el = rings.children[k], a = J.jt.anchor1(), t = J.parent.translation(), q = J.parent.rotation(); if (!el) return;
        v3.set(a.x, a.y, a.z).applyQuaternion(q4.set(q.x, q.y, q.z, q.w)).add(t).multiplyScalar(10).project(camera);
        const p = val(k) / LD.stall * 100, sm = W < 560, s = sm ? 9 + Math.min(100, p) * .14 : 18 + Math.min(100, p) * .3; el.style.transform = 'translate(' + ((v3.x + 1) / 2 * W - s / 2).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * H - s / 2).toFixed(1) + 'px)';
        if (!text) return; el.style.width = el.style.height = s.toFixed(0) + 'px'; el.style.background = ldPctColor(p) + 'e0'; const n = Math.round(p); el.firstChild.textContent = n >= 12 && !sm ? n + '%' : '';
        el.classList.toggle('hot', k === hot && hv / LD.stall >= .12); el.classList.toggle('me', V.joint === k);
      });
    };
    ringRaf = requestAnimationFrame(f);
  }
  const shown = () => { const b = $('#pLoadBox'); return b && b.style.display !== 'none' && !b.classList.contains('ldHide') && /^(lab|code)$/.test(document.body.dataset.mode); };
  new MutationObserver(() => {
    if (rings.hidden && LD.view && shown()) ringsOn(LD.view);
  }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  function choose(k) { const V = LD.view; V.joint = k; drawBars(V); }
  function drawBars(V) {
    const el = $('#ldBars'), k = V.joint; if (!el) return;
    el.innerHTML = V.LV.map((v, i) => { const p = (k == null ? Math.max(...v) : v[k]) / LD.stall * 100; return '<button type="button" data-ln="' + i + '" class="' + (V.REF(i) ? 'dim ' : '') + (V.sel === i ? 'sel' : '') + '" title="' + (i + 1) + '번째 동작 · ' + Math.round(p) + '%' + ['', ' · 몸이 닿거나 두 발이 떠서 조심', ' · 넘어져요'][V.bad[i] || 0] + '"><i style="height:' + Math.max(3, Math.min(100, p)).toFixed(0) + '%;background:' + ldPctColor(p) + '"></i>' + (V.bad[i] && V.bad[i] !== V.bad[i - 1] ? '<em>' + (V.bad[i] > 1 ? '🚩' : '⚠') + '</em>' : '') + (V.step > 24 ? '<u>' + (i + 1) + '</u>' : '') + '</button>'; }).join('');
    $('#ldWho').innerHTML = k == null ? '가장 힘든 모터 기준' : '<b>' + V.rows[k].part + '</b>만 보는 중 <button type="button" id="ldAllJ">모두 보기</button>'; const b = $('#ldAllJ'); if (b) b.onclick = () => choose(null);
  }
  /* ctx: R, rows(이름·번호), LV(동작마다 12개 힘), REF(i)=참고값, bad(i)=넘어짐, heat·side = 예전 표 */
  function show(ctx) {
    const { R, LV, rows, REF, bad, heat, side } = ctx, box = $('#pLoadBox'), N = LV.length, wait = R.physState === 'run';
    let hk = 0, hi = 0, hv = -1; LV.forEach((v, i) => { if (!REF(i)) v.forEach((x, k) => { if (x > hv) { hv = x; hk = k; hi = i; } }); });
    const p = Math.round(hv / LD.stall * 100), part = rows[hk].part, fell = R.phys?.ok ? R.phys.fellAt : -1, level = p >= 95 ? ['🔴', '힘이 모자라요'] : p >= LD.limitPct ? ['🟠', '조금 무리예요'] : ['🟢', '아직 여유 있어요'];
    const say = wait ? '<span class="ldWait" style="--pg:' + (R.physPct || 0) + '%">⏳ 모든 동작의 힘을 재고 있어요 <span id="pLdProg">' + (R.physPct || 0) + '%</span></span>'
      : level[0] + ' <b>' + (hi + 1) + '번째 동작</b>에서 <b>' + jo(part, '이', '가') + '</b> 가장 힘들어요. 낼 수 있는 힘의 <b style="color:' + (p >= LD.limitPct ? '#ffb27a' : '#8ff0b0') + '">' + p + '%</b>를 써요 · ' + level[1] + (fell >= 0 ? ' · 🚩 <b>' + (fell + 1) + '번째</b>에서 넘어져요' : '');
    const cw = Math.max(9, Math.min(84, Math.floor((($('#main').clientWidth || 900) - 40) / N) - 2)), full = Math.round(Math.max(300, Math.min(innerHeight * .48, 440))), small = 186;
    box.innerHTML = '<div class="ldTop"><p class="ldSay">' + say + '</p><div class="ldBtns">' + (wait ? '' : '<button type="button" id="ldHot" class="pri">🔥 가장 힘든 순간 보기</button>') + (wait ? '' : '<button type="button" id="pLdPause">▶ 실행</button>') + (!wait && p >= LD.limitPct && document.body.dataset.mode === 'lab' ? '<button type="button" id="ldEase">🪶 힘 줄이기</button>' : '') + '' + (wait ? '' : '<button type="button" id="ldMoreB" aria-expanded="false">📋 표로 보기</button>') + '<button type="button" id="pLoadClose" aria-label="닫기" title="닫기">✕</button></div></div>'
      + '<div id="pLdScroll" class="ldStrip' + (wait ? ' wait' : '') + '"><div class="ldIn" style="--cw:' + cw + 'px;--lim:' + LD.limitPct + '%"><div id="ldBars"></div><div id="pLdHead" class="ldHead"></div></div></div>'
      + '<div class="ldFoot"><span id="ldWho"></span><b id="pLdNow"></b><button type="button" id="ldFix" hidden>🧩 이 동작 코드 고치기</button><span class="ldKey"><i style="background:#2f8a58"></i>여유<i style="background:#d3ab1f"></i>보통<i style="background:#e8772e"></i>무리<i style="background:#d93a2b"></i>힘 모자람 <span title="몸이 바닥에 닿거나 두 발이 한꺼번에 떠요">⚠ 조심</span> 🚩 넘어짐</span></div>'
      + '<div class="ldBody" hidden><div class="ldHeatPane">' + heat + '</div><div class="ldSide">' + side + '</div></div>';
    box.style.cssText = 'display:flex;flex-direction:column;position:absolute;left:0;right:0;bottom:0;height:' + small + 'px;z-index:23;background:#171c28;border-top:2px solid #3d5aa8;font-size:12px'; box.classList.remove('ldHide', 'tall'); box.classList.add('open'); ldDock(small);
    const old = LD.view, V = LD.view = { step: cw + 2, code: R.code, R, LV, rows, REF, bad, peak: rows.map((_, k) => Math.max(...LV.map((v, i) => REF(i) ? 0 : v[k]))), sel: null, joint: old?.code === R.code ? old.joint : null, hot: hi, lastK: -1 };
    drawBars(V); ringsOn(V);
    const more = $('#ldMoreB'); if (more) more.onclick = () => { const b = box.querySelector('.ldBody'), on = b.hidden; b.hidden = !on; box.classList.toggle('tall', on); more.setAttribute('aria-expanded', on); more.textContent = on ? '📋 표 접기' : '📋 표로 보기'; const h = on ? full : small; box.style.height = h + 'px'; ldDock(h); };
    if ($('#ldHot')) $('#ldHot').onclick = () => { V.hotSeen = true; box.querySelector('#ldBars [data-ln="' + hi + '"]')?.click(); };
    $('#ldFix').onclick = () => ldSelectLine(V.code, R.stepLn[V.sel]);
    if ($('#ldEase')) $('#ldEase').onclick = () => $('#pSafe').click();
  }
  /* 고른 동작을 천천히 한 번 보여 주고, 끝 자세에서 멈춘다 */
  async function replay(R, k, prog) {
    const wr = []; phSchedule(R.code, Number($('#pDelay')?.value) || 25).seq.forEach(x => { const r = wr[x.w] || (wr[x.w] = { t0: x.t0, t1: x.t1 }); r.t0 = Math.min(r.t0, x.t0); r.t1 = Math.max(r.t1, x.t1); });
    const from = k > 0 && wr[k].t0 - wr[k - 1].t0 < 1.2 ? k - 1 : k; await phSeek(R.code, from, R.phys?.snaps, prog);
    if (!PH.on || PH.seeking || PH.run?.code !== R.code) return; const V = LD.view; if (!V || V.R !== R || V.sel !== k) { ldHeadTick(); return; }
    const end = Math.min(wr[k].t1, wr[k].t0 + 2) - .02; PH.clip = { run: PH.run, k, end, sp: Math.max(.15, Math.min(1, (end - wr[from].t0) / 3)) }; V.lastK = -1; PH.paused = false;
  }
  function select(k) { const V = LD.view; if (!V) return; V.sel = k; const fx = $('#ldFix'); if (fx) fx.hidden = k == null; document.querySelectorAll('#ldBars button').forEach((b, i) => b.classList.toggle('sel', i === k)); if (k != null) document.querySelector('#ldBars [data-ln="' + k + '"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

  const st = document.createElement('style'); st.textContent = `
#windSay{position:absolute;z-index:20;transform:translate(-50%,-100%);padding:7px 14px;border-radius:20px;background:#12352a;border:1px solid #4fd19a;color:#d9ffec;font-size:16px;font-weight:700;white-space:nowrap;pointer-events:none}#windSay[hidden]{display:none}#windSay.slip{background:#3d2f10;border-color:#ffb84d;color:#ffe7bd}#windSay.bad{background:#47191b;border-color:#ff7a6b;color:#ffe0db;font-size:20px}
.lvNote{margin:2px 8px 7px;padding:5px 9px;border-radius:8px;background:#13233f;color:#a9c4f5;font-size:12px;line-height:1.4}
.lvAsks{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 8px}.lvAsk{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 4px 8px;border:1px solid #33425f;border-radius:10px;background:#101a30;color:#dbe5fb;font-size:12.5px;line-height:1.3;cursor:pointer;word-break:keep-all}
.lvAsk .hsPic{max-height:52px}.lvAsk:hover{border-color:#7fa4ff}.lvAsk.on{border-color:#7fa4ff!important;background:#22386b!important;color:#fff!important;box-shadow:0 0 0 1px #7fa4ff}.lvRest{margin:7px 0 0}.lvRest summary{padding:4px 10px;color:#9fb4e6;font-size:12.5px;cursor:pointer}.lvRest .lvAsks{margin-top:5px}
#labSec #pLoad{display:flex;align-items:center;gap:8px;width:calc(100% - 16px);margin:10px 8px 6px;padding:7px 10px;border:1px solid #c08a2a;border-radius:10px;background:#2a2410;color:#ffe0a3;font-size:13px;font-weight:700;line-height:1.35;text-align:left;cursor:pointer;word-break:keep-all}#labSec #pLoad:hover{background:#3a3114}#labSec #pLoad .hsPic{flex:0 0 76px;width:76px}#labSec #pLoad.busy{opacity:.75;cursor:default}#labSec #pLoad.busy small{font-size:0}#labSec #pLoad.busy small::after{content:'⏳ 재는 중이에요…';font-size:12px}#labSec #pLoad small{display:block;font-weight:400;color:#c9b06a;font-size:12px}
.lvRest:not([open])>summary .l,.lvRest[open]>summary .m{display:none}#main>#labWrap .lvHead{cursor:move;touch-action:none}#labBox .lvHead{display:flex;align-items:center;gap:8px;margin-bottom:6px}#labBox .lvHead .hsPic{flex:0 0 62px;width:62px}#labBox .lvHead b{flex:1;color:#ffd27a;font-size:15px;line-height:1.3;word-break:keep-all}#labBox .lvHead .labHeadReset{padding:3px 8px;border:1px solid #5b86e0;border-radius:6px;background:#22346a;color:#cfe0ff;font-size:12px;white-space:nowrap}#labBox .lvX{padding:2px 6px;border:0;background:none;color:#aab;font-size:16px}
#labBox .lvStep{margin:0 0 8px;padding:8px 10px;border:1px solid #2d3b5c;border-radius:10px;background:#0f1728}#labBox .lvStep h4{display:flex;align-items:center;gap:6px;margin:0 0 5px;color:#cfe0ff;font-size:13px}#labBox .lvStep h4 i{display:grid;place-items:center;width:19px;height:19px;border-radius:50%;background:#4c82f0;color:#fff;font-style:normal;font-size:12px}#labBox .lvStep h4 .labMini{margin-left:auto}
#labBox .lvQ{margin:0 0 5px;font-size:13px}#labBox .lvPick{display:flex;gap:5px}#labBox .lvPick button{flex:1;padding:6px 3px;border-radius:8px;font-size:12.5px;word-break:keep-all}#labBox .lvPick button.on{border-color:#7ee2a8;background:#1d5a3b;color:#fff}
#labBox .lvGoal{margin:7px 0 0;padding:5px 8px;border-radius:7px;background:#2a2410;color:#ffd27a;font-size:12px}#labBox .lvRun{display:flex;gap:6px;margin-top:7px}#labBox .lvRun button{flex:1;padding:8px 6px;border-radius:8px;font-size:12.5px;word-break:keep-all}
#labBox .lvFour{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#labBox .lvFour .labChip{margin:0;padding-inline:2px}
#labBox .lvLegs{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}#labBox .lvLegs .labLegRow{display:grid;grid-template-columns:1fr auto;gap:0 4px;margin:0}#labBox .lvLegs input{grid-column:1/3;grid-row:2;width:100%;min-width:0}#labBox .lvState{margin:5px 0;padding:6px 9px;border-radius:8px;background:#17351f;color:#bff5cf;font-size:13px;font-weight:700}#labBox .lvState.no{background:#43201c;color:#ffc2b8}#labBox .lvMore #labMap{display:block;width:calc(100% - 18px);border-radius:6px}
#labBox .lvUnit{margin:2px 0 4px;color:#8fa6d8;font-size:12px}#labBox .lvBar{display:grid;grid-template-columns:86px 1fr 58px;align-items:center;gap:6px;margin:3px 0;font-size:12px}#labBox .lvBar b{font-weight:600;line-height:1.25;word-break:keep-all}#labBox .lvBar span i{display:block;height:13px;border-radius:4px;transition:width .4s}#labBox .lvBar em{font-style:normal;text-align:right;white-space:nowrap}#labBox .lvBar.two{grid-template-columns:1fr auto}#labBox .lvBar .ok{color:#8ff0b0}#labBox .lvBar .no{color:#ff9a8a}
#labBox .lvEmpty{display:flex;align-items:center;gap:10px;color:#93a4c9;font-size:12px}#labBox .lvEmpty .hsPic{width:84px;flex:0 0 84px;opacity:.75}#labBox .lvSay{margin:7px 0 0;padding:6px 9px;border-radius:8px;background:#17351f;color:#bff5cf;font-size:13px;line-height:1.45;word-break:keep-all}#labBox .lvHint,#labBox .lvMine{margin:6px 0 0;color:#a9b8da;font-size:12px}#labBox .lvMine{color:#ffd27a}#labBox .lvMine.ok{color:#8ff0b0}
#labBox .lvMore{margin:4px 0;border:1px solid #263250;border-radius:8px}#labBox .lvMore summary{padding:5px 9px;color:#9fb4e6;font-size:12.5px;cursor:pointer}#labBox .lvMore>:not(summary){margin-left:9px;margin-right:9px}#labBox .lvMore .labWhyLv{margin:0 9px 4px}#labBox .lvMore[data-k=tb]{overflow-x:auto}
#ldRings{position:absolute;inset:0;z-index:12;overflow:hidden;pointer-events:none}#ldRings[hidden],#ldRings.off button{display:none}#ldRings button{position:absolute;left:0;top:0;display:grid;place-items:center;padding:0;border:2px solid #fffc;border-radius:50%;color:#fff;pointer-events:auto;cursor:pointer;transition:width .15s,height .15s}#ldRings b{font-size:11px;text-shadow:0 1px 2px #000}#ldRings span{position:absolute;bottom:calc(100% + 4px);display:none;padding:2px 7px;border-radius:7px;background:#0b1220ee;font-size:12px;white-space:nowrap}#ldRings button:hover{z-index:3}#ldRings :is(button:hover,.me,.hot) span{display:block}#ldRings .me{border-color:#7fe3ff;box-shadow:0 0 0 3px #7fe3ff88}
#ldRings .hot{z-index:2;box-shadow:0 0 0 4px #ffb76b66}@media (prefers-reduced-motion:no-preference){#ldRings .hot{animation:ldHot 1.1s ease-in-out 2}@keyframes ldHot{50%{box-shadow:0 0 0 9px #ffb76b22}}}
#pLoadBox .ldTop{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding:8px 14px 4px}#pLoadBox .ldSay{flex:1 1 320px;margin:0;color:#e9eef8;font-size:14px;line-height:1.45;word-break:keep-all}#pLoadBox .ldBtns{display:flex;gap:6px;flex-wrap:wrap}#pLoadBox .ldBtns button{padding:6px 10px;border-radius:8px;font-size:12.5px}
#pLoadBox .ldStrip{flex:0 0 96px;overflow-x:auto;overflow-y:hidden;padding:0 14px}#pLoadBox .ldStrip.wait{opacity:.35;pointer-events:none}#pLoadBox{color-scheme:dark;scrollbar-width:thin}#pLoadBox *{scrollbar-width:thin}#pLoadBox .ldWait{display:block}#pLoadBox .ldWait::after{content:'';display:block;height:7px;margin-top:5px;border-radius:4px;background:linear-gradient(#5b9bff,#5b9bff) 0/var(--pg) 100% no-repeat #ffffff1c}#pLoadBox:not(.tall) #pLdPause{display:none}#pLoadBox .ldIn{position:relative;display:inline-block;height:82px;padding-top:10px;box-sizing:border-box}#pLoadBox .ldIn::before{content:'위험선';position:absolute;z-index:1;left:0;right:-52px;bottom:calc((100% - 10px)*var(--lim)/100%);height:0;border-top:1px dashed #ffb27a99;color:#ffb27a;font-size:11px;line-height:13px;text-align:right;pointer-events:none}#pLoadBox .ldIn{margin-right:56px}
#pLoadBox #ldBars{display:flex;gap:2px;height:100%}#pLoadBox #ldBars button{position:relative;display:flex;align-items:flex-end;width:var(--cw);height:100%;padding:0;border:0;border-radius:3px;background:#ffffff0c;cursor:pointer}#pLoadBox #ldBars i{display:block;width:100%;border-radius:3px 3px 0 0}#pLoadBox #ldBars button:hover{background:#ffffff26}#pLoadBox #ldBars .sel{outline:2px solid #7fe3ff}#pLoadBox #ldBars .dim{opacity:.4}#pLoadBox #ldBars u{position:absolute;left:0;right:0;bottom:2px;color:#fff;font-size:11px;text-align:center;text-decoration:none;text-shadow:0 1px 2px #000}#pLoadBox #ldBars em{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-style:normal;font-size:11px}
#pLoadBox .ldHead{display:none;position:absolute;z-index:3;top:0;bottom:0;left:0;width:2px;background:#fff;box-shadow:0 0 6px #fff;pointer-events:none}#pLoadBox .ldFoot{display:flex;gap:6px 16px;flex-wrap:wrap;align-items:center;padding:2px 14px 6px;color:#9aa6c0}#pLoadBox .ldFoot>b{color:#8ff0b0}#pLoadBox .ldFoot button{padding:1px 8px;font-size:12px}#pLoadBox .ldKey{margin-left:auto}#pLoadBox .ldKey i{display:inline-block;width:10px;height:10px;margin:0 3px 0 9px;border-radius:3px}#pLoadBox .ldBody[hidden]{display:none}#pLoadBox .ldBody{flex:1;min-height:0}body:is([data-mode=lab],[data-mode=code]) #pLoadBox.tall~#playBar{display:none}@media (max-width:900px) and (orientation:portrait){body:is([data-mode=lab],[data-mode=code]) #pLoadBox.open~#playBar{display:none}#pLoadBox:not(.tall) #pLdPause{display:block}#main.ldOpen #bar{display:none}#pLoadBox #pLoadClose{position:absolute;right:6px;top:5px}#pLoadBox .ldSay{padding-right:34px}#pLoadBox .ldTop{gap:5px;padding:6px 10px 2px}#pLoadBox .ldSay{font-size:13px;flex-basis:100%}#pLoadBox .ldBtns button{padding:4px 8px}#pLoadBox .ldKey{display:none}}
#labBox #labCode{flex:1;min-width:0;max-width:100%}#labBox{color-scheme:dark}
#labBox .lvK{display:grid;grid-template-columns:38px minmax(0,1fr);gap:0 6px;align-items:start;margin:5px 0}#labBox .lvK.wide{grid-template-columns:72px minmax(0,1fr)}#labBox .lvK>span{padding-top:5px;color:#9fb4e6;font-size:12px;white-space:nowrap}#labBox .lvK>div{display:flex;flex-wrap:wrap;gap:4px;align-items:center;min-height:28px}
#labBox .labChip.act{border-style:dashed;background:none;color:#b9c8ee}#labBox .lvLine{display:flex;gap:6px;align-items:center}#labBox .lvLine .lvState{flex:1}#labBox .lvWalk{margin:7px 0 0}#labBox .lvWalk>div{padding-bottom:8px}
#labSec #bLab{display:block;width:calc(100% - 16px);margin:8px 8px 0;padding:6px 10px;border:1px dashed #ffd27a;border-radius:9px;background:none;color:#ffe0a3;font-size:12.5px;cursor:pointer}#labSec #bLab[hidden]{display:none}
#ldEmpty{margin:0 8px 8px;padding:8px 10px;border:1px solid #c08a2a;border-radius:10px;background:#1d1a10;color:#ffe0a3;font-size:12.5px}#ldEmpty>div{display:flex;gap:6px;margin-top:6px}#ldEmpty button{flex:1;padding:7px 4px;font-size:12.5px}#ldEmpty button[hidden]{display:none}#ldEmpty .pri{background:#4f9cff;border-color:#4f9cff;color:#fff;font-weight:700}
#labSec .lvSet{margin:6px 8px 8px;padding:8px 10px;border:1px solid #2d3b5c;border-radius:10px;background:#0f1728;font-size:12.5px}#labSec .lvSet h5{margin:0 0 6px;color:#cfe0ff;font-size:13px}#labSec .lvSet>button,#labSec .lvSet #pSafeUndo{width:100%;margin:4px 0}#labSec .lvSetRow{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0}#labSec .lvSet label{display:inline-flex;align-items:center;gap:5px}#labSec .lvSet input[type=number]{width:52px}#labSec .lvSet .rbNote{margin:4px 0 0;padding:0}
`; document.head.append(st);
  window.LabView = { reveal, empty, page, pick, tag, ask, mark, floor, wind, blow, windN, windName, hideMarks, load: show, select, replay, ASK, GUESS };
  ask();
  const pl = $('#pLoad'); if (pl) pl.innerHTML = pic('hot') + '<span>내 동작, 어느 다리가 힘들까?<small>코드를 돌려 모터 힘을 재요</small></span>';
})();
