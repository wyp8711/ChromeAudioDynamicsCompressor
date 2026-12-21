import { EQ_BANDS } from './presets.js';

// 每個分頁一條處理鏈：source → EQ(5 段) → compressor → makeup gain → limiter → 喇叭
const ctx = new AudioContext({ latencyHint: 'interactive' });
const chains = new Map();

const dbToGain = (db) => Math.pow(10, db / 20);

function applySettings(chain, s) {
  const t = ctx.currentTime;
  const c = chain.comp;
  c.threshold.setTargetAtTime(s.threshold, t, 0.02);
  c.knee.setTargetAtTime(s.knee, t, 0.02);
  c.ratio.setTargetAtTime(s.ratio, t, 0.02);
  c.attack.setTargetAtTime(s.attack, t, 0.02);
  c.release.setTargetAtTime(s.release, t, 0.02);
  chain.makeup.gain.setTargetAtTime(dbToGain(s.makeup), t, 0.02);
  chain.eq.forEach((f, i) => f.gain.setTargetAtTime(s.eq?.[i] ?? 0, t, 0.02));
}

async function start(tabId, streamId, settings) {
  if (chains.has(tabId)) { applySettings(chains.get(tabId), settings); return; }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } },
    video: false
  });
  if (ctx.state !== 'running') await ctx.resume();

  const source = ctx.createMediaStreamSource(stream);
  const eq = EQ_BANDS.map((b) => {
    const f = ctx.createBiquadFilter();
    f.type = b.type;
    f.frequency.value = b.freq;
    if (b.q) f.Q.value = b.q;
    f.gain.value = 0;
    return f;
  });
  const comp = ctx.createDynamicsCompressor();
  const makeup = ctx.createGain();
  // 保護用的硬限制器，避免補償增益造成削波
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -1;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.05;

  let node = source;
  for (const f of eq) node = node.connect(f);
  node.connect(comp).connect(makeup).connect(limiter).connect(ctx.destination);
  const chain = { stream, source, eq, comp, makeup, limiter };
  applySettings(chain, settings);
  chains.set(tabId, chain);

  // 擷取被外部中止（例如分頁被其他程式擷取）時通知背景
  for (const track of stream.getAudioTracks()) {
    track.addEventListener('ended', () => {
      if (chains.get(tabId) === chain) {
        stop(tabId);
        chrome.runtime.sendMessage({ target: 'background', type: 'ended', tabId });
      }
    });
  }
}

function stop(tabId) {
  const chain = chains.get(tabId);
  if (!chain) return;
  chain.stream.getTracks().forEach((t) => t.stop());
  for (const n of [chain.source, ...chain.eq, chain.comp, chain.makeup, chain.limiter]) n.disconnect();
  chains.delete(tabId);
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  (async () => {
    switch (msg.type) {
      case 'start': await start(msg.tabId, msg.streamId, msg.settings); return { ok: true };
      case 'update': { const c = chains.get(msg.tabId); if (c) applySettings(c, msg.settings); return { ok: !!c }; }
      case 'stop': stop(msg.tabId); return { ok: true };
      case 'meter': { const c = chains.get(msg.tabId); return { ok: true, reduction: c ? c.comp.reduction : 0 }; }
      default: return { ok: false, error: 'unknown message' };
    }
  })().then(sendResponse, (e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});
