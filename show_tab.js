/* ==========================================================================
   🎭 공연 탭 — 한 대의 «공연 조종기» 로 여러 대의 로봇을 음악에 맞춰 동시에 움직인다
   · 조종기(마이크로비트)와 USB(WebUSB) 시리얼로 이야기한다:  CHECK → READY  ·  PLAY:번호(1~12) → PLAYING:번호  ·  A/B 버튼 → SELECTED:번호
   · 음악 파일 이름 맨 앞의 번호(예: «1. 곡이름.mp3»)가 공연 번호가 된다. 곡마다 «음악 지연값»(−2000~2000ms)을 저장한다
       지연값 > 0 : 로봇 신호를 먼저 보내고 그만큼 뒤에 음악을 튼다 (음악이 로봇보다 빠를 때)
       지연값 < 0 : 음악을 먼저 틀고 그만큼 뒤에 로봇 신호를 보낸다 (로봇이 음악보다 빠를 때)
   · 이 흐름은 선생님의 4legRobot_play(깃허브)를 옮겨 온 것이다
   · 공연 파일(hex)은 MakeCode 에서 만든 것을 골라, 로봇마다 보정 값(🎯 보정 탭)을 자동으로 넣어 굽는다
   ========================================================================== */
import { createUSBConnection } from './microbit-connection.js';

const $ = id => document.getElementById(id);
const css = document.createElement('style');
css.textContent = `
#side .shTxt{margin:4px 6px;font-size:13px;line-height:1.55;color:#d6def5}
#side .shNote{margin:4px 8px 6px;font-size:12px;line-height:1.5;color:#9aa6c4}
#side .shStat{margin:6px;padding:6px 9px;border-radius:8px;background:#171e2f;font-size:13px;font-weight:700}
#side .shStat.ok{color:#9be3b8}#side .shStat.wait{color:#ffd166}#side .shStat.off{color:#aab4cf}
#side .shMsg{margin:4px 8px;font-size:12.5px;line-height:1.5;color:#cfe0ff;white-space:pre-wrap}
#side .shList{margin:4px 6px;display:flex;flex-direction:column;gap:4px}
#side .shRow{display:grid;grid-template-columns:28px 1fr 66px 22px 26px;gap:5px;align-items:center;padding:4px 6px;border:1px solid #2c3a63;border-radius:7px;background:#141a2b;cursor:pointer;font-size:12.5px}
#side .shRow.sel{border-color:#4f9cff;background:#1b2a4d}
#side .shRow b{text-align:center;color:#ffd166;font-size:15px}
#side .shRow .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#side .shRow input{width:100%;padding:2px 3px;font-size:12.5px;text-align:right}
#side .shRow button{padding:0;font-size:13px;line-height:1.4}
#side #shAudio{width:calc(100% - 12px);margin:4px 6px}
#side #shLog{margin:4px 6px;max-height:140px;overflow:auto;font-size:11.5px;line-height:1.45;color:#9aa6c4;white-space:pre-wrap;background:#10151f;border-radius:6px;padding:6px}
`;
document.head.appendChild(css);

let mb = null, connected = false, connecting = false, buf = '', entries = [], selId = null, nextId = 1;
const lsDelay = () => { try { return JSON.parse(WorkStorage.getItem('show_delay') || '{}'); } catch (_) { return {}; } };
const saveDelay = () => { const o = lsDelay(); entries.forEach(e => { o[e.name] = e.delayMs; }); try { WorkStorage.setItem('show_delay', JSON.stringify(o)); } catch (_) { } };
const logEl = () => $('shLog');
function log(t) { const el = logEl(); if (!el) return; el.textContent += new Date().toLocaleTimeString('ko-KR', { hour12: false }) + '  ' + t + '\n'; el.scrollTop = el.scrollHeight; }
function setStat(kind, text) { const el = $('shStat'); if (!el) return; el.className = 'shStat ' + kind; el.textContent = text; }
const msg = (id, t) => { const el = $(id); if (el) el.textContent = t || ''; };
const tst = t => { try { if (typeof toast === 'function') toast(t); } catch (_) { } };

