# MVP — casa-criativa

> Criado em 02/11/2026. Revisto em 11/12/2026 (evidência da `master`, #69); antes, em 18/11/2026 (ciclo de 18/11/2026). **Nível: Estudo (N1).** Os critérios 5 e 7 não se aplicam ao N1 e saem da conta. Testado no Windows com Node 24.22.1 e no CI com Node 22 e 24 no `ubuntu-latest`. Não houve teste com pessoas nem em aparelho real. O app não tem tema escuro próprio (o CSS não tem `prefers-color-scheme`), então não há teste em modo escuro.

**Resumo:** 10 de 10 aplicáveis atendidos
**Finalizado:** sim

Antes deste ciclo, pela mesma régua: 10 de 10. Nenhum critério mudou de situação; as evidências dos critérios 3, 6, 8, 9, 10, 11 e 12 foram refeitas com a paginação, a busca sem acentos e o Express 5.

## Critérios (18/11/2026)

| # | Critério | Como verificar | Situação | Evidência e data |
|---|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: quem está em casa acha e compartilha ideias de atividades. | README, seção "Problema e proposta", 16/11/2026 |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: seção "Hipótese", com meta e "saberemos quando"; sem validação com pessoas. | Este arquivo, 16/11/2026 |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Atende: no navegador (Chromium, Playwright 1.63), em 1280 px e em 375 px, o teste abre o modal por "+ Adicionar ideia", preenche os 5 campos, salva, vê "Ideia cadastrada" e o título em `/ideias`, cadastra uma segunda categoria e acha a ideia pelo filtro; acha uma ideia pela busca por texto só com o teclado, também sem acento ("programacao"); vai à página 2 da lista e volta, também com a categoria; link `javascript:` mostra o erro no campo com foco nele. | `npm run test:e2e` no job `interface` do run [44407684179](https://github.com/douglasabnovato/casa-criativa/actions/runs/44407684179) (PR #66) e local, 40 de 40, 18/11/2026; no job `interface` do run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master`, 40 passed, 19/11/2026 |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: seção "Fora do MVP". | Este arquivo, 16/11/2026 |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1). | Decisão 2 do processo |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: 404, 500 (banco que falha), lista vazia, filtro sem resultado, busca sem resultado, página fora do intervalo (`?pagina=999` e `?pagina=abc`), POST sem corpo (422) e 11º envio no minuto (429) com teste; no navegador, envio inválido não sai e o foco vai ao campo com erro. A página é renderizada no servidor, sem estado de carregamento no cliente. | `npm test` 26 de 26 e `npm run test:e2e` 40 de 40, run [44407684179](https://github.com/douglasabnovato/casa-criativa/actions/runs/44407684179), 18/11/2026; os mesmos números no run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master`, 19/11/2026 |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). | Decisão 2 do processo |
| 8 | Acessibilidade básica | axe e teclado | Atende: axe (todas as regras, qualquer gravidade) sem violações em `/`, `/ideias`, `/ideias?pagina=2`, busca com e sem resultado e 404, com o modal fechado, aberto e com erros, em 1280 px e em 375 px; sem rolagem horizontal nas duas larguras; Tab e Shift+Tab ficam dentro do modal; Esc devolve o foco. O app não tem tema escuro próprio. | `tests/e2e/axe.spec.js`, `fluxo.spec.js` e `layout.spec.js` no run [44407684179](https://github.com/douglasabnovato/casa-criativa/actions/runs/44407684179), 18/11/2026, e no run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master`, 19/11/2026 |
| 9 | Segurança e conformidade | Riscos decididos | Atende: Express 5 e `express-rate-limit` 8 (#61); `npm audit --omit=dev` com 0 vulnerabilidades (local e no job `raiz-node-24`); 0 alertas abertos do Dependabot; `ws.db` sem dado pessoal, mantido como exemplo de migração (ADR-006, #63); CSP do `helmet`; só links `http(s)`; nenhum segredo no código. | `npm audit --omit=dev` e `gh api repos/douglasabnovato/casa-criativa/dependabot/alerts?state=open` (0), 18/11/2026; `npm audit --omit=dev` com 0 vulnerabilidades no job `raiz-node-24` do run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master`, 19/11/2026 (nos jobs `raiz` e `interface`, o 0 vem do `npm ci`, que conta também as dependências de desenvolvimento) |
| 10 | Entrega confiável | CI verde antes de entrar na principal | Atende: o workflow `CI` roda em PR e push para `master` e `developer/**`; a `master` está protegida (exige PR e os checks `raiz` e `interface`, bloqueia force push e exclusão). | `gh api repos/douglasabnovato/casa-criativa/rules/branches/master`: `deletion`, `non_fast_forward`, `pull_request` e `required_status_checks`, 18/11/2026 |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: 26 testes de unidade (Node 22 e 24) e 40 de interface (20 por largura) no CI, sem `skipped`. | Run [44407684179](https://github.com/douglasabnovato/casa-criativa/actions/runs/44407684179), `# skipped 0`, 18/11/2026; run [44526752709](https://github.com/douglasabnovato/casa-criativa/actions/runs/44526752709) da `master`: 26 de 26 no Node 22 e no 24, 0 skipped, e 40 passed na interface, 19/11/2026 |
| 12 | Documentação honesta | O README ensina a rodar | Atende: comandos conferidos com o `package.json` (`npm test`, `npm run test:e2e`, `npm run dev`); `docs/DEPLOY.md` revisto; README ensina a abrir uma cópia do `ws.db`; link publicado fora do README porque não respondeu. | README e `docs/DEPLOY.md`, 18/11/2026 |

## Tempo de `/ideias` com 1.000 ideias (02/01/2027, #70)

Mediana de 5 execuções, pedido completo no servidor local. 1.000 ideias inventadas, 250 delas com "programação", num banco temporário. Máquina local: Windows 11, i7-12650H, Node 22.23.4. Para repetir: `node tests/medir-busca.js`.

| Pedido | Descrição de 150 letras | Descrição de 500 letras (o máximo) |
|---|---|---|
| `/ideias` | 25 ms | 24 ms |
| `/ideias?q=programacao` | 34 ms | 31 ms |
| `/ideias?q=programacao&pagina=3` | 29 ms | 35 ms |
| `/ideias?q=semresultado` | 50 ms | 63 ms |

Tudo abaixo do limite de 200 ms da #70, então não há issue de desempenho a abrir. O primeiro pedido depois de ligar o servidor levou até 129 ms. Com 10.000 ideias, as buscas passam do limite (de 236 a 533 ms).

Não medido: o CI, um servidor gratuito (com bem menos processador) e várias pessoas ao mesmo tempo.

## Hipótese

Acreditamos que, com cadastro em até 3 passos e busca por categoria ou por texto, uma pessoa acha uma ideia em até 2 ações (digitar e Enter, ou 1 clique no filtro). Saberemos quando o teste no navegador, em 1280 px e em 375 px, cadastrar uma ideia e achá-la pelo filtro e pela busca, com o CI verde. Meta de estudo: praticar Node com SQLite; não há teste com pessoas.

## Fora do MVP

Contas, curtidas, moderação, tema escuro e banco persistente na hospedagem.

## Neste ciclo (18/11/2026)

Paginação da lista, 20 por página (#60); Express 5 e `express-rate-limit` 8 (#61); busca sem diferenciar acentos (#62); `ws.db` mantido como exemplo de migração, com teste (#63). PR #66, na `master` desde 19/11/2026 (PR #67).

Ciclo anterior (16/11/2026): `better-sqlite3` 12 e CI também no Node 24 (#51), testes de interface em 375 px (#55), busca por texto (#50), `docs/DEPLOY.md` revisto. Detalhes em [PLANO-DE-ACAO.md](PLANO-DE-ACAO.md), seção "Ciclo de 16/11/2026".

## Busca e paginação com 1.000 ideias (#70)

Medição local em 27/12/2026 (UTC), Windows x64, Node.js 24.24.0. Para repetir após `npm ci`, rode `node --test tests/desempenho.test.js`. O teste também faz parte de `npm test`.

O banco SQLite em memória contém 1.000 ideias. A busca por `programacao` encontra “programação” no título de 50 ideias e na descrição de outras 50. Cada tempo inclui a requisição local com Supertest, as consultas e a renderização do HTML pelo Express, sem a criação do banco nem a carga dos dados.

| Rota | Mediana de 5 requisições |
|---|---:|
| `/ideias` | 15,96 ms |
| `/ideias?q=programacao` | 22,87 ms |
| `/ideias?q=programacao&pagina=3` | 22,16 ms |

As três medianas ficaram abaixo de 200 ms nesta máquina. O teste confere a página e os 20 cartões de cada resposta e registra os tempos sem impor um limite ao CI.

## Histórico

- 25/12/2026 (na `master` desde 28/12/2026, [PR #77](https://github.com/douglasabnovato/casa-criativa/pull/77)): `semver` 7.8.6 no lock (`npm audit --package-lock-only`: 0) e README com os ciclos antigos em `HISTORICO.md`. Resumo segue 10 de 10.
- 11/12/2026: os critérios 3, 6, 8, 9 e 11 passam a citar também o run 44526752709 da `master` (PR #67, 19/11/2026), com os mesmos números do run do PR #66; #60, #61, #62 e #63 fechadas em 19/11/2026. Situação e resumo sem mudança.

### Tabela de 16/11/2026 (ciclo de 16/11/2026): 10 de 10 aplicáveis atendidos

| # | Critério | Como verificar | Situação | Evidência e data |
|---|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: quem está em casa acha e compartilha ideias de atividades. | README, seção "Problema e proposta", 16/11/2026 |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: seção "Hipótese", com meta e "saberemos quando"; sem validação com pessoas. | Este arquivo, 16/11/2026 |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Atende: no navegador (Chromium, Playwright 1.63), em 1280 px e em 375 px, o teste abre o modal por "+ Adicionar ideia", preenche os 5 campos, salva, vê "Ideia cadastrada" e o título em `/ideias`, cadastra uma segunda categoria e acha a ideia pelo filtro; acha uma ideia pela busca por texto só com o teclado; link `javascript:` mostra o erro no campo com foco nele. | `npm run test:e2e` no job `interface` do run [43802116381](https://github.com/douglasabnovato/casa-criativa/actions/runs/43802116381) (PR #59) e local, 36 de 36, 16/11/2026 |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: seção "Fora do MVP". | Este arquivo, 16/11/2026 |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1). | Decisão 2 do processo |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: 404, 500 (banco que falha), lista vazia, filtro sem resultado e busca sem resultado com teste; no navegador, envio inválido não sai e o foco vai ao campo com erro. A página é renderizada no servidor, sem estado de carregamento no cliente. | `npm test` 17 de 17 e `npm run test:e2e` 36 de 36, run [43802116381](https://github.com/douglasabnovato/casa-criativa/actions/runs/43802116381), 16/11/2026 |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). | Decisão 2 do processo |
| 8 | Acessibilidade básica | axe e teclado | Atende: axe (todas as regras, qualquer gravidade) sem violações em `/`, `/ideias`, busca com e sem resultado e 404, com o modal fechado, aberto e com erros, em 1280 px e em 375 px; sem rolagem horizontal nas duas larguras; Tab e Shift+Tab ficam dentro do modal; Esc devolve o foco. O app não tem tema escuro próprio. | `tests/e2e/axe.spec.js`, `fluxo.spec.js` e `layout.spec.js` no run [43802116381](https://github.com/douglasabnovato/casa-criativa/actions/runs/43802116381), 16/11/2026 |
| 9 | Segurança e conformidade | Riscos decididos | Atende: `npm audit --omit=dev` com 0 vulnerabilidades (local e no job `raiz-node-24`); 0 alertas abertos do Dependabot; `ws.db` sem dado pessoal; CSP do `helmet`; só links `http(s)`; nenhum segredo no código. | `npm audit --omit=dev` e `gh api repos/douglasabnovato/casa-criativa/dependabot/alerts?state=open` (0), 16/11/2026 |
| 10 | Entrega confiável | CI verde antes de entrar na principal | Atende: o workflow `CI` roda em PR e push para `master` e `developer/**`; a `master` está protegida (exige PR e os checks `raiz` e `interface`, bloqueia force push e exclusão). | `gh api repos/douglasabnovato/casa-criativa/rulesets/26932508`: ruleset `principal-protegida` ativo, 16/11/2026 |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: 17 testes de unidade (Node 22 e 24) e 36 de interface (18 por largura) no CI, sem `skipped`. | Run [43802116381](https://github.com/douglasabnovato/casa-criativa/actions/runs/43802116381), 16/11/2026 |
| 12 | Documentação honesta | O README ensina a rodar | Atende: comandos conferidos com o `package.json` (`npm test`, `npm run test:e2e`, `npm run dev`); `docs/DEPLOY.md` revisto; link publicado fora do README porque não respondeu. | README e `docs/DEPLOY.md`, 16/11/2026 |

### Tabela de 09/11/2026 (ciclo de 07/11/2026): 10 de 10 aplicáveis atendidos

Correção de 16/11/2026: os critérios 3, 8 e 11 citavam "modos claro e escuro", mas o app não tem tema escuro próprio; o projeto "escuro" repetia a tela clara.

| # | Critério | Como verificar | Situação | Evidência e data |
|---|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: quem está em casa acha e compartilha ideias de atividades. | README, 06/11/2026 |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: seção "Hipótese"; sem validação com pessoas. | 06/11/2026 |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Atende: no navegador (Chromium, Playwright 1.63), o teste abre o modal por "+ Adicionar ideia", preenche os 5 campos, salva, vê "Ideia cadastrada" e o título em `/ideias`, cadastra uma segunda categoria e acha a ideia pelo filtro; link `javascript:` mostra o erro no campo com foco nele; Esc fecha e devolve o foco. Modos claro e escuro. | `npm run test:e2e` no CI do PR #54 e local, 09/11/2026 |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: seção "Fora do MVP". | 06/11/2026 |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1). | Decisão 2 do processo |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: 404, 500 (banco que falha), lista vazia e filtro sem resultado com teste; no navegador, envio inválido não sai e o foco vai ao campo com erro. | `npm test` 12 de 12 e `test:e2e`, 09/11/2026 |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). | Decisão 2 do processo |
| 8 | Acessibilidade básica | axe e teclado | Atende: axe (todas as regras, qualquer gravidade) sem violações em `/`, `/ideias` e 404, com o modal fechado, aberto e com erros, nos modos claro e escuro; Tab e Shift+Tab ficam dentro do modal (novo neste ciclo); Esc devolve o foco. | `tests/e2e/axe.spec.js` e `fluxo.spec.js` no CI do PR #54, 09/11/2026 |
| 9 | Segurança e conformidade | Riscos decididos | Atende: `npm audit --omit=dev` sem alertas; `ws.db` sem dado pessoal; CSP do `helmet`; só links `http(s)`. | 06/11/2026 |
| 10 | Entrega confiável | CI verde antes de entrar na principal | Atende: o workflow `CI` (testes de unidade e de interface) roda em PR e push para `master` e `developer/**`; a `master` está protegida (exige PR, bloqueia force push e exclusão). | `gh api repos/douglasabnovato/casa-criativa/rulesets`: ruleset `principal-protegida` ativo, 10/11/2026; #46 |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: 12 testes de unidade e 20 de interface (10 por modo de cor) no CI. | CI do PR #54, 09/11/2026 |
| 12 | Documentação honesta | O README ensina a rodar | Atende: comandos conferidos com o `package.json`, inclusive `npm run test:e2e`; estado do ciclo de 07/11. | README, 09/11/2026 |

### 06/11/2026 (ciclo de 03/11/2026)

> Criado em 02/11/2026. Revisto em 06/11/2026 (ciclo de 03/11). **Nível: Estudo (N1).** Meta: N1. Testado no Windows com Node 24 (com `better-sqlite3` 12 instalado só no clone de teste, ver #51) e no CI com Node 22. Não houve teste com pessoas nem em aparelho real.

### Tabela de 06/11/2026: 7 de 10 aplicáveis atendidos

Régua N1: os critérios 5 e 7 são "Não se aplica (N1)" e saem do denominador. Antes deste ciclo, pela mesma régua: 6 de 10 (o critério 10 passava por "Atende" sem a principal protegida).

| # | Critério | Como verificar | Situação (06/11/2026) |
|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: quem está em casa acha e compartilha ideias de atividades. |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: seção 2; ainda sem validação com pessoas. |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Parcial: telas no navegador com SQLite local; o envio do formulário só tem teste com `supertest`. Teste no navegador: #48. |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: seção 3. |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1). |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: 404, 500 (banco que falha), lista vazia e filtro sem resultado têm teste automático (`tests/app.test.js`, 12 testes). |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). |
| 8 | Acessibilidade básica | axe e teclado | Parcial: landmarks na home (`banner`, `contentinfo`), título da lista dentro do `main` e ordem h1 → h2 → h3 corrigidos, com teste de HTML. O axe não foi rodado de novo: #49. |
| 9 | Segurança e conformidade | Riscos decididos | Atende: `npm audit --omit=dev` sem alertas em 02/11. `ws.db` tem 2 ideias, sem dado pessoal. Servidor e banco legados (`server.js`, `db.js`) saíram em 06/11. |
| 10 | Entrega confiável | CI verde antes de entrar na principal | Parcial: CI verde nos PRs, agora também para `developer/**`; a `master` segue sem proteção (#46). |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: 12 testes no CI. |
| 12 | Documentação honesta | O README ensina a rodar | Atende: comandos conferidos com o `package.json`; aviso de estudo; link publicado fora do README porque não respondeu (#47). |

Finalizado: não. Faltam os critérios 3 (#48) e 8 (#49), que o código resolve. O critério 10 depende do responsável (#46).

#### Hipótese (proposta)

Praticar Node com SQLite: adicionar uma ideia em até 3 passos e achá-la pela categoria em 1 clique.

#### Fora do MVP

Contas, curtidas e moderação.

#### Ciclo de 03/11/2026 (06/11/2026)

Filtro por categoria com contagem, landmarks e ordem de títulos, teste da página 500, CI nos PRs para `developer/**` e remoção dos arquivos legados. Detalhes em [PLANO-DE-ACAO.md](PLANO-DE-ACAO.md).
