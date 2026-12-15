import { ArrowLeft, Mail } from 'lucide-react';
import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SuccessBanner } from '@/components/SuccessBanner';
import { TextInput } from '@/components/TextInput';

import { useForgotPassword } from './hooks/useForgotPassword';

/** Asks for the account e-mail and sends a link to create a new password. */
export const ForgotPassword = () => {
  const { email, setEmail, sent, error, fields, submitting, submit } = useForgotPassword();

  return (
    <AuthLayout
      title="Recuperar conta"
      subtitle="Digite o e-mail da sua conta e enviaremos um link para criar uma nova senha."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-team-a-deep hover:underline">
          <ArrowLeft className="h-4 w-4" /> Voltar para o login
        </Link>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <ErrorBanner message={error} />
        <SuccessBanner message={sent} />
        <TextInput
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          error={fields.email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Button type="submit" size="lg" className="mt-1" disabled={submitting}>
          <Mail /> {submitting ? 'Enviando…' : sent ? 'Enviar de novo' : 'Enviar link'}
        </Button>
      </form>
    </AuthLayout>
  );
};
