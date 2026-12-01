// Read-only adapter: evaluate authored level data with the installed local compiler.
// Generated JSON contains scene records only. No game runtime ships in the lab.
import { readFile, writeFile, access } from 'node:fs/promises';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const candidates = [process.env.FRAME_LAB_NODE_MODULES, resolve(root, 'node_modules'), resolve(root, '../Bon3D-R-astra-world-20261201/node_modules')].filter(Boolean);
let compiler;
for (const p of candidates) {
  const entry = resolve(p, 'rolldown/dist/index.mjs');
  try { await access(entry); compiler = entry; break; } catch { /* try another local candidate */ }
}
if (!compiler) throw new Error('Local rolldown dependency is unavailable. Set FRAME_LAB_NODE_MODULES to an existing local node_modules.');
const { rolldown } = await import(pathToFileURL(compiler));
const bundle = await rolldown({ input: resolve(root, 'src/sim/level.ts'), platform: 'node' });
const { output } = await bundle.generate({ format: 'es' });
const chunk = output.find(part => part.type === 'chunk');
const { buildLevel } = await import('data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64'));
const level = buildLevel();
const sourceFiles = Object.keys(chunk.modules).filter(p => p.startsWith(root)).sort();
const sources = [];
for (const p of sourceFiles) sources.push({ path: relative(root, p).replaceAll('\\', '/'), sha256: createHash('sha256').update(await readFile(p)).digest('hex') });
const inExterior = p => p.x >= -106 && p.x <= 105 && p.z >= -90 && p.z <= 65;
const surfaces = level.colliders.filter(c => !c.hidden && c.on && inExterior(c.c)).map(c => ({
  id: c.id, kind: c.kind, c: c.c, h: c.h, yaw: c.yaw, pitch: c.pitch, mat: c.mat,
  ...(c.terrain ? { faces: c.terrain.faces.map(f => ({ a: f.a, b: f.b, c: f.c, n: f.n, mat: f.mat })) } : {}),
}));
const snapshot = {
  schema: 1,
  provenance: { source: 'Bon3D/R v0.2B preview 2 buildLevel()', sourceCommit: 'f3363cf', sources,
    selection: 'Visible, enabled exterior surfaces centered in x[-106,105], z[-90,65]. Matching authored prop, collectible and checkpoint records. No game or save state.',
    representation: 'Collider shapes and existing terrain faces are diagnostic render proxies. Materials and props are simplified; not the production baked renderer.' },
  surfaces,
  props: level.props.filter(inExterior),
  collectibles: level.collectibles.filter(p => inExterior(p.pos)).map(({ id, type, pos, zone }) => ({ id, type, pos, zone })),
  landmarks: level.checkpoints.filter(p => inExterior(p.pos)).map(({id,name,pos}) => ({id,name,pos})),
  views: [
    { id: 'town', label: 'Dead End', center: [43, 2, 5], radius: 39, elevation: 25 },
    { id: 'arena', label: 'The Big Finish', center: [0, 5, 0], radius: 42, elevation: 25 },
    { id: 'bell', label: 'Last Bell Common', center: [78, 3, 26], radius: 38, elevation: 22 },
    { id: 'belfry', label: 'Belfry Works', center: [-28, 20, -48], radius: 37, elevation: 24 },
    { id: 'overview', label: 'Exterior overview', center: [0, 5, 0], radius: 124, elevation: 84 },
  ],
};
await writeFile(resolve(here, 'representative.json'), JSON.stringify(snapshot));
await bundle.close();
console.log(JSON.stringify({surfaces: surfaces.length, props: snapshot.props.length, collectibles: snapshot.collectibles.length, landmarks: snapshot.landmarks.length, terrainFaces: surfaces.reduce((n,s)=>n+(s.faces?.length??0),0), sourceFiles: sources.length}));
