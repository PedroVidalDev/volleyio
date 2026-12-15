import { useCallback, useMemo, useState } from 'react';

import { getAudioSettings, saveAudioSettings, type AudioSettings } from '@/storage/audioSettings';

import { AudioSettingsContext } from '.';
import { DEFAULT_AUDIO_SETTINGS } from './consts';
import type { AudioSettingsContextValue, AudioSettingsProviderProps } from './types';

/** Master / music / SFX volumes and mute, persisted in local storage. */
export const AudioSettingsProvider = ({ children }: AudioSettingsProviderProps) => {
  const [settings, setSettings] = useState<AudioSettings>(() => getAudioSettings() ?? DEFAULT_AUDIO_SETTINGS);

  const updateSettings = useCallback((patch: Partial<AudioSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      saveAudioSettings(next);
      return next;
    });
  }, []);

  const value = useMemo<AudioSettingsContextValue>(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <AudioSettingsContext.Provider value={value}>{children}</AudioSettingsContext.Provider>;
};
