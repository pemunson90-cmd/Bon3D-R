// Opt-in adapter. Outdoor simulation, checkpoints, combat and movement stay in Game.
import { Game } from './game';
import { KV, SaveData, loadSave } from './save';
import { SimInput } from './player';
import { V3 } from './math';
import { zoneAt, ZONE_NAMES } from './level';
import { InteriorDef, RoomId, RoomPoint, buildInteriors, PUB_BELLS } from '../data/interiors';

type InteriorSave = SaveData & { b2Interior?: { version: 1; roomId: RoomId } };
interface Transition { t: number; moved: boolean; room: InteriorDef | null; destination: RoomPoint }

export class InteriorGame extends Game {
  readonly rooms = buildInteriors();
  room: InteriorDef | null = null;
  transition: Transition | null = null;
  bellCount = 0;
  private doorCool = 0;

  constructor(kv?: KV) { super(kv); }

  private outdoors() {
    this.room = null; this.cols = this.level.colliders; this.transition = null;
    this.bellCount = 0; this.doorCool = 0; this.prompt = null;
    this.emit({ t: 'interior_fade', a: 0 });
  }
  override newGame() { this.outdoors(); super.newGame(); }
  override continueGame(): boolean {
    const d = loadSave(this.kv).data as InteriorSave | null;
    this.outdoors();
    if (!super.continueGame()) return false;
    const extra = d?.b2Interior;
    const room = extra?.version === 1 ? this.rooms.find(r => r.id === extra.roomId) : null;
    if (room) this.arriveRoom(room, room.spawn, false);
    return true;
  }
  override serialize(): InteriorSave {
    const d: InteriorSave = super.serialize();
    if (this.room) d.b2Interior = { version: 1, roomId: this.room.id };
    return d;
  }
  override respawn() {
    const wasInside = !!this.room || !!this.transition;
    this.outdoors();
    super.respawn();
    if (wasInside) {
      this.zone = zoneAt(this.player.pos, 'arena');
      this.bannerZone = '';
      this.save();
      this.toast('Back at your outdoor checkpoint. Room rewards kept.');
    }
  }
  override objective(): string {
    if (!this.room) return super.objective();
    if (this.flags.has(this.room.reward)) return `${this.room.rewardName} earned. Both doors are open. ${this.room.id === 'stiff-upper-lip' ? 'The counter refills your ribs.' : 'The linen chute leads to Pub Lane.'}`;
    return this.room.id === 'stiff-upper-lip'
      ? `The Long Pour: Rev Roll through three bells in order (${this.bellCount}/3), then claim the House Tab at the counter.`
      : 'Take the left ramp, stand and jump to the raised attic shelf. Follow the bridge to the Latchkey. Front door always open.';
  }
  private near(pos: V3, range = 1.8): boolean {
    const p = this.player;
    return Math.abs(p.pos.y - p.r - pos.y) < 0.65 && Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < range;
  }
  private begin(room: InteriorDef | null, destination: RoomPoint) {
    if (this.transition || this.doorCool > 0 || this.deadT > 0) return;
    this.transition = { t: 0, moved: false, room, destination };
    this.prompt = null;
    this.player.resetTransient();
    this.emit({ t: 'interior_fade', a: 1 });
    this.sfx('gate_open');
  }
  private arriveRoom(room: InteriorDef | null, destination: RoomPoint, persist = true) {
    this.room = room; this.cols = room ? room.colliders : this.level.colliders;
    this.bellCount = 0; this.doorCool = 0.55;
    const p = this.player;
    p.resetTransient();
    p.teleport(destination.pos.x, destination.pos.y + p.r + 0.08, destination.pos.z, destination.yaw);
    this.zone = room ? 'town' : zoneAt(p.pos, 'town');
    this.bannerZone = this.zone;
    this.emit({ t: 'interior_arrive' });
    this.emit({ t: 'zone', text: room ? `${room.name} / ${room.subtitle}` : ZONE_NAMES[this.zone] });
    if (persist) this.save();
  }

