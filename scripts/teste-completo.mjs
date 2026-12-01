// Teste no navegador (Chromium 390 px e 1440 px) com MakerWorld e GitHub de mentira.
// node scripts/teste-completo.mjs  ·  fotos das telas em telas/
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // o Playwright fica instalado fora do projeto
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { iniciar } from './servidor-local.mjs';

const TELAS = new URL('../telas/', import.meta.url).pathname; mkdirSync(TELAS, { recursive: true });
const srv = await iniciar();
const b = await chromium.launch();
const erros = [];
let ok = 0; const passo = t => { ok++; console.log('ok', t); };

try {
  for (const largura of [390, 1440]) {
    const p = await b.newPage({ viewport: { width: largura, height: 900 } });
    p.on('pageerror', e => erros.push(`${largura} ${e.message}`));
    // 400 = o link errado do teste; túnel = foto do CDN real, que este teste não alcança
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_TUNNEL|status of 400/.test(m.text())) erros.push(`${largura} ${m.text()}`); });
    await p.goto(srv.url + '/admin.html');

    // link errado
    await p.fill('#link', 'https://exemplo.com/models/1'); await p.click('#b-ler');
    await p.locator('#msg-link .aviso.bad').waitFor();
    assert.match(await p.textContent('#msg-link'), /link de modelo do MakerWorld/); passo(`${largura}: link errado avisa`);

    // modelo que já está no catálogo
    await p.fill('#link', 'https://makerworld.com/pt/models/3606713#profileId-4177582'); await p.click('#b-ler');
    await p.locator('#passo-item:not([hidden])').waitFor();
    assert.match(await p.textContent('#m-avisos'), /já está no catálogo como BQ-FLX-01/); passo(`${largura}: avisa que o modelo já existe`);
    assert.ok(await p.locator('#placas-box').isHidden()); passo(`${largura}: uma placa só esconde a lista de placas`);
    await p.click('#b-cancelar');

    // modelo novo, kit de 3 placas, perfil do link (AMS)
    await p.fill('#link', 'https://makerworld.com/pt/models/9990001-dragon-flexi-set#profileId-8880002'); await p.click('#b-ler');
    await p.locator('#passo-item:not([hidden])').waitFor();
    assert.equal(await p.inputValue('#perfil'), '8880002');
    assert.equal(await p.inputValue('#familia'), 'BQ-FLX');
    assert.equal(await p.locator('#venda input:checked').getAttribute('value'), 'kit');
    assert.equal(await p.locator('#placas input:checked').count(), 3);
    assert.equal(await p.textContent('#c-preco'), 'R$ 74,90'); // 180 g, 10 h, kit: 15,84 + 10 + 4 = 29,84 x 2,5 = 74,60
    passo(`${largura}: lê perfil, placas, família, venda e preço`);

    await p.selectOption('#perfil', '8880001');
    await p.locator('#placas input').nth(2).uncheck(); // 2 placas: 100 g, 4 h, kit = 8,8 + 4 + 4 = 16,8 -> 42,1 -> 44,90
    assert.equal(await p.textContent('#c-preco'), 'R$ 44,90');
    await p.locator('#placas input').nth(0).uncheck(); await p.locator('#placas input').nth(1).uncheck();
    assert.ok(await p.locator('#b-salvar').isDisabled()); passo(`${largura}: sem placa não salva`);
    await p.locator('#placas input').nth(0).check(); await p.locator('#placas input').nth(1).check();
    await p.locator('#clicker').check();
    assert.equal(await p.textContent('#c-preco'), 'R$ 45,90'); passo(`${largura}: clicker soma R$ 1`);
    await p.locator('#clicker').uncheck();
    const nome = largura === 390 ? 'Dragões articulados (2 no kit)' : 'Dragões <b>articulados</b> grandes';
    await p.fill('#nome', nome);
    await p.screenshot({ path: `${TELAS}admin-conferir-${largura}.png`, fullPage: true });
    const codigo = await p.textContent('#c-codigo');
    await p.click('#b-salvar');
    await p.locator('#passo-pronto:not([hidden])').waitFor();
    assert.equal(await p.textContent('#p-codigo'), codigo); passo(`${largura}: salvou como ${codigo}`);
    await p.screenshot({ path: `${TELAS}admin-pronto-${largura}.png` });

    const lista = JSON.parse(srv.gh.arquivo('itens.json').toString());
    const novo = lista.find(i => i.c === codigo);
    assert.deepEqual({ n: novo.n, f: novo.f, v: novo.v, g: novo.g, p: novo.p, i: novo.i, x: novo.x, sw: novo.sw },
      { n: nome, f: 'BQ-FLX', v: 'kit', g: 100, p: 44.9, i: 9990001, x: [], sw: false });
    assert.equal(novo.l, 'https://makerworld.com/pt/models/9990001#profileId-8880001');
    assert.ok(srv.gh.arquivo('img/9990001.webp')); passo(`${largura}: itens.json e foto gravados no GitHub`);
    assert.deepEqual(lista.map(i => i.c), [...lista.map(i => i.c)].sort()); passo(`${largura}: lista continua em ordem de código`);

    // o catálogo mostra o item novo (texto escapado)
    await p.goto(srv.url + '/');
    await p.locator('.card').first().waitFor();
    await p.fill('#busca', 'Dragões');
    const card = p.locator('.card', { hasText: codigo });
    await card.waitFor();
    assert.equal(await card.locator('img').evaluate(i => i.complete && i.naturalWidth > 0), true);
    assert.equal(await card.locator('b').count(), 0); passo(`${largura}: catálogo mostra o item com foto e sem HTML do nome`);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), largura); passo(`${largura}: sem rolagem de lado`);
    await card.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${TELAS}catalogo-novo-${largura}.png` });
    await p.close();
  }
  assert.equal(srv.gh.gravacoes.length, 2);
  assert.deepEqual(erros, []); passo('sem erro no console');
  console.log(`\n${ok} verificações passaram`);
} catch (e) { console.error('FALHOU:', e.message); process.exitCode = 1; }
finally { await b.close(); srv.fechar(); process.exit(process.exitCode || 0); }
