import * as THREE from 'three';

/** Tag height (m) for a player `distance` ahead of the camera: about the same size on screen, a bit bigger up close. */
const HEIGHT_BASE = 0.1;
const HEIGHT_PER_METER = 0.03;
/** Free space between the feet and the tag, as a share of its height. */
const FEET_GAP = 0.25;
/** The bottom edge floats this high, clear of the court lines. */
const FLOOR_CLEARANCE = 0.05;
const MIN_DISTANCE = 1;

const feet = new THREE.Vector3();
const up = new THREE.Vector3();
const forward = new THREE.Vector3();

/**
 * Places a camera-facing tag (a plane 1 unit high) so it shows right below the feet of a player
 * standing at (x, z), as if painted on the floor. Hanging it under the feet would bury it in the
 * court, so it stands on the floor nearer to the camera, on the same line of sight as the feet.
 * Returns false when it cannot be seen (player behind the camera).
 */
export function placeNameTag(camera: THREE.Camera, x: number, z: number, tag: THREE.Object3D): boolean {
  camera.getWorldDirection(forward);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  feet.set(x, 0, z).sub(camera.position);
  const distance = feet.dot(forward);
  const cameraHeight = camera.position.y;
  if (distance < MIN_DISTANCE || cameraHeight <= FLOOR_CLEARANCE) return false;

  // Share of the camera-to-feet line where the tag (scaled down with it, so its size on screen
  // holds) touches the floor.
  const height = HEIGHT_BASE + HEIGHT_PER_METER * distance;
  const drop = height * (1 + FEET_GAP) * up.y;
  const share = (cameraHeight - FLOOR_CLEARANCE) / (cameraHeight + drop);
  tag.position
    .copy(camera.position)
    .addScaledVector(feet, share)
    .addScaledVector(up, -height * share * (FEET_GAP + 0.5));
  tag.quaternion.copy(camera.quaternion);
  tag.scale.setScalar(height * share);
  return true;
}
