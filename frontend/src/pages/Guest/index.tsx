import { Info, UserRound } from 'lucide-react';
import { Link } from 'react-router';

import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { TextInput } from '@/components/TextInput';

import { GUEST_FEATURES } from './consts';
import { useGuest } from './hooks/useGuest';

/** Plays without an account: only a name, picked here. */
export const Guest = () => {
  const { name, setName, error, fields, submitting, submit } = useGuest();

  return (
    <AuthLayout
      title="Jogar como convidado"
      subtitle="Escolha como quer ser chamado em quadra. Sem cadastro."
      footer={
        <>
          Quer jogar valendo PDL?{' '}
          <Link to="/register" className="font-semibold text-team-a-deep underline-offset-4 hover:underline">
            Crie sua conta
          </Link>{' '}
          ou{' '}
          <Link to="/login" className="font-semibold text-team-a-deep underline-offset-4 hover:underline">
            entre
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <ErrorBanner message={error} />
        <TextInput
          label="Seu nome em quadra"
          autoComplete="nickname"
          maxLength={16}
          value={name}
          error={fields.name}
          onChange={(event) => setName(event.target.value)}
          required
          autoFocus
        />
        <ul className="grid grid-cols-3 gap-2">
          {GUEST_FEATURES.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-mist px-2 py-3 text-center text-xs leading-tight font-semibold text-ink"
            >
              <Icon className="h-5 w-5 text-team-a-deep" />
              {label}
            </li>
          ))}
        </ul>
        <p className="-mt-1 flex gap-2 text-sm text-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Convidados jogam sem elo nem PDL e não têm lista de amigos: chame quem quiser pelo código da party ou da sala.
          O nome vale por um dia.
        </p>
        <Button type="submit" size="lg" className="mt-1" disabled={submitting}>
          <UserRound /> {submitting ? 'Entrando…' : 'Entrar como convidado'}
        </Button>
      </form>
    </AuthLayout>
  );
};
