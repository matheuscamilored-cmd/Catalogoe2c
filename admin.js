import { FAMILIAS, ADICIONAIS, calcular, proximoCodigo } from './regras.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const horas = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const ICONE = {
  alerta: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  erro: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
};
const aviso = (tipo, texto) => `<div class="aviso ${tipo}" role="${tipo === 'bad' ? 'alert' : 'status'}">${ICONE[tipo === 'bad' ? 'erro' : tipo === 'ok' ? 'ok' : 'alerta']}<span>${esc(texto)}</span></div>`;
const giro = texto => `<span class="giro" aria-hidden="true"></span>${esc(texto)}`;

let senha = ''; try { senha = sessionStorage.getItem('catalogo.senha') || ''; } catch { /* sem armazenamento */ }
let itens = [];   // lista publicada (para mostrar o próximo código)
let lido = null;  // resposta do "ler"

fetch('itens.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { itens = d; atualizar(); }).catch(() => {});

async function chamar(acao, corpo) {
  const r = await fetch(`/api/catalogo?acao=${acao}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(senha ? { 'x-senha': senha } : {}) }, body: JSON.stringify(corpo),
  });
  let j = {}; try { j = await r.json(); } catch { /* resposta sem JSON */ }
  if (r.status === 401) { $('senha-box').hidden = false; $('senha').focus(); }
  if (!r.ok) throw new Error(j.erro || `O servidor respondeu com erro (código ${r.status}).`);
  return j;
}

// Família: as que existem, com o próximo código de cada uma.
function opcoesFamilia(escolhida) {
  $('familia').innerHTML = Object.entries(FAMILIAS).sort((a, b) => a[1][1].localeCompare(b[1][1]) || a[1][0].localeCompare(b[1][0]))
    .map(([f, [nome, cat]]) => `<option value="${f}"${f === escolhida ? ' selected' : ''}>${esc(cat)} · ${esc(nome)} (${f})</option>`).join('');
}
$('adicionais').innerHTML = ADICIONAIS.map(a => `<label><input type="checkbox" value="${esc(a)}"> ${esc(a)}</label>`).join('');

const instancia = () => lido?.modelo.instancias.find(i => i.id === Number($('perfil').value));
const placasMarcadas = () => [...$('placas').querySelectorAll('input:checked')].map(x => Number(x.value));
const venda = () => $('venda').querySelector('input:checked')?.value || 'unidade';

function totais() {
  const inst = instancia(); if (!inst) return null;
  if (!inst.placas.length) return { segundos: inst.segundos, gramas: inst.gramas };
  const ps = inst.placas.filter(p => placasMarcadas().includes(p.n));
  return ps.length ? { segundos: ps.reduce((a, p) => a + p.segundos, 0), gramas: ps.reduce((a, p) => a + p.gramas, 0) } : null;
}

function mostrarPlacas() {
  const inst = instancia();
  $('placas-box').hidden = !inst || inst.placas.length < 2;
  $('placas').innerHTML = (inst?.placas || []).map(p => `<li><label><input type="checkbox" value="${p.n}" checked> <span class="num">Placa ${p.n}</span> ${esc(p.nome)}</label><span class="meta">${horas(p.segundos)} · ${Math.round(p.gramas)} g</span></li>`).join('');
}

function atualizar() {
  if (!lido) return;
  const t = totais();
  const c = t ? calcular({ ...t, venda: venda(), clicker: $('clicker').checked }) : null;
  $('c-horas').textContent = t ? horas(t.segundos) : '–';
  $('c-gramas').textContent = t ? `${Math.round(t.gramas)} g` : '–';
  $('c-custo').textContent = c ? brl(c.custo) : '–';
  $('c-preco').textContent = c ? brl(c.preco) : 'marque uma placa';
  $('c-codigo').textContent = proximoCodigo(itens, $('familia').value);
  $('b-salvar').disabled = !t;
}

$('f-link').addEventListener('submit', async e => {
  e.preventDefault();
  if (!$('senha-box').hidden) { senha = $('senha').value; try { sessionStorage.setItem('catalogo.senha', senha); } catch { /* ok */ } }
  const link = $('link').value.trim();
  if (!link) { $('msg-link').innerHTML = aviso('bad', 'Cole o link do modelo.'); return; }
  const b = $('b-ler'); b.disabled = true; b.innerHTML = giro('Lendo…'); $('msg-link').innerHTML = '';
  try {
    lido = await chamar('ler', { link });
    const m = lido.modelo, s = lido.sugestao;
    $('m-foto').src = m.capa ? m.capa.split('?')[0] + '?x-oss-process=image/resize,m_fill,w_440,h_330/format,webp' : '';
    $('m-foto').alt = m.titulo;
    $('m-titulo').textContent = m.titulo;
    $('m-meta').textContent = [m.criador && `de ${m.criador}`, m.licenca && `licença: ${m.licenca}`].filter(Boolean).join(' · ');
    const avisos = [];
    if (lido.existentes.length) avisos.push(aviso('warn', `Esse modelo já está no catálogo como ${lido.existentes.join(', ')}. Se salvar, vira um código novo.`));
    if (!lido.githubPronto) avisos.push(aviso('bad', 'Falta a chave do GitHub na Vercel: dá para conferir, mas ainda não para salvar.'));
    $('m-avisos').innerHTML = avisos.join('');
    $('perfil').innerHTML = m.instancias.map(i => `<option value="${i.id}"${i.id === lido.perfil ? ' selected' : ''}>${esc(i.titulo || 'Perfil ' + i.id)} · ${horas(i.segundos)} · ${Math.round(i.gramas)} g${i.ams ? ' · várias cores (AMS)' : ''}</option>`).join('');
    mostrarPlacas();
    $('nome').value = m.titulo.slice(0, 80);
    opcoesFamilia(s.familia);
    $('venda').querySelectorAll('input').forEach(x => { x.checked = x.value === s.venda; });
    $('adicionais').querySelectorAll('input').forEach(x => { x.checked = s.adicionais.includes(x.value); });
    $('clicker').checked = s.clicker;
    $('msg-item').innerHTML = '';
    $('passo-item').hidden = false; $('passo-pronto').hidden = true;
    atualizar();
    $('nome').focus(); $('nome').select();
  } catch (err) {
    $('msg-link').innerHTML = aviso('bad', err.message);
  } finally { b.disabled = false; b.textContent = 'Ler modelo'; }
});

$('perfil').addEventListener('change', () => { mostrarPlacas(); atualizar(); });
['placas', 'venda', 'clicker', 'familia'].forEach(id => $(id).addEventListener('change', atualizar));

$('b-cancelar').addEventListener('click', () => { lido = null; $('passo-item').hidden = true; $('link').value = ''; $('link').focus(); });
$('b-outro').addEventListener('click', () => { lido = null; $('passo-pronto').hidden = true; $('link').value = ''; $('link').focus(); });

$('b-salvar').addEventListener('click', async () => {
  const b = $('b-salvar'); b.disabled = true; b.innerHTML = giro('Salvando…'); $('msg-item').innerHTML = '';
  const inst = instancia();
  try {
    const r = await chamar('salvar', {
      link: $('link').value.trim(), perfil: inst.id, placas: inst.placas.length ? placasMarcadas() : null,
      nome: $('nome').value, familia: $('familia').value, venda: venda(),
      adicionais: [...$('adicionais').querySelectorAll('input:checked')].map(x => x.value), clicker: $('clicker').checked,
    });
    itens = [...itens, r.item];
    $('p-codigo').textContent = r.item.c;
    $('p-texto').textContent = `${r.item.n} · ${brl(r.item.p)}. Aparece no catálogo em cerca de 1 minuto, quando a Vercel terminar de publicar.`
      + (r.foto ? '' : ' A foto ficou com o endereço do MakerWorld, porque não deu para baixá-la.');
    $('passo-item').hidden = true; $('passo-pronto').hidden = false; lido = null;
  } catch (err) {
    $('msg-item').innerHTML = aviso('bad', err.message);
  } finally { b.disabled = false; b.textContent = 'Adicionar ao catálogo'; }
});
