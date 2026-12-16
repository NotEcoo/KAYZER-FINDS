#!/usr/bin/env python3
"""
Ajoute une liste d'articles (export d'un Google Sheet) à js/data-boonbuy.js, sans toucher aux articles déjà présents.

Entrée : un fichier .ndjson, une ligne par article :
    {"g": onglet, "n": nom, "p": prix, "url": lien d'origine, "d": photo en data:image/webp}
et, si la liste contient des liens courts Boonbuy, un fichier JSON {code: "plateforme/id"} déjà résolu.

Les liens USFans et Boonbuy sont convertis en liens BBDBuy avec le code FJ9whE.
Les articles déjà présents sur le site (même plateforme et même identifiant) sont ignorés.

Utilisation :
    python tools/append-list.py liste.ndjson [liens-courts.json]
"""
import base64
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "js" / "data-boonbuy.js"

spec = importlib.util.spec_from_file_location("import_boonbuy", ROOT / "tools" / "import-boonbuy.py")
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)
rules = importer.rules

# Codes de plateforme dans les URL de chaque agent
BOONBUY_PLATFORMS = {"0": "ALI_1688", "1": "TAOBAO", "2": "WEIDIAN", "T": "TAOBAO"}
USFANS_PLATFORMS = {"1": "ALI_1688", "2": "TAOBAO", "3": "WEIDIAN"}

# Onglets de cette liste : catégorie par défaut quand le nom ne suffit pas
importer.SHEET_DEFAULT.update({
    "HAUT TOP": "hauts", "BAS BOTTOM": "bas", "ACCESOIRES": "accessoires", "ACCESOIRES2": "accessoires",
})


def source_of(url, short_links):
    """Renvoie (plateforme, identifiant) d'un lien Boonbuy ou USFans, ou None."""
    short = re.search(r"/lit/([A-Za-z0-9]+)", url)
    if short:
        target = short_links.get(short.group(1))
        if not target:
            return None
        platform, item_id = target.split("/", 1)
        return BOONBUY_PLATFORMS[platform], item_id
    for pattern, platforms in ((r"usfans\.com/product/(\d)/([\w-]+)", USFANS_PLATFORMS),
                               (r"boonbuy\.com/product/(\d)/([\w-]+)", BOONBUY_PLATFORMS)):
        match = re.search(pattern, url)
        if match and match.group(1) in platforms:
            return platforms[match.group(1)], match.group(2)
    return None


def main():
    if len(sys.argv) < 2:
        sys.exit("Utilisation : python tools/append-list.py liste.ndjson [liens-courts.json]")
    short_links = json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else {}

    current = DATA_FILE.read_text(encoding="utf-8")
    items = json.loads(current[current.index("concat(") + 7:current.rindex(");")])
    site_text = (ROOT / "js" / "data.js").read_text(encoding="utf-8") + current
    known = set(re.findall(r"/goods/(\w+)/([\w-]+)\?", site_text))

    images_dir = ROOT / "assets" / "products"
    added = skipped = unknown = 0
    for line in open(sys.argv[1], encoding="utf-8"):
        row = json.loads(line)
        source = source_of(row["url"], short_links)
        if not source:
            unknown += 1
            continue
        if source in known:
            skipped += 1
            continue
        known.add(source)

        name, colourways = importer.clean_name(row["n"])
        if not name or not row.get("d", "").startswith("data:image/webp;base64,"):
            unknown += 1
            continue
        platform, item_id = source
        cat = importer.category_for(name, row["g"])
        low = name.lower()
        sub = next(label for label, rx in rules.SUB[cat] if rx == "" or re.search(rx, low))
        hits = [(m.start(), brand) for brand, rx in rules.BRANDS for m in [re.search(rx, low)] if m]
        brand = min(hits)[1] if hits else ""
        usd, eur = importer.parse_price(row["p"])

        image_name = f"{platform.lower()}-{item_id}.webp" if platform != "WEIDIAN" else f"{item_id}.webp"
        (images_dir / image_name).write_bytes(base64.b64decode(row["d"].split(",", 1)[1]))

        items.append({
            "n": name, "c": cat, "s": sub, "b": brand,
            "u": usd, "y": None, "e": eur,
            "i": f"assets/products/{image_name}",
            "l": f"https://www.bbdbuyeu.com/goods/{platform}/{item_id}?inviteCode={importer.INVITE}",
            "k": colourways, "v": 0,
            "o": 1 if rules.is_old_money(name, cat, sub, brand) else 0,
        })
        added += 1

    payload = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
    DATA_FILE.write_text(current[:current.index("concat(") + 7] + payload + ");\n", encoding="utf-8")
    print(f"{added} articles ajoutés, {skipped} déjà sur le site, {unknown} sans lien ou photo exploitable")


if __name__ == "__main__":
    main()
