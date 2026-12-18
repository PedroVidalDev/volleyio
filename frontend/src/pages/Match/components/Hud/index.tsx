import { PerfStats } from './components/PerfStats';
import { PhaseBanner } from './components/PhaseBanner';
import { Scoreboard } from './components/Scoreboard';
import { StakesTag } from './components/StakesTag';
import { StaminaBar } from './components/StaminaBar';
import { TutorialGuide } from './components/TutorialGuide';
import type { HudProps } from './types';

/** DOM overlay on top of the canvas. Each widget subscribes to its own slice of the HUD store. */
export const Hud = ({ runtime, mode, stakes }: HudProps) => (
  <div className="pointer-events-none absolute inset-0 select-none">
    {mode === 'tutorial' ? (
      <TutorialGuide />
    ) : (
      <>
        <StakesTag stakes={stakes} />
        <Scoreboard />
        <PhaseBanner />
      </>
    )}
    <StaminaBar />
    <PerfStats runtime={runtime} />
    <div className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_var(--color-ink)]">
      <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
    <p className="hud-panel absolute bottom-4 left-4 flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-xs font-semibold text-white/85">
      <kbd className="rounded-full bg-white/20 px-2 py-0.5 font-display text-white">ESC</kbd> menu
    </p>
  </div>
);
