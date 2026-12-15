import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@volleyio/shared';

/** Uppercases and keeps only characters that can appear in a room code. */
export function normalizeRoomCode(raw: string): string {
  let code = '';
  for (const char of raw.toUpperCase()) {
    if (ROOM_CODE_ALPHABET.includes(char)) code += char;
  }
  return code.slice(0, ROOM_CODE_LENGTH);
}
