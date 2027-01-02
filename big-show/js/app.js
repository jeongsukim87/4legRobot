/* 빅 공연 화면. 왼쪽 창 = 곡·로봇·공연 순서, 오른쪽 = 3D 로봇과 시간표(player.js) — 로봇 스튜디오와 같은 자리다 */
import { coach } from './coach.js';
import { confirmIdle, setDialogGuard, $, h, toast, act, btn, copyText } from './dom.js';
import { SetStore, readSetLink } from './setstore.js';
import { setRoomUI, place } from './setroom.js';
import { LocalStore, SheetStore, prefs } from './store.js'; import { SERVER } from './config.js';
import { generate, songBody, convert, okCal } from './generate.js';
import { songBytes, FREE } from './capacity.js';
import { readFile, readHere, songFromCode } from './studio.js'; import * as backup from './backup.js'; import { allChips, addChips } from './chips.js';
import { robotHex } from './hex.js';
import { MakeCode } from './makecode.js';
import { Stage } from './stage.js'; import { Player } from './player.js'; import { timeline, wholeCode } from './timeline.js';
import * as music from './music.js'; import { pickMusic, FILE_NOTE } from './music_box.js'; import { examples, exampleSong, gallery, galleryKey, hasRoom, useRoom } from './library.js'; import { Concert, readyHex } from './concert.js'; import { Calib, putState } from './calib.js';

const ask = new URLSearchParams(location.search);
/* ?practice=1 연습 모드 · ?fake=1 이 컴퓨터의 가짜 시트(tools/serve_fake.mjs) — 개발하는 컴퓨터에서만 */
const server = ask.has('fake') && location.hostname === 'localhost' ? 'http://127.0.0.1:8791/' : SERVER;
let setLink, linkError;
try { setLink = readSetLink(); } catch (error) { linkError = error; }
const store = setLink ? new SetStore(setLink) : server && !ask.has('practice') ? new SheetStore(server) : new LocalStore();
setLink = null;
const inSet = store.mode === 'set';
prefs.onFull = () => toast('브라우저에 설정을 저장하지 못했어요. 이 창에서만 쓸 수 있어요.', true);
const studio = { NeoPalette: window.NeoPalette, StudioMatrix: window.StudioMatrix };
const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', ...(inSet ? { second: '2-digit' } : {}) }) : '';
const save = (name, text) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const filePick = (label, accept, fn, multiple, cls = '', more) => h('label', { class: 'file ' + cls, ...more }, label, h('input', { type: 'file', accept, multiple, onchange: act(async e => { const f = [...e.target.files]; e.target.value = ''; await fn(f); }) }));
const COLORS = ['#4f9cff', '#ffcf6a', '#7cfc9a', '#ff9ecb', '#7fe3ff', '#c4a5ff', '#ffb37a', '#a9e06c', '#ff8f8f', '#9fb4d8'];

/* 곡 하나를 재 본다: Work 수 · 차지하는 자리 · 못 넣는 줄 */
const cache = new Map();
function measure(s) { const k = s.id + ':' + s.updated; if (!cache.has(k)) { const b = songBody(s, studio); cache.set(k, { works: b.works, bad: b.bad, use: b.use, bytes: songBytes(b.lines) + 16, dur: timeline(s, M).dur }); } return cache.get(k); }
/* 곡 길이 = 코드와 음악 가운데 긴 쪽 */
const lengthOf = s => { const m = music.parse(s.audioName), d = m?.delay || 0; return Math.max(measure(s).dur + Math.max(0, d), m?.kind === 'yt' ? m.end - m.start + Math.max(0, -d) : music.span(m) && music.span(m) + Math.max(0, -d)); };
const mmss = t => `${Math.floor(Math.round(t) / 60)}:${String(Math.round(t) % 60).padStart(2, '0')}`;
const musicTag = (s, miss) => { const m = music.parse(s.audioName); miss ||= !!m?.unlinked; return h('span', { class: 'tag ' + (m && !miss ? 'on' : miss ? 'bad' : ''), title: m && m.name + (m.kind !== 'file' ? '' : store.hasMusic(m.key) ? ' — 드라이브에 저장됨. 다른 컴퓨터에서도 나와요' : ' — 이 컴퓨터에만 있어요') }, !m ? '음원 없음' : miss ? '⚠ 음악 파일 없음' : m.kind === 'yt' ? '▶ 유튜브' : store.hasMusic(m.key) ? '🎵 파일 ☁' : '🎵 파일'); };
const codeOf = s => wholeCode(s, timeline(s, M)).text;
const pct = b => Math.max(1, Math.round(b / FREE * 100));
const issues = m => m.bad.slice(0, 6).map(b => h('div', { class: 'issue' }, `«${b.section}» ${b.line ? b.line + '번째 줄' : ''} — ${b.why} `, b.text && h('code', {}, b.text.slice(0, 60))));
const byName = (a, b) => a.title.localeCompare(b.title, 'ko', { numeric: true });
const badLines = (section, code) => convert(code, studio).bad;
const songInfo = (s, short) => { const m = measure(s); return [h('span', { class: 'small dim' }, `${mmss(lengthOf(s))} · 동작 ${m.works}개` + (short ? '' : ` · ${when(s.updated)}`)), m.bad.length ? h('span', { class: 'tag bad' }, `못 넣는 줄 ${m.bad.length}개`) : null]; };

store.onBusy = on => { $('busy').hidden = !on; }; store.onError = e => toast('공연 순서를 저장하지 못했어요. ' + e.message, true);
if (inSet) store.onShowChange = act(async () => { if (tab === 'show' && !queue) await draw(); });
store.onLogin = () => { if (!me) return; if (player.draft) toast('로그인이 풀렸어요. 고친 코드를 복사해 둔 뒤 «나가기»를 눌러 다시 들어가 주세요.', true); else { endQueue(); player.pause(); if (inSet) { if (concert.state !== 'off') concert.close(); resetView(); toast(store.isHost ? '방장 링크로 다시 들어와요.' : '방에서 나왔어요. 들어갈 방을 다시 골라요.', true); start(); } else draw(); } };
store.onGone = () => {
  if (!me) return;
  if (player.draft) return toast('이 방이 지워졌어요. 고친 코드를 복사해 둔 뒤 화면을 새로 고쳐요.', true);
  endQueue(); player.pause(); if (concert.state !== 'off') concert.close(); resetView(); toast('이 방이 지워졌어요. 들어갈 방을 다시 골라요.', true); start();
};
const M = Object.assign(window.StudioMotion, { matrix: window.StudioMatrix });
addEventListener('pagehide', () => { store.flush?.().catch(() => {}); });

/* ---- 3D 로봇과 재생 ---- */
const STD = [...M.SIM.ui], stage = new Stage($('main'), M), player = new Player(stage, M);
let roster = []; const concert = new Concert({ studio, player, roster: () => roster });
const calib = new Calib({ stage, concert, std: STD, store, redraw: () => draw(), view: v => { $('viewSel').value = v; stage.view(v); }, fake: () => concert.fake }); addEventListener('keydown', e => calib.key(e));
/** 공연 순서에 넣은 곡들이 서보마다 기본 자세에서 얼마나 움직이는지 */
async function songReach() {
  const ids = new Set(((await store.show()).slots || []).flatMap(s => [s.a, s.b])), lo = Array(12).fill(0), hi = lo.slice();
  for (const s of await store.songs()) if (ids.has(s.id)) for (const st of timeline(s, M).steps) st.to.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
  return { lo, hi };
}
$('liveSay').onclick = () => { if (player.playing || player.starting) player.pause(); concert.with = !concert.with; concert.paint(); toast(concert.with ? '재생하면 로봇도 함께 움직여요' : '이제 화면에서만 움직여요'); }; $('liveStop').onclick = () => { endQueue(); concert.stop(); calib.halt(); };
/* 쉬거나 음악을 여는 동안 컨트롤러가 끊기면 다음 곡을 저절로 시작하지 않는다 — 다시 잇고 나서 누르게 */
/* 같은 곡을 다시 세우는 것이라 고치던 코드는 그대로 둔다 */
concert.onLost = act(async () => { if (queue?.wait || queue?.getting) await cueSong(queue.at, 'hand'); });
const phone = matchMedia('(max-width:560px), (max-width:760px) and (min-height:501px), (max-width:900px) and (orientation:portrait)'), flat = matchMedia('(min-width:561px) and (max-height:500px)');      // app.css 의 휴대폰 화면과 같은 조건
player.fit = () => { const dock = $('shTl').offsetParent ? $('shTl').offsetHeight + 20 : 0, box = $('pouchBox'), barH = $('bar').offsetHeight, root = document.documentElement.style, video = !$('ytBox').hidden && (phone.matches || flat.matches) ? $('ytBox').offsetWidth + 8 : 0, yt = $('ytBox'); root.setProperty('--dock', Math.max(12, dock) + 'px'); root.setProperty('--bar', Math.max(56, barH + 14) + 'px'); stage.resize(box.hidden || flat.matches ? 0 : box.offsetWidth + 8, dock, barH + 8, video, yt.hidden || video ? null : [yt.offsetLeft - 8, yt.offsetTop - 8]); };      // 휴대폰에서는 유튜브 창 옆 빈 곳에 로봇이 선다
const fitObs = new ResizeObserver(() => player.fit()); fitObs.observe($('shTl')); fitObs.observe($('bar'));
addEventListener('resize', () => { player.redraw = true; player.fit(); });
const ready3d = stage.init().then(() => { $('noStage').hidden = true; calib.bind(stage.renderer.domElement); player.last = null; stage.key = null; player.robots(); player.fit(); player.apply(); }).catch(e => { console.error(e); $('noStage').textContent = '이 컴퓨터에서는 3D 화면을 띄우지 못했어요. 코드와 시간표는 그대로 쓸 수 있어요.'; if (!stage.scene) setInterval(() => player.tick(), 40); });      // 3D 가 돌리던 시계를 대신한다
$('bCode').onclick = () => player.openCode($('pouchBox').hidden); $('bHome').onclick = () => { player.home(); stage.view($('viewSel').value); }; $('viewSel').onchange = e => stage.view(e.target.value); $('bNeo').onclick = () => player.toggleNeo(); $('bMany').onclick = () => { many = !many; showStage(); };
{ const split = $('split'), wide = v => document.documentElement.style.setProperty('--side', Math.round(v) + 'px'), kept = +prefs.getItem('bigshow.side'); if (kept) wide(kept);
  split.onpointerdown = e => { if (e.target === $('fold')) return; split.setPointerCapture(e.pointerId); split.onpointermove = m => { const v = Math.max(330, Math.min(innerWidth * .5, m.clientX) / stage.uiZoom); wide(v); prefs.setItem('bigshow.side', v); }; }; split.onpointerup = split.onpointercancel = () => { split.onpointermove = null; };
  $('fold').onclick = () => { const f = document.body.classList.toggle('folded'); $('fold').textContent = f ? '›' : '‹'; $('fold').setAttribute('aria-label', f ? '왼쪽 창 펴기' : '왼쪽 창 접기'); };
  phone.addEventListener('change', () => { if (phone.matches && document.body.classList.contains('folded')) $('fold').click(); }); }      // 휴대폰 화면에는 펴는 단추가 없다

let me = null, loading = false, tab = 'songs', shelfOf = 'mine', inBot = false, open = null, built = null, sel = {}, many = true, program = null;
/* 곡을 만들고 → 컨트롤러와 로봇을 준비하고 → 공연한다. 보정은 로봇 한 대 화면(inBot) 안에 있다 */
const alone = () => store.mode === 'local' && store.people().length < 2;      // 혼자 쓰는 연습: 나갈 곳도, 나눌 사람도 없다
const TABS = { songs: '🎵 곡', robots: '🤖 로봇', show: '🎪 공연', room: '👥 우리 방' };
/* 지금 탭에서 무대에 올릴 것 */
/** 로봇이나 컨트롤러에 프로그램을 넣는 동안에는 공연도 재생도 시작하지 않는다 */
function inserting() {
  if (!calib.flashing && !calib.putting && concert.state !== 'flash') return false;
  toast('프로그램을 넣는 중이에요. 끝날 때까지 기다려 주세요', true);
  return true;
}
function dialogBlocked() {
  if (inserting()) return true;
  if (loading) toast('공연 파일을 불러오는 중이에요. 잠시 기다려 주세요', true);
  else if (queue) toast('공연 중이에요. 먼저 «⏹ 공연 끝내기»를 눌러 주세요', true);
  else if (player.playing && concert.state === 'on') toast('공연 중이에요. 먼저 재생을 멈춰 주세요', true);
  else return false;
  return true;
}
setDialogGuard(dialogBlocked);
if (window.BlocksHost) window.BlocksHost.dialogBlocked = dialogBlocked;

let queue = null;      // 이어서 공연하는 중: { at, done:Set, hand }
function showStage() { $('manyGrp').hidden = !(me && tab === 'show' && program?.all?.length > 1); $('bMany').classList.toggle('on', many); $('bMany').setAttribute('aria-pressed', many); $('bMany').textContent = many ? `👁 ${program?.all?.length || 0}대 보기` : '👁 1대만 보기'; const p = me && program ? { ...program, robots: program.all && !many ? program.all.slice(0, 1) : program.all || program.robots } : null; player.load(p); }
/* 무대에 올린 곡 고치기: 내 곡은 바로 저장, 친구 곡은 고친 것을 내 곡으로 저장 */
const canSave = s => s.owner === me.id || me.role === 'teacher';
const trackOf = (s, label) => inSet && !canSave(s)
  ? { song: s, label, readOnly: true, note: '맡은 사람과 방장만 고칠 수 있어요.' }
  : ({ song: s, label, saveLabel: canSave(s) ? '💾 저장' : '📥 내 곡으로 저장', note: inSet || s.owner === me.id ? null : canSave(s) ? '학생 곡이에요. 저장하면 학생 곡이 바뀌어요' : '친구 곡이에요. 고쳐 보고 내 곡으로 저장할 수 있어요', save: async sections => {
  if (canSave(s)) { const drafts = player.drafts, index = player.track;
    try { await store.updateSong(s.id, { sections }); }
    catch (e) {
      if (inSet && !e.login && e.message.includes('먼저 고친')) {
        throw new Error(e.message + ' 고친 코드를 복사해 둬요. «버리기»를 누른 뒤 «🔄»로 다시 받아요.');
      }
      throw e;
    }
    if (drafts[index] === sections) drafts[index] = null;
    toast(player.draft ? '이 코드만 저장했어요. 아직 저장하지 않은 코드가 있어요.' : '저장했어요'); } else { const id = await store.addSong({ ...s, sections, title: s.title.slice(0, 35) + ' 복사', copyOf: s.id }); player.drop(); tab = 'songs'; shelfOf = 'mine'; open = null; sel.mine = id; toast('내 곡으로 저장했어요'); } await draw(); } });
