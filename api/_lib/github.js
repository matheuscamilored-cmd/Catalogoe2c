// Grava no repositório do catálogo pela API do GitHub (a Vercel publica sozinha cada commit na main).
const BASE = () => (process.env.GITHUB_API_BASE || 'https://api.github.com').replace(/\/$/, '');
const REPO = () => process.env.CATALOGO_REPO || 'matheuscamilored-cmd/Catalogoe2c';
const RAMO = () => process.env.CATALOGO_RAMO || 'main';

export class ErroGitHub extends Error { constructor(msg, status) { super(msg); this.status = status; } }

export const githubPronto = () => !!process.env.GITHUB_TOKEN;

async function gh(metodo, caminho, corpo) {
  if (!githubPronto()) throw new ErroGitHub('Falta a chave do GitHub (GITHUB_TOKEN) na Vercel.', 503);
  const r = await fetch(`${BASE()}/repos/${REPO()}${caminho}`, {
    method: metodo,
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28', 'content-type': 'application/json', 'user-agent': 'catalogo-e2c' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new ErroGitHub(r.status === 401 || r.status === 403 || r.status === 404
      ? `O GitHub recusou a chave (código ${r.status}). Confira se ela tem "Contents: Read and write" no repositório do catálogo.`
      : `O GitHub recusou a gravação (código ${r.status}).`, r.status === 422 ? 409 : 502);
    e.codigo = r.status; throw e;
  }
  return j;
}

// Lê o itens.json da ponta da main (e o commit, para gravar em cima dele).
export async function lerItens() {
  const ref = await gh('GET', `/git/ref/heads/${RAMO()}`);
  const pai = ref.object.sha;
  const arq = await gh('GET', `/contents/itens.json?ref=${pai}`);
  const itens = JSON.parse(Buffer.from(arq.content, 'base64').toString('utf8'));
  return { pai, itens };
}

// Um commit só com o itens.json e a foto (se houver). Sem forçar: se a main andou, quem chamou tenta de novo.
export async function gravar({ pai, arquivos, mensagem }) {
  const commitPai = await gh('GET', `/git/commits/${pai}`);
  const tree = [];
  for (const a of arquivos) {
    const blob = await gh('POST', '/git/blobs', a.base64 ? { content: a.base64, encoding: 'base64' } : { content: a.texto, encoding: 'utf-8' });
    tree.push({ path: a.caminho, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const arvore = await gh('POST', '/git/trees', { base_tree: commitPai.tree.sha, tree });
  const commit = await gh('POST', '/git/commits', { message: mensagem, tree: arvore.sha, parents: [pai] });
  await gh('PATCH', `/git/refs/heads/${RAMO()}`, { sha: commit.sha, force: false });
  return commit.sha;
}
