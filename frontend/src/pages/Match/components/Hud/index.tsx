import { PerfStats } from './components/PerfStats';
import { PhaseBanner } from './components/PhaseBanner';
import { Scoreboard } from './components/Scoreboard';
import { StaminaBar } from './components/StaminaBar';
import type { HudProps } from './types';

/** DOM overlay on top of the canvas. Each widget subscribes to its own slice of the HUD store. */
export const Hud = ({ runtime }: HudProps) => (
  <div className="pointer-events-none absolute inset-0 select-none">
    <Scoreboard />
    <PhaseBanner />
    <StaminaBar />
    <PerfStats runtime={runtime} />
    <div className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_var(--color-ink)]">
      <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
    <p className="absolute bottom-4 left-4 rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-bold text-ink">
      ESC: menu
    </p>
  </div>
);
