import { useState, type FormEvent } from 'react';

import { useAuthContext } from '@/contexts/AuthContext';
import type { ProfileUpdate } from '@/services/user';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

import { validateProfileForm } from '../helpers';
import type { ProfileForm } from '../types';

export function useProfileModal(onClose: () => void) {
  const { user, updateProfile } = useAuthContext();
  const [form, setForm] = useState<ProfileForm>({
    name: user?.name ?? '',
    email: user?.email ?? '',
    currentPassword: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const changesEmail = form.email.trim().toLowerCase() !== user?.email;

  const change = (field: keyof ProfileForm, value: string) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const invalid = validateProfileForm(form, changesEmail);
    setFields(invalid);
    setError('');
    if (Object.keys(invalid).length > 0) return;

    const update: ProfileUpdate = {};
    if (form.name.trim() !== user?.name) update.name = form.name;
    if (changesEmail) update.email = form.email;
    if (form.password) update.password = form.password;
    if (Object.keys(update).length === 0) {
      onClose();
      return;
    }
    if (changesEmail || form.password) update.currentPassword = form.currentPassword;
    setSubmitting(true);
    try {
      await updateProfile(update);
      onClose();
    } catch (reason) {
      const described = describeApiError(reason);
      setError(described.message);
      setFields(described.fields);
      setSubmitting(false);
    }
  };

  return { form, change, error, fields, submitting, changesEmail, submit };
}
