// Plays raw samples, optionally reversed. Only one sound plays at a time.
import { getAudioContext } from './context.js';
import { reverseSamples, louder } from './samples.js';


let current = null;

export function stopPlayback() {
  if (current) {
    const { node, done } = current;
    current = null;
    node.onended = null;
    try { node.stop(); } catch { /* not started */ }
    done();
  }
}

/** Resolves when playback finishes (or is stopped by another play). */
export async function playSamples(samples, sampleRate, { reverse = false, rate = 1 } = {}) {
  stopPlayback();
  if (!samples || samples.length === 0) return;
  const ctx = await getAudioContext();
  const data = louder(reverse ? reverseSamples(samples) : samples);
  const buffer = ctx.createBuffer(1, data.length, sampleRate);
  buffer.copyToChannel(data, 0);
  const node = ctx.createBufferSource();
  node.buffer = buffer;
  node.playbackRate.value = rate;
  node.connect(ctx.destination);
  await new Promise((resolve) => {
    const entry = { node, done: resolve };
    current = entry;
    node.onended = () => { if (current === entry) current = null; resolve(); };
    node.start();
  });
}
