import { useFrame } from '@react-three/fiber';
import { BallMode } from '@volleyio/shared';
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
    const secondsLeft = (ball.landingTimeMs - ball.renderTimeMs) / 1000;
    const visible = ball.mode === BallMode.Flight && trajectory.landed && secondsLeft > 0;
    group.visible = visible;
    if (!visible) return;
    pulse.current += dt * 6;
    const scale = Math.min(MAX_SCALE, 1 + (secondsLeft * RADIUS_PER_SECOND) / BASE_RADIUS);
    group.position.set(trajectory.landX, 0.035, trajectory.landZ);
    group.scale.setScalar(scale * (1 + Math.sin(pulse.current) * 0.05));
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[BASE_RADIUS * 0.7, BASE_RADIUS, 32]} />
        <meshBasicMaterial color="#fff36b" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[BASE_RADIUS, BASE_RADIUS * 1.12, 32]} />
        <meshBasicMaterial color="#2a2340" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <circleGeometry args={[BASE_RADIUS * 0.2, 16]} />
        <meshBasicMaterial color="#ff4d6d" transparent opacity={0.95} depthWrite={false} />
      </mesh>
    </group>
  );
};
