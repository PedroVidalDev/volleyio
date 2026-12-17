import { POINTS_TO_WIN, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, type PartyView } from '@volleyio/shared';

import type { SocialDestination } from '@/colyseus/socialStore';

export function trainingSubtitle(teamSize: number): string {
  const allies = teamSize - 1;
  return `Você + ${allies} ${allies === 1 ? 'bot' : 'bots'} contra ${teamSize} bots · até ${POINTS_TO_WIN} pontos`;
}

export function destinationPath(destination: SocialDestination): string {
  return destination.kind === 'quick' ? `/quick/${destination.id}` : `/room/${destination.id}`;
}

/** Uppercases and keeps only characters that can appear in a room or party code. */
export function normalizeRoomCode(raw: string): string {
  let code = '';
  for (const char of raw.toUpperCase()) {
    if (ROOM_CODE_ALPHABET.includes(char)) code += char;
  }
  return code.slice(0, ROOM_CODE_LENGTH);
}

/** A guest in the party makes its quick matches friendly (no PDL) and keeps it out of private rooms. */
export function partyHasGuest(party: PartyView | null): boolean {
  return party?.members.some((member) => member.guest) ?? false;
}
