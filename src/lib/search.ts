const SEARCH_STOP = new Set(["de", "del", "la", "el", "los", "las", "para", "con", "y", "en", "un", "una", "por", "al"]);

const SEARCH_CATEGORY: Record<string, string> = {
  faro: "Faros",
  faros: "Faros",
  optico: "Faros",
  optica: "Faros",
  stop: "Stops",
  stops: "Stops",
  exploradora: "Exploradoras",
  exploradoras: "Exploradoras",
  neblinero: "Exploradoras",
  kit: "Kits de transformación",
  kits: "Kits de transformación",
  bomper: "Bomperes",
  bomperes: "Bomperes",
  bumper: "Bomperes",
  parachoque: "Bomperes",
  parachoques: "Bomperes",
  persiana: "Persianas",
  persianas: "Persianas",
  parrilla: "Persianas",
  guardafango: "Guardafangos",
  guardafangos: "Guardafangos",
  guardabarro: "Guardafangos",
  iluminacion: "Iluminación",
  direccional: "Iluminación",
};

const LEFT_CODE =
  "upper(regexp_replace(code, '[^A-Z0-9]', '', 'g')) ~ '(LLDE|LLDEM|LMLDEM|LDEM|LDEL|UEL|LUE|LAE|LUS|USL|AEL|(^|[^R])LD|L)$'";
const RIGHT_CODE =
  "upper(regexp_replace(code, '[^A-Z0-9]', '', 'g')) ~ '(RLD|RLDE|RLDEM|RMLDEM|RLDUE|RUE|UER|RAE|RUS|USR|AER|R)$'";

export function searchTokens(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !SEARCH_STOP.has(token));
}

function likeTerm(value: string) {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function foldSql(column: string) {
  return `translate(lower(coalesce(${column},'')), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')`;
}

export function appendProductSearch(where: string[], params: unknown[], query: string) {
  for (const token of searchTokens(query)) {
    const parts: string[] = [];
    params.push(likeTerm(token));
    const like = `$${params.length}`;
    for (const column of ["code", "alt_code", "name", "brand", "model", "years", "category", "description"]) {
      parts.push(`${foldSql(column)} ilike ${like} escape '\\'`);
    }
    const category = SEARCH_CATEGORY[token];
    if (category) {
      params.push(category);
      parts.push(`category = $${params.length}`);
    }
    if (["izq", "izquierdo", "izquierda", "lh", "left"].includes(token)) parts.push(LEFT_CODE);
    if (["der", "derecho", "derecha", "rh", "right"].includes(token)) parts.push(RIGHT_CODE);
    if (/^(19|20)\d{2}$/.test(token)) {
      params.push(Number(token));
      const year = `$${params.length}`;
      const yy = token.slice(2);
      params.push(`%'${yy}%`);
      const quoted = `$${params.length}`;
      params.push(`%${yy}'%`);
      const apostrophe = `$${params.length}`;
      for (const column of ["years", "name"]) {
        parts.push(`(
          substring(coalesce(${column},'') from '[0-9]{4}') is not null
          and substring(coalesce(${column},'') from '([0-9]{4})[^0-9]*$') is not null
          and cast(substring(${column} from '[0-9]{4}') as int) <= ${year}
          and cast(substring(${column} from '([0-9]{4})[^0-9]*$') as int) >= ${year}
        )`);
        parts.push(`coalesce(${column},'') ilike ${quoted}`);
        parts.push(`coalesce(${column},'') ilike ${apostrophe}`);
      }
    }
    where.push(`(${parts.join(" or ")})`);
  }
}
