import { existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [process.env.BON3D_LOCAL_MODULES, join(root, 'node_modules'), resolve(root, '../../node_modules'), resolve(root, '../../../Bon3D-R-astra-world-20261201/node_modules')].filter(Boolean);
export const modules = candidates.find(p => existsSync(join(p, 'vite/dist/node/index.js')) && existsSync(join(p, 'three/build/three.webgpu.js')));
if (!modules) throw new Error('Installed local tools not found. Set BON3D_LOCAL_MODULES to an existing node_modules directory containing Vite, TypeScript and Three. No download is performed.');
export const vite = () => import(pathToFileURL(join(modules, 'vite/dist/node/index.js')).href);
export const aliases = [
  { find: /^three\/webgpu$/, replacement: join(modules, 'three/build/three.webgpu.js') },
  { find: /^three\/tsl$/, replacement: join(modules, 'three/build/three.tsl.js') },
  { find: /^three$/, replacement: join(modules, 'three/build/three.module.js') },
];
