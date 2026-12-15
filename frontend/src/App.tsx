import { BrowserRouter } from 'react-router';

import { AudioSettingsProvider } from './contexts/AudioSettingsContext/provider';
import { AuthProvider } from './contexts/AuthContext/provider';
import { AppRoutes } from './Routes';

export const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AudioSettingsProvider>
        <AppRoutes />
      </AudioSettingsProvider>
    </AuthProvider>
  </BrowserRouter>
);
