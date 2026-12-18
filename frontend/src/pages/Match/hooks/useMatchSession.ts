import { useEffect, useRef, useState } from 'react';
import { DEFAULT_TEAM_SIZE } from '@volleyio/shared';
import { useParams, useSearchParams } from 'react-router';

import { createTrainingRoom, createTutorialRoom, describeRoomError, type MatchRoom } from '@/colyseus/client';
import { connectToRoom } from '@/colyseus/roomSession';
import { useHudStore } from '@/game/runtime/hudStore';
import { MatchRuntime } from '@/game/runtime/MatchRuntime';

import { isOwnRoom, parseTeamSize } from '../helpers';
import type { MatchMode, MatchSession, SessionStatus } from '../types';

/**
 * Connects to the match room (a new training or tutorial room, or the room held since the lobby),
 * wires the imperative MatchRuntime to it and tears the runtime down on unmount.
 * Training and tutorial rooms are left on unmount; the others from the lobby or the exit button.
 */
export function useMatchSession(mode: MatchMode): MatchSession {
  const { code = '' } = useParams();
  const [searchParams] = useSearchParams();
  const teamSize = parseTeamSize(searchParams.get('size')) ?? DEFAULT_TEAM_SIZE;
  const hostRef = useRef<HTMLDivElement>(null);
  const [runtime, setRuntime] = useState<MatchRuntime | null>(null);
  const [status, setStatus] = useState<SessionStatus>('connecting');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let room: MatchRoom | undefined;
    let created: MatchRuntime | undefined;
    const onLeave = () => {
      if (!cancelled) setStatus('closed');
    };
    useHudStore.getState().reset();

    let connect: Promise<MatchRoom>;
    if (mode === 'training') connect = createTrainingRoom(teamSize);
    else if (mode === 'tutorial') connect = createTutorialRoom();
    else connect = connectToRoom(code);
    connect
      .then((joined) => {
        const host = hostRef.current;
        if (cancelled || !host) {
          if (isOwnRoom(mode)) void joined.leave();
          return;
        }
        room = joined;
        joined.onLeave(onLeave);
        created = new MatchRuntime(joined, host);
        setRuntime(created);
        setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(describeRoomError(reason));
      });

    return () => {
      cancelled = true;
      created?.dispose();
      room?.onLeave.remove(onLeave);
      if (isOwnRoom(mode)) void room?.leave();
    };
  }, [mode, code, teamSize]);

  return { hostRef, runtime, status, error };
}
