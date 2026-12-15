import { Button } from '@/components/Button';

import type { ConnectionStatusProps } from './types';

/** Full-screen message while connecting, or when the connection failed / closed. */
export const ConnectionStatus = ({ status, error, onExit }: ConnectionStatusProps) => {
  if (status === 'ready') return null;
  const failed = status === 'error' || status === 'closed';

  return (
    <div className="sky-background absolute inset-0 flex items-center justify-center">
      <div className="cartoon-panel flex max-w-md flex-col items-center gap-4 p-6 text-center">
        {failed ? (
          <>
            <h2 className="text-2xl font-bold text-ink">
              {status === 'closed' ? 'Conexão encerrada' : 'Falha ao conectar'}
            </h2>
            <p className="text-sm font-medium text-ink/70">
              {error || 'O servidor não respondeu.'} Verifique se o backend está rodando (npm run dev na raiz).
            </p>
            <Button onClick={onExit}>Voltar ao lobby</Button>
          </>
        ) : (
          <p className="animate-pulse text-xl font-bold text-ink">🏐 Criando sala de treino…</p>
        )}
      </div>
    </div>
  );
};