/* ---------- ① 조종기 연결 ---------- */
function onSerial(p) {
  const text = typeof p.data === 'string' ? p.data : String(p.data == null ? '' : p.data);
  buf += text; const lines = buf.split(/\r?\n/); buf = lines.pop() || '';
  for (const raw of lines) {
    const l = raw.trim(); if (!l) continue; log('조종기: ' + l);
    if (l === 'READY') setStat('ok', '● 연결 · 응답 확인됨 (READY)');
    else if (/^SELECTED:\d+$/.test(l)) { const n = +l.split(':')[1], e = entries.find(x => x.number === n); if (e) { selectEntry(e.id); } }      // 조종기의 A·B 로 곡을 고르면 화면도 따라간다
  }
}
function prepare() {
  const c = createUSBConnection({ pauseOnHidden: false });
  c.addEventListener('status', d => {
    if (c !== mb) return;
    log('연결 상태: ' + d.status);
    if (d.status === 'Connected') { connected = true; setStat('ok', '● 조종기 연결됨'); }
    else if (d.status === 'Connecting') { connected = false; setStat('wait', '● 연결 중…'); }
    else if (d.status === 'Paused') { connected = false; setStat('wait', '● 연결 일시 중지'); }
    else { connected = false; setStat('off', '● 연결되지 않음'); }
    refresh();
  });
  c.addEventListener('serialdata', d => { if (c === mb) onSerial(d); });
  c.addEventListener('serialreset', () => { if (c === mb) log('직렬 통신이 다시 시작되었어요'); });
  c.addEventListener('backgrounderror', d => { if (c === mb) log('백그라운드 오류: ' + ((d.error && (d.error.message || d.error.code)) || d.error)); });
  return c;
}
async function closeConnection(connection) {
  if (!connection) return;
  connection.dispose();
  try { await connection.disconnect(); } catch (error) { log('연결 해제 오류: ' + (error?.message || error)); }
}
async function connect() {
  if (connecting || connected) return;
  connecting = true;
  let connection, timer;
  try {
    setStat('wait', '● 연결 중…');
    log('조종기 선택창을 엽니다');
    if ($('shConnect')) $('shConnect').disabled = true;
    mb?.dispose();
    connection = mb = prepare();
    await connection.initialize();
    if (mb !== connection) { connection.dispose(); return; }
    const pending = connection.connect().then(() => { if (mb !== connection) return closeConnection(connection); });
    void pending.catch(() => {});
    await Promise.race([pending, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('연결 시간이 초과되었어요')), 15000);
    })]);
    if (mb !== connection) return;
    connected = connection.status === 'Connected'; if (!connected) throw new Error('연결 후 상태: ' + mb.status);
    setStat('ok', '● 조종기 연결됨'); log('WebUSB 연결 완료'); refresh();
  } catch (e) {
    mb = null;
    void closeConnection(connection);
    connected = false; setStat('off', '● 연결되지 않음'); log('연결 오류: ' + (e && (e.message || e.code) || e)); refresh();
    msg('shConnMsg', '조종기에 연결하지 못했어요. 잘못하신 게 아니에요.\n① MakeCode 탭을 닫아요 ② USB 를 뺐다 다시 꽂아요 ③ 크롬·엣지에서 다시 눌러요.\n그래도 안 되면: 주소창 맨 왼쪽 아이콘(🔒·⚙·가로 막대 모양) → «BBC micro:bit» 의 «권한 재설정» → 새로고침(F5) 뒤 다시 눌러요\n(' + (e && (e.message || e.code) || e) + ')');
  } finally {
    clearTimeout(timer);
    connecting = false;
    if ($('shConnect')) $('shConnect').disabled = connected;
    refresh();
  }
}
async function disconnect() {
  const connection = mb;
  mb = null;
  connected = false;
  buf = '';
  setStat('off', '● 연결되지 않음');
  if ($('shConnect')) $('shConnect').disabled = connecting;
  refresh();
  await closeConnection(connection);
  log('연결 해제');
}
async function send(cmd) { if (!mb || !connected || mb.status !== 'Connected') throw new Error('조종기가 연결되지 않았어요'); await mb.serialWrite(cmd + '\n'); log('보냄: ' + cmd); }

