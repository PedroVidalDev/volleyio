import type { ReactNode } from 'react';

import type { AudioSettings } from '@/storage/audioSettings';

export interface AudioSettingsContextValue {
  settings: AudioSettings;
  updateSettings(patch: Partial<AudioSettings>): void;
}

export interface AudioSettingsProviderProps {
  children: ReactNode;
}
