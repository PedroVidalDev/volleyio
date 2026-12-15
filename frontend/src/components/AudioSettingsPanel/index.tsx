import { VOLUME_SLIDERS } from './consts';
import type { AudioSettingsPanelProps } from './types';

/** Volume sliders (0–100%) and a mute toggle. */
export const AudioSettingsPanel = ({ settings, onChange }: AudioSettingsPanelProps) => (
  <div className="flex flex-col gap-3">
    {VOLUME_SLIDERS.map(({ key, label }) => (
      <label key={key} className="flex items-center gap-3 text-sm font-bold text-ink">
        <span className="w-16">{label}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings[key] * 100)}
          onChange={(event) => onChange({ [key]: Number(event.target.value) / 100 })}
          className="flex-1 accent-team-a"
          disabled={settings.muted}
        />
        <span className="w-10 text-right tabular-nums text-ink/60">{Math.round(settings[key] * 100)}%</span>
      </label>
    ))}
    <button
      type="button"
      onClick={() => onChange({ muted: !settings.muted })}
      className="cursor-pointer self-start rounded-xl border-[3px] border-ink bg-white px-3 py-1.5 text-sm font-bold text-ink"
    >
      {settings.muted ? '🔇 Som desligado' : '🔊 Som ligado'}
    </button>
  </div>
);
