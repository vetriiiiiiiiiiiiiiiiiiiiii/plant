/**
 * Procedural ambience — no audio files. Desert wind is filtered brown noise
 * with a slow gust LFO; interaction ticks are short filtered sine blips.
 * Audio never starts by itself: enable() is only called from a user gesture.
 */
type Engine = {
  ctx: AudioContext;
  master: GainNode;
  wind: GainNode;
};

let engine: Engine | null = null;
let enabled = false;
const listeners = new Set<(on: boolean) => void>();
const KEY = 'mt-sound';

function build(): Engine | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Brown noise buffer (looped)
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 420;
  band.Q.value = 0.6;

  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 1400;

  // Gusts: LFO moving the band filter and gain
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 240;
  lfo.connect(lfoGain).connect(band.frequency);

  const wind = ctx.createGain();
  wind.gain.value = 0.55;
  const gust = ctx.createOscillator();
  gust.frequency.value = 0.045;
  const gustGain = ctx.createGain();
  gustGain.gain.value = 0.25;
  gust.connect(gustGain).connect(wind.gain);

  src.connect(band).connect(low).connect(wind).connect(master);
  src.start();
  lfo.start();
  gust.start();
  return { ctx, master, wind };
}

export function isSoundOn() {
  return enabled;
}

export function storedPreference(): boolean {
  try {
    return sessionStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    sessionStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable */
  }
  if (on && !engine) engine = build();
  if (engine) {
    if (on && engine.ctx.state === 'suspended') engine.ctx.resume();
    const t = engine.ctx.currentTime;
    engine.master.gain.cancelScheduledValues(t);
    engine.master.gain.setTargetAtTime(on ? 0.09 : 0, t, on ? 0.8 : 0.25);
  }
  listeners.forEach((l) => l(on));
}

export function onSound(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let lastTick = 0;
/** Soft interaction tick. kind: 'hover' | 'click' | 'mech' */
export function tick(kind: 'hover' | 'click' | 'mech' = 'hover') {
  if (!enabled || !engine) return;
  const now = performance.now();
  if (now - lastTick < 60) return;
  lastTick = now;
  const { ctx, master } = engine;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = kind === 'mech' ? 900 : 2400;
  if (kind === 'mech') {
    o.type = 'triangle';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.18);
  } else {
    o.type = 'sine';
    o.frequency.setValueAtTime(kind === 'click' ? 660 : 990, t);
    o.frequency.exponentialRampToValueAtTime(kind === 'click' ? 440 : 880, t + 0.12);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(kind === 'hover' ? 0.18 : 0.35, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'mech' ? 0.25 : 0.16));
  o.connect(f).connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.3);
}
