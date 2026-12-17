import { UsersRound } from 'lucide-react';

import { PartyPanel } from '../PartyPanel';
import { ReplacedNotice } from '../ReplacedNotice';

/** Right column of the lobby for guests: no friends, so the party is built with its code. */
export const GuestPanel = () => (
  <aside className="card-panel relative z-10 flex max-h-full w-80 shrink-0 animate-rise flex-col gap-4 self-start overflow-y-auto p-4 [animation-delay:140ms]">
    <h2 className="flex items-center gap-2 px-1 font-display text-xl font-semibold text-ink">
      <UsersRound className="h-5 w-5 text-team-a-deep" /> Jogar junto
    </h2>
    <ReplacedNotice />
    <p className="px-1 text-sm text-ink-muted">
      Crie uma party e passe o código para quem vai jogar com você, com ou sem conta. A party busca partida junta, entra
      junto na sua sala privada e fica no mesmo time.
    </p>
    <PartyPanel />
  </aside>
);
