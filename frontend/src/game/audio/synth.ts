import type { SoundName, Synth } from './types';

let noiseBuffer: AudioBuffer | null = null;

function getNoise(ctx: AudioContext): AudioBuffer {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function envelope(ctx: AudioContext, out: AudioNode, t: number, attack: number, duration: number, peak: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  gain.connect(out);
  return gain;
}

interface ToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  duration: number;
  peak: number;
  attack?: number;
}

export function tone(ctx: AudioContext, out: AudioNode, t: number, options: ToneOptions): void {
  const { type = 'sine', from, to = from, duration, peak, attack = 0.004 } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  osc.connect(envelope(ctx, out, t, attack, duration, peak));
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

interface NoiseOptions {
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  duration: number;
  peak: number;
  attack?: number;
}

function noise(ctx: AudioContext, out: AudioNode, t: number, options: NoiseOptions): void {
  const { filter, freq, to = freq, q = 1, duration, peak, attack = 0.002 } = options;
  const source = ctx.createBufferSource();
  source.buffer = getNoise(ctx);
  // The buffer holds one second: longer bursts (rumbles, whooshes) loop it.
  source.loop = true;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.Q.value = q;
  biquad.frequency.setValueAtTime(freq, t);
  if (to !== freq) biquad.frequency.exponentialRampToValueAtTime(to, t + duration);
  source.connect(biquad).connect(envelope(ctx, out, t, attack, duration, peak));
  source.start(t, Math.random() * 0.5);
  source.stop(t + duration + 0.02);
}

export function midiToHz(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

function whistle(seconds: number): Synth {
  return (ctx, out, t) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = 2750;
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 32;
    const depth = ctx.createGain();
    depth.gain.value = 140;
    vibrato.connect(depth).connect(osc.frequency);
    osc.connect(envelope(ctx, out, t, 0.015, seconds, 0.22));
    for (const node of [osc, vibrato]) {
      node.start(t);
      node.stop(t + seconds + 0.02);
    }
  };
}

function jingle(notes: readonly number[], step: number, type: OscillatorType, peak: number): Synth {
  return (ctx, out, t) => {
    notes.forEach((note, index) => {
      const last = index === notes.length - 1;
      tone(ctx, out, t + index * step, {
        type,
        from: midiToHz(note),
        duration: last ? step * 3 : step * 1.4,
        peak,
      });
    });
  };
}

/** Partials of a struck bell (frequency ratio, level, decay seconds): inharmonic, the low ones ring longest. */
const BELL_PARTIALS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 1, 2.8],
  [2, 0.5, 1.9],
  [2.76, 0.35, 1.4],
  [5.4, 0.15, 0.7],
];

function bell(ctx: AudioContext, out: AudioNode, t: number, fundamental: number, peak: number): void {
  for (const [ratio, level, decay] of BELL_PARTIALS) {
    tone(ctx, out, t, { from: fundamental * ratio, duration: decay, peak: peak * level });
  }
}

