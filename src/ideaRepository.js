/* Acesso aos dados de ideias (consultas preparadas) */

/* Minúsculas em português (o lower() do SQLite só trata ASCII) e sem acentos, para comparar texto e categoria (#50, #62, #82) */
function dobra(texto) {
  return texto == null ? "" : String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

/* Cria o repositório sobre uma conexão better-sqlite3 */
function createIdeaRepository(db) {
  db.function("dobra", { deterministic: true }, dobra);
  const latest = db.prepare("SELECT * FROM ideas ORDER BY created_at DESC, id DESC LIMIT ?");
  const insert = db.prepare(
    "INSERT INTO ideas(title, category, image, description, link) VALUES (@title, @category, @image, @description, @link)"
  );
  /* A mesma ideia, em todos os campos, gravada há menos de 5 minutos: é o envio repetido, não outra ideia (#81).
     A página só fala em falha aos 90 segundos; o resto do prazo é para a pessoa tentar de novo (#88) */
  const repetida = db.prepare(
    `SELECT id FROM ideas WHERE title = @title AND category = @category AND image = @image
       AND description = @description AND link = @link AND created_at > datetime('now', '-300 seconds')`
  );
  const count = db.prepare("SELECT count(*) AS total FROM ideas");
  /* Filtro da lista (#50, #60): texto vazio ou categoria vazia não filtram.
     instr() procura o texto literal: % e _ não viram curingas, como no LIKE */
  const filtroTexto = "(@texto = '' OR instr(dobra(title), dobra(@texto)) > 0 OR instr(dobra(description), dobra(@texto)) > 0)";
  const filtro = `${filtroTexto}
       AND (@categoria = '' OR dobra(category) = dobra(@categoria))`;
  const page = db.prepare(
    `SELECT * FROM ideas WHERE ${filtro} ORDER BY created_at DESC, id DESC LIMIT @limite OFFSET @inicio`
  );
  const total = db.prepare(`SELECT count(*) AS total FROM ideas WHERE ${filtro}`);
  /* Todas as categorias, com quantas ideias de cada uma a busca acha (#68): sem resultado, a contagem é 0 */
  const grafias = db.prepare(
    `SELECT category AS name, dobra(category) AS chave, sum(${filtroTexto}) AS total FROM ideas
       GROUP BY category ORDER BY chave, count(*) DESC, min(created_at), min(id)`
  );
  /* "Saúde" e "saude" são uma categoria só: fica a grafia mais usada e, no empate, a da ideia mais antiga (#82) */
  function categories(texto) {
    const juntas = new Map();
    for (const { name, chave, total } of grafias.all({ texto })) {
      if (juntas.has(chave)) juntas.get(chave).total += total;
      else juntas.set(chave, { name, total });
    }
    return [...juntas.values()];
  }
  const params = ({ texto, categoria }) => ({ texto: texto || "", categoria: categoria || "" });
  return {
    latest: (limit) => latest.all(limit),
    /* Uma página da lista filtrada, das mais novas para as mais antigas (#60) */
    page: ({ texto, categoria, limit, offset }) => page.all({ ...params({ texto, categoria }), limite: limit, inicio: offset }),
    total: ({ texto, categoria }) => total.get(params({ texto, categoria })).total,
    categories: ({ texto } = {}) => categories(texto || ""),
    create: (idea) => insert.run(idea).lastInsertRowid,
    /* Grava só se não for repetição de um envio recente; devolve o id da ideia que ficou */
    createOnce: (idea) => repetida.get(idea)?.id ?? insert.run(idea).lastInsertRowid,
    count: () => count.get().total,
  };
}

module.exports = { createIdeaRepository, dobra };
/* Fim de ideaRepository.js */
