<h1 align="center">Casa Criativa</h1>

<p align="center">Catálogo colaborativo de ideias de atividades para fazer em casa.</p>

<p align="center">
  <img alt="Início no computador: a apresentação, os botões Adicionar ideia e Ver ideias e duas ideias cadastradas, Exercícios em casa e Fundamentos de Programação" src="./docs/imagens/tela-computador-2026-12-26.png" width="620">
  <img alt="O início no celular, com a apresentação em cima e as ideias embaixo" src="./docs/imagens/tela-celular-2026-12-26.png" width="190">
</p>
<p align="center"><sub>Capturas de 26/12/2026, da versão deste README rodando no computador, em 1366 px e 375 px, com as ideias de exemplo do projeto.</sub></p>

> **Projeto de estudo, ainda fora do ar.** Para ver, rode no computador (seção "Como rodar"). A publicação espera decisão (#47).

Critérios, testes e medições: [docs/MVP.md](docs/MVP.md). O ciclo de 18/11/2026 está na `master` desde 19/11/2026 ([PR #67](https://github.com/douglasabnovato/casa-criativa/pull/67)). O que falta: [próximos passos](https://github.com/douglasabnovato/casa-criativa/issues?q=is%3Aissue+is%3Aopen+label%3Aproximo-passo) e [todas as issues abertas](https://github.com/douglasabnovato/casa-criativa/issues). Ciclos anteriores: [docs/HISTORICO.md](docs/HISTORICO.md).

## 🧠 O que aprendi

> Proposta de 01/11/2026, escrita a partir do código e das dependências. Ajuste com a sua experiência.

- Renderizar páginas no servidor com Express e Nunjucks.
- Guardar ideias em SQLite com `better-sqlite3`.
- Escapar conteúdo e aceitar somente links `http(s)`.
- Limitar envios e testar com `node --test`.

## Problema e proposta

Quem passa longos períodos em casa procura o que fazer. A Casa Criativa reúne ideias (cursos, brincadeiras, filmes, livros) cadastradas pela própria comunidade.

- **Público:** famílias e estudantes em casa.
- **Métrica de sucesso:** ideias cadastradas por semana (`GET /health` mostra o total).

## Funcionalidades

- Home com as 2 ideias mais recentes e lista completa em `/ideias`, 20 por página, com filtro por categoria e busca por texto no título e na descrição; nenhum dos dois diferencia maiúsculas nem acentos.
- Cadastro com validação no navegador e no servidor (erros por campo, foco no primeiro erro).
- Com o site lento, dois toques em "Salvar" cadastram uma ideia só; depois de 8 segundos, um aviso diz que ainda está salvando; se falhar, ou ficar 90 segundos sem resposta, o texto continua no formulário. A mesma ideia enviada de novo em menos de 5 minutos não se repete.
- Somente links `http(s)`; conteúdo escapado; limite de 10 envios por minuto.
- Páginas próprias para 404 e 500.

## Stack

Node 22 e 24 · Express 5 · Nunjucks · SQLite (better-sqlite3) · helmet · node:test + supertest · Playwright + axe-core.

## Como rodar

```sh
npm ci
npm run dev            # http://localhost:3000; para usar um .env: node --env-file=.env src/server.js
npm test               # testes de unidade
npx playwright install chromium   # uma vez
node tests/medir-busca.js  # tempo de /ideias com 1.000 ideias inventadas
npm run test:e2e       # testes no navegador (fluxo, axe e layout, em 1280 px e 375 px)
```

O `ws.db` é o banco da versão do workshop, mantido como exemplo de migração (ADR-006 em [docs/ARQUITETURA.md](docs/ARQUITETURA.md)). Para ver as ideias dele, abra uma cópia, porque a migração altera o arquivo aberto:

```sh
mkdir -p data && cp ws.db data/antigo.sqlite
DATABASE_FILE=./data/antigo.sqlite npm run dev
```

A migração converte a tabela e descarta as linhas inválidas.

## Publicação

- **Publicação:** Fora do ar desde a conferência de 31/10/2026, sem resposta também em 06/11, 16/11, 18/11 e 11/12/2026 (#47); para ver o projeto, rode localmente (seção "Como rodar"). O `render.yaml` continua no repositório.
- GitHub Pages não serve aqui: o projeto tem servidor Express e banco SQLite, e o Pages só publica arquivos estáticos.
- O SQLite de produção fica em `/tmp/casa-criativa.sqlite`: as ideias cadastradas **somem a cada reinício ou deploy** e o banco volta às 2 ideias iniciais.
- Passo a passo completo: [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentação

- [docs/ANALISE.md](docs/ANALISE.md) · [docs/ARQUITETURA.md](docs/ARQUITETURA.md) · [docs/PLANO-DE-ACAO.md](docs/PLANO-DE-ACAO.md) · [docs/DEPLOY.md](docs/DEPLOY.md)

Projeto iniciado no workshop Rocketseat (Mayk Brito) e evoluído por [@douglasabnovato](https://github.com/douglasabnovato).
