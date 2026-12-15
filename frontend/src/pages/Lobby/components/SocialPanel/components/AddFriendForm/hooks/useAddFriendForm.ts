import { useState, type FormEvent } from 'react';

import { sendFriendRequest } from '@/services/friends';
import { describeApiError } from '@/utils/apiErrors';

const FRIEND_CODE_LENGTH = 6;

export function useAddFriendForm(onAdded: () => void) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const result = await sendFriendRequest(code);
      setMessage(result === 'accepted' ? 'Vocês agora são amigos!' : 'Pedido enviado!');
      setCode('');
      onAdded();
    } catch (reason) {
      setError(describeApiError(reason).message);
    }
    setSubmitting(false);
  };

  return {
    code,
    changeCode: (value: string) => {
      setCode(value.replace(/\D/g, '').slice(0, FRIEND_CODE_LENGTH));
      setMessage('');
      setError('');
    },
    canSubmit: code.length === FRIEND_CODE_LENGTH && !submitting,
    codeLength: FRIEND_CODE_LENGTH,
    message,
    error,
    submit,
  };
}
