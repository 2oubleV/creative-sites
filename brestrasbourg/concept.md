Draw          : "Le mot-valise géographique", tiré d'une recherche de quatre idées (décembre 2026)
Sentence      : C'est le site où tu étires le nom d'un village jusqu'au suivant, et la France devient un seul mot.
Gesture       : tirer la fin d'un mot comme un élastique, lâcher sur un village qui commence par ses dernières lettres
Invitation    : BREST s'étire tout seul jusqu'à STRASBOURG, puis RASBOURG pend au bout avec deux chevrons ; les villages possibles sont écrits, leurs premières lettres en jaune
Response      : les lettres s'élargissent sous la main, corde pincée à la soudure, une onde redresse les lettres de toute la carte, le mot grandit dans la bande du bas
Escalation    : chaque mer touchée se remplit de bleu ; au bout de trois, la France est une île blanche barrée de mots
Surprise      : passer sur un mot posé le fait sonner, plus grave s'il est plus long ; le mot final se fait prononcer par une voix de synthèse
Ending        : le mot touche la Manche (ou la mer du Nord), l'Atlantique et la Méditerranée : le trajet se rejoue en mélodie, et devient une affiche à garder
World         : signalétique et affiche typographique : mots en caoutchouc, surligneur
Rendering     : lettres seules, en Canvas 2D ; capitales extraites de Roboto Flex à cinq largeurs et mélangées point par point
Palette       : #ECEFF1 terre, #DAE2E7 mer endormie, #5C8BFF mer touchée, #111111 mots, #E6FF2A lettres partagées, #FF4FA3 cul-de-sac
Type          : Roboto Flex, une seule famille : son axe de largeur (25 à 151) est le sujet du site
Sound         : corde (Karplus-Strong) dont la hauteur suit la distance en kilomètres ; choc sourd à la soudure ; souffle et accord quand une mer se remplit
Forbidden     : quiz de communes, carte de points colorés à survoler, générateur de noms au hasard, frise de panneaux d'entrée de ville
Discarded     : Ne bougeons plus ; Par temps clair ; Siffler le jour
Rule          : au moins deux lettres communes, sans accents ni tirets, le plus grand recouvrement possible ; un village ne sert qu'une fois
Measured      : 34 746 communes de métropole ; en jouant au hasard mais en saisissant les mers visibles, on touche les trois en 4 villages (médiane) et on finit dans 84 % des cas sans revenir en arrière
Sources       : noms, positions, contours et populations : https://geo.api.gouv.fr (contours administratifs sous ODbL ; public/communes.txt en dérive et garde cette licence)
                trait de côte : Natural Earth, domaine public, via le paquet npm world-atlas
                « au bord de la mer » : calculé par outils/donnees.mjs (bord de commune sans voisine et le long du trait de côte), 757 communes ; ce n'est pas la liste officielle de la loi littoral