  override step(dt: number, inp: SimInput) {
    this.doorCool = Math.max(0, this.doorCool - dt);
    if (this.transition) {
      const t = this.transition; t.t += dt;
      // Freeze input through the black screen; only the midpoint changes scene and save location.
      if (!t.moved && t.t >= 0.56) { t.moved = true; this.arriveRoom(t.room, t.destination); }
      if (t.t >= 0.72) this.emit({ t: 'interior_fade', a: 0 });
      if (t.t >= 1.3) { this.transition = null; this.doorCool = 0.25; }
      return;
    }
    if (!this.room) {
      const door = this.mode === 'play' && !this.activeBoss() && this.deadT <= 0
        ? this.rooms.find(r => this.near(r.entrance.pos, 1.75)) : undefined;
      super.step(dt, door ? { ...inp, interact: false } : inp);
      if (door && this.mode === 'play' && !this.activeBoss() && this.deadT <= 0 && this.near(door.entrance.pos, 1.75)) {
        this.prompt = { kind: 'door', label: `Enter ${door.name}` };
        if (inp.interact && this.player.grounded) this.begin(door, door.spawn);
      }
      return;
    }
    // Existing dialogue handling can settle against the selected room colliders.
    if (this.mode !== 'play') { super.step(dt, inp); return; }
    this.time += dt; this.playTime += dt;
    const p = this.player;
    if (this.deadT > 0) {
      this.deadT -= dt;
      if (this.deadT <= 0) this.respawn();
      return;
    }
    if (inp.form && this.bones.has('legs')) {
      const next = p.form === 'torso' ? 'upright' : 'torso';
      if (p.setForm(next, this.cols)) this.sfx(next === 'torso' ? 'collapse' : 'assemble');
      else { this.sfx('deny'); this.toast('No room to stand under this beam.'); }
    }
    // No combat targets in either room. Keep the existing motor, attack pose and cooldown.
    p.step(dt, inp, this.cols, id => this.sfx(id));
    // Heart On still answers its button here. These rooms contain no pullable objects.
    if (inp.ability && p.caps.has('heart') && p.heartCd <= 0) {
      p.heartCd = 1.2; this.sfx('heart'); this.emit({ t: 'rumble', a: 0.35 });
    }
    if (p.pos.y < -14) { this.sfx('fall'); this.respawn(); return; }
    if (this.room.id === 'stiff-upper-lip' && !this.flags.has(this.room.reward)) {
      const i = PUB_BELLS.findIndex(b => Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < 0.95 && Math.abs(p.pos.y - b.y) < 0.65);
      if (i >= 0 && p.isRamming()) {
        if (i === 0 && this.bellCount > 1) this.bellCount = 0;
        if (i === this.bellCount) {
          this.bellCount++; this.sfx('gong');
          this.toast(this.bellCount === 3 ? 'Three bells! Claim your House Tab at the counter.' : `Bell ${this.bellCount}/3`);
        }
      }
      // A run ends when you leave the lane before the third bell.
      if (this.bellCount > 0 && this.bellCount < 3 && (Math.abs(p.pos.x) > 2 || p.pos.z > 3 || !p.isRamming())) {
        this.bellCount = 0; this.toast('Run reset. Line up at START and release a full Rev Roll.');
      }
    }
    this.roomInteract(inp);
  }

  private roomInteract(inp: SimInput) {
    const room = this.room!;
    this.prompt = null;
    let act: (() => void) | null = null;
    const offer = (pos: V3, label: string, kind: string, fn: () => void) => {
      if (!act && this.near(pos)) { this.prompt = { label, kind }; act = fn; }
    };
    for (const d of room.doors) offer(d.pos, d.rewardRequired && !this.flags.has(room.reward) ? `Locked: earn ${room.rewardName}` : d.label, 'door', () => {
      if (d.rewardRequired && !this.flags.has(room.reward)) { this.sfx('deny'); this.toast(`Earn the ${room.rewardName} here to open this shortcut.`); }
      else this.begin(null, d.destination);
    });
    offer(room.guide, `Talk to ${room.guideName}`, 'talk', () => this.say(
      (this.flags.has(room.reward) ? [`${room.rewardName} earned. The shortcut is yours. ${room.id === 'stiff-upper-lip' ? 'Your tab includes rib refills at the counter.' : 'The front door still works too.'}`] : room.instructions)
        .map(text => ({ who: room.guideName, text })),
    ));
    const owned = this.flags.has(room.reward);
    offer(room.rewardPoint, owned ? (room.id === 'stiff-upper-lip' ? 'House Tab: refill ribs' : 'Latchkey already claimed') : `Claim ${room.rewardName}`, owned ? 'use' : 'reward', () => {
      if (!owned && room.id === 'stiff-upper-lip' && this.bellCount !== 3) { this.sfx('deny'); this.toast('First Rev Roll through all three bells in one run. Talk to Tapster for the rules.'); return; }
      if (!owned) {
        this.flags.add(room.reward); this.sfx('acquire'); this.emit({ t: 'acquire', id: room.reward });
        const saved = this.save();
        this.toast(`${room.rewardName} earned. Shortcut open.${saved ? ' Saved.' : ''}`);
      } else this.sfx('ui_ok');
      if (room.id === 'stiff-upper-lip') { this.player.health = this.player.maxHealth; if (owned) this.toast('Ribs refilled. Put it on the tab.'); }
    });
    if (act && inp.interact && this.player.grounded) (act as () => void)();
  }
}
