import { ClientMessage, type MatchStateView, type TeamSize } from '@volleyio/shared';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { describeRoomError, type MatchRoom } from '@/colyseus/client';
import { connectToRoom } from '@/colyseus/roomSession';

import { COPIED_FEEDBACK_MS } from '../consts';
import { buildRoomView } from '../helpers';
import type { RoomView } from '../types';

/**
 * Joins (or reuses) the private room, mirrors its slots and follows everyone into the match.
 * The room is left by the lobby once the URL is no longer /room/:code ("Voltar" or browser back).
 */
export function useRoomPanel(code: string) {
  const navigate = useNavigate();
  const roomRef = useRef<MatchRoom | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let room: MatchRoom | undefined;
    const onState = (state: MatchStateView) => {
      if (!room || !state.players) return; // the first full state has not arrived yet
      if (state.started) navigate(`/room/${code}/play`, { replace: true });
      else setView(buildRoomView(state, room.sessionId));
    };
    const onLeave = () => {
      if (!cancelled) setError('A conexão com a sala foi encerrada.');
    };

    connectToRoom(code)
      .then((joined) => {
        if (cancelled) return;
        room = joined;
        roomRef.current = joined;
        joined.onStateChange(onState);
        joined.onLeave(onLeave);
        if (joined.state) onState(joined.state);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(describeRoomError(reason));
      });

    return () => {
      cancelled = true;
      room?.onStateChange.remove(onState);
      room?.onLeave.remove(onLeave);
    };
  }, [code, navigate]);

  const copyCode = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    });
  };

  return {
    view,
    error,
    copied,
    copyCode,
    switchTeam: () => roomRef.current?.send(ClientMessage.RoomSwitchTeam),
    start: () => roomRef.current?.send(ClientMessage.RoomStart),
    setTeamSize: (size: TeamSize) => roomRef.current?.send(ClientMessage.RoomSetTeamSize, size),
  };
}
