// Regras do catálogo, usadas pela página de administrador e pelo servidor (api/catalogo.js).
// Preço, código e sugestões mudam só aqui.

export const VERSAO = '1.2.0';

// Conta do preço (v1.0, 01/12/2026): filamento R$ 80/kg + 10% de perda, R$ 1 por hora de máquina,
// acabamento R$ 2 (kit R$ 4), custo x 2,5, final ,90 (passo de R$ 5), mínimo R$ 9,90. Clicker = +R$ 1.
export const PRECO = { porGrama: 0.08, perda: 1.10, porHora: 1.00, acabUnidade: 2, acabKit: 4, multiplicador: 2.5, minimo: 9.90, clicker: 1 };

export const FAMILIAS = {
  'BQ-COL': ['Colecionáveis', 'Brinquedos'], 'BQ-CRI': ['Massinha e areia', 'Brinquedos'], 'BQ-FAZ': ['Faz de conta', 'Brinquedos'],
  'BQ-FDG': ['Fidgets e clickers', 'Brinquedos'], 'BQ-FLX': ['Articulados', 'Brinquedos'], 'BQ-LAN': ['Lançadores', 'Brinquedos'],
  'BQ-VEI': ['Carrinhos e pistas', 'Brinquedos'], 'BR-GAR': ['Porta-garrafas', 'Bar'], 'BR-LAT': ['Canecas e porta-latas', 'Bar'],
  'BR-TAC': ['Porta-taças', 'Bar'], 'CS-BAN': ['Banheiro', 'Casa'], 'DC-ENF': ['Enfeites', 'Casa'],
  'JG-EQL': ['Equilíbrio e empilhar', 'Jogos'], 'JG-QBC': ['Quebra-cabeças', 'Jogos'], 'JG-TAB': ['Tabuleiro e mesa', 'Jogos'],
  'LM-BOC': ['Luminárias com bocal', 'Luminárias'], 'LM-KIT': ['Luminárias com kit LED', 'Luminárias'],
  'LM-PAR': ['Luz de parede', 'Luminárias'], 'LM-VEL': ['Velas e castiçais', 'Luminárias'],
};

// Códigos já usados na tabela interna e fora do catálogo do cliente: nunca reaproveitar.
export const RESERVADOS = ['BQ-COL-03', 'BQ-LAN-03', 'BQ-LAN-04', 'BQ-LAN-05', 'BQ-LAN-06', 'BQ-LAN-07', 'BQ-LAN-08', 'BQ-LAN-10'];

export const ADICIONAIS = ['kit de luz LED', 'bocal, fio e lâmpada', 'iluminação', 'ímãs', 'parafusos', 'argola de chaveiro', 'elástico',
  'mola e parafusos', 'rolamento e mola', 'bolinha, mola e parafusos', 'balão e canudo', 'balões e palitos'];

export const VENDAS = ['unidade', 'kit', 'par'];

const centavos = v => Math.round(v * 100) / 100;

export function custoDe({ segundos, gramas, venda }) {
  const P = PRECO;
  return gramas * P.porGrama * P.perda + (segundos / 3600) * P.porHora + (venda === 'kit' ? P.acabKit : P.acabUnidade);
}

export function precoDe(custo) {
  return Math.max(centavos(Math.ceil((custo * PRECO.multiplicador + 0.10) / 5) * 5 - 0.10), PRECO.minimo);
}

export function calcular({ segundos, gramas, venda, clicker }) {
  const custo = custoDe({ segundos, gramas, venda });
  return { horas: Math.round(segundos / 360) / 10, gramas: Math.round(gramas), custo: centavos(custo),
    preco: centavos(precoDe(custo) + (clicker ? PRECO.clicker : 0)) };
}

// Link do MakerWorld: https://makerworld.com/pt/models/123456-nome#profileId-789
export function lerLink(texto) {
  const t = String(texto || '').trim();
  let u; try { u = new URL(t); } catch { return null; }
  if (u.protocol !== 'https:' || !/(^|\.)makerworld\.com$/.test(u.hostname)) return null;
  const m = u.pathname.match(/\/models\/(\d{1,12})(?:[-/]|$)/); if (!m) return null;
  const p = (u.hash + u.search).match(/profileId[-=](\d{1,12})/);
  return { id: Number(m[1]), perfil: p ? Number(p[1]) : null };
}

