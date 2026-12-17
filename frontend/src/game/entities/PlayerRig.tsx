import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';

import { clamp, dampFactor } from '@/utils/math';

import type { Celebration, RenderPlayer } from '../runtime/types';
import { LocalPlayerArrow } from './LocalPlayerArrow';
import { computePose, createMotion, createPose, Reaction, updateMotion } from './poses';
import { appearanceFor, Expression, kitFor, RIG, RIG_GEOMETRY, RIG_MATERIALS } from './rigAssets';
import { ToonPart } from './ToonPart';

interface PlayerRigProps {
  player: RenderPlayer;
  team: number;
  isLocal: boolean;
  celebration: Celebration;
}

/** Hips pitch at which the body counts as fully horizontal (dive): legs then follow the hips down. */
const DIVE_PITCH = 1.2;
/** Eye height while blinking, and while sad (droopy). */
const BLINK_EYE_SCALE = 0.12;
const SAD_EYE_SCALE = 0.72;

const approach = (current: number, target: number, k: number) => current + (target - current) * k;

/**
 * Chibi player: big head, round body, short limbs with elbows. Every joint is driven imperatively
 * in useFrame from `computePose`, with squash & stretch on jumps and landings, blinking eyes, and
 * a cheer or a sulk (pose and face) after each point.
 */
