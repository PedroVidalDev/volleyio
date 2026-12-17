import { ROOM_CODE_LENGTH, type TeamSize } from '@volleyio/shared';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { createPrivateRoom, describeRoomError } from '@/colyseus/client';
import { holdRoom } from '@/colyseus/roomSession';
import { bringPartyTo } from '@/colyseus/social';

import { normalizeRoomCode } from '../../../helpers';

export function usePrivateRoomPanel(teamSize: TeamSize) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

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
    error,
    create,
    join,
  };
}
