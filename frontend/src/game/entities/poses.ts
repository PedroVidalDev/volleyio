import { DIVE_RECOVER_TIME, PlayerAction } from '@volleyio/shared';

import { clamp, lerp } from '@/utils/math';

import type { RenderPlayer } from '../runtime/types';

/**
 * Target joint angles (radians) for one frame. Limbs hang along -Y: rotation.x < 0 swings a
 * limb forward/up (−π = straight up), elbow.x < 0 bends the forearm forward. Left limbs are on +X.
 */
interface RigPose {
  hipsDrop: number;
  hipsPitch: number;
  torsoPitch: number;
  torsoTwist: number;
  headPitch: number;
  armLX: number;
  armLZ: number;
  elbowL: number;
  armRX: number;
  armRZ: number;
  elbowR: number;
  legLX: number;
  legLZ: number;
  legRX: number;
  legRZ: number;
  /** Joint response (1/s) this frame: snappy for swings, softer for locomotion. */
  response: number;
}

/** Per-rig animation memory (mutated by the rig every frame). */
interface RigMotion {
  runPhase: number;
  wasGrounded: boolean;
  /** Already swung/blocked during the current jump: arms come down instead of winding up again. */
  airSwingDone: boolean;
  /** The current ground swing is an overhand serve (latched when the action starts). */
  swingIsServe: boolean;
  lastAction: number;
  squash: number;
  squashVelocity: number;
  blinkTimer: number;
  blinkTime: number;
}

export function createPose(): RigPose {
  return {
    hipsDrop: 0,
    hipsPitch: 0,
    torsoPitch: 0,
    torsoTwist: 0,
    headPitch: 0,
    armLX: 0,
    armLZ: 0,
    elbowL: 0,
    armRX: 0,
    armRZ: 0,
    elbowR: 0,
    legLX: 0,
    legLZ: 0,
    legRX: 0,
    legRZ: 0,
    response: 18,
  };
}

export function createMotion(): RigMotion {
  return {
    runPhase: 0,
    wasGrounded: true,
    airSwingDone: false,
    swingIsServe: false,
    lastAction: PlayerAction.None,
    squash: 0,
    squashVelocity: 0,
    blinkTimer: 1 + Math.random() * 3,
    blinkTime: 0,
  };
}

/** The squash spring is integrated explicitly: long frames (tab switch) must not blow it up. */
const MAX_SPRING_DT = 1 / 30;
/** The hit lands in the first ticks of the action: the arm must already be up there by then. */
const WHIP_TIME = 0.05;
/** The hit window lasts longer than the whip: keep the arm up a moment for late contacts. */
const CONTACT_HOLD_TIME = 0.1;
const FOLLOW_TIME = 0.22;
const WINDUP = { armRX: -3.45, elbowR: -1.9, armLX: -2.6, elbowL: -0.25, torsoPitch: -0.18, torsoTwist: 0.32 };
/** Arm fully extended high and slightly in front of the head: where the ball is met. */
const CONTACT = { armRX: -2.7, armRZ: -0.38, torsoPitch: 0.12, torsoTwist: -0.12 };
const FINISH = { armRX: -0.15, elbowR: -0.35, torsoPitch: 0.45, torsoTwist: -0.4 };

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Computes this frame's target pose from the player's render state and the rig's memory. */
export function computePose(p: RenderPlayer, m: RigMotion, out: RigPose): void {
  locomotion(p, m, out);
  if (!p.grounded && p.action === PlayerAction.None) airborne(m, out);

  switch (p.action) {
    case PlayerAction.Spike:
      overheadSwing(p.actionTime, out, true);
      break;
    case PlayerAction.Bump:
      if (m.swingIsServe) overheadSwing(p.actionTime, out, false);
      else bump(p.actionTime, out);
      break;
    case PlayerAction.Block:
      block(out);
      break;
    case PlayerAction.Dive:
      dive(out, 1);
      break;
    case PlayerAction.Recover:
      dive(out, 1 - clamp(p.actionTime / DIVE_RECOVER_TIME, 0, 1));
      break;
    default:
      if (p.grounded && p.serving) serveReady(p, out);
      else if (p.grounded && p.exhausted) exhausted(out);
  }
}

