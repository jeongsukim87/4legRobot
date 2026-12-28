/* 창이 가려지면(다른 창·탭이 앞에 오면) 브라우저가 setTimeout 을 1초에 한 번으로 늦춘다. 그러면 USB 를 제때 읽지 못해 로봇 보고가 끊긴다
   (진짜 마이크로비트로 확인, 2026-12-25). 가려져 있는 동안의 짧은 기다림만 느려지지 않는 일꾼(Worker)에게 맡긴다. */
export function clockWorker(w, code) {
  let url;
  try {
    url = w.URL.createObjectURL(new w.Blob([code], { type: 'text/javascript' }));
    return new w.Worker(url);
  } catch { return null; }
  finally { if (url) w.URL.revokeObjectURL(url); }
}
export function steadyTimers(w = window, doc = document) {
  if (w.steady) return;
  const work = clockWorker(w, 'onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])');
  if (!work) return; w.steady = true;
  const later = w.setTimeout.bind(w), clear = w.clearTimeout.bind(w), wait = new Map(); let n = 0;
  const run = id => { const job = wait.get(id); wait.delete(id); job?.call(); };
  work.onmessage = e => run(e.data);
  work.onerror = () => {
    work.terminate(); w.setTimeout = later;
    for (const [id, job] of wait) later(() => run(id), Math.max(0, job.at - performance.now()));
  };
  w.setTimeout = (f, ms = 0, ...a) => { if (!doc.hidden || !(ms < 1000) || typeof f !== 'function') return later(f, ms, ...a); const id = -++n; wait.set(id, { call: () => f(...a), at: performance.now() + +ms }); work.postMessage([id, ms]); return id; };      // 음수 번호 = 일꾼이 맡은 것
  w.clearTimeout = id => { if (id < 0) wait.delete(id); else clear(id); };
}
