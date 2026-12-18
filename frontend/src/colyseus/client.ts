import { Client, ErrorCode, MatchMakeError, type Room } from '@colyseus/sdk';
import {
  ROOM_NAME,
  RoomMode,
  SOCIAL_ROOM_NAME,
  type JoinOptions,
  type MatchStateView,
  type TeamSize,
} from '@volleyio/shared';

import { OFFLINE_MESSAGE, SERVER_URL } from '@/services/client';
import { getToken } from '@/storage/authToken';

let client: Client | undefined;

/** Shared client; every join carries the session JWT (verified by the room's onAuth). */
function getClient(): Client {
  client ??= new Client(SERVER_URL);
  client.auth.token = getToken() ?? '';
  return client;
}

export type MatchRoom = Room<unknown, MatchStateView>;

function create(mode: RoomMode, teamSize?: TeamSize): Promise<MatchRoom> {
  const options: JoinOptions = { mode, teamSize };
  return getClient().create(ROOM_NAME, options) as Promise<unknown> as Promise<MatchRoom>;
}

/** You + bots against a bots team, just for you (2v2, 3v3 or 4v4). */
export function createTrainingRoom(teamSize: TeamSize): Promise<MatchRoom> {
  return create(RoomMode.Training, teamSize);
}

/** The interactive tutorial: you alone on the court, one drill per step. */
export function createTutorialRoom(): Promise<MatchRoom> {
  return create(RoomMode.Tutorial);
}

/** New private room; its access code is the room id. */
export function createPrivateRoom(teamSize: TeamSize): Promise<MatchRoom> {
  return create(RoomMode.Private, teamSize);
}

/** A private room (its id is the access code) or a quick match found by the matchmaker. */
export function joinRoomById(roomId: string): Promise<MatchRoom> {
  return getClient().joinById(roomId) as Promise<unknown> as Promise<MatchRoom>;
}

/** Friends presence, parties and the quick-match queue (one connection for the whole session). */
export function joinSocialRoom(): Promise<Room> {
  return getClient().joinOrCreate(SOCIAL_ROOM_NAME);
}

/** The bots-only match shown behind the lobby (one room shared by everyone in the lobby). */
export function joinShowcaseRoom(): Promise<MatchRoom> {
  const options: JoinOptions = { mode: RoomMode.Showcase };
  return getClient().joinOrCreate(ROOM_NAME, options) as Promise<unknown> as Promise<MatchRoom>;
}

/**
 * Message for a failed create/join, always written for the player. Only our rooms' own refusals
 * (an HTTP 4xx status, in Portuguese) are shown as they come; Colyseus' errors (codes 520+ and
 * 4000+, in English) and network failures get a message of ours.
 */
export function describeRoomError(reason: unknown): string {
  if (!(reason instanceof MatchMakeError) || typeof reason.code !== 'number') return OFFLINE_MESSAGE;
  if (reason.code >= 400 && reason.code < 500) return reason.message;
  if (reason.code === ErrorCode.MATCHMAKE_INVALID_ROOM_ID) {
    return /locked/i.test(reason.message)
      ? 'A partida dessa sala já começou ou ela está cheia.'
      : 'Sala não encontrada. Confira o código.';
  }
  return 'Não foi possível entrar na partida. Tente de novo em instantes.';
}
