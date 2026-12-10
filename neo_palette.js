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
  const BRIGHT=20;
  const brightCode=(v=BRIGHT)=>setup+'\nstrip.setBrightness('+v+')';
  const animations={
    blink:{label:'깜빡이기',id:1,interval:200,frames:6},
    wipe:{label:'차례로 켜기',id:2,interval:100,frames:8},
    chase:{label:'달리기',id:3,interval:80,frames:16},
    breathe:{label:'숨쉬기',id:4,interval:50,frames:32},
    rainbow:{label:'무지개',id:5,interval:80,frames:20},
  };
  const firmwareVersion=26121004;
  const off=[0,0,0], red=[255,0,0];
  const isCommand=line=>/^neo\s*\./.test(line);
  const playCode=(k,c=red,wait=false)=>'neo.play('+['"'+k+'"',...(k==='rainbow'?off:c),wait].join(', ')+')';      /* 설계대로 종류는 따옴표 안에 — matrix.playPattern("…") 과 같은 모양 */
  function read(line){
    const match=/^neo\s*\.\s*play\s*\(\s*[\"']?(\w+)[\"']?\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(true|false)\s*\)\s*;?$/.exec(line);
    if(!match)return null;
    const [,k,r,g,b,wait]=match, c=[+r,+g,+b];
    if(!Object.hasOwn(animations,k)||c.some(value=>value>255))return null;
    return {k,c:k==='rainbow'?off.slice():c,wait:wait==='true'};
  }
  const packet=({k,c})=>[animations[k].id,...c];
  const duration=({k})=>animations[k].interval*animations[k].frames;
  function frameIndex({k},elapsed){
    const {interval,frames}=animations[k];
    return Math.min(frames,Math.floor(Math.max(0,elapsed)/interval));
  }
  function rainbowColor(hue){
    const x=Math.round(255*(1-Math.abs(hue/60%2-1)));
    return [[255,x,0],[x,255,0],[0,255,x],[0,x,255],[x,0,255],[255,0,x]][Math.floor(hue/60)];
  }
  function frame(animation,elapsed){
    const {k,c}=animation, f=frameIndex(animation,elapsed);
    const {frames}=animations[k], done=f===frames;
    return Array.from({length:8},(_,i)=>{
      if(k==='rainbow')return rainbowColor((i*45+Math.min(f,frames-1)*18)%360);
      if(done)return c.slice();
      if(k==='breathe'){
        const level=(f<16?f+1:32-f)/16;
        return c.map(value=>Math.floor(value*level));
      }
      const on=k==='blink'?f%2===0:k==='wipe'?i<=f:i===f%8;
      return (on?c:off).slice();
    });
  }
  function pickAnimations(host,choose,drag=null){
    const group=document.createElement('div'), label=document.createElement('div'), tiles=document.createElement('div');
    label.textContent='✨ 움직이는 불빛';
    tiles.className='matrixTiles';
    for(const [k,{label:name}] of Object.entries(animations)){
      const tile=document.createElement('button'), code=playCode(k), title='✨ '+name;
      tile.type='button';
      tile.textContent=title;
      tile.onclick=()=>choose(title,code);
      drag?.(tile,title,code);
      tiles.append(tile);
    }
    group.append(label,tiles);
    host.append(group);
  }
  globalThis.NeoPalette={apply,colors,pick,setup,brightCode,BRIGHT,animations,firmwareVersion,
    isCommand,playCode,read,packet,duration,frameIndex,frame,channels,pickAnimations};
})();
