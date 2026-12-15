import { KeyRound } from 'lucide-react';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { Modal } from '@/components/Modal';
import { TextInput } from '@/components/TextInput';

import { useProfileModal } from './hooks/useProfileModal';
import type { ProfileModalProps } from './types';

/** Edits nickname and e-mail, and changes the password (current password required). */
export const ProfileModal = ({ onClose }: ProfileModalProps) => {
  const { form, change, error, fields, submitting, changesEmail, submit } = useProfileModal(onClose);

  return (
    <Modal title="Seu perfil" onClose={onClose} placement="top-right">
      <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
        <ErrorBanner message={error} />
        <TextInput
          label="Nome"
          maxLength={16}
          value={form.name}
          error={fields.name}
          onChange={(event) => change('name', event.target.value)}
        />
        <TextInput
          label="E-mail"
          type="email"
          value={form.email}
          error={fields.email}
          onChange={(event) => change('email', event.target.value)}
        />

        <section className="mt-1 flex flex-col gap-3 rounded-2xl bg-ink/4 p-4">
          <h3 className="flex items-center gap-2 font-display font-semibold text-ink">
            <KeyRound className="h-4 w-4" /> Alterar senha
          </h3>
          <p className="-mt-2 text-xs text-ink-muted">A senha atual é obrigatória para mudar o e-mail ou a senha.</p>
          <TextInput
            label="Senha atual"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            error={fields.currentPassword}
            onChange={(event) => change('currentPassword', event.target.value)}
            required={changesEmail || form.password.length > 0}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              value={form.password}
              error={fields.password}
              onChange={(event) => change('password', event.target.value)}
            />
            <TextInput
              label="Confirmar"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              error={fields.confirmPassword}
              onChange={(event) => change('confirmPassword', event.target.value)}
            />
          </div>
        </section>

        <Button type="submit" className="mt-2" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Salvar alterações'}
        </Button>
      </form>
    </Modal>
  );
};
