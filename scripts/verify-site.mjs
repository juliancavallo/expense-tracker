// Comprueba el HTML y todos los estilos/módulos locales publicados, incluida la subruta.
const base = new URL(process.argv[2] || 'http://localhost:8000/expense-tracker/');
const visited = new Set();
async function check(url) {
  if (visited.has(url.href) || url.origin !== base.origin) return;
  visited.add(url.href);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  const type = response.headers.get('content-type') || '';
  if (/\.m?js$/.test(url.pathname) && !/(javascript|ecmascript)/.test(type)) throw new Error(`MIME incorrecto: ${url} (${type})`);
  if (/\.css$/.test(url.pathname) && !type.includes('text/css')) throw new Error(`MIME incorrecto: ${url}`);
  if (!url.pathname.startsWith(base.pathname)) throw new Error(`Recurso fuera de la subruta: ${url}`);
  const body = await response.text();
  console.log(`OK ${response.status} ${url.pathname}`);
  const refs = [...body.matchAll(/(?:src|href)=["'](\.\.?\/[^"']+)["']/g), ...body.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.\.?\/[^"']+)["']/g)];
  for (const match of refs) await check(new URL(match[1], url));
}
await check(base);
console.log(`${visited.size} recursos verificados.`);
