import {
  DEFAULT_MIX,
  MIN_REPEAT_SECONDS,
  MUSIC_NAME,
  OVERRIDE_BASE_URL,
  OVERRIDE_EXTENSIONS,
  SOUND_NAMES,
} from './consts';
import { MusicLoop } from './MusicLoop';
import { SYNTHS } from './synth';
import type { AudioMix, SoundName } from './types';

/**
 * Inputs that may count as a user gesture: browsers differ (touch unlocks on release, some keys
 * never do), so every one of them retries until the context is really running.
 */
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchend', 'click'] as const;

/**
 * Game audio: procedural Web Audio SFX and lobby music by default, replaced per sound by
 * optional files in public/audio/ (<name>.ogg or .mp3). The AudioContext is created lazily and
 * resumed on the first user gesture (browser autoplay rules).
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private mix: AudioMix = DEFAULT_MIX;
  private music: MusicLoop | null = null;
  private musicWanted = false;
  private readonly overrides = new Map<string, AudioBuffer>();
  private readonly lastPlayed = new Map<SoundName, number>();
  private readonly blockedListeners = new Set<() => void>();

  /** True while the browser holds the audio until the first interaction with the page. */
  get blocked(): boolean {
    return this.ctx?.state === 'suspended';
  }

  /** Notifies when `blocked` changes (for a hint in the UI); returns the unsubscribe function. */
  subscribeBlocked(listener: () => void): () => void {
    this.blockedListeners.add(listener);
    return () => this.blockedListeners.delete(listener);
  }

  applyMix(mix: AudioMix): void {
    this.mix = mix;
    this.updateGains();
  }

  /** Plays a sound effect, optionally delayed (to line up with the interpolated view). */
  play(name: SoundName, volume = 1, delaySeconds = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + delaySeconds;
    if (t - (this.lastPlayed.get(name) ?? Number.NEGATIVE_INFINITY) < MIN_REPEAT_SECONDS) return;
    this.lastPlayed.set(name, t);

    const voice = ctx.createGain();
    voice.gain.value = volume;
    voice.connect(this.sfxBus);
    const override = this.overrides.get(name);
    if (override) {
      const source = ctx.createBufferSource();
      source.buffer = override;
      source.connect(voice);
      source.start(t);
    } else {
      SYNTHS[name](ctx, voice, t);
    }
  }

  startMusic(): void {
    this.musicWanted = true;
    const ctx = this.ensureContext();
    if (ctx?.state === 'running') this.beginMusic();
  }

  stopMusic(): void {
    this.musicWanted = false;
    this.music?.stop();
    this.music = null;
  }

  private beginMusic(): void {
    if (this.music || !this.ctx || !this.musicBus) return;
    this.music = new MusicLoop(this.ctx, this.musicBus, this.overrides.get(MUSIC_NAME));
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof AudioContext === 'undefined') return null;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.updateGains();
    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'running' && this.musicWanted) this.beginMusic();
      for (const listener of this.blockedListeners) listener();
    });
    if (ctx.state === 'suspended') {
      this.resumeOnGesture(ctx);
      for (const listener of this.blockedListeners) listener();
    }
    void this.loadOverrides(ctx);
    return ctx;
  }

  private resumeOnGesture(ctx: AudioContext): void {
    const resume = () => void ctx.resume().catch(() => {});
    const unlocked = () => {
      if (ctx.state !== 'running') return;
      for (const type of UNLOCK_EVENTS) window.removeEventListener(type, resume, true);
      ctx.removeEventListener('statechange', unlocked);
    };
    for (const type of UNLOCK_EVENTS) window.addEventListener(type, resume, true);
    ctx.addEventListener('statechange', unlocked);
    resume();
  }

  private updateGains(): void {
    if (!this.ctx || !this.master || !this.musicBus || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.mix.muted ? 0 : this.mix.master, now, 0.02);
    this.musicBus.gain.setTargetAtTime(this.mix.music, now, 0.02);
    this.sfxBus.gain.setTargetAtTime(this.mix.sfx, now, 0.02);
  }

  private async loadOverrides(ctx: AudioContext): Promise<void> {
    await Promise.all([...SOUND_NAMES, MUSIC_NAME].map((name) => this.loadOverride(ctx, name)));
    // A music override that arrives after the procedural loop started replaces it.
    if (this.overrides.has(MUSIC_NAME) && this.music) {
      this.music.stop();
      this.music = null;
      if (this.musicWanted && ctx.state === 'running') this.beginMusic();
    }
  }

  private async loadOverride(ctx: AudioContext, name: string): Promise<void> {
    for (const extension of OVERRIDE_EXTENSIONS) {
      try {
        const url = `${OVERRIDE_BASE_URL}${name}.${extension}`;
        // HEAD first; the dev server answers unknown paths with index.html, so only real audio counts.
        const probe = await fetch(url, { method: 'HEAD' });
        if (!probe.ok || !probe.headers.get('content-type')?.startsWith('audio/')) continue;
        const response = await fetch(url);
        this.overrides.set(name, await ctx.decodeAudioData(await response.arrayBuffer()));
        return;
      } catch {
        // Missing or undecodable file: keep the procedural sound.
      }
    }
  }
}

export const audio = new AudioManager();
