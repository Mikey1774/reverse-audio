// Records raw microphone samples. Avoids MediaRecorder so iPhone and
// Android behave the same.
import { getAudioContext } from './context.js';
import { trimSilence } from './samples.js';

const loadedWorklets = new WeakSet();

function defaultGetStream() {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
  });
}

function micError(e, code) {
  const err = new Error(e && e.message ? e.message : 'Microphone unavailable');
  const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
  err.code = code || (denied ? 'mic-denied' : 'mic-unavailable');
  return err;
}

export function createRecorder({ maxSeconds = 5, getStream = defaultGetStream } = {}) {
  let ctx = null;
  let stream = null;
  let source = null;
  let node = null;
  let sink = null;
  let chunks = [];
  let recording = false;
  let pending = null; // a start that is still opening the mic
  let stopRequested = false;
  let timer = null;
  let autoStopCb = null;

  const onVisibility = () => {
    if (document.visibilityState === 'hidden' && recording) autoStop('hidden');
  };

  async function autoStop(reason) {
    const result = await stop();
    if (result && autoStopCb) autoStopCb(result, reason);
  }

  function teardown() {
    try { if (source) source.disconnect(); if (node) node.disconnect(); if (sink) sink.disconnect(); } catch { /* gone */ }
    if (node && node.port) node.port.onmessage = null;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    source = node = sink = stream = null;
  }

  async function openMic() {
    ctx = await getAudioContext();
    if (!navigator.mediaDevices && getStream === defaultGetStream) throw micError(null);
    try {
      stream = await getStream();
    } catch (e) {
      throw micError(e);
    }
    try {
      chunks = [];
      source = ctx.createMediaStreamSource(stream);
      sink = ctx.createGain();
      sink.gain.value = 0; // keep the node processing without making a sound
      if (ctx.audioWorklet && window.AudioWorkletNode) {
        if (!loadedWorklets.has(ctx)) {
          await ctx.audioWorklet.addModule(new URL('./recorder-worklet.js', import.meta.url));
          loadedWorklets.add(ctx);
        }
        node = new AudioWorkletNode(ctx, 'ra-recorder');
        node.port.onmessage = (e) => { if (recording) chunks.push(e.data); };
      } else {
        node = ctx.createScriptProcessor(4096, 1, 1);
        node.onaudioprocess = (e) => {
          if (recording) chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        };
      }
      source.connect(node);
      node.connect(sink);
      sink.connect(ctx.destination);
    } catch (e) {
      teardown();
      throw micError(e, 'mic-unavailable');
    }
    // Let go, or the page was hidden, while the mic was opening: don't record.
    if (stopRequested || document.visibilityState === 'hidden') {
      teardown();
      return;
    }
    recording = true;
    timer = setTimeout(() => autoStop('cap'), maxSeconds * 1000);
    document.addEventListener('visibilitychange', onVisibility);
  }

  function start() {
    if (recording) return Promise.resolve();
    if (pending) return pending; // a second tap joins the first start
    stopRequested = false;
    pending = openMic().finally(() => { pending = null; });
    return pending;
  }

  /** Resolves with the trimmed recording, or null if nothing was recording. */
  async function stop() {
    if (pending) {
      stopRequested = true;
      try { await pending; } catch { /* start failed */ }
    }
    if (!recording) return null;
    recording = false;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    teardown();
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const all = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) { all.set(c, offset); offset += c.length; }
    chunks = [];
    return { samples: trimSilence(all, ctx.sampleRate), sampleRate: ctx.sampleRate };
  }

  return {
    start,
    stop,
    isRecording: () => recording,
    /** cb(result, reason) where reason is 'cap' (time limit) or 'hidden' (app left). */
    onAutoStop(cb) { autoStopCb = cb; },
  };
}
