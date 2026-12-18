import { COURT_HALF_WIDTH, TUTORIAL_SET_ZONE_DEPTH, TutorialStep, teamSide, type Team } from '@volleyio/shared';

import { useHudStore } from '../runtime/hudStore';

const ZONE_Y = 0.03;

/** Tutorial set drill: the strip by the net, on your side, where the set must be aimed. */
export const TutorialSetZone = () => {
  const visible = useHudStore(
    (state) => state.match.tutorialStep === TutorialStep.Set && !state.match.tutorialStepDone,
  );
  const localTeam = useHudStore((state) => state.match.localTeam as Team);
  if (!visible) return null;
  const side = teamSide(localTeam);

  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, ZONE_Y, (side * TUTORIAL_SET_ZONE_DEPTH) / 2]} renderOrder={1}>
      <planeGeometry args={[COURT_HALF_WIDTH * 2, TUTORIAL_SET_ZONE_DEPTH]} />
      <meshBasicMaterial color="#ffd21f" transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
};
