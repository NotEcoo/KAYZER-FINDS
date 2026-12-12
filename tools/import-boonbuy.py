#!/usr/bin/env python3
"""
Importe les articles des listes Boonbuy dans le site.

Entrée : un ou plusieurs fichiers .ndjson (une ligne JSON par article : onglet, nom, prix,
identifiant Weidian, photo en data:image/webp). Sortie :
    js/data-boonbuy.js          articles ajoutés au catalogue
    assets/products/<id>.webp   photos

Les liens Boonbuy sont remplacés par des liens BBDBuy avec le code FJ9whE.
Les articles déjà présents dans js/data.js (même identifiant Weidian) sont ignorés.

Utilisation :
    python tools/import-boonbuy.py liste1.ndjson [liste2.ndjson ...]
"""
import base64
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INVITE = "FJ9whE"

# Mêmes règles de types, marques et Old money que pour le fichier Excel
spec = importlib.util.spec_from_file_location("build_data", ROOT / "tools" / "build-data.py")
rules = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rules)

# Catégorie d'après le nom : les mots les plus sûrs d'abord
CATEGORY_RULES = [
    ("enfants", r"\b(kids?|enfants?|b[ée]b[ée]|baby|toddler)\b"),
    ("tech", r"dyson|batterie|magsafe|pencil|clavier|keyboard|\bps5\b|manette|nintendo|switch|headset|lampe|airpods|headphone|earbud|[ée]couteur|speaker|enceinte|\bjbl\b|marshall|\bbeats\b|iphone|phone case|coque|chargeur|charger|power ?bank|console|smartwatch|apple watch"),
    ("chaussures", r"sneakers?|\bshoes?\b|chaussures?|\bboots?\b|bottes?|\bugg\b|\bslides?\b|claquettes?|\bmules?\b|\bclogs?\b|\bcrocs\b|sandal|slippers?|chaussons?|loafers?|mocassins?|trainers?|baskets?"),
    ("bijoux", r"\bwatch(es)?\b|montre|rolex|\brings?\b|bague|necklace|collier|bracelet|earrings?|boucles? d.oreille|\bchains?\b|cha[iî]ne|pendant|pendentif|perfume|parfum|fragrance|cologne|\d+\s?ml\b|eau de"),
    ("accessoires", r"\bbags?\b|\bsac\b|sacoche|handbag|backpack|wallet|portefeuille|card ?holder|porte.?cartes?|\bbelts?\b|ceinture|\bcaps?\b|casquette|\bhats?\b|beanie|bonnet|bucket|scarf|[ée]charpe|sunglass|glasses|lunettes|\bsocks?\b|chaussettes|gloves|gants|keychain|porte.?cl[ée]|balaclava|cagoule|towel|serviette|umbrella|parapluie|cale[çc]on|boxer|underwear|sous.?v[eê]tement|\bstring\b|bikini|pillow|oreiller|\btote\b|pouch|luggage|valise|suitcase"),
    ("vestes", r"jacket|veste|doudoun|doudoube|\bdown\b|puffer|parka|\bcoat\b|manteau|windbreaker|coupe.?vent|trench|k.?way|soft ?shell|sans manches?|doudoude|gilet|\bvest\b|bomber|blouson|anorak"),
    ("bas", r"\bpants?\b|pantalon|\bjeans?\b|trousers|\bshorts?\b|jogger|jogging|sweatpants?|cargo|chino|bermuda|maillot de bain|swim"),
    ("sweats", r"hood(ie|y)|\bsweat|crewneck|\bzip|sweater|\bpull\b|pullover|knit|maille|cardigan|torsad|laine|\bwool\b|crewnek|tracksuit|surv[eê]t|\bsets?\b|ensemble"),
    ("hauts", r"t-?shirt|\btee\b|shirt|chemise|\bpolo|jersey|maillot|\btop\b|tank|d[ée]bardeur|long ?sleeve|manches"),
    ("chaussures", r"\baf1\b|air force|air ?max|\bb\d{2}\b|track led|balenciaga track|reactx?|birkenstock|ultra ?boost|lanvin curb|nocta terra|gel-|as?sics|\b\d{4}r\b|\bgats\b|\baf ?1\b|mind 001|\brunning\b|runner|hot ste|kobe|nocta glide|mihara|golden goose|ball star|rhyton|nike mag|mcqueen|\bdunks?\b|jordan ?\d|\baj ?\d|yeezy|new balance|\bnb ?\d|asics|salomon|samba|gazelle|campus|\btn\b|shox|vomero|pegasus|\bljr\b|timberland|converse|\bvans\b"),
]

# Catégorie par défaut selon l'onglet du spreadsheet
SHEET_DEFAULT = {
    "chaussures": "chaussures", "Running": "hauts", "Maillots": "hauts",
    "Pull et tshirt": "hauts", "Sweat et ensembles": "sweats", "doudounes": "vestes",
    "pantalons": "bas", "Accesoires": "accessoires", "Electronic": "tech",
    "autres": "accessoires", "Produits approuvés": "accessoires",
    "SHOES": "chaussures", "T-shirt and shorts": "hauts", "FOOTBALL NBA": "hauts",
    "Coats and Jackets": "vestes", "Hoodies and Pants": "sweats", "Accessories": "accessoires",
    "HOT SALE": "accessoires",
}
JERSEY_SHEETS = {"Maillots", "FOOTBALL NBA"}


