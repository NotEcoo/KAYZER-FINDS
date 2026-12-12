#!/usr/bin/env python3
"""
Met à jour le catalogue du site à partir du fichier Excel KAYZER.

Utilisation :
    pip install openpyxl
    python tools/build-data.py chemin/vers/KAYZER_BBDBuy.xlsx

Le script lit l'onglet « Catalogue » (colonnes PHOTO, PRODUIT, CATÉGORIE, PRIX, LIEN)
et réécrit js/data.js. Les sous-catégories et les marques sont déduites du nom
de l'article avec les règles ci-dessous : ajoute une règle si un article est mal classé.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

MAIN={'Shoes':'chaussures','Hoodie':'sweats','Shirt':'hauts','Jacket':'vestes','Pants':'bas','Bags and accessories':'accessoires','Jewelry and perfume':'bijoux','Children':'enfants','Electronicos':'tech'}
SUB={
'chaussures':[('Boots',r'boot|botte'),('Mocassins',r'loafer|moccasin|mocassin|summer walk|boat shoe'),('Claquettes & chaussons',r'slide|slipper|sandal|mule|furry|flip|clog|crocs|claquette|chausson|sandale'),('Sneakers',r'')],
'sweats':[('Ensembles',r'\bset\b|suit|tracksuit|ensemble|surv[eê]t'),('Zippés',r'zip'),('Hoodies',r'hood'),('Pulls & mailles',r'sweater|knit|cardigan|jumper|\bpull\b|maille|torsad|laine|\bwool\b'),('Sweatshirts',r'')],
'hauts':[('Maillots',r'football|jersey|soccer|training|basketball'),('Polos',r'polo'),('Manches longues',r'long|manches? longues?'),('Chemises',r'button|flannel|denim shirt|casual shirt|chemise'),('T-shirts',r'')],
'vestes':[('Doudounes',r'down|puffer|parka|canada goose|maya|doudoun|doudoube|doudoude'),('Sans manches',r'vest|gilet|sans manche'),('Denim',r'denim'),('Vestes',r'')],
'bas':[('Jeans',r'\bjeans?\b|denim pant|selvedge'),('Shorts',r'\bshorts?\b|bermuda|maillot de bain|swim'),('Joggings',r'sweatpant|jogger|jogging|track'),('Pantalons',r'')],
'accessoires':[('Sacs',r'bag|backpack|tote|luggage|suitcase|rimowa|duffel|ophidia|\bsac\b|sacoche|valise'),('Maroquinerie',r'wallet|holder|purse|pouch|portefeuille|porte.?carte'),('Ceintures',r'belt|ceinture'),('Lunettes',r'glass|lunette'),('Casquettes & bonnets',r'beanie|beannie|hat\b|\bcaps?\b|cap\s|bucket|casquette|bonnet|cagoule|balaclava'),('Chaussettes & sous-vêtements',r'sock|chaussette|underwear|cale[çc]on|boxer|soutien|culotte|\bbra\b|sous.?v[eê]tement|\bstring\b|bikini'),('Écharpes',r'scarf|[ée]charpe'),('Autres',r'')],
'bijoux':[('Montres',r'watch|rolex|audemars|patek|datejust|nautilus|santos|oyster|montre'),('Parfums',r'perfume|fragrance|parfum|cologne|\d+\s?ml\b|eau de'),('Bijoux',r'')],
'enfants':[('Chaussures',r'shoe|boot|sneaker|jordan|air max|asics|keen|new balance|ugg|trainer'),('Vêtements',r'')],
'tech':[('Audio',r'airpods|headphone|headset|earbud|[ée]couteur|casque|beats|jbl|marshall|speaker|enceinte|audio|kardon|emberton'),('Gaming',r'ps5|manette|nintendo|switch|clavier|keyboard|console'),('Montres connectées',r'watch'),('Autres',r'')],
}
BRANDS=[('Louis Vuitton',r'louis\s*vuitton|\blv\b'),('Chrome Hearts',r'chrome\s*hearts'),('Fear of God Essentials',r'fear\s*of\s*god|essentials'),('Ralph Lauren',r'ralph\s*lauren|polo ralph'),('Stone Island',r'stone\s*island'),('Canada Goose',r'canada\s*goose'),('The North Face',r'north\s*face'),('Acne Studios',r'acne'),('Maison Margiela',r'margiela'),('Rick Owens',r'rick\s*owens'),('Loro Piana',r'loro\s*piana'),('Brunello Cucinelli',r'cucinelli'),('Christian Louboutin',r'louboutin'),('New Balance',r'new\s*balance'),('Off-White',r'off[\s-]*white'),('Travis Scott',r'travis\s*scott'),('Audemars Piguet',r'audemars'),('Van Cleef & Arpels',r'van\s*cleef'),('Patek Philippe',r'patek'),('Gallery Dept',r'gallery\s*dept'),('Purple Brand',r'purple\s*brand'),('Denim Tears',r'denim\s*tears'),('Palm Angels',r'palm\s*angels'),('Moose Knuckles',r'moose\s*knuckles'),('Cole Buxton',r'cole\s*buxton'),('Thom Browne',r'thom\s*browne'),('Harman Kardon',r'kardon'),
('Balenciaga',r'balenciaga'),('Dior',r'dior'),('Nike',r'nike|air\s*force|air\s*max|vapormax|shox|dunk'),('Jordan',r'jordan'),('Adidas',r'adidas|yeezy|samba|gazelle|campus'),('UGG',r'\bugg'),('Chanel',r'chanel'),('Hermès',r'herm[eè]s|hermes'),('Gucci',r'gucci'),('Prada',r'prada'),('Amiri',r'amiri'),('Supreme',r'supreme'),('Stüssy',r'st[uü]ssy'),('Burberry',r'burberry'),('Corteiz',r'corteiz|crtz'),('Moncler',r'moncler'),('Bape',r'\bbape'),('Ami',r'\bami\b'),('Casablanca',r'casablanca'),('Carhartt',r'carhartt'),('Fendi',r'fendi'),('Goyard',r'goyard'),('Cartier',r'cartier'),('Rolex',r'rolex'),('Bvlgari',r'bvlgari|bulgari'),('Hellstar',r'hellstar'),('Vetements',r'vetements'),('ERD',r'\berd\b|enfants riches'),('Ksubi',r'ksubi'),('Rimowa',r'rimowa'),('Celine',r'celine'),('Palace',r'palace'),('Apple',r'apple|airpods|iphone'),('Mertra',r'mertra'),('Derschutze',r'derschutze|der schutze'),('Peaceinwar',r'peaceinwar'),('Arc\'teryx',r'arc.?teryx'),('Lacoste',r'lacoste'),('Asics',r'asics'),('Trapstar',r'trapstar'),('Sp5der',r'sp5der'),('Represent',r'represent'),('Kenzo',r'kenzo'),('Givenchy',r'givenchy'),('Saint Laurent',r'saint\s*laurent|\bysl\b'),('Valentino',r'valentino'),('Versace',r'versace'),('Miu Miu',r'miu\s*miu'),('Bottega Veneta',r'bottega'),('Alexander McQueen',r'mcqueen'),('Golden Goose',r'golden\s*goose'),('Timberland',r'timberland'),('Converse',r'converse'),('Vans',r'\bvans\b'),('Salomon',r'salomon'),('Swatch',r'swatch'),('Casio',r'casio'),('Marshall',r'marshall'),('Beats',r'beats'),('JBL',r'\bjbl\b'),('Dyson',r'dyson'),
]
def clean(n):
    n=n.replace('（','(').replace('）',')')
    k=0
    m=re.search(r'\(?\s*(\d+)\s*\+?\s*colou?rways?\s*\)?',n,re.I)
    if m: k=int(m.group(1)); n=n[:m.start()]+n[m.end():]
    v=1 if re.search(r'\(variante\)',n,re.I) else 0
    n=re.sub(r'\(variante\)','',n,flags=re.I)
    n=re.sub(r'\(\s*\)','',n)
    n=re.sub(r'\s+',' ',n).strip(' -·,')
    return n,k,v


# Sélection « Old money » : style chic classique (maille, polos, mocassins…), sans les marques streetwear
OLD_MONEY_BRANDS = {"Ralph Lauren", "Loro Piana", "Brunello Cucinelli", "Lacoste"}
OLD_MONEY_WORDS = r"polo|cable|knit|cardigan|quarter|half.?zip|1/4|sweater|loafer|moccasin|oxford|linen|chino|cashmere|trench|blazer|tweed|wool|summer walk|boat shoe"
STREETWEAR = {"Supreme", "Chrome Hearts", "Corteiz", "Bape", "Stüssy", "Hellstar", "Sp5der", "Balenciaga", "Rick Owens",
              "ERD", "Gallery Dept", "Vetements", "Travis Scott", "Trapstar", "Fear of God Essentials", "Derschutze",
              "Mertra", "Peaceinwar", "Off-White", "Amiri", "Represent", "Palm Angels", "Denim Tears", "Purple Brand",
              "Ksubi", "Nike", "Jordan", "Adidas", "Cole Buxton", "Carhartt", "Moose Knuckles", "Canada Goose",
              "The North Face", "Maison Margiela", "Casablanca", "Asics", "New Balance", "UGG"}
OLD_MONEY_CATS = {"chaussures", "sweats", "hauts", "vestes", "bas", "accessoires"}
OLD_MONEY_EXCLUDED_NAMES = r"\balo\b|mowalola|vandythepink|ben davis|geass|hydrogen"
OLD_MONEY_EXCLUDED_TYPES = {"Hoodies", "Joggings", "Jeans", "Ensembles", "Casquettes & bonnets", "Maillots"}


def is_old_money(name, cat, sub, brand):
    if cat not in OLD_MONEY_CATS or sub in OLD_MONEY_EXCLUDED_TYPES or brand in STREETWEAR:
        return False
    if re.search(OLD_MONEY_EXCLUDED_NAMES, name.lower()):
        return False
    return brand in OLD_MONEY_BRANDS or bool(re.search(OLD_MONEY_WORDS, name.lower()))


def read_rows(xlsx_path):
    sheet = openpyxl.load_workbook(xlsx_path)["Catalogue"]
    for photo, name, category, price, link in (row[:5] for row in sheet.iter_rows(min_row=7)):
        if not name.value:
            continue
        image = re.search(r'IMAGE\("([^"]+)"', str(photo.value or ""))
        yield {
            "name": str(name.value).strip(),
            "category": str(category.value or "").strip(),
            "price": str(price.value or ""),
            "image": image.group(1) if image else "",
            "link": link.hyperlink.target if link.hyperlink else "",
        }


def to_item(row):
    name, colourways, variant = clean(row["name"])
    cat = MAIN.get(row["category"])
    if not cat:
        raise ValueError(f"Catégorie inconnue : {row['category']!r} ({row['name']})")
    low = name.lower()
    sub = next(label for label, rx in SUB[cat] if rx == "" or re.search(rx, low))
    hits = [(m.start(), brand) for brand, rx in BRANDS for m in [re.search(rx, low)] if m]
    usd = re.search(r"\$\s*([\d.,]+)", row["price"])
    cny = re.search(r"¥\s*([\d.,]+)", row["price"])
    brand = min(hits)[1] if hits else ""
    return {
        "n": name, "c": cat, "s": sub, "b": brand,
        "u": float(usd.group(1).replace(",", "")) if usd else None,
        "y": float(cny.group(1).replace(",", "")) if cny else None,
        "i": row["image"], "l": row["link"], "k": colourways, "v": variant,
        "o": 1 if is_old_money(name, cat, sub, brand) else 0,
    }


def main():
    if len(sys.argv) != 2:
        sys.exit("Utilisation : python tools/build-data.py KAYZER_BBDBuy.xlsx")
    items = [to_item(row) for row in read_rows(sys.argv[1])]
    out = Path(__file__).resolve().parent.parent / "js" / "data.js"
    payload = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
    out.write_text(
        "/* Généré par tools/build-data.py — ne pas modifier à la main */\n"
        "// n nom · c catégorie · s type · b marque · u prix $ · y prix ¥ · i photo · l lien · k coloris · v variante · o old money\n"
        f"window.KAYZER_ITEMS = {payload};\n",
        encoding="utf-8",
    )
    print(f"{len(items)} articles écrits dans {out}")


if __name__ == "__main__":
    main()
