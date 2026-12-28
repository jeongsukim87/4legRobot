// 코드·공연이 공유하는 자바스크립트 입력창. 학생이 고른 명령만 바꾼다.
(() => {
  const ta = document.getElementById('pText');
  if (!ta) return;
  const entries = [
    ['Work', '모터 12개의 변화값과 단계 수', 'Work('+ '0, '.repeat(12)+'10)', '0', '동작 모터 움직임'],
    ['basic.pause', '쉬기 · 1000ms는 1초', 'basic.pause(500)', '500', '쉬기 대기 pause'],
    ['복귀', '기본 자세로 돌아가기', '복귀()', '', '기본 자세 돌아가기 home'],
    ['for', '반복 · 횟수를 바꿔요', 'for (let i = 0; i < 2; i++) {\n    \n}', '2', '반복'],
    ['strip.showColor', '불빛 · 빨강, 초록, 파랑', 'strip.showColor(neopixel.rgb(255, 0, 0))', '255', '불빛 색 showcolor rgb'],
    ['neo.color','불빛 색 · 빨강, 초록, 파랑, 선택 핀','neo.color(255, 0, 0)','255','색'],
    ['neo.brightness','밝기 · 0~255','neo.brightness(80)','80','밝기'],
    ['neo.pins','연결 핀 · P1 P2 P8 P13','neo.pins(1, 2, 8, 13)','1, 2, 8, 13','핀'],
    ['neo.off','불빛 끄기','neo.off()','','끄기'],
    ['strip.setBrightness', '불빛 밝기 · 0~255', 'strip.setBrightness(80)', '80', '밝기 setbrightness'],
    ['matrix.showIcon', '표정 · 웃는 얼굴', 'matrix.showIcon("smile")', 'smile', '표정 아이콘 showicon'],
    ['neo.play', '불빛 깜빡이기', 'neo.play("blink", 255, 0, 0, true, 1000, 1)', '1000', '깜빡임 play'],
    ['pauseUntil', '로고를 누를 때까지 기다리기', 'pauseUntil(() => input.logoIsPressed())', '', '입력 로고', 'code'],
    ['neopixel.rgb', '빨강, 초록, 파랑 · 각각 0~255', 'neopixel.rgb(255, 0, 0)', '255', 'rgb', 'color']
  ];
  const menu=document.createElement('div');
  menu.id='robotSuggest';
  menu.hidden=true;
  menu.setAttribute('role','listbox');
  menu.setAttribute('aria-label','로봇 명령 자동완성');
  document.body.append(menu);
  ta.setAttribute('aria-autocomplete','list');
  ta.setAttribute('aria-controls',menu.id);
  ta.setAttribute('autocomplete','off');
  const style=document.createElement('style');
  style.textContent=[
    '#robotSuggest{position:fixed;z-index:14000;width:min(350px,calc(95vw / var(--z)));overflow:auto;overscroll-behavior:contain;border:1px solid #657da7;border-radius:9px;box-shadow:0 6px 20px #0007;background:#151f32;padding:4px;color:#edf5ff;box-sizing:border-box}',
    '#robotSuggest [role=option]{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;border-radius:5px;cursor:pointer;padding:7px 8px;font:13px/1.35 system-ui}',
    '#robotSuggest code{font:bold 13px Consolas,monospace;color:#9adaff}',
    '#robotSuggest small{font-size:12px;color:#d5e2f6}',
    '#robotSuggest [aria-selected=true]{background:#284e78;box-shadow:inset 3px 0 #71c8ff}',
    '#robotSuggest [role=option]:hover{background:#335a87}'
  ].join('\n');
  document.head.append(style);
  let composing=false, editing=false, active=0, state=null;
  const enabled=()=>document.activeElement===ta && !ta.readOnly && !ta.disabled &&
    ['code','show'].includes(document.body.dataset.mode) && ta.getClientRects().length;
  function close(){
    menu.hidden=true;
    state=null;
    ta.removeAttribute('aria-activedescendant');
  }
  // 주석과 따옴표 안에서는 학생이 쓴 문장을 그대로 둔다.
  function inCode(pos){
    const left=ta.value.slice(0,pos);
    const tokens=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/g;
    for(const m of left.matchAll(tokens)){
      if(m.index+m[0].length!==pos)continue;
      const t=m[0];
      if(t.startsWith('//'))return false;
      if(t.startsWith('/*'))return t.length>=4&&t.endsWith('*/');
      return t.length>1 && t.endsWith(t[0]) && (t.slice(0,-1).match(/\\+$/)?.[0].length||0)%2===0;
    }
    return true;
  }
  function position(){
    if(!state)return;
    if(!enabled() || ta.value!==state.source || ta.selectionStart!==state.pos || ta.selectionEnd!==state.pos)return close();
    const box=ta.getBoundingClientRect(), css=getComputedStyle(ta);
    const line=state.source.slice(0,state.pos).split('\n');
    const height=parseFloat(css.lineHeight);
    const top=box.top+ta.clientTop+parseFloat(css.paddingTop)+(line.length-1)*height-ta.scrollTop;
    if(top+height<Math.max(0,box.top)||top>Math.min(innerHeight,box.bottom))return close();
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font=css.fontSize+' '+css.fontFamily;
    const x=box.left+parseFloat(css.paddingLeft)+ctx.measureText(line.at(-1).replace(/\t/g,'        ')).width-ta.scrollLeft;
    const below=innerHeight-top-height-10, above=top-10;
    const down=below>=Math.min(205,menu.scrollHeight+2)||below>=above;
    menu.style.maxHeight=Math.min(210,Math.max(40,down?below:above))+'px';
    menu.style.left=Math.max(4,Math.min(x-10,box.right-menu.offsetWidth,innerWidth-menu.offsetWidth-4))+'px';
    menu.style.top=Math.max(4,down?top+height+4:top-menu.offsetHeight-4)+'px';
  }
  function select(i){
    active=(i+state.items.length)%state.items.length;
    Array.from(menu.children).forEach((el,j)=>el.setAttribute('aria-selected',String(j===active)));
    const el=menu.children[active];
    ta.setAttribute('aria-activedescendant',el.id);
    if(el.offsetTop<menu.scrollTop)menu.scrollTop=el.offsetTop;
    else if(el.offsetTop+el.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=el.offsetTop+el.offsetHeight-menu.clientHeight;
  }
  function suggest(manual=false){
    close();
    const pos=ta.selectionStart;
    if(!enabled() || ta.selectionEnd!==pos || !inCode(pos))return;
    const source=ta.value, left=source.slice(0,pos).split('\n').at(-1);
    const word=left.match(/[\w가-힣.]+$/)?.[0]||'';
    // 한글은 마지막 음절이 확정되기 전에도 목록을 보여 주되, 조합 키는 가로채지 않는다.
    if(composing && word!=='복' && word!=='복귀')return;
    const prefix=left.slice(0,left.length-word.length);
    const color=/^\s*strip\.showColor\s*\(\s*$/.test(prefix);
    if(!color && !/^\s*$/.test(prefix))return;
    if(!manual && word.length<2 && !/[가-힣]/.test(word))return;
    const q=word.toLowerCase();
    const items=entries.filter(([name,,sample,,aliases,scope])=>{
      if((scope==='color')!==color || (scope==='code' && document.body.dataset.mode!=='code'))return false;
      const key=name.toLowerCase();
      if(key.startsWith(q)||aliases.split(' ').some(a=>a.startsWith(q)))return true;
      // 자주 나오는 이웃 글자 뒤바뀜(Wrok 등)도 후보로만 보여 준다.
      for(let i=1;i<q.length && q.length>=3;i++){
        if(key.startsWith(q.slice(0,i-1)+q[i]+q[i-1]+q.slice(i+1)))return true;
      }
      return false;
    });
    if(!items.length)return;
    const end=pos+(source.slice(pos).match(/^[\w가-힣.]*/)?.[0].length||0);
    state={source,pos,start:pos-word.length,end,items,indent:left.match(/^\s*/)[0]};
    menu.replaceChildren();
    items.forEach(([name,desc],i)=>{
      const option=document.createElement('div'), label=document.createElement('code'), info=document.createElement('small');
      option.id='robotOption'+i; option.setAttribute('role','option');
      label.textContent=name+(name==='for'?' (…)':'()');info.textContent=desc;
      option.append(label,info);option.addEventListener('mousedown',e=>e.preventDefault());
      option.addEventListener('click',()=>accept(i));
      menu.append(option);
    });
    menu.hidden=false;menu.scrollTop=0;position();if(state)select(0);
  }
  function insert(from,to,value,focus,length=0){
    close();editing=true;
    try{
      ta.setSelectionRange(from,to);
      // 브라우저의 Ctrl+Z 이력에 완성 한 번을 한 번의 편집으로 남긴다.
      if(!document.execCommand('insertText',false,value)){
        ta.setRangeText(value,from,to,'end');
        ta.dispatchEvent(new Event('input',{bubbles:true}));
      }
      ta.setSelectionRange(focus,focus+length);
    }finally{editing=false;}
  }
  function accept(i){
    if(!state||!enabled()||ta.value!==state.source||ta.selectionStart!==state.pos||ta.selectionEnd!==state.pos)return close();
    const {source,start,end,items,indent}=state;
    const [name,,sample,field]=items[i];
    const hasArgs=/^[ \t]*\(/.test(source.slice(end));
    const value=hasArgs?name:sample.replaceAll('\n','\n'+indent);
    const offset=!hasArgs&&field?value.indexOf(field):value.length;
    if(composing){
      // 목록을 직접 클릭했을 때만 IME 조합을 먼저 확정한다.
      ta.blur();ta.focus({preventScroll:true});
      if(ta.value!==source)return close();
    }
    insert(start,end,value,start+offset,hasArgs?0:field.length);
  }
  ta.addEventListener('compositionstart',()=>{composing=true;close();});
  ta.addEventListener('compositionend',()=>{composing=false;suggest();});
  ta.addEventListener('input',e=>{
    if(editing)return;
    if(composing||e.isComposing){suggest();return;}
    if(['insertText','insertFromComposition'].includes(e.inputType))suggest();
    else close();
  });
  ta.addEventListener('keydown',e=>{
    if(composing||e.isComposing||e.keyCode===229||!enabled())return;
    if((e.ctrlKey||e.metaKey)&&e.code==='Space'){e.preventDefault();suggest(true);return;}
    if(e.ctrlKey||e.metaKey||e.altKey){close();return;}
    if(!state)return;
    if(['ArrowUp','ArrowDown','Escape','Enter','Tab'].includes(e.key)&&!e.shiftKey){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Escape')close();
      else if(e.key.startsWith('Arrow'))select(active+(e.key==='ArrowUp'?-1:1));
      else accept(active);
    }else if(e.key.length!==1 && e.key!=='Shift')close();
  });
  ta.addEventListener('beforeinput',e=>{
    if(editing||composing||e.isComposing||!e.cancelable||!enabled()||ta.selectionStart!==ta.selectionEnd)return;
    const pos=ta.selectionStart, src=ta.value;
    if(e.inputType==='deleteContentBackward'&&src.slice(pos-1,pos+1)==='()'&&inCode(pos)){
      e.preventDefault();insert(pos-1,pos+1,'',pos-1);return;
    }
    if(e.inputType!=='insertText'||!['(',')'].includes(e.data)||!inCode(pos))return;
    const right=src.slice(pos).split('\n')[0];
    if(e.data===')'&&right.startsWith(')')){
      e.preventDefault();close();ta.setSelectionRange(pos+1,pos+1);
    }else if(e.data==='(' && /^\s*(?:[);]|\/\/|$)/.test(right)){
      e.preventDefault();insert(pos,pos,'()',pos+1);
    }
  });
  ta.addEventListener('blur',close);
  ta.addEventListener('pointerdown',close);
  document.addEventListener('selectionchange',()=>{if(state)position();});
  window.addEventListener('resize',close);
  window.addEventListener('scroll',e=>{if(state&&!menu.contains(e.target))position();},true);
})();
