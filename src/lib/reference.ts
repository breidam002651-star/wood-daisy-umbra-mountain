export type Fitment = {
  dotted: string;
  plain: string;
  side: "" | "Izquierdo" | "Derecho";
};

const BRAND_SHORT: Record<string, string> = {
  chevrolet: "CHEVRO",
  renault: "RENAUL",
  volkswagen: "VOLKS",
  "mercedes-benz": "MERCED",
  mercedes: "MERCED",
  hyundai: "HYUNDA",
  mitsubishi: "MITSU",
  daihatsu: "DAIHAT",
  citroen: "CITROE",
  "universales y accesorios": "UNIV",
  "por confirmar": "",
};

const TYPE_LABEL: Record<string, string> = {
  FARO: "Faro",
  STOP: "Stop",
  EXPLOR: "Exploradora",
  BOMPER: "Bomper",
  PERSIANA: "Persiana",
  GDFANGO: "Guardafango",
  LUZ: "Luz",
  KIT: "Kit",
};

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function letterTail(code: string) {
  const cleaned = code
    .toUpperCase()
    .replace(/\*+/g, "")
    .replace(/[-/][A-Z]?\d+$/g, "");
  return cleaned.match(/[A-Z]+$/)?.[0] ?? "";
}

export function partSide(code: string): "IZQ" | "DER" | "" {
  const tail = letterTail(code);
  if (!tail) return "";
  if (
    /LDER$|RLD|RMLD|RUE$|UER$|RAE$|RUS$|USR$|AER$/.test(tail) ||
    (tail.includes("R") && !tail.includes("L"))
  ) {
    return "DER";
  }
  if (
    /LDEL$|LLD|LDE|LUE$|UEL$|LAE$|LUS$|USL$|AEL$/.test(tail) ||
    (tail.includes("L") && !tail.includes("R"))
  ) {
    return "IZQ";
  }
  return "";
}

function typeToken(category: string, name: string) {
  const source = fold(`${category} ${name}`);
  if (source.includes("explor")) return "EXPLOR";
  if (source.includes("guardaf")) return "GDFANGO";
  if (source.includes("persiana") || source.includes("parrilla")) return "PERSIANA";
  if (source.includes("bomper") || source.includes("paracho")) return "BOMPER";
  if (source.includes("stop") || source.includes("traser")) return "STOP";
  if (source.includes("direcc") || source.includes("ilumin") || source.includes("luz")) return "LUZ";
  if (source.includes("faro") || source.includes("farola")) return "FARO";
  if (source.includes("kit")) return "KIT";
  const word = fold(category).split(/[^a-z0-9]+/).find(Boolean) ?? "pieza";
  return word.slice(0, 8).toUpperCase();
}

function shortBrand(brand: string | null | undefined) {
  if (!brand) return "";
  const key = fold(brand).trim();
  if (key in BRAND_SHORT) return BRAND_SHORT[key] ?? "";
  const word = key.split(/[^a-z0-9]+/).find(Boolean) ?? "";
  return word.slice(0, 6).toUpperCase();
}

function shortModel(model: string | null | undefined) {
  if (!model) return "";
  return fold(model).toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 12);
}

export function catalogReference(product: {
  code: string;
  name: string;
  category: string;
  brand?: string | null;
  model?: string | null;
}): Fitment {
  const type = typeToken(product.category, product.name);
  const brand = shortBrand(product.brand);
  const model = shortModel(product.model);
  const family = product.code.toUpperCase().match(/-(\d{2})/)?.[1] ?? "";
  const side = partSide(product.code);
  const dotted = [type, brand, model, family, side].filter(Boolean).join(".");
  const sideWord = side === "IZQ" ? "izquierdo" : side === "DER" ? "derecho" : "";
  const kind = TYPE_LABEL[type] ?? type.charAt(0) + type.slice(1).toLowerCase();
  const vehicle = [product.brand, product.model].filter(Boolean).join(" ");
  const plain = [
    [kind, sideWord].filter(Boolean).join(" "),
    vehicle,
    family ? `familia ${family}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    dotted,
    plain,
    side: side === "IZQ" ? "Izquierdo" : side === "DER" ? "Derecho" : "",
  };
}
