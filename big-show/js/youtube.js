/* 유튜브 음원. 소리는 유튜브 플레이어에서 나온다 — 파일을 내려받지 않는다.
   YtMedia 는 <audio> 처럼 쓴다: currentTime · duration · play · pause · ended. 시각은 고른 구간의 처음이 0초다. */
export function videoId(value) {
  try {
    const u = new URL(String(value).trim()), p = u.pathname.split('/'); if (!/^https?:$/.test(u.protocol)) return ''; let id = '';
    if (u.hostname === 'youtu.be') id = p[1]; else if (/^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/.test(u.hostname)) id = p[1] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(p[1]) ? p[2] : '';
    return /^[\w-]{11}$/.test(id || '') ? id : '';
  } catch { return ''; }
}
export const clock = t => { const c = Math.round(t * 100); return Math.floor(c / 6000) + ':' + (c % 6000 / 100).toFixed(2).padStart(5, '0'); };
export const seconds = v => { const m = /^(?:(\d+):([0-5]?\d(?:\.\d+)?)|(\d+(?:\.\d+)?))$/.exec(String(v).trim()); return m ? (+m[1] || 0) * 60 + Number(m[2] || m[3]) : NaN; };
const WHY = { 2: '영상 주소를 다시 확인해 주세요.', 5: '이 브라우저에서 영상을 재생할 수 없어요.', 100: '영상을 찾을 수 없거나 비공개 영상이에요.', 101: '영상 주인이 다른 사이트에서 트는 것을 막아 두었어요. 다른 영상을 골라 주세요.', 153: '인터넷 주소로 연 화면에서만 유튜브가 나와요.' }; WHY[150] = WHY[101];
export const why = code => WHY[code] || '이 영상을 열 수 없어요. 인터넷 연결을 확인해 주세요.';
let api; export const loadApi = () => api ??= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(); const stop = m => { clearTimeout(t); s.onerror = null; api = null; no(new Error(m)); }, t = setTimeout(() => stop('유튜브에 연결하지 못했어요. 학교 인터넷에서 막혀 있으면 음악 파일을 써 주세요.'), 8000), old = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { old?.(); clearTimeout(t); ok(); }; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => stop('유튜브에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.'); document.head.append(s);
});
export async function mount(root, id, events) { await loadApi(); const slot = document.createElement('div'); root.replaceChildren(slot); return new window.YT.Player(slot, { host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events }); }

export class YtMedia {
  #p = null; #pos = 0; #zero = null; #raw = -1; #want = null; #rate = 1; #dead = false;
  constructor(root, v, say = () => {}) {
    this.v = v; this.running = false; this.ready = new Promise((ok, no) => {
      let ready = false;
      const current = () => !this.#dead && !this.failed;
      const finish = () => {
        if (!current() || !ready || !this.#p) return;
        clearTimeout(late);
        if (this.#rate !== 1) this.#p.setPlaybackRate?.(this.#rate);
        ok();
      };
      const fail = e => { if (current()) { clearTimeout(late); this.failed = true; this.running = false; no(e); } };
      const late = setTimeout(() => fail(new Error('유튜브 영상이 열리지 않아요. 인터넷을 확인해 주세요.')), 20000);
      this.cancel = () => { clearTimeout(late); ok(); };
      mount(root, v.id, { onReady: () => { ready = true; finish(); },
        onError: e => { if (!current()) return; const x = new Error(why(e.data)); fail(x); this.onstop?.(); say(x.message, true); },
        onAutoplayBlocked: () => current() && say('유튜브 영상 안의 ▶ 를 한 번 눌러 주세요', true),
        onStateChange: ({ data }) => { if (!current()) return; this.state = data; if (data === 0 && this.running) { this.#pos = this.duration; this.running = false; } if (data === 2 && this.running && this.#zero !== null) { this.#pos = this.currentTime; this.running = false; this.onstop?.(); } if (data !== 1) this.#zero = null; } }).then(p => {
          if (!current()) { p.destroy(); return; }
          this.#p = p;
          finish();
        }, fail);
    }); this.ready.catch(() => {});
  }
  get duration() { return this.v.end - this.v.start; }
  get paused() { return !this.running; }
  /** 소리가 실제로 흐르고 있는가 (광고·버퍼링이면 거짓) */
  get moving() { this.#look(); return this.running && this.#zero !== null; }
  get ended() { return this.currentTime >= this.duration - .02; }
  /* 플레이어가 알려 주는 시각은 띄엄띄엄 바뀐다 → 내 시계를 거기에 천천히 맞춘다 */
  #look() {
    if (!this.running || !this.#p?.getCurrentTime || this.state !== 1) return; const raw = this.#p.getCurrentTime() - this.v.start, now = performance.now() / 1000 * this.#rate;
    if (this.#want !== null) { if (Math.abs(raw - this.#want) > 1.2) return; this.#want = null; this.#raw = raw; return; }      // 옮겨 가는 중
    if (raw === this.#raw) return; const first = this.#zero === null, z = now - raw; if (raw < this.#raw && first) { this.#raw = raw; return; } this.#raw = raw; if (first || Math.abs(z - this.#zero) > .15) this.#zero = z; else this.#zero += (z - this.#zero) * .1;
  }
  get currentTime() { this.#look(); if (this.running && this.#zero !== null) this.#pos = Math.max(0, performance.now() / 1000 * this.#rate - this.#zero); if (this.running && this.#pos >= this.duration) { this.#pos = this.duration; this.running = false; this.#zero = null; this.#p.pauseVideo(); } return this.#pos; }
  set currentTime(t) { this.#pos = Math.max(0, Math.min(this.duration, t)); this.#zero = null; this.#want = this.#pos; if (this.#p?.seekTo && this.state !== undefined && this.state !== -1 && this.state !== 5) this.#p.seekTo(this.v.start + this.#pos, true); }
  set playbackRate(r) { this.#rate = r; this.#zero = null; this.#p?.setPlaybackRate?.(r); }
  async play() { await this.ready; if (this.#dead) return; this.running = true; this.#zero = null; this.#want = this.#pos; this.#p.seekTo(this.v.start + this.#pos, true); this.#p.playVideo(); }
  pause() { if (this.running) this.#pos = this.currentTime; this.running = false; this.#zero = null; this.#p?.pauseVideo?.(); }
  destroy() { this.#dead = true; this.cancel(); this.running = false; this.#p?.destroy?.(); this.#p = null; }
}
