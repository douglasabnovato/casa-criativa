# Histórico do README

Trechos que saíram do README em 25/12/2026, sem mudança no texto. O estado atual está no README e no MVP.md.

> **Projeto de estudo (N1).** Estado conferido em 18/11/2026: o link do Render não respondeu e ficou fora deste README. O estado atual está em "Estado e próximos passos", abaixo, e em [docs/MVP.md](MVP.md).

## Estado e próximos passos (revisto em 11/12/2026)

Projeto de estudo (N1): 10 de 10 critérios aplicáveis atendidos. **Finalizado**: sim. A `master` está protegida (exige PR e os checks `raiz` e `interface`). O app não tem tema escuro próprio.

**O que foi feito**
- 06/11 (PRs #52 e #53): filtro por categoria, landmarks e ordem de títulos, teste da página 500, CI nos PRs para `developer/**`, arquivos legados removidos.
- 07/11 (PRs #54 e #57): testes de interface com Playwright no CI, cobrindo o cadastro pelo modal, o filtro, o erro de link e o teclado (#48); axe em `/`, `/ideias` e 404, com o modal aberto e com erros (#49); Tab preso dentro do modal aberto.
- 16/11 (PR #59): busca por texto em `/ideias` (#50); `better-sqlite3` 12 e testes também no Node 24 (#51); testes de interface em 375 px, sem rolagem horizontal (#55); `docs/DEPLOY.md` revisto. O projeto "escuro" do Playwright saiu: ele repetia a tela clara.
- 18/11 (PR #66, na `master` desde 19/11 pelo [PR #67](https://github.com/douglasabnovato/casa-criativa/pull/67), run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master` verde): paginação da lista, 20 por página (#60); Express 5 e `express-rate-limit` 8 (#61); busca sem diferenciar acentos (#62); `ws.db` mantido como exemplo de migração, com teste (#63).

**O que queremos fazer**
- [#68](https://github.com/douglasabnovato/casa-criativa/issues/68) Fazer as contagens do filtro respeitarem a busca.
- [#70](https://github.com/douglasabnovato/casa-criativa/issues/70) Medir a busca e a paginação com 1.000 ideias.
- [#47](https://github.com/douglasabnovato/casa-criativa/issues/47) Decidir a publicação: o link do Render não respondeu em 16/11, 18/11 nem 11/12/2026 (responsável).

**Onde está a documentação**
- [docs/MVP.md](MVP.md): critérios, evidências e estado.
- [docs/PLANO-DE-ACAO.md](PLANO-DE-ACAO.md): seção "Ciclo de 16/11/2026", com pesquisa, backlog e engenharia.
- [docs/DEPLOY.md](DEPLOY.md): passo a passo da publicação no Render.