/** Cartoon SFX synthesized on the fly: punchy, short and bouncy. */
export const SYNTHS: Record<SoundName, Synth> = {
  bump: (ctx, out, t) => {
    tone(ctx, out, t, { from: 210, to: 95, duration: 0.16, peak: 0.7 });
    noise(ctx, out, t, { filter: 'lowpass', freq: 1800, duration: 0.05, peak: 0.35 });
  },
  spike: (ctx, out, t) => {
    noise(ctx, out, t, { filter: 'highpass', freq: 1200, duration: 0.09, peak: 0.9 });
    tone(ctx, out, t, { from: 260, to: 55, duration: 0.22, peak: 0.9 });
    tone(ctx, out, t, { type: 'triangle', from: 900, to: 300, duration: 0.08, peak: 0.25 });
  },
  block: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'square', from: 150, to: 80, duration: 0.12, peak: 0.25 });
    noise(ctx, out, t, { filter: 'lowpass', freq: 900, duration: 0.08, peak: 0.5 });
    tone(ctx, out, t + 0.06, { from: 180, to: 90, duration: 0.12, peak: 0.5 });
  },
  dig: (ctx, out, t) => {
    tone(ctx, out, t, { from: 330, to: 160, duration: 0.12, peak: 0.55 });
    noise(ctx, out, t, { filter: 'bandpass', freq: 2500, q: 0.8, duration: 0.04, peak: 0.25 });
  },
  dive: (ctx, out, t) => {
    noise(ctx, out, t, { filter: 'bandpass', freq: 500, to: 2400, q: 1.2, duration: 0.32, peak: 0.4, attack: 0.05 });
  },
  jump: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'square', from: 280, to: 620, duration: 0.14, peak: 0.1 });
  },
  serve: (ctx, out, t) => {
    noise(ctx, out, t, { filter: 'bandpass', freq: 800, to: 2000, q: 2, duration: 0.25, peak: 0.25, attack: 0.04 });
    tone(ctx, out, t, { type: 'triangle', from: 400, to: 800, duration: 0.2, peak: 0.1 });
  },
  net: (ctx, out, t) => {
    noise(ctx, out, t, { filter: 'bandpass', freq: 900, q: 3, duration: 0.35, peak: 0.45 });
    tone(ctx, out, t, { type: 'sawtooth', from: 110, to: 90, duration: 0.25, peak: 0.1 });
  },
  ground: (ctx, out, t) => {
    tone(ctx, out, t, { from: 140, to: 45, duration: 0.25, peak: 0.8 });
    noise(ctx, out, t, { filter: 'lowpass', freq: 600, duration: 0.18, peak: 0.35 });
  },
  whistle: whistle(0.55),
  whistleShort: whistle(0.2),
  pointWon: jingle([72, 76, 79, 84], 0.08, 'triangle', 0.3),
  pointLost: jingle([67, 63, 60], 0.11, 'triangle', 0.22),
  victory: jingle([72, 76, 79, 84, 79, 84, 88], 0.11, 'square', 0.12),
  defeat: jingle([67, 66, 65, 64], 0.2, 'triangle', 0.25),
  stamina: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'square', from: 220, duration: 0.09, peak: 0.12 });
    tone(ctx, out, t + 0.13, { type: 'square', from: 196, duration: 0.12, peak: 0.12 });
  },
  // Timed with the promotion scene: a rising whoosh, the burst as the new badge lands, then a fanfare.
  rankUp: (ctx, out, t) => {
    noise(ctx, out, t, { filter: 'bandpass', freq: 300, to: 3200, q: 1.4, duration: 0.9, peak: 0.3, attack: 0.6 });
    tone(ctx, out, t, { type: 'triangle', from: 180, to: 720, duration: 0.9, peak: 0.08, attack: 0.5 });
    noise(ctx, out, t + 0.9, { filter: 'highpass', freq: 3000, duration: 0.6, peak: 0.3 });
    jingle([67, 72, 76, 79, 84], 0.075, 'square', 0.1)(ctx, out, t + 0.9);
    for (const note of [72, 76, 79, 84]) {
      tone(ctx, out, t + 1.28, { type: 'triangle', from: midiToHz(note), duration: 1.6, peak: 0.1, attack: 0.02 });
    }
  },
  // Timed with the demotion scene: a rumble while the badge shakes, cracks, a falling whoosh, then a
  // funeral bell tolling three times, each lower, over a sinking drone.
  rankDown: (ctx, out, t) => {
    noise(ctx, out, t + 0.3, { filter: 'lowpass', freq: 160, duration: 1.4, peak: 0.5, attack: 0.3 });
    for (const at of [0.8, 1.0, 1.25]) {
      noise(ctx, out, t + at, { filter: 'highpass', freq: 2500, duration: 0.05, peak: 0.6 });
    }
    noise(ctx, out, t + 1.7, {
      filter: 'bandpass',
      freq: 1800,
      to: 200,
      q: 1.5,
      duration: 1.3,
      peak: 0.25,
      attack: 0.1,
    });
    tone(ctx, out, t + 1.9, {
      type: 'triangle',
      from: midiToHz(33),
      to: midiToHz(31),
      duration: 3.4,
      peak: 0.12,
      attack: 0.6,
    });
    [50, 49, 46].forEach((note, index) => bell(ctx, out, t + 2 + index * 1.1, midiToHz(note), 0.32));
  },
};
