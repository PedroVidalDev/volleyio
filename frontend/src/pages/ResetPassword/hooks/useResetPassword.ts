import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { resetPassword } from '@/services/auth';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

export function useResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState(token ? '' : 'Link inválido. Abra o link exatamente como chegou no e-mail.');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setFields({ confirmPassword: 'As senhas não coincidem.' });
      return;
    }
    setSubmitting(true);
    setError('');
    setFields({});
    try {
      setDone((await resetPassword(token, password)).message);
    } catch (reason) {
      const described = describeApiError(reason);
      setError(described.message);
      setFields(described.fields);
    }
    setSubmitting(false);
  };

  return {
    hasToken: token !== '',
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    done,
    error,
    fields,
    submitting,
    submit,
    goToLogin: () => navigate('/login'),
  };
}
