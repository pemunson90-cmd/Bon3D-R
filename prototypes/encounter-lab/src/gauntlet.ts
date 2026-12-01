import { makeBox } from './motor/colliders';
import { v3, type V3 } from './motor/math';
import type { EnvironmentalTell, GauntletRoute, RetryPoint, Target } from './contracts';

export const RETRY_POINTS: Record<string, RetryPoint> = {
  'arrival-0': { id: 'arrival-0', label: 'Clapper arrival', pos: v3(0, 0.55, 8), activated: true },
  'arrival-1': { id: 'arrival-1', label: 'Squeeze arrival', pos: v3(32, 0.55, 8), activated: true },
  'arrival-2': { id: 'arrival-2', label: 'Double Take arrival', pos: v3(64, 0.55, 8), activated: true },
  'relay-a': { id: 'relay-a', label: 'Relay A safe pocket', pos: v3(32, 0.55, -1.4), activated: true },
  'maintenance-entry': { id: 'maintenance-entry', label: 'Maintenance west landing', pos: v3(8, 0.55, 12), activated: true },
  'maintenance-exit': { id: 'maintenance-exit', label: 'Maintenance east landing', pos: v3(28, 0.55, 12), activated: true },
  service: { id: 'service', label: 'Service junction', pos: v3(48, 0.55, 8), activated: true },
  'scaffold-entry': { id: 'scaffold-entry', label: 'Scaffold landing', pos: v3(48, 0.55, 12), activated: true },
  'high-perch': { id: 'high-perch', label: 'Counterweight high retry', pos: v3(59, 3.55, 12), activated: true },
};

export function makeGauntlet() {
  const routes: GauntletRoute[] = [
    { id: 'maintenance', title: 'Pressure release', detail: 'Optional low maintenance loop. Read the piston, collapse and Poke the vent.',
      reward: 'Squeeze clear windows +2 seconds', color: 0x62dcd3, targetId: 'vent-relay', complete: false,
      points: [v3(8, 0, 8), v3(8, 0, 17), v3(13, 0, 17), v3(21, 0, 17), v3(28, 0, 17), v3(28, 0, 8)] },
    { id: 'scaffold', title: 'Counterweight climb', detail: 'Optional raised loop. Stand, jump twice and glide between the scaffold pads.',
      reward: 'High retry and elevated Double Take approach', color: 0xbba3ff, targetId: 'counterweight', complete: false,
      points: [v3(48, 0, 8), v3(48, 0, 13), v3(50, 1, 18), v3(56, 2, 21), v3(62, 3, 17), v3(59, 3, 12)] },
  ];
  const cols = [
    makeBox('maintenance-west', 8, -0.6, 13, 2, 0.6, 2, 'maintenance'),
    makeBox('maintenance-lane', 18, -0.6, 17, 12, 0.6, 2, 'maintenance'),
    makeBox('maintenance-east', 28, -0.6, 13, 2, 0.6, 2, 'maintenance'),
    makeBox('maintenance-roof', 17, 3.34, 17, 1, 2.16, 2, 'roof'),
    makeBox('maintenance-wall-north', 17, 2.75, 14.6, 1.3, 2.75, 0.4, 'wall'),
    makeBox('maintenance-wall-south', 17, 2.75, 19.4, 1.3, 2.75, 0.4, 'wall'),
    makeBox('scaffold-entry-deck', 48, -0.6, 13, 2.5, 0.6, 3, 'scaffold'),
    makeBox('scaffold-pad-1', 50, 0.1, 18, 2.2, 0.9, 2.2, 'scaffold'),
    makeBox('scaffold-pad-2', 56, 0.6, 21, 2.2, 1.4, 2.2, 'scaffold'),
    makeBox('scaffold-pad-3', 62, 1.1, 17, 2.2, 1.9, 2.2, 'scaffold'),
    makeBox('high-retry-platform', 59, 2.8, 12, 2.2, 0.2, 2.2, 'scaffold'),
  ];
  const targets: Target[] = [
    { id: 'vent-relay', encounter: -1, routeId: 'maintenance', pos: v3(23, 0.65, 17), radius: 0.45,
      label: 'Pressure vent', available: true, complete: false },
    { id: 'counterweight', encounter: -1, routeId: 'scaffold', pos: v3(62, 3.8, 17), radius: 0.5,
      label: 'Counterweight latch', available: true, complete: false },
  ];
  const tells: EnvironmentalTell[] = [
    { id: 'direct-01', kind: 'route', pos: v3(11, 0.1, 8), title: 'Direct: Squeeze Play', detail: 'The straight bridge is always open. South is an optional pressure-release loop.', color: 0xffbd69 },
    { id: 'maintenance-sign', kind: 'route', pos: v3(8, 0.1, 11), title: 'Optional: Pressure release', detail: 'Follow the teal maintenance strip. Poke the vent to add two seconds to Squeeze clear windows.', color: 0x62dcd3 },
    { id: 'piston-warning', kind: 'warning', pos: v3(13.8, 0.1, 17), title: 'Low throat: collapse', detail: 'Amber counts down. Red is pressure. Wait for the bar to vanish, then roll through. A local retry is already saved.', color: 0xffbd69 },
    { id: 'vent-reward', kind: 'reward', pos: v3(23, 0.1, 17), title: 'Poke the pressure vent', detail: 'Vents this piston and gives Squeeze two more seconds of clear time per cycle. Return via the east landing.', color: 0x62dcd3 },
    { id: 'service-beacon', kind: 'retry', pos: v3(48, 0.1, 8), title: 'ACT: Service junction retry', detail: 'Save this safe landing. Continue straight to Double Take, or climb the optional scaffold to the south.', color: 0x79f4ca },
    { id: 'scaffold-sign', kind: 'route', pos: v3(48, 0.1, 12), title: 'Optional: Counterweight climb', detail: 'Stand. Jump, jump again, hold to glide. Each raised pad is safe. Poke the latch at the top.', color: 0xbba3ff },
    { id: 'counterweight-reward', kind: 'reward', pos: v3(62, 3.1, 17), title: 'Poke the counterweight', detail: 'Unlocks the high retry and its elevated approach to Double Take. Follow the return pads north.', color: 0xbba3ff },
    { id: 'high-retry', kind: 'retry', pos: v3(59, 3.1, 12), title: 'High retry: counterweight required', detail: 'The high platform is safe. Release the counterweight latch to activate this retry and start Double Take here.', color: 0x948aa8 },
  ];
  return { routes, cols, targets, tells };
}

export function branchAt(pos: V3): 'maintenance' | 'scaffold' | null {
  if (pos.z < 11 || pos.z > 25) return null;
  if (pos.x >= 5 && pos.x <= 31) return 'maintenance';
  if (pos.x >= 43 && pos.x <= 67) return 'scaffold';
  return null;
}
