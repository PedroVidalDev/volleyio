import { Team } from '@volleyio/shared';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { paintGeometry, toonMaterial } from '../materials/toon';

/** Rig proportions (meters, feet at y = 0): a cute ~3-heads-tall toy kid about 2 m tall. */
export const RIG = {
  hipY: 0.72,
  hipX: 0.12,
  torsoY: 0.02,
  shoulderX: 0.3,
  shoulderY: 0.47,
  elbowY: -0.33,
  kneeY: -0.34,
  /** Hip-to-sole length, used by the knee IK that keeps the feet planted when the hips drop. */
  legLength: 0.73,
  neckY: 0.58,
  headCenterY: 0.33,
  eyeY: 0.366,
  arrowY: 2.32,
} as const;

/** Face looks: the default smile, a big open grin (point won) and a frown (point lost). */
export const Expression = { Neutral: 0, Happy: 1, Sad: 2 } as const;
export type Expression = (typeof Expression)[keyof typeof Expression];

const HEAD_RADIUS = 0.31;
/** Head, hair, face and eyes are modeled at HEAD_RADIUS and blown up for the big chibi head. */
const HEAD_SCALE = 1.2;
const SKIN_TONES = ['#ffd9bd', '#f3c28f', '#c98b5a', '#8d5a3b'];
const HAIR_COLORS = ['#4a2a17', '#1f1b24', '#f6cf4a', '#e0662b', '#7b4fd6', '#8a4b2a'];
const HAIR_STYLE_COUNT = 6;

/** Team kits: blue vs orange stay high contrast; the trim is a darker shade, details are white. */
const KIT: Record<number, { shirt: string; trim: string; shorts: string }> = {
  [Team.A]: { shirt: '#3d8bff', trim: '#1f4fc4', shorts: '#2350c8' },
  [Team.B]: { shirt: '#ff8a3d', trim: '#c7401a', shorts: '#d0451b' },
};
const WHITE = '#ffffff';
const INK = '#1d1626';
const KNEE_PAD = '#3b3552';
const BROW = '#2f2126';
const MOUTH = '#6b2a3a';

/** The torso ellipsoid (decals such as jersey numbers are bent onto it). */
const TORSO = { radius: 0.27, sy: 1.15, sz: 0.82, centerY: 0.3, segments: 26 } as const;
/**
 * Side panels cover the two sphere segments on each side of ±x, so their border runs along mesh
 * edges (a border across triangles would come out jagged). Depth scaling flattens the angle.
 */
const SIDE_PANEL_SLOPE = Math.tan((2 * 2 * Math.PI) / TORSO.segments) * TORSO.sz;
/** Decals float this far above the surface they are bent onto (no z-fighting). */
const DECAL_LIFT = 0.004;

function ellipsoid(radius: number, sx: number, sy: number, sz: number, segments = 22): THREE.BufferGeometry {
  return new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.75)).scale(sx, sy, sz).toNonIndexed();
}

function capsule(radius: number, length: number, centerY: number, heightSegments = 1): THREE.BufferGeometry {
  return new THREE.CapsuleGeometry(radius, length, 6, 18, heightSegments).translate(0, centerY, 0).toNonIndexed();
}

function band(radius: number, height: number, centerY: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(radius, radius, height, 18, 1, true).translate(0, centerY, 0).toNonIndexed();
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  if (!merged) throw new Error('Rig geometry merge failed');
  return merged;
}

/** Paints each triangle by where its center lies, so color borders stay crisp on a single mesh. */
function paintTriangles(
  geometry: THREE.BufferGeometry,
  pick: (x: number, y: number, z: number) => string,
): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i += 3) {
    const x = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3;
    const y = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
    const z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
    color.set(pick(x, y, z));
    for (let k = 0; k < 3; k++) colors.set([color.r, color.g, color.b], (i + k) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** Bends a flat decal (built in the XY plane, facing +z) onto the front (+1) or back (-1) of the torso. */
function wrapOnTorso(geometry: THREE.BufferGeometry, face: 1 | -1): THREE.BufferGeometry {
  // Turned around for the back: the decal then also reads correctly from behind.
  if (face < 0) geometry.rotateY(Math.PI);
  const rx = TORSO.radius;
  const ry = TORSO.radius * TORSO.sy;
  const rz = TORSO.radius * TORSO.sz;
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) - TORSO.centerY;
    const inside = Math.max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2);
    position.setZ(i, face * (rz * Math.sqrt(inside) + DECAL_LIFT));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Bends a flat decal (XY plane, facing +z) onto the front of the (unscaled) head sphere. */
function wrapOnHead(geometry: THREE.BufferGeometry, lift = 0.006): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    position.setZ(i, Math.sqrt(Math.max(0, HEAD_RADIUS ** 2 - x * x - y * y)) + lift);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// ------------------------------------------------------------------ jersey numbers

/** Seven-segment layout: which bars light up for each digit (a b c d e f g). */
const DIGIT_SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];

