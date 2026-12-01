// Reversible player preferences. No model-specific detection or battery promise.
export const PLAYER_PRESETS = Object.freeze([
  Object.freeze({ id: 'responsive', name: 'Responsive', mode: 'uncapped', profile: 'budget', tradeoff: 'Try a new frame on every display callback, with leaner pixels and decoration. Heavy scenes can still stall.' }),
  Object.freeze({ id: 'balanced', name: 'Balanced', mode: 'adaptive', profile: 'balanced', tradeoff: 'Adjust detail and cadence after sustained pressure. Detail can change while you play.' }),
  Object.freeze({ id: 'steady30', name: 'Steady 30', mode: 'fixed30', profile: 'balanced', tradeoff: 'Aim for 30 frames each second with fixed detail. Motion and response have fewer presentation opportunities.' }),
  Object.freeze({ id: 'crisp', name: 'Crisp', mode: 'fixed60', profile: 'desktop', tradeoff: 'Keep the clearest envelope and aim for 60 frames each second. Dense scenes ask more of the device.' }),
]);

export function playerPreset(id) {
  const preset = PLAYER_PRESETS.find(value => value.id === id);
  if (!preset) throw new RangeError(`Unknown player preset: ${id}`);
  return preset;
}
