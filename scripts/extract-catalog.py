#!/usr/bin/env python3
"""Extract DAMCAR catalog references and product photos into the app."""
import json, re, unicodedata
from collections import defaultdict
from pathlib import Path

import pymupdf

ROOT = Path("/workspace")
CAT_PDF = Path("/workspace/attachments/DAMCAR_Catalogo_2026-2027.pdf")
KIT_PDF = Path("/workspace/attachments/DAMCAR · Kits de Transformación 2026.pdf")
OUT_JSON = ROOT / "src/data/catalog.json"
IMG_DIR = ROOT / "public/catalog"
CATS = {"FARO", "STOP", "EXPLORADORA", "BOMPER", "PERSIANA", "GUARDAFANGO"}
CATMAP = {
    "FARO": "Faros",
    "STOP": "Stops",
    "EXPLORADORA": "Exploradoras",
    "BOMPER": "Bomperes",
    "PERSIANA": "Persianas",
    "GUARDAFANGO": "Guardafangos",
}
SINGULAR = {
    "Faros": "Faro",
    "Stops": "Stop",
    "Exploradoras": "Exploradora",
    "Bomperes": "Bomper",
    "Persianas": "Persiana",
    "Guardafangos": "Guardafango",
    "Kits de transformación": "Kit",
}


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value).strip("-").lower()
    return value[:80] or "pieza"


def page_items(page):
    data = page.get_text("dict")
    texts = []
    images = []
    for block in data["blocks"]:
        if block.get("type") != 0:
            if "bbox" in block:
                images.append(tuple(block["bbox"]))
            continue
        for line in block["lines"]:
            text = "".join(span["text"] for span in line["spans"]).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            size = max((span["size"] for span in line["spans"]), default=10)
            texts.append({"t": text, "x": x0, "y": y0, "s": size})
    return texts, images


def parse_catalog():
    doc = pymupdf.open(CAT_PDF)
    products = []
    for i, page in enumerate(doc):
        if i < 2:
            continue
        texts, images = page_items(page)
        brand = None
        tops = [t for t in texts if t["y"] < 42 and t["x"] > 250]
        if tops:
            brand = re.sub(r"\s+", " ", " ".join(t["t"] for t in sorted(tops, key=lambda z: z["x"]))).strip()
            if "DAMCAR" in (brand or ""):
                brand = None
        for t in texts:
            if 48 < t["y"] < 108 and t["s"] > 13 and t["x"] < 360 and "REFERENCIA" not in t["t"]:
                if t["t"].isupper() and len(t["t"]) > 2:
                    brand = t["t"].strip()
        models = []
        for t in texts:
            raw = t["t"].strip()
            if t["y"] < 50 or t["y"] > 800 or t["x"] > 180:
                continue
            if raw in CATS or raw.startswith("DAMCAR"):
                continue
            if "REFERENCIA" in raw or len(raw) < 2 or len(raw) > 42:
                continue
            if not (10.2 <= t["s"] <= 14.5):
                continue
            models.append(
                {
                    "name": re.sub(r"\s*\(cont\.?\)", "", raw, flags=re.I).strip(),
                    "y": t["y"],
                    "year": None,
                }
            )
        for t in texts:
            raw = t["t"].strip()
            if t["x"] < 360 or not (6.5 <= t["s"] <= 10):
                continue
            if re.fullmatch(r"[\'’]?\d{2}([–\-—/][\'’]?\d{2}){0,4}", raw) or re.fullmatch(r"[\'’]\d{2}", raw):
                cands = [m for m in models if abs(m["y"] - t["y"]) < 18]
                if cands:
                    cands[-1]["year"] = raw
        anchors = []
        for t in texts:
            raw = t["t"].strip()
            if raw in CATS and 60 < t["y"] < 800:
                anchors.append({"cat": raw, "x": t["x"], "y": t["y"]})
        for anchor in anchors:
            col = [
                t
                for t in texts
                if abs(t["x"] - anchor["x"]) < 55
                and anchor["y"] + 6 < t["y"] < anchor["y"] + 130
                and t["t"].strip() not in CATS
            ]
            col.sort(key=lambda z: z["y"])
            if not col:
                continue
            code = col[0]["t"].strip()
            if len(code) < 3 or code.lower() in {"faro", "stop"}:
                continue
            rest = col[1:]
            alt = ""
            if rest:
                candidate = rest[0]["t"].strip()
                compact = candidate.replace(" ", "")
                if (
                    len(compact) >= 8
                    and re.match(r"^[A-Z0-9][A-Z0-9\-]+$", compact)
                    and any(ch.isdigit() for ch in compact)
                    and "·" not in candidate
                ):
                    alt = candidate
                    rest = rest[1:]
            notes = " · ".join(t["t"].strip() for t in rest)
            model = None
            for entry in models:
                if entry["y"] <= anchor["y"] + 10:
                    model = entry
            img = None
            best = 1e9
            for bbox in images:
                cx = (bbox[0] + bbox[2]) / 2
                cy = (bbox[1] + bbox[3]) / 2
                if abs(cx - (anchor["x"] + 40)) < 100 and -15 < (cy - anchor["y"]) < 110:
                    dist = abs(cx - (anchor["x"] + 30)) + abs(cy - (anchor["y"] + 36))
                    if dist < best:
                        best = dist
                        img = bbox
            products.append(
                {
                    "category": CATMAP[anchor["cat"]],
                    "brand": brand or "DAMCAR",
                    "model": model["name"] if model else "",
                    "years": model["year"] if model else "",
                    "code": code,
                    "alt": alt,
                    "notes": notes,
                    "page": i + 1,
                    "img": img,
                    "_page_index": i,
                }
            )
    return doc, products


