import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT || 8000);
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.md':'text/plain; charset=utf-8', '.json':'application/json; charset=utf-8' };
http.createServer(async (request, response) => {
  try {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    // Simula también la subruta real de GitHub Pages, sin reescribir imports.
    if (pathname.startsWith('/expense-tracker/')) pathname = pathname.slice('/expense-tracker'.length);
    if (pathname.split('/').some(part => part.startsWith('.') || part.includes('\\'))) throw new Error('not found');
    let filename = path.resolve(root, `.${pathname}`);
    const relative = path.relative(root, filename);
    if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('not found');
    if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
    response.writeHead(200, { 'Content-Type':types[path.extname(filename)] || 'application/octet-stream', 'Cache-Control':'no-store' });
    response.end(await readFile(filename));
  } catch { response.writeHead(404, { 'Content-Type':'text/plain' }); response.end('No encontrado'); }
}).listen(port, '127.0.0.1', () => console.log(`Mis gastos: http://localhost:${port}/expense-tracker/`));
