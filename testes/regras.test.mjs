import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, precoDe, lerLink, proximoCodigo, sugerir, montarItem, conferirPedido, FAMILIAS } from '../regras.js';

const casos = JSON.parse(readFileSync(new URL('./precos-v1.json', import.meta.url)));
const itens = JSON.parse(readFileSync(new URL('../itens.json', import.meta.url)));

test('o preço bate com a tabela v1.0 em todos os produtos sem ajuste', () => {
  assert.ok(casos.length > 100);
  for (const [codigo, segundos, gramas, venda, preco] of casos) {
    assert.equal(calcular({ segundos, gramas, venda }).preco, preco, codigo);
  }
});

test('preço: final ,90, mínimo e clicker', () => {
  assert.equal(precoDe(0.5), 9.9);
  assert.equal(precoDe(16.18), 44.9);
  assert.equal(calcular({ segundos: 0, gramas: 1, venda: 'unidade', clicker: true }).preco, 10.9);
});

test('lê o link do MakerWorld com e sem perfil', () => {
  assert.deepEqual(lerLink('https://makerworld.com/pt/models/3606713#profileId-4177582'), { id: 3606713, perfil: 4177582 });
  assert.deepEqual(lerLink(' https://makerworld.com/en/models/72305-dragon-balance?from=search '), { id: 72305, perfil: null });
  assert.deepEqual(lerLink('https://makerworld.com/models/1012719-x?profileId=99'), { id: 1012719, perfil: 99 });
  assert.equal(lerLink('https://evil.com/models/1'), null);
  assert.equal(lerLink('http://makerworld.com/pt/models/1'), null);
  assert.equal(lerLink('makerworld.com/pt/models/1'), null);
});

test('próximo código segue a família e pula os reservados', () => {
  assert.equal(proximoCodigo(itens, 'BQ-LAN'), 'BQ-LAN-11');
  assert.equal(proximoCodigo(itens, 'BQ-COL'), 'BQ-COL-06');
  assert.equal(proximoCodigo([], 'CS-BAN'), 'CS-BAN-01');
  const n = itens.filter(i => i.f === 'LM-KIT').length;
  assert.match(proximoCodigo(itens, 'LM-KIT'), /^LM-KIT-\d{2}$/);
  assert.ok(Number(proximoCodigo(itens, 'LM-KIT').slice(-2)) > n - 1);
});

test('todas as famílias do itens.json existem nas regras', () => {
  for (const i of itens) { assert.ok(FAMILIAS[i.f], i.c); assert.equal(FAMILIAS[i.f][0], i.fl, i.c); assert.equal(FAMILIAS[i.f][1], i.k, i.c); }
});

test('sugestões', () => {
  assert.equal(sugerir({ titulo: 'Wine Bottle Holder Dragon' }).familia, 'BR-GAR');
  assert.equal(sugerir({ titulo: 'Moon Lamp', tags: ['led'] }).familia, 'LM-KIT');
  assert.deepEqual(sugerir({ titulo: 'Moon Lamp' }).adicionais, ['kit de luz LED']);
  assert.equal(sugerir({ titulo: 'Flexi Dragon' }).familia, 'BQ-FLX');
  assert.equal(sugerir({ titulo: 'Dragon Balance! Dexterity-Skill Game', tags: ['board game'] }).familia, 'JG-EQL');
  assert.equal(sugerir({ titulo: 'Pokemon chess set', placas: 3 }).venda, 'kit');
  assert.equal(sugerir({ titulo: 'Keychain clicker' }).clicker, true);
});

test('item novo no formato do catálogo e pedido conferido', () => {
  const it = montarItem({ codigo: 'BQ-FLX-20', nome: 'Dragão', familia: 'BQ-FLX', venda: 'unidade', gramas: 50.4, preco: 19.9,
    clicker: false, adicionais: [], modeloId: 1, link: 'https://makerworld.com/pt/models/1', foto: 'img/1.webp' });
  assert.deepEqual(Object.keys(it), ['c', 'n', 'f', 'fl', 'k', 'v', 'g', 'p', 'sw', 'x', 'i', 'l']);
  assert.equal(it.g, 50);
  assert.equal(montarItem({ ...it, codigo: 'X', nome: 'a', familia: 'BQ-FLX', modeloId: 1, foto: 'img/1.jpg' }).fp, 'img/1.jpg');
  const p = conferirPedido({ nome: '  a  ', familia: 'XX', venda: 'caixa', adicionais: ['ímãs', '<script>'] });
  assert.equal(p.erros.length, 3);
  assert.deepEqual(p.adicionais, ['ímãs']);
});
