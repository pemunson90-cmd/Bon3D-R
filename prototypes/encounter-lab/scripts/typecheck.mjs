import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { modules, root } from './local-tools.mjs';

mkdirSync(join(root, 'evidence'), { recursive: true });
const path = join(root, 'evidence', 'tsconfig.local.json');
writeFileSync(path, JSON.stringify({ compilerOptions: {
  target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, noEmit: true,
  skipLibCheck: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], types: [],
  paths: { 'three/webgpu': [join(modules, '@types/three/build/three.webgpu.d.ts')], 'three': [join(modules, '@types/three/index.d.ts')] },
}, include: ['../src/**/*.ts'] }, null, 2));
const result = spawnSync(process.execPath, [join(modules, 'typescript/bin/tsc'), '--project', path], { encoding: 'utf8', windowsHide: true });
const output = (result.stdout || '') + (result.stderr || '');
writeFileSync(join(root, 'evidence', 'typecheck.txt'), output || `PASS: encounter lab TypeScript (${new Date().toISOString()})\n`);
console.log(output || 'PASS: encounter lab TypeScript');
process.exitCode = result.status ?? 1;
