// Each souvenir is keyed to the existing route pickup. The same words go
// on the bill and in the book, and the set of collected IDs is the save.
export const BITS = {
  funny_ledge: ['Mind the drop', 'He leans over for a look. His hips have seen enough.'],
  funny_vault: ['Check your pockets', 'A careful search on both sides. Still no trousers.'],
  funny_rail: ['Wrong fork', 'He takes the bend left. The rest of the train takes it right.'],
  ac_funny_store: ['Top shelf', 'He reaches for the last jar and nearly unscrews himself.'],
  ac_funny_phipps: ['The woodpecker', 'Three knocks for Alf. Somebody knocks back.'],
  ac_funny_rootward: ['Pull the plug', 'He hauls twice. The third time it actually comes loose.'],
  civic_parcel_depot_undeliverable: ['Return to sender', 'He passes a parcel through his ribs and accepts it from behind.'],
  ck_annex_scale_funny: ['Short weight', 'He steps on the scale, sucks in his ribs and checks again.'],
  ck_hotel_tip: ['Gratuity', 'He bows. He waits. He bows much, much lower.'],
  ck_galley_funny: ['Toss the dough', 'Up it goes. Up he looks. Straight through it comes.'],
  ck_pantry_funny: ['Table manners', 'A small hiccup. A discreet pause. The entire cupboard.'],
  ck_cold_funny: ['Cold storage', 'His teeth would chatter if his knees would let them.'],
  ck_wreck_funny: ['Sea legs', 'Two waves roll under him. The third goes over.'],
  hn_funny_dry_ledge: ['Shake dry', 'Water in one ear. He tries to get it out the other.'],
  si_funny_inspection: ['Factory second', 'He presents both sides for inspection. One side sticks.'],
  gb_funny_oven: ['Hot plate', 'Too hot for one hand. Too hot for the other. Why the hell did he catch it?'],
} as const;

export type Bit = keyof typeof BITS;
export const ROUTINES = Object.keys(BITS) as Bit[];
export function isBit(id: string): id is Bit { return Object.hasOwn(BITS,id); }
