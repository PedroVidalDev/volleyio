import { ANTENNA_HEIGHT, COURT_HALF_WIDTH, NET_BAND_HEIGHT, NET_HALF_WIDTH, NET_HEIGHT } from '@volleyio/shared';
import * as THREE from 'three';

import { getAntennaTexture, getNetTexture } from './textures';

const POST_X = NET_HALF_WIDTH + 0.4;
const POST_RADIUS = 0.06;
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
    <mesh position={[0, NET_HEIGHT - TAPE_HEIGHT / 2, 0]} castShadow>
      <boxGeometry args={[NET_HALF_WIDTH * 2, TAPE_HEIGHT, 0.02]} />
      <meshStandardMaterial color="#f8fafc" />
    </mesh>
    <mesh position={[0, NET_HEIGHT - NET_BAND_HEIGHT, 0]}>
      <boxGeometry args={[NET_HALF_WIDTH * 2, 0.04, 0.015]} />
      <meshStandardMaterial color="#f8fafc" />
    </mesh>
    {[-1, 1].map((sign) => (
      <group key={sign}>
        <mesh position={[sign * POST_X, (NET_HEIGHT + 0.15) / 2, 0]} castShadow>
          <cylinderGeometry args={[POST_RADIUS, POST_RADIUS, NET_HEIGHT + 0.15, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[sign * COURT_HALF_WIDTH, NET_HEIGHT - NET_BAND_HEIGHT + ANTENNA_LENGTH / 2, 0]}>
          <cylinderGeometry args={[ANTENNA_RADIUS, ANTENNA_RADIUS, ANTENNA_LENGTH, 8]} />
          <meshBasicMaterial map={getAntennaTexture()} />
        </mesh>
      </group>
    ))}
  </group>
);