const saveMusic = s => canSave(s) ? async (m, quiet) => { const audioName = music.pack(m); if (audioName === s.audioName) return; await store.updateSong(s.id, { audioName }); s.audioName = audioName; if (quiet && player.tracks[0]?.song.id === s.id && player.music === m) { player.tracks[0].song.audioName = audioName; player.musicText = audioName; } } : null;
const songProgram = s => ({ key: 'song:' + s.id, title: s.title, tracks: [trackOf(s, 'A')], robots: [{ no: 1 }], bad: badLines, saveMusic: saveMusic(s) });
/** 지금 무대에 있는 곡의 음원을 고른다 */
let pickingMusic = false;
const songLock = () => !!queue || pickingMusic || !!program?.tracks[0]?.readOnly;      // «🎵 음원 넣기»를 잠글 때
player.onMusic = async () => {
  if (pickingMusic) return;
  pickingMusic = true;
  try { await changeMusic(); } finally { pickingMusic = false; player.songB.disabled = songLock(); }
};
player.songB.locked = songLock;
async function changeMusic() {
  if (queue) return toast('공연 중에는 음원을 못 바꿔요. 먼저 «⏹ 공연 끝내기»를 눌러 주세요.', true);      // 창이 비상 멈춤 단추를 가린다
  const k = player.tracks[0]; if (!k || k.readOnly) return; if (player.playing || player.starting) player.pause(); const old = music.parse(k.song.audioName), got = await pickMusic({ title: k.song.title, now: player.music || old, dur: k.tl.dur, cloud: store.mode === 'sheet', inSet }); if (got === undefined) return; if (got) got.delay ||= 0;
  if (player.p.saveMusic) { if (music.pack(got) === k.song.audioName) player.musicText = null; await player.p.saveMusic(got); await draw(); toast(inSet && got?.kind === 'file' ? FILE_NOTE : got ? '음원을 넣었어요. 재생해서 «로봇 시차»를 맞춰 보세요' : '음원을 뺐어요'); } else { player.musicText = null; await player.load({ ...player.p, tracks: player.p.tracks.map((t, i) => i ? t : { ...t, song: { ...t.song, audioName: music.pack(got) } }) }); toast(got ? '이 화면에서만 미리 들어 봐요. «📥 내 곡으로 복사»한 뒤 내 곡에서 음원을 다시 골라 주세요' : '이 화면에서만 음원을 뺐어요'); }
}
/* 내 음악 파일을 선생님 드라이브에도 둔다. 한 번에 하나씩 뒤에서 올리고, 공연 중에는 하지 않는다 */
music.remote.has = k => store.hasMusic(k); music.remote.get = k => store.getMusic(k);
let unkept = 0; const UNKEPT = '음악을 이 브라우저에 저장하지 못했어요. 창을 닫으면 사라져요. 저장 공간을 비운 뒤 음악을 다시 골라 주세요.';
music.remote.full = () => { unkept++; toast(UNKEPT, true); };
let sending = Promise.resolve(); const tried = new Set();
function syncMusic(s) {
  if (store.mode !== 'sheet') return;
  const m = music.parse(s?.audioName), id = s?.id + s?.audioName; if (queue || m?.kind !== 'file' || store.hasMusic(m.key) || tried.has(id) || !canSave(s)) return; tried.add(id);
  sending = sending.then(async () => {
    const got = await music.find(s); if (!got?.blob) return; let key = m.key;
    if (!key) { const k = await music.keepFile(new File([got.blob], m.name, { type: got.blob.type }), got.delay), audioName = music.pack(k); key = k.key; tried.add(s.id + audioName); if (player.tracks[0]?.song.id === s.id) player.musicText = audioName; await store.updateSong(s.id, { audioName }); }
    if (!store.hasMusic(key)) await store.sendMusic(got.blob, m.name, await music.sha(got.blob), (i, n) => toast(`☁ «${s.title}» 음악을 드라이브에 저장하는 중… ${i + 1}/${n}`));
    toast(`☁ «${s.title}» 음악을 드라이브에 저장했어요`); if (!player.draft && !player.playing && !player.starting && !queue && !open && !inBot && !calib.putting && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) await draw();
  }).catch(e => { console.error(e); tried.delete(id); toast('음악을 드라이브에 저장하지 못했어요. 곡을 다시 열어 주세요. ' + e.message, true); });
}
const leaving = () => { player.flushDraft(); return !player.draft || confirmIdle('고친 코드를 아직 저장하지 않았어요. 그냥 넘어갈까요?'); };

/* 다른 컴퓨터에서 바뀐 것을 받아 다시 그린다. 글을 쓰는 중이면 화면을 건드리지 않는다 */
function idle() {
  return me && !loading && !document.hidden && !store.busy && !store.pendingShow && !queue && open?.kind !== 'paste' && !inBot &&
    !player.playing && !player.starting && !player.peeking && !player.draft && !player.wait && !player.delayT && !player.delaySave &&
    ($('pouchBox').hidden || player.moreBox.hidden) && !calib.flashing && !calib.putting && !['opening', 'flash'].includes(concert.state) &&
    !document.querySelector('dialog[open], #pouchBox:not([hidden]) .clipPicker') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
}
async function fresh(force) {
  if (inSet) {
    if (!idle()) return;
    if (!store.roomId) { resetView(); return draw(); }
    if (await store.refresh(force, idle)) await draw();
    return;
  }
  const at = tab;
  if (await store.refresh(force) && at === tab && !open && !player.draft && !queue && !player.playing && !player.starting && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) await draw();
}
async function reloadRoom() {
  if (inSet) { await store.flush(); if (!store.roomId) return; }      // 못 보낸 공연 순서가 남아 있으면 먼저 보낸다
  if (inSet && !idle()) return toast('재생과 편집을 마친 뒤 다시 눌러요.');
  for (const k of Object.keys(shelf)) delete shelf[k];
  store.forgetGallery?.();
  await store.refresh(true, inSet ? idle : undefined);
  if (inSet && !idle()) return;
  await draw();
  toast('새로 불러왔어요');
}
const help = coach({
  practice: store.mode === 'local', alone, inSet,
  status: () => ({ playing: player.playing, connected: concert.state === 'on',
    real: concert.state === 'on' && !concert.fake, running: !!queue && !queue.wait && player.playing,
    queued: !!queue, opening: concert.state === 'opening' }),
  goTab, say: toast, blocked: () => concert.state === 'on' && !concert.fake && (queue || player.playing || player.starting),
  screen: () => inBot && tab === 'robots' ? 'bot' : tab === 'songs' && me?.role !== 'teacher' ? 'student' : tab
});
let opening = true;      // 연습 모드는 화면을 열면 바로 선생님으로 들어간다. «나가기»를 누른 뒤에는 누구로 들어갈지 고른다
let moreSongsOpen = false, showOptOpen = false, moveOpen = false, wayOpen = false;
const songOptOpen = new Set();
function resetView() {
  concert.out.clear(); concert.byTeam.clear();      // 다른 방의 로봇은 쉬지 않는다
  player.drop(); open = null; tab = 'songs'; shelfOf = 'mine'; inBot = false; sel = {};
  moreSongsOpen = showOptOpen = addOpen = storedOpen = moveOpen = wayOpen = false; songOptOpen.clear();
  if (inSet) { built = null; cache.clear(); delete shelf.class; delete shelf.school; }
}
async function leaveSet(action) {
  if (dialogBlocked() || !leaving()) return;
  if (calib.robot.dirty && !confirmIdle('맞추던 로봇 보정값을 아직 저장하지 않았어요. 그냥 나갈까요?')) return;
  player.pause();
  try { await player.flushDelay(); } catch { /* 저장 실패는 시차 입력칸에서 알려 줘요. */ }
  if (concert.state !== 'off') await concert.close();
  await store[action]();
  if (calib.robot.dirty) { calib.take(calib.fresh()); prefs.removeItem('bigshow.cal'); }
  resetView();
  await start();
}
/* 그리는 동안 다른 탭을 누르면 나중에 누른 것만 남긴다. 먼저 그리던 것은 새 화면이 다 그려질 때까지 기다린다 */
let drawTurn = 0, drawing = null;
const stale = turn => turn !== drawTurn;
function draw() {
  const run = drawing = drawNow(++drawTurn);
  return run;
}
async function drawNow(turn) {
  if (inSet) setUI.stop();
  await player.flushDelay()?.catch(() => {});      // 시차를 저장하는 중이면 앞 시차로 그리지 않게 기다린다. 실패는 시차 칸에서 알린다
  me = await store.me(); if (!me && store.mode === 'local' && (opening || !store.people().length)) { await store.enter(); me = await store.me(); } opening = false; roster = me ? await store.robots() : []; if (me) { calib.moved(); concert.team = (await store.show()).team; } if (me && me.role !== 'teacher' && ['show', 'room'].includes(tab)) tab = 'songs'; if (stale(turn)) return drawing;
  const teacher = me?.role === 'teacher', y = $('side').scrollTop; program = null;
  const was = document.body.dataset.tab, at = !me ? '' : tab === 'robots' && inBot ? 'cal' : tab; document.body.dataset.tab = at; if (at !== 'cal') { if ((calib.link || calib.state === 'opening') && !calib.putting) await calib.close(); stage.mark([]); if (was === 'cal') calib.view('iso'); }
  const galleryView = open?.kind === 'gallery' && open;
  if (stale(turn)) return drawing;
  const body = me ? [await ({ songs, robots: inBot ? bot : robots, show, room })[tab]()].flat().filter(Boolean) : [await login()], files = teacher && await fileBar();
  if (stale(turn)) return drawing;
  if (galleryView && galleryView !== open) return;
  $('top').replaceChildren(h('h1', { class: 'sbTitle' }, '🎪', h('span', {}, h('b', {}, '빅 공연'), ' · 로봇 스튜디오'), '🕷'), ...[
    me && h('nav', { class: 'modeTabs', 'aria-label': '할 일' }, Object.entries(TABS).filter(([k]) => teacher || !['show', 'room'].includes(k)).map(([k, t]) => h('button', { type: 'button', 'aria-current': k === tab ? 'page' : null, onclick: act(async () => { await goTab(k); }) }, t))),
    me && h('div', { class: 'who' }, h('b', {}, inSet && teacher ? '👑 방장' : alone() ? '🧪 연습 모드' : me.nick), inSet && h('span', { class: 'small dim' }, place(store.roomId)), store.mode === 'local' && h('span', { class: 'small dim' }, '이 브라우저에만 저장돼요'), teacher && me.nick !== '선생님' && h('span', { class: 'tag' }, '선생님'), h('span', { class: 'grow' }), help.button(), store.mode !== 'local' && at !== 'cal' && btn('🔄', reloadRoom, '', { title: '다른 컴퓨터에서 바뀐 것 불러오기', 'aria-label': '새로 고침' }), !alone() && btn('나가기', async () => {
      if (inSet) {
        const kept = store.isHost || !store.connected ? 0 : (await store.songs()).filter(s => s.owner === me.id).length;
        if (store.isHost && store.connected && !confirmIdle('나가면 방장 링크로 다시 들어와야 해요. 나갈까요?')) return;
        if (kept && !confirmIdle(`맡은 곡이 ${kept}개 있어요. 나갔다 오면 다른 사람이 되어서 이 곡들을 못 고쳐요. 잠깐 쉬는 거라면 나가지 말고 창만 닫아요. 그래도 나갈까요?`)) return;
        return leaveSet('logout');
      }
      if (dialogBlocked()) return;
      if (!leaving()) return;
      if (calib.robot.dirty && !confirmIdle('맞추던 로봇 보정값을 아직 저장하지 않았어요. 그냥 나갈까요?')) return;
      if (!player.draft && !calib.robot.dirty && (store.mode === 'sheet' || concert.state === 'on') && !confirmIdle('방에서 나갈까요?')) return;
      player.pause();
      try { await player.flushDelay(); } catch { /* 저장 실패는 시차 입력칸에서 알려 줘요. */ }
      if (concert.state !== 'off') await concert.close();
      if (calib.robot.dirty) { calib.take(calib.fresh()); prefs.removeItem('bigshow.cal'); }
      try { await store.logout(); } catch (e) { if (!confirm(`공연 순서를 저장하지 못했어요. ${e.message} 저장하지 않고 나갈까요?`)) return; await store.logout(true); } resetView(); await draw();
    })),
    files].filter(Boolean));
  $('view').replaceChildren(...body);
  help.draw(me);
  if (store.unsaved) { store.unsaved = false; toast('방 정보를 저장하지 못했어요. 창을 닫으면 다시 들어와야 해요.', true); }
  $('side').scrollTop = y; player.loopB.disabled = !!queue;
  const readOnly = !!program?.tracks[0]?.readOnly;
  player.songB.disabled = songLock();
  player.delay.disabled = readOnly;
  player.playB.classList.toggle('pri', tab !== 'show');
  showStage(); if (program && (tab === 'show' || tab === 'songs' && shelfOf === 'mine')) syncMusic(program.tracks[0].song);
}
/* ---- 공연을 통째로 파일에 담고 불러오기 ---- */
const filedKey = () => store.mode + ':' + (store.roomId || ''), filed = () => { try { return JSON.parse(prefs.getItem('bigshow.filed')) || {}; } catch { return {}; } };
const setFiled = now => prefs.setItem('bigshow.filed', JSON.stringify({ ...filed(), [filedKey()]: backup.stamp(now) }));
const everything = async () => ({ songs: await store.songs(), show: await store.show(), robots: await store.robots(), rest: restOf(), adjust: concert.adjust });
function fileStatus(bar, now) {
  if (store.mode !== 'local') return;
  const ok = !player.delayT && !player.delaySave && filed()[filedKey()] === backup.stamp(now);
  bar.lastElementChild.textContent = ok ? '✓ 저장했어요' : '● 저장 안 한 변경';
}
player.onDelay = concert.onAdjust = act(async () => {
  const bar = $('fileBar');
  if (store.mode === 'local' && bar && !bar.firstElementChild.disabled) fileStatus(bar, player.delayT || player.delaySave ? null : await everything());
});
async function fileBar() {
  const now = await everything(), any = now.songs.length + now.robots.length > 0, local = store.mode === 'local';
  const bar = h('div', { class: 'who fileBar', id: 'fileBar' }, btn('💾 파일로 저장', saveFile, '', { disabled: !any, title: '곡·음원·공연 순서·로봇 보정값·설정을 파일 하나로 내려받아요' }),
    filePick('📂 불러오기', '.json', async ([f]) => { if (f) await openFile(f); }, false, '', { title: '파일로 저장해 둔 공연을 불러와요' }), any && local && h('span', { class: 'small dim' }));
  if (any && local) fileStatus(bar, now);
  return bar;
}
function fileReady() {
  if (loading || queue || calib.flashing || calib.putting || concert.state === 'flash') throw new Error('공연하거나 프로그램을 넣거나 파일을 불러오는 중이에요. 끝난 뒤에 해 주세요.');
  if (player.playing || player.starting) player.pause(); player.flushDraft(); return player.flushDelay();
}
async function saveFile() {
  await fileReady();
  if (player.draft && !confirmIdle('고친 코드를 아직 «💾 저장»하지 않았어요. 그 코드는 빼고 파일로 저장할까요?')) return;
  if (calib.robot.dirty && !confirmIdle('맞추던 로봇 보정값을 아직 저장하지 않았어요. 그 값은 빼고 파일로 저장할까요?')) return;
  let late = ''; try { await store.flush?.(); } catch (e) { console.error(e); late = ' 공연 순서는 아직 시트에 못 보냈어요. 인터넷이 이어지면 저절로 보내요.'; } toast('파일을 만드는 중…');
  const now = await everything(), made = await backup.make(now, { chips: allChips() }), d = new Date(), day = `${d.getMonth() + 1}월${d.getDate()}일_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  save(`${now.show.title.replace(/[\\/:*?"<>|\s]+/g, '_')}_${day}.빅공연.json`, made.text);
  if (!made.missing.length) setFiled(now);
  if (!player.draft) await draw();
  toast((made.missing.length ? `파일로 저장했어요. 이 컴퓨터에 음악 파일이 없는 곡은 음악을 빼고 담았어요: ${made.missing.join(', ')}` : `파일로 저장했어요. 곡 ${now.songs.length}개${made.music ? `, 음악 파일 ${made.music}개` : ''}, 로봇 ${now.robots.length}대가 들어 있어요`) + late, made.missing.length > 0 || !!late);
}
async function openFile(f, body) {
  /* 불러오는 동안 새로 고친 것이 묻히지 않게 만지는 곳을 잠근다 */
  const lock = on => { loading = on; for (const id of ['side', 'pouchBox', 'shTl']) $(id).inert = on; };
  const saving = fileReady();
  lock(true);
  try { await saving; body ??= await f.text(); } finally { lock(false); }
  const file = backup.read(body); if (!file) throw new Error('빅 공연에서 저장한 파일이 아니에요. 스튜디오 공연 파일은 «🎵 곡 → 📂 파일»로 가져와요.');
  if (!leaving()) return;
  if (calib.robot.dirty && !confirmIdle('맞추던 로봇 보정값을 아직 저장하지 않았어요. 그냥 불러올까요?')) return;
  let prepared; const before = unkept; lock(true);
  try {
    const go = await askLoad(file); if (!go) return;
    if (store.mode !== 'local') await store.refresh(true);
    prepared = await backup.plan(store, file);
    player.drop(); open = null; toast('불러오는 중…');
    const got = await backup.load(store, file, go, prepared); prefs.setItem('bigshow.rest', file.show.rest); if (go.adjust) concert.setAdjust(file.show.adjust); if (go.robots) addChips(file.memory.chips);
    if (go.robots && calib.robot.dirty) { calib.take(calib.fresh()); prefs.removeItem('bigshow.cal'); }
    const now = await everything(), loaded = prepared.ids.map(id => now.songs.find(s => s.id === id)).filter(Boolean), lost = unkept > before, gone = await backup.noMusic(loaded, undefined, k => store.hasMusic(k));
    if (!got.broken && !gone.length && !lost && backup.matches(now, file, prepared.ids)) setFiled(now);
    tab = 'show'; inBot = false; sel.show = 0; built = null; player.musicText = null; await draw();      // 음악 파일이 새로 생겼을 수 있으니 다시 찾는다
    loaded.forEach(syncMusic);
    toast(lost ? '곡은 불러왔지만 ' + UNKEPT : got.broken ? `불러왔지만 음악 파일 ${got.broken}개는 깨져 있어요. 그 곡은 음악을 다시 골라 주세요.` : gone.length ? `불러왔어요. 파일에 음악이 들어 있지 않은 곡이 있어요. 음악을 다시 골라 주세요: ${gone.join(', ')}` : `불러왔어요. 곡 ${got.added}개를 새로 넣었어요` + (got.robots ? `, 로봇 ${got.robots}대를 맞췄어요` : ''), lost || got.broken > 0 || gone.length > 0);
  } catch (e) {
    await draw();
    const retry = /곡까지|곡이 너무 (많|길)/.test(e.message) ? '' : ' 같은 파일을 다시 불러오면 이어서 넣어요.';
    throw new Error('끝까지 불러오지 못했어요. ' + e.message + retry);
  } finally { lock(false); }
}
function askLoad(file) {
  return new Promise(done => {
    const ms = v => (v > 0 ? '+' : '') + v + 'ms';
    const adjust = concert.adjust !== file.show.adjust && h('input', { type: 'checkbox', checked: concert.adjust === 0 });
    const over = file.robots.some(r => r.no > store.most);      // 이 방의 시트가 받지 못하는 번호
    let result; const bots = h('input', { type: 'checkbox', disabled: over, checked: !over && (file.robots.length > 0 || file.show.team !== 0) }), box = h('dialog', { class: 'sheet', 'aria-label': '공연 불러오기', onclose: () => { box.remove(); done(result); } },
      h('div', { class: 'row' }, h('h2', { class: 'grow' }, '📂 공연 불러오기'), h('button', { type: 'button', 'aria-label': '닫기', onclick: () => box.close() }, '✕')),
      h('section', { class: 'sbSec' }, h('h2', {}, file.show.title), h('p', { class: 'small dim' }, (file.savedAt ? when(file.savedAt) + '에 저장 · ' : '') + `곡 ${file.songs.length}개 · 음악 파일 ${file.music.length}개 · 로봇 ${file.robots.length}대`),
        h('p', {}, '공연 이름과 순서, 곡 사이 쉬는 시간은 파일에 있는 것으로 바뀌어요. 지금 있는 곡은 지워지지 않아요.'),
        adjust && h('label', { class: 'row' }, adjust, `공연장 시차도 바꾸기 (${ms(concert.adjust)} → ${ms(file.show.adjust)})`),
        h('label', { class: 'row' }, bots, '로봇 정보도 불러오기'), over && h('p', { class: 'small' }, `⚠ 이 방에는 로봇을 ${store.most}번까지만 둘 수 있어서, 로봇 정보는 불러올 수 없어요.`), h('p', { class: 'small dim' }, `팀 번호를 ${file.show.team}번으로 바꾸고 로봇 보정값과 마이크로비트 번호 기록도 불러와요. 다른 사람의 공연이라면 꺼요.`)),
      h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => box.close() }, '그만두기'), h('span', { class: 'grow' }), h('button', { type: 'button', class: 'pri big', onclick: () => { result = { robots: bots.checked, adjust: adjust && adjust.checked }; box.close(); } }, '불러오기')));
    document.body.append(box); box.showModal();
  });
}
async function goTab(k) {
  if (k === tab && !open && !inBot) return;
  if (dialogBlocked()) return;
  if (!leaving()) return;
  if (tab === 'robots' && inBot && calib.robot.dirty && !confirmIdle('맞추던 로봇 보정값을 아직 저장하지 않았어요. 그냥 넘어갈까요?')) return;
  player.drop(); tab = k; open = null; inBot = false; $('side').scrollTop = 0; await draw(); await fresh();
}
const field = (label, props) => { const i = h('input', props); return [h('label', { class: 'f' }, label, i), i]; };
const box = (title, ...kids) => h('section', { class: 'sbSec' }, title && h('h2', {}, title), h('div', { class: 'stack' }, kids));
const card = (on, choose, ...kids) => { const c = h('div', { class: 'card' + (on ? ' sel' : '') }, kids); if (choose) c.onclick = e => { if (!e.target.closest('button,select,input,label,a,summary')) act(choose)(); }; return c; };
const songCard = (s, key, more, detail) => { const on = sel[key] === s.id, go = async () => { if (on) { await player.toggle(); return; } if (!leaving()) return; player.drop(); sel[key] = s.id; await draw(); };
  return card(on, go, h('button', { type: 'button', class: 't', 'aria-pressed': on, title: on ? '재생 / 멈춤' : '무대에 올리기', onclick: act(go) }, h('b', {}, s.title), key === 'shared' && !inSet && h('span', { class: 'small' }, s.author + ' · '), songInfo(s)), more, on && detail && h('div', { class: 'more' }, detail)); };

