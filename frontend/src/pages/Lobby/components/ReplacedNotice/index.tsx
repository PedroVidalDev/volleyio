import { RefreshCw } from 'lucide-react';

import { connectSocial } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { Button } from '@/components/Button';

/** The same session connected from another tab, which took over party and queue: take them back here. */
export const ReplacedNotice = () => {
  const replaced = useSocialStore((state) => state.status === 'replaced');
  if (!replaced) return null;

  return (
    <div className="flex items-center gap-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
      <span className="flex-1">O VolleyIO foi aberto em outra aba.</span>
      <Button size="sm" onClick={connectSocial}>
        <RefreshCw /> Usar aqui
      </Button>
    </div>
  );
};
