// The turn's recordings, kept in memory only. Wraps the recorder and player
// into the small interface the screens use.
import { createRecorder } from '../audio/recorder.js';
import { playSamples, stopPlayback } from '../audio/player.js';
import { isUsableRecording } from '../audio/samples.js';

export function createGameAudio({ getStream } = {}) {
  const clips = { word: null, copy: null };
  const recorder = createRecorder(getStream ? { getStream } : {});
  let current = null; // which clip is being recorded
  let starting = null;
  let onAuto = null;

  // A recording only replaces the old one if it actually has sound in it.
  function keep(name, result) {
    if (!isUsableRecording(result.samples, result.sampleRate)) return 'empty';
    clips[name] = result;
    return 'ok';
  }

  recorder.onAutoStop((result) => {
    const name = current;
    current = null;
    const outcome = name ? keep(name, result) : 'idle';
    if (onAuto) onAuto(name, outcome);
  });

  const slot = (name) => ({
    async start() {
      stopPlayback();
      current = name;
      starting = recorder.start();
      try {
        await starting;
      } catch (e) {
        current = null;
        throw e;
      } finally {
        starting = null;
      }
    },
    /** 'ok' | 'empty' (no sound heard) | 'idle' (nothing was recording) */
    async stop() {
      if (starting) {
        try { await starting; } catch { return 'idle'; }
      }
      if (!recorder.isRecording()) return 'idle';
      current = null;
      return keep(name, await recorder.stop());
    },
  });

  const play = (name, reverse) => {
    const c = clips[name];
    return c ? playSamples(c.samples, c.sampleRate, { reverse }) : Promise.resolve();
  };

  return {
    recordWord: slot('word'),
    recordCopy: slot('copy'),
    onAutoStop(cb) { onAuto = cb; },
    has: (name) => !!clips[name],
    seconds: (name) => (clips[name] ? clips[name].samples.length / clips[name].sampleRate : 0),
    playWord: () => play('word', false),
    playWordReversed: () => play('word', true),
    playCopyReversed: () => play('copy', true),
    clearWord() { clips.word = null; },
    clearAll() {
      clips.word = null;
      clips.copy = null;
      stopPlayback();
    },
  };
}
