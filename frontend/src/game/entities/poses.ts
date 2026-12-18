import { DIVE_RECOVER_TIME, PlayerAction, SPRINT_SPEED, WALK_SPEED } from '@volleyio/shared';

import { clamp, lerp } from '@/utils/math';

import type { RenderPlayer } from '../runtime/types';

/**
 * Target joint angles (radians) for one frame. Limbs hang along -Y: rotation.x < 0 swings a
 * limb forward/up (−π = straight up), elbow.x < 0 bends the forearm forward. Left limbs are on +X.
 */
interface RigPose {
  hipsDrop: number;
  /** Cosmetic hop (meters) of the whole body, on top of the simulated height. */
  hop: number;
  hipsPitch: number;
  torsoPitch: number;
  torsoTwist: number;
  /** Sideways lean of the upper body (into lateral movement). */
  torsoRoll: number;
  headPitch: number;
  /** Head turning side to side (a disappointed head shake). */
  headYaw: number;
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
  /** Knee flexion (positive = shin swings back). The rig adds IK flexion on top for crouching. */
  kneeL: number;
  kneeR: number;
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
  /** Seconds alive (idle breathing). */
  time: number;
  /** Smoothed local-frame velocity (forward / toward the rig's left) and its acceleration lean. */
  forward: number;
  lateral: number;
  leanForward: number;
  leanSide: number;
  /** Personal offset of the celebration hops, so a team does not jump in lockstep. */
  cheerBeat: number;
  /** Which disappointed pose this kid strikes (slumped, or hands on the knees). */
  sulkStyle: number;
}

/** How a rig reacts to the last point: its team scored (cheer) or conceded it (sulk). */
export const Reaction = { None: 0, Cheer: 1, Sulk: 2 } as const;
export type Reaction = (typeof Reaction)[keyof typeof Reaction];

