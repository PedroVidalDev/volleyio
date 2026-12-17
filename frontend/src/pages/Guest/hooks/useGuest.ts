import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { useAuthContext } from '@/contexts/AuthContext';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

export function useGuest() {
  const { loginAsGuest } = useAuthContext();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFields({});
    try {
      await loginAsGuest(name);
      navigate('/', { replace: true });
    } catch (reason) {
      const described = describeApiError(reason);
      setError(described.message);
      setFields(described.fields);
      setSubmitting(false);
    }
  };

  return { name, setName, error, fields, submitting, submit };
}