function locomotion(p: RenderPlayer, m: RigMotion, out: RigPose): void {
  const stride = clamp(p.speed / 7, 0, 1);
  const swing = Math.sin(m.runPhase);
  const bounce = Math.abs(Math.cos(m.runPhase));
  out.response = 16;
  out.hipsDrop = -0.05 + stride * (bounce * 0.07 - 0.02);
  out.hipsPitch = 0;
  out.torsoPitch = 0.1 + stride * 0.16;
  out.torsoTwist = -swing * 0.18 * stride;
  out.headPitch = -0.06 - stride * 0.1;
  // Volleyball ready stance when still, pumping arms when running.
  out.armLX = lerp(-0.4, swing * 0.9, stride);
  out.armRX = lerp(-0.4, -swing * 0.9, stride);
  out.armLZ = 0.14;
  out.armRZ = -0.14;
  out.elbowL = lerp(-0.6, -1.25, stride);
  out.elbowR = out.elbowL;
  out.legLX = -swing * 0.9 * stride;
  out.legRX = swing * 0.9 * stride;
  out.legLZ = 0.07 * (1 - stride);
  out.legRZ = -0.07 * (1 - stride);
}

function airborne(m: RigMotion, out: RigPose): void {
  out.response = 22;
  if (!m.airSwingDone) {
    // Spike approach: hitting arm cocked behind the head, off-arm pointing at the ball, back arched.
    out.armRX = WINDUP.armRX;
    out.elbowR = WINDUP.elbowR;
    out.armRZ = -0.15;
    out.armLX = WINDUP.armLX;
    out.elbowL = WINDUP.elbowL;
    out.armLZ = 0.15;
    out.torsoPitch = WINDUP.torsoPitch;
    out.torsoTwist = WINDUP.torsoTwist;
    out.headPitch = -0.2;
    out.legLX = 0.45;
    out.legRX = 0.15;
    return;
  }
  // Coming down after the swing: arms out for balance, legs reaching for the floor.
  out.armLX = -0.9;
  out.armRX = -0.9;
  out.armLZ = 0.65;
  out.armRZ = -0.65;
  out.elbowL = -0.3;
  out.elbowR = -0.3;
  out.torsoPitch = 0.12;
  out.legLX = -0.25;
  out.legRX = 0.1;
}

/**
 * Spike (in the air) or overhand serve (on the ground): cocked arm whips up to full extension
 * for the contact, then follows through down across the body with a torso crunch.
 */
function overheadSwing(t: number, out: RigPose, inAir: boolean): void {
  out.elbowL = -0.3;
  out.armLZ = 0.55;
  if (t < WHIP_TIME) {
    const e = easeOutCubic(t / WHIP_TIME);
    out.response = 90;
    out.armRX = lerp(WINDUP.armRX, CONTACT.armRX, e);
    out.elbowR = lerp(WINDUP.elbowR, 0, e);
    out.armRZ = lerp(-0.15, CONTACT.armRZ, e);
    out.armLX = lerp(WINDUP.armLX, -1.2, e);
    out.torsoPitch = lerp(WINDUP.torsoPitch, CONTACT.torsoPitch, e);
    out.torsoTwist = lerp(WINDUP.torsoTwist, CONTACT.torsoTwist, e);
    out.headPitch = -0.2;
  } else {
    const f = easeOutCubic(clamp((t - CONTACT_HOLD_TIME) / FOLLOW_TIME, 0, 1));
    out.response = 45;
    out.armRX = lerp(CONTACT.armRX, FINISH.armRX, f);
    out.elbowR = lerp(0, FINISH.elbowR, f);
    out.armRZ = lerp(CONTACT.armRZ, -0.1, f);
    out.armLX = lerp(-1.2, -0.4, f);
    out.torsoPitch = lerp(CONTACT.torsoPitch, FINISH.torsoPitch, f);
    out.torsoTwist = lerp(CONTACT.torsoTwist, FINISH.torsoTwist, f);
    out.headPitch = lerp(-0.2, 0.15, f);
  }
  out.legLX = -0.3;
  out.legRX = inAir ? -0.05 : 0.3;
}

