import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';

import { dampFactor } from '@/utils/math';

import type { RenderPlayer } from '../runtime/types';
import { LocalPlayerArrow } from './LocalPlayerArrow';
import { computePose, createPoseTargets } from './poses';
import { RIG, RIG_GEOMETRY, RIG_MATERIALS } from './rigAssets';

interface PlayerRigProps {
  player: RenderPlayer;
  team: number;
  isLocal: boolean;
}

const POSE_RESPONSE = 18;
const STRIDE_FREQUENCY = 2.6;

/** Stylized low-poly player. Transforms and joint angles are driven imperatively in useFrame. */
export const PlayerRig = ({ player, team, isLocal }: PlayerRigProps) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const armLeftRef = useRef<THREE.Group>(null);
  const armRightRef = useRef<THREE.Group>(null);
  const legLeftRef = useRef<THREE.Group>(null);
  const legRightRef = useRef<THREE.Group>(null);
  const pose = useMemo(() => createPoseTargets(), []);
  const runPhase = useRef(0);

  useFrame((_, dt) => {
    const root = rootRef.current;
    const body = bodyRef.current;
    const armLeft = armLeftRef.current;
    const armRight = armRightRef.current;
    const legLeft = legLeftRef.current;
    const legRight = legRightRef.current;
    if (!root || !body || !armLeft || !armRight || !legLeft || !legRight) return;

    root.position.set(player.x, player.y, player.z);
    root.rotation.y = player.yaw;

    runPhase.current += player.speed * dt * STRIDE_FREQUENCY;
    computePose(player, runPhase.current, pose);
    const k = dampFactor(POSE_RESPONSE, dt);
    body.rotation.x += (pose.bodyTilt - body.rotation.x) * k;
    body.position.y += (RIG.hipY + pose.bodyDrop - body.position.y) * k;
    armLeft.rotation.x += (pose.armLeftX - armLeft.rotation.x) * k;
    armRight.rotation.x += (pose.armRightX - armRight.rotation.x) * k;
    armLeft.rotation.z += (pose.armLeftZ - armLeft.rotation.z) * k;
    armRight.rotation.z += (pose.armRightZ - armRight.rotation.z) * k;
    legLeft.rotation.x += (pose.legLeftX - legLeft.rotation.x) * k;
    legRight.rotation.x += (pose.legRightX - legRight.rotation.x) * k;
  });

  const shirt = RIG_MATERIALS.shirt[team];
  const shorts = RIG_MATERIALS.shorts[team];

  return (
    <group ref={rootRef}>
      <group ref={bodyRef} position-y={RIG.hipY}>
        <mesh geometry={RIG_GEOMETRY.torso} material={shirt} position-y={RIG.torsoY} castShadow />
        <mesh geometry={RIG_GEOMETRY.shorts} material={shorts} castShadow />
        <mesh geometry={RIG_GEOMETRY.head} material={RIG_MATERIALS.skin} position-y={RIG.headY} castShadow />
        <group ref={armLeftRef} position={[RIG.shoulderX, RIG.shoulderY, 0]}>
          <mesh geometry={RIG_GEOMETRY.arm} material={RIG_MATERIALS.skin} position-y={RIG.armOffsetY} castShadow />
        </group>
        <group ref={armRightRef} position={[-RIG.shoulderX, RIG.shoulderY, 0]}>
          <mesh geometry={RIG_GEOMETRY.arm} material={RIG_MATERIALS.skin} position-y={RIG.armOffsetY} castShadow />
        </group>
        <group ref={legLeftRef} position-x={RIG.hipX}>
          <mesh geometry={RIG_GEOMETRY.leg} material={RIG_MATERIALS.skin} position-y={RIG.legOffsetY} castShadow />
        </group>
        <group ref={legRightRef} position-x={-RIG.hipX}>
          <mesh geometry={RIG_GEOMETRY.leg} material={RIG_MATERIALS.skin} position-y={RIG.legOffsetY} castShadow />
        </group>
      </group>
      {isLocal && <LocalPlayerArrow />}
    </group>
  );
};
