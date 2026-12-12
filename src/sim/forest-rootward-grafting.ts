import type { Builder } from './level';
import type { Game } from './game';
import type { Line } from '../data/defs';
import { ROOT_LOADED } from './forest-rootyard';
import { v3, type V3 } from './math';

export const ROOTWARD_GRAFTS_GRADED = 'ac_rootward_grafts_graded';
export const ROOTWARD_GRAFTS_SET = 'ac_rootward_grafts_set';
export const ROOTWARD_GRAFT_BENCH = { x: 421, y: 2, z: -370, width: 4.8, height: 1, depth: 1.8 };
const gauge = v3(419.85, 2, -368.48);
const trough = v3(422.15, 2, -368.48);

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

export function rootwardGraftStage(flags: ReadonlySet<string>) {
  if (!flags.has(ROOT_LOADED)) return 'waiting';
  if (flags.has(ROOTWARD_GRAFTS_SET)) return 'set';
  if (flags.has(ROOTWARD_GRAFTS_GRADED)) return 'graded';
  return 'delivered';
}

export function appendRootwardGrafting(builder: Builder) {
  const bench = ROOTWARD_GRAFT_BENCH;
  builder.box(bench.x, bench.y + bench.height / 2, bench.z,
    bench.width / 2, bench.height / 2, bench.depth / 2, 'wood', 0, 'ac_rootward_graft_bench').hidden = true;
}

export function rootwardGraftingInteract(g: Game, consider: Consider) {
  const stage = rootwardGraftStage(g.flags);
  const player = g.player;
  if (stage === 'waiting' || !player.grounded || Math.abs(player.pos.y - player.r - gauge.y) > .6
      || player.pos.z < -369.1) return;
  if (stage === 'delivered') {
    consider(gauge, 1.5, 'Grade the grafts', 'lever', () => {
      g.flags.add(ROOTWARD_GRAFTS_GRADED);
      g.sfx('lever', gauge.x, gauge.y + 1, gauge.z);
      g.toast('The narrow stems pass the first slot. The broad forks fit the second. Seat both grades in the wet racks beside the jig.');
      g.save();
    });
  } else if (stage === 'graded') {
    consider(trough, 1.5, 'Seat both grades in the trough', 'lever', () => {
      g.flags.add(ROOTWARD_GRAFTS_SET);
      g.sfx('lever', trough.x, trough.y + 1, trough.z);
      g.toast('The two racks are seated. The wet feet stay below the forks and the cuts stay clear of the water.');
      g.save();
    });
  } else {
    consider(trough, 1.5, 'Inspect the set grafts', 'read', () => {
      g.toast('Slim stems sit in the close-spaced rack. The broad forks have a rack to themselves.');
    });
  }
}

export function rootwardGraftingLines(id: string, flags: ReadonlySet<string>): Line[] {
  const stage = rootwardGraftStage(flags);
  if (stage === 'waiting') return [];
  if (id === 'ac_hettie') {
    if (stage === 'set') return [{ who: 'Hettie', text: 'Those broad forks had nowhere to turn in the cart. Now they can lean without taking the skinny ones with them.' }];
    if (stage === 'graded') return [{ who: 'Hettie', text: 'You got the thick forks out of the narrow slot. Seat the racks in the trough before I have to separate them again.' }];
    return [{ who: 'Hettie', text: 'That jig has two slots for a reason. Could you grade the cart grafts? Then I can keep their feet wet without drowning the forks.' }];
  }
  if (id === 'ac_len') {
    if (stage === 'set') return [{ who: 'Len', text: 'Two racks, both standing. I can cross out the bit on the delivery card where I wrote assorted.' }];
    if (stage === 'graded') return [{ who: 'Len', text: 'They fit different slots. So they were not supposed to fit in one bundle either. The trough is beside the jig.' }];
    return [{ who: 'Len', text: 'The cart stays on the plate. I put the loose stock out at the jig so you can work without touching the wheels.' }];
  }
  return [];
}
