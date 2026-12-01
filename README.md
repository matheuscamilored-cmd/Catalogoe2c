# Catálogo E2C · Brinquedos, Jogos e Casa 3D

Catálogo e tabela de preços de peças impressas em 3D sob encomenda. Versão **1.1.0** (01/12/2026), 159 produtos.

- `index.html`: o catálogo (vitrine com fotos, tabela de preços, montagem do pedido para mandar no WhatsApp e botão que abre o modelo no MakerWorld). Página
  estática, sem servidor: funciona no GitHub Pages, na Vercel ou abrindo o arquivo.
- `img/`: fotos dos produtos (WebP, 720 × 540).
- `TABELA_PRECOS.md`: a mesma tabela em texto.

## Como ler o código

`BQ-FLX-04` = categoria (BQ) · família (FLX) · modelo (04). Letra no fim (`BQ-VEI-03A`) = variação do mesmo modelo.
Categorias: BQ brinquedos, JG jogos, LM luminárias, BR bar, CS casa, DC decoração.

## Atualizar

Os preços e os itens ficam na constante `ITENS` dentro do `index.html`. Produto novo ganha o próximo número da família;
os códigos que já existem não mudam.
