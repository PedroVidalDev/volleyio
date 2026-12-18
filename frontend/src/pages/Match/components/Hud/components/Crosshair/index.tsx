import { useHudStore } from '@/game/runtime/hudStore';

/** The aim at the center of the screen; F5 hides it. */
export const Crosshair = () => {
  const hidden = useHudStore((state) => state.aimHidden);
  if (hidden) return null;
  return (
    <div className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_var(--color-ink)]">
      <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
  );
};
