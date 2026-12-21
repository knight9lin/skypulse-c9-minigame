// Zero-asset synthesized Web Audio arcade SFX for live booth kiosks
export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'triangle', gainVal = 0.08, endFreq = freq) {
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), c.currentTime + dur);
    g.gain.setValueAtTime(gainVal, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(); osc.stop(c.currentTime + dur);
  }

  return {
    setMuted(v) { muted = Boolean(v); },
    isMuted() { return muted; },
    shoot() { tone(660, 0.07, 'square', 0.04, 280); },
    hit() { tone(420, 0.08, 'triangle', 0.06, 720); },
    dash() { tone(240, 0.14, 'sine', 0.07, 640); },
    cloud() { tone(190, 0.22, 'sine', 0.06, 120); },
    clutch() { tone(523, 0.12, 'triangle', 0.09, 1046); setTimeout(() => tone(784, 0.18, 'triangle', 0.09, 1318), 90); },
    miss() { tone(180, 0.2, 'sawtooth', 0.06, 95); },
  };
}
