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

function micError(e) {
  const err = new Error(e && e.message ? e.message : 'Microphone unavailable');
  const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
  err.code = denied ? 'mic-denied' : 'mic-unavailable';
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
  let timer = null;
  let autoStopCb = null;

  const onVisibility = () => {
    if (document.visibilityState === 'hidden' && recording) autoStop();
  };

  async function autoStop() {
    const result = await stop();
    if (autoStopCb) autoStopCb(result);
  }

  async function start() {
    if (recording) return;
    ctx = await getAudioContext();
    if (!navigator.mediaDevices && getStream === defaultGetStream) throw micError(null);
    try {
      stream = await getStream();
    } catch (e) {
      throw micError(e);
    }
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
    recording = true;
    timer = setTimeout(autoStop, maxSeconds * 1000);
    document.addEventListener('visibilitychange', onVisibility);
  }

  async function stop() {
    if (!recording) return { samples: new Float32Array(0), sampleRate: ctx ? ctx.sampleRate : 48000 };
    recording = false;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    try { source.disconnect(); node.disconnect(); sink.disconnect(); } catch { /* already gone */ }
    if (node.port) node.port.onmessage = null;
    stream.getTracks().forEach((t) => t.stop());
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
    onAutoStop(cb) { autoStopCb = cb; },
  };
}
