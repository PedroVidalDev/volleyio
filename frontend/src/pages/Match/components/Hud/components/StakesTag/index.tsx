import { STAKES_COPY } from '../../../../consts';
import type { StakesTagProps } from './types';

/** Quick matches only: whether this one is worth PDL (ranked) or not (friendly, with a guest). */
export const StakesTag = ({ stakes }: StakesTagProps) => {
  if (stakes !== 'ranked' && stakes !== 'friendly') return null;
  const { icon: Icon, tag } = STAKES_COPY[stakes];
  return (
    <p className="hud-panel absolute top-4 left-4 flex items-center gap-1.5 rounded-full py-1 pr-3 pl-2.5 text-xs font-semibold text-white/90">
      <Icon className={`h-3.5 w-3.5 ${stakes === 'ranked' ? 'text-accent' : 'text-white'}`} />
      {tag}
    </p>
  );
};
