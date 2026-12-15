import { Check, PartyPopper, X } from 'lucide-react';

import { respondToInvite } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { Button } from '@/components/Button';

import { Avatar } from '../Avatar';

/** Party invites to answer and short server notices, stacked at the top of the lobby. */
export const SocialToasts = () => {
  const invites = useSocialStore((state) => state.invites);
  const notices = useSocialStore((state) => state.notices);
  if (invites.length === 0 && notices.length === 0) return null;

  return (
    <div className="pointer-events-none fixed top-4 left-1/2 z-30 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
      {invites.map((invite) => (
        <div
          key={invite.id}
          role="alert"
          className="pointer-events-auto flex animate-pop items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_18px_40px_-16px_rgb(42_35_64/0.55)] ring-1 ring-ink/10"
        >
          <Avatar name={invite.from.name} />
          <p className="min-w-0 flex-1 text-sm leading-snug text-ink">
            <span className="flex items-center gap-1 font-display text-base font-semibold">
              <PartyPopper className="h-4 w-4 text-team-b-deep" /> Convite para party
            </span>
            <span className="text-ink-muted">
              <strong className="font-semibold text-ink">{invite.from.name}</strong> chamou você para jogar junto
            </span>
          </p>
          <Button
            size="icon-sm"
            onClick={() => respondToInvite(invite.id, true)}
            title="Aceitar"
            aria-label="Aceitar convite"
          >
            <Check />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => respondToInvite(invite.id, false)}
            title="Recusar"
            aria-label="Recusar convite"
          >
            <X />
          </Button>
        </div>
      ))}
      {notices.map((notice) => (
        <p
          key={notice.id}
          role="status"
          className="hud-panel animate-pop rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-white"
        >
          {notice.text}
        </p>
      ))}
    </div>
  );
};
