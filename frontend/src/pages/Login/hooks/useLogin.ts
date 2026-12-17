import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { useAuthContext } from '@/contexts/AuthContext';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

export function useLogin() {
  const { login } = useAuthContext();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFields({});
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (reason) {
      const described = describeApiError(reason);
      setError(described.message);
      setFields(described.fields);
      setSubmitting(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    fields,
    submitting,
    submit,
    playAsGuest: () => navigate('/guest'),
  };
}
