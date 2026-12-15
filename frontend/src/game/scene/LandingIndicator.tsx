import { useFrame } from '@react-three/fiber';
import { BallMode, FIXED_DT } from '@volleyio/shared';
import { useRef } from 'react';
import type * as THREE from 'three';

import type { BallPredictor } from '../prediction/BallPredictor';

interface LandingIndicatorProps {
  ball: BallPredictor;
}

const BASE_RADIUS = 0.45;
const RADIUS_PER_SECOND = 0.35;
const MAX_SCALE = 3;

/** Dynamic target on the floor exactly where the ball will land; it tightens as impact gets closer. */
export const LandingIndicator = ({ ball }: LandingIndicatorProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const pulse = useRef(0);

  useFrame((_, dt) => {
    const group = groupRef.current;
    if (!group) return;
    const trajectory = ball.trajectory;
    const visible = ball.sim.mode === BallMode.Flight && trajectory.landed && trajectory.count > 2;
    group.visible = visible;
    if (!visible) return;
    pulse.current += dt * 6;
    const secondsLeft = trajectory.count * FIXED_DT;
    const scale = Math.min(MAX_SCALE, 1 + (secondsLeft * RADIUS_PER_SECOND) / BASE_RADIUS);
    group.position.set(trajectory.landX, 0.035, trajectory.landZ);
    group.scale.setScalar(scale * (1 + Math.sin(pulse.current) * 0.05));
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[BASE_RADIUS * 0.78, BASE_RADIUS, 32]} />
        <meshBasicMaterial color="#ffe14d" transparent opacity={0.9} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <circleGeometry args={[BASE_RADIUS * 0.18, 16]} />
        <meshBasicMaterial color="#ff4d4d" transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </group>
  );
};
