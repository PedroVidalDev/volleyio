import { avatarGradient } from './helpers';
import type { AvatarProps } from './types';

/** Player initial on a colour picked from their name. */
export const Avatar = ({ name, className = 'h-10 w-10 rounded-xl text-lg' }: AvatarProps) => (
  <span
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center bg-linear-to-br font-display font-semibold text-white ${avatarGradient(name)} ${className}`}
  >
    {name.charAt(0).toUpperCase()}
  </span>
);
