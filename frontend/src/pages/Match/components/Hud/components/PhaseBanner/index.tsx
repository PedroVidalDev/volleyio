import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../../../consts';
import { getBannerMessage } from '../../../../helpers';

export const PhaseBanner = () => {
  const match = useHudStore((state) => state.match);
  const message = getBannerMessage(match);
  if (!message) return null;

  return (
    <div className="pointer-events-none absolute top-[22%] left-1/2 -translate-x-1/2 text-center">
      <p className={`cartoon-title text-5xl ${message.team !== undefined ? TEAM_TEXT_CLASS[message.team] : ''}`}>
        {message.title}
      </p>
      {message.subtitle && <p className="cartoon-title mt-2 text-lg">{message.subtitle}</p>}
    </div>
  );
};
