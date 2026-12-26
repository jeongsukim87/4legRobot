/* 5×5 display on the controller board. External NeoPixel commands use a separate track. */
const StudioMatrix = (() => {
  const bitmap = (...rows) => rows.join('');
  const blank = '0'.repeat(25);
  const icons = {
    smile: ['웃음', bitmap('00000','01010','00000','10001','01110')],
    sad: ['슬픔', bitmap('00000','01010','00000','01110','10001')],
    surprised: ['놀람', bitmap('00000','01010','00000','00100','01010')],
    heart: ['하트', bitmap('01010','11111','11111','01110','00100')],
    star: ['별', bitmap('00100','10101','01110','01010','10001')],
    check: ['체크', bitmap('00000','00001','00010','10100','01000')],
    spider: ['거미', bitmap('10101','01110','11111','01110','10101')],      /* 2026-12-10 선생님: 거미 느낌 표정·더 다양한 표정 */
    angry: ['화남', bitmap('10001','01010','00000','01110','10001')],
    sleepy: ['졸림', bitmap('00000','11011','00000','01110','00000')],
    cool: ['멋짐', bitmap('00000','11111','11011','00000','01110')],
    tongue: ['메롱', bitmap('00000','01010','00000','11111','00110')],
  };
  const patterns = {
    wink: ['찡긋', 200, [icons.smile[1], bitmap('00000','01011','00000','10001','01110'), icons.smile[1]]],
    pulse: ['두근두근', 200, [bitmap('00000','01010','01110','00100','00000'), icons.heart[1], bitmap('00000','01010','01110','00100','00000'), icons.heart[1]]],
    stripe: ['흐르는 줄', 150, [0,1,2,3,4].map(column=>Array.from({length:25},(_,i)=>Number(i%5===column)).join(''))],
    spiderwalk: ['거미 걷기', 200, [icons.spider[1], bitmap('01010','01110','11111','01110','01010'), icons.spider[1], bitmap('01010','01110','11111','01110','01010')]],
    blink: ['눈 깜빡', 150, [icons.smile[1], bitmap('00000','00000','11011','10001','01110'), icons.smile[1]]],
    spiderdrop: ['거미 내려오기', 200, [bitmap('01110','00000','00000','00000','00000'), bitmap('00100','01110','00000','00000','00000'), bitmap('00100','00100','01110','00000','00000'), bitmap('00100','00100','00100','01110','00000'), bitmap('00100','00100','00100','00100','01110')]],
    webgrow: ['거미줄 퍼지기', 200, [bitmap('00000','00000','00100','00000','00000'), bitmap('00000','01110','01010','01110','00000'), bitmap('11111','10001','10101','10001','11111'), bitmap('10101','01110','11011','01110','10101')]],
    spin: ['빙글빙글', 120, [bitmap('00100','00100','00100','00100','00100'), bitmap('00001','00010','00100','01000','10000'), bitmap('00000','00000','11111','00000','00000'), bitmap('10000','01000','00100','00010','00001')]],
  };
  const duringCode=(key='pulse')=>'matrix.playPattern("'+key+'", "동안")';
  const isCommand = line => /^matrix\s*\./.test(line);
  function read(line) {
    const m=/^matrix\.(showIcon|showLeds|playPattern)\(\s*"([A-Za-z0-9]+)"\s*(?:,\s*(true|false|"동안")\s*)?\)\s*;?$/.exec(line);
    if(!m)return null;
    const [,action,key,wait]=m;
    if(action==='playPattern'){
      const pattern=key==='heart'?'pulse':key;
      if(!Object.hasOwn(patterns,pattern)||!wait)return null;
      const [label,frameMs,frames]=patterns[pattern];
      return {label,frames,frameMs,wait:wait==='true',key,action,...(wait==='"동안"'?{during:true}:{})};
    }
    if(wait)return null;
    if(action==='showLeds'&&/^[01]{25}$/.test(key))return {label:'LED 패턴',frames:[key],key,action};
    if(action==='showIcon'&&Object.hasOwn(icons,key))return {label:icons[key][0],frames:[icons[key][1]],key,action};
    return null;
  }
  const firmwareVersion = 26120901;
  function packet(s){
    const frames=[s.frameMs||0,...s.frames.map(bits=>parseInt(bits,2))];
    return s.loopMs?[Math.max(1,Math.round(s.loopMs)),...frames]:frames;
  }
  function duration(s){return s.loopMs||(s.frameMs?s.frames.length*s.frameMs:0);}
  function frame(s,elapsed){
    if(!s)return null;
    if(s.loopMs){
      const index=elapsed>=s.loopMs?Math.ceil(s.loopMs/s.frameMs)-1:Math.floor(Math.max(0,elapsed)/s.frameMs);
      return s.frames[index%s.frames.length];
    }
    const index=s.frameMs?Math.floor(Math.max(0,elapsed)/s.frameMs):0;
    return s.frames[Math.min(index,s.frames.length-1)];
  }
  const digits=[
    ['111','101','101','101','111'],['010','110','010','010','111'],['111','001','111','100','111'],
    ['111','001','111','001','111'],['101','101','111','001','001'],['111','100','111','001','111'],
    ['111','100','111','101','111'],['111','001','010','010','010'],['111','101','111','101','111'],
    ['111','101','111','001','111']
  ];
  const smallDigits=[
    ['11','11','11'],['01','01','01'],['11','01','10'],['11','01','11'],['10','11','01'],
    ['11','10','01'],['10','11','11'],['11','01','01'],['11','00','11'],['11','11','01']
  ];
  function idleBitmap(){
    /* 진짜 로봇 LED 와 같은 방식: 0~9 는 숫자, 10 은 «10» 모양, 11~50 은 점(왼쪽 줄 = 십의 자리 개수, 오른쪽 두 줄 = 일의 자리 개수) */
    const n=Math.max(0,Math.min(50,Math.round(Number(window.TeamNo?.get()??1))||0));
    if(n<=9)return digits[n].map(row=>'0'+row+'0').join('');
    if(n===10)return ['10111','10101','10101','10101','10111'].join('');
    const g=Array.from({length:5},()=>Array(5).fill('0')), t=Math.floor(n/10), o=n%10;
    for(let i=0;i<t;i++)g[i][0]='1';
    for(let i=0;i<o;i++)g[i%5][3+Math.floor(i/5)]='1';
    return g.map(r=>r.join('')).join('');
  }
  let lastBoard, lastBits, idleBits, live=0, deadline=0, hold=false;
  function paint(bits){
    bits=bits??(idleBits??=idleBitmap());
    if(lastBoard?.parent&&lastBits===bits)return;
    const board=items.find(item=>item.key==='HW_MB')?.obj;
    if(!board?.userData.ui)return;
    lastBoard=board;
    lastBits=bits;
    for(let y=0;y<5;y++)for(let x=0;x<5;x++){
      // The LEDs face local -Z, so the viewer's left is the board's positive X.
      const material=board.userData.ui.leds[(4-x)*5+4-y].material;
      const on=bits[y*5+x]==='1';
      material.color.setHex(on?0xff3b3b:0x4a2329);
      material.emissive.setHex(on?0xf81818:0);
    }
    board.userData.matrix=bits;
  }
  function cancel(){live++;deadline=0;hold=false;idleBits=idleBitmap();paint(null);}
  const holds=s=>Boolean(s?.loopMs||s?.duringEnd);
  function conclude(){
    if(hold)return;
    const token=live, left=deadline-performance.now();
    if(left<=0){cancel();return;}
    setTimeout(()=>{if(token===live)cancel();},left);
  }
  function play(s,active,rate,standalone=false,offset=0){
    const token=++live;
    hold=holds(s);
    const start=performance.now()-offset/rate;
    deadline=start+Math.max(standalone||s.frames.length===1?1100:0,duration(s))/rate;
    const animate=now=>{
      if(token!==live)return;
      if(!active()){paint(null);return;}
      const elapsed=(now-start)*rate;
      if(standalone && elapsed>=Math.max(1100,duration(s))) {paint(null);return;}
      paint(frame(s,elapsed));
      if(standalone||elapsed<duration(s))requestAnimationFrame(animate);
    };
    animate(start+offset/rate);
  }
  function thumbnail(bits){
    const preview=document.createElement('span');
    preview.className='matrixThumbnail';
    preview.setAttribute('aria-hidden','true');
    for(const bit of bits){
      const pixel=document.createElement('i');
      if(bit==='1')pixel.className='on';
      preview.append(pixel);
    }
    return preview;
  }
  function pick(host,insert,drag=null,initial=null,wrap=null,duringTile=null){
    const makeButton=(text,click)=>{
      const b=document.createElement('button');
      b.type='button'; b.textContent=text; b.onclick=click; return b;
    };
    const tabs=document.createElement('div'), options=document.createElement('div'), controls=document.createElement('div');
    tabs.className='matrixTabs';
    options.className='matrixTiles';
    controls.className='matrixControls';
    let tab=initial?.action??'showIcon', custom=initial?.action==='showLeds'?initial.key:blank;
    let wait=initial?.wait??false;
    const command=(id=custom)=>'matrix.'+tab+'("'+id+'"'+(tab==='playPattern'?', '+wait:'')+')';
    function select(code){
      insert(read(code).label,code);
    }
    const add=makeButton(initial?'패턴 적용':'패턴 넣기',()=>select(command()));
    add.title=initial?'그림을 다 그렸으면 선택한 LED 그림을 새 그림으로 바꿔요.':'그림을 다 그렸으면 5×5 LED에 보여 줄 그림 코드를 넣어요.';
    const sync=()=>{
      controls.replaceChildren();
      if(tab==='playPattern'){
        const caption=document.createElement('label'), timing=document.createElement('select');
        caption.append('애니메이션 ',timing);
        timing.add(new Option('동작과 함께','false'));
        timing.add(new Option('끝까지 기다리기','true'));
        if(wrap&&initial?.action==='playPattern')timing.add(new Option('⬇ 다음 동작 하는 동안','wrap'));
        timing.value=String(wait);
        timing.onchange=()=>{
          if(timing.value==='wrap'){wrap();return;}
          wait=timing.value==='true';
          if(initial?.action===tab)select(command(initial.key));
        };
        controls.append(caption);
      }
      if(tab==='showLeds'){
        options.after(controls);
        controls.append(add);
      }else options.before(controls);
      controls.hidden=!controls.childElementCount;
    };
    const choices={showIcon:'아이콘',showLeds:'LED 패턴',playPattern:'애니메이션'};
    for(const [action,name] of Object.entries(choices)){
      const button=makeButton(name,()=>{
        if(tab===action)return;
        tab=action; draw();
      });
      button.dataset.action=action; tabs.append(button);
    }
    function draw(){
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.action===tab));
      options.replaceChildren();
      if(tab==='showLeds'){
        const pixels=document.createElement('div');
        pixels.className='matrixPixels';
        pixels.setAttribute('role','group');
        pixels.setAttribute('aria-label','5×5 LED');
        for(let i=0;i<25;i++){
          const pixel=makeButton('',()=>{
            custom=custom.slice(0,i)+(custom[i]==='0'?'1':'0')+custom.slice(i+1);
            pixel.setAttribute('aria-pressed',String(custom[i]==='1'));
          });
          pixel.setAttribute('aria-label',(Math.floor(i/5)+1)+'행 '+(i%5+1)+'열');
          pixel.title='LED 그림을 그릴 때 이 칸의 불을 켜거나 꺼요.';
          pixel.setAttribute('aria-pressed',String(custom[i]==='1'));
          pixels.append(pixel);
        }
        const presets=document.createElement('div');
        presets.className='matrixTiles';
        for(const [name,bits] of [['십자','0010000100111110010000100'],['테두리','1111110001100011000111111'],['비우기',blank]]){
          const b=makeButton(name,()=>{custom=bits;[...pixels.children].forEach((p,i)=>p.setAttribute('aria-pressed',String(bits[i]==='1')));});
          b.prepend(thumbnail(bits)); presets.append(b);
        }
        options.append(pixels,presets);
      }else{
        const entries=tab==='showIcon'?icons:patterns;
        for(const [id,definition] of Object.entries(entries)){
          const b=makeButton(definition[0],()=>select(command(id)));
          const bits=tab==='showIcon'?definition[1]:id==='stripe'?definition[2][2]:definition[2][1];
          b.prepend(thumbnail(bits));
          if(initial?.action===tab)b.setAttribute('aria-pressed',String(id===initial.key));
          if(drag)drag(b,()=>command(id));
          options.append(b);
        }
        if(tab==='playPattern'&&duringTile)duringTile(options);
      }
      sync();
    }
    if(drag)drag(add,()=>command());
    host.append(tabs,controls,options);
    draw();
  }
  return {isCommand,read,firmwareVersion,packet,duration,frame,paint,cancel,conclude,play,thumbnail,pick,patterns,blank,holds,duringCode};
})();
