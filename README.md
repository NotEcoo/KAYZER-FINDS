# KAYZER FINDS

Catalogue d'articles BBDBuy : 1 871 articles avec photo, prix et lien direct (code d'invitation FJ9whE), triés par catégorie, type et marque.

Site statique : HTML, CSS et JavaScript, sans framework ni dépendance. Seules les polices viennent de Google Fonts.

## Structure

```
index.html            page unique : hero, catégories, catalogue, commande, footer
css/style.css         couleurs, typo, mise en page et composants
css/animations.css    animations (titre, bandeau des marques, apparitions)
css/responsive.css    adaptations tablette et mobile
js/data.js            catalogue généré à partir du fichier Excel
js/catalog.js         hero, catégories, filtres, recherche, tri, liste
js/animations.js      apparitions au scroll, fondu des photos, parallaxe
js/interactions.js    en-tête, menu mobile, copie du code, retour en haut
assets/icons/         favicon
tools/build-data.py   script de mise à jour du catalogue
```

## Voir le site

Double-clique sur `index.html` : il s'ouvre dans ton navigateur.

Les photos sont chargées depuis le site de Weidian (geilicdn). Elles s'affichent dans un vrai navigateur, mais pas dans l'aperçu de certaines applis.

## Mettre le site en ligne (gratuit)

**Netlify Drop** : va sur app.netlify.com/drop et glisse le dossier entier.

**Cloudflare Pages** : dans Workers & Pages, crée un projet avec « Upload assets » et envoie le dossier.

## Mettre à jour le catalogue

1. Modifie ton fichier Excel (onglet « Catalogue » : PHOTO, PRODUIT, CATÉGORIE, PRIX, LIEN).
2. Installe Python, puis une seule fois : `pip install openpyxl`
3. Depuis ce dossier : `python tools/build-data.py chemin/vers/ton-fichier.xlsx`
4. Remets le dossier en ligne.

Le script trouve le type (Hoodies, Doudounes, Jeans…) et la marque à partir du nom de l'article. Si un article est mal classé, ajoute un mot-clé dans les listes `SUB` ou `BRANDS` en haut du script.

La sélection **Old money** est faite par le même script (`is_old_money`) : marques classiques (Ralph Lauren, Loro Piana, Brunello Cucinelli, Lacoste) ou mots-clés (polo, knit, cardigan, loafer…), sans les marques streetwear. Pour ajouter ou retirer des articles, modifie `OLD_MONEY_BRANDS`, `OLD_MONEY_WORDS` ou `OLD_MONEY_EXCLUDED_NAMES`. Lien direct : `index.html#old-money`.

## Liens à vérifier si tu les changes

- Inscription BBDBuy : `https://www.bbdbuy.com/register?inviteCode=FJ9whE`
- Discord : `https://discord.gg/c53DBXRFry`

Ils apparaissent dans `index.html` (et le code dans `js/interactions.js`).
