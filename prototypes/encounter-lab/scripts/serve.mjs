import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './local-tools.mjs';

const port = Number(process.env.PORT || 5186);
const artifact = join(root, 'build', 'Bon3D-R-Encounter-Lab.html');
createServer((request, response) => {
  if (!['/', '/Bon3D-R-Encounter-Lab.html'].includes(request.url || '')) { response.writeHead(404); response.end('Not found'); return; }
  try { response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); response.end(readFileSync(artifact)); }
  catch { response.writeHead(503); response.end('Build the encounter lab first.'); }
}).listen(port, '127.0.0.1', () => console.log(`Encounter lab candidate: http://127.0.0.1:${port}/ (local only)`));
