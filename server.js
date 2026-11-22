// Servidor del portal: entrega la página y reenvía /api/* a pagos-api.
// PAGOS_API_URL decide a qué pagos-api llama: el mock de Microcks en la prueba de contrato,
// el pagos-api real en la prueba de integración.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PUERTO = Number(process.env.PORT || 3000);
const PAGOS_API_URL = (process.env.PAGOS_API_URL || 'http://localhost:8080').replace(/\/$/, '');
const PUBLICO = path.join(__dirname, 'public');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

async function reenviar(req, res, ruta) {
  let cuerpo = '';
  for await (const parte of req) cuerpo += parte;
  try {
    const r = await fetch(PAGOS_API_URL + ruta, {
      method: req.method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : cuerpo,
    });
    res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(await r.text());
  } catch (e) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ codigo: 'PAGOS_NO_DISPONIBLE', mensaje: `No se pudo llamar a pagos-api: ${e.message}` }));
  }
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) return reenviar(req, res, url.pathname.slice(4) + url.search);
  const archivo = path.join(PUBLICO, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
  if (!archivo.startsWith(PUBLICO) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    res.writeHead(404);
    return res.end('No encontrado');
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
  fs.createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => console.log(`portal-pagos en http://localhost:${PUERTO} → pagos-api en ${PAGOS_API_URL}`));