/** A rounded-bar digit, 1 unit tall, centered on its origin. */
function digitBars(digit: number): THREE.BufferGeometry[] {
  const w = 0.56;
  const h = 1;
  const s = 0.19;
  const bar = (width: number, height: number, x: number, y: number) =>
    new THREE.PlaneGeometry(width, height, 2, 2).translate(x, y, 0);
  const bars: Record<string, () => THREE.BufferGeometry> = {
    a: () => bar(w, s, 0, (h - s) / 2),
    g: () => bar(w, s, 0, 0),
    d: () => bar(w, s, 0, -(h - s) / 2),
    b: () => bar(s, h / 2, (w - s) / 2, h / 4),
    c: () => bar(s, h / 2, (w - s) / 2, -h / 4),
    f: () => bar(s, h / 2, -(w - s) / 2, h / 4),
    e: () => bar(s, h / 2, -(w - s) / 2, -h / 4),
  };
  return [...DIGIT_SEGMENTS[digit]].map((segment) => bars[segment]());
}

/** White jersey number (1-99) bent onto the torso, `height` meters tall, centered at `centerY`. */
function jerseyNumber(value: number, height: number, centerY: number, face: 1 | -1): THREE.BufferGeometry {
  const digits = String(value).split('').map(Number);
  const spacing = 0.72;
  const parts = digits.flatMap((digit, index) => {
    const offset = (index - (digits.length - 1) / 2) * spacing;
    return digitBars(digit).map((bar) => bar.translate(offset, 0, 0));
  });
  const flat = merge(parts).scale(height, height, 1).translate(0, centerY, 0);
  return paintGeometry(wrapOnTorso(flat, face), WHITE);
}

// ------------------------------------------------------------------ team kit parts

function torsoBody(): THREE.BufferGeometry {
  return ellipsoid(TORSO.radius, 1, TORSO.sy, TORSO.sz, TORSO.segments).translate(0, TORSO.centerY, 0);
}

function torsoCollar(): THREE.BufferGeometry {
  return new THREE.TorusGeometry(0.104, 0.026, 8, 26)
    .rotateX(Math.PI / 2)
    .scale(1, 1, TORSO.sz)
    .translate(0, 0.585, 0)
    .toNonIndexed();
}

/** Shirt with darker side panels, a white collar and the player's number front and back. */
function buildTorso(team: number, number: number): THREE.BufferGeometry {
  const kit = KIT[team];
  return merge([
    paintTriangles(torsoBody(), (x, _y, z) => (Math.abs(z) < Math.abs(x) * SIDE_PANEL_SLOPE ? kit.trim : kit.shirt)),
    paintGeometry(torsoCollar(), WHITE),
    jerseyNumber(number, 0.1, 0.38, 1),
    jerseyNumber(number, 0.17, 0.32, -1),
  ]);
}

/** Shorts with a white stripe down each side (the sphere segments either side of ±x). */
function buildShorts(team: number): THREE.BufferGeometry {
  const kit = KIT[team];
  return paintTriangles(ellipsoid(0.25, 1.05, 0.62, 0.85), (x, _y, z) =>
    Math.abs(x) > 0.1 && Math.abs(z) < 0.07 ? WHITE : kit.shorts,
  );
}

/**
 * Short sleeve (shirt color with a trim cuff) over the skin of the upper arm. Eight rows along the
 * arm put mesh edges at y = -0.1425 and -0.17, exactly where the cuff starts and ends.
 */
function buildUpperArm(team: number, skin: string): THREE.BufferGeometry {
  const kit = KIT[team];
  return paintTriangles(capsule(0.068, 0.22, -0.17, 8), (_x, y) => {
    if (y > -0.1425) return kit.shirt;
    return y > -0.17 ? kit.trim : skin;
  });
}

/** Forearm and fist with a team-color wristband. */
function buildForearm(team: number, skin: string): THREE.BufferGeometry {
  return merge([
    paintGeometry(capsule(0.06, 0.2, -0.15), skin),
    paintGeometry(ellipsoid(0.08, 1, 1, 1, 14).translate(0, -0.33, 0.01), skin),
    paintGeometry(band(0.066, 0.05, -0.245), KIT[team].shirt),
  ]);
}

