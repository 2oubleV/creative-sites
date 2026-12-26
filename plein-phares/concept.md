# Plein phares

```
Tirage        : geste « éclairer », monde « panneau de signalisation », humeur « timide »
Phrase        : C'est le site où tu éclaires une phrase écrite sur des panneaux d'autoroute géants,
                et où un mot change de sens selon ce que tu éclaires.
Geste         : éclairer (le pointeur ou le doigt dirige le faisceau des phares)
Invitation    : nuit noire, un tableau de bord, trois mots en lettres lumineuses : « ALLUMEZ VOS PHARES ».
                Dès que les phares sont allumés, le pointeur est le faisceau : tout ce qu'il touche s'embrase.
Réponse       : le panneau touché s'embrase (film réfléchissant), il tinte, et les lamelles du grand
                panneau brun commencent à tourner vers un dessin : le sens du mot.
Escalade      : 1. « avocat » : un voisin par sens. 2. « bouchon » : un voisin ne compte pas.
                3. « phare » : deux voisins tirent en sens contraire, et tout allumé, le modèle hésite. Puis il allume ses propres
                projecteurs (ses vrais poids d'attention). Enfin, un panneau vide : le modèle devine le mot.
Surprise      : la plupart des projecteurs du modèle visent le ciel (les repères invisibles de début
                et de fin de phrase), pas les mots. Et l'appel de phares éclaire tout d'un coup.
Fin           : plein phares, tous les panneaux s'allument jusqu'à l'horizon, le modèle écrit
                « TUNNEL » (« le chauffeur voit enfin le bout du tunnel »), on roule vers la lumière.
Monde         : la signalisation autoroutière française de nuit : portiques, panneaux bruns illustrés
                des sites touristiques, panneaux à lamelles tournantes, messages à diodes orange.
Rendu         : 3D de nuit presque noire, tout ce qui se voit est rétroréfléchi par le faisceau.
Palette       : #05070D nuit · #F4F6EE blanc réfléchissant (texte, marquage) · #0D4A9E bleu autoroute ·
                #6B3D1F brun touristique (le mot à comprendre) · #FF9A1A orange des diodes (la voix du site) ·
                #D7261E rouge (voie fermée, feux arrière)
Typo          : Overpass 800 (dessinée d'après l'alphabet des panneaux routiers), Doto pour les diodes
Son           : tintement d'un panneau qui s'allume ; claquement des lamelles qui tournent ;
                relais du plein phares et accord final. Fond : moteur au ralenti et bruine.
Interdit      : le réseau de neurones lumineux, la galaxie de mots, la bille sur la montagne, le schéma 3D d'un modèle
Écartées      : « La butte de triage » (une gare de triage écrit une phrase, wagon par wagon) ;
                « La cloche » (accorder une cloche à coups de marteau pour comprendre l'apprentissage)
```

## Ce qui est vrai, et comment c'est calculé

Tout ce que les panneaux répondent vient d'un vrai modèle de langue, CamemBERT (`almanach/camembert-base`),
calculé à l'avance par `outils/attention.py` et rangé dans `src/donnees.json`.

- **Le sens du mot.** Pour chaque combinaison de panneaux allumés, le modèle lit la phrase avec un masque
  d'attention : il n'a pas le droit de regarder les panneaux éteints. On compare alors la représentation qu'il
  se fait du mot (moyenne de ses quatre derniers étages) à celles du même mot dans huit phrases sans ambiguïté
  pour chaque sens. Le score est la différence des deux ressemblances, divisée par l'écart typique entre les
  deux sens. Le panneau bascule quand ce score dépasse un seuil (0,75 pour « avocat », 0,55 pour « bouchon »,
  0,85 pour « phare ») : le seuil est un choix d'affichage, le score est celui du modèle.
- **Entre deux.** Un panneau à moitié éclairé donne une valeur interpolée entre les combinaisons calculées.
- **Les projecteurs du modèle.** Ce sont ses vrais poids d'attention depuis le mot « phare », tête par tête et
  étage par étage (12 × 12). Sur cette phrase (« Face à la mer, le phare de sa voiture éclaire le port. »), 72 % de cette attention va aux deux repères invisibles de début
  et de fin de phrase, 6 % à la ponctuation, 8 % au mot lui-même et 14 % aux autres mots.
- **Le mot deviné.** Le dernier panneau est un trou (`<mask>`). Pour chaque combinaison de panneaux allumés,
  on affiche le mot que le modèle juge le plus probable, avec sa probabilité.
- **Limites.** CamemBERT est un modèle « à trous » de la famille BERT, pas un modèle qui écrit comme ChatGPT.
  Le mécanisme d'attention est le même. Et l'attention qu'on voit n'explique pas tout ce que le modèle fait :
  c'est justement ce que montre la différence entre ses projecteurs et l'effet d'un mot qu'on lui cache.

## Sources
- Vaswani et al., « Attention Is All You Need », 2017 : https://arxiv.org/abs/1706.03762
- Martin et al., « CamemBERT: a Tasty French Language Model », 2020 : https://arxiv.org/abs/1911.03894
- Clark et al., « What Does BERT Look At? », 2019 (attention vers les repères) : https://arxiv.org/abs/1906.04341
- Jain et Wallace, « Attention is not Explanation », 2019 : https://arxiv.org/abs/1902.10186
