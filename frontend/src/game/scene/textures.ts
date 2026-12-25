import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas not supported');
  return [canvas, context];
}

const DISPLAY_FONT_FACE = "'Fredoka Variable', 'Segoe UI', system-ui, sans-serif";

let netTexture: THREE.CanvasTexture | undefined;
let ballTexture: THREE.CanvasTexture | undefined;
let antennaTexture: THREE.CanvasTexture | undefined;
let ledBoardTexture: THREE.CanvasTexture | undefined;

/** Square mesh cell, repeated across the net band. Created once and shared. */
export function getNetTexture(): THREE.CanvasTexture {
  if (netTexture) return netTexture;
  const [canvas, ctx] = createCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(20, 20, 24, 0.95)';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 64, 64);
  netTexture = new THREE.CanvasTexture(canvas);
  netTexture.wrapS = THREE.RepeatWrapping;
  netTexture.wrapT = THREE.RepeatWrapping;
  netTexture.repeat.set(100, 10);
  netTexture.anisotropy = 4;
  netTexture.colorSpace = THREE.SRGBColorSpace;
  return netTexture;
}

/** Classic three-color volleyball panels (high contrast against the court and the sky). */
export function getBallTexture(): THREE.CanvasTexture {
  if (ballTexture) return ballTexture;
  const [canvas, ctx] = createCanvas(256, 128);
  const colors = ['#ffd21f', '#1f5fd6', '#ffffff'];
  const stripe = 256 / 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colors[i % 3];
    ctx.fillRect(i * stripe, 0, stripe + 1, 128);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * stripe, 0);
    ctx.lineTo(i * stripe, 128);
    ctx.stroke();
  }
  ballTexture = new THREE.CanvasTexture(canvas);
  ballTexture.colorSpace = THREE.SRGBColorSpace;
  return ballTexture;
}

/** Red/white stripes for the antennas. */
export function getAntennaTexture(): THREE.CanvasTexture {
  if (antennaTexture) return antennaTexture;
  const [canvas, ctx] = createCanvas(8, 64);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#ffffff';
    ctx.fillRect(0, i * 8, 8, 8);
  }
  antennaTexture = new THREE.CanvasTexture(canvas);
  antennaTexture.colorSpace = THREE.SRGBColorSpace;
  return antennaTexture;
}

const LED_WIDTH = 1024;
const LED_HEIGHT = 64;
const LED_FONT = `600 40px ${DISPLAY_FONT_FACE}`;
/** Each message is a list of [text, colour] runs, spread evenly along the board. */
const LED_MESSAGES: ReadonlyArray<ReadonlyArray<readonly [string, string]>> = [
  [
    ['VOLLEY', '#ffffff'],
    ['IO', '#ffd23f'],
  ],
  [['SPIKE IT!', '#ff9a52']],
  [['2×2 · 3×3 · 4×4', '#8cc8ff']],
];

function drawLedBoard(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, LED_HEIGHT);
  gradient.addColorStop(0, '#262d68');
  gradient.addColorStop(1, '#141940');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LED_WIDTH, LED_HEIGHT);
  ctx.font = LED_FONT;
  ctx.textBaseline = 'middle';
  const segment = LED_WIDTH / LED_MESSAGES.length;
  LED_MESSAGES.forEach((runs, i) => {
    const total = runs.reduce((sum, [text]) => sum + ctx.measureText(text).width, 0);
    let x = segment * i + (segment - total) / 2;
    for (const [text, color] of runs) {
      ctx.fillStyle = color;
      ctx.fillText(text, x, LED_HEIGHT / 2 + 2);
      x += ctx.measureText(text).width;
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(segment * (i + 1), LED_HEIGHT / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Scrolling stadium board strip (16:1), repeated along the boards. Redrawn once the display font loads. */
export function getLedBoardTexture(): THREE.CanvasTexture {
  if (ledBoardTexture) return ledBoardTexture;
  const [canvas, ctx] = createCanvas(LED_WIDTH, LED_HEIGHT);
  drawLedBoard(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  ledBoardTexture = texture;
  void document.fonts?.load(LED_FONT).then(() => {
    drawLedBoard(ctx);
    texture.needsUpdate = true;
  });
  return texture;
}

const NAME_TAG_WIDTH = 640;
const NAME_TAG_HEIGHT = 96;
const NAME_TAG_OUTLINE = 14;
const NAME_TAG_FONT = `600 68px ${DISPLAY_FONT_FACE}`;
/** Width over height of every name tag, whatever the name. */
export const NAME_TAG_ASPECT = NAME_TAG_WIDTH / NAME_TAG_HEIGHT;

function drawNameTag(ctx: CanvasRenderingContext2D, name: string): void {
  ctx.clearRect(0, 0, NAME_TAG_WIDTH, NAME_TAG_HEIGHT);
  ctx.font = NAME_TAG_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = NAME_TAG_OUTLINE;
  ctx.strokeStyle = '#1d1626';
  ctx.fillStyle = '#ffffff';
  // Names too long for the tag are condensed to fit.
  const maxWidth = NAME_TAG_WIDTH - NAME_TAG_OUTLINE * 2;
  ctx.strokeText(name, NAME_TAG_WIDTH / 2, NAME_TAG_HEIGHT / 2, maxWidth);
  ctx.fillText(name, NAME_TAG_WIDTH / 2, NAME_TAG_HEIGHT / 2, maxWidth);
}

/** White outlined name on a clear background. One per player: the caller disposes it. */
export function createNameTagTexture(name: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(NAME_TAG_WIDTH, NAME_TAG_HEIGHT);
  drawNameTag(ctx, name);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  void document.fonts?.load(NAME_TAG_FONT).then(() => {
    drawNameTag(ctx, name);
    texture.needsUpdate = true;
  });
  return texture;
}
