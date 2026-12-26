/* 크롬끼리 바로 잇기 (WebRTC). 초대 글자는 우편함이 대신 날라 준다. 바깥 서버(STUN)는 쓰지 않아 같은 네트워크 안에서만 이어진다.
   막힌 곳에서는 조용히 포기하고 우편함으로 계속 간다. */
(function (root) {
  const CFG = { iceServers: [] }, wait = ms => new Promise(r => setTimeout(r, ms));
  const ready = pc => Promise.race([new Promise(r => { if (pc.iceGatheringState === 'complete') r(); else pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); }), wait(3000)]);
  const down = (pc, ch, f) => { let once = 0; const go = () => { if (!once++) { try { pc.close(); } catch { } f(); } }; ch.addEventListener('close', go); pc.addEventListener('connectionstatechange', () => /failed|closed/.test(pc.connectionState) && go()); return go; };

  function host(h, say = () => { }) {
    const seen = {}, live = {};
    h.onsig = async (k, s) => {
      if (seen[k] === s.no) return; seen[k] = s.no; live[k]?.();
      const pc = new RTCPeerConnection(CFG);
      pc.ondatachannel = ({ channel: ch }) => {
        const end = down(pc, ch, () => { if (live[k] === end) { delete live[k]; h.near.delete(k); say('끊김', k); } }); live[k] = end;
        ch.onmessage = async e => { const { i, p } = JSON.parse(e.data); const r = p.k === k ? await h.serve(k, p) : null; if (ch.readyState === 'open') ch.send(JSON.stringify({ i, r })); };
        ch.onopen = () => { h.near.add(k); delete h.sig[k]; say('직접', k); };
      };
      try { await pc.setRemoteDescription({ type: 'offer', sdp: s.s }); await pc.setLocalDescription(await pc.createAnswer()); await ready(pc); h.sig[k] = { no: s.no, s: pc.localDescription.sdp }; } catch { pc.close(); }
      setTimeout(() => { if (h.sig[k]?.no === s.no) delete h.sig[k]; if (pc.connectionState !== 'connected') pc.close(); }, 60000);
    };
    return { stop() { h.onsig = null; for (const k in live) live[k](); } };
  }

  function member(m, say = () => { }) {
    let tries = 0, stop = false, on = true, now = null;
    async function dial() {
      const pc = new RTCPeerConnection(CFG), ch = pc.createDataChannel('c'), no = m.now(), asks = new Map(); let i = 0, done;
      const over = new Promise(r => done = r), end = down(pc, ch, () => { for (const f of asks.values()) f(null); if (m.fast === ask) m.fast = null; done(); }); now = end;
      const ask = p => new Promise(ok => { if (ch.readyState !== 'open') return ok(null); const n = ++i, t = setTimeout(() => { asks.delete(n); ok(null); end(); }, 2000); asks.set(n, r => { clearTimeout(t); asks.delete(n); ok(r); }); try { ch.send(JSON.stringify({ i: n, p })); } catch { asks.get(n)?.(null); } });
      ch.onmessage = e => { const { i: n, r } = JSON.parse(e.data); asks.get(n)?.(r); };
      const opened = new Promise(r => ch.onopen = () => r(true));
      await pc.setLocalDescription(await pc.createOffer()); await ready(pc); m.sig = { no, s: pc.localDescription.sdp };
      m.onsig = async s => { if (s.no !== no || pc.signalingState !== 'have-local-offer') return; try { await pc.setRemoteDescription({ type: 'answer', sdp: s.s }); } catch { end(); } };
      const ok = await Promise.race([opened, over, wait(60000)]); m.sig = null; if (ok !== true) { end(); return false; }
      while (!m.sure) await wait(200);      // 자리가 정해진 뒤에 쓴다
      m.fast = ask; tries = 0; say('직접'); await over; say('우편함'); return true;
    }
    (async () => { while (!stop) { if (!on || !root.RTCPeerConnection) { await wait(1000); continue; } let ok = false; try { ok = await dial(); } catch { } if (!ok) tries++; if (tries === 2) say('막힘'); await wait(tries > 1 ? m.slim ? 15000 : 300000 : 5000); } })();      // 두 번 안 되면 막힌 곳으로 보고 5분에 한 번만
    return { stop() { stop = true; now?.(); }, set(v) { on = v; if (!v) now?.(); else tries = 0; } };
  }
  root.CoopLink = { host, member };
})(window);
