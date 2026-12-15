import { Preload } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

import { CinematicCamera } from '../camera/CinematicCamera';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { HitBursts } from '../effects/HitBursts';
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

interface MatchSceneProps {
  runtime: MatchRuntime;
  /** Lobby background: orbiting broadcast camera instead of the player's camera and aim. */
  showcase?: boolean;
}

/** Runs before every other frame subscriber so all components read this frame's state. */
const RUNTIME_FRAME_PRIORITY = -1;

/** Full 3D match scene. Mounted once; everything dynamic updates imperatively in useFrame. */
export const MatchScene = ({ runtime, showcase = false }: MatchSceneProps) => {
  useFrame((_, dt) => runtime.update(dt), RUNTIME_FRAME_PRIORITY);

  return (
    <>
      <color attach="background" args={[SKY_HORIZON_COLOR]} />
      <fog attach="fog" args={[SKY_HORIZON_COLOR, FOG_NEAR, FOG_FAR]} />
      <Sky />
      <Arena />
      <Lighting />
      <Court />
      <Net />
      <Players players={runtime.players} roster={runtime.roster} />
      <Ball ball={runtime.ball} effects={runtime.effects} />
      <HitBursts effects={runtime.effects} />
      <LandingIndicator ball={runtime.ball} />
      <SpikeTelegraph telegraph={runtime.telegraph} />
      {showcase ? (
        <CinematicCamera ball={runtime.ball} />
      ) : (
        <>
          <AimReticle aim={runtime.aim} />
          <ThirdPersonCamera runtime={runtime} />
        </>
      )}
      {/* Compile every shader up front (hidden effects included): no hitch the first time one shows. */}
      <Preload all />
    </>
  );
};
