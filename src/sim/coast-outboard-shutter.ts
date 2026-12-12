import type { Line } from '../data/defs';
import { v3 } from './math';

export const OUTBOARD_SHUTTER = {
  flag: 'ck_outboard_fore_shutter_open',
  title: 'Opened the outboard wreck shutter',
  wet: v3(1094.54, -7.6, 207.4),
  dry: v3(1099.46, .16, 246.27),
  frame: v3(1093.29, -6.24, 207.4),
  mast: v3(1093.29, .85, 207.4),
  sight: v3(1099.46, .16, 244.87),
  travel: .87,
} as const;

export function outboardShutterOpen(flags: ReadonlySet<string>): boolean {
  return flags.has(OUTBOARD_SHUTTER.flag);
}

export function outboardShutterLines(open: boolean, wet: boolean): Line[] {
  const who = wet ? 'Fore shutter' : 'Receiving sight';
  if (open) return [{ who, text: wet
    ? 'The shutter has lifted. The two pale bars show through the frame. Its rod carries the same mark up to the mast.'
    : 'Two pale bars on the fore mast. The shutter below is open. This sight reads the rod from here.' }];
  return [{ who, text: wet
    ? 'The striped blade still covers the two bars. The side handle will lift the blade and the rod together.'
    : 'The striped blade is down. Follow the broken frame into the fore room to reach its handle.' }];
}
