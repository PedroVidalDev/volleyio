import { LogIn, Plus } from 'lucide-react';

import { Button } from '@/components/Button';

import { PartyCard } from './components/PartyCard';
import { usePartyPanel } from './hooks/usePartyPanel';

/** The party card, or (outside a party) opening one to share its code and joining someone's by theirs. */
export const PartyPanel = () => {
  const { party, userId, online, code, changeCode, codeLength, canJoin, join, create, kick, leave } = usePartyPanel();

  if (party) return <PartyCard party={party} userId={userId} onKick={kick} onLeave={leave} />;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-baseline justify-between px-1">
        <span className="eyebrow">Party</span>
        <span className="text-xs text-ink-muted">jogam sempre no mesmo time</span>
      </h3>
      <form className="flex gap-2" onSubmit={join}>
        <input
          aria-label="Código da party"
          placeholder="Código da party"
          value={code}
          maxLength={codeLength}
          onChange={(event) => changeCode(event.target.value)}
          className="min-w-0 flex-1 rounded-xl bg-mist px-3.5 py-2 font-display text-lg font-semibold tracking-[0.2em] text-ink uppercase ring-1 ring-ink/20 transition outline-none placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-ink-muted placeholder:normal-case hover:ring-ink/35 focus:bg-white focus:ring-2 focus:ring-team-a"
        />
        <Button type="submit" size="sm" disabled={!canJoin}>
          <LogIn /> Entrar
        </Button>
      </form>
      <Button variant="secondary" size="sm" onClick={create} disabled={!online}>
        <Plus /> Criar party e chamar pelo código
      </Button>
    </section>
  );
};
