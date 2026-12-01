// MakerWorld e GitHub de mentira para o teste local (nada sai da máquina).
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const RAIZ = new URL('..', import.meta.url).pathname;
const sha = b => createHash('sha1').update(b).digest('hex');

export const MODELOS = {
  9990001: {
    id: 9990001, title: 'Dragon Flexi Set (3 dragons)', license: 'Standard Digital File License',
    coverUrl: 'https://makerworld.bblmw.com/makerworld/model/TESTE/design/capa.jpeg', designCreator: { name: 'Criador Teste' },
    tags: ['dragon', 'flexi'], categories: [{ name: 'Toys & Games' }], defaultInstanceId: 8880001,
    instances: [
      { id: 8880001, title: 'Single color', prediction: 21600, weight: 150, needAms: false, materialColorCnt: 1,
        extention: { modelInfo: { plates: [{ index: 1, name: 'Red', prediction: 7200, weight: 50 }, { index: 2, name: 'Blue', prediction: 7200, weight: 50 }, { index: 3, name: 'Green', prediction: 7200, weight: 50 }] } } },
      { id: 8880002, title: 'AMS multicolor', prediction: 36000, weight: 180, needAms: true, materialColorCnt: 4,
        extention: { modelInfo: { plates: [{ index: 1, name: 'Red', prediction: 12000, weight: 60 }, { index: 2, name: 'Blue', prediction: 12000, weight: 60 }, { index: 3, name: 'Green', prediction: 12000, weight: 60 }] } } },
    ],
  },
  3606713: {
    id: 3606713, title: 'Springy Kitty Flexi Fidget XXL', license: 'Standard Digital File License',
    coverUrl: 'https://makerworld.bblmw.com/makerworld/model/USd06b89326bbebe/design/8b4900b4cc623752.jpeg', designCreator: { name: 'NUKDDD' },
    tags: ['flexi'], categories: [], defaultInstanceId: 4177582,
    instances: [{ id: 4177582, title: 'AMS version', prediction: 17140, weight: 107, needAms: true, materialColorCnt: 2,
      extention: { modelInfo: { plates: [{ index: 1, name: '', prediction: 17140, weight: 107 }] } } }],
  },
  72305: { id: 72305, title: 'Dragon Balance', license: 'BY', coverUrl: '', designCreator: { name: 'x' }, defaultInstanceId: 1,
    instances: [{ id: 1, title: 'p', prediction: 3600, weight: 10, extention: { modelInfo: { plates: [] } } }] },
};

function ouvir(app) { return new Promise(ok => { const s = http.createServer(app).listen(0, '127.0.0.1', () => ok(s)); }); }
const corpo = req => new Promise(ok => { const b = []; req.on('data', c => b.push(c)); req.on('end', () => ok(Buffer.concat(b))); });
const json = (res, st, d) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(d)); };

export async function makerworldFalso() {
  const foto = readFileSync(RAIZ + 'img/72305.webp');
  const s = await ouvir((req, res) => {
    const u = new URL(req.url, 'http://x');
    const m = u.pathname.match(/^\/v1\/design-service\/design\/(\d+)$/);
    if (m) return MODELOS[m[1]] ? json(res, 200, MODELOS[m[1]]) : json(res, 404, { error: 'not found' });
    if (u.pathname.startsWith('/makerworld/')) { res.writeHead(200, { 'content-type': 'image/webp' }); return res.end(foto); }
    json(res, 404, {});
  });
  return `http://127.0.0.1:${s.address().port}`;
}

// GitHub: só o que o catálogo usa (ref, contents, commits, blobs, trees).
export async function githubFalso(token) {
  const blobs = new Map(), arvores = new Map(), commits = new Map();
  const inicial = new Map([['itens.json', readFileSync(RAIZ + 'itens.json')]]);
  const t0 = sha('arvore0'); arvores.set(t0, inicial);
  const c0 = sha('commit0'); commits.set(c0, { tree: t0, parents: [], message: 'inicial' });
  const estado = { ref: c0, gravacoes: [] };
  estado.arquivo = caminho => arvores.get(commits.get(estado.ref).tree).get(caminho);
  const s = await ouvir(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${token}`) return json(res, 401, { message: 'Bad credentials' });
    const u = new URL(req.url, 'http://x'); const p = u.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, '');
    const b = req.method === 'GET' ? null : JSON.parse((await corpo(req)).toString() || '{}');
    if (req.method === 'GET' && p === '/git/ref/heads/main') return json(res, 200, { object: { sha: estado.ref } });
    if (req.method === 'GET' && p === '/contents/itens.json') {
      const c = commits.get(u.searchParams.get('ref')); if (!c) return json(res, 404, {});
      return json(res, 200, { content: arvores.get(c.tree).get('itens.json').toString('base64') });
    }
    let m;
    if (req.method === 'GET' && (m = p.match(/^\/git\/commits\/(\w+)$/))) return json(res, 200, { sha: m[1], tree: { sha: commits.get(m[1]).tree } });
    if (req.method === 'POST' && p === '/git/blobs') { const buf = Buffer.from(b.content, b.encoding === 'base64' ? 'base64' : 'utf8'); const k = sha(buf); blobs.set(k, buf); return json(res, 201, { sha: k }); }
    if (req.method === 'POST' && p === '/git/trees') {
      const nova = new Map(arvores.get(b.base_tree)); for (const e of b.tree) nova.set(e.path, blobs.get(e.sha));
      const k = sha(JSON.stringify([...nova.keys()]) + Math.random()); arvores.set(k, nova); return json(res, 201, { sha: k });
    }
    if (req.method === 'POST' && p === '/git/commits') { const k = sha(b.message + Math.random()); commits.set(k, { tree: b.tree, parents: b.parents, message: b.message }); return json(res, 201, { sha: k }); }
    if (req.method === 'PATCH' && p === '/git/refs/heads/main') {
      if (commits.get(b.sha).parents[0] !== estado.ref) return json(res, 422, { message: 'Update is not a fast forward' });
      estado.ref = b.sha; estado.gravacoes.push(commits.get(b.sha).message); return json(res, 200, { object: { sha: b.sha } });
    }
    json(res, 404, { message: 'Not Found' });
  });
  estado.base = `http://127.0.0.1:${s.address().port}`;
  return estado;
}
