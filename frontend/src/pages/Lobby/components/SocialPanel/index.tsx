import { RefreshCw, UsersRound } from 'lucide-react';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';

import { AddFriendForm } from './components/AddFriendForm';
import { FriendCode } from './components/FriendCode';
import { FriendRow } from './components/FriendRow';
import { PanelSection } from './components/PanelSection';
import { PartyCard } from './components/PartyCard';
import { RequestRow } from './components/RequestRow';
import { useSocialPanel } from './hooks/useSocialPanel';

/** Right column of the lobby: friend code, add by code, requests, party and the friends list. */
export const SocialPanel = () => {
  const { friendCode, userId, status, party, list, onlineCount, friends, invite, kick, leaveParty, reconnect } =
    useSocialPanel();
  const { overview, loaded, error, busyId, reload, accept, removeRequest, remove } = friends;

  return (
    <aside className="glass-panel relative z-10 flex max-h-full w-80 shrink-0 animate-rise flex-col gap-4 overflow-y-auto p-4 [animation-delay:140ms]">
      <h2 className="flex items-center gap-2 px-1 font-display text-xl font-semibold text-ink">
        <UsersRound className="h-5 w-5 text-team-a-deep" /> Amigos
      </h2>
      {status === 'replaced' && (
        <div className="flex items-center gap-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
          <span className="flex-1">O VolleyIO foi aberto em outra aba.</span>
          <Button size="sm" onClick={reconnect}>
            <RefreshCw /> Usar aqui
          </Button>
        </div>
      )}
      <FriendCode code={friendCode} />
      <AddFriendForm onAdded={reload} />
      <ErrorBanner message={error} />

      {party && <PartyCard party={party} userId={userId} onKick={kick} onLeave={leaveParty} />}

      {overview.incoming.length > 0 && (
        <PanelSection title="Pedidos recebidos" aside={overview.incoming.length}>
          <ul className="flex flex-col gap-1.5">
            {overview.incoming.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                busy={busyId === request.id}
                onAccept={() => accept(request.id)}
                onRemove={() => removeRequest(request.id)}
                removeLabel="Recusar"
              />
            ))}
          </ul>
        </PanelSection>
      )}

      <PanelSection title="Seus amigos" aside={loaded && list.length > 0 ? `${onlineCount} online` : undefined}>
        {loaded && list.length === 0 ? (
          <p className="rounded-xl bg-ink/4 px-3 py-4 text-center text-sm text-ink-muted">
            Compartilhe seu código ou adicione o código de um amigo para jogarem juntos.
          </p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {list.map(({ friend, online, partyState }) => (
              <FriendRow
                key={friend.id}
                friend={friend}
                online={online}
                partyState={partyState}
                busy={busyId === friend.id}
                onInvite={() => invite(friend.id)}
                onRemove={() => remove(friend.id)}
              />
            ))}
          </ul>
        )}
      </PanelSection>

      {overview.outgoing.length > 0 && (
        <PanelSection title="Pedidos enviados" aside={overview.outgoing.length}>
          <ul className="flex flex-col gap-1.5">
            {overview.outgoing.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                busy={busyId === request.id}
                onRemove={() => removeRequest(request.id)}
                removeLabel="Cancelar pedido"
              />
            ))}
          </ul>
        </PanelSection>
      )}
    </aside>
  );
};
