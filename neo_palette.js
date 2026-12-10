(function () {
  'use strict';
  const setup = 'let strip = neopixel.create(DigitalPin.P0, 8, NeoPixelMode.RGB)  // 앞다리 불빛 두 줄(P0·P1)이 같이 켜져요';
  const colorLine = /^(\s*strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*\)\s*\)\s*;?[ \t]*)(.*)$/;
  const channels = hex => hex.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16));
  const colorCode = hex => 'strip.showColor(neopixel.rgb(' + channels(hex).join(', ') + '))  // ' + hex.toUpperCase();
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
  const colors=[
    ['빨강','#FF0000'],['주황','#FF8800'],['노랑','#FFDD00'],['초록','#00CC44'],
    ['하늘','#33CCFF'],['파랑','#0055FF'],['보라','#8833FF'],['분홍','#FF55AA'],['하양','#FFFFFF'],['끄기','#000000']
  ];
  function pick(host,choose,drag=null,verb='넣기',dotsOnly=false){
    const swatches=document.createElement('div');
    swatches.className=dotsOnly?'pcSwatches pcColorDots':'pcSwatches';
    swatches.setAttribute('role','group');
    swatches.setAttribute('aria-label','기본 불빛 색상');
    for(const [label,hex] of colors){
      const button=document.createElement('button'), dot=document.createElement('i');
      button.type='button';
      button.className='pcSwatch';
      button.setAttribute('aria-label',label+' 색상 '+verb);
      dot.style.backgroundColor=hex;
      button.title=label;
      button.append(dot);
      if(!dotsOnly)button.append(label);
      button.onclick=()=>choose(label,hex);
      drag?.(button,hex);
      swatches.append(button);
    }
    const custom=document.createElement('details');
    custom.className='pcOtherColor';
    custom.innerHTML='<summary>다른 색</summary><input type="color" aria-label="다른 색 선택" value="#ff8800">';
    const picker=custom.querySelector('input');
    picker.onchange=()=>{
      choose(picker.value.toUpperCase(),picker.value);
      if(!custom.isConnected)return;
      custom.open=false;
      custom.querySelector('summary').focus();
    };
    swatches.append(custom);
    host.append(swatches);
  }
  const BRIGHT=30;      /* 밝기 블록 처음 값 — 로봇의 처음 밝기(70)보다 조금 어둡게 (2026-12-10 선생님 «다소 밝아») */
  const brightCode=(v=BRIGHT)=>setup+'\nstrip.setBrightness('+v+')';
  globalThis.NeoPalette={apply,colors,pick,setup,brightCode,BRIGHT};
})();
