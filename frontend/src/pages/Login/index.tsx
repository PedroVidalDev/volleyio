import { UserRound } from 'lucide-react';
import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { TextInput } from '@/components/TextInput';

import { useLogin } from './hooks/useLogin';

export const Login = () => {
  const { email, setEmail, password, setPassword, error, fields, submitting, submit, playAsGuest } = useLogin();

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Bem-vindo de volta! Sua quadra está esperando."
      footer={
        <>
          Novo por aqui?{' '}
          <Link to="/register" className="font-semibold text-team-a-deep underline-offset-4 hover:underline">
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
        <Link to="/forgot-password" className="-mt-2 self-end text-sm font-semibold text-team-a-deep hover:underline">
          Esqueci minha senha
        </Link>
        <Button type="submit" size="lg" className="mt-1" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-ink/10" />
          <span className="eyebrow">ou</span>
          <span className="h-px flex-1 bg-ink/10" />
        </div>
        <Button type="button" variant="secondary" size="lg" onClick={playAsGuest}>
          <UserRound /> Entrar como convidado
        </Button>
      </form>
    </AuthLayout>
  );
};
