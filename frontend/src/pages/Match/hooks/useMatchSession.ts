import { useEffect, useRef, useState } from 'react';

import { createTrainingRoom, type MatchRoom } from '@/colyseus/client';
import { useHudStore } from '@/game/runtime/hudStore';
import { MatchRuntime } from '@/game/runtime/MatchRuntime';
import { getPlayerName } from '@/storage/playerName';

import type { MatchSession, SessionStatus } from '../types';

/** Creates the training room, wires the imperative MatchRuntime to it and tears both down on unmount. */
export function useMatchSession(): MatchSession {
  const hostRef = useRef<HTMLDivElement>(null);
  const [runtime, setRuntime] = useState<MatchRuntime | null>(null);
  const [status, setStatus] = useState<SessionStatus>('connecting');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let room: MatchRoom | undefined;
    let created: MatchRuntime | undefined;
    useHudStore.getState().reset();

    createTrainingRoom(getPlayerName())
      .then((joined) => {
        room = joined;
        const host = hostRef.current;
        if (cancelled || !host) {
          void joined.leave();
          return;
        }
        joined.onLeave(() => {
          if (!cancelled) setStatus('closed');
        });
        created = new MatchRuntime(joined, host);
        setRuntime(created);
        setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(reason instanceof Error ? reason.message : 'Não foi possível conectar ao servidor.');
      });

    return () => {
      cancelled = true;
      created?.dispose();
      void room?.leave();
    };
  }, []);

  return { hostRef, runtime, status, error };
}
