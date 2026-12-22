// audio.js — WebAudio sound synthesis: every click, chime and clunk is
// generated in code, so the game ships no audio files and works offline.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, { type = 'sine', gain = 0.25, slide = 0, delay = 0 } = {}) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, { gain = 0.18, delay = 0, freq = 900 } = {}) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
  }

  const sounds = {
    click: () => tone(620, 0.07, { type: 'square', gain: 0.08 }),
    book: () => { tone(180, 0.12, { type: 'triangle', gain: 0.3, slide: -70 }); noise(0.06, { gain: 0.1, freq: 700 }); },
    drawer: () => { noise(0.35, { gain: 0.2, freq: 500 }); tone(120, 0.2, { type: 'triangle', gain: 0.25, delay: 0.25 }); },
    pickup: () => tone(520, 0.12, { type: 'sine', gain: 0.22, slide: 240 }),
    unlock: () => { tone(340, 0.08, { type: 'square', gain: 0.12 }); tone(520, 0.14, { type: 'square', gain: 0.12, delay: 0.09 }); },
    combine: () => { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.16, { gain: 0.16, delay: i * 0.07 })); noise(0.3, { gain: 0.06, freq: 2400 }); },
    reveal: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, { gain: 0.14, delay: i * 0.09 })); },
    beep: () => tone(880, 0.06, { type: 'square', gain: 0.09 }),
    safe: () => { tone(90, 0.25, { type: 'triangle', gain: 0.35 }); noise(0.15, { gain: 0.15, freq: 400 }); tone(784, 0.25, { gain: 0.14, delay: 0.12 }); },
    dial: () => { tone(300, 0.05, { type: 'square', gain: 0.14 }); noise(0.04, { gain: 0.1, freq: 1600 }); },
    lever: () => { noise(0.2, { gain: 0.2, freq: 600 }); tone(140, 0.3, { type: 'triangle', gain: 0.3, delay: 0.15 }); },
    fail: () => tone(160, 0.3, { type: 'sawtooth', gain: 0.12, slide: -60 }),
    moon: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.32, { gain: 0.13, delay: i * 0.1 })); },
    badge: () => { [880, 1175].forEach((f, i) => tone(f, 0.2, { gain: 0.12, delay: i * 0.08 })); },
    star: () => { tone(1319, 0.22, { gain: 0.12 }); tone(1760, 0.3, { gain: 0.08, delay: 0.06 }); },
    constellation: () => { [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.34, { gain: 0.12, delay: i * 0.1 })); },
    victory: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.35, { gain: 0.18, delay: i * 0.13 })); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.18, delay: i * 0.18 })); },
  };

  return {
    unlock() { ensure(); },
    play(name) { if (sounds[name]) sounds[name](); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
}
