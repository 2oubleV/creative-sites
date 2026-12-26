# Nonpareilles

Sujet : comment une IA fabrique une image (les modèles de diffusion). Site pédagogique, à jouer.

```
Tirage        : geste « laisser tomber », monde « pâtisserie de vitrine », humeur « timide »
Phrase        : C'est le site où tu secoues une cloche pleine de perles de sucre, et où elles
                retombent en gâteau : celui qui est écrit sur l'étiquette.
Geste         : maintenir pour secouer (les perles s'envolent), relâcher pour laisser retomber.
Invitation    : une religieuse en perles de sucre sous une cloche de verre ; de temps en temps
                la cloche frémit toute seule et quelques perles sautent. Et, puisque le site
                explique : une page d'explication au départ, le but de chaque étape sous
                l'étiquette, un rappel des touches en haut.
Réponse       : dès l'appui, la cloche tremble, la caméra s'approche, le mur s'éclaire, le
                gâteau se défait en tempête de perles multicolores, avec un crépitement de sucre.
Escalade      : cinq étapes, une idée chacune : défaire et refaire, changer l'étiquette,
                secouer peu (la religieuse revient sans tête), régler l'insistance, mélanger
                deux étiquettes pour un gâteau qui n'existe pas. Une étagère garde les
                derniers gâteaux retombés.
Surprise      : les perles ne suivent aucune animation écrite. Un vrai réseau de neurones,
                entraîné pour ce site, décide du pas de chacune, en direct dans la carte graphique.
Fin           : une carte « Ce qu'il faut retenir », avec ce que le site simplifie et les
                sources, puis la vitrine reste ouverte en jeu libre.
Monde         : la vitrine d'une pâtisserie de luxe la nuit, cloches de verre, étiquettes à la
                française, perles de sucre (les « nonpareilles » des confiseurs).
Rendu         : jouet, studio photo : un seul objet, lumière douce, focale longue, perles
                rondes ombrées une à une.
Palette       : #2A1626 prune (fond), #F3C9CF rose dragée (présentoir), #B9D6A8 pistache
                (accents), #FBF3E4 crème (texte, étiquette), #C9A24B laiton (touches, filets),
                #4A2A1A chocolat (ombres des gâteaux)
Typo          : Bodoni Moda (les étiquettes de vitrine, les titres) et Jost (les explications,
                l'enseigne de boutique des années 20) ; rien d'autre.
Son           : crépitement de sucre sur le verre (pendant la secousse), petite pluie de perles
                qui retombe (un grain par pas), carillon de porte quand un gâteau est fini.
Interdit      : l'image floue qui se précise au défilement ; le nuage de particules sur fond
                noir qu'on fait tourner à la souris ; le champ « prompt » et sa toile ; la
                chambre noire du photographe.
Écartées      : « Tamponner l'herbier » (chaque coup de tampon range un peu le pollen en plante) ;
                « La tempête de sable » (le vent tombe et un colosse reste debout).
```

## La correspondance, mot pour mot

| Dans la vitrine | Dans un modèle de diffusion |
|---|---|
| Une perle de sucre : sa place et sa couleur | Un échantillon : ici 6 nombres, pour une image des milliers au moins |
| Secouer | Ajouter du bruit (le sens facile) |
| Laisser retomber, pas à pas | Débruiter : le réseau prédit le bruit à retirer, 30 fois de suite |
| L'étiquette | Le texte de la commande (le « prompt ») |
| Secouer un peu seulement | Image vers image : on garde la silhouette |
| L'insistance | Le guidage (« classifier-free guidance ») |
| Deux étiquettes mélangées | Une commande que le modèle n'a jamais vue |
| Rejouer la même secousse | La graine (« seed ») |

## Ce qui est vrai

- Le réseau est un vrai modèle de diffusion, entraîné par `outils/entrainer.py` sur six gâteaux
  dessinés en points par le même script. Il prédit le bruit de chaque perle (position et couleur).
- Il tourne en direct dans le navigateur, dans des shaders (`src/reseau.js`). Aucune trajectoire n'est
  enregistrée. Le calcul du navigateur est comparé à celui de PyTorch sur des exemples exportés avec
  le modèle (`window.__nonpareilles.controle()` : écart mesuré de 0,000003).
- Chaque perle est un tirage indépendant : c'est le nuage entier qui dessine le gâteau.
  Dans un générateur d'images, c'est l'inverse : une image entière est un seul tirage, fait de
  milliers de nombres au moins. Le site le dit.
- Limite : six gâteaux, un réseau minuscule (16 886 réglages). Celui de Stable Diffusion 1 en compte
  environ 860 millions (source ci-dessous).

## Sources (vérifiées en ligne le 26/12/2026)

- Ho, Jain, Abbeel, « Denoising Diffusion Probabilistic Models », 2020 : https://arxiv.org/abs/2006.11239
- Ho, Salimans, « Classifier-Free Diffusion Guidance », 2022 : https://arxiv.org/abs/2207.12598
- Meng et al., « SDEdit », 2021 (secouer un peu, puis débruiter) : https://arxiv.org/abs/2108.01073
- Rombach et al., « High-Resolution Image Synthesis with Latent Diffusion Models », 2021 : https://arxiv.org/abs/2112.10752
- Taille de Stable Diffusion 1 (réseau de 860 millions de paramètres) : https://github.com/CompVis/stable-diffusion
