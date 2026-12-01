// Optional loopback server for the packed artifact. No deployment or remote binding.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const html = new URL('./Mourning-Wood.html', import.meta.url);
const port = Number(process.env.FOREST_PORT || 5186);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid FOREST_PORT');
createServer(async (req,res)=>{
  if (!['/','/Mourning-Wood.html'].includes(new URL(req.url,'http://localhost').pathname)) {res.writeHead(404);res.end('Not found');return;}
  try {const bytes=await readFile(html);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bytes);} catch {res.writeHead(503);res.end('Build first: node prototypes/forest/build.mjs');}
}).listen(port,'127.0.0.1',()=>console.log(`Mourning Wood local only: http://127.0.0.1:${port}/`));
