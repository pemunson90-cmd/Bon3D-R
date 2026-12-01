export const LEGACY_JANK = [
  {
    id: 'closeHeroPop',
    label: 'Close-up hero pop',
    description: 'The hero suddenly dims as the camera gets close.',
    source: '3c34aef introduced the 1.15 m hero visibility cutoff. d8f894b kept it and made the level-angle camera the default.',
    fix: 'Sweep for nearby obstacles and fade the hero smoothly at close range.',
    effect: 'Cosmetic approximation. At the original cutoff, cap opacity at 32% while retaining the smooth fade at closer distances.',
    risk: 'The hero can be harder to see very close to the camera. The effect adds no full hide and changes no camera motion.',
    npcId: 'custodian',
    line: { who: 'The Custodian', text: "That old camera trick's back. Back up to a wall and half your ribs clock out." },
  },
  {
    id: 'looseCartWheels',
    label: 'Loose cart wheels',
    description: 'The Franken Line wheels wobble along the rails.',
    source: 'dc05225 placed cart wheels 0.70 m from center against rails at 0.48 m and lowered the whole model by 0.30 m. Both offsets remained at 28221a2.',
    fix: 'Match wheel spacing and height to the rails and align the rider with the tilted cart.',
    effect: 'Cosmetic approximation. Widen and rock only the drawn wheels while the cart rolls along the track.',
    risk: 'The wheels may briefly appear through a rail. Cart body, rider, camera, and rail simulation keep their modern alignment.',
    npcId: 'gourdon',
    line: { who: 'Gourdon', text: 'Those wheels used to ride next to the track. We charged extra for the scenery.' },
  },
] as const;

export type LegacyJankId = typeof LEGACY_JANK[number]['id'];

export interface LegacyJankSettings {
  enabled: boolean;
  effects: Record<LegacyJankId, boolean>;
}

export const defaultLegacyJank = (): LegacyJankSettings => ({
  enabled: false,
  effects: { closeHeroPop: false, looseCartWheels: false },
});

export const legacyJankEnabled = (settings: LegacyJankSettings, id: LegacyJankId): boolean =>
  settings.enabled && settings.effects[id];
