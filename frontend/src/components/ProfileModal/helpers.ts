import type { FieldErrors } from '@/utils/apiErrors';

import type { ProfileForm } from './types';

/** Client-side checks before calling the API: the server still enforces the current password. */
export function validateProfileForm(form: ProfileForm, changesEmail: boolean): FieldErrors {
  const fields: FieldErrors = {};
  if (form.password && form.password !== form.confirmPassword) {
    fields.confirmPassword = 'As senhas não coincidem.';
  }
  if ((changesEmail || form.password) && !form.currentPassword) {
    fields.currentPassword = 'Informe sua senha atual.';
  }
  return fields;
}
