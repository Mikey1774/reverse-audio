// The turn's recordings, kept in memory only. Wraps the recorder and player
// into the small interface the screens use.
import { createRecorder } from '../audio/recorder.js';
import { playSamples, stopPlayback } from '../audio/player.js';
import { isUsableRecording } from '../audio/samples.js';

// The copier hears the word backwards a little slower, as it's hard to follow.
// The guesser's playback stays at normal speed.
const COPY_HELP_RATE = 0.88;

export function createGameAudio({ getStream } = {}) {
  const clips = { word: null, copy: null };
  const recorder = createRecorder(getStream ? { getStream } : {});
  let current = null; // which clip is being recorded
  let onAuto = null;

  // A recording only replaces the old one if it actually has sound in it.
  function keep(name, result) {
    if (!isUsableRecording(result.samples, result.sampleRate)) return 'empty';
    clips[name] = result;
    return 'ok';
  }

  recorder.onAutoStop((result, reason) => {
    const name = current;
    current = null;
    // Leaving the app mid-recording throws the take away rather than using a try.
    let outcome = 'idle';
    if (name) outcome = reason === 'hidden' ? 'discarded' : keep(name, result);
    if (onAuto) onAuto(name, outcome, reason);
  });

  const slot = (name) => ({
    async start() {
      stopPlayback();
      current = name;
      try {
        await recorder.start();
      } catch (e) {
        current = null;
        throw e;
      }
    },
    /** 'ok' | 'empty' (no sound heard) | 'idle' (nothing was recording) */
    async stop() {
      const result = await recorder.stop();
      current = null;
      return result ? keep(name, result) : 'idle';
    },
    /** Stops and throws the take away (an accidental tap). */
    async cancel() {
      await recorder.stop();
      current = null;
    },
  });

  const play = (name, reverse, rate = 1) => {
    const c = clips[name];
    return c ? playSamples(c.samples, c.sampleRate, { reverse, rate }) : Promise.resolve();
  };

  return {
    recordWord: slot('word'),
    recordCopy: slot('copy'),
    onAutoStop(cb) { onAuto = cb; },
    has: (name) => !!clips[name],
    seconds: (name) => (clips[name] ? clips[name].samples.length / clips[name].sampleRate : 0),
    playWord: () => play('word', false),
    playWordReversed: () => play('word', true, COPY_HELP_RATE),
    playCopyReversed: () => play('copy', true),
    clearWord() { clips.word = null; },
    clearAll() {
      clips.word = null;
      clips.copy = null;
      stopPlayback();
    },
  };
}
