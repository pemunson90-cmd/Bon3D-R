// Deliberate lab presentation values, not new game art direction or device claims.
export const VISUAL_PROFILES = Object.freeze({
  town: { title: 'Lantern streets', sky: ['#111a30','#34334b','#9b7976'], fog: 0x3b364d, accent: 0xffd29a, cool: 0xa8bfe8, near: 56, far: 146 },
  arena: { title: 'Moonlit ruins', sky: ['#0b152c','#273957','#73859a'], fog: 0x29394f, accent: 0xffd5a4, cool: 0xb7ddff, near: 62, far: 170 },
  bell: { title: 'Copper hillside', sky: ['#14232c','#3c5550','#a9a174'], fog: 0x3b514b, accent: 0xffd188, cool: 0xb0dfd3, near: 52, far: 151 },
  belfry: { title: 'Violet machinery', sky: ['#15162d','#383457','#7f799c'], fog: 0x373451, accent: 0xf6c8fa, cool: 0xb5caff, near: 58, far: 164 },
  overview: { title: 'A chain of islands', sky: ['#0d182c','#27394e','#8b8a98'], fog: 0x2d4054, accent: 0xffd29a, cool: 0xb7d5ed, near: 150, far: 320 },
});

export function responseState(previous, incoming, time) {
  if (!incoming || !Number.isFinite(incoming.sequence) || !Number.isFinite(incoming.value)) return previous;
  const sequence = Math.max(0, Math.floor(incoming.sequence));
  const value = Math.max(-1, Math.min(1, incoming.value));
  if (sequence === previous.sequence) return previous;
  return { sequence, value, changedAt: Math.max(0, time) };
}
