// body의 zoom을 제외한 레이아웃 좌표로 입력과 화면 측정을 통일한다.
(() => {
  'use strict';
  let z=1, installed=false;
  const dpr=Object.getOwnPropertyDescriptor(window,'devicePixelRatio').get;
  window.BigScreen={realDpr:()=>dpr.call(window), get zoom(){return z;}};

  function install(){
    // 구형 Chromium은 이미 zoom을 뺀 사각형을 돌려준다. offset은 별도로 측정한다.
    const probe=document.createElement('div');
    probe.style.cssText='position:fixed;left:0;top:0;width:80px;height:80px;visibility:hidden';
    document.body.append(probe);
    const scaleRects=probe.getBoundingClientRect().width>81;
    let scaleOffsets=false;
    probe.onmousemove=e=>{ scaleOffsets=e.offsetX===60; };
    probe.dispatchEvent(new MouseEvent('mousemove',{view:window,clientX:60,clientY:60}));
    probe.remove();

    function getters(obj,names,convert){
      if(!obj)return;
      for(const name of names.split(' ')){
        const desc=Object.getOwnPropertyDescriptor(obj,name);
        if(!desc?.get || !desc.configurable)continue;
        Object.defineProperty(obj,name,{...desc,get(){
          const value=desc.get.call(this);
          return z===1 ? value : convert(value);
        }});
      }
    }
    const divide=value=>value/z;
    getters(window,'innerWidth innerHeight',divide);
    getters(window,'devicePixelRatio',value=>value*z);
    getters(window.VisualViewport?.prototype,'width height offsetLeft offsetTop pageLeft pageTop',divide);
    getters(window.Touch?.prototype,'clientX clientY pageX pageY',divide);
    for(const type of [MouseEvent,window.PointerEvent,window.WheelEvent]){
      getters(type?.prototype,'clientX clientY x y pageX pageY movementX movementY',divide);
      if(scaleOffsets)getters(type?.prototype,'offsetX offsetY',divide);
    }
    // DOMRect은 매 호출마다 새로 만들어진다. DOMRectList의 item()도 유지한다.
    function adjust(rect){
      rect.x/=z; rect.y/=z; rect.width/=z; rect.height/=z;
    }
    if(scaleRects)for(const proto of [Element.prototype,Range.prototype]){
      for(const name of ['getBoundingClientRect','getClientRects']){
        const native=proto[name];
        proto[name]=function(...args){
          const result=native.apply(this,args);
          if(z!==1){
            if(name==='getClientRects')for(const rect of result)adjust(rect);
            else adjust(result);
          }
          return result;
        };
      }
    }
    for(const name of ['elementFromPoint','elementsFromPoint']){
      const native=document[name];
      document[name]=function(x,y){
        return z===1 ? native.apply(this,arguments) : native.call(this,x*z,y*z);
      };
    }
  }
  function update(){
    z=Number(getComputedStyle(document.documentElement).getPropertyValue('--z'))||1;
    if(z!==1 && !installed){
      install();
      installed=true;
    }
  }
  addEventListener('resize',update,true);
  addEventListener('beforeprint',()=>{z=1;});
  addEventListener('afterprint',update);
  update();
})();
