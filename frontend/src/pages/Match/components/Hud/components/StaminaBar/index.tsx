import { STAMINA_MAX } from '@volleyio/shared';

import { useHudStore } from '@/game/runtime/hudStore';

import { staminaColorClass } from './helpers';

export const StaminaBar = () => {
  const stamina = useHudStore((state) => state.stamina);
  const exhausted = useHudStore((state) => state.exhausted);
  const percent = (stamina / STAMINA_MAX) * 100;

  return (
    <div className="pointer-events-none absolute bottom-6 left-1/2 w-80 -translate-x-1/2">
      <div className="cartoon-title mb-1 flex justify-between text-sm tracking-widest uppercase">
        <span>Estamina</span>
        <span className={exhausted ? 'text-red-400' : ''}>{exhausted ? 'Exausto!' : stamina}</span>
      </div>
      <div className="h-5 overflow-hidden rounded-full border-[3px] border-ink bg-cream shadow-[0_3px_0_var(--color-ink)]">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${staminaColorClass(stamina, exhausted)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};
