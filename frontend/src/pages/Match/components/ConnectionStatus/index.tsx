import { ArrowLeft, Volleyball, WifiOff } from 'lucide-react';

import { Button } from '@/components/Button';

import type { ConnectionStatusProps } from './types';

/** Full-screen message while connecting, or when the connection failed / closed. */
export const ConnectionStatus = ({ connectingLabel, status, error, onExit }: ConnectionStatusProps) => {
  if (status === 'ready') return null;
  const failed = status === 'error' || status === 'closed';

  return (
    <div className="arena-background absolute inset-0 flex items-center justify-center p-6">
      <div className="card-panel flex max-w-md animate-pop flex-col items-center gap-4 p-8 text-center">
        {failed ? (
          <>
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <WifiOff className="h-7 w-7" />
            </span>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {status === 'closed' ? 'Conexão encerrada' : 'Falha ao conectar'}
            </h2>
            <p className="text-sm text-ink-muted">
              {error || 'A conexão com a partida caiu. Volte ao lobby e entre de novo.'}
            </p>
            <Button onClick={onExit}>
              <ArrowLeft /> Voltar ao lobby
            </Button>
          </>
        ) : (
          <>
            <Volleyball className="h-12 w-12 animate-bounce text-ink" strokeWidth={2.2} />
            <p className="font-display text-xl font-semibold text-ink">{connectingLabel}</p>
          </>
        )}
      </div>
    </div>
  );
};
