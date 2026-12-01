// Source-derived handoff map and geometry facts. This is not a screenshot or a browser playtest.
import { createServer } from 'vite';
import { writeFileSync, mkdirSync } from 'node:fs';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { buildB1Level, B1_ROUTES, B1_ID } = await server.ssrLoadModule('/src/sim/dead-end-b1.ts');
  const { terrainHeight } = await server.ssrLoadModule('/src/sim/terrain.ts');
  const { sphereVs, surfaceBelow } = await server.ssrLoadModule('/src/sim/colliders.ts');
  const level = buildB1Level(), ground = level.colliders.find(c => c.id === 'b1_ground'), terrain = ground.terrain;
  const top = terrain.faces.filter(f => f.n.y > 0), sy = z => 85 + (z + 18) * 10, sx = x => 60 + (x - 27) * 10;
  const color = h => { const k = Math.max(0, Math.min(1, (h + 1.1) / 7.4)); return `rgb(${Math.round(68 + 108 * k)},${Math.round(112 + 28 * k)},${Math.round(89 - 7 * k)})`; };
  const routeColors = ['#ffe5a2', '#fca970', '#b4d6ff'];
  const shapes = top.map(f => `<polygon points="${[f.a, f.b, f.c].map(p => `${sx(p.x).toFixed(2)},${sy(p.z).toFixed(2)}`).join(' ')}" fill="${color((f.a.y + f.b.y + f.c.y) / 3)}"/>`).join('');
  const routes = Object.entries(B1_ROUTES).map(([id, points], i) => `<polyline points="${points.map(([x, z]) => `${sx(x)},${sy(z)}`).join(' ')}" fill="none" stroke="${routeColors[i]}" stroke-width="3.5" stroke-linejoin="round"${id === 'tucked' ? ' stroke-dasharray="6 4"' : ''}/>`).join('');
  const label = (x, z, text, color = '#fff1cd') => `<text x="${sx(x)}" y="${sy(z)}" fill="${color}" font-size="13" font-family="sans-serif">${text}</text>`;
  const y = (x, z) => terrainHeight(terrain, x, z);
  const sightlines = [
    { name: 'entry to bell', a: [63, y(63, 10) + 1.2, 10], b: [89, y(89, 23) + 7.8, 23] },
    { name: 'bowl to bell', a: [73, y(73, 24) + 1.2, 24], b: [89, y(89, 23) + 7.8, 23] },
    { name: 'ridge to Finale Spire crown', a: [94, y(94, 23) + 1.4, 23], b: [-7, 27, -7] },
  ].map(ray => {
    const blockers = new Set(), out = { nx: 0, ny: 0, nz: 0, depth: 0 };
    const distance = Math.hypot(...ray.a.map((a, i) => ray.b[i] - a));
    for (let d = 0.4; d < distance - 2.2; d += 0.25) {
      const p = ray.a.map((a, i) => a + (ray.b[i] - a) * d / distance);
      for (const c of level.colliders) if (c.on && !c.id.startsWith('b1_bell') && sphereVs(c, ...p, 0.06, out)) blockers.add(c.id);
    }
    return { ...ray, blockers: [...blockers], evidence: 'sampled solid geometry only; foliage, fog and actual camera not observed' };
  });
  const facts = {
    candidate: B1_ID, baseline: '28221a29f24beb0fadc31a29c8286bee94a17c3d', bounds: { min: terrain.min, max: terrain.max },
    topTriangles: top.length, totalTriangles: terrain.faces.length, addedGroundVertices: terrain.faces.length * 3,
    maxSlopeDegrees: Math.acos(Math.min(...top.map(f => f.n.y))) * 180 / Math.PI,
    lowestGround: Math.min(...top.flatMap(f => [f.a.y, f.b.y, f.c.y])), highestGround: terrain.max.y,
    routes: Object.fromEntries(Object.entries(B1_ROUTES).map(([name, path]) => [name, { points: path.map(([x, z]) => [x, y(x, z) ?? surfaceBelow(level.colliders, x, 1, z), z]), horizontalLength: path.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0) }])),
    sightlines, observations: 'No rendered browser observation. Layout and sightline calculations only.',
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><rect width="900" height="900" fill="#1d2330"/><text x="40" y="35" fill="#fff1cd" font-family="sans-serif" font-size="24">Last Bell Common | B1 candidate layout</text><text x="40" y="59" fill="#b9c5d6" font-family="sans-serif" font-size="13">Source-derived plan, north up. Coordinates in metres. This is not a rendered play screenshot.</text><rect x="${sx(30)}" y="${sy(-15)}" width="300" height="300" fill="#625960" stroke="#a48c7a"/><rect x="${sx(54)}" y="${sy(-5)}" width="60" height="100" fill="#887a60"/>${shapes}${routes}<circle cx="${sx(89)}" cy="${sy(23)}" r="8" fill="#ffcc63" stroke="#513713" stroke-width="3"/>${label(34,-10,'DEAD END (unchanged streets)')}${label(54,-7,'Station')}${label(61,11,'East entrance')}${label(56,18,'Return')}${label(68,25,'Practice bowl')}${label(89,21,'Bell')}${label(76,44.8,'Quiet corner')}${label(82,10,'Ridge route')}${label(30,27,'Francis yard: southwest')}${label(30,30,'No new yard connection')}${label(30,34,'Finale Spire: northwest')}${label(30,37,'No new arena connection')}<text x="40" y="805" fill="#ffe5a2" font-size="15" font-family="sans-serif">LOW LOOP</text><text x="220" y="805" fill="#fca970" font-size="15" font-family="sans-serif">RIDGE LOOP</text><text x="420" y="805" fill="#b4d6ff" font-size="15" font-family="sans-serif">TUCKED RETURN</text><text x="40" y="840" fill="#b9c5d6" font-size="14" font-family="sans-serif">Height tint: green low ground to warm ridge. Both main loops are torso-accessible.</text><text x="40" y="865" fill="#b9c5d6" font-size="14" font-family="sans-serif">Opt in with ?world=b1. Candidate has separate local saves. No new collectibles or checkpoints.</text></svg>`;
  mkdirSync('docs/qa/b1', { recursive: true });
  writeFileSync('docs/qa/b1/layout.svg', svg);
  writeFileSync('docs/qa/b1/geometry.json', JSON.stringify(facts, null, 2));
  console.log(JSON.stringify({ topTriangles: facts.topTriangles, maxSlopeDegrees: facts.maxSlopeDegrees, height: [facts.lowestGround, facts.highestGround], sightlines }, null, 2));
} finally { await server.close(); }
