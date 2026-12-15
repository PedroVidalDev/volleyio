import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';

import type { MatchRuntime } from '../runtime/MatchRuntime';
import { computeCameraPose, createCameraPose } from './cameraRig';

interface ThirdPersonCameraProps {
  runtime: MatchRuntime;
}

/** Over-the-shoulder camera locked to the local player and driven by pointer-lock mouse look. */
export const ThirdPersonCamera = ({ runtime }: ThirdPersonCameraProps) => {
  const camera = useThree((state) => state.camera);
  const pose = useMemo(() => createCameraPose(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const player = runtime.localRender;
    computeCameraPose(player.x, player.y, player.z, runtime.yaw, runtime.pitch, pose);
    camera.position.set(pose.x, pose.y, pose.z);
    target.set(pose.x + pose.dirX, pose.y + pose.dirY, pose.z + pose.dirZ);
    camera.lookAt(target);
  });

  return null;
};
