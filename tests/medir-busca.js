/* Mede /ideias com muitas ideias inventadas, num banco temporário (#70). Uso: node tests/medir-busca.js [ideias] [letras da descrição] */
process.env.NODE_ENV = "production";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { openDatabase } = require("../src/db/connection");
const { createIdeaRepository } = require("../src/ideaRepository");
const { createApp } = require("../src/app");

const IDEIAS = Number(process.argv[2]) || 1000;
const LETRAS = Number(process.argv[3]) || 150;
const EXECUCOES = 5;
const CAMINHOS = ["/ideias", "/ideias?q=programacao", "/ideias?q=programacao&pagina=3", "/ideias?q=semresultado"];

/* Uma em cada quatro ideias fala de programação, para a busca ter mais de 3 páginas */
function criarIdeias(db) {
  const insert = db.prepare(
    "INSERT INTO ideas(title, category, image, description, link) VALUES (?, ?, 'https://example.com/i.png', ?, 'https://example.com/')"
  );
  const categorias = ["Estudo", "Leitura", "Cozinha", "Música", "Jardim", "Jogos"];
  db.transaction(() => {
    for (let i = 1; i <= IDEIAS; i++) {
      const assunto = i % 4 === 0 ? "programação" : "atividade";
      insert.run(`Ideia de ${assunto} ${i}`, categorias[i % categorias.length], "Reunir a família, separar o material e começar. ".repeat(50).slice(0, LETRAS));
    }
  })();
}

async function medir(url) {
  const inicio = performance.now();
  const resposta = await fetch(url);
  const html = await resposta.text();
  const tempo = performance.now() - inicio;
  if (resposta.status !== 200) throw new Error(`${url}: ${resposta.status}`);
  return { tempo, kb: html.length / 1024 };
}

async function main() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "casa-criativa-medida-"));
  const db = openDatabase(path.join(pasta, "medida.sqlite"));
  let server;
  try {
    criarIdeias(db);
    const ideas = createIdeaRepository(db);
    server = createApp({ ideas }).listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    console.log(`${ideas.count()} ideias, descrição de ${LETRAS} letras, ${EXECUCOES} execuções; ${os.cpus()[0].model.trim()}, Node ${process.version}`);
    for (const caminho of CAMINHOS) {
      const medidas = [];
      for (let i = 0; i < EXECUCOES; i++) medidas.push(await medir(base + caminho));
      const tempos = medidas.map((m) => m.tempo).sort((a, b) => a - b);
      console.log(`${caminho.padEnd(34)} mediana ${tempos[2].toFixed(1)} ms, pior ${tempos.at(-1).toFixed(1)} ms, ${medidas[0].kb.toFixed(0)} KB`);
    }
  } finally {
    server?.close();
    db.close();
    fs.rmSync(pasta, { recursive: true, force: true });
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
/* Fim de medir-busca.js */
