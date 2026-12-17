/** Public user shape returned by the API (never includes the password hash). */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  /** 6-digit code friends use to find this player. */
  friendCode: string;
  /** Ranked ladder position (see rankFromPoints in @volleyio/shared). */
  rankPoints: number;
  createdAt: string;
}
