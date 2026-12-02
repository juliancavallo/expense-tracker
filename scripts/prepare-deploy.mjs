// Copia explícita de archivos públicos; no compila ni transforma el frontend.
import { mkdir, copyFile } from 'node:fs/promises';
const files = ['index.html', 'styles.css', 'assets/icon.svg', 'README.md',
  'js/app.js', 'js/backend.js', 'js/domain.js', 'js/storage.js', 'js/demo.js'];
for (const file of files) {
  const target = new URL(`../.deploy/public/${file}`, import.meta.url);
  await mkdir(new URL('.', target), { recursive: true });
  await copyFile(new URL(`../${file}`, import.meta.url), target);
}
console.log(`${files.length} archivos públicos preparados. No se copiaron credenciales ni código del servidor.`);
