import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { computeCameraPose, createCameraPose } from '../camera/cameraRig';
import { placeNameTag } from './nameTagPlacement';

/** The match camera behind a local player at (0, -7), looking across the net. */
function matchCamera(pitch: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 220);
  const pose = computeCameraPose(0, 0, -7, 0, pitch, createCameraPose());
  camera.position.set(pose.x, pose.y, pose.z);
  camera.lookAt(pose.x + pose.dirX, pose.y + pose.dirY, pose.z + pose.dirZ);
  camera.updateMatrixWorld();
  return camera;
}

describe('placeNameTag', () => {
  const players = [
    { x: 2, z: -4 }, // teammate at the net
    { x: -3, z: 3 }, // opponent at the net
    { x: 4, z: 9 }, // opponent at the back
  ];

  for (const pitch of [-0.5, -0.15, 0.2]) {
    it(`sits right below the feet, above the floor, at a steady size (pitch ${pitch})`, () => {
      const camera = matchCamera(pitch);
      const sizes = players.map(({ x, z }) => {
        const tag = new THREE.Object3D();
        expect(placeNameTag(camera, x, z, tag)).toBe(true);
        tag.updateMatrixWorld();
        const bottomWorld = new THREE.Vector3(0, -0.5, 0).applyMatrix4(tag.matrixWorld);
        expect(bottomWorld.y).toBeCloseTo(0.05, 5);

        const feet = new THREE.Vector3(x, 0, z).project(camera);
        const top = new THREE.Vector3(0, 0.5, 0).applyMatrix4(tag.matrixWorld).project(camera);
        const bottom = bottomWorld.project(camera);
        expect(top.x).toBeCloseTo(feet.x, 1);
        expect(top.y).toBeLessThan(feet.y);
        expect(feet.y - top.y).toBeLessThan(0.05);
        return top.y - bottom.y;
      });
      expect(Math.max(...sizes) / Math.min(...sizes)).toBeLessThan(1.6);
    });
  }

  it('is hidden for a player behind the camera', () => {
    expect(placeNameTag(matchCamera(-0.15), 0, -16, new THREE.Object3D())).toBe(false);
  });
});
