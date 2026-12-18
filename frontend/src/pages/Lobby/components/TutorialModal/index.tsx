import { ArrowLeft, ArrowRight, Bot } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';

import { Lesson } from './components/Lesson';
import { LessonTabs } from './components/LessonTabs';
import { TUTORIAL_INTRO, TUTORIAL_LESSONS } from './consts';
import type { TutorialModalProps } from './types';

/** How to play: one lesson per fundamental, ending with an invitation to practice against bots. */
export const TutorialModal = ({ onClose, onPractice }: TutorialModalProps) => {
  const [current, setCurrent] = useState(0);
  const lesson = TUTORIAL_LESSONS[current];
  const isLast = current === TUTORIAL_LESSONS.length - 1;

  return (
    <Modal title="Como jogar" onClose={onClose} size="lg">
      <p className="-mt-1 mb-4 text-sm text-ink-muted">{TUTORIAL_INTRO}</p>
      <LessonTabs lessons={TUTORIAL_LESSONS} current={current} onSelect={setCurrent} />
      <Lesson key={lesson.id} lesson={lesson} position={current + 1} total={TUTORIAL_LESSONS.length} />
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setCurrent(current - 1)} disabled={current === 0}>
          <ArrowLeft /> Anterior
        </Button>
        {isLast ? (
          <div className="flex gap-2">
            {onPractice && (
              <Button variant="secondary" onClick={onPractice}>
                <Bot /> Treinar com bots
              </Button>
            )}
            <Button onClick={onClose}>Bora jogar!</Button>
          </div>
        ) : (
          <Button onClick={() => setCurrent(current + 1)}>
            Próximo <ArrowRight />
          </Button>
        )}
      </div>
    </Modal>
  );
};