export const PlayerRig = ({ player, team, isLocal, celebration }: PlayerRigProps) => {
  const rootRef = useRef<THREE.Group>(null);
  const squashRef = useRef<THREE.Group>(null);
  const hipsRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Mesh>(null);
  const eyesRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const elbowLRef = useRef<THREE.Group>(null);
  const elbowRRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Group>(null);
  const legRRef = useRef<THREE.Group>(null);
  const kneeLRef = useRef<THREE.Group>(null);
  const kneeRRef = useRef<THREE.Group>(null);
  const jointsRef = useRef({ legLX: 0, legRX: 0, kneeL: 0, kneeR: 0 });
  const expressionRef = useRef<Expression>(Expression.Neutral);
  const pose = useMemo(() => createPose(), []);
  const motion = useMemo(() => createMotion(), []);
  const look = useMemo(() => appearanceFor(player.id), [player.id]);
  const kit = useMemo(() => kitFor(team, look), [team, look]);

  useFrame((_, dt) => {
    const root = rootRef.current;
    const squash = squashRef.current;
    const hips = hipsRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const face = faceRef.current;
    const eyes = eyesRef.current;
    const armL = armLRef.current;
    const armR = armRRef.current;
    const elbowL = elbowLRef.current;
    const elbowR = elbowRRef.current;
    const legL = legLRef.current;
    const legR = legRRef.current;
    const kneeL = kneeLRef.current;
    const kneeR = kneeRRef.current;
    if (!root || !squash || !hips || !torso || !head || !face || !eyes || !armL || !armR) return;
    if (!elbowL || !elbowR || !legL || !legR || !kneeL || !kneeR) return;
    const joints = jointsRef.current;

    root.position.set(player.x, player.y, player.z);
    root.rotation.y = player.yaw;

    let reaction: Reaction = Reaction.None;
    if (celebration.team >= 0 && celebration.time >= 0) {
      reaction = celebration.team === team ? Reaction.Cheer : Reaction.Sulk;
    }

    updateMotion(player, motion, dt);
    computePose(player, motion, pose, reaction, celebration.time);
    const k = dampFactor(pose.response, dt);

    squash.scale.set(1 - motion.squash * 0.5, 1 + motion.squash, 1 - motion.squash * 0.5);
    squash.position.y = approach(squash.position.y, pose.hop, k);
    hips.position.y = approach(hips.position.y, RIG.hipY + pose.hipsDrop, k);
    hips.rotation.x = approach(hips.rotation.x, pose.hipsPitch, k);
    torso.rotation.x = approach(torso.rotation.x, pose.torsoPitch, k);
    torso.rotation.y = approach(torso.rotation.y, pose.torsoTwist, k);
    torso.rotation.z = approach(torso.rotation.z, pose.torsoRoll, k);
    head.rotation.x = approach(head.rotation.x, pose.headPitch, k);
    head.rotation.y = approach(head.rotation.y, pose.headYaw, k);
    armL.rotation.x = approach(armL.rotation.x, pose.armLX, k);
    armL.rotation.z = approach(armL.rotation.z, pose.armLZ, k);
    armR.rotation.x = approach(armR.rotation.x, pose.armRX, k);
    armR.rotation.z = approach(armR.rotation.z, pose.armRZ, k);
    elbowL.rotation.x = approach(elbowL.rotation.x, pose.elbowL, k);
    elbowR.rotation.x = approach(elbowR.rotation.x, pose.elbowR, k);
    legL.rotation.z = approach(legL.rotation.z, pose.legLZ, k);
    legR.rotation.z = approach(legR.rotation.z, pose.legRZ, k);
    joints.legLX = approach(joints.legLX, pose.legLX, k);
    joints.legRX = approach(joints.legRX, pose.legRX, k);
    joints.kneeL = approach(joints.kneeL, pose.kneeL, k);
    joints.kneeR = approach(joints.kneeR, pose.kneeR, k);

    // Two-bone IK: when the hips drop (crouch, run bob) the knees fold so the feet stay on the
    // floor; it fades out as the body tips into a dive.
    const planted = 1 - clamp(hips.rotation.x / DIVE_PITCH, 0, 1);
    const reach = clamp(1 + (hips.position.y - RIG.hipY) / RIG.legLength, 0, 1);
    const fold = 2 * Math.acos(reach) * planted;
    legL.rotation.x = joints.legLX - fold / 2;
    legR.rotation.x = joints.legRX - fold / 2;
    kneeL.rotation.x = joints.kneeL + fold;
    kneeR.rotation.x = joints.kneeR + fold;

    // Faces are swapped (shared geometries, no new draw calls) only when the expression changes.
    let expression: Expression = Expression.Neutral;
    if (reaction === Reaction.Cheer) expression = Expression.Happy;
    else if (reaction === Reaction.Sulk) expression = Expression.Sad;
    if (expression !== expressionRef.current) {
      expressionRef.current = expression;
      face.geometry = RIG_GEOMETRY.faces[expression];
      eyes.geometry = expression === Expression.Happy ? RIG_GEOMETRY.happyEyes : RIG_GEOMETRY.eyes;
    }
    let eyeScale = expression === Expression.Sad ? SAD_EYE_SCALE : 1;
    if (motion.blinkTime > 0 && expression !== Expression.Happy) eyeScale = BLINK_EYE_SCALE;
    eyes.scale.y = eyeScale;
  });

  const painted = RIG_MATERIALS.painted;
  const skin = RIG_MATERIALS.skin[look.skin];

  return (
    <group ref={rootRef}>
      <group ref={squashRef}>
        <group ref={hipsRef} position-y={RIG.hipY}>
          <ToonPart geometry={kit.shorts} material={painted} />
          <group ref={legLRef} position-x={RIG.hipX}>
            <ToonPart geometry={RIG_GEOMETRY.thigh} material={skin} />
            <group ref={kneeLRef} position-y={RIG.kneeY}>
              <ToonPart geometry={kit.shin} material={painted} />
            </group>
          </group>
          <group ref={legRRef} position-x={-RIG.hipX}>
            <ToonPart geometry={RIG_GEOMETRY.thigh} material={skin} />
            <group ref={kneeRRef} position-y={RIG.kneeY}>
              <ToonPart geometry={kit.shin} material={painted} />
            </group>
          </group>
          <group ref={torsoRef} position-y={RIG.torsoY}>
            <ToonPart geometry={kit.torso} outlineGeometry={RIG_GEOMETRY.torsoHull} material={painted} />
            <group ref={headRef} position-y={RIG.neckY}>
              <ToonPart geometry={RIG_GEOMETRY.head} material={skin} />
              <ToonPart geometry={kit.hair} material={painted} />
              <mesh ref={faceRef} geometry={RIG_GEOMETRY.faces[Expression.Neutral]} material={RIG_MATERIALS.face} />
              <mesh ref={eyesRef} geometry={RIG_GEOMETRY.eyes} material={RIG_MATERIALS.face} position-y={RIG.eyeY} />
            </group>
            <group ref={armLRef} position={[RIG.shoulderX, RIG.shoulderY, 0]}>
              <ToonPart geometry={kit.upperArm} material={painted} />
              <group ref={elbowLRef} position-y={RIG.elbowY}>
                <ToonPart geometry={kit.forearm} material={painted} />
              </group>
            </group>
            <group ref={armRRef} position={[-RIG.shoulderX, RIG.shoulderY, 0]}>
              <ToonPart geometry={kit.upperArm} material={painted} />
              <group ref={elbowRRef} position-y={RIG.elbowY}>
                <ToonPart geometry={kit.forearm} material={painted} />
              </group>
            </group>
          </group>
        </group>
      </group>
      {isLocal && <LocalPlayerArrow />}
    </group>
  );
};
