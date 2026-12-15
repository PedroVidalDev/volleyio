const AUDIO_SETTINGS_KEY = 'volleyio@audio';

export interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
}

function isLevel(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1;
}

export function getAudioSettings(): AudioSettings | null {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return null;
    const { master, music, sfx, muted } = parsed as Record<string, unknown>;
    if (!isLevel(master) || !isLevel(music) || !isLevel(sfx) || typeof muted !== 'boolean') return null;
    return { master, music, sfx, muted };
  } catch {
    return null;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage unavailable: settings last until the tab closes.
  }
}
