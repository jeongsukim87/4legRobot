(function () {
  'use strict';
  const setup = 'let strip = neopixel.create(DigitalPin.P0, 8, NeoPixelMode.RGB)';
  const colorLine = /^(\s*strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*\)\s*\)\s*;?[ \t]*)(.*)$/;
  const channels = hex => hex.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16));
  const colorCode = hex => 'strip.showColor(neopixel.rgb(' + channels(hex).join(', ') + '))  // ' + hex.toUpperCase();
  const sequenceCode = colors => [setup, ...colors.flatMap(({hex, delay}) =>
    delay > 0 ? [colorCode(hex), 'basic.pause(' + delay + ')'] : [colorCode(hex)]
  )].join('\n');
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
      const command = old.match(/^\s*/)[0] + colorCode(tag);
      if (code) lines.splice(++line,0,command);
      else lines[0] = command;
    }
    const prepared = !/\bneopixel\.create\s*\(/.test(code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,''));
    if (prepared) { lines.unshift(setup); line++; }
    return {code:lines.join('\n'),line,prepared};
  }
  globalThis.NeoPalette = {apply};
  if (typeof document === 'undefined') return;
  const slot = document.querySelector('#pouchColorSlot');
  if (!slot || typeof window.pouchAdd !== 'function') return;
  slot.innerHTML = '<div class="pcSwatches" role="group" aria-label="기본 불빛 색상"><details class="pcOtherColor"><summary>다른 색</summary><input type="color" aria-label="다른 색 선택" value="#ff8800"><button type="button" class="pcUseColor">이 색 선택</button></details></div>'
    + '<div class="pcColorDraft" hidden><p id="pcDelayHelp">색마다 대기 시간(ms)을 넣어요. 0이면 색을 바꾸고 다음 코드로 넘어가요. 다시 바꿀 때까지 그 색이 켜져요.</p><ol class="pcSwatches" aria-label="색상 순서"></ol><button type="button" class="pcColorCommit">주머니에 넣기 <span aria-hidden="true">▴</span></button></div>';
  const style = document.createElement('style');
  style.textContent = '#pouchColorSlot{margin-top:7px;padding:5px;border:1px solid #3a4a78;border-radius:6px;background:#1b2338}'
    + '#pouchColorSlot .pcSwatches{display:flex;flex-wrap:wrap;gap:3px}'
    + '#pouchColorSlot .pcSwatch{display:grid;place-items:center;width:28px;min-height:28px;padding:0}'
    + '#pouchColorSlot .pcSwatch i{height:13px;width:13px;border-radius:50%;border:1px solid #9aa6c4}'
    + '#pouchColorSlot .pcColorDraft ol{list-style:none;padding:0;margin:5px 0}'
    + '#pouchColorSlot .pcColorDraft li{display:flex;align-items:center;gap:3px}#pouchColorSlot .pcDelay{width:5em}'
    + '#pouchColorSlot #pcDelayHelp{margin:5px 0;font-size:.9em}'
    + '#pouchColorSlot .pcColorCommit{width:100%}'
    + '#pouchColorSlot .pcOtherColor{padding:3px 6px;min-height:28px;border:1px solid #44557f;border-radius:6px;white-space:nowrap}#pouchColorSlot summary{cursor:pointer}#pouchColorSlot .pcUseColor{margin-left:4px}'
    + '#pouchColorSlot .pcOtherColor:focus-within{outline:2px solid #87a5ec}'
    + '#pouchColorSlot input[type=color]{width:35px;height:26px;vertical-align:middle;cursor:pointer}';
  document.head.append(style);
  const swatches = slot.querySelector('.pcSwatches'), picker = slot.querySelector('input');
  const draft = slot.querySelector('.pcColorDraft'), order = draft.querySelector('ol');
  const sequence = [];
  function swatch(hex, label) {
    const button = document.createElement('button'), dot = document.createElement('i');
    button.type = 'button';
    button.className = 'pcSwatch';
    button.title = label;
    button.setAttribute('aria-label', label);
    dot.style.backgroundColor = hex;
    button.append(dot);
    return button;
  }
  function drawSequence() {
    draft.hidden = !sequence.length;
    order.replaceChildren(...sequence.map((color, i) => {
      const {name, hex} = color;
      const item = document.createElement('li');
      const button = swatch(hex, (i + 1) + '번째 ' + name + ' 빼기');
      button.onclick = () => {
        sequence.splice(i, 1);
        drawSequence();
        (order.children[Math.min(i, sequence.length - 1)]?.firstElementChild || swatches.firstElementChild).focus();
      };
      const delay = document.createElement('input');
      delay.className = 'pcDelay';
      delay.type = 'number';
      delay.min = '0';
      delay.step = '1';
      delay.required = true;
      delay.value = String(color.delay);
      delay.setAttribute('aria-label', (i + 1) + '번째 ' + name + ' 대기 시간(ms)');
      delay.setAttribute('aria-describedby', 'pcDelayHelp');
      delay.oninput = () => { if (delay.validity.valid) color.delay = delay.valueAsNumber; };
      item.append(button, delay);
      return item;
    }));
  }
  const chooseColor = (name, hex) => {
    sequence.push({name, hex, delay:0});
    drawSequence();
  };
  for (const pair of ['빨강 FF0000','주황 FF8800','노랑 FFDD00','초록 00CC44','하늘 33CCFF','파랑 0055FF','보라 8833FF','분홍 FF55AA','하양 FFFFFF','끄기 000000']) {
    const [name, value] = pair.split(' ');
    const hex = '#' + value, button = swatch(hex, name + ' 색상 선택');
    button.onclick = () => chooseColor(name, hex);
    swatches.insertBefore(button, picker.parentElement);
  }
  slot.querySelector('.pcUseColor').onclick = () => {
    chooseColor(picker.value.toUpperCase(), picker.value);
    picker.parentElement.open = false;
    picker.parentElement.querySelector('summary').focus();
  };
  draft.querySelector('.pcColorCommit').onclick = () => {
    if (!sequence.length) return;
    const name = sequence.length === 1 ? '불빛 ' + sequence[0].name : '불빛 조합 (' + sequence.length + '색)';
    for (const delay of order.querySelectorAll('.pcDelay')) {
      if (!delay.reportValidity()) return;
    }
    window.pouchAdd(name, sequenceCode(sequence));
    sequence.length = 0;
    drawSequence();
    swatches.firstElementChild.focus();
  };
})();