/* ---------- ② 음악 ---------- */
function numberFromName(name) { const m = String(name).match(/^\s*(\d+)/); if (!m) return null; const n = Number(m[1]); return n >= 1 && n <= 12 ? n : null; }
function addFiles() {
  const files = Array.from($('shFile').files || []); if (!files.length) { msg('shMusicMsg', '등록할 음악 파일을 골라 주세요'); return; }
  const ok = [], no = [], saved = lsDelay(), batch = new Set();
  for (const f of files) {
    const n = numberFromName(f.name);
    if (n === null) { no.push(f.name + ' : 파일 이름 앞에 1~12 번호가 없어요'); continue; }
    if (entries.some(e => e.number === n) || batch.has(n)) { no.push(f.name + ' : ' + n + '번이 이미 있어요'); continue; }
    batch.add(n); ok.push({ id: 'm' + (nextId++), number: n, name: f.name, size: f.size, blob: f, url: URL.createObjectURL(f), delayMs: Number.isFinite(saved[f.name]) ? saved[f.name] : 0 });
  }
  entries.push(...ok); entries.sort((a, b) => a.number - b.number); $('shFile').value = '';
  if (ok.length) { render(); selectEntry(ok[0].id); ok.forEach(e => log('음악 등록: ' + e.number + '번 / ' + e.name)); }
  msg('shMusicMsg', ok.length + '개를 등록했어요.' + (no.length ? '\n등록하지 못한 파일 ' + no.length + '개:\n- ' + no.join('\n- ') : ''));
}
function render() {
  const box = $('shList'); if (!box) return; box.innerHTML = '';
  if (!entries.length) { box.innerHTML = '<div class="shNote">아직 등록한 음악이 없어요. 파일 이름 앞에 번호를 붙여 주세요 (예: <b>1. 곡이름.mp3</b>).</div>'; refresh(); return; }
  entries.forEach(e => {
    const row = document.createElement('div'); row.className = 'shRow' + (e.id === selId ? ' sel' : ''); row.title = e.name;
    row.innerHTML = '<b>' + e.number + '</b><span class="nm"></span><input type="number" step="10" min="-2000" max="2000" title="음악 지연값(ms) — 양수: 음악을 늦춤 · 음수: 로봇 신호를 늦춤"><span>ms</span><button type="button" title="목록에서 빼기">✕</button>';
    row.querySelector('.nm').textContent = e.name;
    const inp = row.querySelector('input'); inp.value = e.delayMs;
    inp.onclick = ev => ev.stopPropagation(); inp.onchange = () => { let v = Math.round(Number(inp.value) || 0); v = Math.max(-2000, Math.min(2000, v)); inp.value = v; e.delayMs = v; saveDelay(); log(e.number + '번 지연값 ' + v + 'ms 저장'); window.dispatchEvent(new CustomEvent('showtab-delay')); };
    row.querySelector('button').onclick = ev => { ev.stopPropagation(); remove(e.id); };
    row.onclick = () => selectEntry(e.id); box.appendChild(row);
  });
  refresh();
}
function selectEntry(id) {
  if (pending) return;
  const e = entries.find(x => x.id === id); if (!e) return; selId = id; const au = $('shAudio'); if (au.dataset.id !== id) { au.pause(); au.src = e.url; au.dataset.id = id; }
  render(); msg('shPlayMsg', e.number + '번 · ' + e.name + ' · 지연값 ' + e.delayMs + 'ms'); log('선택: ' + e.number + '번'); window.dispatchEvent(new CustomEvent('showtab-select'));
}
function remove(id) {
  if (pending) return;
  const i = entries.findIndex(x => x.id === id); if (i < 0) return; const e = entries[i]; URL.revokeObjectURL(e.url); entries.splice(i, 1);
  if (!entries.some(x => x.name === e.name)) {
    const o = lsDelay();
    if (e.name in o) {
      delete o[e.name];
      try {
        if (Object.keys(o).length) WorkStorage.setItem('show_delay', JSON.stringify(o));
        else WorkStorage.removeItem('show_delay');
      } catch (_) { }
    }
  }
  if (selId === id) { selId = entries[0] ? entries[0].id : null; const au = $('shAudio'); au.pause(); au.removeAttribute('src'); au.dataset.id = ''; if (selId) selectEntry(selId); }
  render();
}