def save_crop(doc, page_index, bbox, path: Path):
    if not bbox:
        return False
    page = doc[page_index]
    pad = 4
    rect = pymupdf.Rect(bbox[0] - pad, bbox[1] - pad, bbox[2] + pad, bbox[3] + pad) & page.rect
    if rect.width < 8 or rect.height < 8:
        return False
    pix = page.get_pixmap(matrix=pymupdf.Matrix(2.0, 2.0), clip=rect, alpha=False)
    path.parent.mkdir(parents=True, exist_ok=True)
    pix.save(str(path), jpg_quality=66)
    return True


KITS = [
    {
        "code": "CCPTL21KIT",
        "name": "Kit Nissan Frontier 2016 a 2022 cromado",
        "brand": "NISSAN",
        "model": "FRONTIER",
        "years": "2016-2022",
        "notes": "Faros LED y stop LED. Bocel cromado marcado con NAVARA. Sin exploradoras.",
        "page": 1,
    },
    {
        "code": "CCPTL21KIT-NG",
        "name": "Kit Nissan Frontier 2016 a 2022 negro",
        "brand": "NISSAN",
        "model": "FRONTIER",
        "years": "2016-2022",
        "notes": "Misma familia CCPTL21KIT. Faros LED y stop LED. Bocel negro marcado con NAVARA. Persiana negra mate. Sin exploradoras.",
        "page": 2,
    },
    {
        "code": "CCROCCOTOY",
        "name": "Kit Toyota Revo 15-20 a Rocco 2021",
        "brand": "TOYOTA",
        "model": "HILUX REVO",
        "years": "2015-2020",
        "notes": "Transformación a Toyota Rocco 2021. Incluye faros en LED y stops en LED.",
        "page": 3,
    },
    {
        "code": "CC21FT0100KIT",
        "name": "Kit Toyota Fortuner 2016 a 2022",
        "brand": "TOYOTA",
        "model": "FORTUNER",
        "years": "2016-2022",
        "notes": "Incluye faros y lámpara trasera LED (sin reflectivo).",
        "page": 4,
    },
    {
        "code": "CC18FT0011KIT",
        "name": "Body kit Toyota Fortuner 2018 frente tipo Lexus",
        "brand": "TOYOTA",
        "model": "FORTUNER",
        "years": "2018",
        "notes": "Persiana negra brillante. Sin faros y sin stops.",
        "page": 5,
        "clip": (40, 70, 580, 820),
    },
    {
        "code": "CC21PD0061KIT",
        "name": "Body kit Toyota Prado 2018 y 2021 tipo Lexus",
        "brand": "TOYOTA",
        "model": "PRADO",
        "years": "2018-2021",
        "notes": "Persiana gris brillante. Sin faros y sin stops.",
        "page": 5,
        "clip": (600, 70, 1160, 820),
    },
    {
        "code": "CCPRD18KIT",
        "name": "Kit Toyota Prado 2015 a 2020",
        "brand": "TOYOTA",
        "model": "PRADO",
        "years": "2015-2020",
        "notes": "El kit viene sin faros.",
        "page": 6,
    },
    {
        "code": "CCLC00121",
        "name": "Kit Toyota Macho",
        "brand": "TOYOTA",
        "model": "LAND CRUISER MACHO",
        "years": "",
        "notes": "Incluye espejos cromados.",
        "page": 7,
    },
    {
        "code": "CC76LC0100KIT",
        "name": "Kit Toyota Macho cromado",
        "brand": "TOYOTA",
        "model": "LAND CRUISER MACHO",
        "years": "",
        "notes": "Incluye espejos cromados.",
        "page": 8,
    },
    {
        "code": "RCC18FT0010KIT",
        "name": "Body kit Toyota Fortuner 2018 frente tipo Lexus",
        "brand": "TOYOTA",
        "model": "FORTUNER",
        "years": "2018",
        "notes": "Sin faros y sin stops.",
        "page": 9,
    },
    {
        "code": "CCTY4RUNNKIT",
        "name": "Kit Toyota 4Runner 2010 a 2020",
        "brand": "TOYOTA",
        "model": "4RUNNER",
        "years": "2010-2020",
        "notes": "Viene sin faros y sin stops.",
        "page": 10,
        "clip": (40, 80, 580, 820),
    },
    {
        "code": "CC21CB0100",
        "name": "Kit Toyota 4Runner 2017 a 2024",
        "brand": "TOYOTA",
        "model": "4RUNNER",
        "years": "2017-2024",
        "notes": "Faros en LED, persiana negra tipo Lexus y exploradoras LED.",
        "page": 10,
        "clip": (600, 80, 1160, 820),
    },
    {
        "code": "CC16LC0100KIT",
        "name": "Kit Toyota Sahara 2008 a 2020",
        "brand": "TOYOTA",
        "model": "SAHARA",
        "years": "2008-2020",
        "notes": "Kit de transformación Toyota Sahara.",
        "page": 11,
    },
]


