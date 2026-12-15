import { Client, type Room } from '@colyseus/sdk';
import { ROOM_NAME, RoomMode, type JoinOptions, type MatchStateView } from '@volleyio/shared';

import { SERVER_URL } from '@/services/client';
import { getToken } from '@/storage/authToken';

let client: Client | undefined;

/** Shared client; every join carries the session JWT (verified by the room's onAuth). */
function getClient(): Client {
  client ??= new Client(SERVER_URL);
  client.auth.token = getToken() ?? '';
  return client;
}

export type MatchRoom = Room<unknown, MatchStateView>;

/** Creates a private 4v4 training room (you + 3 bots vs 4 bots). */
export async function createTrainingRoom(): Promise<MatchRoom> {
  const options: JoinOptions = { mode: RoomMode.Training };
  return (await getClient().create(ROOM_NAME, options)) as unknown as MatchRoom;
}
