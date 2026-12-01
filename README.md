# Catálogo E2C · Brinquedos, Jogos e Casa 3D

Catálogo e tabela de preços de peças impressas em 3D sob encomenda. Versão **1.2.0** (01/12/2026).
No ar em https://catalogosedisc.vercel.app/ (a Vercel publica sozinha cada commit na `main`).

- `index.html`: o catálogo (vitrine com fotos, tabela de preços, pedido para mandar no WhatsApp e botão do MakerWorld).
- `itens.json`: a lista de produtos. `img/`: fotos (WebP, 720 × 540).
- `admin.html` + `admin.js`: **adicionar produto pelo link do MakerWorld** (https://catalogosedisc.vercel.app/admin.html).
- `api/catalogo.js`: lê o modelo no MakerWorld, calcula o preço e grava `itens.json` + foto na `main` pelo GitHub.
- `regras.js`: preço, códigos, famílias e sugestões (usado pela página e pelo servidor).
- `TABELA_PRECOS.md`: a tabela v1.0 em texto.

## Adicionar produto

1. Abra `/admin.html`, cole o link do MakerWorld e toque em **Ler modelo**.
2. Confira o perfil de impressão, as placas que entram no produto, o nome, a família, se vende como unidade, kit ou par,
   e os adicionais. O preço e o próximo código aparecem embaixo.
3. **Adicionar ao catálogo**: o site faz um commit na `main` e o item aparece em cerca de 1 minuto.

### Configuração na Vercel (uma vez)

| Variável | O que é |
|---|---|
| `GITHUB_TOKEN` | Chave "fine-grained" do GitHub, só do repositório Catalogoe2c, com **Contents: Read and write**. |
| `CATALOGO_SENHA` | Opcional. Se existir, a página pede essa senha antes de ler ou salvar. Hoje não está em uso. |

Diagnóstico: `/api/catalogo?acao=saude` diz se o MakerWorld respondeu e se a chave do GitHub está configurada.

## Como o preço é feito

Filamento R$ 80/kg (R$ 0,08/g) + 10% de perda, R$ 1 por hora de máquina, acabamento R$ 2 (kit R$ 4). Custo × 2,5,
arredondado para cima até um final ,90 (passo de R$ 5), mínimo R$ 9,90. Clicker = +R$ 1. Não inclui imposto, taxa de
marketplace, embalagem nem frete.

## Como ler o código

`BQ-FLX-04` = categoria (BQ) · família (FLX) · modelo (04). Letra no fim (`BQ-VEI-03A`) = variação do mesmo modelo.
Categorias: BQ brinquedos, JG jogos, LM luminárias, BR bar, CS casa, DC decoração. Produto novo ganha o próximo número
da família; os códigos que já existem não mudam, e os reservados em `regras.js` nunca são reaproveitados.

## Testes

`node --test testes/regras.test.mjs` (o preço bate com os 148 produtos da tabela v1.0) e `node scripts/teste-completo.mjs`
(Chromium a 390 px e 1440 px, com MakerWorld e GitHub de mentira em `scripts/falsos.mjs`; fotos em `telas/`).
Servidor local: `node scripts/servidor-local.mjs`.
