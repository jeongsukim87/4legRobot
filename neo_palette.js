(function () {
  'use strict';
  const pins=[1,2,8,13];
  const bit=p=>pins.includes(p)?1<<pins.indexOf(p):0;
  function command(raw){
    const m=raw.split('//')[0].trim().match(/^neo\.(color|brightness|off|pins)\s*\(([^()]*)\)\s*;?$/);
    if(!m)return null;
    const parts=m[2].trim()?m[2].split(',').map(x=>x.trim()):[];
    if(parts.some(v=>!/^\d+$/.test(v)||+v>255))return null;
    const a=parts.map(Number);
    if(m[1]==='pins'){
      if(!a.length||a.some(p=>!bit(p))||new Set(a).size!==a.length)return null;
      return {t:'bright',pins:a,mask:a.reduce((v,p)=>v|bit(p),0),ms:0};
    }
    const n={color:3,brightness:1,off:0}[m[1]];
    if(a.length!==n && !(a.length===n+1&&bit(a[n])))return null;
    const target=bit(a[n]);
    return m[1]==='brightness'?{t:'bright',target,v:a[0],ms:0}:{t:'led',target,c:n?a.slice(0,3):[0,0,0],ms:0};
  }
  const packetLight=s=>s.mask?'J'+s.mask:(s.t==='led'?'C'+s.c.join(','):'B'+s.v)+(s.target?','+s.target:'');
  const modernColor=/^(\s*neo\.color\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*(?:,\s*\d+\s*)?\)\s*;?[ \t]*)(.*)$/;
  const colorLine = /^(\s*strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)(\s*\)\s*\)\s*;?[ \t]*)(.*)$/;
  const channels = hex => hex.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16));
  const colorCode = hex => 'neo.color(' + channels(hex).join(', ') + ')  // ' + hex.toUpperCase();
  function apply(code, cursorLine, hex) {
    const lines = code.split('\n');
    let line = cursorLine;
    const old = lines[line], rgb = channels(hex), match = old.match(modernColor)||old.match(colorLine);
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
    return {code:lines.join('\n'),line};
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
      button.title=verb==='바꾸기'
        ? '불빛을 바꿔 보고 싶을 때 선택한 불빛을 «'+label+'»로 바꿔요.'
        : '불빛을 바꿀 차례에 «'+label+'» 코드를 넣어요.';
      button.append(dot);
      if(!dotsOnly)button.append(label);
      button.onclick=()=>choose(label,hex);
      drag?.(button,hex,label);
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
  const brightCode=(v=BRIGHT)=>'neo.brightness('+v+')';
  const animations={
    blink:{label:'깜빡이기',id:1,interval:200,frames:6},
    wipe:{label:'차례로 켜기',id:2,interval:100,frames:8},
    chase:{label:'달리기',id:3,interval:80,frames:16},
    breathe:{label:'숨쉬기',id:4,interval:50,frames:32},
    rainbow:{label:'무지개',id:5,interval:80,frames:20},
    glow:{label:'은은하게',id:6,interval:50,frames:48},
    sparkle:{label:'반짝반짝',id:7,interval:100,frames:16,fw:26121008},      /* 한 칸씩 밝게, 나머지는 20% — 로봇 프로그램 반짝순서와 같음 */
    bounce:{label:'왔다갔다',id:8,interval:70,frames:14,fw:26121008},
    alternate:{label:'번갈아',id:9,interval:250,frames:8,fw:26121008},      /* 25%→100%→25% 물결 밝기 — 로봇 프로그램 26121007 의 은은표와 같은 값 */
  };
  const sparkleOrder=[3,6,1,7,4,0,5,2];
  const glowLevels=[64,65,67,71,77,84,92,102,112,123,135,147,160,173,185,197,208,218,228,236,243,249,253,255,256,255,253,249,243,236,228,218,208,197,185,173,160,147,135,123,112,102,92,84,77,71,67,65], glowFirmwareVersion=26121007;
  const firmwareVersion=26121004;
  const timingFirmwareVersion=26121005;
  const duringFirmwareVersion=26121006, duringMaxMs=600000;
  const readDone=line=>/^(neo|matrix)\s*\.\s*done\s*\(\s*(["'])(끄기|켜두기)\2\s*\)\s*;?$/.exec(line);
  const doneCode=(track,end="켜두기")=>track+'.done("'+end+'")';
  const speeds=[0.5,1,1.5,2,3];
  const off=[0,0,0], red=[255,0,0];
  const isCommand=line=>/^neo\s*\./.test(line);
  const hasTiming=({ms=0,speed=1})=>ms!==0||speed!==1;
  function playCode(k,c=red,wait=false,ms=0,speed=1){
    const args=['"'+k+'"',...(k==='rainbow'?off:c),wait==='동안'?'"동안"':wait];
    if(wait==='동안'){
      if(speed!==1)args.push(speed);
      return 'neo.play('+args.join(', ')+')';
    }
    if(hasTiming({ms,speed}))args.push(ms,speed);
    return 'neo.play('+args.join(', ')+')';
  }
  function read(line){
    const during=/,\s*(["'])동안\1\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?(\)\s*;?)$/.exec(line);
    if(during){
      const animation=read(line.slice(0,during.index)+", false, 0, "+(during[2]||1)+during[3]);
      return animation&&{...animation,during:true};
    }
    const match=/^neo\s*\.\s*play\s*\(\s*["']?(\w+)["']?\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(true|false)\s*(?:,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?)?\)\s*;?$/.exec(line);
    if(!match)return null;
    const [,k,r,g,b,wait,time='0',rate='1']=match, c=[+r,+g,+b], ms=+time, speed=+rate;
    if(!Object.hasOwn(animations,k)||c.some(value=>value>255)||ms>60000||!speeds.includes(speed))return null;
    return {k,c:k==='rainbow'?off.slice():c,wait:wait==='true',ms,speed};
  }
  function packet(animation){
    const {k,c,ms=0,speed=1}=animation, args=[animations[k].id,...c];
    if(hasTiming(animation))args.push(ms?Math.max(1,ms>60000?Math.min(duringMaxMs,Math.ceil(ms)):Math.round(ms)):0,Math.round(speed*10));
    return args;
  }
  const frameInterval=({k,speed=1})=>Math.max(20,Math.round(animations[k].interval/speed));
  const duration=animation=>animation.ms||frameInterval(animation)*animations[animation.k].frames;
  function frameIndex(animation,elapsed){
    const {k}=animation, {frames}=animations[k], interval=frameInterval(animation), end=duration(animation);
    if(elapsed>=end)return k==='rainbow'?(Math.ceil(end/interval)-1)%frames:frames;
    return Math.floor(Math.max(0,elapsed)/interval)%frames;
  }
  function rainbowColor(hue){
    const x=Math.round(255*(1-Math.abs(hue/60%2-1)));
    return [[255,x,0],[x,255,0],[0,255,x],[0,x,255],[x,0,255],[255,0,x]][Math.floor(hue/60)];
  }
  function frame(animation,elapsed){
    const {k,c}=animation, f=frameIndex(animation,elapsed);
    const {frames}=animations[k], done=f===frames;
    return Array.from({length:8},(_,i)=>{
      if(k==='rainbow')return rainbowColor((i*45+f*18)%360);
      if(done)return c.slice();
      if(k==='sparkle')return i===sparkleOrder[f%8]?c.slice():c.map(value=>(value*51)>>8);
      if(k==='bounce')return (i===(f<8?f:14-f)?c:off).slice();
      if(k==='alternate')return ((i<4)===(f%2===0)?c:off).slice();
      if(k==='glow'){
        const level=glowLevels[f%48];
        return c.map(value=>(value*level)>>8);
      }
      if(k==='breathe'){
        const level=(f<16?f+1:32-f)/16;
        return c.map(value=>Math.floor(value*level));
      }
      const on=k==='blink'?f%2===0:k==='wipe'?i<=f:i===f%8;
      return (on?c:off).slice();
    });
  }
  function lastColor(source){
    const rows=source.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*/g,comment=>comment.replace(/[^\n]/g,' ')).split('\n');
    for(let i=rows.length-1;i>=0;i--){
      const match=modernColor.exec(rows[i])||colorLine.exec(rows[i]);
      if(!match||match[8].trim())continue;
      const rgb=[+match[2],+match[4],+match[6]];
      if(rgb.every(value=>value<=255))return rgb;
    }
  }
  function animationDetails(open=false){
    const group=document.createElement('details'), label=document.createElement('summary');      // 고르기 창마다 움직이는 불빛을 따로 접어 둔다
    group.className='pcAnimations';
    group.open=open;
    label.textContent='✨ 움직이는 불빛';
    group.append(label);
    return group;
  }
  function pickAnimations(host,choose,drag=null,duringTile=null,open=false){
    const group=animationDetails(open), tiles=document.createElement('div');
    tiles.className='matrixTiles';
    for(const [k,{label:name}] of Object.entries(animations)){
      const tile=document.createElement('button'), code=playCode(k), title='✨ '+name;
      tile.type='button';
      tile.textContent=title;
      tile.onclick=()=>choose(title,code);
      drag?.(tile,title,code);
      tiles.append(tile);
    }
    duringTile?.(tiles);
    group.append(tiles);
    host.append(group);
    return group;
  }
  globalThis.NeoPalette={command,pins,bit,packetLight,apply,colors,pick,brightCode,BRIGHT,animations,firmwareVersion,timingFirmwareVersion,glowFirmwareVersion,duringFirmwareVersion,duringMaxMs,readDone,doneCode,speeds,
    isCommand,hasTiming,playCode,read,packet,duration,frameIndex,frame,channels,lastColor,animationDetails,pickAnimations};
})();
