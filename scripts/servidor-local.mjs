// Servidor local: arquivos da raiz + /api/catalogo, com MakerWorld e GitHub de mentira.
// node scripts/servidor-local.mjs [porta]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
import { makerworldFalso, githubFalso } from './falsos.mjs';

const RAIZ = new URL('..', import.meta.url).pathname;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8' };

export async function iniciar(porta = 0) {
  const mw = await makerworldFalso();
  const gh = await githubFalso('token-de-teste');
  Object.assign(process.env, { MAKERWORLD_API_BASE: mw, MAKERWORLD_FOTO_BASE: mw, GITHUB_API_BASE: gh.base, GITHUB_TOKEN: 'token-de-teste' });
  const { default: api } = await import('../api/catalogo.js');
  const s = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/api/catalogo') {
      const b = []; for await (const c of req) b.push(c);
      const r = await api.fetch(new Request(u.href, { method: req.method, headers: req.headers, body: req.method === 'GET' ? undefined : Buffer.concat(b) }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const caminho = normalize(decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)).replace(/^(\.\.[/\\])+/, '');
    const doRepo = gh.arquivo(caminho.slice(1)); // o que o "site" já gravou no GitHub de mentira
    try {
      const dado = doRepo || await readFile(RAIZ + caminho.slice(1));
      res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' }); res.end(dado);
    } catch { res.writeHead(404); res.end('não achei'); }
  });
  await new Promise(ok => s.listen(porta, '127.0.0.1', ok));
  return { url: `http://localhost:${s.address().port}`, gh, fechar: () => s.close() };
}

if (process.argv[1] && process.argv[1].endsWith('servidor-local.mjs')) {
  const { url } = await iniciar(Number(process.argv[2]) || 4321);
  console.log(`Catálogo em ${url}  ·  administrador em ${url}/admin.html`);
}
