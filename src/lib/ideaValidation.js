/* Regras de validação de uma ideia (defesa contra URL javascript: e campos vazios) */
const LIMITS = {
  title: [3, 80],
  category: [2, 40],
  description: [10, 500],
};

const URL_MAX = 500;

/* Uma quebra de linha chega do navegador como dois caracteres e estourava o limite; os de controle derrubavam a gravação */
function clean(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

/* Retorna true apenas para URLs absolutas http(s) */
function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/* Normaliza e valida os campos; devolve { value, errors } */
function validateIdea(input = {}) {
  const value = {
    title: clean(input.title),
    category: clean(input.category),
    image: clean(input.image),
    description: clean(input.description),
    link: clean(input.link),
  };
  const errors = {};
  for (const [field, [min, max]] of Object.entries(LIMITS)) {
    const size = [...value[field]].length; /* conta como o SQLite: um emoji é um caractere */
    if (size < min || size > max) errors[field] = `Use de ${min} a ${max} caracteres.`;
  }
  if (!isHttpUrl(value.image)) errors.image = "Informe um endereço de imagem começando com http:// ou https://.";
  if (!isHttpUrl(value.link)) errors.link = "Informe um link começando com http:// ou https://.";
  for (const field of ["image", "link"]) {
    if (value[field].length > URL_MAX) errors[field] = `Use um endereço de até ${URL_MAX} caracteres.`;
  }
  return { value, errors };
}

module.exports = { validateIdea, isHttpUrl, LIMITS, URL_MAX };
/* Fim de ideaValidation.js */
