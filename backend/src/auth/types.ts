/**
 * Who a real-time connection belongs to: an account, or a guest (no account: no rank, friends or
 * private rooms). Set by the rooms' onAuth from the session token.
 */
export interface PlayerIdentity {
  id: string;
  name: string;
  guest: boolean;
}
