import type { Game } from '../sim/game';

// Both the touring actor and the rehearsal double have these joints and senses.
// No level, storage, rewards, callbacks or game controls are needed to pose Bon.
export type BonState = Pick<Game, 'player' | 'mode' | 'deadT' | 'flags' | 'collected' | 'bones' | 'prompt' | 'grips'> & {
  repeatBit?: string;
  cart: Pick<Game['cart'], 'riding'>;
  card: Pick<NonNullable<Game['card']>, 'boneId' | 't'> | null;
  dialogue: Game['dialogue'];
};
