// What the touch layout offers right now (PDD §8.1.1): only buttons that currently do something are
// shown, and their labels say what they will do. Pure function of game state so it can be tested.
import { Game } from '../sim/game';

export const PROMPT: Record<string, string> = { grip: 'GRIP', release: 'LET GO', talk: 'TALK', read: 'READ', lever: 'PULL', board: 'RIDE', door: 'ENTER', practice: 'TRY' };

export function touchButtons(g: Game): { show: Record<string, boolean>; labels: Record<string, string> } {
  const p = g.player;
  // riding the cart reads only the hop (JUMP) and left / right for forks: the rest would be inert buttons
  const riding = g.mode === 'rail';
  return {
    show: {
      attack: !riding && g.bones.has('sword'),
      // the same button revs as a torso and brakes in either shape, so it stays while on foot
      charge: !riding,
      ability: !riding && g.bones.has('kissmark'),
      form: !riding && g.bones.has('legs'),
      lock: !riding && !!g.activeBoss(),
      interact: (g.mode === 'play' && !!g.prompt) || g.mode === 'dialogue',
    },
    labels: {
      attack: p.attackLabel,
      interact: g.prompt ? PROMPT[g.prompt.kind] ?? 'ACT' : 'NEXT',
      charge: p.form === 'torso' && p.caps.has('charge') ? 'REV' : 'BRAKE',
    },
  };
}
