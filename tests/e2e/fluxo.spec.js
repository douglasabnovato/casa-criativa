/* Fluxo principal no navegador: abrir o modal, cadastrar e achar a ideia (#48) */
const { test, expect } = require("@playwright/test");

/* Sem rede externa (fontes, imagens de exemplo): o teste depende só do app local */
test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
});

/* Preenche os 5 campos do modal */
async function preencher(page, dados) {
  await page.getByLabel("Título da ideia", { exact: true }).fill(dados.title);
  await page.getByLabel("Categoria", { exact: true }).fill(dados.category);
  await page.getByLabel("Link da imagem (https://...)", { exact: true }).fill(dados.image);
  await page.getByLabel("Descrição da ideia", { exact: true }).fill(dados.description);
  await page.getByLabel("Link da ideia (https://...)", { exact: true }).fill(dados.link);
}

const base = {
  category: "Estudo",
  image: "https://example.com/livro.png",
  description: "Separar meia hora por dia para ler um livro novo.",
  link: "https://example.com/leitura",
};

test("cadastra uma ideia pelo modal e a encontra na lista e no filtro", async ({ page }, info) => {
  const title = `Ler em casa ${info.project.name}`;
  await page.goto("/");
  await page.getByRole("button", { name: "+ Adicionar ideia" }).click();
  const modal = page.getByRole("dialog", { name: "Nova ideia" });
  await expect(modal).toBeVisible();
  await expect(page.getByLabel("Título da ideia")).toBeFocused();
  await preencher(page, { ...base, title });
  await modal.getByRole("button", { name: "Salvar" }).click();

  const aviso = page.getByText("Ideia cadastrada. Obrigado por contribuir!");
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveAttribute("role", "status");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  /* O filtro só aparece com 2 categorias: cadastra uma segunda ideia, de outra categoria */
  const outra = `Bolo de caneca ${info.project.name}`;
  await page.getByRole("button", { name: "Nova ideia" }).click();
  await preencher(page, { ...base, title: outra, category: "Cozinha" });
  await page.getByRole("dialog").getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("heading", { name: outra })).toBeVisible();

  await page.getByRole("navigation", { name: "Filtrar por categoria" }).getByRole("link", { name: /^Estudo/ }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("heading", { name: outra })).toHaveCount(0);
});

test("link javascript: mostra o erro no campo, com foco nele, e não envia", async ({ page }) => {
  const posts = [];
  page.on("request", (req) => { if (req.method() === "POST") posts.push(req.url()); });
  await page.goto("/");
  await page.getByRole("button", { name: "+ Adicionar ideia" }).click();
  await preencher(page, { ...base, title: "Ideia com link ruim", link: "javascript:alert(1)" });
  await page.getByRole("dialog").getByRole("button", { name: "Salvar" }).click();

  const campo = page.getByLabel("Link da ideia (https://...)");
  await expect(campo).toBeFocused();
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#erro-link")).toHaveText(/http:\/\/ ou https:\/\//);
  await expect(page).toHaveURL(/\/$/);
  expect(posts).toEqual([]);
});

test("Esc fecha o modal e devolve o foco ao botão", async ({ page }) => {
  await page.goto("/");
  const abrir = page.getByRole("button", { name: "+ Adicionar ideia" });
  await abrir.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(abrir).toBeFocused();
});
test("Tab e Shift+Tab ficam dentro do modal aberto", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "+ Adicionar ideia" }).click();
  const modal = page.getByRole("dialog");
  const salvar = modal.getByRole("button", { name: "Salvar" });
  await salvar.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Título da ideia")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(salvar).toBeFocused();
});
/* Depende do seed (src/db/connection.js): nenhum título criado nos testes contém "programação" */
test("busca por texto só com o teclado acha a ideia e avisa quando não acha (#50)", async ({ page }) => {
  await page.goto("/ideias");
  const busca = page.getByRole("search", { name: "Buscar ideias" });
  const campo = busca.getByRole("searchbox", { name: "Buscar ideias" });
  await campo.focus();
  await page.keyboard.type("PROGRAMAÇÃO");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/ideias\?q=PROGRAMA/);
  await expect(page.getByRole("heading", { name: "Fundamentos de Programação" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Exercícios em casa" })).toHaveCount(0);
  await expect(campo).toHaveValue("PROGRAMAÇÃO");

  /* Sem acento também acha (#62) */
  await campo.fill("programacao");
  await campo.press("Enter");
  await expect(page.getByRole("heading", { name: "Fundamentos de Programação" })).toBeVisible();

  await campo.fill("xadrez");
  await campo.press("Enter");
  await expect(page.getByText("Nenhuma ideia encontrada para “xadrez”")).toBeVisible();
  await page.getByRole("link", { name: "Ver todas" }).click();
  await expect(page.getByRole("heading", { name: "Exercícios em casa" })).toBeVisible();
});
/* Depende de semear.js: 25 ideias antigas, da categoria "Arquivo", deixam a lista com 2 páginas (#60) */
test("paginação leva à página 2 e volta, guardando a categoria (#60)", async ({ page }) => {
  await page.goto("/ideias");
  const paginacao = page.getByRole("navigation", { name: "Paginação" });
  await expect(paginacao).toContainText("Página 1 de 2");
  await paginacao.getByRole("link", { name: "Próxima" }).click();
  await expect(page).toHaveURL(/\/ideias\?pagina=2$/);
  await expect(paginacao).toContainText("Página 2 de 2");
  await expect(page.getByRole("heading", { name: "Ideia antiga 01" })).toBeVisible();
  await paginacao.getByRole("link", { name: "Anterior" }).click();
  await expect(page).toHaveURL(/\/ideias$/);

  /* Com a categoria, 25 ideias dão 2 páginas, e o link guarda o filtro */
  await page.getByRole("navigation", { name: "Filtrar por categoria" }).getByRole("link", { name: /^Arquivo/ }).click();
  await paginacao.getByRole("link", { name: "Próxima" }).click();
  await expect(page).toHaveURL(/\/ideias\?categoria=Arquivo&pagina=2$/);
  await expect(page.locator("article.idea")).toHaveCount(5);
});
/* O endereço que o servidor usa depois do cadastro, com um filtro junto: só o "criada" sai dele */
test("o aviso de ideia cadastrada aparece uma vez só (#84)", async ({ page }) => {
  const aviso = page.getByText("Ideia cadastrada. Obrigado por contribuir!");
  await page.goto("/ideias?criada=1&categoria=Arquivo");
  await expect(aviso).toBeVisible();
  await expect(page).toHaveURL(/\/ideias\?categoria=Arquivo$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Ideias" })).toBeVisible();
  await expect(aviso).toHaveCount(0);

  /* Sair e voltar também não repete */
  await page.goto("/ideias?criada=1");
  await expect(aviso).toBeVisible();
  await expect(page).toHaveURL(/\/ideias$/);
  await page.goto("/");
  await page.goBack();
  await expect(page).toHaveURL(/\/ideias$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ideias" })).toBeVisible();
  await expect(aviso).toHaveCount(0);
});
/* Fim de fluxo.spec.js */
