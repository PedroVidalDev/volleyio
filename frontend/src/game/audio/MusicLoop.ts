import {
  MUSIC_BASS,
  MUSIC_BASS_STEPS,
  MUSIC_CHORDS,
  MUSIC_FADE_SECONDS,
  MUSIC_LOOKAHEAD_SECONDS,
  MUSIC_MELODY,
  MUSIC_SCHEDULER_MS,
  MUSIC_STEP_SECONDS,
} from './consts';
import { midiToHz, tone } from './synth';

const STEPS_PER_BAR = 8;

/**
 * Cheerful procedural lobby loop (bass, chord plucks, lead, hats) with a lookahead scheduler,
 * or a looping override file when one was provided.
 */
export class MusicLoop {
  private readonly output: GainNode;
  private readonly timer: number | undefined;
  private readonly source: AudioBufferSourceNode | undefined;
  private nextTime: number;
  private step = 0;

  constructor(
    private readonly ctx: AudioContext,
    destination: AudioNode,
    override?: AudioBuffer,
  ) {
    this.output = ctx.createGain();
    this.output.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.output.gain.exponentialRampToValueAtTime(1, ctx.currentTime + MUSIC_FADE_SECONDS);
    this.output.connect(destination);
    this.nextTime = ctx.currentTime + 0.05;
    if (override) {
      this.source = ctx.createBufferSource();
      this.source.buffer = override;
      this.source.loop = true;
      this.source.connect(this.output);
      this.source.start();
    } else {
      this.timer = window.setInterval(() => this.schedule(), MUSIC_SCHEDULER_MS);
      this.schedule();
    }
  }

  stop(): void {
    window.clearInterval(this.timer);
    const now = this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setValueAtTime(Math.max(this.output.gain.value, 0.0001), now);
    this.output.gain.exponentialRampToValueAtTime(0.0001, now + MUSIC_FADE_SECONDS);
    this.source?.stop(now + MUSIC_FADE_SECONDS);
    window.setTimeout(() => this.output.disconnect(), MUSIC_FADE_SECONDS * 1000 + 100);
  }

  private schedule(): void {
    while (this.nextTime < this.ctx.currentTime + MUSIC_LOOKAHEAD_SECONDS) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += MUSIC_STEP_SECONDS;
      this.step = (this.step + 1) % MUSIC_MELODY.length;
    }
  }

  private playStep(step: number, t: number): void {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const beat = step % STEPS_PER_BAR;
    const out = this.output;
    if (MUSIC_BASS_STEPS.includes(beat)) {
      tone(this.ctx, out, t, { type: 'triangle', from: midiToHz(MUSIC_BASS[bar]), duration: 0.24, peak: 0.32 });
    }
    if (beat === 0 || beat === 4) {
      for (const note of MUSIC_CHORDS[bar]) {
        tone(this.ctx, out, t, { from: midiToHz(note), duration: 0.5, peak: 0.07, attack: 0.01 });
      }
    }
    const lead = MUSIC_MELODY[step];
    if (lead !== null) tone(this.ctx, out, t, { type: 'square', from: midiToHz(lead), duration: 0.22, peak: 0.05 });
    if (beat % 2 === 1) tone(this.ctx, out, t, { type: 'square', from: 8000, duration: 0.03, peak: 0.012 });
  }
}
