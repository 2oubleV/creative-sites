# Derrière la toile

Sujet : la galerie qui présente les sites créatifs. Sobre, faite pour grandir, et neutre pour accueillir n'importe quel style.

```
Phrase        : C'est le site où tu feuillettes un bac d'estampes, et chaque estampe s'ouvre sur un vrai site.
Geste         : tirer l'estampe de devant vers soi (molette, flèches, doigt).
Invitation    : le haut des estampes suivantes dépasse, avec leur titre ; celle de devant s'incline
                d'elle-même tant qu'on n'a rien fait ; une ligne dit comment faire, puis disparaît.
Réponse       : l'estampe bascule dans le bac avec un bruit de papier, les autres avancent d'un rang.
Entrer        : l'image quitte son papier, remplit l'écran, et devient le vrai site, en direct.
                « Revenir au bac », Échap ou le bouton retour la reposent à sa place.
Tout voir     : les estampes s'étalent sur la table, toutes au même format, puis se rangent.
Trace         : une pastille rouge sur ce qu'on a déjà visité, comme dans les galeries.
Monde         : le bac à estampes et la marge blanche du tirage.
Rendu         : DOM et transformations 3D en CSS, ressorts en JavaScript, sans bibliothèque.
Palette       : #DFE1E1 mur · #FCFCFB papier · #17181A encre · #54585C texte secondaire · #D2382B pastille.
                Toute autre couleur vient des œuvres.
Typo          : Instrument Sans, une seule taille ou presque : la typo se tait.
Son           : papier qui bascule, pile qu'on étale, image qui s'envole.
```

## Les règles qui la font tenir

1. Un seul site en grand à la fois : deux styles opposés ne se gênent pas.
2. Le même papier pour tous : la marge blanche va avec tout.
3. Seule l'estampe de devant est animée ; les autres sont des images fixes.
4. La pile se resserre vers le fond : essayée à 4, 12 et 40 œuvres.

Essayer une autre liste : `OEUVRES=/chemin/liste.json npm run dev`.

## Écartées

La toile percée (trop abstraite) ; le métro, le ticket de caisse, les théâtres de papier (trop de décor) ; les lames d'images côte à côte (ne grandissent pas, et les styles se gênent). Leur code est dans `lab/galerie-essais`.
