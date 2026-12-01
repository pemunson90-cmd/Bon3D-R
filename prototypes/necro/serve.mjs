import http from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.NECRO_PORT || 5182);
http.createServer((req, res) => {
  if (req.url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (req.url?.split('?')[0] !== '/' && req.url?.split('?')[0] !== '/Necropolis.html') { res.writeHead(404); res.end('Not found'); return; }
  try { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(readFileSync(join(root, 'playable/Necropolis.html'))); }
  catch { res.writeHead(503); res.end('Run node prototypes/necro/build.mjs first.'); }
}).listen(port, '127.0.0.1', () => console.log(`Necropolis local only: http://127.0.0.1:${port}/`));
