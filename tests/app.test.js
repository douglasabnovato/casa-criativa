/* Testes de integração da Casa Criativa com banco em memória */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { openDatabase } = require("../src/db/connection");
const { createIdeaRepository } = require("../src/ideaRepository");
const { createApp } = require("../src/app");
const { validateIdea } = require("../src/lib/ideaValidation");

/* Cria um app isolado com banco novo */
function buildApp() {
  const db = openDatabase(":memory:");
  const ideas = createIdeaRepository(db);
  return { app: createApp({ ideas }), ideas };
}

const valid = {
  title: "Clube do livro",
  category: "Leitura",
  image: "https://example.com/livro.png",
  description: "Ler um capítulo por dia e conversar com a família no jantar.",
  link: "https://example.com/clube",
};

test("validação recusa URL javascript: e campos curtos", () => {
  const { errors } = validateIdea({ ...valid, link: "javascript:alert(1)", title: "a" });
  assert.ok(errors.link);
  assert.ok(errors.title);
  assert.deepEqual(validateIdea(valid).errors, {});
});

test("banco novo cria tabela e semeia 2 ideias", () => {
  const { ideas } = buildApp();
  assert.equal(ideas.count(), 2);
});

test("banco antigo ws.db migra para o esquema atual (#63)", () => {
  const fs = require("fs");
  const os = require("os");
  const path = require("path");
  const original = path.join(__dirname, "..", "ws.db");
  const antes = fs.readFileSync(original);
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "casa-criativa-wsdb-"));
  const copia = path.join(pasta, "antigo.sqlite");
  fs.copyFileSync(original, copia);
  const db = openDatabase(copia);
  try {
    assert.equal(db.pragma("user_version", { simple: true }), 2);
    const linhas = db.prepare("SELECT title, category, created_at FROM ideas ORDER BY id").all();
    assert.deepEqual(linhas.map((l) => l.title), ["Criar um site de colaboração", "Criar ensino de programação"]);
    assert.ok(linhas.every((l) => l.created_at), "a migração preenche created_at");
    const ideas = createIdeaRepository(db);
    assert.equal(ideas.total({ texto: "programacao" }), 1);
  } finally {
    db.close();
    fs.rmSync(pasta, { recursive: true, force: true });
  }
  assert.ok(fs.readFileSync(original).equals(antes), "o ws.db do repositório não muda");
});

test("limite de 10 envios por minuto: o 11º recebe 429 (#61)", async () => {
  const { app } = buildApp();
  const agente = request.agent(app);
  for (let i = 1; i <= 10; i++) {
    await agente.post("/ideias").type("form").send({ ...valid, title: `Envio ${i}` }).expect(303);
  }
  const res = await agente.post("/ideias").type("form").send({ ...valid, title: "Envio 11" }).expect(429);
  assert.ok(res.headers["ratelimit-policy"] || res.headers.ratelimit, "cabeçalho RateLimit padrão");
  assert.match(res.text, /Muitos envios em pouco tempo/);
  assert.match(res.text, /value="Envio 11"/, "o texto digitado continua no formulário");
});

test("envio sem corpo responde 422 com os erros, sem 500 (#61)", async () => {
  const { app } = buildApp();
  const res = await request(app).post("/ideias").expect(422);
  assert.match(res.text, /id="erro-title"/);
});

test("parâmetro repetido na URL não quebra a lista (#61)", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/ideias?q=a&q=b&categoria=x&categoria=y&pagina=1&pagina=2").expect(200);
  assert.equal(cards(res.text), 2);
});

test("home mostra no máximo as 2 últimas ideias", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Terceira ideia" });
  const res = await request(app).get("/").expect(200);
  assert.match(res.text, /Terceira ideia/);
  assert.equal((res.text.match(/<article class="idea">/g) || []).length, 2);
});

test("POST válido grava e redireciona com 303 (PRG)", async () => {
  const { app, ideas } = buildApp();
  const res = await request(app).post("/ideias").type("form").send(valid).expect(303);
  assert.equal(res.headers.location, "/ideias?criada=1");
  assert.equal(ideas.count(), 3);
  const list = await request(app).get("/ideias?criada=1").expect(200);
  assert.match(list.text, /Ideia cadastrada/);
});

test("POST inválido responde 422 com erros por campo e não grava", async () => {
  const { app, ideas } = buildApp();
  const res = await request(app).post("/").type("form").send({ ...valid, link: "javascript:alert(1)" }).expect(422);
  assert.match(res.text, /aria-invalid="true"/);
  assert.equal(ideas.count(), 2);
});

