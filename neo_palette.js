(function () {
  'use strict';
  const setup = 'let strip = neopixel.create(DigitalPin.P0, 8, NeoPixelMode.RGB)';
  const colorLine = /^(\s*strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*\)\s*\)\s*;?[ \t]*)(.*)$/;
  const channels = hex => hex.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16));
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
  const slot = document.querySelector('#pouchColorSlot');
  if (!slot || typeof window.pouchAdd !== 'function') return;
  slot.innerHTML = '<div id="pouchColorChoices" class="pcColorPanel" hidden><div class="pcSwatches" role="group" aria-label="기본 불빛 색상"></div>'
    + '<div class="pcCustomColor"><label>직접 고르기 <input type="color" value="#ff8800"></label><button type="button" class="pcCustomAdd">담기</button></div></div>'
    + '<button type="button" class="pcColorToggle" aria-expanded="false" aria-controls="pouchColorChoices">색상 추가하기 <span aria-hidden="true">▴</span></button>';
  const style = document.createElement('style');
  style.textContent = '#pouchColorSlot{margin-top:5px}#pouchColorSlot .pcColorToggle{width:100%}'
    + '#pouchColorSlot .pcColorPanel{margin-bottom:5px;padding:5px;border:1px solid #3a4a78;border-radius:6px;background:#1b2338}'
    + '#pouchColorSlot .pcSwatches{display:flex;flex-wrap:wrap;gap:3px}'
    + '#pouchColorSlot .pcSwatch{display:grid;place-items:center;width:28px;min-height:28px;padding:0}'
    + '#pouchColorSlot .pcSwatch i{height:13px;width:13px;border-radius:50%;border:1px solid #9aa6c4}'
    + '#pouchColorSlot .pcCustomColor,#pouchColorSlot .pcCustomColor label{display:flex;align-items:center;gap:5px}'
    + '#pouchColorSlot .pcCustomColor{margin-top:5px;justify-content:space-between;flex-wrap:wrap}'
    + '#pouchColorSlot input[type=color]{width:33px;height:26px;padding:2px;background:#11182a;border:1px solid #44557f;border-radius:4px}';
  document.head.append(style);
  const panel = slot.querySelector('.pcColorPanel'), toggle = slot.querySelector('.pcColorToggle');
  const swatches = slot.querySelector('.pcSwatches'), picker = slot.querySelector('input');
  const setOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? '▾' : '▴';
    (open ? swatches.firstElementChild : toggle).focus();
  };
  const addColor = (name, hex) => {
    window.pouchAdd('불빛 ' + name, apply('', 0, hex).code);
    setOpen(false);
  };
  for (const pair of ['빨강 FF0000','주황 FF8800','노랑 FFDD00','초록 00CC44','하늘 33CCFF','파랑 0055FF','보라 8833FF','분홍 FF55AA','하양 FFFFFF','끄기 000000']) {
    const [name, value] = pair.split(' ');
    const button = document.createElement('button'), dot = document.createElement('i');
    button.type = 'button';
    button.className = 'pcSwatch';
    button.title = name + ' #' + value;
    button.setAttribute('aria-label', name + ' 색상 담기');
    dot.style.backgroundColor = '#' + value;
    button.append(dot);
    button.onclick = () => addColor(name, '#' + value);
    swatches.append(button);
  }
  toggle.onclick = () => setOpen(panel.hidden);
  slot.querySelector('.pcCustomAdd').onclick = () => addColor(picker.value.toUpperCase(), picker.value);
  slot.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { event.stopPropagation(); setOpen(false); } });
})();
