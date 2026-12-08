import { ACTIONS, ACTION_NAMES, DEFAULT_BINDINGS, DEFAULT_PAD, padButtonName, prettyKey, type Action, type Bindings, type Device, type PadBindings } from '../input/input';

export const CONTROL_DEVICES: { id: Device; label: string }[] = [
  { id: 'kbm', label: 'Keyboard & mouse' }, { id: 'pad', label: 'Xbox controller' }, { id: 'touch', label: 'Touch' },
];

/** How an action is used on a controller, after its button name. */
export const padHow = (a: Action, lockTap = false): string =>
  a === 'lock' ? (lockTap ? ' (tap to toggle)' : ' (hold)') : a === 'jump' ? ' (hold to glide)' : a === 'charge' ? ' (hold to brake / rev, release to launch)' : '';

export function controlHelp(device: 'pad' | 'touch', pad: PadBindings = DEFAULT_PAD, lockTap = false, lefty = false): [string, string][] {
  if (device === 'pad') return [
    ['Move', 'Left stick / D-pad'], ['Camera', 'Right stick'],
    ...ACTIONS.map((a): [string, string] => [ACTION_NAMES[a], padButtonName(pad[a]) + padHow(a, lockTap)]),
  ];
  return [
    ['Move', lefty ? 'Drag on the right side' : 'Drag on the left side'], ['Camera', lefty ? 'Drag on the left side' : 'Drag on the right side'],
    ['Jump / extra jump / glide', 'JUMP (hold to glide)'], ['Pelvic Thrust', 'POKE'],
    ['Rev / brake', 'REV / BRAKE (hold, release to launch a charged rev)'],
    ['Interact / talk', 'Green button: TALK, READ, PULL, RIDE, ENTER, TRY or NEXT'],
    ['Heart On', 'Heart symbol'], ['Stand up / fall to pieces', 'FORM'],
    ['Boss lock-on', 'LOCK (tap to toggle)'], ['Re-centre camera', 'CAM'], ['Pause', 'II'],
    ['Rail fork', 'Push the stick left or right, or tap a fork sign'],
  ];
}

export function menuHelp(device: Device, scrollOnly: boolean): string {
  if (device === 'touch') return 'Tap to choose. Swipe to scroll. Tap a slider track to set its value.';
  if (device === 'pad') return scrollOnly
    ? 'D-pad / left stick up or down: scroll. A: choose. B: back.'
    : 'D-pad / left stick: select. Left / right: adjust. A: choose. B: back.';
  return scrollOnly
    ? 'Up / down: scroll. Enter / Space: choose. Esc: back.'
    : 'Tab / Shift+Tab or up / down: select. Left / right: adjust. Enter / Space: choose. Esc: back.';
}

/** Keep the existing replacement/swap rules and report every affected action. */
export function rebindKey(bindings: Bindings, action: Action, code: string): string {
  const before = new Map(ACTIONS.map(a => [a, [...bindings[a]]]));
  const mine = bindings[action][0];
  for (const other of ACTIONS) if (other !== action && bindings[other].includes(code)) {
    bindings[other] = bindings[other].filter(c => c !== code);
    if (!bindings[other].length) bindings[other] = [mine && mine !== code ? mine : DEFAULT_BINDINGS[other].find(c => c !== code) ?? code];
  }
  bindings[action] = [code];
  const changed = [action, ...ACTIONS.filter(a => a !== action && before.get(a)!.join('|') !== bindings[a].join('|'))];
  return changed.map(a => `${ACTION_NAMES[a]}: ${before.get(a)!.map(prettyKey).join(' / ')} to ${bindings[a].map(prettyKey).join(' / ')}.`).join(' ');
}

/** Move an action to a controller button; whichever action had that button takes the old one. */
export function rebindPad(pad: PadBindings, action: Action, button: number): string {
  const old = pad[action];
  if (old === button) return `${ACTION_NAMES[action]} stays on ${padButtonName(button)}.`;
  const other = ACTIONS.find(a => a !== action && pad[a] === button);
  pad[action] = button;
  let msg = `${ACTION_NAMES[action]}: ${padButtonName(old)} to ${padButtonName(button)}.`;
  if (other) { pad[other] = old; msg += ` ${ACTION_NAMES[other]}: ${padButtonName(button)} to ${padButtonName(old)}.`; }
  return msg;
}
