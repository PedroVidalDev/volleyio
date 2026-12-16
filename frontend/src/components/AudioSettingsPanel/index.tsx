import { Volume2, VolumeX } from 'lucide-react';

import { VOLUME_SLIDERS } from './consts';
import type { AudioSettingsPanelProps } from './types';

/** Volume sliders (0–100%) and a mute switch. */
export const AudioSettingsPanel = ({ settings, onChange }: AudioSettingsPanelProps) => (
  <div className="flex flex-col gap-3">
    {VOLUME_SLIDERS.map(({ key, label }) => (
      <label
        key={key}
        className={`flex items-center gap-3 text-sm font-semibold transition ${settings.muted ? 'text-ink-muted' : 'text-ink'}`}
      >
        <span className="w-16">{label}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings[key] * 100)}
          onChange={(event) => onChange({ [key]: Number(event.target.value) / 100 })}
          className="flex-1 cursor-pointer accent-team-a disabled:cursor-not-allowed"
          disabled={settings.muted}
        />
        <span className="w-10 text-right text-ink-muted tabular-nums">{Math.round(settings[key] * 100)}%</span>
      </label>
    ))}
    <button
      type="button"
      role="switch"
      aria-checked={!settings.muted}
      onClick={() => onChange({ muted: !settings.muted })}
      className="mt-1 flex cursor-pointer items-center justify-between rounded-xl bg-ink/5 px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-ink/8"
    >
      <span className="flex items-center gap-2">
        {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {settings.muted ? 'Som desligado' : 'Som ligado'}
      </span>
      <span className={`relative h-6 w-11 rounded-full transition ${settings.muted ? 'bg-ink/20' : 'bg-team-a'}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${settings.muted ? 'left-0.5' : 'left-5.5'}`}
        />
      </span>
    </button>
  </div>
);