def main():
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    doc, raw = parse_catalog()
    used = defaultdict(int)
    catalog = []
    for item in raw:
        base = slugify(f"{item['brand']}-{item['model']}-{item['code']}")
        used[base] += 1
        slug = base if used[base] == 1 else f"{base}-{used[base]}"
        image = ""
        img_path = IMG_DIR / f"{slug}.jpg"
        if item["img"] and save_crop(doc, item["_page_index"], item["img"], img_path):
            image = f"/catalog/{slug}.jpg"
        singular = SINGULAR[item["category"]]
        bits = [singular, item["brand"].title() if item["brand"].isupper() else item["brand"], item["model"].title()]
        if item["years"]:
            bits.append(item["years"])
        name = " ".join(bit for bit in bits if bit).strip()
        description = item["notes"]
        if item["alt"]:
            description = (description + " · " if description else "") + f"Código alterno {item['alt']}"
        catalog.append(
            {
                "slug": slug,
                "code": item["code"],
                "alt": item["alt"],
                "name": name,
                "category": item["category"],
                "brand": item["brand"],
                "model": item["model"],
                "years": item["years"] or "",
                "notes": item["notes"],
                "description": description
                or "Pieza de carrocería e iluminación. Confirma aplicación por año, versión y conectores.",
                "image": image,
                "featured": False,
                "launch": item["category"] in {"Faros", "Stops", "Exploradoras"},
            }
        )

    kit_doc = pymupdf.open(KIT_PDF)
    for kit in KITS:
        slug = slugify(kit["code"])
        page = kit_doc[kit["page"]]
        clip = kit.get("clip")
        if clip:
            rect = pymupdf.Rect(*clip)
        else:
            rect = pymupdf.Rect(36, 70, 760, 820)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(0.7, 0.7), clip=rect & page.rect, alpha=False)
        path = IMG_DIR / f"{slug}.jpg"
        pix.save(str(path), jpg_quality=70)
        catalog.append(
            {
                "slug": slug,
                "code": kit["code"],
                "alt": "",
                "name": kit["name"],
                "category": "Kits de transformación",
                "brand": kit["brand"],
                "model": kit["model"],
                "years": kit["years"],
                "notes": kit["notes"],
                "description": kit["notes"],
                "image": f"/catalog/{slug}.jpg",
                "featured": True,
                "launch": True,
            }
        )

    # Kits first, then launch categories, then the rest.
    order = {"Kits de transformación": 0, "Faros": 1, "Stops": 2, "Exploradoras": 3}
    catalog.sort(key=lambda p: (order.get(p["category"], 9), p["brand"], p["model"], p["code"]))
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
    from collections import Counter

    print("products", len(catalog))
    print(Counter(p["category"] for p in catalog))
    print("with image", sum(1 for p in catalog if p["image"]))
    print("json mb", OUT_JSON.stat().st_size / 1_048_576)
    print("img mb", sum(p.stat().st_size for p in IMG_DIR.glob("*.jpg")) / 1_048_576)


if __name__ == "__main__":
    main()
