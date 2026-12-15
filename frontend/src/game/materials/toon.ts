import * as THREE from 'three';

/** Three hard light bands: shadow, mid, lit (classic cel shading). */
const GRADIENT_STEPS = [120, 190, 255];
const OUTLINE_COLOR = '#2a2340';
const OUTLINE_THICKNESS = 0.018;

let gradientMap: THREE.DataTexture | undefined;
const toonCache = new Map<string, THREE.MeshToonMaterial>();
const outlineCache = new Map<number, THREE.ShaderMaterial>();

function getGradientMap(): THREE.DataTexture {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array(GRADIENT_STEPS.length * 4);
  GRADIENT_STEPS.forEach((value, i) => data.set([value, value, value, 255], i * 4));
  gradientMap = new THREE.DataTexture(data, GRADIENT_STEPS.length, 1, THREE.RGBAFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

/** Shared cel-shaded material per color (and per vertex-color usage). */
export function toonMaterial(color: THREE.ColorRepresentation, vertexColors = false): THREE.MeshToonMaterial {
  const key = `${new THREE.Color(color).getHexString()}:${vertexColors ? 'v' : ''}`;
  let material = toonCache.get(key);
  if (!material) {
    material = new THREE.MeshToonMaterial({ color, gradientMap: getGradientMap(), vertexColors });
    toonCache.set(key, material);
  }
  return material;
}

const OUTLINE_VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  uniform float thickness;
  void main() {
    vec4 mvPosition = vec4(position + normal * thickness, 1.0);
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    mvPosition = modelViewMatrix * mvPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const OUTLINE_FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 color;
  uniform float opacity;
  void main() {
    gl_FragColor = vec4(color, opacity);
    #include <fog_fragment>
  }
`;

/**
 * Inverted-hull outline: the same geometry pushed out along its normals, back faces only, flat
 * dark color. One shared material per thickness, usable on meshes and instanced meshes.
 */
export function outlineMaterial(thickness = OUTLINE_THICKNESS): THREE.ShaderMaterial {
  let material = outlineCache.get(thickness);
  if (!material) {
    material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          thickness: { value: thickness },
          color: { value: new THREE.Color(OUTLINE_COLOR) },
          opacity: { value: 1 },
        },
      ]),
      vertexShader: OUTLINE_VERTEX,
      fragmentShader: OUTLINE_FRAGMENT,
      side: THREE.BackSide,
      fog: true,
    });
    outlineCache.set(thickness, material);
  }
  return material;
}

/** Bakes a per-vertex color into a geometry (for merging differently colored parts into one mesh). */
export function paintGeometry(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}
