import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { getLedBoardTexture } from '../textures';
import { BOARD_HEIGHT, BOARD_INSET, BOARD_REPEAT_LENGTH, BOARD_SCROLL_SPEED } from './consts';
import { bowlPath } from './path';

/** A vertical band that follows the bowl outline, UVs running along it (texture repeats every few metres). */
function buildBoardGeometry(): THREE.BufferGeometry {
  const path = bowlPath(-BOARD_INSET);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let distance = 0;
  for (let i = 0; i <= path.length; i++) {
    const point = path[i % path.length];
    if (i > 0) {
      const previous = path[i - 1];
      distance += Math.hypot(point.x - previous.x, point.z - previous.z);
    }
    const u = distance / BOARD_REPEAT_LENGTH;
    positions.push(point.x, 0, point.z, point.x, BOARD_HEIGHT, point.z);
    uvs.push(u, 0, u, 1);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

const boardGeometry = buildBoardGeometry();
const boardTexture = getLedBoardTexture();
// Unlit: LED boards glow the same in sun and shade.
const boardMaterial = new THREE.MeshBasicMaterial({ map: boardTexture, side: THREE.DoubleSide, toneMapped: false });

/** Scrolling LED advertising boards all around the floor, in front of the first tier. */
export const LedBoards = () => {
  useFrame((_, dt) => {
    boardTexture.offset.x = (boardTexture.offset.x + dt * BOARD_SCROLL_SPEED) % 1;
  });
  return <mesh geometry={boardGeometry} material={boardMaterial} />;
};
