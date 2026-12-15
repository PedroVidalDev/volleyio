import { ANTENNA_HEIGHT, COURT_HALF_WIDTH, NET_BAND_HEIGHT, NET_HALF_WIDTH, NET_HEIGHT } from '@volleyio/shared';
import * as THREE from 'three';

import { outlineMaterial, toonMaterial } from '../materials/toon';
import { getAntennaTexture, getNetTexture } from './textures';

const POST_X = NET_HALF_WIDTH + 0.4;
const POST_RADIUS = 0.1;
const POST_HEIGHT = NET_HEIGHT + 0.25;
const tapeMaterial = toonMaterial('#ffffff');
const postMaterial = toonMaterial('#ff5a5f');
const capMaterial = toonMaterial('#ffd93d');
const postGeometry = new THREE.CylinderGeometry(POST_RADIUS, POST_RADIUS * 1.15, POST_HEIGHT, 16);
const capGeometry = new THREE.SphereGeometry(POST_RADIUS * 1.45, 16, 12);
const TAPE_HEIGHT = 0.07;
const ANTENNA_RADIUS = 0.012;
const ANTENNA_LENGTH = NET_BAND_HEIGHT + ANTENNA_HEIGHT;

export const Net = () => (
  <group>
    <mesh position={[0, NET_HEIGHT - NET_BAND_HEIGHT / 2, 0]}>
      <planeGeometry args={[NET_HALF_WIDTH * 2, NET_BAND_HEIGHT]} />
      <meshBasicMaterial
        map={getNetTexture()}
        transparent
        opacity={0.9}
        side={THREE.DoubleSide}
        depthWrite={false}
        alphaTest={0.05}
      />
    </mesh>
    <mesh position={[0, NET_HEIGHT - TAPE_HEIGHT / 2, 0]} material={tapeMaterial} castShadow>
      <boxGeometry args={[NET_HALF_WIDTH * 2, TAPE_HEIGHT, 0.03]} />
    </mesh>
    <mesh position={[0, NET_HEIGHT - NET_BAND_HEIGHT, 0]} material={tapeMaterial}>
      <boxGeometry args={[NET_HALF_WIDTH * 2, 0.04, 0.02]} />
    </mesh>
    {[-1, 1].map((sign) => (
      <group key={sign}>
        <group position={[sign * POST_X, POST_HEIGHT / 2, 0]}>
          <mesh geometry={postGeometry} material={postMaterial} castShadow />
          <mesh geometry={postGeometry} material={outlineMaterial(0.025)} />
        </group>
        <group position={[sign * POST_X, POST_HEIGHT, 0]}>
          <mesh geometry={capGeometry} material={capMaterial} castShadow />
          <mesh geometry={capGeometry} material={outlineMaterial(0.025)} />
        </group>
        <mesh position={[sign * COURT_HALF_WIDTH, NET_HEIGHT - NET_BAND_HEIGHT + ANTENNA_LENGTH / 2, 0]}>
          <cylinderGeometry args={[ANTENNA_RADIUS, ANTENNA_RADIUS, ANTENNA_LENGTH, 8]} />
          <meshBasicMaterial map={getAntennaTexture()} />
        </mesh>
      </group>
    ))}
  </group>
);