/** Shin hanging from the knee: knee pad, striped sock and a shoe with a team-color sole. */
function buildShin(team: number, skin: string): THREE.BufferGeometry {
  const kit = KIT[team];
  const shin = paintGeometry(capsule(0.08, 0.14, -0.12), skin);
  const kneePad = paintGeometry(ellipsoid(0.088, 1.02, 0.95, 0.72, 16).translate(0, -0.035, 0.028), KNEE_PAD);
  const sock = paintGeometry(
    new THREE.CylinderGeometry(0.088, 0.088, 0.13, 18).translate(0, -0.2, 0).toNonIndexed(),
    WHITE,
  );
  // The stripe is a slightly wider ring around the sock: crisp edges, no z-fighting.
  const sockStripe = paintGeometry(band(0.0905, 0.032, -0.17), kit.shirt);
  const shoe = paintGeometry(ellipsoid(0.1, 1.05, 0.7, 1.55, 18).translate(0, -0.31, 0.05), '#f4f1ea');
  const sole = paintGeometry(ellipsoid(0.1, 1.08, 0.28, 1.6, 18).translate(0, -0.365, 0.05), kit.trim);
  return merge([shin, kneePad, sock, sockStripe, shoe, sole]);
}

// ------------------------------------------------------------------ head

function buildHead(): THREE.BufferGeometry {
  const ear = (side: number) => ellipsoid(0.07, 0.6, 1, 0.8, 12).translate(side * HEAD_RADIUS * 0.97, 0, 0);
  const nose = ellipsoid(0.034, 1.1, 0.85, 0.8, 12).translate(0, -0.03, HEAD_RADIUS - 0.006);
  const head = new THREE.SphereGeometry(HEAD_RADIUS, 30, 22).toNonIndexed();
  return merge([head, ear(1), ear(-1), nose])
    .scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE)
    .translate(0, RIG.headCenterY, 0);
}

/** Both eyes (or the closed ^ ^ arcs of a grin), centered on the eye line so blinks can squash them. */
function buildEyes(happy: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    if (happy) {
      parts.push(
        paintGeometry(
          new THREE.TorusGeometry(0.046, 0.014, 6, 14, Math.PI).translate(side * 0.11, -0.018, 0.284).toNonIndexed(),
          INK,
        ),
      );
      continue;
    }
    parts.push(paintGeometry(ellipsoid(0.058, 0.8, 1.3, 0.45, 14).translate(side * 0.11, 0, 0.278), INK));
    parts.push(paintGeometry(ellipsoid(0.021, 1, 1, 0.6, 8).translate(side * 0.11 - 0.018, 0.032, 0.302), WHITE));
  }
  return merge(parts).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE);
}

/** Brows, cheeks and mouth for one expression (unlit, so they read crisply). */
function buildFace(expression: Expression): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const browY = expression === Expression.Happy ? 0.135 : expression === Expression.Sad ? 0.118 : 0.122;
  for (const side of [-1, 1]) {
    // Sad brows lift at the inner end; happy ones arch up and out.
    const tilt =
      expression === Expression.Sad ? -side * 0.42 : expression === Expression.Happy ? side * 0.16 : side * 0.06;
    const x = side * 0.112;
    const z = Math.sqrt(HEAD_RADIUS ** 2 - x * x - browY * browY) + 0.004;
    parts.push(paintGeometry(ellipsoid(0.04, 1.5, 0.36, 0.4, 10).rotateZ(tilt).translate(x, browY, z), BROW));
    if (expression !== Expression.Sad) {
      parts.push(paintGeometry(ellipsoid(0.046, 1.3, 0.7, 0.3, 10).translate(side * 0.175, -0.07, 0.247), '#ff8fa3'));
    }
  }
  if (expression === Expression.Happy) {
    // Big open grin with a tongue.
    parts.push(
      paintGeometry(wrapOnHead(new THREE.CircleGeometry(0.056, 20, Math.PI, Math.PI).translate(0, -0.07, 0)), MOUTH),
    );
    parts.push(
      paintGeometry(
        wrapOnHead(new THREE.CircleGeometry(0.026, 14).scale(1, 0.55, 1).translate(0, -0.106, 0), 0.008),
        '#ff7b8a',
      ),
    );
  } else {
    // Smile (arc opening up) or frown (arc opening down).
    const arc = new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI);
    if (expression === Expression.Neutral) arc.rotateZ(Math.PI).translate(0, -0.085, 0.29);
    else arc.translate(0, -0.128, 0.295);
    parts.push(paintGeometry(arc.toNonIndexed(), MOUTH));
  }
  return merge(parts).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE).translate(0, RIG.headCenterY, 0);
}

