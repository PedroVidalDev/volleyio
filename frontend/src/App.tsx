import { BrowserRouter } from 'react-router';

import { AppRoutes } from './Routes';

export const App = () => (
  <BrowserRouter>
    <AppRoutes />
  </BrowserRouter>
);
