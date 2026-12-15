/** Public user shape returned by the API (never includes the password hash). */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}
