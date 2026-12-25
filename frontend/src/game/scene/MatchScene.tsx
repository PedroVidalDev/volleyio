import { Preload } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

import { CinematicCamera } from '../camera/CinematicCamera';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { ChargeRing } from '../effects/ChargeRing';
import { Confetti } from '../effects/Confetti';
import { HitBursts } from '../effects/HitBursts';
import { NameTags } from '../entities/NameTags';
import { Players } from '../entities/Players';
import type { MatchRuntime } from '../runtime/MatchRuntime';
import { AimReticle } from './AimReticle';
import { Arena } from './Arena';
import { Ball } from './Ball';
import { FOG_FAR, FOG_NEAR, SKY_HORIZON_COLOR } from './consts';
import { Court } from './Court';
import { LandingIndicator } from './LandingIndicator';
import { Lighting } from './Lighting';
import { Net } from './Net';
import { Sky } from './Sky';
import { SpikeTelegraph } from './SpikeTelegraph';
import { TutorialSetZone } from './TutorialSetZone';

interface MatchSceneProps {
  runtime: MatchRuntime;
  /** Background views: orbiting broadcast camera instead of the player's camera and aim. */
  showcase?: boolean;
  /** Showcase only: aims this far left of the action so the court sits right of a menu. */
  frameShift?: number;
}

/** Runs before every other frame subscriber so all components read this frame's state. */
const RUNTIME_FRAME_PRIORITY = -1;

/** Full 3D match scene. Mounted once; everything dynamic updates imperatively in useFrame. */
export const MatchScene = ({ runtime, showcase = false, frameShift = 0 }: MatchSceneProps) => {
  useFrame((_, dt) => runtime.update(dt), RUNTIME_FRAME_PRIORITY);

  return (
    <>
      <color attach="background" args={[SKY_HORIZON_COLOR]} />
      <fog attach="fog" args={[SKY_HORIZON_COLOR, FOG_NEAR, FOG_FAR]} />
      <Sky />
      <Arena />
      <Lighting />
      <Court />
      <TutorialSetZone />
      <Net />
      <Players players={runtime.players} roster={runtime.roster} celebration={runtime.celebration} />
      <Ball ball={runtime.ball} effects={runtime.effects} />
      <HitBursts effects={runtime.effects} />
      <Confetti celebration={runtime.celebration} />
      <LandingIndicator ball={runtime.ball} />
      <SpikeTelegraph telegraph={runtime.telegraph} />
      {showcase ? (
        <CinematicCamera ball={runtime.ball} frameShift={frameShift} />
      ) : (
        <>
          <AimReticle aim={runtime.aim} />
          <ThirdPersonCamera runtime={runtime} />
          {/* After the camera: the names and the ring face this frame's camera. */}
          <NameTags players={runtime.players} roster={runtime.roster} />
          <ChargeRing charge={runtime.localCharge} anchor={runtime.localRender} />
        </>
      )}
      {/* Compile every shader up front (hidden effects included): no hitch the first time one shows. */}
      <Preload all />
    </>
  );
};
