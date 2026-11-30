'use client';

/**
 * Synthesised UI audio (Web Audio API) — no audio files, nothing autoplays.
 * The AudioContext is only created after the visitor turns sound on, which is itself a user gesture.
 */
export type Cue = 'tick' | 'open' | 'launch' | 'flyby' | 'wave' | 'rumble' | 'orbit' | 'reel' | 'map' | 'achievement' | 'correct' | 'wrong';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambient: { stop: () => void } | null = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master! };
}

function noiseBuffer(c: AudioContext, seconds: number, brown = false) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, slideTo?: number) {
  const { ctx: c, out } = ac();
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function sweep(dur: number, vol: number, from: number, to: number, type: BiquadFilterType = 'bandpass', q = 1.2, brown = false) {
  const { ctx: c, out } = ac();
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, dur, brown);
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t);
}

export function play(cue: Cue) {
  try {
    switch (cue) {
      case 'tick':
        return tone(1800, 0.05, 0.025, 'sine');
      case 'open':
        return tone(520, 0.18, 0.03, 'triangle', 0, 780);
      case 'launch':
        tone(55, 0.9, 0.12, 'sine', 0, 38);
        return sweep(1.8, 0.16, 260, 2400, 'bandpass', 0.8);
      case 'flyby':
        return sweep(1.5, 0.14, 300, 3200, 'bandpass', 1.6);
      case 'wave':
        return sweep(2.0, 0.14, 200, 900, 'lowpass', 0.7, true);
      case 'rumble':
        tone(42, 1.4, 0.1, 'sawtooth', 0, 30);
        return sweep(1.6, 0.12, 120, 500, 'lowpass', 0.5, true);
      case 'orbit':
        tone(880, 0.25, 0.02, 'sine');
        tone(1320, 0.25, 0.018, 'sine', 0.18);
        return tone(1760, 0.4, 0.015, 'sine', 0.36);
      case 'reel':
        for (let i = 0; i < 10; i++) tone(2400, 0.015, 0.02, 'square', i * 0.07);
        return;
      case 'map':
        return tone(330, 0.8, 0.04, 'sine', 0, 990);
      case 'achievement':
        tone(660, 0.22, 0.04, 'triangle');
        return tone(990, 0.4, 0.04, 'triangle', 0.12);
      case 'correct':
        tone(740, 0.12, 0.035, 'triangle');
        return tone(1110, 0.2, 0.035, 'triangle', 0.08);
      case 'wrong':
        return tone(180, 0.25, 0.04, 'triangle', 0, 140);
    }
  } catch {
    /* audio unavailable */
  }
}

/** Very quiet low drone: filtered brown noise with a slow swell. */
export function setAmbient(on: boolean) {
  if (!on) {
    ambient?.stop();
    ambient = null;
    return;
  }
  if (ambient) return;
  try {
    const { ctx: c, out } = ac();
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 8, true);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 220;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.05, c.currentTime + 3);
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.05;
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(f).connect(g).connect(out);
    src.start();
    lfo.start();
    ambient = {
      stop: () => {
        const t = c.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + 0.8);
        src.stop(t + 0.9);
        lfo.stop(t + 0.9);
      },
    };
  } catch {
    /* audio unavailable */
  }
}
