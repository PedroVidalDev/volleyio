import { Client, type Room } from '@colyseus/sdk';
import { ROOM_NAME, RoomMode, type JoinOptions, type MatchStateView } from '@volleyio/shared';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:2567';

let client: Client | undefined;

function getClient(): Client {
  client ??= new Client(SERVER_URL);
  return client;
}

export type MatchRoom = Room<unknown, MatchStateView>;

/** Creates a private 4v4 training room (you + 3 bots vs 4 bots). */
export async function createTrainingRoom(name: string): Promise<MatchRoom> {
  const options: JoinOptions = { mode: RoomMode.Training, name };
  return (await getClient().create(ROOM_NAME, options)) as unknown as MatchRoom;
}
