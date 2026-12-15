import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { TextInput } from '@/components/TextInput';

import { useLogin } from './hooks/useLogin';

export const Login = () => {
  const { email, setEmail, password, setPassword, error, fields, submitting, submit } = useLogin();

  return (
    <AuthLayout
      title="Entrar"
      footer={
        <>
          Novo por aqui?{' '}
          <Link to="/register" className="text-team-a underline underline-offset-4">
            Crie sua conta
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <ErrorBanner message={error} />
        <TextInput
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          error={fields.email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <TextInput
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          error={fields.password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Button type="submit" className="mt-2 py-4 text-lg" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthLayout>
  );
};