test("conteúdo é escapado (sem XSS armazenado)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "<script>x</script>" });
  const res = await request(app).get("/ideias").expect(200);
  assert.doesNotMatch(res.text, /<script>x<\/script>/);
});

test("rota inexistente responde 404 e /health responde ok", async () => {
  const { app } = buildApp();
  await request(app).get("/nao-existe").expect(404);
  const res = await request(app).get("/health").expect(200);
  assert.equal(res.body.status, "ok");
});

test("migração preserva ideias válidas de banco legado", () => {
  const Database = require("better-sqlite3");
  const os = require("os");
  const path = require("path");
  const file = path.join(os.tmpdir(), `legado-${Date.now()}.sqlite`);
  const legacy = new Database(file);
  legacy.exec("CREATE TABLE ideas(id INTEGER PRIMARY KEY AUTOINCREMENT, image TEXT, title TEXT, category TEXT, description TEXT, link TEXT)");
  legacy.prepare("INSERT INTO ideas(image,title,category,description,link) VALUES (?,?,?,?,?)").run(valid.image, valid.title, valid.category, valid.description, valid.link);
  legacy.prepare("INSERT INTO ideas(image,title,category,description,link) VALUES (?,?,?,?,?)").run("x", "", "", "", "javascript:1");
  legacy.close();
  const db = openDatabase(file);
  const rows = createIdeaRepository(db).latest(10);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, valid.title);
});

test("filtro por categoria mostra só a categoria escolhida, com contagem", async () => {
  const { app, ideas } = buildApp();
  ideas.create(valid);
  ideas.create({ ...valid, title: "Roda de leitura" });
  const res = await request(app).get("/ideias?categoria=leitura").expect(200);
  assert.equal((res.text.match(/<article class="idea">/g) || []).length, 2);
  assert.match(res.text, /Leitura \(2\)/);
  assert.match(res.text, /aria-current="page">Leitura/);
  const vazio = await request(app).get("/ideias?categoria=Inexistente").expect(200);
  assert.match(vazio.text, /Nenhuma ideia nesta categoria/);
});

/* Conta os cards de ideia no HTML */
const cards = (html) => (html.match(/<article class="idea">/g) || []).length;

test("busca por texto acha no título e na descrição, sem diferenciar maiúsculas (#50)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Clube do livro" });
  ideas.create({ ...valid, title: "Roda de conversa", description: "Contar histórias do LIVRO favorito em família." });
  ideas.create({ ...valid, title: "Ioga na sala", category: "Saúde", description: "Alongar o corpo ao som de música calma." });
  const res = await request(app).get("/ideias?q=livro").expect(200);
  assert.equal(cards(res.text), 2);
  assert.match(res.text, /Clube do livro/);
  assert.match(res.text, /Roda de conversa/);
  assert.doesNotMatch(res.text, /Ioga na sala/);
  assert.match(res.text, /value="livro"/);
  /* Maiúsculas acentuadas também (o lower() do SQLite só trata ASCII) */
  const acento = await request(app).get("/ideias?q=" + encodeURIComponent("MÚSICA")).expect(200);
  assert.match(acento.text, /Ioga na sala/);
  const saude = await request(app).get("/ideias?q=" + encodeURIComponent("SAÚDE")).expect(200);
  assert.equal(cards(saude.text), 0, "a busca não olha a categoria");
});

test("busca ignora acentos nos dois sentidos (#62)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Ioga na sala", category: "Saúde", description: "Alongar o corpo ao som de música calma." });
  const semAcento = await request(app).get("/ideias?q=programacao").expect(200);
  assert.equal(cards(semAcento.text), 1);
  assert.match(semAcento.text, /Fundamentos de Programação/);
  const maiuscula = await request(app).get("/ideias?q=" + encodeURIComponent("MÚSICA")).expect(200);
  assert.match(maiuscula.text, /Ioga na sala/);
  const semAcentoMusica = await request(app).get("/ideias?q=musica").expect(200);
  assert.match(semAcentoMusica.text, /Ioga na sala/);
  /* Acento a mais na busca também casa com o texto sem acento ("exercícios" no seed) */
  const exercicios = await request(app).get("/ideias?q=" + encodeURIComponent("EXERCÍCIOS")).expect(200);
  assert.match(exercicios.text, /Exercícios em casa/);
  const nada = await request(app).get("/ideias?q=" + encodeURIComponent("xadrez açúcar")).expect(200);
  assert.equal(cards(nada.text), 0);
  assert.match(nada.text, /Nenhuma ideia encontrada para “xadrez açúcar”/);
});

