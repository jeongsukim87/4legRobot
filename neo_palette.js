(function () {
  'use strict';
  const setup = 'let strip = neopixel.create(DigitalPin.P0, 8, NeoPixelMode.RGB)';
  const colorLine = /^(\s*strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*\)\s*\)\s*;?[ \t]*)(.*)$/;
  const channels = hex => hex.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16));
  const hexOf = values => '#' + values.map(n => Number(n).toString(16).padStart(2,'0')).join('').toUpperCase();
  function apply(code, cursorLine, hex) {
    const lines = code.split('\n');
    let line = cursorLine;
    const old = lines[line], rgb = channels(hex), match = old.match(colorLine);
    const tag = '#' + hex.replace('#','').toUpperCase();
    if (match) {
      const tail = match[8];
      const comment = /^\/\/\s*#[\da-f]{6}\b/i.test(tail)
        ? tail.replace(/#[\da-f]{6}/i,tag) : '// ' + tag + (tail ? ' ' + tail : '');
      lines[line] = match[1]+rgb[0]+match[3]+rgb[1]+match[5]+rgb[2]+match[7]+(match[7].endsWith(' ') ? '' : '  ')+comment;
    } else {
      const command = old.match(/^\s*/)[0] + 'strip.showColor(neopixel.rgb(' + rgb.join(', ') + '))  // ' + tag;
      if (code) lines.splice(++line,0,command);
      else lines[0] = command;
    }
    const prepared = !/\bneopixel\.create\s*\(/.test(code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,''));
    if (prepared) { lines.unshift(setup); line++; }
    return {code:lines.join('\n'),line,prepared};
  }
  globalThis.NeoPalette = {apply};
  if (typeof document === 'undefined') return;
  const neo = document.querySelector('#bNeo'), editor = document.querySelector('#pText');
  const open = document.createElement('button'), dialog = document.createElement('dialog');
  open.type = 'button';
  open.textContent = '💡 불빛 색 넣기';
  open.setAttribute('aria-haspopup','dialog');
  neo.after(open);
  dialog.id = 'neoPalette';
  dialog.setAttribute('aria-label','불빛 색 넣기');
  dialog.innerHTML = '<button class="close" aria-label="닫기">✕</button><h3>💡 불빛 색 넣기</h3><div class="choices"></div><label>🎨 직접 고르기 <input type="color"></label><p><i></i> <strong></strong></p><output aria-live="polite"></output><details class="hexMore"><summary>🔎 더 알아보기</summary><p class="hexMap"></p><p><small>16진수: 0~9 다음에 A=10 … F=15. FF = 15×16+15 = 255</small></p></details><button class="put">넣기</button>';
  const style = document.createElement('style');
  style.textContent = '#neoPalette{box-sizing:border-box;width:min(360px,94vw);max-height:90vh;overflow:auto;border:1px solid #8492a6;border-radius:12px;padding:16px;color:#172a40;background:white}#neoPalette::backdrop{background:#13203577}#neoPalette .choices{display:grid;grid-template-columns:repeat(2,1fr);gap:5px;margin-bottom:12px}#neoPalette .close{float:right}#neoPalette i{display:inline-block;border:1px solid #888;border-radius:50%;width:1em;height:1em;vertical-align:middle}#neoPalette p i{width:2em;height:2em}#neoPalette strong{font-size:1.6em}#neoPalette details{margin:8px 0;font-size:.9em}#neoPalette summary{cursor:pointer}#neoPalette details p{margin:4px 0}#neoPalette [aria-pressed=true]{outline:2px solid #236bc1}body:not([data-mode="code"]) #neoGrp button[aria-haspopup]{display:none}';
  document.head.append(style);
  document.body.append(dialog);
  const find = s => dialog.querySelector(s), picker = find('input');
  let cursorLine;
  function select(hex) {
    hex = hex.toUpperCase();
    picker.value = hex;
    find('strong').textContent = hex;
    find('p i').style.background = hex;
    const rgb = channels(hex);
    find('output').textContent = rgb.map((n,i) => ['빨강','초록','파랑'][i]+' '+n).join(' · ');
    find('.hexMap').textContent = rgb.map((n,i) => ['빨강','초록','파랑'][i]+' '+hex.slice(1+2*i,3+2*i)+' → '+n).join(' · ');
    for (const b of find('.choices').children) b.setAttribute('aria-pressed', b.dataset.hex === hex);
  }
  for (const pair of ['빨강 FF0000','주황 FF8800','노랑 FFDD00','초록 00CC44','하늘 33CCFF','파랑 0055FF','보라 8833FF','분홍 FF55AA','하양 FFFFFF','끄기 000000']) {
    const [name,value] = pair.split(' '), b = document.createElement('button'), dot = document.createElement('i');
    b.dataset.hex = dot.style.backgroundColor = '#' + value;
    b.append(dot,' '+name);
    b.onclick = () => select('#'+value);
    find('.choices').append(b);
  }
  picker.oninput = () => select(picker.value);
  open.onclick = () => {
    cursorLine = editor.value.slice(0,editor.selectionStart).split('\n').length-1;
    const m = editor.value.split('\n')[cursorLine].match(colorLine);
    select(m ? hexOf([m[2],m[4],m[6]].map(n => Math.min(255,+n))) : '#FF8800');
    find('.put').textContent = m ? '이 줄 색 바꾸기' : '넣기';
    find('details').open = false;
    dialog.showModal();
    (find('[aria-pressed=true]') || picker).focus();
  };
  find('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  };
  find('.put').onclick = () => {
    const result = apply(editor.value,cursorLine,picker.value);
    dialog.close();
    editor.focus();
    editor.select();
    if (!document.execCommand?.('insertText',false,result.code)) {
      editor.setRangeText(result.code,0,editor.value.length);
      editor.dispatchEvent(new Event('input',{bubbles:true}));
    }
    const end = result.code.split('\n').slice(0,result.line+1).join('\n').length;
    editor.setSelectionRange(end,end);
    const msg = result.prepared ? '네오픽셀 준비 줄도 맨 위에 넣었어요' : '색을 넣었어요';
    toast(msg + (neo.classList.contains('on') ? '' : ' · 💡 네오픽셀 단추를 누르면 화면 로봇에서도 색이 보여요'));
  };
})();
