import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { dampFactor } from '@/utils/math';

import type { LocalCharge } from '../runtime/types';

interface ChargeRingProps {
  charge: LocalCharge;
  /** Rendered position of the local player's feet. */
  anchor: { x: number; y: number; z: number };
}

/** Beside the player, on the camera's right, at chest height (metres). */
const SIDE_OFFSET = 0.8;
const HEIGHT = 1.25;
const SIZE = 0.55;
const FADE_IN_RATE = 30;
const FADE_OUT_RATE = 9;
/** A full charge throbs gently so it reads as "ready". */
const FULL_PULSE_SPEED = 14;
const FULL_PULSE_SCALE = 0.07;

const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
const material = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  uniforms: {
    progress: { value: 0 },
    opacity: { value: 0 },
    emptyColor: { value: new THREE.Color('#1b1f3b') },
    lowColor: { value: new THREE.Color('#ffd23f') },
    fullColor: { value: new THREE.Color('#ff3b30') },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float progress;
    uniform float opacity;
    uniform vec3 emptyColor;
    uniform vec3 lowColor;
    uniform vec3 fullColor;
    varying vec2 vUv;
    const float INNER = 0.62;
    const float OUTER = 0.96;
    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      float aa = fwidth(r);
      float ring = smoothstep(INNER - aa, INNER + aa, r) * (1.0 - smoothstep(OUTER - aa, OUTER + aa, r));
      if (ring <= 0.0) discard;
      // Fills clockwise from twelve o'clock.
      float angle = fract(atan(p.x, p.y) / 6.2831853 + 1.0);
      float filled = step(angle, progress);
      vec3 color = mix(emptyColor, mix(lowColor, fullColor, progress), filled);
      gl_FragColor = vec4(color, mix(0.55, 1.0, filled) * ring * opacity);
    }
  `,
});
const cameraRight = new THREE.Vector3();

/**
 * Power ring next to the local player: it fills while a jump, spike or set is being charged and
 * fades out once the button is released. Only the local player has one (no network cost).
 */
export const ChargeRing = ({ charge, anchor }: ChargeRingProps) => {
  const ref = useRef<THREE.Mesh>(null);
  const visibility = useRef(0);

  useFrame(({ camera, clock }, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const rate = charge.active ? FADE_IN_RATE : FADE_OUT_RATE;
    visibility.current += ((charge.active ? 1 : 0) - visibility.current) * dampFactor(rate, dt);
    mesh.visible = visibility.current > 0.01;
    if (!mesh.visible) return;

    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    mesh.position.set(
      anchor.x + cameraRight.x * SIDE_OFFSET,
      anchor.y + HEIGHT,
      anchor.z + cameraRight.z * SIDE_OFFSET,
    );
    mesh.quaternion.copy(camera.quaternion);
    const full = charge.active && charge.power >= 1;
    mesh.scale.setScalar(full ? 1 + Math.sin(clock.elapsedTime * FULL_PULSE_SPEED) * FULL_PULSE_SCALE : 1);
    material.uniforms.progress.value = charge.power;
    material.uniforms.opacity.value = visibility.current;
  });

  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={6} visible={false} />;
};
