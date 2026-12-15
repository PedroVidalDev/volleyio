export interface User {
  id: string;
  name: string;
  email: string;
  /** 6-digit code friends use to find this player. */
  friendCode: string;
  createdAt: string;
}

export interface Session {
  token: string;
  user: User;
}
