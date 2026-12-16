import { Outlet } from 'react-router';

import { GamePreview } from './components/GamePreview';
import { useWideScreen } from './hooks/useWideScreen';

/**
 * Frame of the login, register and password pages: a live game preview on the left (wide screens)
 * and the current page's form on the right. Being a layout route, the preview stays mounted while
 * moving between those pages; narrow screens never load it (no 3D or server connection for nothing).
 */
export const AuthShell = () => {
  const wide = useWideScreen();

  return (
    <main className="flex h-full bg-white">
      {wide && <GamePreview />}
      <div className="flex flex-1 overflow-y-auto px-6 py-10">
        <Outlet />
      </div>
    </main>
  );
};