test("busca sem resultado mostra aviso e link para ver todas (#50)", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/ideias?q=xadrez").expect(200);
  assert.equal(cards(res.text), 0);
  assert.match(res.text, /Nenhuma ideia encontrada para “xadrez”/);
  assert.match(res.text, /<a href="\/ideias">Ver todas<\/a>/);
});

test("busca trata % e _ como texto, não como curinga (#50)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Desconto de 50% no museu", description: "Visita virtual com 50% de desconto." });
  ideas.create({ ...valid, title: "Jogo da_velha", description: "Montar um tabuleiro com papel e caneta." });
  const pct = await request(app).get("/ideias?q=" + encodeURIComponent("%")).expect(200);
  assert.equal(cards(pct.text), 1);
  assert.match(pct.text, /Desconto de 50% no museu/);
  const sub = await request(app).get("/ideias?q=" + encodeURIComponent("_")).expect(200);
  assert.equal(cards(sub.text), 1);
  assert.match(sub.text, /Jogo da_velha/);
});

test("busca combina com o filtro de categoria e o filtro guarda a busca (#50)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Ler poemas", category: "Leitura" });
  ideas.create({ ...valid, title: "Ler receitas", category: "Cozinha" });
  const res = await request(app).get("/ideias?q=ler&categoria=cozinha").expect(200);
  assert.equal(cards(res.text), 1);
  assert.match(res.text, /Ler receitas/);
  assert.match(res.text, /name="categoria" value="Cozinha"/);
  assert.match(res.text, /href="\/ideias\?categoria=Leitura&amp;q=ler"/);
  const vazio = await request(app).get("/ideias?q=poemas&categoria=Cozinha").expect(200);
  assert.match(vazio.text, /Nenhuma ideia encontrada para “poemas” na categoria Cozinha/);
});

test("com busca, o filtro conta só as ideias que ela acha em cada categoria (#68)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Bolo de caneca", category: "Cozinha" });
  ideas.create({ ...valid, title: "Pão caseiro", category: "Cozinha" });
  ideas.create({ ...valid, title: "Sopa de legumes", category: "Cozinha" });
  ideas.create({ ...valid, title: "Ler poemas", category: "Leitura" });
  const bolo = await request(app).get("/ideias?q=bolo").expect(200);
  assert.match(bolo.text, />Cozinha \(1\)<\/a>/);
  assert.match(bolo.text, />Leitura \(0\)<\/a>/, "sem resultado, a categoria continua no filtro com 0");
  /* A contagem usa a mesma regra da lista: sem acento, e sem depender da categoria escolhida */
  const pao = await request(app).get("/ideias?q=PAO&categoria=Leitura").expect(200);
  assert.match(pao.text, />Cozinha \(1\)<\/a>/);
  assert.match(pao.text, /aria-current="page">Leitura \(0\)<\/a>/);
  const tudo = await request(app).get("/ideias").expect(200);
  assert.match(tudo.text, />Cozinha \(3\)<\/a>/);
});

test("busca só com espaços mostra a lista completa (#50)", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/ideias?q=%20%20").expect(200);
  assert.equal(cards(res.text), 2);
  assert.match(res.text, /Todas as ideias/);
});

/* Cria 45 ideias ("Ideia 01" a "Ideia 45"); com as 2 do seed, são 47 (3 páginas de 20) */
function com45Ideias() {
  const ctx = buildApp();
  for (let i = 1; i <= 45; i++) {
    const n = String(i).padStart(2, "0");
    ctx.ideas.create({ ...valid, title: `Ideia ${n}`, category: i % 2 ? "Leitura" : "Cozinha" });
  }
  return ctx;
}

/* Títulos dos cards, na ordem da página */
const titulos = (html) => [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);

