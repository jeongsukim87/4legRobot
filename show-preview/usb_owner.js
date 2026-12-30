// One Web Lock per physical board. Messages only negotiate an idle handoff;
// a message alone never grants USB access.
window.StudioUSB = (() => {
  const prefix = '4legRobot-usb-v1:';
  const bus = typeof BroadcastChannel === 'function' && new BroadcastChannel(prefix);
  const held = new Map(), pending = new Map();
  const changed = () => window.dispatchEvent(new Event('studio-usb-change'));
  const notify = () => { bus?.postMessage?.({type:'refresh'}); changed(); };
  const conflict = message => Object.assign(new Error(message), {usbConflict:true});
  const busy = '다른 창에서 작업 중이에요. 실행이나 전송이 끝나면 다시 연결해 주세요.';
  const occupied = '다른 창에서 사용 중이에요.';
  async function bounded(promise, ms=2000) {
    let timer;
    try {
      return await Promise.race([promise,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Object.assign(Error('USB 확인 시간이 다 됐어요'),{usbTimeout:true})),ms);
      })]);
    } finally { clearTimeout(timer); }
  }
  async function key(device) {
    const bytes = new TextEncoder().encode(device.serialNumber || 'unknown');
    const digest = new Uint8Array(await bounded(crypto.subtle.digest('SHA-256',bytes)));
    return prefix + Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function boards() {
    return (await bounded(navigator.usb.getDevices())).filter(d=>d.vendorId===3368 && d.productId===516);
  }
  // Publish the user's choice before releasing the Web Lock. New tabs and
  // tabs resuming from sleep must see it even if they missed the message.
  const manualKey = name => name + ':manual';
  const fallback = new Set();
  addEventListener('storage',e=>{if(e.key?.startsWith(prefix))changed();});
  function paused(name) {
    try { return fallback.has(name) || localStorage.getItem(manualKey(name))==='1'; }
    catch { return true; } // Storage unavailable: require explicit selection.
  }
  function manualOnly(lease, on) {
    if(!lease || held.get(lease.name)!==lease) return;
    const name=lease.name;
    try {
      if(on) localStorage.setItem(manualKey(name),'1');
      else localStorage.removeItem(manualKey(name));
      fallback.delete(name);
    } catch {
      if(on) fallback.add(name); else fallback.delete(name);
      bus?.postMessage?.({type:'temporary',name,on});
    }
    notify();
  }
  async function available(devices, automatic=false) {
    const names = new Set((await bounded(navigator.locks.query())).held.map(x=>x.name));
    for(const d of devices) {
      const name=await key(d);
      if(!names.has(name) && (!automatic || (d.serialNumber && !paused(name)))) return d;
    }
  }
  function take(name, owner, signal) {
    let expired=false;
    return bounded(new Promise((resolve,reject)=>{
      navigator.locks.request(name,signal ? {signal} : {ifAvailable:true}, lock=>{
        if(expired || signal?.aborted || !lock) return resolve(null);
        return new Promise(unlock=>{
          const lease={owner,name,unlock};
          held.set(name,lease);
          resolve(lease);
          notify();
        });
      }).then(()=>{if(!held.has(name))notify();},reject);
    }),signal ? 3600 : 2000).finally(()=>{expired=true;});
  }
  async function release(lease) {
    if(!lease || held.get(lease.name)!==lease) return;
    held.delete(lease.name);
    lease.unlock();
    // Let the lock manager process the release before replying.
    await bounded(navigator.locks.query(),500).catch(()=>{});
  }
  if(bus) bus.onmessage=async({data:m})=>{
    if(m?.type==='temporary'){
      if(m.on) fallback.add(m.name); else fallback.delete(m.name);
      return changed();
    }
    if(m?.type==='refresh') return changed();
    if(m?.type==='answer') return pending.get(m.id)?.(m.ok);
    if(m?.type!=='request') return;
    const lease=held.get(m.name);
    if(!lease)return;
    let ok=false;
    try {
      if(!lease.moving && lease.owner.idle()){
        lease.moving=true;
        try { await lease.owner.disconnect(); ok=held.get(m.name)!==lease; }
        finally { lease.moving=false; }
      }
    } finally { bus.postMessage({type:'answer',id:m.id,ok}); }
  };
  async function acquire(conn,owner,auto,transfer,preferred) {
    if(!navigator.locks) throw Error('USB 연결은 최신 Chrome 또는 Edge에서 사용해 주세요.');
    let device=preferred;
    if(!device && auto) device=await available(await boards(),true);
    if(!device && !auto) {
      const known=transfer ? await boards() : [];
      device=known.length===1 ? known[0] : await bounded(conn.chooseDevice(),60000);
    }
    if(!device && auto)throw Object.assign(new Error('자동 연결 대기'),{usbWaiting:true});
    if(!device) throw conflict(occupied);
    const name=await key(device);
    if(held.has(name))throw conflict('이 창에서 이미 사용 중인 장치예요.');
    let lease=await take(name,owner);
    if(!lease && transfer && !auto && bus){
      const id=crypto.randomUUID();
      // Queue first so a third tab cannot acquire during a handoff.
      const abort=new AbortController();
      const timer=setTimeout(()=>abort.abort(),3500);
      pending.set(id,ok=>{if(!ok)abort.abort();});
      try {
        const waiting=take(name,owner,abort.signal);
        bus.postMessage({type:'request',id,name});
        lease=await waiting;
      } catch(e) {
        if(abort.signal.aborted || e.usbTimeout)throw conflict(busy);
        throw e;
      } finally {
        clearTimeout(timer);
        abort.abort();
        pending.delete(id);
      }
    }
    if(!lease)throw conflict(occupied);
    // A different tab may have disconnected after the device scan.
    if(auto && paused(name)){
      await release(lease);
      throw Object.assign(new Error('자동 연결 대기'),{usbWaiting:true});
    }
    conn.usbDevice=device;
    return lease;
  }
  async function elsewhere(){
    if(!navigator.usb || !navigator.locks || held.size) return false;
    const devices=await boards();
    return !!devices.length && !(await available(devices)) && !held.size;
  }
  async function reconnect(lease) {
    // Flashing can re-enumerate the board with a different USBDevice object.
    const matches=(await boards()).filter(d=>d.serialNumber===lease.device.serialNumber);
    if(matches.length!==1) throw Error('같은 마이크로비트를 다시 찾지 못했어요.');
    return matches[0];
  }
  return {bounded,acquire,release,elsewhere,reconnect,manualOnly,autoDevice:async()=>available(await boards(),true)};
})();
