export interface TutorialInviteProps {
  onClose(): void;
  /** Opens the tutorial; left out where it would leave the page (inside a private room). */
  onStart?(): void;
}
