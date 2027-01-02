/* 크롬끼리 바로 잇기 (WebRTC). 초대 글자는 우편함이 대신 날라 준다. 바깥 서버(STUN)는 쓰지 않아 같은 네트워크 안에서만 이어진다.
   막힌 곳에서는 조용히 포기하고 우편함으로 계속 간다. */
(function (root) {
  const CFG = { iceServers: [] }, wait = ms => new Promise(r => setTimeout(r, ms));
  const ready = pc => Promise.race([new Promise(r => { if (pc.iceGatheringState === 'complete') r(); else pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); }), wait(3000)]);
  const shut = (pc, all) => { all?.delete(pc); try { pc.close(); } catch { } };
  const down = (pc, ch, f) => { let once = 0; const go = () => { if (!once++) { shut(pc); f(); } }; ch.addEventListener('close', go); pc.addEventListener('connectionstatechange', () => /failed|closed/.test(pc.connectionState) && go()); return go; };

  function host(h, say = () => { }) {
    const seen = {}, live = {}, all = new Set(); let stop = false;
    h.onsig = async (k, s) => {
      if (stop || seen[k] === s.no) return; seen[k] = s.no; live[k]?.();
      const pc = new RTCPeerConnection(CFG); all.add(pc); pc.addEventListener('connectionstatechange', () => /failed|closed/.test(pc.connectionState) && all.delete(pc));
      pc.ondatachannel = ({ channel: ch }) => {
        const end = down(pc, ch, () => { all.delete(pc); if (live[k] === end) { delete live[k]; h.near.delete(k); say('끊김', k); } }); live[k] = end;
        ch.onmessage = async e => { if (stop) return; let i, r = null; try { const m = JSON.parse(e.data); i = m.i; if (m.p.k === k) r = await h.serve(k, m.p); } catch { } if (i !== undefined && ch.readyState === 'open') ch.send(JSON.stringify({ i, r })); };
        ch.onopen = () => { if (stop || seen[k] !== s.no) return shut(pc, all); h.near.add(k); delete h.sig[k]; say('직접', k); };
      };
      try { await pc.setRemoteDescription({ type: 'offer', sdp: s.s }); await pc.setLocalDescription(await pc.createAnswer()); await ready(pc); if (stop || seen[k] !== s.no) return shut(pc, all); h.sig[k] = { no: s.no, s: pc.localDescription.sdp }; } catch { return shut(pc, all); }      // 그사이 새 신청이 왔으면 옛 답을 올리지 않는다
      setTimeout(() => { if (h.sig[k]?.no === s.no) delete h.sig[k]; if (pc.connectionState !== 'connected') shut(pc, all); }, 60000);
    };
    return { stop() { stop = true; h.onsig = null; for (const k in live) live[k](); for (const pc of all) pc.close(); } };
  }

  function member(m, say = () => { }) {
    let tries = 0, stop = false, on = true, now = null, wake = null;
    const nap = ms => Promise.race([wait(ms), new Promise(r => wake = r)]), retry = () => { tries = 0; wake?.(); };      // 인터넷이 돌아오면 5분을 다 기다리지 않는다
    root.addEventListener?.('online', retry);
    async function dial() {
      const pc = new RTCPeerConnection(CFG), ch = pc.createDataChannel('c'), no = m.now(), asks = new Map(); let i = 0, done;
      const over = new Promise(r => done = r), end = down(pc, ch, () => { for (const f of asks.values()) f(null); if (m.fast === ask) m.fast = null; done(); }); now = end;
      const ask = p => new Promise(ok => { if (ch.readyState !== 'open') return ok(null); const n = ++i, t = setTimeout(() => { asks.delete(n); ok(null); end(); }, 2000); asks.set(n, r => { clearTimeout(t); asks.delete(n); ok(r); if (!r) end(); });      // 방장이 못 받았다고 하면 닫고 새로 잇는다
        try { ch.send(JSON.stringify({ i: n, p })); } catch { asks.get(n)?.(null); } });
      ch.onmessage = e => { try { const { i: n, r } = JSON.parse(e.data); asks.get(n)?.(r); } catch { } };
      const opened = new Promise(r => ch.onopen = () => r(true));
      await pc.setLocalDescription(await pc.createOffer()); await ready(pc); m.sig = { no, s: pc.localDescription.sdp };
      m.onsig = async s => { if (s.no !== no || pc.signalingState !== 'have-local-offer') return; try { await pc.setRemoteDescription({ type: 'answer', sdp: s.s }); } catch { end(); } };
      const ok = await Promise.race([opened, over, wait(60000)]); m.sig = null; if (ok !== true) { end(); return false; }
      while (!m.sure && !stop && ch.readyState === 'open') await wait(200);      // 자리가 정해진 뒤에 쓴다
      if (stop || ch.readyState !== 'open') { end(); return false; } m.fast = ask; tries = 0; m.tough = false; say('직접'); await over; say('우편함'); return true;
    }
    (async () => { while (!stop) { if (!on || !root.RTCPeerConnection) { await wait(1000); continue; } let ok = false; try { ok = await dial(); } catch { } if (!ok) tries++; m.tough = tries > 1; if (tries === 2) say('막힘'); await nap(tries > 1 ? m.slim ? Math.min(15000 * (tries - 1), 60000) * (.8 + Math.random() * .4) : 300000 : 5000); } })();      // 두 번 안 되면 막힌 곳으로 보고 5분에 한 번만 (slim 은 다른 길이 없으니 15초~1분마다)
    return { stop() { stop = true; root.removeEventListener?.('online', retry); now?.(); wake?.(); }, set(v) { on = v; if (!v) now?.(); else retry(); } };
  }
  root.CoopLink = { host, member };
})(window);
