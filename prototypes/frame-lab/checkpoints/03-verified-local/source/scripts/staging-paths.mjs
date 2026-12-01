import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { labRoot, labPath, repositoryRoot } from './paths.mjs';

const paths = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile()) paths.push(relative(repositoryRoot, path).replaceAll('\\', '/'));
  }
}
await mkdir(labPath('evidence'), { recursive: true });
await walk(labRoot);
const own = 'prototypes/frame-lab/evidence/staging-paths.txt';
if (!paths.includes(own)) paths.push(own);
paths.sort();
await writeFile(labPath('evidence', 'staging-paths.txt'), `${paths.join('\n')}\n`);
console.log(`Recorded ${paths.length} exact paths in ${own}; no Git metadata was changed.`);
