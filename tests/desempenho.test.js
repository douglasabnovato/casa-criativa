/* Busca e paginação com 1.000 ideias (#70) */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const request = require("supertest");
const { openDatabase } = require("../src/db/connection");
const { createIdeaRepository } = require("../src/ideaRepository");
const { createApp } = require("../src/app");

test("mede a lista, a busca e a terceira página com 1.000 ideias", async (t) => {
  const db = openDatabase(":memory:");
  t.after(() => db.close());
  const ideas = createIdeaRepository(db);

  /* Substitui o seed no banco em memória. A busca encontra 50 títulos e 50 descrições. */
  db.transaction(() => {
    db.exec("DELETE FROM ideas");
    for (let i = 1; i <= 1000; i++) {
      ideas.create({
        title: i % 20 === 0 ? `Programação em casa ${i}` : `Oficina em casa ${i}`,
        category: i % 2 === 0 ? "Estudo" : "Lazer",
        image: "https://example.com/oficina.png",
        description: i % 20 === 10 ? "Praticar lógica de programação." : "Aprender uma atividade em família.",
        link: `https://example.com/oficina/${i}`,
      });
    }
  })();
  assert.equal(ideas.count(), 1000);

  const app = createApp({ ideas });
  for (const [url, pagina] of [
    ["/ideias", "Página 1 de 50"],
    ["/ideias?q=programacao", "Página 1 de 5"],
    ["/ideias?q=programacao&pagina=3", "Página 3 de 5"],
  ]) {
    const tempos = [];
    for (let i = 0; i < 5; i++) {
      const inicio = performance.now();
      const res = await request(app).get(url).expect(200);
      tempos.push(performance.now() - inicio);
      assert.ok(res.text.includes(pagina), `${url} deveria mostrar ${pagina}`);
      assert.equal((res.text.match(/<article class="idea">/g) || []).length, 20);
    }
    tempos.sort((a, b) => a - b);
    t.diagnostic(`${url} — mediana de 5 requisições: ${tempos[2].toFixed(2)} ms`);
  }
});
/* Fim de desempenho.test.js */
