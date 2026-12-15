import { useFrame } from '@react-three/fiber';

import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { Players } from '../entities/Players';
import type { MatchRuntime } from '../runtime/MatchRuntime';
import { AimReticle } from './AimReticle';
import { Arena } from './Arena';
import { Ball } from './Ball';
import { Court } from './Court';
import { LandingIndicator } from './LandingIndicator';
import { Lighting } from './Lighting';
import { Net } from './Net';

interface MatchSceneProps {
  runtime: MatchRuntime;
}

/** Runs before every other frame subscriber so all components read this frame's state. */
const RUNTIME_FRAME_PRIORITY = -1;
const SKY_COLOR = '#9fc6ee';

/** Full 3D match scene. Mounted once; everything dynamic updates imperatively in useFrame. */
export const MatchScene = ({ runtime }: MatchSceneProps) => {
  useFrame((_, dt) => runtime.update(dt), RUNTIME_FRAME_PRIORITY);

  return (
    <>
      <color attach="background" args={[SKY_COLOR]} />
      <fog attach="fog" args={[SKY_COLOR, 45, 110]} />
      <Arena />
      <Lighting />
      <Court />
      <Net />
      <Players players={runtime.players} />
      <Ball ball={runtime.ball} />
      <LandingIndicator ball={runtime.ball} />
      <AimReticle aim={runtime.aim} />
      <ThirdPersonCamera runtime={runtime} />
    </>
  );
};
