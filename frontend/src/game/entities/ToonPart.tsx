import type * as THREE from 'three';

import { outlineMaterial } from '../materials/toon';

interface ToonPartProps {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  outline?: boolean;
  castShadow?: boolean;
}

/** A cel-shaded mesh plus its inverted-hull outline (both share the same geometry). */
export const ToonPart = ({ geometry, material, outline = true, castShadow = true }: ToonPartProps) => (
  <>
    <mesh geometry={geometry} material={material} castShadow={castShadow} />
    {outline && <mesh geometry={geometry} material={outlineMaterial()} />}
  </>
);
