import { ROOM_CODE_LENGTH, type TeamSize } from '@volleyio/shared';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { createPrivateRoom, describeRoomError } from '@/colyseus/client';
import { holdRoom } from '@/colyseus/roomSession';
import { bringPartyTo } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { teamSizeLabel } from '@/utils/teamSize';

import { normalizeRoomCode, partyHasGuest } from '../../../helpers';

export function usePrivateRoomPanel(teamSize: TeamSize) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  // Guests cannot enter private rooms: the party could not follow its leader there.
  const partyWithGuest = useSocialStore((state) => partyHasGuest(state.party));

  const create = async () => {
    setCreating(true);
    setError('');
    try {
      const room = await createPrivateRoom(teamSize);
      holdRoom(room);
      // Party leader: the other members follow into the room (the server ignores anyone else).
      bringPartyTo(room.roomId);
      navigate(`/room/${room.roomId}`);
    } catch (reason) {
      setError(describeRoomError(reason));
      setCreating(false);
    }
  };

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === ROOM_CODE_LENGTH) navigate(`/room/${code}`);
  };

  return {
    code,
    changeCode: (value: string) => setCode(normalizeRoomCode(value)),
    canJoin: code.length === ROOM_CODE_LENGTH,
    codeLength: ROOM_CODE_LENGTH,
    creating,
    createSubtitle: partyWithGuest
      ? 'Sua party tem convidado: salas privadas são só para contas'
      : `${teamSizeLabel(teamSize)} com amigos · vagas livres viram bots`,
    canCreate: !creating && !partyWithGuest,
    error,
    create,
    join,
  };
}