export function createPose(): RigPose {
  return {
    hipsDrop: 0,
    hop: 0,
    hipsPitch: 0,
    torsoPitch: 0,
    torsoTwist: 0,
    torsoRoll: 0,
    headPitch: 0,
    headYaw: 0,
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
    kneeL: 0,
    kneeR: 0,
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
    time: Math.random() * 10,
    forward: 0,
    lateral: 0,
    leanForward: 0,
    leanSide: 0,
    cheerBeat: Math.random() * Math.PI * 2,
    sulkStyle: Math.random() < 0.5 ? 0 : 1,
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
/** Overhead set: seconds to push from hands-at-the-forehead to arms extended. */
const SET_PUSH_TIME = 0.15;

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Cheer hops per second (radians of the hop cycle). */
const CHEER_BEAT = 9;
/** Seconds the disappointed head shake lasts. */
const HEAD_SHAKE_TIME = 1.2;

/**
 * Computes this frame's target pose from the player's render state and the rig's memory, and
 * the reaction to the last point (`reactionTime` seconds after it showed) when standing idle.
 */
export function computePose(
  p: RenderPlayer,
  m: RigMotion,
  out: RigPose,
  reaction: Reaction = Reaction.None,
  reactionTime = 0,
): void {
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
    case PlayerAction.Set:
      setPass(p.actionTime, out);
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
      else if (p.grounded && reaction === Reaction.Cheer) cheer(p, m, reactionTime, out);
      else if (p.grounded && reaction === Reaction.Sulk) sulk(m, reactionTime, out);
      else if (p.grounded && p.exhausted) exhausted(out);
  }
}

/**
 * Ground movement, blended by direction relative to the facing: a run cycle forward (reversed
 * when backpedaling) and a volleyball side shuffle for lateral steps. Knees flex in the swing
 * phase, the hips bob at each footfall, the arms counter-swing, and the body leans into the
 * movement and into accelerations. Standing still is a breathing ready stance.
 */
function locomotion(p: RenderPlayer, m: RigMotion, out: RigPose): void {
  const speed = p.speed;
  const stride = clamp(speed / WALK_SPEED, 0, 1);
  const sprint = clamp((speed - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED), 0, 1);
  const moving = speed > 0.3;
  const dirForward = moving ? m.forward / speed : 0;
  const dirSide = moving ? m.lateral / speed : 0;
  const runWeight = stride * dirForward * dirForward;
  const shuffleWeight = stride * dirSide * dirSide;
  const back = dirForward < 0 ? -1 : 1;

  const phase = m.runPhase;
  const swing = Math.sin(phase);
  const lift = Math.cos(phase);
  const breath = Math.sin(m.time * 2.2);

  out.response = 18 + 10 * stride;
  out.hop = 0;
  out.headYaw = 0;
  out.hipsPitch = 0;
  // Footfalls (|lift| = 0) are the low points of the bob. The legs are short, so a few
  // centimeters of drop already bend the knees a lot (IK): the ready crouch fades while running.
  const stance = 1 - runWeight - shuffleWeight * 0.5;
  out.hipsDrop =
    -0.05 * stance +
    breath * 0.006 -
    runWeight * (0.012 + 0.025 * (1 - Math.abs(lift))) -
    shuffleWeight * (0.02 + 0.03 * (1 - Math.abs(lift)));

  // Legs: thighs swing (reversed when backpedaling), knees fold during the swing phase.
  const thighAmp = (0.65 + 0.3 * sprint) * runWeight * back;
  const kneeAmp = (0.95 + 0.55 * sprint) * runWeight;
  out.legLX = -swing * thighAmp;
  out.legRX = swing * thighAmp;
  out.kneeL = kneeAmp * Math.max(0, lift) ** 1.3;
  out.kneeR = kneeAmp * Math.max(0, -lift) ** 1.3;
  // Shuffle: the legs open and close sideways together, knees alternating a small hop.
  const open = 0.08 * (1 - stride) + 0.1 * shuffleWeight;
  const sideStep = 0.32 * shuffleWeight * swing * Math.sign(dirSide || 1);
  out.legLZ = open + sideStep;
  out.legRZ = -open + sideStep;
  out.kneeL += shuffleWeight * 0.35 * Math.max(0, lift);
  out.kneeR += shuffleWeight * 0.35 * Math.max(0, -lift);

  // Upper body: lean into the run (and into accelerations), roll into side steps, counter-twist.
  out.torsoPitch =
    0.1 + breath * 0.015 + runWeight * (back > 0 ? 0.16 + 0.14 * sprint : 0.04) + shuffleWeight * 0.12 + m.leanForward;
  out.torsoRoll = -dirSide * stride * 0.16 - m.leanSide;
  out.torsoTwist = -swing * 0.22 * runWeight;
  out.headPitch = -0.06 - out.torsoPitch * 0.55;

  // Arms: ready position when still or shuffling, pumping opposite the legs when running.
  const armSwing = (0.75 + 0.35 * sprint) * runWeight * back;
  const ready = -0.45 - 0.15 * shuffleWeight;
  out.armLX = ready * (1 - runWeight) + swing * armSwing + breath * 0.03;
  out.armRX = ready * (1 - runWeight) - swing * armSwing + breath * 0.03;
  out.armLZ = 0.14 + shuffleWeight * 0.12;
  out.armRZ = -0.14 - shuffleWeight * 0.12;
  out.elbowL = -0.7 - 0.6 * runWeight - 0.3 * sprint;
  out.elbowR = out.elbowL;
}

function airborne(m: RigMotion, out: RigPose): void {
  out.response = 22;
  out.hipsDrop = 0;
  out.torsoRoll = 0;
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
    out.legLX = 0.35;
    out.legRX = -0.1;
    out.kneeL = 1.1;
    out.kneeR = 0.5;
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
  out.kneeL = 0.35;
  out.kneeR = 0.2;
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
  out.torsoRoll = 0;
  out.legLX = -0.3;
  out.legRX = inAir ? -0.05 : 0.3;
  out.kneeL = inAir ? 0.6 : 0.15;
  out.kneeR = inAir ? 0.9 : 0.25;
  if (inAir) out.hipsDrop = 0;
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
  out.kneeL = 0.2;
  out.kneeR = 0.2;
  out.torsoRoll = 0;
}

/** Overhead set: hands at the forehead, then elbows and knees extend through the ball. */
function setPass(t: number, out: RigPose): void {
  const push = easeOutCubic(clamp(t / SET_PUSH_TIME, 0, 1));
  out.response = 35;
  out.armLX = lerp(-2.45, -2.95, push);
  out.armRX = out.armLX;
  out.armLZ = 0.35;
  out.armRZ = -0.35;
  out.elbowL = lerp(-1.35, -0.2, push);
  out.elbowR = out.elbowL;
  out.torsoPitch = -0.08;
  out.torsoTwist = 0;
  out.torsoRoll = 0;
  out.headPitch = -0.45;
  out.hipsDrop = lerp(-0.12, 0, push);
  out.legLX = -0.15;
  out.legRX = 0.15;
  out.kneeL = lerp(0.45, 0.1, push);
  out.kneeR = out.kneeL;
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
  out.kneeL = 0.25;
  out.kneeR = 0.25;
  out.hipsDrop = 0;
  out.torsoRoll = 0;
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
  out.kneeL = 0.5 * amount;
  out.kneeR = 0.2 * amount;
  out.torsoRoll *= 1 - amount;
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

/** Point won: fists pumping over the head, hopping on the spot (arms only while walking). */
function cheer(p: RenderPlayer, m: RigMotion, t: number, out: RigPose): void {
  const beat = t * CHEER_BEAT + m.cheerBeat;
  const pump = Math.sin(beat);
  out.response = 24;
  out.armLX = -2.7 + pump * 0.22;
  out.armRX = out.armLX;
  out.armLZ = 0.55;
  out.armRZ = -0.55;
  out.elbowL = -0.35 - 0.3 * Math.max(0, -pump);
  out.elbowR = out.elbowL;
  out.torsoPitch = -0.12;
  out.torsoTwist = 0;
  out.torsoRoll = Math.sin(beat * 0.5) * 0.1;
  out.headPitch = -0.3;
  if (p.speed > 0.5) return;
  // Up on the high half of the cycle, feet tucked under while in the air.
  const air = Math.max(0, pump);
  out.hop = air * 0.16;
  out.hipsDrop = -0.06 * (1 - air);
  out.kneeL = 0.15 + air * 0.6;
  out.kneeR = out.kneeL;
  out.legLX = -0.1 * air;
  out.legRX = out.legLX;
}

/** Point lost: shoulders down and a head shake, either slumped or bent over with hands on the knees. */
function sulk(m: RigMotion, t: number, out: RigPose): void {
  out.response = 7;
  const shake = Math.max(0, 1 - t / HEAD_SHAKE_TIME);
  out.headYaw = Math.sin(t * 11) * 0.38 * shake;
  out.torsoTwist = 0;
  out.torsoRoll = 0;
  if (m.sulkStyle === 0) {
    out.torsoPitch = 0.36;
    out.headPitch = 0.45;
    out.hipsDrop = -0.03;
    out.armLX = 0.06;
    out.armRX = 0.06;
    out.armLZ = 0.06;
    out.armRZ = -0.06;
    out.elbowL = -0.08;
    out.elbowR = -0.08;
    return;
  }
  out.torsoPitch = 0.72;
  out.headPitch = -0.3;
  out.hipsDrop = -0.12;
  out.armLX = -0.8;
  out.armRX = -0.8;
  out.armLZ = 0.06;
  out.armRZ = -0.06;
  out.elbowL = -0.15;
  out.elbowR = -0.15;
  out.legLZ = 0.14;
  out.legRZ = -0.14;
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

  // Cadence rises with speed (short chibi legs take quick steps).
  if (p.speed > 0.2) m.runPhase += (5 + p.speed * 1.45) * dt;
  m.time += dt;
  const sinYaw = Math.sin(p.yaw);
  const cosYaw = Math.cos(p.yaw);
  const forward = p.vx * sinYaw + p.vz * cosYaw;
  const lateral = p.vx * cosYaw - p.vz * sinYaw;
  if (dt > 0) {
    const springDtLean = Math.min(dt, MAX_SPRING_DT);
    // Leaning into acceleration (and back when braking), eased so it reads as weight shift.
    const leanForwardTarget = clamp(((forward - m.forward) / springDtLean) * 0.012, -0.22, 0.25);
    const leanSideTarget = clamp(((lateral - m.lateral) / springDtLean) * 0.01, -0.18, 0.18);
    const k = 1 - Math.exp(-8 * dt);
    m.leanForward += (leanForwardTarget - m.leanForward) * k;
    m.leanSide += (leanSideTarget - m.leanSide) * k;
  }
  m.forward = forward;
  m.lateral = lateral;
  m.blinkTimer -= dt;
  if (m.blinkTimer <= 0) {
    m.blinkTime = 0.13;
    m.blinkTimer = 2 + Math.random() * 3.5;
  }
  m.blinkTime = Math.max(0, m.blinkTime - dt);
}
