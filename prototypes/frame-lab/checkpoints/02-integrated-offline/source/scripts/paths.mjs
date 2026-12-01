import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

export const labRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const repositoryRoot = resolve(labRoot, '../..');
export const distRoot = join(labRoot, 'dist');

export function labPath(...parts) {
  const result = resolve(labRoot, ...parts);
  const rel = relative(labRoot, result);
  if (isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`) || resolve(result) === resolve(repositoryRoot)) {
    throw new Error('Output path must remain inside prototypes/frame-lab/.');
  }
  return result;
}

export function localDependencies() {
  const candidates = [
    process.env.FRAME_LAB_NODE_MODULES,
    join(repositoryRoot, 'node_modules'),
    resolve(repositoryRoot, '../Bon3D-R-astra-world-20261201/node_modules'),
  ].filter(Boolean).map(value => resolve(value));
  const found = candidates.find(value => existsSync(join(value, 'rolldown', 'dist', 'index.mjs')) && existsSync(join(value, 'three', 'package.json')));
  if (!found) throw new Error('No local rolldown and three found. Set FRAME_LAB_NODE_MODULES to an existing local node_modules folder. This script never installs dependencies.');
  return found;
}
