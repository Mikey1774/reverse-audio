// Pure helpers for raw mono audio samples (Float32Array, -1..1).

/** Returns a new array with the samples in reverse order. */
export function reverseSamples(samples) {
  return Float32Array.from(samples).reverse();
}

/**
 * Cuts near-silence off both ends, keeping a little padding so words
 * don't start abruptly. Returns an empty array if nothing is loud enough.
 */
export function trimSilence(samples, sampleRate, { threshold = 0.02, padSeconds = 0.05 } = {}) {
  let start = 0;
  let end = samples.length - 1;
  while (start <= end && Math.abs(samples[start]) < threshold) start++;
  if (start > end) return new Float32Array(0);
  while (end > start && Math.abs(samples[end]) < threshold) end--;
  const pad = Math.round(sampleRate * padSeconds);
  return samples.slice(Math.max(0, start - pad), Math.min(samples.length, end + 1 + pad));
}

/** True when the recording holds at least 0.15 s of actual sound (padding not counted). */
export function isUsableRecording(samples, sampleRate) {
  return trimSilence(samples, sampleRate, { padSeconds: 0 }).length >= 0.15 * sampleRate;
}
