import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';

import { usePrivateRoomPanel } from './hooks/usePrivateRoomPanel';

/** Create a private 4v4 room, or join a friend's room with its code. */
export const PrivateRoomPanel = () => {
  const { code, changeCode, canJoin, codeLength, creating, error, create, join } = usePrivateRoomPanel();

  return (
    <div className="cartoon-panel flex flex-col gap-3 p-5">
      <h2 className="text-xs font-bold tracking-widest text-ink/60 uppercase">Jogar com amigos</h2>
      <ErrorBanner message={error} />
      <Button variant="secondary" className="py-3" onClick={create} disabled={creating}>
        {creating ? 'Criando…' : '➕ Criar sala privada'}
      </Button>
      <form className="flex gap-2" onSubmit={join}>
        <input
          aria-label="Código da sala"
          placeholder="CÓDIGO"
          value={code}
          maxLength={codeLength}
          onChange={(event) => changeCode(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border-[3px] border-ink bg-white px-4 py-2 text-center text-xl font-bold tracking-[0.3em] text-ink uppercase outline-none placeholder:tracking-widest placeholder:text-ink/30 focus:border-team-a"
        />
        <Button type="submit" disabled={!canJoin}>
          Entrar
        </Button>
      </form>
    </div>
  );
};
