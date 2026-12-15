import { STAMINA_MAX } from '@volleyio/shared';
import { Zap } from 'lucide-react';

import { useHudStore } from '@/game/runtime/hudStore';

import { staminaColorClass } from './helpers';

export const StaminaBar = () => {
  const stamina = useHudStore((state) => state.stamina);
  const exhausted = useHudStore((state) => state.exhausted);
  const percent = (stamina / STAMINA_MAX) * 100;

  return (
    <div className="hud-panel pointer-events-none absolute bottom-6 left-1/2 w-80 -translate-x-1/2 rounded-2xl px-4 py-2.5">
      <div className="mb-1.5 flex justify-between text-[11px] font-bold tracking-[0.14em] uppercase">
        <span className="flex items-center gap-1.5 text-white/75">
          <Zap className="h-3.5 w-3.5" /> Estamina
        </span>
        <span className={exhausted ? 'text-red-300' : 'text-white tabular-nums'}>
          {exhausted ? 'Exausto!' : stamina}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${staminaColorClass(stamina, exhausted)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};
