import { mkdir, copyFile, writeFile, readFile, access, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { labPath, labRoot } from './paths.mjs';

const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(name)) throw new Error('Provide a lowercase milestone name, for example milestone-1-offline.');
const destination = labPath('checkpoints', name);
try { await access(destination); throw new Error(`Snapshot already exists and will not be replaced: ${name}`); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const artifact = await readFile(labPath('dist', 'frame-lab.html'));
const manifest = await readFile(labPath('dist', 'build-manifest.json'));
await mkdir(destination, { recursive: true });
await copyFile(labPath('dist', 'frame-lab.html'), labPath('checkpoints', name, 'frame-lab.html'));
await writeFile(labPath('checkpoints', name, 'build-manifest.json'), manifest);
async function copySource(from, to) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'checkpoints', 'evidence'].includes(entry.name)) continue;
    const origin = join(from, entry.name), target = join(to, entry.name);
    if (entry.isDirectory()) await copySource(origin, target);
    else if (entry.isFile()) await copyFile(origin, target);
  }
}
await copySource(labRoot, labPath('checkpoints', name, 'source'));
await writeFile(labPath('checkpoints', name, 'SNAPSHOT.md'), `# ${name}\n\nCreated ${new Date().toISOString()}.\n\nOffline HTML SHA256: \`${createHash('sha256').update(artifact).digest('hex')}\`.\n\nThis is an immutable named artifact and source checkpoint. The source/ folder preserves current lab files except generated dist/, evidence/, prior checkpoints/ and dependencies. Browser execution was not performed by the snapshot script. Source ownership and continuation status remain in the lab checkpoint documents.\n`);
console.log(`Preserved ${destination}`);
