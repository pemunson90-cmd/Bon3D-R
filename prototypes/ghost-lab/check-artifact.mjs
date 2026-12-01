import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';
import { lab } from './build.mjs';

const html = readFileSync(join(lab, 'build/Ghost-Lab.html'), 'utf8');
const meta = JSON.parse(readFileSync(join(lab, 'build/build-info.json'), 'utf8'));
assert.equal(createHash('sha256').update(html).digest('hex'), meta.sha256);
assert.equal(Buffer.byteLength(html), meta.bytes);
assert.ok(!/<(?:script|link|img|iframe|audio|video)\b[^>]*\b(?:src|href)\s*=/i.test(html), 'packed page must have no external asset elements');
assert.ok(!/<!-- (?:SCRIPT|STYLE) -->/.test(html), 'build placeholders must be replaced');
assert.ok(html.includes('Copyright © 2010-2026 three.js authors'));
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1);
try { new Script(scripts[0][1]); } catch (error) { throw new Error(`Packed script syntax failed: ${error.message}`); }
for (const file of meta.source) assert.equal(createHash('sha256').update(readFileSync(join(lab, file.name))).digest('hex'), file.sha256, `source changed after build: ${file.name}`);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, 'DOM IDs must be unique');
const result = `Packed artifact integrity passed.\n${meta.bytes} bytes\nSHA256 ${meta.sha256}\nOne parseable inline script, inline CSS, no external asset elements, source hashes match, license included, unique DOM IDs.\nStatic and syntax evidence only; no browser or GPU execution.\n`;
writeFileSync(join(lab, 'qa/artifact-output.txt'), result); process.stdout.write(result);
