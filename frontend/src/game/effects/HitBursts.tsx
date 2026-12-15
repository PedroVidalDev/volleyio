import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { BURST_LIFETIME, BURST_POOL_SIZE, BurstKind, type EffectsSystem, PARTICLES_PER_BURST } from './EffectsSystem';

interface HitBurstsProps {
  effects: EffectsSystem;
}

interface BurstStyle {
  ring: string;
  particles: string;
  size: number;
  particleSpeed: number;
}

/** Look of each burst kind: spikes are big and fiery, dust is a small brown puff on the floor. */
const STYLES: Record<BurstKind, BurstStyle> = {
  [BurstKind.Bump]: { ring: '#ffffff', particles: '#fff36b', size: 1, particleSpeed: 3 },
  [BurstKind.Spike]: { ring: '#ffb020', particles: '#ff5a36', size: 1.7, particleSpeed: 5.5 },
  [BurstKind.Block]: { ring: '#9fe8ff', particles: '#ffffff', size: 1.4, particleSpeed: 4 },
  [BurstKind.Dig]: { ring: '#b6ff8a', particles: '#fff36b', size: 1.1, particleSpeed: 3.2 },
  [BurstKind.Dust]: { ring: '#d9b48a', particles: '#c99f73', size: 0.9, particleSpeed: 1.6 },
};
const PARTICLE_COUNT = BURST_POOL_SIZE * PARTICLES_PER_BURST;
const PARTICLE_GRAVITY = 9;
const RING_START = 0.25;
const RING_GROWTH = 1.4;

const ringGeometry = new THREE.RingGeometry(0.72, 1, 28);
const particleGeometry = new THREE.OctahedronGeometry(0.09);
const particleMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler();
const color = new THREE.Color();
const FLOOR_ROTATION = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

/** Random outward directions (biased upward) for every particle slot, generated once. */
function createDirections(): Float32Array {
  const directions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = ((i % PARTICLES_PER_BURST) / PARTICLES_PER_BURST) * Math.PI * 2 + Math.random() * 0.5;
    const up = 0.35 + Math.random() * 0.9;
    const length = Math.hypot(1, up);
    directions[i * 3] = Math.cos(angle) / length;
    directions[i * 3 + 1] = up / length;
    directions[i * 3 + 2] = Math.sin(angle) / length;
  }
  return directions;
}

/**
 * Cartoon impact effects: a camera-facing shock ring (floor-aligned for dust) plus a spray of
 * sparkles per burst. Everything is pooled: 8 ring meshes and one instanced mesh for all sparkles.
 */
export const HitBursts = ({ effects }: HitBurstsProps) => {
  const camera = useThree((state) => state.camera);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const directions = useMemo(() => createDirections(), []);
  const ringMaterials = useMemo(
    () =>
      Array.from(
        { length: BURST_POOL_SIZE },
        () =>
          new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
          }),
      ),
    [],
  );

  // Create the per-instance color buffer before the first render, so the shader is compiled with
  // instance colors from the start instead of recompiling on the first burst.
  useLayoutEffect(() => {
    const particles = particlesRef.current;
    if (!particles) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.setColorAt(i, color.set('#ffffff'));
      particles.setMatrixAt(i, matrix.makeScale(0, 0, 0));
    }
  }, []);

  useFrame(() => {
    const particles = particlesRef.current;
    if (!particles) return;
    effects.bursts.forEach((burst, b) => {
      const ring = ringRefs.current[b];
      if (!ring) return;
      ring.visible = burst.active;
      const style = STYLES[burst.kind];
      const age = burst.age;
      const t = age / BURST_LIFETIME;
      if (burst.active) {
        ring.position.set(burst.x, burst.y, burst.z);
        if (burst.kind === BurstKind.Dust) ring.quaternion.copy(FLOOR_ROTATION);
        else ring.quaternion.copy(camera.quaternion);
        ring.scale.setScalar(style.size * (RING_START + RING_GROWTH * (1 - (1 - t) ** 3)));
        ringMaterials[b].color.set(style.ring);
        ringMaterials[b].opacity = (1 - t) ** 1.5;
      }
      for (let p = 0; p < PARTICLES_PER_BURST; p++) {
        const i = b * PARTICLES_PER_BURST + p;
        if (!burst.active) {
          scale.setScalar(0);
        } else {
          const speed = style.particleSpeed * (0.7 + (p % 3) * 0.2);
          position.set(
            burst.x + directions[i * 3] * speed * age,
            burst.y + directions[i * 3 + 1] * speed * age - 0.5 * PARTICLE_GRAVITY * age * age,
            burst.z + directions[i * 3 + 2] * speed * age,
          );
          scale.setScalar(style.size * (1 - t) * (0.8 + (p % 2) * 0.4));
          color.set(p % 3 === 0 ? style.ring : style.particles);
          particles.setColorAt(i, color);
        }
        euler.set(burst.spin + age * 7, burst.spin + p, 0);
        rotation.setFromEuler(euler);
        matrix.compose(position, rotation, scale);
        particles.setMatrixAt(i, matrix);
      }
    });
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  });

  return (
    <>
      {ringMaterials.map((material, b) => (
        <mesh
          key={b}
          ref={(mesh) => {
            ringRefs.current[b] = mesh;
          }}
          geometry={ringGeometry}
          material={material}
          visible={false}
          renderOrder={3}
        />
      ))}
      <instancedMesh
        ref={particlesRef}
        args={[particleGeometry, particleMaterial, PARTICLE_COUNT]}
        frustumCulled={false}
      />
    </>
  );
};
