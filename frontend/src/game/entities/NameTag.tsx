import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { RenderPlayer } from '../runtime/types';
import { createNameTagTexture, NAME_TAG_ASPECT } from '../scene/textures';
import { placeNameTag } from './nameTagPlacement';

interface NameTagProps {
  player: RenderPlayer;
  name: string;
}

const geometry = new THREE.PlaneGeometry(NAME_TAG_ASPECT, 1);

/** A player's name on the floor right below their feet, always facing the camera. */
export const NameTag = ({ player, name }: NameTagProps) => {
  const ref = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => createNameTagTexture(name), [name]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ camera }) => {
    const mesh = ref.current;
    if (mesh) mesh.visible = placeNameTag(camera, player.x, player.z, mesh);
  });

  return (
    <mesh ref={ref} geometry={geometry} renderOrder={3}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
};
