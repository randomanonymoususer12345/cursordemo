function makeNoiseBuffer(ctx, seconds) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(ctx.destination);
    noiseBuffer = makeNoiseBuffer(ctx, 0.4);
    return ctx;
  }

  function canPlay() {
    if (muted || !ctx || !master) return false;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function envGain(start, peak, attack, hold, release) {
    const g = ctx.createGain();
    const t = ctx.currentTime + start;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.setValueAtTime(Math.max(0.0002, peak), t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    g.connect(master);
    return g;
  }

  function tone(freq, type, start, dur, peak, slideTo) {
    if (!canPlay()) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    const t = ctx.currentTime + start;
    osc.frequency.setValueAtTime(freq, t);
    if (typeof slideTo === "number") {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    }
    const g = envGain(start, peak, 0.012, Math.max(0.01, dur * 0.25), Math.max(0.04, dur * 0.7));
    osc.connect(g);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noiseBurst(start, dur, peak, freq, q) {
    if (!canPlay() || !noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = envGain(start, peak, 0.008, dur * 0.2, dur * 0.75);
    src.connect(filter);
    filter.connect(g);
    const t = ctx.currentTime + start;
    src.start(t);
    src.stop(t + dur + 0.04);
  }

  return {
    unlock() {
      const audio = ensureContext();
      if (!audio) return;
      if (audio.state === "suspended") {
        audio.resume().catch(() => {});
      }
    },

    setMuted(next) {
      muted = !!next;
      if (master) master.gain.value = muted ? 0 : 0.22;
    },

    isMuted() {
      return muted;
    },

    flap() {
      if (!canPlay()) return;
      noiseBurst(0, 0.12, 0.18, 1400, 0.8);
      tone(420, "sine", 0, 0.1, 0.08, 260);
    },

    collect() {
      if (!canPlay()) return;
      tone(784, "sine", 0, 0.12, 0.12);
      tone(1175, "triangle", 0.06, 0.16, 0.09);
      tone(1568, "sine", 0.12, 0.18, 0.06);
    },

    bump() {
      if (!canPlay()) return;
      tone(140, "triangle", 0, 0.14, 0.16, 70);
      noiseBurst(0, 0.08, 0.1, 280, 1.2);
    },

    goal() {
      if (!canPlay()) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        tone(freq, "sine", i * 0.09, 0.28, 0.11);
        tone(freq * 2, "triangle", i * 0.09, 0.18, 0.035);
      });
    },

    land() {
      if (!canPlay()) return;
      tone(180, "sine", 0, 0.08, 0.1, 90);
      noiseBurst(0, 0.06, 0.07, 500, 0.9);
    },
  };
}
