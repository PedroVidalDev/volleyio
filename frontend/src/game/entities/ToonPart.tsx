import type * as THREE from 'three';

import { outlineMaterial } from '../materials/toon';

interface ToonPartProps {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  /** Shape used for the outline when it differs from the visible mesh (decals left out). */
  outlineGeometry?: THREE.BufferGeometry;
  outline?: boolean;
  castShadow?: boolean;
}

/** A cel-shaded mesh plus its inverted-hull outline (sharing the geometry unless told otherwise). */
export const ToonPart = ({ geometry, material, outlineGeometry, outline = true, castShadow = true }: ToonPartProps) => (
  <>
    <mesh geometry={geometry} material={material} castShadow={castShadow} />
    {outline && <mesh geometry={outlineGeometry ?? geometry} material={outlineMaterial()} />}
  </>
);