/** Forearm pass: arms joined in a platform, knees bent, a small lift through the ball. */
function bump(t: number, out: RigPose): void {
  const lift = t > 0.04 && t < 0.22 ? Math.sin((Math.PI * (t - 0.04)) / 0.18) * 0.3 : 0;
  out.response = 30;
  out.armLX = -0.95 - lift;
  out.armRX = -0.95 - lift;
  out.armLZ = -0.3;
  out.armRZ = 0.3;
  out.elbowL = 0;
  out.elbowR = 0;
  out.torsoPitch = 0.34;
  out.torsoTwist = 0;
  out.hipsDrop = -0.14;
  out.headPitch = -0.25;
  out.legLX = -0.25;
  out.legRX = 0.25;
  out.legLZ = 0.16;
  out.legRZ = -0.16;
}

function block(out: RigPose): void {
  out.response = 35;
  out.armLX = -3.02;
  out.armRX = -3.02;
  out.armLZ = 0.22;
  out.armRZ = -0.22;
  out.elbowL = 0;
  out.elbowR = 0;
  out.torsoPitch = 0.04;
  out.torsoTwist = 0;
  out.headPitch = -0.15;
  out.legLX = 0.12;
  out.legRX = 0.12;
  out.legLZ = 0.04;
  out.legRZ = -0.04;
}

/** Full-length dive (amount 1) blending back to standing while recovering. */
function dive(out: RigPose, amount: number): void {
  out.response = 22;
  out.hipsPitch = 1.35 * amount;
  out.hipsDrop = lerp(out.hipsDrop, -0.5, amount);
  out.torsoPitch = lerp(out.torsoPitch, 0.08, amount);
  out.headPitch = lerp(out.headPitch, -0.95, amount);
  out.armLX = lerp(-0.5, -2.95, amount);
  out.armRX = lerp(-0.5, -2.95, amount);
  out.armLZ = 0.12;
  out.armRZ = -0.12;
  out.elbowL = -0.1;
  out.elbowR = -0.1;
  out.legLX = 0.28 * amount;
  out.legRX = 0.12 * amount;
}

function serveReady(p: RenderPlayer, out: RigPose): void {
  out.response = 14;
  out.legLX = -0.25;
  out.legRX = 0.2;
  if (p.holdingBall) {
    // Ball resting on the left hand, hitting arm drawn back.
    out.armLX = -0.9;
    out.elbowL = -0.7;
    out.armLZ = 0.05;
    out.armRX = 0.45;
    out.elbowR = -0.45;
    out.torsoTwist = 0.2;
    return;
  }
  // Ball tossed: toss arm follows it up, hitting arm cocked for the overhand serve.
  out.armLX = -2.7;
  out.elbowL = -0.2;
  out.armRX = WINDUP.armRX + 0.15;
  out.elbowR = WINDUP.elbowR;
  out.torsoPitch = -0.15;
  out.torsoTwist = 0.3;
  out.headPitch = -0.35;
}

function exhausted(out: RigPose): void {
  out.response = 8;
  out.torsoPitch = 0.55;
  out.hipsDrop = -0.08;
  out.headPitch = 0.3;
  out.armLX = -0.3;
  out.armRX = -0.3;
  out.elbowL = -0.25;
  out.elbowR = -0.25;
}

/** Updates rig memory from state transitions: jump/land squash & stretch, swing latching, blinks. */
export function updateMotion(p: RenderPlayer, m: RigMotion, dt: number): void {
  if (m.wasGrounded && !p.grounded) {
    m.squashVelocity += 3.2; // takeoff stretch
    m.airSwingDone = false;
  } else if (!m.wasGrounded && p.grounded) {
    m.squashVelocity -= 3.6; // landing squash
    m.airSwingDone = false;
  }
  m.wasGrounded = p.grounded;

  if (p.action !== m.lastAction) {
    if (!p.grounded && (p.action === PlayerAction.Spike || p.action === PlayerAction.Block)) m.airSwingDone = true;
    if (p.action === PlayerAction.Bump) m.swingIsServe = p.serving;
    m.lastAction = p.action;
  }

  // Damped spring for squash & stretch.
  const springDt = Math.min(dt, MAX_SPRING_DT);
  const acceleration = -170 * m.squash - 13 * m.squashVelocity;
  m.squashVelocity += acceleration * springDt;
  m.squash = clamp(m.squash + m.squashVelocity * springDt, -0.35, 0.35);

  m.runPhase += p.speed * dt * 2.4;
  m.blinkTimer -= dt;
  if (m.blinkTimer <= 0) {
    m.blinkTime = 0.13;
    m.blinkTimer = 2 + Math.random() * 3.5;
  }
  m.blinkTime = Math.max(0, m.blinkTime - dt);
}
