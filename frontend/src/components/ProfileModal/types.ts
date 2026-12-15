export interface ProfileModalProps {
  onClose(): void;
}

export interface ProfileForm {
  name: string;
  email: string;
  currentPassword: string;
  password: string;
  confirmPassword: string;
}