def clean_name(raw):
    name = raw.replace("（", "(").replace("）", ")")
    colourways = 0
    match = re.search(r"(\d+)\s*colou?rways?", name, re.I) or re.search(r"\(\s*(\d+)\s*couleurs?\s*\)", name, re.I)
    if match:
        colourways = int(match.group(1))
        name = name[:match.start()] + name[match.end():]
    name = re.sub(r"\[[^\]]*\]", "", name)
    name = re.sub(r"\(?\b(all|toutes? les) (colou?rs?|models?|couleurs?)\b\)?", "", name, flags=re.I)
    name = re.sub(r"!+|\bbest batch\b|\bplume\b", "", name, flags=re.I)
    name = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]", "", name)
    name = re.sub(r"\(\s*\)", "", name)
    name = re.sub(r"\s+", " ", name).strip(" -·,|")
    return (name[:1].upper() + name[1:]) if name else name, colourways


def parse_price(text):
    """Renvoie (prix en $, prix en €). Formats vus : « 40,0€ », « $10,00 », « 59$ 51€ », « 52.96$ 51.86 »."""
    to_float = lambda s: round(float(s.replace(",", ".")), 2)
    compact = text.replace(" ", "")
    euro = re.search(r"(\d+(?:[.,]\d+)?)€", compact)
    if euro:
        value = to_float(euro.group(1))
        return (None, value) if value else (None, None)
    numbers = re.findall(r"\d+(?:[.,]\d+)?", compact)
    if not numbers or not to_float(numbers[0]):
        return None, None
    if "$" in compact and len(numbers) >= 2 and compact.index("$") < compact.index(numbers[1]):
        return None, to_float(numbers[1])  # « X$ Y » : Y est le prix en euros
    return (to_float(numbers[0]), None) if "$" in compact else (None, to_float(numbers[0]))


def category_for(name, sheet):
    if sheet in JERSEY_SHEETS:
        return "hauts"
    low = name.lower()
    if re.search(r"short sleeve|manches courtes", low):
        low = re.sub(r"short sleeve|manches courtes", "", low)
    for cat, pattern in CATEGORY_RULES:
        if re.search(pattern, low):
            return cat
    return SHEET_DEFAULT.get(sheet, "accessoires")


def main():
    if len(sys.argv) < 2:
        sys.exit("Utilisation : python tools/import-boonbuy.py liste1.ndjson [liste2.ndjson ...]")

    existing = open(ROOT / "js" / "data.js", encoding="utf-8").read()
    known_ids = set(re.findall(r"/goods/WEIDIAN/(\d+)", existing))

    images_dir = ROOT / "assets" / "products"
    images_dir.mkdir(parents=True, exist_ok=True)

    items, skipped = [], 0
    rows = (json.loads(line) for path in sys.argv[1:] for line in open(path, encoding="utf-8"))
    for row in rows:
        item_id = row["id"]
        if item_id in known_ids:
            skipped += 1
            continue
        known_ids.add(item_id)

        name, colourways = clean_name(row["n"])
        if not name:
            continue
        cat = category_for(name, row["g"])
        low = name.lower()
        sub = "Maillots" if row["g"] in JERSEY_SHEETS else next(
            label for label, rx in rules.SUB[cat] if rx == "" or re.search(rx, low))
        hits = [(m.start(), brand) for brand, rx in rules.BRANDS for m in [re.search(rx, low)] if m]
        brand = min(hits)[1] if hits else ""
        usd, eur = parse_price(row["p"])

        image = ""
        if row.get("d", "").startswith("data:image/webp;base64,"):
            (images_dir / f"{item_id}.webp").write_bytes(base64.b64decode(row["d"].split(",", 1)[1]))
            image = f"assets/products/{item_id}.webp"

        items.append({
            "n": name, "c": cat, "s": sub, "b": brand,
            "u": usd, "y": None, "e": eur,
            "i": image, "l": f"https://www.bbdbuyeu.com/goods/WEIDIAN/{item_id}?inviteCode={INVITE}",
            "k": colourways, "v": 0,
            "o": 1 if rules.is_old_money(name, cat, sub, brand) else 0,
        })

    payload = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "js" / "data-boonbuy.js").write_text(
        "/* Généré par tools/import-boonbuy.py — ne pas modifier à la main */\n"
        "// Mêmes champs que data.js, plus e : prix en euros\n"
        f"window.KAYZER_ITEMS = (window.KAYZER_ITEMS || []).concat({payload});\n",
        encoding="utf-8",
    )
    print(f"{len(items)} articles ajoutés, {skipped} déjà présents")


if __name__ == "__main__":
    main()
