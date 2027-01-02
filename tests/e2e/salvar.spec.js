/* Salvar uma ideia com o site lento ou fora do ar: entra uma vez só, e o texto não se perde (#81) */
const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
});

/* Abre "Nova ideia" e preenche os 5 campos */
async function preencher(page, title) {
  await page.goto("/ideias");
  await page.getByRole("button", { name: "Nova ideia" }).click();
  await page.locator("#idea-title").fill(title);
  await page.locator("#idea-category").fill("Testes");
  await page.locator("#idea-image").fill("https://example.com/i.png");
  await page.locator("#idea-description").fill("Ideia inventada para o teste de salvar.");
  await page.locator("#idea-link").fill("https://example.com/");
}

/* O servidor grava na hora, e a resposta só chega quando o teste solta */
async function respostaLenta(page) {
  let soltar;
  const liberada = new Promise((resolve) => { soltar = resolve; });
  const envios = [];
  await page.route("**/ideias", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    envios.push(1);
    const response = await route.fetch({ maxRedirects: 0 });
    await liberada;
    return route.fulfill({ response }).catch(() => undefined);
  });
  return { envios, soltar: () => soltar() };
}

/* Toque direto na tela: o click() do Playwright esperaria a resposta */
async function tocar(page, botao) {
  await botao.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await botao.boundingBox();
  const ponto = [x + width / 2, y + height / 2];
  await page.mouse.click(...ponto);
  return ponto;
}

test("dois toques em Salvar com a resposta lenta cadastram uma ideia só, e o botão avisa", async ({ page }, info) => {
  const title = `Dois toques ${info.project.name}`;
  await preencher(page, title);
  const { envios, soltar } = await respostaLenta(page);
  const botao = page.locator("#modal button[type=submit]");
  const ponto = await tocar(page, botao);
  await expect.poll(() => envios.length).toBe(1);
  await page.mouse.click(...ponto);
  await expect.soft(botao).toHaveText("Salvando…");
  await expect.soft(botao).toHaveAttribute("aria-disabled", "true");
  await expect.soft(page.locator("#modal").getByRole("status")).toHaveText("Salvando a ideia…");
  soltar();
  await expect(page.getByText("Ideia cadastrada.")).toBeVisible();
  expect(envios).toHaveLength(1);
  await expect(page.getByRole("heading", { name: title })).toHaveCount(1);
});