test("lista mostra 20 ideias por página, das mais novas para as mais antigas (#60)", async () => {
  const { app } = com45Ideias();
  const p1 = await request(app).get("/ideias").expect(200);
  assert.equal(cards(p1.text), 20);
  assert.equal(titulos(p1.text)[0], "Ideia 45");
  assert.match(p1.text, /<nav id="paginacao" aria-label="Paginação">/);
  assert.match(p1.text, /Página 1 de 3/);
  assert.doesNotMatch(p1.text, /rel="prev"/);
  assert.match(p1.text, /<a href="\/ideias\?pagina=2" rel="next">Próxima<\/a>/);

  const p2 = await request(app).get("/ideias?pagina=2").expect(200);
  const t2 = titulos(p2.text);
  assert.equal(t2.length, 20);
  assert.equal(t2[0], "Ideia 25");
  assert.equal(t2[19], "Ideia 06");
  assert.match(p2.text, /<a href="\/ideias" rel="prev">Anterior<\/a>/);
  assert.match(p2.text, /<a href="\/ideias\?pagina=3" rel="next">Próxima<\/a>/);

  const p3 = await request(app).get("/ideias?pagina=3").expect(200);
  assert.equal(cards(p3.text), 7);
  assert.match(p3.text, /Página 3 de 3/);
  assert.match(p3.text, /Fundamentos de Programação/);
  assert.doesNotMatch(p3.text, /rel="next"/);
});

test("paginação guarda a busca e a categoria nos links (#60)", async () => {
  const { app } = com45Ideias();
  const res = await request(app).get("/ideias?q=ideia&categoria=Leitura").expect(200);
  assert.equal(cards(res.text), 20);
  assert.match(res.text, /Página 1 de 2/);
  assert.match(res.text, /href="\/ideias\?q=ideia&amp;categoria=Leitura&amp;pagina=2" rel="next"/);
  const p2 = await request(app).get("/ideias?q=ideia&categoria=Leitura&pagina=2").expect(200);
  assert.equal(cards(p2.text), 3);
  assert.match(p2.text, /href="\/ideias\?q=ideia&amp;categoria=Leitura" rel="prev"/);
});

test("página fora do intervalo ou inválida não dá erro (#60)", async () => {
  const { app } = com45Ideias();
  const alta = await request(app).get("/ideias?pagina=999").expect(200);
  assert.match(alta.text, /Página 3 de 3/);
  assert.equal(cards(alta.text), 7);
  for (const valor of ["abc", "0", "-1", "1.5", ""]) {
    const res = await request(app).get("/ideias?pagina=" + encodeURIComponent(valor)).expect(200);
    assert.match(res.text, /Página 1 de 3/, `pagina=${valor}`);
  }
});

test("lista com uma página só não mostra a paginação (#60)", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/ideias?pagina=2").expect(200);
  assert.equal(cards(res.text), 2);
  assert.doesNotMatch(res.text, /aria-label="Paginação"/);
});

test("lista de ideias segue a ordem de títulos h1, h2, h3", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/ideias").expect(200);
  const corpo = res.text.replace(/<div id="modal"[\s\S]*$/, "");
  const niveis = [...corpo.matchAll(/<h([1-6])/g)].map((m) => Number(m[1]));
  niveis.forEach((n, i) => assert.ok(i === 0 || n - niveis[i - 1] <= 1, `salto de h${niveis[i - 1]} para h${n}`));
  assert.match(res.text, /<main id="conteudo">\s*<section id="title">/);
});

test("home marca cabeçalho e rodapé como landmarks", async () => {
  const { app } = buildApp();
  const res = await request(app).get("/").expect(200);
  assert.match(res.text, /<header role="banner">/);
  assert.match(res.text, /role="contentinfo"/);
});

test("falha no banco responde 500 com a página de erro", async () => {
  const quebrado = { latest: () => { throw new Error("banco fora"); }, count: () => 0, categories: () => [] };
  const app = createApp({ ideas: quebrado });
  const original = console.error;
  console.error = () => {};
  try {
    const res = await request(app).get("/").expect(500);
    assert.match(res.text, /Não foi possível concluir agora/);
    assert.match(res.text, /Voltar ao início/);
  } finally {
    console.error = original;
  }
});

test("500 caracteres com quebra de linha cabem, e caractere de controle não derruba", async () => {
  const { app, ideas } = buildApp();
  const description = "a".repeat(249) + "\r\n" + "b".repeat(250);
  assert.deepEqual(validateIdea({ ...valid, description }).errors, {});
  await request(app).post("/ideias").type("form").send({ ...valid, description }).expect(303);
  await request(app).post("/ideias").type("form").send({ ...valid, title: "\u0000Jogo" }).expect(303);
  assert.equal(ideas.latest(1)[0].title, "Jogo");
  await request(app).post("/ideias").type("form").send({ ...valid, title: "😀a" }).expect(422);
});

test("endereço com mais de 500 caracteres é recusado no servidor", () => {
  const { errors } = validateIdea({ ...valid, link: "https://example.com/" + "a".repeat(500) });
  assert.match(errors.link, /até 500 caracteres/);
});

