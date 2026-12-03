import type { Line } from './defs';

// Optional greetings derive from existing local outcomes. Talking records nothing.
// The caller retains the entire original conversation after this single line.
export function npcReturnDialogue(id: string, flags: ReadonlySet<string>): Line[] {
  switch (id) {
    case 'mortimer':
      return [{ who: 'Mortimer', text: flags.has('rail_unlocked')
        ? "Francis has his railway back and you've got somewhere to go. I'll keep plot six pencilled in. No hurry."
        : "Don't strain yourself trying to place me, dear. You've enough missing pieces." }];
    case 'barb':
      return [{ who: 'Barb', text: flags.has('pub_shift_done')
        ? "Tapster has your count on the books. Nice to have you put something on paper that isn't a tab."
        : "If you're after sympathy, try Francis. If you're after work, the shift card's inside." }];
    case 'gourdon':
      return [{ who: 'Gourdon', text: flags.has('civic_permit')
        ? "Night post's moving too. Mind which boarding mark you use; I can't sort you after departure."
        : flags.has('rail_unlocked')
          ? "Francis opens the line and suddenly everyone's in a hurry. You included, I hope."
          : "You can wait on the platform if you like. It won't make this a service." }];
    case 'tapster':
      return [{ who: 'Tapster', text: flags.has('pub_shift_done')
        ? "Same ribs, finished count. That's how I remember staff. Saves learning faces."
        : "No head? Fine. The stock list can do the remembering. You do the rounds." }];
    case 'lodger':
      return [{ who: 'The Lodger', text: flags.has('attic_inventory_done')
        ? "You've counted the shelves. I keep counting the exits. We have different ideas of a good tenancy."
        : "Another person looking up at the shelves. I'd offer you a chair, but then we'd both be stuck up there." }];
    default: return [];
  }
}
