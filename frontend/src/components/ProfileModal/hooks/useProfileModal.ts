import { useState, type FormEvent } from 'react';

import { useAuthContext } from '@/contexts/AuthContext';
import type { ProfileUpdate } from '@/services/user';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

export function useProfileModal(onClose: () => void) {
  const { user, updateProfile } = useAuthContext();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    password: '',
    currentPassword: '',
  });
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const changesEmail = form.email.trim().toLowerCase() !== user?.email;
  const needsCurrentPassword = changesEmail || form.password.length > 0;

  const change = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const update: ProfileUpdate = {};
    if (form.name.trim() !== user?.name) update.name = form.name;
    if (changesEmail) update.email = form.email;
    if (form.password) update.password = form.password;
    if (Object.keys(update).length === 0) {
      onClose();
      return;
    }
    if (needsCurrentPassword) update.currentPassword = form.currentPassword;
    setSubmitting(true);
    setError('');
    setFields({});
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

  return { form, change, error, fields, submitting, needsCurrentPassword, submit };
}
