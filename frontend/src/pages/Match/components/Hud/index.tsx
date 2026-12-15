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
    <div className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80 shadow-[0_0_4px_rgba(0,0,0,0.8)]">
      <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
    <p className="absolute bottom-4 left-4 text-xs text-white/60">ESC: menu</p>
  </div>
);
