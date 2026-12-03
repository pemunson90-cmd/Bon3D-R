// Loopback only, with three review files and the immutable packaged candidate.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const files = new Map([
  ['/', ['docs/qa/npc-return-dialogue/review.html', 'text/html']],
  ['/fixture.js', ['docs/qa/npc-return-dialogue/fixture.js', 'text/javascript']],
  ['/candidate.html', ['build/Bon3D-R-NPC-Return-Dialogue-20261202.html', 'text/html']],
]);
const bytes = new Map([...files].map(([url, [path, type]]) => [url, { data: readFileSync(path), type }]));
createServer((req, res) => {
  const file = bytes.get(req.url);
  if (!file) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': 'no-store' });
  res.end(file.data);
}).listen(5194, '127.0.0.1', () => console.log('NPC review: http://127.0.0.1:5194/'));
