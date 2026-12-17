import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../../../consts';
import { getBannerMessage } from '../../../../helpers';
import { TONE_ANIMATION } from './consts';

export const PhaseBanner = () => {
  const match = useHudStore((state) => state.match);
  const message = getBannerMessage(match);
  if (!message) return null;

  return (
    <div
      // A new key per point replays the entrance animation even when two banners follow each other.
      key={`${match.phase}:${match.scoreA}:${match.scoreB}`}
      className={`pointer-events-none absolute top-[22%] left-1/2 -translate-x-1/2 text-center ${message.tone ? TONE_ANIMATION[message.tone] : ''}`}
    >
      <p className={`cartoon-title text-5xl ${message.team !== undefined ? TEAM_TEXT_CLASS[message.team] : ''}`}>
        {message.title}
      </p>
      {message.subtitle && <p className="cartoon-title mt-2 text-lg">{message.subtitle}</p>}
    </div>
  );
};
