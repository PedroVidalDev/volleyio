import { ROOM_CODE_LENGTH } from '@volleyio/shared';
import { useState, type FormEvent } from 'react';

import { createParty, joinParty, kickFromParty, leaveParty } from '@/colyseus/social';
import { useSocialStore } from '@/colyseus/socialStore';
import { useAuthContext } from '@/contexts/AuthContext';

import { normalizeRoomCode } from '../../../helpers';

/** The party from the social room, and opening or joining one by its code. */
export function usePartyPanel() {
  const { user, guest } = useAuthContext();
  const online = useSocialStore((state) => state.status === 'online');
  const party = useSocialStore((state) => state.party);
  const [code, setCode] = useState('');

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== ROOM_CODE_LENGTH) return;
    joinParty(code);
    setCode('');
  };

  return {
    party,
    userId: (user ?? guest)?.id ?? '',
    online,
    code,
    changeCode: (value: string) => setCode(normalizeRoomCode(value)),
    codeLength: ROOM_CODE_LENGTH,
    canJoin: online && code.length === ROOM_CODE_LENGTH,
    join,
    create: createParty,
    kick: kickFromParty,
    leave: leaveParty,
  };
}
