import { Buttons } from '@volleyio/shared';

import { clamp } from '@/utils/math';

const MOUSE_SENSITIVITY = 0.0022;
const MIN_PITCH = -1.25;
const MAX_PITCH = 0.35;
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight']);

/**
 * Keyboard + mouse capture with pointer lock. Mouse-look updates yaw/pitch immediately; button
 * presses are latched as edges so even a click shorter than one 60Hz tick is never lost.
 */
export class InputController {
  yaw = 0;
  pitch = -0.3;
  private readonly keys = new Set<string>();
  private latchedButtons = 0;
  private readonly lockListeners = new Set<(locked: boolean) => void>();

  constructor(private readonly element: HTMLElement) {
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousedown', this.onMouseDown);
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
    if (this.keys.has('Space')) buttons |= Buttons.JumpHeld;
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
    if (event.code === 'Space' && !event.repeat) this.latchedButtons |= Buttons.JumpPressed;
    this.keys.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    if (!this.locked) return;
    if (event.button === 0) this.latchedButtons |= Buttons.PrimaryPressed;
    else if (event.button === 2) this.latchedButtons |= Buttons.SecondaryPressed;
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
    if (!this.locked) this.keys.clear();
    const locked = this.locked;
    for (const listener of this.lockListeners) listener(locked);
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
  };
}
