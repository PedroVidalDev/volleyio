import { ErrorCode, MatchMakeError } from '@colyseus/sdk';
import { describe, expect, it } from 'vitest';

import { OFFLINE_MESSAGE } from '@/services/client';

import { describeRoomError } from './client';

describe('describeRoomError', () => {
  it('says the game cannot be reached on network failures', () => {
    expect(describeRoomError(new TypeError('Failed to fetch'))).toBe(OFFLINE_MESSAGE);
    // Node and some browsers: a matchmaking error carrying the system error code.
    expect(describeRoomError(new MatchMakeError('fetch failed', 'ECONNREFUSED' as unknown as number))).toBe(
      OFFLINE_MESSAGE,
    );
  });

  it("shows our rooms' refusals as they were written", () => {
    const refusal = new MatchMakeError('Você já está nesta sala.', 409);
    expect(describeRoomError(refusal)).toBe('Você já está nesta sala.');
  });

  it("translates Colyseus' own errors, never showing them", () => {
    const notFound = new MatchMakeError('room "ZZZZZZ" not found', ErrorCode.MATCHMAKE_INVALID_ROOM_ID);
    expect(describeRoomError(notFound)).toBe('Sala não encontrada. Confira o código.');
    const locked = new MatchMakeError('room "ABC" is locked', ErrorCode.MATCHMAKE_INVALID_ROOM_ID);
    expect(describeRoomError(locked)).toBe('A partida dessa sala já começou ou ela está cheia.');
    const crash = new MatchMakeError(
      "Cannot read properties of undefined (reading 'x')",
      ErrorCode.MATCHMAKE_UNHANDLED,
    );
    expect(describeRoomError(crash)).toBe('Não foi possível entrar na partida. Tente de novo em instantes.');
  });
});
