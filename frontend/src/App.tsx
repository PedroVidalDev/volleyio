import { BrowserRouter } from 'react-router';

import { AuthProvider } from './contexts/AuthContext/provider';
import { AppRoutes } from './Routes';

export const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);