function buildHair(style: number, color: string): THREE.BufferGeometry {
  const cap = new THREE.SphereGeometry(HEAD_RADIUS * 1.07, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)
    .rotateX(-0.32)
    .toNonIndexed();
  const parts = [paintGeometry(cap, color)];
  const add = (geometry: THREE.BufferGeometry, paint = color) => parts.push(paintGeometry(geometry, paint));
  if (style === 0) {
    // Spiky tufts.
    for (const [x, tilt] of [
      [0, 0],
      [-0.12, 0.35],
      [0.12, -0.35],
    ]) {
      add(new THREE.ConeGeometry(0.075, 0.19, 8).rotateZ(tilt).rotateX(-0.25).translate(x, 0.34, -0.03).toNonIndexed());
    }
  } else if (style === 1) {
    // Ponytail.
    add(ellipsoid(0.12, 1, 1.1, 1, 14).translate(0, 0.1, -0.34));
    add(ellipsoid(0.08, 1, 1.3, 1, 12).translate(0, -0.06, -0.4));
  } else if (style === 2) {
    // Pigtail buns.
    for (const side of [-1, 1]) add(ellipsoid(0.105, 1, 1, 1, 14).translate(side * 0.3, 0.1, -0.08));
  } else if (style === 3) {
    // Bowl cut with a fringe.
    add(ellipsoid(0.22, 1.35, 0.42, 0.7, 16).translate(0, 0.2, 0.2));
  } else if (style === 4) {
    // Curls: little puffs spread over the cap (golden-angle spiral, so they never line up).
    for (let i = 0; i < 16; i++) {
      const up = 0.25 + (0.75 * i) / 16;
      const angle = i * 2.399;
      const ring = Math.sqrt(1 - up * up) * HEAD_RADIUS * 1.1;
      const z = Math.cos(angle) * ring - 0.04;
      if (z > 0.2 && up < 0.6) continue; // keep the forehead clear
      add(ellipsoid(0.075, 1, 1, 1, 10).translate(Math.sin(angle) * ring, up * HEAD_RADIUS * 1.12, z));
    }
  } else {
    // Short crop with a white sweatband across the forehead.
    add(
      new THREE.TorusGeometry(HEAD_RADIUS * 1.03, 0.032, 8, 32)
        .rotateX(Math.PI / 2 - 0.32)
        .translate(0, 0.1, 0.02)
        .toNonIndexed(),
      WHITE,
    );
  }
  return merge(parts).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE).translate(0, RIG.headCenterY, 0);
}

// ------------------------------------------------------------------ shared assets

/** Geometries every rig shares (kit and hair variants are cached below, built on first use). */
export const RIG_GEOMETRY = {
  head: buildHead(),
  eyes: buildEyes(false),
  happyEyes: buildEyes(true),
  faces: [buildFace(Expression.Neutral), buildFace(Expression.Happy), buildFace(Expression.Sad)],
  /** Outline shape of every torso: the flat number decals must not get an outline of their own. */
  torsoHull: merge([torsoBody(), torsoCollar()]),
  thigh: capsule(0.088, 0.2, -0.17),
  arrow: new THREE.ConeGeometry(0.13, 0.27, 12).rotateX(Math.PI),
};

const faceMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Shared, cached cel-shaded materials. Kit and hair colors are baked into vertex colors. */
export const RIG_MATERIALS = {
  painted: toonMaterial(WHITE, true, true),
  skin: SKIN_TONES.map((tone) => toonMaterial(tone, false, true)),
  face: faceMaterial,
  arrow: toonMaterial('#ffd21f'),
};

const kitCache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geometry = kitCache.get(key);
  if (!geometry) {
    geometry = build();
    kitCache.set(key, geometry);
  }
  return geometry;
}

interface Appearance {
  skin: number;
  hairColor: number;
  hairStyle: number;
  /** Jersey number, 1-99. */
  number: number;
}

/** Per-look geometries, shared by every rig with the same team, skin, hair or number. */
export function kitFor(team: number, look: Appearance) {
  const skin = SKIN_TONES[look.skin];
  return {
    torso: cached(`torso:${team}:${look.number}`, () => buildTorso(team, look.number)),
    shorts: cached(`shorts:${team}`, () => buildShorts(team)),
    upperArm: cached(`upperArm:${team}:${look.skin}`, () => buildUpperArm(team, skin)),
    forearm: cached(`forearm:${team}:${look.skin}`, () => buildForearm(team, skin)),
    shin: cached(`shin:${team}:${look.skin}`, () => buildShin(team, skin)),
    hair: cached(`hair:${look.hairStyle}:${look.hairColor}`, () =>
      buildHair(look.hairStyle, HAIR_COLORS[look.hairColor]),
    ),
  };
}

/** Deterministic look per player id (FNV-1a hash), so everyone sees the same kid for the same player. */
export function appearanceFor(id: string): Appearance {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    skin: hash % SKIN_TONES.length,
    hairColor: (hash >>> 8) % HAIR_COLORS.length,
    hairStyle: (hash >>> 16) % HAIR_STYLE_COUNT,
    number: 1 + ((hash >>> 20) % 99),
  };
}
