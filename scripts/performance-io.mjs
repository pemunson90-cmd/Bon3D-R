// Node-only receipt I/O kept outside the browser TypeScript project.
export { createHash } from 'node:crypto';
export { readFileSync, writeFileSync } from 'node:fs';
export { env } from 'node:process';
