import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { TextInput } from '@/components/TextInput';

import { useRegister } from './hooks/useRegister';

export const Register = () => {
  const { form, change, error, fields, submitting, submit } = useRegister();

  return (
    <AuthLayout
      title="Criar conta"
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="text-team-a underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <ErrorBanner message={error} />
        <TextInput
          label="Nome (nickname)"
          autoComplete="nickname"
          maxLength={16}
          value={form.name}
          error={fields.name}
          onChange={(event) => change('name', event.target.value)}
          required
        />
        <TextInput
          label="E-mail"
          type="email"
          autoComplete="email"
          value={form.email}
          error={fields.email}
          onChange={(event) => change('email', event.target.value)}
          required
        />
        <TextInput
          label="Senha"
          type="password"
          autoComplete="new-password"
          value={form.password}
          error={fields.password}
          onChange={(event) => change('password', event.target.value)}
          required
        />
        <Button type="submit" className="mt-2 py-4 text-lg" disabled={submitting}>
          {submitting ? 'Criando…' : 'Criar conta e jogar'}
        </Button>
      </form>
    </AuthLayout>
  );
};
