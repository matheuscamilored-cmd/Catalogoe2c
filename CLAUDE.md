# Catálogo E2C · contexto do projeto

Leia antes de mexer. Versão atual: **1.2.0** (01/12/2026). Atualize `VERSAO` em `regras.js`, `package.json`, `VERSION`,
o rodapé do `index.html` e o README a cada versão.

- Site estático na Vercel (projeto catalogosedisc, https://catalogosedisc.vercel.app/), sem framework; função em
  `api/catalogo.js` (`export default { fetch }`). Cada commit na `main` vai ao ar sozinho.
- O dono pediu (01/12/2026): por enquanto SEM senha no administrador e mudanças direto na `main`.
- Repositório PÚBLICO: nunca subir a tabela interna (custo, licenças, links dos criadores). Ela fica fora daqui.
- `regras.js` é da tela e do servidor: preço, códigos e famílias mudam só ali. O preço bate com a tabela v1.0
  (`testes/precos-v1.json`); mudar a conta = versão nova da tabela, com o OK do dono.
- MakerWorld: `https://api.bambulab.com/v1/design-service/design/<id>` (o makerworld.com barra servidor com Cloudflare).
  Tempo e gramas por perfil (`instances[]`) e por placa (`extention.modelInfo.plates[]`). Foto pelo CDN `*.bblmw.com`
  com `x-oss-process` (corta, converte para WebP). Este ambiente do Claude não alcança o MakerWorld nem a Vercel: teste
  com `scripts/falsos.mjs`.
- O administrador grava pela API do GitHub (blob, tree, commit, ref sem forçar; se a `main` andou, tenta de novo).
- Códigos reservados (`RESERVADOS`): itens só da tabela interna (armas de brinquedo realistas e os Ímãs Pokébola).
- Ícones só em SVG, nada de `alert`/`confirm`/`prompt`, todo texto dinâmico por `esc()`.
