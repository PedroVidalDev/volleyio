import { ArrowLeft, LogIn } from 'lucide-react';
import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SuccessBanner } from '@/components/SuccessBanner';
import { TextInput } from '@/components/TextInput';

import { useResetPassword } from './hooks/useResetPassword';

/** Opened from the recovery e-mail: sets a new password (every open session is logged out). */
export const ResetPassword = () => {
  const {
    hasToken,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    done,
    error,
    fields,
    submitting,
    submit,
    goToLogin,
  } = useResetPassword();

  return (
    <AuthLayout
      title="Nova senha"
      subtitle="Escolha uma nova senha. Por segurança, todas as sessões abertas serão encerradas."
      footer={
        <Link
          to="/forgot-password"
          className="inline-flex items-center gap-1.5 font-semibold text-team-a-deep hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Pedir um novo link
        </Link>
      }
    >
      {done ? (
        <div className="flex flex-col gap-4">
          <SuccessBanner message={done} />
          <Button size="lg" onClick={goToLogin}>
            <LogIn /> Entrar
          </Button>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <ErrorBanner message={error} />
          <TextInput
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            value={password}
            error={fields.password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <TextInput
            label="Confirmar nova senha"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            error={fields.confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          <Button type="submit" size="lg" className="mt-1" disabled={submitting || !hasToken}>
            {submitting ? 'Salvando…' : 'Salvar nova senha'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