/* ---------- ③ 공연 시작 ---------- */
let pending = false, playTok = 0;      // 정지를 누르면 기다리던 출발·재생을 취소한다 (공통검토 #114)
async function play() {
  if (pending) return;
  const e = entries.find(x => x.id === selId); if (!e) { msg('shPlayMsg', '실행할 음악을 골라 주세요'); return; } if (!connected) { msg('shPlayMsg', '먼저 ① 에서 조종기를 연결해 주세요'); return; }
  const delay = Math.max(-2000, Math.min(2000, Number(e.delayMs) || 0)), au = $('shAudio');
  const tok = ++playTok;
  const current = () => tok === playTok && selId === e.id && au.dataset.id === e.id;
  pending = true; refresh();
  try {
    au.pause(); au.currentTime = 0;
    if (delay >= 0) { await send('PLAY:' + e.number); if (delay > 0) await new Promise(r => setTimeout(r, delay)); if (!current()) return; await au.play(); }
    else { await au.play(); await new Promise(r => setTimeout(r, -delay)); if (!current()) return;
      try { await send('PLAY:' + e.number); }
      catch (err) {
        if (current()) { au.pause(); au.currentTime = 0; log('출발 신호 오류: ' + err.message); msg('shPlayMsg', '조종기 연결을 확인해 주세요'); }
        return;
      }
    }
    if (!current()) return;
    log('공연 시작: ' + e.number + '번 / 음악 지연 ' + delay + 'ms'); msg('shPlayMsg', '▶ ' + e.number + '번 공연 중 · ' + e.name);
  } catch (err) { if (!current()) return; log('공연 시작 오류: ' + (err && err.message || err)); msg('shPlayMsg', '공연을 시작하지 못했어요: ' + (err && err.message || err)); }
  finally { if (tok === playTok) { pending = false; refresh(); } }
}
function stop() { playTok++; pending = false; refresh(); const au = $('shAudio'); au.pause(); au.currentTime = 0; log('음악 정지 (로봇은 곡이 끝날 때까지 계속 움직여요)'); msg('shPlayMsg', '음악을 멈췄어요. 로봇은 하던 동작이 끝나야 멈춰요.'); }
function refresh() {
  const has = entries.some(e => e.id === selId); const set = (id, v) => { const b = $(id); if (b) b.disabled = v; };
  set('shConnect', connecting || connected); set('shCheck', !connected); set('shDisconnect', !connected); set('shAdd', pending); document.querySelectorAll('#shList button').forEach(b => { b.disabled = pending; }); set('shPlay', pending || !connected || !has); set('shStop', !$('shAudio') || !$('shAudio').src);
}

/* ---------- ④ 로봇에 공연 파일 넣기 (보정 자동) ---------- */
let hexText = null;
function calLine() { const R = window.RobotUI; if (!R) return ''; const c = R.cal || []; return c.length === 12 ? c.map(v => String(Math.round(v)).padStart(3, '0')).join(' ') : ''; }
function showCal() { const el = $('shCalInfo'); if (!el) return; const R = window.RobotUI, nm = R && R.calName ? R.calName() : ''; el.textContent = '이 로봇에 넣을 보정 값' + (nm ? ' «' + nm + '»' : '') + ':  ' + (calLine() || '(보정 탭을 한 번 열어 주세요)'); }
async function flash() {
  const R = window.RobotUI; if (!R || !R.flashPlain) { msg('shFlashMsg', '로봇 연결 기능을 불러오지 못했어요. 새로고침해 주세요'); return; }
  if (!hexText) { msg('shFlashMsg', '먼저 공연 프로그램 파일(.hex)을 골라 주세요'); return; }
  if (!confirm('이 로봇에 공연 파일을 구워요 (보정 값 «' + calLine() + '» 이 자동으로 들어가요).\n⚠ 조종·코드 칸 프로그램은 나중에 «로봇 프로그램 넣기» 로 다시 넣어요')) return;
  $('shFlash').disabled = true; try { await R.flashPlain(hexText, t => msg('shFlashMsg', t)); } finally { $('shFlash').disabled = !hexText; }
}

