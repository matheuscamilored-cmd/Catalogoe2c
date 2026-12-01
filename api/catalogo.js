// /api/catalogo?acao=saude | ler | salvar
// ler: lê o modelo no MakerWorld e devolve os perfis, as placas e as sugestões.
// salvar: lê de novo, calcula o preço no servidor, cria o código e grava itens.json + foto na main.
import { lerLink, linkDoModelo, calcular, proximoCodigo, montarItem, conferirPedido, sugerir, FAMILIAS } from '../regras.js';
import { lerModelo, baixarFoto, ErroMakerWorld } from './_lib/makerworld.js';
import { lerItens, gravar, githubPronto, ErroGitHub } from './_lib/github.js';
import { createHash, timingSafeEqual } from 'node:crypto';

export const config = { maxDuration: 60 };

const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const erro = (msg, status = 400) => json({ erro: msg }, status);

// Senha opcional: só é pedida se CATALOGO_SENHA existir na Vercel.
function senhaOk(req) {
  const s = process.env.CATALOGO_SENHA; if (!s) return true;
  const h = x => createHash('sha256').update(String(x || '')).digest();
  return timingSafeEqual(h(req.headers.get('x-senha')), h(s));
}

// Totais do perfil escolhido: as placas marcadas ou, sem placas, o perfil inteiro.
function totais(inst, placas) {
  if (!inst.placas.length || !placas) return { segundos: inst.segundos, gramas: inst.gramas, placas: inst.placas.map(p => p.n) };
  const ps = inst.placas.filter(p => placas.includes(p.n));
  if (!ps.length) return null;
  return { segundos: ps.reduce((a, p) => a + p.segundos, 0), gramas: ps.reduce((a, p) => a + p.gramas, 0), placas: ps.map(p => p.n) };
}

async function ler(corpo) {
  const alvo = lerLink(corpo.link);
  if (!alvo) return erro('Cole um link de modelo do MakerWorld (makerworld.com/.../models/...).');
  const m = await lerModelo(alvo.id);
  if (!m.instancias.length) return erro('Esse modelo não tem perfil de impressão publicado, então não dá para saber tempo e gramas.', 422);
  const perfil = m.instancias.some(i => i.id === alvo.perfil) ? alvo.perfil : m.padrao;
  const inst = m.instancias.find(i => i.id === perfil) || m.instancias[0];
  let existentes = [];
  try { existentes = (await lerItens()).itens.filter(i => i.i === m.id).map(i => i.c); } catch { /* sem GitHub ainda: segue */ }
  return json({
    modelo: { id: m.id, titulo: m.titulo, criador: m.criador, licenca: m.licenca, capa: m.capa, instancias: m.instancias },
    perfil: inst.id, sugestao: sugerir({ titulo: m.titulo, tags: m.tags, categorias: m.categorias, placas: inst.placas.length }),
    existentes, githubPronto: githubPronto(),
  });
}

async function salvar(corpo) {
  const alvo = lerLink(corpo.link);
  if (!alvo) return erro('Link do MakerWorld inválido.');
  const p = conferirPedido(corpo);
  if (p.erros.length) return erro(p.erros.join(' '));
  const m = await lerModelo(alvo.id);
  const inst = m.instancias.find(i => i.id === Number(corpo.perfil));
  if (!inst) return erro('Escolha um perfil de impressão do modelo.');
  const t = totais(inst, p.placas);
  if (!t) return erro('Marque pelo menos uma placa.');
  const conta = calcular({ segundos: t.segundos, gramas: t.gramas, venda: corpo.venda, clicker: p.clicker });
  const foto = await baixarFoto(m.capa);

  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const { pai, itens } = await lerItens();
    const codigo = proximoCodigo(itens, corpo.familia);
    const irmao = itens.find(i => i.i === m.id); // mesmo modelo já no catálogo: usa a foto que ele já tem
    const novaFoto = irmao ? null : foto;
    const caminhoFoto = irmao ? (irmao.fp || `img/${m.id}.webp`) : novaFoto ? `img/${m.id}.${novaFoto.ext}` : null;
    const item = montarItem({ codigo, nome: p.nome, familia: corpo.familia, venda: corpo.venda, gramas: t.gramas, preco: conta.preco,
      clicker: p.clicker, adicionais: p.adicionais, modeloId: m.id, link: linkDoModelo(m.id, inst.id), foto: caminhoFoto });
    if (!caminhoFoto && m.capa) item.fp = m.capa.split('?')[0] + '?x-oss-process=image/resize,m_fill,w_720,h_540/format,jpg';
    const novos = [...itens, item].sort((a, b) => a.c.localeCompare(b.c));
    const arquivos = [{ caminho: 'itens.json', texto: JSON.stringify(novos, null, 0).replace(/\},\{/g, '},\n{') + '\n' }];
    if (novaFoto) arquivos.push({ caminho: caminhoFoto, base64: novaFoto.base64 });
    try {
      const sha = await gravar({ pai, arquivos, mensagem: `Catálogo: adiciona ${codigo} ${p.nome}\n\nModelo ${m.id}, perfil ${inst.id} (${t.placas.length} placa(s)).` });
      return json({ item, conta, commit: sha, placas: t.placas, foto: !!foto });
    } catch (e) {
      if (e instanceof ErroGitHub && e.codigo === 422 && tentativa < 2) continue; // a main andou: lê de novo e refaz o código
      throw e;
    }
  }
  return erro('Outra gravação aconteceu ao mesmo tempo. Tente de novo.', 409);
}

async function saude() {
  let makerworld = 'sem resposta';
  try { await lerModelo(72305); makerworld = 'ok'; } catch (e) { makerworld = e.message; }
  return json({ makerworld, github: githubPronto() ? 'chave configurada' : 'falta GITHUB_TOKEN', senha: !!process.env.CATALOGO_SENHA, familias: Object.keys(FAMILIAS).length });
}

export default {
  async fetch(req) {
    const acao = new URL(req.url).searchParams.get('acao');
    try {
      if (acao === 'saude' && req.method === 'GET') return await saude();
      if (req.method !== 'POST') return erro('Use POST.', 405);
      if (!senhaOk(req)) { await new Promise(r => setTimeout(r, 700)); return erro('Senha errada.', 401); }
      const texto = await req.text();
      if (texto.length > 20000) return erro('Pedido grande demais.', 413);
      let corpo; try { corpo = JSON.parse(texto || '{}'); } catch { return erro('Pedido inválido.'); }
      if (acao === 'ler') return await ler(corpo);
      if (acao === 'salvar') return await salvar(corpo);
      return erro('Ação desconhecida.', 404);
    } catch (e) {
      if (e instanceof ErroMakerWorld || e instanceof ErroGitHub) return erro(e.message, e.status || 502);
      console.error('catalogo', acao, e?.name, e?.message);
      return erro('Algo deu errado no servidor. Tente de novo.', 500);
    }
  },
};
