import { Buttons } from '@volleyio/shared';

import { clamp } from '@/utils/math';

const MOUSE_SENSITIVITY = 0.0022;
const MIN_PITCH = -1.25;
const MAX_PITCH = 0.35;
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight']);
/** Keys that charge an action while held (released = the action fires). */
const HELD_KEYS: ReadonlyArray<readonly [string, number]> = [
  ['Space', Buttons.JumpHeld],
  ['KeyE', Buttons.SetHeld],
];

/**
 * Keyboard + mouse capture with pointer lock. Mouse-look updates yaw/pitch immediately; button
 * presses are latched so even a tap shorter than one 60Hz tick is seen: a click as a press, and a
 * held button as held for at least one tick (so a quick tap still charges and fires).
 */
export class InputController {
  yaw = 0;
  pitch = -0.3;
  private readonly keys = new Set<string>();
  private latchedButtons = 0;
  private primaryDown = false;
  private readonly lockListeners = new Set<(locked: boolean) => void>();

  constructor(private readonly element: HTMLElement) {
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousedown', this.onMouseDown);
    document.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('blur', this.onBlur);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  async requestLock(): Promise<void> {
    try {
      await this.element.requestPointerLock();
    } catch {
      // Browsers refuse a re-lock right after ESC; the user can simply click again.
    }
  }

  onLockChange(listener: (locked: boolean) => void): () => void {
    this.lockListeners.add(listener);
    return () => this.lockListeners.delete(listener);
  }

  /** -1..1 axes relative to the camera: x = strafe right, z = forward. */
  moveAxis(out: { x: number; z: number }): void {
    out.x = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    out.z = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
  }

  /** Held buttons plus every edge latched since the previous call. */
  consumeButtons(): number {
    let buttons = this.latchedButtons;
    this.latchedButtons = 0;
    for (const [key, button] of HELD_KEYS) {
      if (this.keys.has(key)) buttons |= button;
    }
    if (this.primaryDown) buttons |= Buttons.PrimaryHeld;
    for (const key of SPRINT_KEYS) {
      if (this.keys.has(key)) {
        buttons |= Buttons.Sprint;
        break;
      }
    }
    return buttons;
  }

  dispose(): void {
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousedown', this.onMouseDown);
    document.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('blur', this.onBlur);
    if (this.locked) document.exitPointerLock();
    this.lockListeners.clear();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.locked) return;
    if (event.code === 'Space' || SPRINT_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      for (const [key, button] of HELD_KEYS) {
        if (event.code === key) this.latchedButtons |= button;
      }
    }
    this.keys.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    if (!this.locked) return;
    if (event.button === 0) {
      this.primaryDown = true;
      this.latchedButtons |= Buttons.PrimaryPressed | Buttons.PrimaryHeld;
    } else if (event.button === 2) this.latchedButtons |= Buttons.SecondaryPressed;
  };

  private readonly onMouseUp = (event: MouseEvent): void => {
    if (event.button === 0) this.primaryDown = false;
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.locked) return;
    this.yaw -= event.movementX * MOUSE_SENSITIVITY;
    this.pitch = clamp(this.pitch - event.movementY * MOUSE_SENSITIVITY, MIN_PITCH, MAX_PITCH);
  };

  private readonly onContextMenu = (event: MouseEvent): void => {
    if (this.locked || this.element.contains(event.target as Node)) event.preventDefault();
  };

  private readonly onPointerLockChange = (): void => {
    if (!this.locked) this.releaseAll();
    const locked = this.locked;
    for (const listener of this.lockListeners) listener(locked);
  };

  private readonly onBlur = (): void => {
    this.releaseAll();
  };

  private releaseAll(): void {
    this.keys.clear();
    this.primaryDown = false;
  }
}
