export interface PlayerChipProps {
  name: string;
  /** Guests have no profile to edit. */
  guest: boolean;
  onEditProfile: () => void;
}
