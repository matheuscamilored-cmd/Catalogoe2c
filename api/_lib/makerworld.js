// Leitura do MakerWorld pela api.bambulab.com (o makerworld.com fica atrás do Cloudflare para servidor).
const BASE = () => (process.env.MAKERWORLD_API_BASE || 'https://api.bambulab.com').replace(/\/$/, '');

async function buscar(url, ms = 15000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json' }, redirect: 'error' }); }
  finally { clearTimeout(t); }
}

export class ErroMakerWorld extends Error { constructor(msg, status) { super(msg); this.status = status; } }

export async function lerModelo(id) {
  let r;
  try { r = await buscar(`${BASE()}/v1/design-service/design/${Number(id)}`); }
  catch { throw new ErroMakerWorld('O MakerWorld não respondeu. Tente de novo em alguns segundos.', 502); }
  if (r.status === 404) throw new ErroMakerWorld('Esse modelo não existe ou não é público no MakerWorld.', 404);
  if (!r.ok) throw new ErroMakerWorld(`O MakerWorld recusou a leitura (código ${r.status}).`, 502);
  let j; try { j = await r.json(); } catch { throw new ErroMakerWorld('O MakerWorld respondeu algo que não deu para ler.', 502); }
  return normalizar(j);
}

export function normalizar(j) {
  const instancias = (j.instances || []).map(i => ({
    id: Number(i.id), titulo: i.title || '', segundos: Number(i.prediction) || 0, gramas: Number(i.weight) || 0,
    ams: !!i.needAms, cores: Number(i.materialColorCnt) || 0,
    impressora: i.extention?.modelInfo?.compatibility?.devProductName || '',
    placas: (i.extention?.modelInfo?.plates || []).map(p => ({ n: Number(p.index), nome: p.name || '', segundos: Number(p.prediction) || 0, gramas: Number(p.weight) || 0 })),
  }));
  return {
    id: Number(j.id), titulo: j.title || '', licenca: j.license || '', criador: j.designCreator?.name || '',
    capa: j.coverUrl || j.cover || '', padrao: Number(j.defaultInstanceId) || instancias[0]?.id || null,
    tags: (j.tags || []).map(String).slice(0, 30),
    categorias: (j.categories || []).map(c => (typeof c === 'string' ? c : c?.name || '')).filter(Boolean).slice(0, 10),
    instancias,
  };
}

// Foto: o CDN do MakerWorld corta e converte (Alibaba OSS). Só aceita endereço *.bblmw.com em https.
const TENTATIVAS = [
  ['image/resize,m_fill,w_720,h_540/contrast,6/sharpen,80/quality,q_78/format,webp', 'webp'],
  ['image/resize,m_fill,w_720,h_540/quality,q_78/format,webp', 'webp'],
  ['image/resize,m_fill,w_720,h_540/format,jpg', 'jpg'],
];

export function fotoPermitida(capa) {
  try { const u = new URL(capa); return u.protocol === 'https:' && /(^|\.)bblmw\.com$/.test(u.hostname); } catch { return false; }
}

export async function baixarFoto(capa) {
  if (!fotoPermitida(capa)) return null;
  const u = new URL(capa); u.search = '';
  let base = u.toString();
  if (process.env.MAKERWORLD_FOTO_BASE) base = process.env.MAKERWORLD_FOTO_BASE.replace(/\/$/, '') + u.pathname; // só no teste local
  for (const [proc, ext] of TENTATIVAS) {
    try {
      const r = await buscar(`${base}?x-oss-process=${proc}`, 20000);
      const tipo = r.headers.get('content-type') || '';
      if (!r.ok || !tipo.startsWith('image/')) continue;
      if (ext === 'webp' && !tipo.includes('webp')) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 500 || buf.length > 2_000_000) continue;
      return { ext, base64: buf.toString('base64') };
    } catch { /* tenta a próxima */ }
  }
  return null;
}