const setUI = inSet && setRoomUI(store, { box, card, field, draw, leave: leaveSet, enter: async () => {
    tab = store.isHost ? 'room' : 'songs';
    $('side').scrollTop = 0;
    await draw();
  } });

/* 사용법(튜토리얼)은 새 탭으로 연다 — 하던 일을 잃지 않게 */
const guide = (label = '❓ 사용법', to = '', cls = '') => h('a', { class: 'file' + (cls ? ' ' + cls : ''), href: 'guide/' + to, target: '_blank', rel: 'noopener', title: '그림으로 따라 하는 사용법' }, label);
let making = false;      // 구글 시트: 선생님 계정 만들기 화면
async function login() {
  if (inSet) return setUI.login();
  if (store.mode === 'local') return box('🧪 연습 방에 들어가기', h('p', { class: 'dim' }, '누구로 들어갈지 눌러요. 연습이라 비밀번호가 없어요.'), h('div', { class: 'stack' }, store.people().map(u => btn(`${u.role === 'teacher' ? '👩‍🏫' : '🙋'} ${u.nick}`, async () => { await store.enter(u.id); await draw(); }, u.role === 'teacher' ? 'pri big' : 'big'))), h('div', { class: 'row' }, guide('❓ 처음이에요 — 사용법 보기')));
  const keep = h('input', { type: 'checkbox' });
  const sheet = store.mode === 'sheet', room = await store.hasRoom(), reset = making && room, first = reset || !room, [l1, id] = field(reset ? '선생님 아이디 (원래 쓰던 아이디)' : '아이디 (영어·숫자)', { required: true, value: first ? 'teacher' : '', autocomplete: 'username', autocapitalize: 'off' }), [l2, pin] = field(first ? '새 비밀번호 (4글자 이상, 직접 정해요)' : '비밀번호', { required: true, type: 'password', minLength: 4, autocomplete: first ? 'new-password' : 'current-password' }), [l3, nick] = field('별명 (실명 말고요)', { required: !room, maxLength: 12, value: first ? '선생님' : '' }), [l4, code] = field('선생님 확인 번호 (구글 시트 «설정» 탭에 있어요)', { required: first && sheet, inputMode: 'numeric', autocomplete: 'off' });
  return box(reset ? '🔑 선생님 비밀번호 새로 만들기' : first ? '🎪 공연 방 만들기' : '🔑 들어가기', h('p', { class: 'dim' }, reset ? '구글 시트 위쪽 메뉴 «🎪 빅 공연 → 선생님 확인 번호 새로 만들기»로 새 번호를 만든 뒤 «설정» 탭의 번호를 넣어요. 원래 쓰던 선생님 아이디를 쓰면 비밀번호만 바뀌고 곡과 학생은 그대로 남아요.' : first ? '선생님 계정을 먼저 만들어요. 학생 계정은 들어간 뒤 «우리 방»에서 만들어요. 아이디와 별명은 그대로 두셔도 돼요.' : '선생님께 받은 아이디와 비밀번호를 써요.'),
    h('form', { onsubmit: act(async () => { if (first) await store.openRoom(id.value, nick.value, pin.value, code.value, keep.checked); else await store.login(id.value, pin.value, keep.checked); making = false; await draw(); }) }, first && sheet && l4, l1, !room && l3, h('div', { class: 'row' }, l2, peekPin(pin)), h('label', { class: 'row small keep' }, keep, '이 컴퓨터에서 로그인 유지 (30일)'), h('p', { class: 'small dim' }, '여럿이 쓰는 컴퓨터에서는 켜지 마세요. «나가기»를 누르면 풀려요.'), h('button', { class: 'pri big' }, reset ? '비밀번호 바꾸기' : first ? '방 만들기' : '들어가기')),
    sheet && room && h('p', { class: 'small' }, btn(making ? '← 들어가기' : '선생님 비밀번호를 잊었어요', () => { making = !making; return draw(); }, 'small')),
    h('div', { class: 'row' }, guide('❓ 처음이에요 — 사용법 보기'), sheet && h('a', { class: 'file', href: '?practice=1', title: '이 브라우저에만 저장되는 연습 방이에요. 진짜 방에는 영향이 없어요' }, '🧪 연습 모드로 해 보기')));
}

