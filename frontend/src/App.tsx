import { BrowserRouter } from 'react-router';

import { AudioSettingsProvider } from './contexts/AudioSettingsContext/provider';
import { AuthProvider } from './contexts/AuthContext/provider';
import { TutorialProvider } from './contexts/TutorialContext/provider';
import { AppRoutes } from './Routes';

export const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AudioSettingsProvider>
        <TutorialProvider>
          <AppRoutes />
        </TutorialProvider>
      </AudioSettingsProvider>
    </AuthProvider>
  </BrowserRouter>
);
