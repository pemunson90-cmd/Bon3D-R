import { approach, type V3 } from './math';

export type DiveMode = 'hold-to-rise' | 'tap-to-float';

/** Water elevations in world coordinates. Keep one stable ID per connected footprint. */
export interface DiveVolume {
  readonly id: string;
  readonly surfaceY: number;
  readonly bottomY: number;
}

export interface DiveAdapter {
  /** Look up the horizontal footprint. The motor checks depth and body clearance. */
  volumeAt(x: number, z: number): DiveVolume | null | undefined;
  modeForEntry(): DiveMode;
}

export interface DiveState {
  readonly volumeId: string;
  readonly mode: DiveMode;
  readonly ballastAttached: boolean;
}

export class DiveMotor {
  private active: DiveState | null = null;
  private waitForDryJumpRelease = false;
  get state(): DiveState | null { return this.active; }

  reset() {
    this.exit(true);
  }

  exit(jumpHeld: boolean) {
    if (this.active) this.waitForDryJumpRelease = jumpHeld;
    this.active = null;
  }

  suppressDryJump(jumpHeld: boolean, acceptsInput: boolean): boolean {
    if (acceptsInput && !jumpHeld) this.waitForDryJumpRelease = false;
    return this.waitForDryJumpRelease;
  }

  updateVolume(adapter: DiveAdapter | undefined, pos: V3, radius: number, allowEntry: boolean,
    jumpHeld: boolean): DiveVolume | undefined {
    const volume = adapter?.volumeAt(pos.x, pos.z);
    if (!adapter || !volume || volume.surfaceY <= volume.bottomY
      || pos.y < volume.bottomY || pos.y - radius >= volume.surfaceY) {
      this.exit(jumpHeld);
      return;
    }
    if (this.active?.volumeId === volume.id) return volume;
    this.exit(jumpHeld);
    if (!allowEntry || pos.y > volume.surfaceY) return;
    this.active = { volumeId: volume.id, mode: adapter.modeForEntry(), ballastAttached: true };
    return volume;
  }

  verticalSpeed(speed: number, jump: boolean, jumpHeld: boolean, dt: number): number {
    const active = this.active;
    if (!active) return speed;
    if (active.mode === 'tap-to-float') {
      const attached = active.ballastAttached && !jump;
      if (attached !== active.ballastAttached) this.active = { ...active, ballastAttached: attached };
      if (!attached) return approach(speed, 1.65, 8 * dt);
    } else if (jumpHeld) {
      return approach(speed, 2.6, 12 * dt);
    }
    // Ballast arrests upward motion on release, then settles toward the floor.
    return approach(Math.min(speed, 0), -1.5, 9 * dt);
  }
}

/** Bound swimming before collision, leaving authored banks free to lift the player onto a dry exit. */
export function boundDiveDepth(volume: DiveVolume, previousY: number, pos: V3, vel: V3, radius: number): boolean {
  const floor = volume.bottomY + radius;
  const ceiling = Math.max(previousY, floor, volume.surfaceY);
  if (pos.y > ceiling) {
    pos.y = ceiling;
    vel.y = Math.min(vel.y, 0);
  }
  if (pos.y > floor) return false;
  pos.y = floor;
  if (vel.y > 0) return false;
  vel.y = 0;
  return true;
}