test("se salvar falha ou o servidor não responde, o texto continua no formulário e dá para tentar de novo, sem repetir a ideia", async ({ page }, info) => {
  /* Relógio simulado: os prazos de 8 e de 90 segundos passam na hora (#88) */
  await page.clock.install();
  const title = `Falha e volta ${info.project.name}`;
  await preencher(page, title);
  const botao = page.locator("#modal button[type=submit]");
  const aviso = page.locator("#modal").getByRole("alert");
  const espera = page.locator("#modal").getByRole("status");
  /* O servidor acorda, grava aos 45 segundos, e a resposta se perde; depois, sem conexão; depois, erro do servidor */
  let acordar;
  const acordou = new Promise((resolve) => { acordar = resolve; });
  let gravou = false;
  const semResposta = async (route) => { await acordou; await route.fetch({ maxRedirects: 0 }); gravou = true; };
  for (const falha of [semResposta, (route) => route.abort(), (route) => route.fulfill({ status: 500, contentType: "text/html", body: "<p>erro</p>" })]) {
    await page.route("**/ideias", falha);
    await tocar(page, botao);
    if (falha === semResposta) {
      await page.clock.fastForward(7_000);
      await expect(espera).toHaveText("Salvando a ideia…");
      await page.clock.fastForward(1_500);
      await expect(espera).toHaveText("Ainda salvando. Na primeira visita, o servidor pode levar até 1 minuto para acordar. Não precisa tocar de novo.");
      await expect(espera).toBeInViewport({ ratio: 1 });
      /* Não é falha ainda: a cor é outra */
      await expect(espera).toHaveCSS("color", "rgb(51, 51, 51)");
      expect((await espera.boundingBox()).height).toBeGreaterThan(20);
      await expect(botao).toBeInViewport({ ratio: 1 });
      await expect(botao).toBeFocused();
      await page.clock.fastForward(36_500);
      acordar();
      await expect.poll(() => gravou).toBe(true);
      await page.clock.fastForward(35_000);
      await expect(botao).toHaveText("Salvando…");
      await expect(aviso).toHaveCount(0);
      /* O relógio simulado também anda sozinho: a folga até os 90 segundos cobre o tempo do teste */
      await page.clock.fastForward(10_500);
    }
    await expect(aviso).toHaveText("Não foi possível salvar agora. O que você digitou continua aqui. Tente de novo.");
    await expect(aviso).toBeInViewport({ ratio: 1 });
    await expect(botao).toBeInViewport({ ratio: 1 });
    await expect(botao).toBeFocused();
    await expect(page.locator("#idea-title")).toHaveValue(title);
    await expect(botao).toHaveText("Salvar");
    await expect(botao).not.toHaveAttribute("aria-disabled");
    /* O aviso de espera sai, e o de um envio que já falhou não volta */
    await page.clock.fastForward(10_000);
    await expect(espera).toBeEmpty();
    await page.unroute("**/ideias");
  }
  /* A ideia já estava gravada: quem tenta de novo vê que deu certo, e não outra falha */
  await tocar(page, botao);
  await expect(page.getByText("Ideia cadastrada.")).toBeVisible();
  await expect(page.getByRole("heading", { name: title })).toHaveCount(1);
});

test("recusa do servidor aparece no formulário, com o texto mantido", async ({ page }) => {
  await preencher(page, "Recusada pelo servidor");
  const recusa = (aviso, erro) => `<p class="form-alert" role="alert">${aviso}</p><p class="field-error" id="erro-title">${erro}</p>`;
  await page.route("**/ideias", (route) => route.fulfill({ status: 422, contentType: "text/html", body: recusa("Revise os campos destacados.", "Use outro título.") }));
  const botao = page.locator("#modal button[type=submit]");
  await tocar(page, botao);
  await expect(page.locator("#modal").getByRole("alert")).toHaveText("Revise os campos destacados.");
  await expect(page.locator("#erro-title")).toHaveText("Use outro título.");
  await expect(page.locator("#idea-title")).toBeFocused();
  await expect(page.locator("#idea-title")).toHaveValue("Recusada pelo servidor");
  await expect(botao).toHaveText("Salvar");
});

/* Resposta simulada: o site aceita 10 envios por minuto, e os outros testes já usam parte deles */
test("ao voltar pelo navegador, o botão Salvar funciona", async ({ page }) => {
  const envios = [];
  await page.route("**/ideias", (route) => {
    if (route.request().method() !== "POST") return route.continue();
    envios.push(1);
    /* O 2º envio fica sem resposta */
    return envios.length === 2 ? undefined : route.fulfill({ status: 303, headers: { location: "/ideias?criada=1" } });
  });
  const botao = page.locator("#modal button[type=submit]");
  await preencher(page, "Voltar");
  await tocar(page, botao);
  await expect(page.getByText("Ideia cadastrada.")).toBeVisible();
  await page.goBack();
  await preencher(page, "Depois de voltar");
  await expect(botao).toHaveText("Salvar");

  /* Página que volta da memória do navegador ainda em "Salvando…": o evento é imitado */
  await tocar(page, botao);
  await expect(botao).toHaveText("Salvando…");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(botao).toHaveText("Salvar");
  await tocar(page, botao);
  await expect(page.getByText("Ideia cadastrada.")).toBeVisible();
  expect(envios).toHaveLength(3);
});
/* Fim de salvar.spec.js */
