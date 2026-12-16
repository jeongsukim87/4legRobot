import { Mp3Encoder } from './lamejs/dist/lamejs.js';

self.onmessage = ({data: {channels, rate}}) => {
  const encoder = new Mp3Encoder(channels.length, rate, 192);
  const chunks = [];
  const pcm = channels.map(() => new Int16Array(1152));
  for (let start = 0; start < channels[0].length; start += 1152) {
    const n = Math.min(1152, channels[0].length - start);
    channels.forEach((samples, c) => {
      for (let i = 0; i < n; i++)
        pcm[c][i] = Math.round(Math.max(-1, Math.min(1, samples[start+i])) * 32767);
    });
    const chunk = encoder.encodeBuffer(...pcm.map(x => x.subarray(0,n)));
    if (chunk.length) chunks.push(chunk);
  }
  chunks.push(encoder.flush());
  self.postMessage(new Blob(chunks, {type:'audio/mpeg'}));
};
