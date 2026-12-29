# Derrière la toile : le mur

Sujet : la galerie qui présente les sites créatifs. Trois mises en page existent, une par branche :
`galerie-bandeaux`, `galerie-mur`, `galerie-plongee`. Elles partagent `src/commun/`, `oeuvres.json` et les films.

```
Phrase        : C'est le site où tu tires un mur sans fin, et le mur prend la couleur du site vers lequel tu vas.
Geste         : tirer le mur dans tous les sens (souris, doigt, molette, flèches).
Invitation    : on arrive de loin, le mur s'approche ; les voisins dépassent des bords ; le mur glisse seul
                tant qu'on n'y a pas touché ; une phrase dit comment faire.
Réponse       : le mur suit la main, recule quand on tire fort, puis se pose sur un site et change de couleur.
Entrer        : l'image cliquée, même un détail, s'agrandit et devient le vrai site, en direct.
Tout voir     : le mur recule jusqu'à montrer tous les sites (bouton, Espace, ou pincer).
Trace         : « Déjà visité » sous les sites qu'on a ouverts.
Monde         : le mur d'atelier où l'on épingle grandes images, détails agrandis et titres avant une exposition.
Rendu         : images et lettres à plat, sans cadre ni ombre ; DOM et transformations CSS, sans bibliothèque.
Palette       : celle du site au centre (`style.fond` et `style.encre` dans oeuvres.json), pour tout l'écran.
Typo          : celle de chaque site pour son titre ; Roboto Flex pour les textes.
Son           : papier qui glisse, une note sourde par site.
```

## Les règles qui la font tenir

1. Cinq accrochages différents (`src/accrochage.js`), trois pour les écrans en hauteur ; chacun a un film, un titre, un texte et le plus souvent un détail agrandi.
2. La grille est en quinconce et sans fin : deux voisins ne montrent jamais le même site, dès cinq sites.
3. Tout l'écran n'a que deux couleurs à la fois, celles du site au centre ; le reste vient des images.
4. Un seul film tourne à la fois, et son détail agrandi bouge avec lui.
5. Essayée avec 1, 5 et 40 œuvres.

Essayer une autre liste : `OEUVRES=/chemin/liste.json npm run dev`.