async function addSongs(list, say) {
  if (list.length) {
    for (const s of list) if (s.studioAudio) await music.find(s);
    const added = await store.addSongs(list);
    const mineNow = (await store.songs()).filter(s => added.includes(s.id));
    if (mineNow.length && !player.draft) sel.mine = mineNow.sort((a, b) => b.updated - a.updated)[0].id;
    toast(say || `${list.length}곡을 가져왔어요`);
    mineNow.forEach(syncMusic);
    if (!open) moreSongsOpen = false;
  }
  await draw();
  if (list.length) help.imported();
}
function pickHere(found) {      // 이 브라우저의 스튜디오에서 찾은 곡 고르기
  if (!found.length) { toast('이 브라우저의 스튜디오에서 저장한 공연을 찾지 못했어요. 스튜디오 공연 탭에서 «파일로 내보내기»를 한 뒤 파일로 가져와 주세요.', true); return; }
  player.peek(null); open = { pick: found }; return draw();
}
const close = () => btn('닫기', () => { player.peek(null); open = null; return draw(); });
const makeSong = () => addSongs([{ title: '새 곡', tempo: 20, audioName: '', sections: [{ name: '구간 1', start: 0, end: 10, off: 0, code: '' }], updated: 0 }], '새 곡을 만들었어요');
async function songs() {
  if (inSet && store.isHost) { shelfOf = 'mine'; return mine(); }      // 방장은 모든 곡을 고치므로 목록이 하나면 된다
  if (alone()) { shelfOf = 'mine'; return mine(); }
  const pick = (k, t) => h('button', { type: 'button', 'aria-pressed': k === shelfOf, onclick: act(async () => { if (k === shelfOf || !leaving()) return; player.drop(); shelfOf = k; open = null; await draw(); }) }, t);
  return [h('div', { class: 'seg', role: 'group', 'aria-label': '누구 곡' }, pick('mine', inSet ? '🎵 내가 맡은 곡' : '🎵 내 곡'), pick('shared', inSet ? '👀 방의 모든 곡' : me.role === 'teacher' ? '👀 학생 곡' : '👀 친구 곡')), await (shelfOf === 'mine' ? mine : shared)()].flat();
}
async function setCards(list, key) {
  const names = new Map((await store.members()).map(u => [u.id, u.nick]));
  names.set('host', '👑 방장');
  const change = async s => {
    if (dialogBlocked() || !leaving()) return;
    if (s.owner) await store.release(s.id);
    else await store.claim(s.id);
    player.drop();
    sel[key] = s.id;
    await draw();
  };
  return h('div', { class: 'cards' }, list.map(s => {
    const mine = s.owner === me.id;
    const owner = s.owner && h('span', { class: 'tag' + (mine ? ' on' : '') }, (names.get(s.owner) || '친구') + ' 담당');
    const action = !s.owner || mine ? btn(mine ? '그만 맡기' : '🙋 내가 맡기', () => change(s), mine ? '' : 'pri') : null;
    return songCard(s, key, [musicTag(s), owner, action], sel[key] === s.id && canSave(s) && detail(s));
  }));
}
async function mine() {
  const turn = drawTurn;
  const songs = (await store.songs()).filter(s => s.owner === me.id || (inSet && store.isHost)).sort(byName), now = songs.find(s => s.id === sel.mine) || songs[0]; if (stale(turn)) return []; sel.mine = now?.id; if (now) program = songProgram(now); const go = (label, o, cls = '') => btn(label, () => { player.peek(null); open = open?.kind === o.kind ? null : o; return draw(); }, 'big ' + cls + (open?.kind === o.kind ? ' on' : ''), { 'data-pick': o.kind, 'aria-expanded': open?.kind === o.kind });
  const picker = [h('div', { class: 'tiles' },
    go('🎵 기존 곡', { kind: 'examples' }, songs.length || open ? '' : 'pri '),
    btn('＋ 새 곡', async () => { if (leaving()) { player.drop(); await makeSong(); player.openCode(true); } }, 'big'),
    filePick('📂 파일', '.json,.txt', async files => {
      const got = []; let error;
      for (const f of files) {
        const body = await f.text();
        if (backup.read(body, files.length > 1)) {
          if (me.role !== 'teacher') throw new Error('공연 파일은 방장만 불러올 수 있어요.');
          return openFile(f, body);
        }
        try { got.push(...readFile(f.name, body).songs); } catch (e) { error ??= e; }
      }
      if (error) throw error;
      if (!got.length) throw new Error('이 파일에는 곡이 없어요');
      await addSongs(got);
    }, true, 'big'),
    btn('🕷 스튜디오', async () => pickHere((await readHere()).songs), 'big' + (open?.pick ? ' on' : ''), { 'data-pick': 'studio', title: '이 브라우저의 로봇 스튜디오에서 만든 공연', 'aria-expanded': !!open?.pick }),
    go('🖼 갤러리', { kind: 'gallery', where: 'world' }),
    go('📋 붙여 넣기', { kind: 'paste' })),
    open?.kind === 'paste' && paste(), open?.kind === 'examples' && await exampleList(songs), open?.kind === 'gallery' && await galleryList(), open?.pick && [h('div', { class: 'cards' }, open.pick.map(s => card(false, null, h('div', { class: 't' }, h('b', {}, s.title), h('span', { class: 'small dim' }, `구간 ${s.sections.length}개 · ${s.tempo}ms · ${s.from || ''} ${when(s.updated)}`)), btn('가져오기', async () => { open = null; await addSongs([s]); }, 'pri')))), h('div', { class: 'row' }, close())]];
  const more = h('details', { id: 'moreSongs', class: 'tune', open: moreSongsOpen || !!open, ontoggle: e => { if (!open) moreSongsOpen = e.target.open; else if (!e.target.open) { moreSongsOpen = false; player.peek(null); open = null; draw(); } } }, h('summary', {}, '＋ 곡 더 가져오기'), h('div', { class: 'stack' }, picker));
  const title = inSet ? (store.isHost ? '방의 모든 곡' : '내가 맡은 곡') : `내 곡${songs.length ? ' ' + songs.length : ''}`;
  if (songs.length) return [box(title, more, inSet && store.isHost && h('p', { class: 'small dim' }, '넣은 곡은 «👥 우리 방»에서 나눠 맡아요.'), inSet ? await setCards(songs, 'mine') : h('div', { class: 'cards' }, songs.map(s => songCard(s, 'mine', [musicTag(s), s.shared && h('span', { class: 'tag on' }, '친구에게 보임')], sel.mine === s.id && detail(s)))))];
  return [box('곡 가져오기', picker), box(title, h('p', { class: 'empty' }, inSet && !store.isHost ? '«👀 방의 모든 곡»에서 «🙋 내가 맡기»를 누르거나 위에서 가져와요.' : '위에서 «🎵 기존 곡»을 눌러 골라요.'))];
}
/* 스튜디오에 있던 곡들: 코드·구간·유튜브 음악·시차까지 한 번에 */
async function exampleList(songs) {
  const all = await examples(), left = all.filter(x => !songs.some(s => s.title === x.title.slice(0, 40)));
  return [h('p', { class: 'small dim' }, '음악도 함께 들어 있어요.'), h('div', { class: 'cards tall' }, all.map(x => card(false, null, h('div', { class: 't' }, h('b', {}, x.title), h('span', { class: 'small dim' }, `빠르기 ${x.tempo === 20 ? '빠름' : '느림'}` + (left.includes(x) ? '' : ' · 내 곡에 있어요'))), btn('가져오기', async () => { if (!leaving()) return; player.drop(); await addSongs([exampleSong(x, M)]); }, '', { 'aria-label': `${x.title} 가져오기` })))),
    h('div', { class: 'row' }, left.length > 1 && btn(`모두 가져오기 (${left.length}곡)`, async () => { if (!leaving()) return; player.drop(); open = null; await addSongs(left.map(x => exampleSong(x, M))); }), close())];
}
const shelf = {};      // 읽은 갤러리는 1분 동안 다시 읽지 않는다
async function galleryList() {
  const at = open, id = store.roomId, ban = store.roomInfo?.ban;
  const here = () => open === at && id === store.roomId && ban === store.roomInfo?.ban;
  const link = inSet ? (await store.gallery().catch(() => null)) ?? null : undefined;
  if (!here()) return [];
  useRoom(link);
  const scoped = at.where === 'class' || at.where === 'school';
  const key = scoped ? galleryKey() : null;
  const retry = message => h('div', { class: 'row' }, h('p', { class: 'issue' }, message), btn('다시 읽기', () => draw()));
  const warning = inSet && !hasRoom() && retry('방의 갤러리를 읽지 못했어요.');
  const tabs = { world: '모두', ...(hasRoom() ? { class: '우리 반', school: '우리 학교' } : {}), mine: '내 보관함' }, body = h('div', { class: 'stack' }, h('p', { class: 'small dim' }, '갤러리를 여는 중…')), find = h('input', { type: 'search', placeholder: '이름으로 찾기', 'aria-label': '갤러리에서 찾기', value: at.find || '', oninput: () => { at.find = find.value; at.more = 0; fill(); } });
  const current = () => {
    if (!here()) return false;
    if (!scoped || key && key === galleryKey()) return true;
    if (!key) return false;      // 읽지 못했다는 안내를 그대로 둔다
    player.peek(null);
    body.replaceChildren(retry('반이 바뀌었어요. 다시 읽어 주세요.'));
    return false;
  };
  let list = [], looking = null; const look = (b, code) => { if (!current()) return; const on = looking !== b; looking?.classList.remove('on'); looking?.setAttribute('aria-pressed', 'false'); looking = on ? b : null; if (on) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); if (player.playing || player.starting) player.pause(); } player.peek(on ? code : null); };
  const fill = () => { if (!current()) return; const q = (at.find || '').trim(), hit = list.filter(x => !q || (x.name + x.nick).includes(q)), n = 20 * ((at.more || 0) + 1); looking = null; player.peek(null);
    body.replaceChildren(hit.length ? h('div', { class: 'cards tall' }, hit.slice(0, n).map(x => card(false, null, h('div', { class: 't' }, h('b', {}, x.name), h('span', { class: 'small dim' }, [x.nick, mmss(x.show.sections.at(-1).end)].filter(Boolean).join(' · '))), musicTag(x.show), h('button', { type: 'button', title: '3D 로봇으로 미리 보기', 'aria-label': `${x.name} 미리 보기`, 'aria-pressed': false, onclick: e => look(e.currentTarget, x.show) }, '👁'), btn('가져오기', async () => { if (current() && leaving()) { player.drop(); await addSongs([x.show]); } }, 'pri', { 'aria-label': `${x.name} 가져오기` })))) : h('p', { class: 'empty' }, q ? '찾는 공연이 없어요.' : at.where === 'mine' ? '스튜디오 갤러리의 «내 공연 보관함»이 비어 있어요.' : '아직 올라온 공연이 없어요. 로봇 스튜디오 갤러리에 공연을 올리면 여기에 나와요.'), hit.length > n ? btn(`더 보기 (${hit.length - n}개 남음)`, () => { at.more = (at.more || 0) + 1; fill(); }) : ''); };
  const had = shelf[at.where], fresh = had && had.id === id && had.key === key && Date.now() - had.at < 60000;
  if (scoped && !key) body.replaceChildren(warning || retry('반 갤러리 연결을 확인해 주세요.'));
  else (fresh ? Promise.resolve(had.list) : gallery(at.where)).then(r => {
    if (!current()) return;
    if (!fresh && at.where !== 'mine') shelf[at.where] = { id, key, list: r, at: Date.now() };
    list = r; fill();
  }).catch(e => { store.forgetGallery?.(); if (current()) body.replaceChildren(retry(e.message)); });
  return [h('div', { class: 'row' }, Object.entries(tabs).map(([k, t]) => h('button', { type: 'button', class: k === at.where ? 'on' : null, 'aria-pressed': k === at.where, onclick: act(() => { open = { kind: 'gallery', where: k }; return draw(); }) }, t)), h('span', { style: 'flex:1;display:grid;min-width:110px' }, find)), !scoped && warning, body, h('div', { class: 'row' }, close())];
}
function detail(s) {
  const keep = async (f, undo) => { try { await store.updateSong(s.id, f); } catch (e) { undo(); throw e; } };      // 저장하지 못했으면 칸도 저장된 값으로 돌려놓는다
  const [l, title] = field('곡 제목', { value: s.title, maxLength: 40, onchange: act(async () => { const v = title.value.trim(); if (!v || v === s.title) { title.value = s.title; return; } await keep({ title: v }, () => { title.value = s.title; }); toast('제목을 바꿨어요'); await draw(); }) }), tempo = h('select', { onchange: act(async () => { await keep({ tempo: +tempo.value }, () => { tempo.value = s.tempo; }); toast('빠르기를 바꿨어요'); await draw(); }) }, [20, 25].map(v => h('option', { value: v, selected: v === s.tempo }, `${v === 20 ? '빠름' : '느림'}`)));
  return [issues(measure(s)), !measure(s).works && h('p', { class: 'small dim' }, '코드 주머니에서 «＋ 블록 넣기»를 눌러요.'), !s.audioName && measure(s).works > 0 && h('p', { class: 'small dim' }, '음악이 없어요. 아래 «🎵 음원 넣기»로 넣어요.'), !inSet && !alone() && h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: s.shared, onchange: act(async e => { const box = e.target; await keep({ shared: box.checked }, () => { box.checked = s.shared; }); toast(e.target.checked ? '이제 우리 방 친구들에게 보여요' : me.role === 'teacher' ? '이제 나만 볼 수 있어요' : '이제 친구에게는 안 보여요. 선생님은 볼 수 있어요'); await draw(); }) }), '친구에게 이 곡 보여 주기'),
    h('details', { class: 'tune', open: songOptOpen.has(s.id), ontoggle: e => { if (e.target.open) songOptOpen.add(s.id); else songOptOpen.delete(s.id); } }, h('summary', {}, '⚙ 곡 설정'),
      h('div', { class: 'stack' }, h('div', { class: 'row' }, l, h('label', { class: 'f' }, '빠르기', tempo)),
        h('div', { class: 'row' }, h('span', { class: 'grow' }),
          btn('📋 전체 코드 복사', async () => { player.flushDraft(); const k = player.tracks[0], now = !!player.drafts[0] && k?.song.id === s.id; await copyText(codeOf(now ? k.song : s)); toast((now ? '아직 저장하지 않은 것까지 복사했어요.' : '복사했어요.') + ' 스튜디오에 붙여 넣을 수 있어요'); }),
          (!inSet || store.isHost || s.author === me.nick) && btn('지우기', async () => { if (confirmIdle(`«${s.title}»을 지울까요? 되돌릴 수 없어요.`)) { await store.removeSong(s.id); player.drop(); await draw(); } }, 'warn'))))];
}
function paste() {
  const [l, title] = field('곡 제목', { maxLength: 40 }), ta = h('textarea', { rows: 8, style: 'width:100%;font:12px/1.4 Consolas,monospace', placeholder: 'Work(-40, -70, 0, 40, 70, 0, 40, 70, 0, -40, -70, 0, 8)\nbasic.pause(1200)', 'aria-label': '코드' });
  return [l, ta, h('div', { class: 'row' }, btn('내 곡에 넣기', async () => { if (!/\bWork\s*\(/.test(ta.value)) throw new Error('Work( 로 시작하는 동작 코드가 없어요. 로봇 스튜디오에서 전체 코드를 복사해 여기에 붙여 넣어 주세요.'); open = null; await addSongs([songFromCode(ta.value, title.value.trim())]); }, 'pri'), close())];
}
async function shared() {
  const turn = drawTurn;
  if (inSet) {
    const list = (await store.songs()).sort(byName);
    if (stale(turn)) return [];
    const now = list.find(s => s.id === sel.shared) || list[0];
    sel.shared = now?.id;
    if (now) program = songProgram(now);
    return box('👀 방의 모든 곡', h('p', { class: 'small dim' }, store.isHost ? '방장은 모든 곡을 고칠 수 있어요.' : '맡은 곡만 고칠 수 있어요.'),
      list.length ? await setCards(list, 'shared') : h('p', { class: 'empty' }, '아직 이 방에 곡이 없어요.'));
  }
  const songs = (await store.songs()).filter(s => s.owner !== me.id && (s.shared || me.role === 'teacher')).sort((a, b) => a.author.localeCompare(b.author, 'ko') || byName(a, b)), now = songs.find(s => s.id === sel.shared) || songs[0]; if (stale(turn)) return []; sel.shared = now?.id; if (now) program = songProgram(now);
  return box(me.role === 'teacher' ? '👀 학생들이 만든 곡' : '👀 친구가 보여 준 곡', h('p', { class: 'small dim' }, me.role === 'teacher' ? '학생들이 만든 곡이 모두 보여요. «친구에게 이 곡 보여 주기»를 켠 곡은 학생들끼리도 봐요.' : '친구가 «친구에게 이 곡 보여 주기»를 켠 곡이에요. 고쳐 보고 내 곡으로 저장할 수 있어요.'),
    songs.length ? h('div', { class: 'cards' }, songs.map(s => songCard(s, 'shared', [musicTag(s), h('span', { class: 'tag' + (s.shared ? ' on' : '') }, s.shared ? '친구에게 보임' : '친구에겐 안 보임')], h('div', { class: 'row' }, btn('📥 내 곡으로 복사', async () => { await store.addSong({ ...s, title: s.title.slice(0, 35) + ' 복사', copyOf: s.id }); help.imported(); toast('내 곡에 복사했어요. «🎵 내 곡»에서 볼 수 있어요'); }, 'pri'))))) : h('p', { class: 'empty' }, me.role === 'teacher' ? '아직 학생이 만든 곡이 없어요. «👥 우리 방»에서 학생 계정을 만들어 나눠 주면 학생들이 만든 곡이 여기에 모여요.' : '아직 친구가 보여 준 곡이 없어요. 친구가 곡에서 «친구에게 이 곡 보여 주기»를 켜면 여기에 나와요.'));
}

/* ---- 🤖 로봇: 컨트롤러 하나 → 로봇들 ---- */
const noList = () => Array.from({ length: store.most }, (_, i) => i + 1);
let botCells = new Map(), kidsKey = '', kidsBox = null;
let adding = 0;      // «＋ 로봇 추가»를 펼쳤을 때 고른 «모두 몇 대». 0 = 접힘
const plainName = no => no + '번 로봇';
const botTitle = r => r.name.startsWith(r.no + '번') ? r.name : `${r.no}번 ${r.name}`;
/** 만들기만 하고 아직 맞추거나 넣은 적이 없는 로봇 */
const untouched = r => !!r.id && r.cal.every((v, i) => Math.round(v) === STD[i]) && !putState({ ...r, team: concert.team });
/** 모두 total 대가 되도록 빈 번호를 앞에서부터 채운다. 저장하지 않은 새 로봇이 있으면 그 번호의 로봇으로 이어 준다 */
async function makeBots(total) {
  const list = await store.robots(), used = new Set(list.map(r => r.no)), nos = noList().filter(n => !used.has(n)).slice(0, Math.max(0, total - list.length));
  if (!nos.length) { adding = 0; return draw(); }
  await store.saveRobots(nos.map(no => ({ no, name: plainName(no), role: 'A', cal: STD.slice() })));
  const saved = await store.robots(), r = calib.robot; adding = 0;
  if (r.dirty && !r.id) {
    const mine = saved.find(x => x.no === (nos.includes(r.no) ? r.no : !r.no || used.has(r.no) ? nos[0] : 0));
    if (mine) { Object.assign(r, { id: mine.id, updated: mine.updated, no: mine.no, name: r.name.trim() || mine.name }); calib.keep(); }
  }
  if (nos.length === 1) return openBot(saved.find(x => x.no === nos[0]));
  await draw(); toast(`로봇 ${nos.length}대를 만들었어요. 하나씩 눌러 연결해요`);
}
/** 이 로봇이 지금 공연할 수 있는가. 컨트롤러가 있으면 로봇의 대답을, 없으면 이 컴퓨터에서 넣은 기록을 본다 */
function botState(r, bots) {
  const b = bots?.find(x => x.no === r.no), put = r.id ? putState({ ...r, team: concert.team }) : '';
  if (b) return { tag: { ok: 'ok', go: 'on', bad: 'bad' }[b.cls] || '', say: b.say, note: [concert.note(b), !concert.fake && put === 'old' && '바뀐 값을 로봇에 다시 넣어야 해요', !concert.fake && r.id && !b.here && put === '' && '이 컴퓨터에서 넣은 기록이 없어요. 눌러서 확인해요'].filter(Boolean).join(' · ') };
  return { same: { tag: 'ok', say: '프로그램 넣음', note: '' }, old: { tag: 'bad', say: '다시 넣어야 해요', note: '프로그램이나 값, 팀 번호가 바뀌었어요' }, '': { tag: '', say: '넣은 기록 없음', note: '' } }[put];
}
/** 컨트롤러 아래에 달린 로봇 칸. 상황만 바뀌면 글자만, 로봇이 늘거나 줄면 칸을 다시 만든다 */
function paintBots() {
  if (tab !== 'robots' || inBot || !kidsBox) return; const on = concert.state === 'on', bots = on ? concert.robots() : null, list = [...roster].sort((a, b) => a.no - b.no), extra = (bots || []).filter(b => b.here && !list.some(r => r.no === b.no)).map(b => ({ no: b.no, name: '등록하지 않은 로봇', cal: STD.slice(), role: 'A' })), all = [...list, ...extra], key = JSON.stringify([on, all.map(r => [r.id, r.no, r.name, r.role]), calib.robot.dirty && calib.robot.id]);
  if (key !== kidsKey) { kidsKey = key; botCells = new Map(); const draft = calib.robot.dirty;
    kidsBox.replaceChildren(...all.map(r => { const tag = h('span', { class: 'tag' }), note = h('span', { class: 'small dim note' }), rest = on && btn('쉬기', () => concert.toggle(r.no), '', { title: '이 로봇만 공연에서 쉬게 하기', 'aria-label': `${r.no}번 ${r.name} 이 로봇만 공연에서 쉬게 하기` }); botCells.set(r.no, { tag, note, rest, r });
        return card(false, () => openBot(r), h('span', { class: 'no' }, r.no), h('button', { type: 'button', class: 't', title: '보정하고 프로그램 넣기', onclick: act(() => openBot(r)) }, h('b', {}, r.name), h('span', { class: 'small dim' }, r.id ? `역할 ${r.role}` + (draft && calib.robot.id === r.id ? ' · 맞추던 값이 있어요' : !on && untouched(r) ? ' · 눌러서 연결해요' : '') : '눌러서 우리 로봇에 넣기')), tag, rest, h('span', { class: 'dim', 'aria-hidden': 'true' }, '›'), note); }),
      ...(draft && !calib.robot.id ? [card(false, () => openBot(calib.robot), h('span', { class: 'no' }, '＋'), h('button', { type: 'button', class: 't', onclick: act(() => openBot(calib.robot)) }, h('b', {}, calib.robot.name || '새 로봇'), h('span', { class: 'small dim' }, '맞추던 값이 있어요. 이어서 하기')))] : []));
  }
  for (const c of botCells.values()) { const s = botState(c.r, bots), cls = 'tag ' + s.tag; if (c.tag.textContent !== s.say) c.tag.textContent = s.say; if (c.tag.className !== cls) c.tag.className = cls; if (c.note.textContent !== s.note) c.note.textContent = s.note; if (c.note.hidden !== !s.note) c.note.hidden = !s.note; if (c.rest) { const out = concert.out.has(c.r.no), t = out ? '깨우기' : '쉬기'; if (c.rest.textContent !== t) c.rest.textContent = t; const why = out ? '이 로봇을 다시 공연에 넣기' : '이 로봇만 공연에서 쉬게 하기'; if (c.rest.title !== why) { c.rest.title = why; c.rest.setAttribute('aria-label', `${c.r.no}번 ${c.r.name} ${why}`); } } }
}
concert.onPaint = paintBots; concert.onVisit = () => goTab('robots');
async function openBot(r) {
  const c = calib.robot, id = r.id || null; if (r !== c && c.dirty && (c.id || null) !== id && !confirmIdle(`${c.no ? c.no + '번 로봇의 ' : ''}맞추던 값을 아직 저장하지 않았어요. 그냥 넘어갈까요?`)) return;
  const useNew = inSet && id && c.id === id && c.dirty && c.updated !== r.updated &&
    confirmIdle('다른 사람이 이 로봇을 고쳤어요. 맞추던 값을 지우고 새 값을 불러올까요?');
  if (r !== c && ((c.id || null) !== id || !c.dirty || useNew)) calib.take(r); inBot = true; open = null; $('side').scrollTop = 0; await draw(); calib.go(0);
  calib.need = await songReach().catch(() => null); calib.paint();
}
calib.goTo = async r => { await openBot(r); if (calib.robot.id === r.id) await calib.meet(); };
/** 아무 마이크로비트나 꽂고 누르면, 몇 번 로봇인지 알아보고 그 화면을 연다 */
async function findBot() {
  if (!await calib.open(true)) return; if (tab !== 'robots') return calib.close(); const p = calib.past, i = calib.info, full = roster.length >= store.most, blank = (!p || full) && !p?.robot && [...roster].sort((a, b) => a.no - b.no).find(r => untouched(r) && r.id !== calib.robot.id); if (!p?.robot && !blank && full) { await calib.close(); throw new Error(`목록에 없는 마이크로비트예요. 로봇은 ${store.most}대까지라 더 넣을 수 없어요.`); }
  await openBot(p?.robot || blank || calib.fresh()); if (!inBot) return calib.close(); await calib.meet();
  toast(p?.robot ? `${p.no}번 «${p.robot.name}»${i?.no ? '이에요' : '으로 쓰던 마이크로비트예요'}` : blank ? `처음 보는 마이크로비트예요. 아직 안 쓴 ${blank.no}번으로 시작해요` : '처음 보는 마이크로비트예요. 새 로봇으로 시작해요');
}
async function robots() {
  const turn = drawTurn, list = roster, show = await store.show(), free = noList().filter(n => !list.some(r => r.no === n)), teacher = me.role === 'teacher';
  const addCals = async cals => { const left = [...free], todo = [], missed = []; for (const c of cals) { const same = list.find(r => r.name === c.name); if (same) todo.push({ ...same, cal: c.cal }); else if (left.length) todo.push({ no: left.shift(), name: c.name, cal: c.cal }); else missed.push(c.name); } const n = todo.length, names = missed.join(', '), over = todo.filter(r => r.id && r.cal.some((v, i) => Math.round(v) !== Math.round(list.find(x => x.id === r.id).cal[i]))); if (n && missed.length && !confirmIdle(`빈 번호가 모자라 ${missed.length}대는 못 가져와요: ${names.length > 48 ? names.slice(0, 48) + "…" : names}. 나머지만 가져올까요?`)) return; if (over.length && !confirmIdle(`이름이 같은 로봇의 보정값이 바뀌어요: ${over.map(r => `${r.no}번 «${r.name}»`).join(', ')}. 다른 모둠 로봇이 아닌지 봐요. 바꿀까요?`)) return; if (n) await store.saveRobots(todo); else throw new Error(cals.length ? `로봇 번호 1~${store.most}번이 모두 찼어요` : '저장된 보정값을 찾지 못했어요. 스튜디오 보정 탭에서 저장하거나 «파일로 내보내기»한 뒤 «📂 파일»로 가져와 주세요.'); toast(`로봇 ${n}대의 보정값을 가져왔어요`); await draw(); };
  const team = teacher ? h('select', { 'aria-label': '팀 번호', onchange: act(async e => { if (list.length && !confirmIdle('팀 번호는 로봇 번호가 아니라, 우리 로봇 모두가 함께 쓰는 번호예요. 바꾸면 모든 로봇에 프로그램을 다시 넣어야 해요. 바꿀까요?')) { e.target.value = show.team; return; } show.team = +e.target.value; await store.saveShow(show); await draw(); toast('팀 번호를 바꿨어요. 로봇마다 프로그램을 다시 넣어야 해요'); }) }, [...Array(51)].map((_, i) => h('option', { value: i, selected: i === show.team }, i + '번'))) : h('b', {}, show.team + '번');
  if (stale(turn)) return [];
  program = { key: 'robots', tracks: [], robots: [...list].sort((a, b) => a.no - b.no).map(r => ({ no: r.no, tag: r.name === plainName(r.no) ? '' : r.name.slice(0, 7), track: 0 })) };
  concert.onShow = teacher ? () => goTab('show') : null;
  const fold = (key, title, ...kids) => concert[key] = h('details', { class: 'tune', open: concert[key]?.open }, h('summary', {}, title), ...kids);
  if (teacher && concert.teamSelect && document.activeElement === concert.teamSelect) {
    requestAnimationFrame(() => { if (document.activeElement === document.body && team.isConnected) team.focus({ preventScroll: true }); });
  }
  concert.teamSelect = team;
  kidsKey = ''; kidsBox = h('div', { class: 'cards' }); concert.paint();
  const hint = !list.length && h('section', { class: 'sbSec hint small' }, '① 로봇 추가 → ② 로봇마다 자세 맞추고 넣기 → ③ 컨트롤러 연결 → ④ 로봇 켜기');
  const hub = h('section', { class: 'sbSec hub' }, h('h2', {}, '🎛 컨트롤러'), h('div', { class: 'stack' }, concert.el,
    fold('teamBox', `팀 번호 ${show.team}번`, h('div', { class: 'row small' }, team, h('span', { class: 'dim' }, teacher ? '옆 반과 신호가 섞일 때만 바꿔요.' : '선생님이 정해요.'))), !teacher && concert.tune));
  /* 로봇이 없으면 «로봇 추가»부터 보이게 컨트롤러 칸 위에 둔다 */
  if (adding && (!teacher || !free.length)) adding = 0;
  if (adding) adding = Math.max(adding, list.length + 1);
  const addB = btn('＋ 로봇 추가', async () => {
    if (!teacher) return openBot(calib.robot.dirty && !calib.robot.id ? calib.robot : calib.fresh());
    adding = adding ? 0 : list.length + 1; await draw(); if (adding) concert.addCount?.focus();
  }, !adding && !list.length && !['empty', 'robot'].includes(concert.state) ? 'pri big' : 'big', { disabled: !free.length, title: free.length ? '' : `로봇은 ${store.most}대까지예요`, ...(teacher && { 'aria-expanded': !!adding }) });
  concert.addRobot = adding ? null : addB;
  concert.addCount = adding ? h('select', { 'aria-label': '로봇을 모두 몇 대로 할지', onchange: e => { adding = +e.target.value; } }, noList().slice(list.length).map(n => h('option', { value: n, selected: n === adding }, n + '대'))) : null;
  const addBox = adding > 0 && h('div', { class: 'row addBots' }, h('label', { class: 'row' }, '모두', concert.addCount), btn('만들기', () => makeBots(adding), 'pri'), btn('닫기', async () => { adding = 0; await draw(); }));
  const bots = h('div', { class: list.length ? 'kids' : 'kids first' }, h('section', { class: 'sbSec' }, h('h2', {}, `🤖 로봇들 ${list.length || ''}`), h('div', { class: 'stack' },
      h('div', { class: 'row' }, addB, list.length > 0 && btn('🔍 꽂은 로봇 찾기', findBot, 'big', { title: 'USB로 꽂은 마이크로비트가 몇 번 로봇인지 알아보고 그 화면을 열어요' })), addBox,
      list.length > 0 && !teacher && h('p', { class: 'small' }, '⚠ 우리 모둠 로봇만 고쳐요.'), kidsBox,
      fold('importBox', '🕷 스튜디오에서 로봇 가져오기', h('div', { class: 'row' }, btn('🕷 이 브라우저의 스튜디오', async () => addCals((await readHere()).cals), 'big'), filePick('📂 파일', '.json', async ([f]) => addCals(readFile(f.name, await f.text()).cals), false, 'big'))))));
  return list.length ? [hub, bots] : [hint, bots, hub];
}

/* ---- 로봇 한 대: 이름 · 보정 · 프로그램 넣기 ---- */
async function bot() {
  const list = roster, r = calib.robot, used = new Set(list.map(x => x.no)), old = list.find(x => x.id === r.id); if (r.id && !old) { r.id = null; r.dirty = true; } if (!r.id && (!noList().includes(r.no) || used.has(r.no))) r.no = noList().find(n => !used.has(n)) || null;
  const sameView = calib.parts?.[0].isConnected && (calib.shown === r || calib.shown?.id === r.id), focus = document.activeElement;      // 다른 로봇으로 바로 넘어가면 펼친 칸과 적던 값을 새로 시작한다
  const summary = h('span', { class: 'calBrief' });
  const describe = () => { summary.textContent = `— ${r.name.trim() || '새 로봇'} · ${r.no || '?'}번 · 역할 ${r.role}`; };
  describe();
  program = { key: 'cal', tracks: [], robots: [{ no: r.no || 1 }], pose: () => calib.pose() }; const touch = () => { r.dirty = true; calib.keep(); describe(); }, nos = noList().filter(n => !used.has(n) || n === old?.no), st = old && botState(old);
  const [ln, name] = field('로봇 이름 (예: 1모둠)', { value: r.name, maxLength: 30, oninput: () => { r.name = name.value; touch(); } }), no = h('select', { onchange: () => { const auto = r.name === plainName(r.no); r.no = +no.value; if (auto) name.value = r.name = plainName(r.no); touch(); calib.frame(); } }, nos.map(n => h('option', { value: n, selected: n === r.no }, n + '번'))), role = h('select', { onchange: () => { r.role = role.value; touch(); } }, ['A', 'B'].map(x => h('option', { value: x, selected: x === r.role }, x)));
  const check = () => { if (!name.value.trim()) { calib.parts[0].open = true; name.focus(); throw new Error('로봇 이름을 적어 주세요'); } if (!r.no) throw new Error(`로봇 번호 1~${store.most}번이 모두 찼어요. 안 쓰는 로봇을 지워 주세요.`); if (calib.asking) throw new Error('먼저 위에서 어떤 값으로 맞출지 골라 주세요'); };
  const keepIt = async () => {
    check(); const now = () => JSON.stringify([r.no, r.name, r.role, r.cal]), sent = now(), no = r.no;
    await store.saveRobot({ id: r.id || undefined, updated: r.id ? r.updated : undefined, no, name: name.value.trim(), role: r.role, cal: r.cal.map(Math.round) });
    if (calib.robot !== r) throw new Error('저장했어요. 그 사이에 다른 로봇을 열어서 여기서 멈췄어요.');
    const saved = (await store.robots()).find(x => x.no === no);
    if (now() !== sent) { Object.assign(r, { id: saved.id, updated: saved.updated, dirty: true }); return calib.keep(); }      // 저장하는 사이에 또 고친 값은 지우지 않는다
    calib.take(saved, true); calib.robot = Object.assign(r, calib.robot);      // 넣다가 실패해도 이 화면은 같은 로봇을 가리킨다
  };
  const back = act(async () => { if (calib.flashing && dialogBlocked()) return; const dirty = calib.robot.dirty; inBot = false; $('side').scrollTop = 0; await draw(); if (dirty) toast('맞추던 값은 아직 저장하지 않았어요. 목록에서 다시 눌러 이어서 할 수 있어요'); await fresh(); });
  /* 다른 데서 맞춘 값을 이 로봇에 */
  const use = (c, ask) => { if (!okCal(c)) throw new Error('보정값은 0~180 숫자 12개여야 해요'); if (calib.asking) return check(); if (calib.replace(c.map(Number), ask)) { toast('값을 넣었어요. 저장해야 남아요'); return true; } }, found = sameView ? calib.found : h('div', { class: 'cards' }), offer = cals => { if (!cals.length) throw new Error('저장된 보정값을 찾지 못했어요. 스튜디오 보정 탭에서 저장하거나 «파일로 내보내기»한 뒤 «📂 파일»로 가져와 주세요.'); if (cals.length === 1) return use(cals[0].cal); found.replaceChildren(...cals.map(c => card(false, null, h('div', { class: 't' }, h('b', {}, c.name)), btn('이 값으로', () => { found.replaceChildren(); use(c.cal); })))); }, typed = sameView ? calib.typed : h('input', { placeholder: '숫자 12개를 쉼표로', 'aria-label': '보정값 12개', style: 'flex:1;min-width:120px', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) fill(e); } }), fill = act(() => { if (use(typed.value.match(/-?\d+(\.\d+)?/g) || [])) typed.value = ''; });
  const part = (title, brief, ...kids) => {
    const n = parts.length;
    const panel = h('details', { class: 'tune calPart', open: sameView && calib.parts[n].open },
      h('summary', {}, title, brief), h('div', { class: 'stack' }, kids));
    parts.push(panel);
    return h('section', { class: 'sbSec' }, panel);
  };
  const parts = [];
  if (!sameView) calib.layout = null;
  calib.saved = old ? old.cal : null;
  const more = calib.more = h('details', { class: 'tune', open: sameView && calib.more.open }, h('summary', {}, '더 보기'),
    calib.followBox, calib.fold, calib.level.fold, calib.transfer = h('details', { class: 'tune', open: sameView && calib.transfer.open }, h('summary', {}, '다른 데서 맞춘 값 넣기 · 복사'), h('div', { class: 'stack' }, h('div', { class: 'row' }, btn('🕷 스튜디오', async () => offer((await readHere()).cals), 'big'), filePick('📂 파일', '.json', async ([f]) => offer(readFile(f.name, await f.text()).cals), false, 'big')), found, h('div', { class: 'row' }, typed, h('button', { type: 'button', onclick: fill }, '넣기')),
      h('div', { class: 'row' }, btn('📋 값 12개 복사', async () => { await copyText(calib.cal.map(Math.round).join(', ')); toast('복사했어요. 스튜디오 «각도 12개 붙여넣기»에도 넣을 수 있어요'); }, 'small'), btn('↺ 표준값으로', () => { if (confirmIdle((calib.ready && STD.some((v, i) => Math.abs(v - calib.cal[i]) > 15) ? '로봇이 크게 움직이니 몸통을 받치고 손가락을 떼요. ' : '') + '12개 값을 모두 표준값으로 되돌릴까요?')) use(STD.slice(), false); }, 'small')))));
  calib.found = found;
  calib.typed = typed;
  calib.brief = h('span', { class: 'calBrief row' });
  const body = [h('div', { class: 'botHead' }, h('button', { type: 'button', onclick: back }, '← 로봇들'), h('b', { class: 'grow' }, old ? botTitle(old) : '새 로봇'), calib.chip),
    part('① 이름', summary, h('div', { class: 'row' }, ln, h('label', { class: 'f', style: 'flex:0 1 76px' }, '번호', no), h('label', { class: 'f', style: 'flex:0 1 60px' }, '역할', role)), h('p', { class: 'small dim' }, '모두 같은 춤이면 A 그대로 둬요.')), part('② 연결', calib.brief, calib.head),
    part('③ 자세 맞추기', null, calib.steps, calib.numbers, calib.tools, calib.savedBox, calib.warn, calib.nav, more),
    part('④ 저장', st && h('span', { class: 'calBrief' }, '— ' + st.say), h('p', { class: 'small dim' }, '안에 있던 프로그램은 지워져요. 끝날 때까지 USB를 빼지 않아요.'), h('div', { class: 'row' }, calib.saveButton = btn('💾 저장하고 로봇에 넣기', () => calib.alone(async () => { check(); if (calib.state === 'opening' || !calib.link && !await calib.open(true)) return; const link = calib.link; if (!await calib.sure()) return; await keepIt(); if (!link || calib.link !== link) throw new Error('저장은 했어요. 그 사이 연결이 바뀌어 로봇에는 넣지 않았어요. 다시 눌러 주세요.'); if (r.dirty) throw new Error('저장하는 사이에 값이 바뀌었어요. 한 번 더 눌러 주세요.'); await calib.flash(); await draw(); toast(`${calib.robot.no}번 로봇에 넣고 확인했어요. 배터리를 끄고 USB를 빼요`); }), 'big'), calib.keepButton = btn('화면에만 저장', () => calib.alone(async () => { await keepIt(); await draw(); if (r.dirty) toast('저장하는 사이에 고친 값이 있어요. 한 번 더 눌러 저장해요.', true); else toast('저장했어요'); }), 'big')),
      old && (calib.files = h('details', { class: 'tune', open: sameView && calib.files?.open }, h('summary', {}, me.role === 'teacher' ? '파일로 로봇에 넣기 · 지우기' : '파일로 로봇에 넣기'), h('p', { class: 'small dim' }, '앱에서 연결이 안 되면 프로그램 파일(.hex)을 내려받아요. USB로 꽂은 마이크로비트의 폴더에 파일을 끌어 넣어요. 복사가 끝날 때까지 USB 케이블을 빼지 않아요.'), h('div', { class: 'row' }, btn('📥 로봇 프로그램 파일(.hex) 내려받기', async () => { if (r.dirty) throw new Error('먼저 저장해 주세요'); save(`빅공연_${old.no}번로봇.hex`, await robotHex(await readyHex('robot'), { ...old, team: concert.team }, await links())); }, '', { title: '내려받은 파일을 마이크로비트 폴더에 끌어 넣어요' }), me.role === 'teacher' && btn('🗑 이 로봇 지우기', async () => { if (confirmIdle(`${old.no}번 «${old.name}»을 지울까요?`)) { await store.removeRobot(old.id); calib.take(calib.fresh()); inBot = false; await draw(); } }, 'warn')))))];
  if (sameView) {
    const input = [calib.name, calib.no, calib.role].indexOf(focus);
    const target = [name, no, role][input] || focus;
    const start = focus?.selectionStart, end = focus?.selectionEnd;
    if (focus?.matches('input, select')) requestAnimationFrame(() => {
      if (document.activeElement !== document.body || !target.isConnected) return;
      target.focus({ preventScroll: true });
      if (start != null) target.setSelectionRange(start, end);
    });
  }
  Object.assign(calib, { parts, name, no, role, shown: r });
  calib.frame(); calib.paint();
  return body;
}

