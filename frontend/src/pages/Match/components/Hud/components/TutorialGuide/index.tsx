import { TUTORIAL_STEP_COUNT, type TutorialMiss } from '@volleyio/shared';

import { useHudStore } from '@/game/runtime/hudStore';

import { StepChecklist } from './components/StepChecklist';
import { StepPrompt } from './components/StepPrompt';
import { TUTORIAL_STEPS } from './consts';

/** Tutorial HUD: what to do now (top) and every step, checked off as it is done (right). */
export const TutorialGuide = () => {
  const step = useHudStore((state) => state.match.tutorialStep);
  const done = useHudStore((state) => state.match.tutorialStepDone);
  const miss = useHudStore((state) => state.match.tutorialMiss as TutorialMiss);
  const copy = TUTORIAL_STEPS[step];

  return (
    <>
      {copy && step < TUTORIAL_STEP_COUNT && (
        <StepPrompt key={step} copy={copy} position={step + 1} total={TUTORIAL_STEP_COUNT} done={done} miss={miss} />
      )}
      <StepChecklist steps={TUTORIAL_STEPS} current={step} currentDone={done} />
    </>
  );
};
