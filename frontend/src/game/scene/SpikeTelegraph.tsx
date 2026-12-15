import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { dampFactor } from '@/utils/math';

import { outlineMaterial, toonMaterial } from '../materials/toon';

interface SpikeTelegraphProps {
  telegraph: { active: boolean; x: number; z: number };
}

const RING_RADIUS = 0.9;
const MARK_HEIGHT = 1.6;
const FADE_IN_RATE = 25;
const FADE_OUT_RATE = 6;
/** The spot follows the attacker's aim; smoothing keeps it readable when the aim flicks. */
const FOLLOW_RATE = 18;

const ringGeometry = new THREE.RingGeometry(RING_RADIUS * 0.72, RING_RADIUS, 36);
const discGeometry = new THREE.CircleGeometry(RING_RADIUS * 0.72, 36);
const barGeometry = new THREE.CapsuleGeometry(0.11, 0.42, 4, 12);
const dotGeometry = new THREE.SphereGeometry(0.12, 14, 10);
const ringMaterial = new THREE.MeshBasicMaterial({ color: '#ff2d55', transparent: true, depthWrite: false });
const discMaterial = new THREE.MeshBasicMaterial({ color: '#ff2d55', transparent: true, depthWrite: false });
const markMaterial = toonMaterial('#ff2d55');

/**
 * Warning target where an opposing spike is about to land, shown a few hundred milliseconds
 * before contact: a pulsing red ring on the floor with a bouncing "!" above it.
 */
export const SpikeTelegraph = ({ telegraph }: SpikeTelegraphProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const markRef = useRef<THREE.Group>(null);
  const visibility = useRef(0);

  useFrame(({ clock }, dt) => {
    const group = groupRef.current;
    const mark = markRef.current;
    if (!group || !mark) return;
    const target = telegraph.active ? 1 : 0;
    const rate = telegraph.active ? FADE_IN_RATE : FADE_OUT_RATE;
    const wasHidden = visibility.current < 0.01;
    visibility.current += (target - visibility.current) * dampFactor(rate, dt);
    const v = visibility.current;
    group.visible = v > 0.01;
    if (!group.visible) return;

    if (wasHidden) group.position.set(telegraph.x, 0.045, telegraph.z);
    else if (telegraph.active) {
      const k = dampFactor(FOLLOW_RATE, dt);
      group.position.x += (telegraph.x - group.position.x) * k;
      group.position.z += (telegraph.z - group.position.z) * k;
    }
    const t = clock.elapsedTime;
    const pulse = 1 + Math.sin(t * 22) * 0.08;
    group.scale.setScalar((0.6 + 0.4 * v) * pulse);
    ringMaterial.opacity = 0.95 * v;
    discMaterial.opacity = 0.28 * v;
    mark.position.y = MARK_HEIGHT + Math.abs(Math.sin(t * 9)) * 0.25;
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={ringGeometry} material={ringMaterial} rotation-x={-Math.PI / 2} renderOrder={2} />
      <mesh geometry={discGeometry} material={discMaterial} rotation-x={-Math.PI / 2} renderOrder={2} />
      <group ref={markRef}>
        <mesh geometry={barGeometry} material={markMaterial} position-y={0.42} />
        <mesh geometry={barGeometry} material={outlineMaterial(0.03)} position-y={0.42} />
        <mesh geometry={dotGeometry} material={markMaterial} />
        <mesh geometry={dotGeometry} material={outlineMaterial(0.03)} />
      </group>
    </group>
  );
};