export const linkDoModelo = (id, perfil) => `https://makerworld.com/pt/models/${id}` + (perfil ? `#profileId-${perfil}` : '');

export function proximoCodigo(itens, fam) {
  const re = new RegExp(`^${fam}-(\\d{2,3})[A-Z]?$`);
  let maior = 0;
  for (const c of [...itens.map(i => i.c), ...RESERVADOS]) { const m = c.match(re); if (m) maior = Math.max(maior, Number(m[1])); }
  return `${fam}-${String(maior + 1).padStart(2, '0')}`;
}

// Sugestões (a pessoa confere antes de salvar). Ordem importa: o primeiro que bate ganha.
const REGRAS_FAMILIA = [
  ['BR-TAC', /wine ?glass|glass holder|stemware|taça/],
  ['BR-GAR', /wine|bottle|vinho|garraf/],
  ['BR-LAT', /\bcan\b|can holder|koozie|\bmug\b|\bcup\b|caneca|beer|cerveja/],
  ['LM-VEL', /candle|vela/],
  ['LM-BOC', /e27|e14|bulb|socket|bocal/],
  ['LM-PAR', /wall (lamp|light)|sconce|parede/],
  ['LM-KIT', /lamp|light|lantern|lumin|led\b|abajur/],
  ['JG-QBC', /puzzle|quebra/],
  ['JG-TAB', /chess|board ?game|checkers|tic ?tac|xadrez|domino|tabuleiro|dice/],
  ['JG-EQL', /balanc|stack|equil|tower game|jenga/],
  ['BQ-LAN', /launcher|shooter|blaster|catapult|lançador/],
  ['BQ-FDG', /fidget|clicker|spinner|switch/],
  ['BQ-VEI', /\bcar\b|cars\b|truck|track|race|racing|vehicle|carrinho/],
  ['BQ-CRI', /play-?doh|playdough|clay|sand|stamp|cutter|massinha|areia/],
  ['BQ-FAZ', /pretend|kitchen|doctor|coffee|toy set|cozinha|faz de conta/],
  ['BQ-FLX', /flexi|articulated|flexible|articulad/],
  ['CS-BAN', /bathroom|toothbrush|soap|banheiro/],
  ['DC-ENF', /ornament|decor|enfeite/],
];

export function sugerir({ titulo = '', tags = [], categorias = [], placas = 1 }) {
  const t = [titulo, ...tags, ...categorias].join(' ').toLowerCase();
  const familia = (REGRAS_FAMILIA.find(([, re]) => re.test(t)) || ['BQ-COL'])[0];
  const venda = placas > 1 || /\b(set|kit|pack|collection)\b/.test(t) ? 'kit' : 'unidade';
  const adicionais = [];
  if (familia === 'LM-KIT') adicionais.push('kit de luz LED');
  if (familia === 'LM-BOC') adicionais.push('bocal, fio e lâmpada');
  if (/magnet|ímã|ima\b/.test(t)) adicionais.push('ímãs');
  if (/keychain|chaveiro/.test(t)) adicionais.push('argola de chaveiro');
  const clicker = /clicker|switch/.test(t);
  return { familia, venda, adicionais, clicker };
}

// Item do catálogo (o mesmo formato do itens.json).
export function montarItem({ codigo, nome, familia, venda, gramas, preco, clicker, adicionais, modeloId, link, foto }) {
  const [fl, k] = FAMILIAS[familia];
  const item = { c: codigo, n: nome, f: familia, fl, k, v: venda, g: Math.round(gramas), p: preco, sw: !!clicker, x: adicionais, i: modeloId, l: link };
  if (foto && foto !== `img/${modeloId}.webp`) item.fp = foto;
  return item;
}

export function conferirPedido(b) {
  const erros = [];
  const nome = String(b.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length < 2 || nome.length > 80) erros.push('O nome precisa ter de 2 a 80 letras.');
  if (!FAMILIAS[b.familia]) erros.push('Escolha uma família da lista.');
  if (!VENDAS.includes(b.venda)) erros.push('Escolha unidade, kit ou par.');
  const adicionais = Array.isArray(b.adicionais) ? b.adicionais.filter(a => ADICIONAIS.includes(a)) : [];
  const placas = Array.isArray(b.placas) ? b.placas.map(Number).filter(n => Number.isInteger(n) && n > 0) : null;
  return { erros, nome, adicionais, placas, clicker: !!b.clicker };
}
