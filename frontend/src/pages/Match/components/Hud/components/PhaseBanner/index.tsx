import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../../../consts';
import { getBannerMessage } from '../../../../helpers';

export const PhaseBanner = () => {
  const match = useHudStore((state) => state.match);
  const message = getBannerMessage(match);
  if (!message) return null;

  return (
    <div className="pointer-events-none absolute top-[22%] left-1/2 -translate-x-1/2 text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
      <p className={`text-3xl font-black ${message.team !== undefined ? TEAM_TEXT_CLASS[message.team] : 'text-white'}`}>
        {message.title}
      </p>
      {message.subtitle && <p className="mt-1 text-base font-medium text-white/90">{message.subtitle}</p>}
    </div>
  );
};
