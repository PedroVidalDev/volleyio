import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { Modal } from '@/components/Modal';
import { TextInput } from '@/components/TextInput';

import { useProfileModal } from './hooks/useProfileModal';
import type { ProfileModalProps } from './types';

/** Edits nickname, e-mail and password; the session token is refreshed right away. */
export const ProfileModal = ({ onClose }: ProfileModalProps) => {
  const { form, change, error, fields, submitting, needsCurrentPassword, submit } = useProfileModal(onClose);

  return (
    <Modal title="Seu perfil" onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={submit}>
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
        <TextInput
          label="Nova senha (opcional)"
          type="password"
          autoComplete="new-password"
          value={form.password}
          error={fields.password}
          onChange={(event) => change('password', event.target.value)}
        />
        {needsCurrentPassword && (
          <TextInput
            label="Senha atual"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            error={fields.currentPassword}
            onChange={(event) => change('currentPassword', event.target.value)}
            required
          />
        )}
        <Button type="submit" className="mt-2 py-3" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Salvar'}
        </Button>
      </form>
    </Modal>
  );
};
