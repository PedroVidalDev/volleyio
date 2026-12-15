import { Button } from '@/components/Button';

import type { ConnectionStatusProps } from './types';

/** Full-screen message while connecting, or when the connection failed / closed. */
export const ConnectionStatus = ({ status, error, onExit }: ConnectionStatusProps) => {
  if (status === 'ready') return null;
  const failed = status === 'error' || status === 'closed';

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        {failed ? (
          <>
            <h2 className="text-2xl font-bold">{status === 'closed' ? 'Conexão encerrada' : 'Falha ao conectar'}</h2>
            <p className="text-sm text-white/60">
              {error || 'O servidor não respondeu.'} Verifique se o backend está rodando (npm run dev na raiz).
            </p>
            <Button onClick={onExit}>Voltar ao lobby</Button>
          </>
        ) : (
          <p className="animate-pulse text-lg font-semibold text-white/80">Criando sala de treino…</p>
        )}
      </div>
    </div>
  );
};
