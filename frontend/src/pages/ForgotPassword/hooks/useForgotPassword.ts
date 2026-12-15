import { useState, type FormEvent } from 'react';

import { requestPasswordReset } from '@/services/auth';
import { describeApiError, type FieldErrors } from '@/utils/apiErrors';

export function useForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFields({});
    try {
      setSent((await requestPasswordReset(email)).message);
    } catch (reason) {
      const described = describeApiError(reason);
      setError(described.message);
      setFields(described.fields);
    }
    setSubmitting(false);
  };

  return { email, setEmail, sent, error, fields, submitting, submit };
}
