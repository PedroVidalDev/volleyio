import { GraduationCap } from 'lucide-react';

import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';

import { TUTORIAL_FUNDAMENTALS } from './consts';
import type { TutorialInviteProps } from './types';

/** First lobby visit: an invitation to learn the game on the court, in the interactive tutorial. */
export const TutorialInvite = ({ onClose, onStart }: TutorialInviteProps) => (
  <Modal title="Primeira vez por aqui?" onClose={onClose}>
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-muted">
        Entre na quadra e aprenda jogando: a cada passo aparece o que fazer, e cada movimento certo ganha um check na
        sua lista. Leva uns 3 minutos.
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {TUTORIAL_FUNDAMENTALS.map((fundamental) => (
          <li key={fundamental} className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink">
            {fundamental}
          </li>
        ))}
      </ul>
      {onStart ? (
        <div className="mt-1 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Agora não
          </Button>
          <Button onClick={onStart}>
            <GraduationCap /> Começar tutorial
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-ink">Quando sair da sala, o tutorial fica no menu do lobby.</p>
          <Button className="self-end" onClick={onClose}>
            Entendi
          </Button>
        </>
      )}
    </div>
  </Modal>
);
