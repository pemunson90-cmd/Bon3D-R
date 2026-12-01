import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { lab, modules } from './build.mjs';

const qa = join(lab, 'qa'); mkdirSync(qa, { recursive: true });
const config = join(qa, 'typecheck-config.json');
writeFileSync(config, JSON.stringify({ compilerOptions: {
  target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, noEmit: true,
  skipLibCheck: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], types: [],
  paths: { 'three/webgpu': [join(modules, '@types/three/build/three.webgpu.d.ts')] }
}, files: ['app.ts', 'core.ts', 'input.ts', 'render.ts'].map(file => join(lab, file)) }, null, 2) + '\n');
const result = spawnSync(process.execPath, [join(modules, 'typescript/bin/tsc'), '--project', config], { cwd: lab, encoding: 'utf8' });
const output = `${result.stdout ?? ''}${result.stderr ?? ''}` || `Typecheck ${result.status === 0 ? 'passed' : 'failed'}.\n`;
writeFileSync(join(qa, 'typecheck-output.txt'), output); process.stdout.write(output);
if (result.error) throw result.error;
if (result.status) process.exitCode = result.status;
