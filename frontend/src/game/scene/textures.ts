import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas not supported');
  return [canvas, context];
}

let netTexture: THREE.CanvasTexture | undefined;
let ballTexture: THREE.CanvasTexture | undefined;
let antennaTexture: THREE.CanvasTexture | undefined;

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
