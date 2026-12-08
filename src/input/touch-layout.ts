// What the touch layout offers right now (PDD §8.1.1): only buttons that currently do something are
// shown, and their labels say what they will do. Pure function of game state so it can be tested.
import { Game } from '../sim/game';

export const PROMPT: Record<string, string> = { grip: 'GRIP', release: 'LET GO', talk: 'TALK', read: 'READ', lever: 'PULL', board: 'RIDE', door: 'ENTER', practice: 'TRY' };

export function touchButtons(g: Game): { show: Record<string, boolean>; labels: Record<string, string> } {
  const p = g.player;
  return {
    show: {
      attack: g.bones.has('sword'),
      // the same button revs as a torso and brakes in either shape, so it never goes away
      charge: true,
      ability: g.bones.has('kissmark'),
      form: g.bones.has('legs'),
      lock: !!g.activeBoss(),
      interact: !!g.prompt || g.mode === 'dialogue',
    },
    labels: {
      attack: p.attackLabel,
      interact: g.prompt ? PROMPT[g.prompt.kind] ?? 'ACT' : 'NEXT',
      charge: p.form === 'torso' && p.caps.has('charge') ? 'REV' : 'BRAKE',
    },
  };
}
