/* 페이지 안에 MakeCode 를 띄워 main.ts → hex. (controller=2 = hex 를 파일로 내려받지 않고 우리에게 준다)
   MakeCode 가 하는 일은 편집기에서 «다운로드» 를 누르는 것과 같다. 인터넷이 필요하다. */
import { PROJECT } from './generate.js';
const ORIGIN = 'https://makecode.microbit.org';
const URL_ = n => `${ORIGIN}/?controller=2&ws=iframe&nocookiebanner=1&lang=ko&n=${n}#editor`;

export class MakeCode {
  constructor(frame) { this.frame = frame; this.n = 0; this.wait = new Map(); this.ready = null; this.onHex = null; addEventListener('message', e => this.#in(e)); }
  open() {
    return this.ready ??= new Promise((ok, no) => {
      const t = setTimeout(() => { this.ready = null; no(new Error('MakeCode 를 열지 못했어요. 인터넷이 되는지, 학교에서 makecode.microbit.org 가 막혀 있지 않은지 봐 주세요.')); }, 60000);
      // 다시 열 때는 이전 창에서 늦게 온 답을 구별해요.
      const frame = this.opened ? this.frame.cloneNode(false) : this.frame;
      frame.src = URL_(Date.now());      // 주소가 같으면 새로 열리지 않아 번호를 붙여요.
      if (frame !== this.frame) { this.frame.replaceWith(frame); this.frame = frame; }
      this.opened = () => { clearTimeout(t); ok(); };
    });
  }
  #post(m) { this.frame.contentWindow.postMessage(m, ORIGIN); }
  #ask(m, ms = 60000) {
    const id = 'big' + ++this.n;
    return new Promise((ok, no) => { const t = setTimeout(() => { this.wait.delete(id); no(new Error('MakeCode 가 답하지 않아요. 곡이 너무 많을 수 있어요. 한 곡을 빼고 다시 해 보세요.')); }, ms); this.wait.set(id, { ok, no, t }); this.#post({ ...m, type: 'pxteditor', id, response: true }); });
  }
  #in(e) {
    if (e.origin !== ORIGIN || e.source !== this.frame.contentWindow) return; const d = e.data; if (!d || typeof d !== 'object') return;
    if (d.type === 'pxteditor' && this.wait.has(d.id)) { const w = this.wait.get(d.id); this.wait.delete(d.id); clearTimeout(w.t); d.success ? w.ok(d) : w.no(new Error('MakeCode 오류: ' + (d.error?.message || JSON.stringify(d.error) || '?'))); return; }
    if (d.type === 'pxthost') {
      if (d.action === 'workspacesync') { this.#post({ ...d, success: true, projects: [], editor: {}, controllerId: 'robot-big-show' }); return; }
      if (d.response) this.#post({ type: 'pxthost', id: d.id, success: true });
      if (d.action === 'editorcontentloaded') setTimeout(this.opened, 300);
      return;
    }
    if (typeof d.download === 'string') this.onHex?.(d.download);
  }
  /** main.ts → hex. say(글) 로 진행을 알린다 */
  async build(main, say = () => {}) {
    try {
      say('MakeCode 를 여는 중…'); await this.open();
      say('곡 코드를 넣는 중…'); await this.#ask({ action: 'importproject', project: { text: { 'pxt.json': JSON.stringify(PROJECT), 'main.ts': main, 'main.blocks': '', 'README.md': '' } }, searchBar: false });
      await new Promise(r => setTimeout(r, 1500));
      say('hex 를 만드는 중… (보통 10초 안)');
      return await new Promise((ok, no) => {
        /* 자리가 모자라면 MakeCode 는 답 없이 «V1 에 안 들어가요» 창만 띄운다 — 시간으로 알아챈다 */
        const fail = () => no(new Error('hex 가 만들어지지 않았어요. 곡이 너무 많을 수 있어요. 한 곡을 빼고 다시 해 보세요.')); let t = setTimeout(fail, 60000);
        this.onHex = hex => { clearTimeout(t); ok(hex); };
        this.#ask({ action: 'compile' }, 60000).then(() => { clearTimeout(t); t = setTimeout(fail, 5000); }, e => { clearTimeout(t); no(e); });
      });
    } catch (e) { this.ready = null; throw e; } finally { this.onHex = null; }      // 실패하면 다음에는 새로 연다
  }
}