test("envio grande demais responde 413 com página própria, sem 500", async () => {
  const { app } = buildApp();
  const res = await request(app).post("/ideias").type("form").send({ ...valid, description: "a".repeat(11000) }).expect(413);
  assert.match(res.text, /Não foi possível ler o envio/);
});
test("dois envios iguais seguidos gravam uma ideia só, e mais tarde a mesma ideia cabe de novo (#81)", async () => {
  const { openDatabase } = require("../src/db/connection");
  const db = openDatabase(":memory:");
  const ideas = createIdeaRepository(db);
  const app = createApp({ ideas });
  const antes = ideas.count();
  for (let i = 0; i < 2; i++) {
    const res = await request(app).post("/ideias").type("form").send(valid);
    /* A repetição também dá certo para quem enviou: a ideia está na lista */
    assert.equal(res.status, 303);
    assert.equal(res.headers.location, "/ideias?criada=1");
  }
  assert.equal(ideas.count(), antes + 1);

  /* Um campo diferente já é outra ideia */
  for (const campo of Object.keys(valid)) {
    await request(app).post("/ideias").type("form").send({ ...valid, [campo]: `${valid[campo]}2` });
  }
  assert.equal(ideas.count(), antes + 1 + Object.keys(valid).length);

  /* Gravou, a resposta se perdeu e a falha só apareceu aos 90 segundos: sobram mais de 3 minutos para tentar de novo sem repetir (#88) */
  const passaram = (segundos) => db.prepare("UPDATE ideas SET created_at = datetime('now', ?)").run(`-${segundos} seconds`);
  passaram(290);
  await request(app).post("/ideias").type("form").send(valid).expect(303);
  assert.equal(ideas.count(), antes + 1 + Object.keys(valid).length);

  /* Depois de 5 minutos, repetir é escolha da pessoa */
  passaram(301);
  await request(app).post("/ideias").type("form").send(valid);
  assert.equal(ideas.count(), antes + 2 + Object.keys(valid).length);
});

/* Nomes e totais do filtro, na ordem da tela */
const filtros = (html) => [...html.matchAll(/<a href="\/ideias\?categoria=[^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
const marcado = (html) => html.match(/<a href="\/ideias\?categoria=[^"]*" aria-current="page">([^<]+)<\/a>/)?.[1];

test("categoria com e sem acento é um filtro só, com a soma e todas as ideias (#82)", async () => {
  /* O banco novo já traz uma ideia de "Saúde" e uma de "Estudo" */
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Sem acento", category: "saude" });
  ideas.create({ ...valid, title: "Em maiúsculas", category: "SAÚDE" });
  const lista = await request(app).get("/ideias").expect(200);
  assert.deepEqual(filtros(lista.text), ["Estudo (1)", "Saúde (3)"]);

  /* A forma guardada num endereço antigo continua valendo e marca o filtro */
  for (const forma of ["Saúde", "saude", "SAÚDE", "sau\u0301de"]) {
    const res = await request(app).get(`/ideias?categoria=${encodeURIComponent(forma)}`).expect(200);
    for (const titulo of ["Exercícios em casa", "Sem acento", "Em maiúsculas"]) assert.match(res.text, new RegExp(titulo), `${titulo} em ${forma}`);
    assert.doesNotMatch(res.text, /Fundamentos de Programação/);
    assert.equal(marcado(res.text), "Saúde (3)");
    assert.match(res.text, /Ideias da categoria Saúde</);
  }
  /* A busca soma dentro do mesmo filtro, e uma forma que ela não acha não some com o nome */
  const busca = await request(app).get("/ideias?q=acento").expect(200);
  assert.deepEqual(filtros(busca.text), ["Estudo (0)", "Saúde (1)"]);
});

test("o filtro mostra o nome mais usado e, no empate, o da ideia mais antiga (#82)", async () => {
  const { app, ideas } = buildApp();
  ideas.create({ ...valid, title: "Panela velha", category: "culinaria" });
  ideas.create({ ...valid, title: "Panela nova", category: "Culinária" });
  const empate = await request(app).get("/ideias").expect(200);
  assert.ok(filtros(empate.text).includes("culinaria (2)"), "empate: vale o da ideia mais antiga");
  ideas.create({ ...valid, title: "Panela de barro", category: "Culinária" });
  const maioria = await request(app).get("/ideias").expect(200);
  assert.ok(filtros(maioria.text).includes("Culinária (3)"), "vale o mais usado");
});

/* Fim de app.test.js */