/* ---------- 연결 ---------- */
/* 편집기(perform_editor.js)가 쓰는 입구 — 저장해 둔 음악을 다시 목록에 올릴 때도 쓴다 */
window.ShowTab = {
  selected: () => entries.find(e => e.id === selId) || null,
  addBlob(blob, name, delayMs) {
    const ex = entries.find(entry => entry.name === name);
    const delay = Number(delayMs);
    const useDelay = delayMs != null && Number.isFinite(delay);
    const clamped = Math.max(-2000, Math.min(2000, Math.round(delay || 0)));
    if (ex) {
      if (useDelay && ex.delayMs !== clamped) { ex.delayMs = clamped; saveDelay(); render(); }
      selectEntry(ex.id);
      return ex;
    }
    const used = new Set(entries.map(entry => entry.number));
    const requested = numberFromName(name);
    const number = requested && !used.has(requested) ? requested : Array.from({length:12}, (_, i) => i + 1).find(n => !used.has(n));
    if (!number) { msg('shMusicMsg', '음악은 12곡까지 등록할 수 있어요. 목록에서 한 곡을 먼저 빼 주세요.'); return null; }
    const e = { id: 'm' + (nextId++), number, name, size: blob.size, blob, url: URL.createObjectURL(blob), delayMs: useDelay ? clamped : 0 };
    entries.push(e); entries.sort((a, b) => a.number - b.number); render(); selectEntry(e.id); return e;
  },
  setDelay(ms) { const e = entries.find(x => x.id === selId); if (e) { e.delayMs = Math.max(-2000, Math.min(2000, Math.round(ms))); saveDelay(); render(); window.dispatchEvent(new CustomEvent('showtab-delay')); } },
};

function init() {
  if (!$('shSec1')) return;
  $('shConnect').onclick = connect; $('shDisconnect').onclick = disconnect; $('shAdd').onclick = addFiles; $('shPlay').onclick = play; $('shStop').onclick = stop;
  $('shCheck').onclick = async () => { try { await send('CHECK'); } catch (e) { msg('shConnMsg', e.message); } };
  $('shAllZero').onclick = () => { entries.forEach(e => (e.delayMs = 0)); saveDelay(); render(); log('모든 지연값을 0ms 로'); };
  $('shHexFile').onchange = async ev => {
    const f = ev.target.files && ev.target.files[0]; hexText = null; $('shFlash').disabled = true; if (!f) { msg('shFlashMsg', ''); return; }
    try { hexText = await f.text(); if (!/^:/.test(hexText.trim())) throw new Error('프로그램 파일(.hex)이 아니에요'); $('shFlash').disabled = false; msg('shFlashMsg', '«' + f.name + '» (' + (f.size / 1024 / 1024).toFixed(2) + 'MB) 를 골랐어요'); }
    catch (e) { hexText = null; msg('shFlashMsg', '⚠ ' + (e && e.message || e)); }
  };
  $('shFlash').onclick = flash; const go = $('shGoCal'); if (go) go.onclick = () => { if (typeof setMode === 'function') setMode('robot', true); };
  $('shAudio').addEventListener('ended', () => { msg('shPlayMsg', '곡이 끝났어요'); refresh(); });
  setStat('off', '● 연결되지 않음'); render(); showCal();
  const bs = $('bigSec'); if (bs) bs.addEventListener('toggle', showCal);
  new MutationObserver(() => { if (document.body.dataset.mode === 'show') showCal(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
}
init();