let mc; const mcSay = m => { $('mcSay').textContent = m; };
$('mcClose').onclick = () => { $('mcBox').hidden = true; };
let partsP; const loadParts = () => partsP ??= Promise.all([['head', 'show_head'], ['core', 'studio_core'], ['matrix', 'studio_matrix'], ['neo', 'studio_neo'], ['live', 'show_live'], ['cal', 'show_cal'], ['tail', 'show_tail']].map(async ([k, f]) => { const r = await fetch(`firmware/${f}.ts`); if (!r.ok) throw new Error('로봇 프로그램 조각을 읽지 못했어요: ' + f); return [k, (await r.text()).replace(/\r\n/g, '\n')]; })).then(Object.fromEntries).catch(e => { partsP = null; throw e; });
const links = () => import('../vendor/studio/robot_link.js').then(m => m.RobotLink);

/* ---- 공연 대기열: 완성한 곡(코드 + 음원)을 쌓아 두고 차례로 공연한다 ---- */
let lineup = [], cells = [];      // 지금 대기열 [{ song, two, miss }] · 화면에 그려 둔 칸
const restOf = () => prefs.getItem('bigshow.rest') || '5';
const count = (...kids) => { $('count').hidden = !kids.length; $('count').replaceChildren(...kids); };
function endQueue(say) { if (!queue) return; clearInterval(queue.timer); queue = null; player.songB.disabled = songLock(); player.loopB.disabled = false; count(); paintQueue(); if (say) toast(say); }
/** 공연하는 사이에 지워진 곡이 있으면 그만큼 당긴 번호를 준다. 남은 곡이 없으면 lineup.length */
async function seatOf(i) {
  const have = new Set((await store.songs()).map(s => s.id)), slots = (await store.show()).slots.filter(x => have.has(x.a)); let n = 0;
  const to = lineup.map(x => slots[n]?.a === x.song.id ? n++ : -1);
  if (n === lineup.length || n !== slots.length || !queue) return i;
  queue.done = new Set([...queue.done].map(k => to[k]).filter(k => k >= 0));
  return to.slice(i).find(k => k >= 0) ?? lineup.length;
}
/** i번 곡을 무대에 올리고 wait 초 뒤 시작. 'hand' = 단추를 누르면. 쉬는 동안 다음 음악을 미리 연다 */
async function cueSong(i, wait) {
  const q = queue, cue = q.cue = {};
  const current = () => queue === q && q.cue === cue;
  clearInterval(q.timer); count(); q.go = null; q.getting = false; player.pause();
  i = await seatOf(i); if (!current()) return;
  if (i === lineup.length) { endQueue('남은 곡이 지워져서 공연을 끝냈어요'); return draw(); }
  if (i !== q.at) player.drop();
  Object.assign(q, { at: i, wait: true }); q.done.delete(i); sel.show = i; await draw(); if (!current()) return;
  q.go = async () => { if (!current() || !q.wait) return; q.wait = false; q.getting = true; clearInterval(q.timer); count(); paintQueue(); try { await player.musicReady(current); }
    catch (error) { if (!current()) return; endQueue(); throw error; }
    if (!current()) return; q.getting = false; player.setLoop(false); player.seek(0); try { await player.play(); } catch (error) { if (current()) endQueue(); throw error; } };
  if (!wait) return q.go(); const next = lineup[i].song.title, num = h('b', { class: 'num' }, wait === 'hand' ? '⏭' : wait), go = act(q.go);
  count(h('span', { class: 'small' }, wait === 'hand' ? '준비되면 눌러요' : '다음 곡'), num, h('b', {}, `${i + 1}. ${next}`), h('div', { class: 'row' }, h('button', { type: 'button', class: 'pri', onclick: go }, '▶ 지금 시작'), h('button', { type: 'button', onclick: () => endQueue('공연을 끝냈어요') }, '⏹ 공연 끝내기')));
  if (wait !== 'hand') { const end = Date.now() + wait * 1000; q.timer = setInterval(() => { const left = Math.ceil((end - Date.now()) / 1000); num.textContent = Math.max(0, left); if (left <= 0) go(); }, 200); }
}
const startQueue = async from => { if (inserting() || !lineup.length || !leaving()) return; player.drop(); endQueue(); const empty = lineup.slice(from).filter(x => x.still).map(x => `«${x.still}»`), say = [concert.before, empty.length && `${[...new Set(empty)].join(', ')}에 동작이 없어서 그 춤을 맡은 로봇은 서 있어요`].filter(Boolean).join('. '); if (say) toast(say, true); queue = { at: from, done: new Set() }; await cueSong(from, 0); };
/* 멈춰 둔 사이에 고친 코드는 다음 곡으로 넘어가면서 버리지 않는다 */
const unsaved = () => { player.flushDraft(); if (player.draft) toast('고친 코드가 있어요. «💾 저장»한 뒤 «⏭ 다음 곡»을 눌러요. 저장하지 않으려면 «⏹ 공연 끝내기»를 눌러요.', true); return player.draft; };
const nextSong = async () => { if (!queue || unsaved()) return; queue.done.add(queue.at); const i = queue.at + 1; if (i < lineup.length) await cueSong(i, 0); else { player.pause(); endQueue('마지막 곡이에요. 공연이 끝났어요'); } };
player.onEnd = act(async () => { if (!queue || queue.wait || unsaved()) return; queue.done.add(queue.at); const i = queue.at + 1, r = restOf(); if (i < lineup.length) await cueSong(i, r === 'hand' ? r : +r); else endQueue('🎉 공연이 모두 끝났어요'); });
concert.onButton = act(async b => { if (b === 'AB') { endQueue(); player.pause(); calib.halt(); } else if (b === 'A') { if (queue?.wait) await queue.go?.(); else await player.toggle(); } else if (b === 'B') await nextSong(); });
/* 다음 곡을 기다릴 때는 시간표의 «재생»·스페이스도 «지금 시작»과 같다 */
player.onToggle = () => { if (loading || queue?.getting || inserting()) return true; if (!queue?.wait) return false; if (queue.go) act(queue.go)(); return true; };
function paintQueue() {
  if (tab !== 'show') return; cells.forEach((c, i) => { const x = lineup[i]; if (!x) return; const here = i === sel.show, play = here && player.playing, part = here && player.dur > 1 ? player.t / player.dur : 0, m = music.parse(x.song.audioName);
    const [cls, say] = play ? ['on', `▶ 공연 중 ${mmss(player.t)}`] : queue?.at === i ? ['on', queue.wait ? '⏳ 곧 시작' : '⏸ 멈춤'] : queue?.done.has(i) ? ['done', '✔ 끝남'] : x.still ? ['bad', '⚠ 동작 없음'] : x.miss ? ['bad', '⚠ 음악 파일 없음'] : x.coming ? ['', '⬇ 음악 받는 중'] : m ? ['ok', '준비됨'] : ['', '음원 없음'];
    if (c.say.textContent !== say) { c.say.textContent = say; c.say.className = 'tag ' + cls; } c.mv.hidden = !!queue; c.lock.forEach(e => { e.disabled = !!queue; }); c.bar.style.width = (queue?.done.has(i) && !play ? 100 : part * 100) + '%'; });
  player.songB.disabled = songLock(); player.loopB.disabled = !!queue;
  const b = $('qGo'); if (b) { const q = !!queue; b.textContent = q ? '⏹ 공연 끝내기' : concert.state === 'on' && concert.with ? '▶ 처음부터 공연' : '▶ 화면에서만 공연'; $('qNext').hidden = !q; for (const id of ['qAdd', 'qSet', 'qStored']) { const el = $(id); if (el) el.hidden = q; } b.parentElement.querySelectorAll('.beforeShow').forEach(el => { el.hidden = q; }); }
}
setInterval(paintQueue, 250);
/* 음악 파일 여러 개 → 제목이 비슷한 곡에 넣는다. 이미 음원이 있는 곡은 그대로 둔다 */
const plain = t => String(t).replace(/\.[^.]{2,4}$/, '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
async function matchFiles(files) {
  const need = [...new Map(lineup.map(x => [x.song.id, x])).values()].filter(x => x.miss || !x.song.audioName), left = [], used = new Set(); let n = 0;
  /* 이름이 똑같은 것부터 짝짓고, 비슷한 것은 가장 길게 겹치는 곡에 넣는다 — «봄날피날레»가 «봄날»에 들어가지 않게 */
  const same = (x, f) => music.parse(x.song.audioName)?.name === f.name ? 2 : plain(x.song.title) === plain(f.name) ? 1 : 0;
  const rank = f => Math.max(0, ...need.map(x => same(x, f))), near = (x, name) => { const t = plain(x.song.title); return t.length > 1 && name.length > 1 && (name.includes(t) || t.includes(name)) ? Math.min(t.length, name.length) : 0; };
  for (const f of [...files].sort((a, b) => rank(b) - rank(a))) {
    const name = plain(f.name), best = rank(f), free = need.filter(x => !used.has(x));
    const score = x => best ? same(x, f) : near(x, name), top = best || Math.max(0, ...free.map(score));
    const hits = free.filter(x => score(x) === top), hit = hits.length === 1 && (top || files.length === 1 && need.length === 1) && hits[0]; if (!hit) { left.push(f.name); continue; }
    used.add(hit); const m = await music.keepFile(f, music.parse(hit.song.audioName)?.delay || 0), text = music.pack(m); if (text !== hit.song.audioName) await store.updateSong(hit.song.id, { audioName: text }); syncMusic({ ...hit.song, audioName: text }); n++; }
  player.musicText = null; await draw(); toast(`${n}곡에 음악을 넣었어요` + (inSet && n ? '. ' + FILE_NOTE : '') + (left.length ? `. 짝을 못 찾은 파일 ${left.length}개는 곡 이름과 비슷하게 바꾸거나 곡에서 직접 넣어 주세요: ${left.slice(0, 3).join(', ')}` : ''), !n);
}

async function show() {
  const turn = drawTurn;
  const songs = [...await store.songs()].sort(byName), bots = roster, s = await store.show(), by = Object.fromEntries(songs.map(x => [x.id, x]));
  if (stale(turn)) return [];
  s.slots = (s.slots || []).filter(x => x && by[x.a]).map(x => ({ a: x.a, b: by[x.b] ? x.b : '' }));
  const put = async () => { await store.saveShow(s); built = null; await draw(); };
  let editing = false; const edit = async f => { if (editing) return; editing = true; try { await f(); } finally { editing = false; } };      // 앞에서 누른 것이 끝나기 전에는 순서 번호가 화면과 다르다
  const move = (i, d) => edit(async () => { if (!leaving()) return; const [x] = s.slots.splice(i, 1); s.slots.splice(i + d, 0, x); sel.show = i + d; await put(); });
  const ready = await Promise.all(s.slots.map(async x => { const m = music.parse(by[x.a].audioName); const away = m?.kind === 'file' && !await music.hasFile(m), coming = away && store.hasMusic(m.key); return { song: by[x.a], two: by[x.b], still: [by[x.a], by[x.b]].find(y => y && !measure(y).works)?.title, coming, miss: away && !coming && !!(await music.find(by[x.a]))?.missing }; }));
  if (stale(turn)) return [];
  lineup = ready;
  const spans = () => { cells.forEach(c => c.fill()); fillSum(); };
  lineup.forEach(x => { if (x.coming) music.find(x.song).then(m => { x.coming = false; x.miss = !!m?.missing; paintQueue(); return music.readSpan(x.song); }).then(spans); else music.readSpan(x.song).then(spans).catch(() => {}); });      // 공연 전에 미리 받아 둔다
  const title = h('input', { value: s.title, maxLength: 40, onchange: act(async e => { const v = e.target.value.trim() || '우리 공연'; if (v === s.title) { e.target.value = s.title; return; } s.title = v; await put(); }) });
  /* 고른 곡을 무대에: B 코드를 따로 정했으면 역할 B 로봇은 그 코드로 움직인다 */
  const at = Math.min(Math.max(0, sel.show ?? 0), s.slots.length - 1), now = s.slots[at]; sel.show = Math.max(0, at);
  if (now) { const two = !!now.b; program = { key: `show:${at}:${now.a}:${now.b}`, title: `${at + 1}. ${by[now.a].title}`, code: false, bad: badLines, saveMusic: saveMusic(by[now.a]), tracks: [trackOf(by[now.a], 'A'), two && trackOf(by[now.b], 'B')].filter(Boolean),
    all: bots.length ? [...bots].sort((a, b) => a.no - b.no).map(r => ({ no: r.no, tag: r.role, track: two && r.role === 'B' ? 1 : 0 })) : two ? [{ no: 1, tag: 'A', track: 0 }, { no: 2, tag: 'B', track: 1 }] : [{ no: 1, track: 0 }] }; }
  const pickSlot = i => async () => { if (i === at) return player.toggle(); if (!leaving()) return; if (queue) return cueSong(i, 0); player.drop(); sel.show = i; await draw(); };
  const rest = h('select', { onchange: act(async e => { prefs.setItem('bigshow.rest', e.target.value); if (!queue) await draw(); }) }, [['3', '3초 쉬기'], ['5', '5초 쉬기'], ['10', '10초 쉬기'], ['20', '20초 쉬기'], ['hand', '내가 누르면 시작']].map(([v, t]) => h('option', { value: v, selected: v === restOf() }, t)));
  const total = () => lineup.reduce((n, x) => n + Math.max(lengthOf(x.song), x.two ? measure(x.two).dur : 0), 0) + Math.max(0, lineup.length - 1) * (+restOf() || 0), missing = lineup.filter(x => x.miss).length, silent = lineup.filter(x => !x.song.audioName).length, hasB = bots.some(r => r.role === 'B'), sum = h('p', { class: 'small dim', id: 'qSum' }), fillSum = () => { sum.textContent = `${cells.length}곡 · ${mmss(total())}` + (missing ? ` · 음악 파일 없는 곡 ${missing}개` : '') + (silent ? ` · 음원 없는 곡 ${silent}개` : ''); };
  cells = s.slots.map((x, i) => { const lock = [], hold = e => { lock.push(e); return e; }, nth = `${i + 1}번 ${by[x.a].title} `, say = h('span', { class: 'tag' }), bar = h('i'), info = h('span', { class: 'small dim' }), fill = () => { info.textContent = `${by[x.a].author} · ${mmss(lengthOf(by[x.a]))}` + (x.b ? ` · B는 «${by[x.b].title}»` : ''); }, mv = h('span', { class: 'mv' }, btn('↑', () => move(i, -1), '', { disabled: !i, title: '위로', 'aria-label': nth + '위로' }), btn('↓', () => move(i, 1), '', { disabled: i === s.slots.length - 1, title: '아래로', 'aria-label': nth + '아래로' }), btn('✕', () => edit(async () => { if (i <= at && !leaving()) return; s.slots.splice(i, 1); if (!s.slots.length) addOpen = false; await put(); }), '', { title: '공연 순서에서 빼기', 'aria-label': nth + '빼기' })); fill(); return { say, bar, mv, lock, fill, el: card(i === at, pickSlot(i), h('span', { class: 'no', style: `background:${COLORS[i % 10]}` }, i + 1), h('button', { type: 'button', class: 't', 'aria-pressed': i === at, title: i === at ? '재생 / 멈춤' : '무대에 올리기', onclick: act(pickSlot(i)) }, h('b', {}, by[x.a].title), info), say,
    mv, h('div', { class: 'qBar' }, bar),
    i === at && (hasB || !!x.b) && h('div', { class: 'more row' }, h('label', { class: 'row small grow' }, 'B 역할 로봇의 춤', hold(h('select', { disabled: !!queue, onchange: act(async e => { const pick = e.target; if (editing || !leaving()) { pick.value = x.b; return; } await edit(async () => { x.b = pick.value; await put(); }); }) }, h('option', { value: '' }, 'A와 같은 춤'), songs.filter(y => y.id !== x.a && (y.id === x.b || !measure(y).bad.length && measure(y).works)).map(y => h('option', { value: y.id, selected: y.id === x.b }, y.title))))))) }; });
  fillSum(); setTimeout(paintQueue);
  const addBox = h('details', { id: 'qAdd', class: 'tune', hidden: !!queue, open: addOpen || !cells.length, ontoggle: e => { if (cells.length) addOpen = e.target.open; } }, h('summary', {}, '＋ 공연할 곡 넣기'), songs.length ? [h('div', { class: 'cards tall' }, songs.map(x => { const m = measure(x), off = m.bad.length > 0 || !m.works; return card(false, null, h('div', { class: 't' }, h('b', {}, x.title), h('span', { class: 'small' }, x.author + ' · '), songInfo(x, true)), m.works ? musicTag(x) : h('span', { class: 'tag', title: '곡 탭에서 동작을 넣어 주세요' }, '동작 없음'), btn('＋ 넣기', () => edit(async () => { if (s.slots.length >= 12) throw new Error('한 번에 12곡까지예요'); addOpen = true; s.slots.push({ a: x.id, b: '' }); await put(); }), '', { disabled: off, 'aria-label': `${x.title} 공연 순서에 넣기`, title: !m.works ? '동작이 없는 곡은 넣을 수 없어요' : m.bad.length ? '못 넣는 줄을 먼저 고쳐 주세요' : '' }), m.bad.length > 0 && h('span', { class: 'small issue', style: 'flex-basis:100%' }, '«🎵 곡» 탭에서 못 넣는 줄을 고쳐야 넣을 수 있어요')); })), cells.length > 0 && h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow' }), btn('목록 접기', () => { addOpen = false; $('qAdd').open = false; }))] : h('p', { class: 'empty' }, '아직 곡이 없어요. «🎵 곡» 탭에서 먼저 가져와 주세요.'));
  const setBox = h('details', { id: 'qSet', class: 'tune', hidden: !!queue, open: showOptOpen, ontoggle: e => { showOptOpen = e.target.open; } }, h('summary', {}, '⚙ 공연 설정'), h('div', { class: 'stack' }, h('div', { class: 'row' }, h('label', { class: 'f' }, '공연 이름', title), h('label', { class: 'f' }, '곡 사이', rest)), (missing + silent > 0) && h('div', { class: 'row' }, filePick('📂 음악 파일 한꺼번에', 'audio/*,video/mp4', matchFiles, true, 'big'))));
  const goLabel = queue ? '⏹ 공연 끝내기' : concert.state === 'on' && concert.with ? '▶ 처음부터 공연' : '▶ 화면에서만 공연';
  return [
    h('section', { class: 'sbSec hub' }, concert.strip),
    cells.length ? box('공연 순서', sum,
      h('div', { class: 'row', id: 'qActs' }, btn(goLabel, () => { if (queue) { player.pause(); endQueue('공연을 끝냈어요'); return; } return startQueue(0); }, 'pri big', { id: 'qGo' }), at > 0 && btn(`▶ ${at + 1}번부터`, () => startQueue(at), 'big beforeShow', { hidden: !!queue }), btn('⏭ 다음 곡', nextSong, 'big', { id: 'qNext', hidden: !queue })),
      h('div', { class: 'cards' }, cells.map(c => c.el)), addBox, setBox) :
      box('공연 순서', h('p', { class: 'empty' }, '공연할 곡의 «＋ 넣기»를 차례로 눌러요.'), addBox, setBox),
    cells.length > 0 && stored(s, by, bots)].filter(Boolean);
}
/* 무선이 약한 곳을 위한 다른 방법: 곡까지 로봇에 넣어 두기 */
let storedOpen = false, addOpen = false;
function stored(s, by, bots) {
  let used = 0, bad = 0; const cost = s.slots.map(x => { let n = 0; for (const id of [x.a, x.b]) if (id) { const m = measure(by[id]); n += m.bytes; bad += m.bad.length; } used += n; return n; }), over = used > FREE, left = Math.max(0, FREE - used);
  const key = JSON.stringify([s.title, s.team, s.slots, s.slots.flatMap(x => [by[x.a]?.updated, by[x.b]?.updated])]); if (built && built.key !== key) built = null;
  const make = async () => {
    await store.flush?.(); if (await store.refresh(true)) { await draw(); throw new Error('그 사이에 곡이나 보정값이 바뀌어 새로 불러왔어요. 확인하고 다시 눌러 주세요.'); }
    const parts = await loadParts(), g = generate(s.slots.map(x => ({ a: by[x.a], b: by[x.b] })), parts, { studio, cal: bots[0]?.cal || STD, title: s.title });
    if (g.bad.length) throw new Error(`못 넣는 줄이 ${g.bad.length}개 있어요. 곡을 먼저 고쳐 주세요.`);
    $('mcBox').hidden = false; mc ??= new MakeCode($('mc')); const t0 = performance.now();
    try { const hex = await mc.build(g.main, mcSay); built = { key, hex, main: g.main, works: g.works, sec: (performance.now() - t0) / 1000 }; $('mcBox').hidden = true; toast('로봇 프로그램을 만들었어요. 아래에서 로봇마다 넣어 주세요'); } catch (e) { mcSay('⚠ ' + e.message); throw e; }
    await draw();
  };
  const forBot = async r => robotHex(built.hex, { ...r, team: s.team }, await links());
  return h('details', { id: 'qStored', class: 'sbSec', hidden: !!queue, open: storedOpen, ontoggle: e => { storedOpen = e.target.open; } }, h('summary', {}, '컴퓨터 없이 공연하기 (선택)'), h('div', { class: 'stack' },
    h('p', { class: 'small dim' }, '춤을 로봇에 미리 넣어요. 곡을 바꾸면 로봇마다 다시 넣어요.'),
    h('div', {}, h('div', { class: 'row small' }, h('b', {}, `로봇에 담은 양 ${Math.round(used / FREE * 100)}%`), h('span', { class: 'grow' }), h('span', { class: over ? 'issue' : 'dim' }, over ? `${Math.ceil((used - FREE) / 80)}줄쯤 넘쳐요. 곡을 빼거나 줄여 주세요` : `약 ${(left / 15400).toFixed(1)}분 더 담을 수 있어요`)),
      h('div', { class: 'meter' + (over ? ' over' : ''), role: 'img', 'aria-label': `담은 양 ${Math.round(used / FREE * 100)}%` }, cost.map((c, i) => h('i', { style: `width:${Math.min(100, c / FREE * 100)}%;background:${COLORS[i % 10]}`, title: `${i + 1}번 ${by[s.slots[i].a].title}` })))),
    bad > 0 && h('p', { class: 'small issue' }, `못 넣는 줄이 ${bad}개 있어요. «🎵 곡» 탭에서 고치면 만들 수 있어요.`),
    h('div', { class: 'row' }, btn('🔥 곡까지 담은 로봇 프로그램 만들기', make, 'big', { disabled: !s.slots.length || over || bad > 0 })),
    built && [h('p', { class: 'small dim' }, `동작 ${built.works.toLocaleString()}개를 담았어요. 만드는 데 ${built.sec.toFixed(0)}초 걸렸어요. MakeCode는 마이크로비트 코딩 사이트예요. 여기서 내려받은 파일(.hex)을 열면 곡마다 동작 코드를 볼 수 있어요.`),
      h('div', { class: 'cards' }, bots.length ? bots.map(r => card(false, null, h('span', { class: 'no' }, r.no), h('div', { class: 't' }, h('b', {}, r.name), h('span', { class: 'small dim' }, '역할 ' + r.role)), btn('🔌 USB', () => putIn(r, () => forBot(r)), '', { title: 'USB 로 이 로봇에 넣기' }), btn('💾 파일', async () => save(`빅공연_${r.no}번로봇.hex`, await forBot(r)), '', { title: '로봇 프로그램 파일(.hex) 내려받기' }))) : card(false, null, h('div', { class: 't' }, h('b', {}, '기본 보정값을 담은 로봇 프로그램(.hex)'), h('span', { class: 'small dim' }, '«🤖 로봇» 탭에 로봇을 추가하면 로봇마다 따로 만들어 줘요.')), btn('💾 파일', async () => save('빅공연_표준.hex', await robotHex(built.hex, { cal: STD, team: s.team, no: 1, role: 'A' }, await links())))))]));
}
const putIn = async (r, make) => { if (dialogBlocked()) return; if (await calib.putShow(r, make)) toast(`${r.no}번 로봇에 넣고 확인했어요`); };

/* 비밀번호는 가려 두고, 볼 때만 보인다 — 교실 화면에 비칠 수 있다 */
const peekPin = pin => h('label', { class: 'row small', style: 'align-self:end;padding-bottom:6px' }, h('input', { type: 'checkbox', 'aria-label': '비밀번호 보기', onchange: e => { pin.type = e.target.checked ? 'text' : 'password'; } }), '보기');
const askPin = nick => new Promise(done => {
  let got = null; const [l, pin] = field('새 비밀번호 (4글자 이상)', { required: true, minLength: 4, type: 'password', autocomplete: 'new-password' });
  const box = h('dialog', { class: 'sheet', style: 'width:min(360px,calc(100vw / var(--z) - 24px))', 'aria-label': '비밀번호 바꾸기', onclose: () => { box.remove(); done(got); } }, h('h2', {}, `🔑 «${nick}»의 비밀번호 바꾸기`), h('form', { onsubmit: e => { e.preventDefault(); got = pin.value; box.close(); } }, h('div', { class: 'row' }, l, peekPin(pin)), h('div', { class: 'row' }, h('button', { class: 'pri big' }, '바꾸기'), h('button', { type: 'button', class: 'big', onclick: () => box.close() }, '그만두기'))));
  document.body.append(box); box.showModal();
});
async function room() {
  if (inSet) return setUI.manage();
  if (store.mode === 'local') return box('👥 학생들과 함께하려면',
    h('p', {}, '선생님의 갤러리 시트에서 방을 열어요.'),
    h('div', { class: 'row' }, guide('📖 그림으로 보기', '#path-class', 'pri big')),
    h('details', { class: 'tune', open: moveOpen, ontoggle: e => { moveOpen = e.target.open; } }, h('summary', {}, '연습한 곡을 방으로 옮기기'), h('p', { class: 'small dim' }, '«💾 파일로 저장»한 뒤 새 방에서 «📂 불러오기»를 눌러요.')),
    h('details', { class: 'tune', open: wayOpen, ontoggle: e => { wayOpen = e.target.open; } }, h('summary', {}, '글로 보기'),
      h('ol', { class: 'todo classWay' }, h('li', {}, '갤러리 시트를 열고 위쪽 메뉴에서 «🖼 갤러리 → 🎪 빅 공연 선생님 링크»를 눌러요.'), h('li', {}, '«🎪 빅 공연 열기»를 누르고 방을 열어요.'), h('li', {}, '«👥 우리 방»에서 «🔗 링크 복사»를 눌러 학생에게 보내요. 학생은 아이디 없이 별명만 골라요.'))));
  const list = await store.members(), [l1, id] = field('아이디 (영어·숫자 2~20글자)', { required: true, autocapitalize: 'off' }), [l2, nick] = field('별명 (실명 말고요)', { required: true, maxLength: 12 }), [l3, pin] = field('비밀번호 (4글자 이상)', { required: true, minLength: 4, type: 'password', autocomplete: 'new-password' });
  return [box('① 학생 계정 만들기', h('p', { class: 'small dim' }, '선생님이 만들어 나눠 줘요. 이름·학번 대신 별명만 써요.'), h('form', { onsubmit: act(async () => { await store.addMember(id.value, nick.value, pin.value); toast('학생 계정을 만들었어요. 주소와 아이디·비밀번호를 그 학생에게만 알려 줘요'); await draw(); }) }, h('div', { class: 'row' }, l1, l2), h('div', { class: 'row' }, l3, peekPin(pin)), h('button', { class: 'pri big' }, '＋ 학생 만들기'))),
    box(`② 우리 방 ${list.length}명`, h('div', { class: 'cards' }, list.map(u => card(false, null, h('div', { class: 't' }, h('b', {}, u.nick), h('span', { class: 'small dim' }, u.id)), u.role === 'teacher' && u.nick !== '선생님' && h('span', { class: 'tag' }, '선생님'),
      btn('비밀번호 바꾸기', async () => { const p = await askPin(u.nick); if (p) { await store.resetPin(u.id, p); toast('바꿨어요'); } }, '', { 'aria-label': `${u.nick} 비밀번호 바꾸기` }), u.role !== 'teacher' && btn('지우기', async () => { if (confirmIdle(`«${u.nick}» 계정을 지울까요? 만든 곡은 «👀 학생 곡»에 남아 선생님이 볼 수 있어요. 같은 아이디를 다시 만들어도 예전 곡은 이어지지 않아요. 비밀번호를 잊은 것이면 «비밀번호 바꾸기»를 눌러 주세요.`)) { await store.removeMember(u.id); await draw(); } }, 'warn', { 'aria-label': `${u.nick} 계정 지우기` })))))];
}
async function start() {
  try {
    if (linkError) throw linkError;
    if (inSet && opening) await store.start();
    await draw();
  } catch (e) {
    console.error(e);
    $('view').replaceChildren(box('연결하지 못했어요', h('p', { class: 'dim' }, e.message),
      h('div', { class: 'row' }, !linkError && btn('다시 해 보기', start, 'pri'), guide('❓ 사용법'),
        store.mode !== 'local' && h('a', { class: 'file', href: '?practice=1' }, '🧪 연습 모드로 해 보기'))));
  }
}
addEventListener('pagehide', () => { calib.close(); });
addEventListener('beforeunload', e => { player.flushDraft(); player.flushDelay(); if (queue || player.draft || store.pendingShow || calib.robot.dirty) { e.preventDefault(); e.returnValue = true; } });
if (inSet) setInterval(() => fresh(true).catch(e => { if (!e.told) toast(e.message, true); }), 15000);
start(); window.__big = { store, stage, player, concert, calib, ready3d, get queue() { return queue; }, get built() { return built; } };      // 시험용
