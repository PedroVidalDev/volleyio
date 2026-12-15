import { randomInt } from 'node:crypto';

import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@volleyio/shared';

/** Random short access code (e.g. "K7QH2M"), unique among the codes already in use. */
export function generateRoomCode(inUse: ReadonlySet<string>): string {
  for (;;) {
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
    if (!inUse.has(code)) return code;
  }
}
