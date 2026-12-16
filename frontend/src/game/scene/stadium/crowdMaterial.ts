import type * as THREE from 'three';

import { toonMaterial } from '../../materials/toon';
import { CROWD_BOB_HEIGHT, WAVE_LIFT, WAVE_PERIOD_SECONDS } from './consts';

/** Updated once per frame by the crowd; read by the shader below. */
export const crowdUniforms = {
  uTime: { value: 0 },
  /** Where the stadium wave is along the bowl loop (0..1). */
  uWave: { value: 0 },
};

export function advanceCrowd(elapsedSeconds: number): void {
  crowdUniforms.uTime.value = elapsedSeconds;
  crowdUniforms.uWave.value = (elapsedSeconds / WAVE_PERIOD_SECONDS) % 1;
}

/**
 * Cel-shaded material whose vertex shader makes each fan bounce (own rhythm) and rise with the
 * stadium wave, so ~1000 instances animate on the GPU without touching their matrices.
 * Per-instance attribute aCrowd = (phase, speed, position along the loop).
 */
export function createCrowdMaterial(): THREE.MeshToonMaterial {
  // A copy of the shared white toon material: same light bands, its own shader.
  const material = toonMaterial('#ffffff').clone();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = crowdUniforms.uTime;
    shader.uniforms.uWave = crowdUniforms.uWave;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aCrowd;
        uniform float uTime;
        uniform float uWave;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float waveDistance = fract(aCrowd.z - uWave + 0.5) - 0.5;
        float wave = exp(-waveDistance * waveDistance * 1400.0);
        float bob = max(0.0, sin(uTime * aCrowd.y + aCrowd.x)) * ${CROWD_BOB_HEIGHT.toFixed(3)};
        transformed.y = transformed.y * (1.0 + wave * 0.2) + bob + wave * ${WAVE_LIFT.toFixed(3)};`,
      );
  };
  return material;
}
