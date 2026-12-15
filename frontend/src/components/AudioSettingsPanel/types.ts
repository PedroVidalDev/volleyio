export interface AudioLevels {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
}

export interface AudioSettingsPanelProps {
  settings: AudioLevels;
  onChange(patch: Partial<AudioLevels>): void;
}
