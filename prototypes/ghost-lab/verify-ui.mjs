import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bundle, lab } from './build.mjs';

const inputEntry = '\0ghost-lab-test-input';
const rendererStub = '\0ghost-lab-renderer-stub';
const appPath = join(lab, 'app.ts');
const [inputCode, appCode] = await Promise.all([
  bundle(inputEntry, { plugins: [{
    name: 'ghost-lab-input-entry',
    resolveId(id) { if (id === inputEntry) return id; },
    load(id) {
      if (id === inputEntry) return `import { LabInput } from ${JSON.stringify(join(lab, 'input.ts'))}; globalThis.LabInput = LabInput;`;
    },
  }] }),
  bundle(appPath, { plugins: [{
    name: 'ghost-lab-renderer-stub',
    resolveId(id) { if (id === './render') return rendererStub; },
    load(id) {
      if (id === rendererStub) return `export async function createView(canvas) {
        if (canvas?.tagName !== 'CANVAS') throw new Error('Missing course canvas');
        return { backend: 'Synthetic renderer', resize() {}, render: recordFrame };
      }`;
    },
  }] }),
]);

const outputDir = join(lab, 'build');
const qaDir = join(lab, 'qa');
mkdirSync(outputDir, { recursive: true });
mkdirSync(qaDir, { recursive: true });
writeFileSync(join(outputDir, 'ui-input.synthetic.js'), inputCode);
writeFileSync(join(outputDir, 'ui-app.synthetic.js'), appCode);
const result = spawnSync(process.execPath, ['--test', join(lab, 'tests', 'ui.test.mjs')], { cwd: lab, encoding: 'utf8' });
const output = [
  'Synthetic events and DOM controls in Node VM; renderer is a recording stub. No browser or GPU used.',
  `${result.stdout ?? ''}${result.stderr ?? ''}`,
].join('\n');
writeFileSync(join(qaDir, 'ui-output.txt'), output);
process.stdout.write(output);
if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status ?? 1;
