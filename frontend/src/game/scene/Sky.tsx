import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { toonMaterial } from '../materials/toon';
import { SKY_HORIZON_COLOR, SKY_TOP_COLOR, SUN_DIRECTION } from './consts';

const DOME_RADIUS = 180;
const CLOUD_COUNT = 11;
const CLOUD_DRIFT_SPEED = 0.008;

const domeMaterial = new THREE.ShaderMaterial({
  uniforms: {
    top: { value: new THREE.Color(SKY_TOP_COLOR) },
    horizon: { value: new THREE.Color(SKY_HORIZON_COLOR) },
    sunDirection: { value: new THREE.Vector3(...SUN_DIRECTION).normalize() },
  },
  vertexShader: /* glsl */ `
    varying vec3 vDirection;
    void main() {
      vDirection = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 top;
    uniform vec3 horizon;
    uniform vec3 sunDirection;
    varying vec3 vDirection;
    void main() {
      vec3 direction = normalize(vDirection);
      float h = pow(clamp(direction.y, 0.0, 1.0), 0.55);
      vec3 color = mix(horizon, top, h);
      // Soft sun: a bright core and a wide warm halo.
      float sun = max(dot(direction, sunDirection), 0.0);
      color = mix(color, vec3(1.0, 0.98, 0.9), pow(sun, 900.0) + pow(sun, 24.0) * 0.35);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `,
  side: THREE.BackSide,
  depthWrite: false,
});
const domeGeometry = new THREE.SphereGeometry(DOME_RADIUS, 32, 16);

/** A puffy cartoon cloud: a few overlapping balls on a flat bottom. */
function buildCloud(): THREE.BufferGeometry {
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 3],
    [2.8, -0.6, 0.4, 2.3],
    [-2.9, -0.7, -0.2, 2.2],
    [1.2, 1.3, -0.3, 2.1],
    [-1.4, 1, 0.5, 1.8],
  ];
  return mergeGeometries(
    // Round, high-resolution puffs: smooth cel-shaded clouds instead of faceted ones.
    puffs.map(([x, y, z, r]) => new THREE.SphereGeometry(r, 32, 20).scale(1, 0.8, 1).translate(x, y, z)),
  ) as THREE.BufferGeometry;
}
const cloudGeometry = buildCloud();
const cloudMaterial = toonMaterial('#ffffff');

/** Gradient sky dome with a soft sun and slowly drifting toon clouds. */
export const Sky = () => {
  const cloudsRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const clouds = cloudsRef.current;
    if (!clouds) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const angle = (i / CLOUD_COUNT) * Math.PI * 2 + (i % 3) * 0.35;
      const distance = 95 + ((i * 37) % 40);
      position.set(Math.cos(angle) * distance, 30 + ((i * 13) % 22), Math.sin(angle) * distance);
      rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -angle);
      scale.setScalar(1.6 + ((i * 7) % 5) * 0.35);
      clouds.setMatrixAt(i, matrix.compose(position, rotation, scale));
    }
    clouds.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    if (groupRef.current) groupRef.current.rotation.y += dt * CLOUD_DRIFT_SPEED;
  });

  return (
    <>
      <mesh geometry={domeGeometry} material={domeMaterial} renderOrder={-1} frustumCulled={false} />
      <group ref={groupRef}>
        <instancedMesh ref={cloudsRef} args={[cloudGeometry, cloudMaterial, CLOUD_COUNT]} frustumCulled={false} />
      </group>
    </>
  );
};
