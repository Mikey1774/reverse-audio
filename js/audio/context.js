// One shared AudioContext for recording and playback.
let ctx = null;

/** Creates (once) and resumes the AudioContext. Call from a user gesture. */
export async function getAudioContext() {
  if (!ctx) {
    // iOS: let web audio play with the ring/silent switch on, alongside the mic.
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'play-and-record'; } catch { /* unsupported */ }
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ctx = new Ctx();
  }
  // iOS can report 'interrupted' after a call or Siri, not just 'suspended'.
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}
