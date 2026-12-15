import { createContext, useContext } from 'react';

import type { AudioSettingsContextValue } from './types';

export const AudioSettingsContext = createContext<AudioSettingsContextValue | null>(null);

export function useAudioSettingsContext(): AudioSettingsContextValue {
  const context = useContext(AudioSettingsContext);
  if (!context) throw new Error('useAudioSettingsContext must be used inside <AudioSettingsProvider>.');
  return context;
}
