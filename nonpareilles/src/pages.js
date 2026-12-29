// Tous les textes d'explication : la page de départ, une carte après chaque étape, le bilan.
export const NOMS = ['Religieuse', 'Paris-brest', 'Croquembouche', 'Mille-feuille', 'Éclair', 'Macaron']

export const ETAPES = ['Étape 1 sur 5 · Défaire et refaire', 'Étape 2 sur 5 · Changer le mot', 'Étape 3 sur 5 · Secouer peu', 'Étape 4 sur 5 · Insister', 'Étape 5 sur 5 · Mélanger', 'Jeu libre']

// [texte long (clavier et souris), texte court (au doigt)]
export const CONSIGNES = [
  ['Défaites ce gâteau : maintenez ESPACE (ou le clic sur la cloche) jusqu’à remplir la jauge, puis relâchez.', 'Défaites ce gâteau : gardez le doigt sur la cloche jusqu’à remplir la jauge, puis relâchez.'],
  ['Choisissez une autre étiquette, par exemple Éclair (touche 5), puis secouez à fond.', 'Touchez une autre étiquette, par exemple Éclair, puis secouez à fond.'],
  ['Revenez à Religieuse (touche 1), puis secouez un peu seulement : relâchez dans la zone dorée.', 'Revenez à Religieuse, puis secouez un peu : relâchez dans la zone dorée.'],
  ['Mettez l’insistance à 0 (flèche ←) et secouez à fond.', 'Mettez l’insistance à 0, puis secouez à fond.'],
  ['MAJ + un chiffre ajoute une seconde étiquette. Mélangez-en deux, puis secouez à fond.', 'Touchez « Mélanger », puis une seconde étiquette. Secouez à fond.'],
  ['Tout est permis. R rejoue exactement la même secousse.', 'Tout est permis : étiquettes, insistance, mélanges.'],
]
export const SUITE_INSISTANCE = ['Maintenant l’inverse : insistance au maximum (flèche →), et secouez à fond.', 'Maintenant au maximum, et secouez à fond.']
export const SUITE_INSISTANCE_0 = ['Reste l’autre extrême : insistance à 0 (flèche ←), et secouez à fond.', 'Reste l’autre extrême : à 0, et secouez à fond.']

const milliers = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f')

export function pages(modele, perles) {
  const exemples = Math.round(modele.pas_entrainement * 8192 / 1e6)
  const reglages = milliers(Math.round(modele.reglages / 100) * 100)
  return {
    intro: {
      sur: 'Nonpareilles',
      titre: 'Comment une IA fabrique-t-elle une image\u00a0?',
      corps: `
        <p class="chapo">Elle ne dessine pas. Elle part d’un nuage de hasard, et retire le hasard petit à petit, jusqu’à ce qu’il reste une image. Cette méthode s’appelle la <b>diffusion</b> ; c’est celle des générateurs d’images comme Stable Diffusion.</p>
        <p>Ici, l’image est un gâteau fait de ${milliers(perles)} perles de sucre, sous une cloche de verre. Vous allez :</p>
        <ol>
          <li><b>Secouer</b> la cloche : le gâteau devient du hasard.</li>
          <li><b>Relâcher</b> : un réseau de neurones fait retomber les perles, pas à pas.</li>
          <li><b>Changer l’étiquette</b>, la force, l’insistance, et voir ce que ça change.</li>
        </ol>
        <ul class="clavier">
          <li><kbd>Espace</kbd> maintenir pour secouer, relâcher pour laisser retomber</li>
          <li><kbd>1</kbd> à <kbd>6</kbd> changer l’étiquette</li>
          <li><kbd>←</kbd> <kbd>→</kbd> régler l’insistance</li>
          <li><kbd>R</kbd> rejouer la même secousse · <kbd>H</kbd> cette page · <kbd>M</kbd> le son</li>
        </ul>
        <p class="note">Rien n’est filmé d’avance : un vrai petit réseau de neurones, entraîné pour ce site (${reglages} réglages), décide en direct du trajet de chaque perle.</p>`,
      oui: 'Ouvrir la vitrine', reprise: 'Retour à la vitrine',
    },
    apres0: {
      sur: 'Étape 1 · Ce que vous venez de voir',
      titre: 'Elle ne range pas : elle devine',
      corps: `
        <p>Secouer, c’est <b>ajouter du hasard</b>. N’importe qui sait le faire, et il n’y a rien à apprendre.</p>
        <p>Le chemin inverse, lui, ne s’écrit pas : il s’apprend. Pendant l’entraînement, on a montré à ce réseau des perles secouées, environ ${exemples} millions de fois, en lui posant toujours la même question : « quel hasard a-t-on ajouté ? ».</p>
        <p>Quand vous relâchez, il devine ce hasard et en retire un peu. Puis il recommence : <b>30 pas</b> pour une secousse complète.</p>
        <p class="note">Regardez bien : les perles ne retrouvent pas leur place d’avant. Ce gâteau-là est neuf.</p>`,
      suite: 'Étape suivante : lui demander autre chose.',
      oui: 'Continuer',
    },
    apres1: {
      sur: 'Étape 2 · Ce que vous venez de voir',
      titre: 'Le nuage ne contient aucun gâteau',
      corps: `
        <p>Après une secousse complète, il ne reste <b>rien</b> de l’ancien gâteau : seulement du hasard. C’est l’<b>étiquette</b> qui décide de la suite. À chaque pas, le réseau la lit et penche un peu de son côté.</p>
        <p>Dans un générateur d’images, l’étiquette est la phrase que vous tapez (le « prompt »).</p>
        <p class="note"><span class="au-clavier">La touche <kbd>R</kbd> rejoue exactement la même secousse. </span>Même hasard et même étiquette : même gâteau, à la perle près. Ce hasard de départ a un nom, la « graine » (seed).</p>`,
      suite: 'Étape suivante : secouer moins fort.',
      oui: 'Continuer',
    },
    apres2: {
      sur: 'Étape 3 · Ce que vous venez de voir',
      titre: 'Secouer peu, c’est retoucher',
      corps: `
        <p>Ce n’est pas une vraie religieuse : le plus souvent, <b>il lui manque la tête</b>.</p>
        <p>Avec si peu de hasard, les perles ne peuvent pas aller loin. Le réseau a suivi la nouvelle étiquette, mais avec ce qu’il avait sous la main : la forme de l’ancien gâteau.</p>
        <p>C’est ainsi qu’on transforme un croquis ou une photo avec ces modèles : on y ajoute du hasard, mais pas trop, puis on laisse le modèle finir. On appelle cela « image vers image ».</p>
        <p class="note">Peu de hasard : on reste près de l’original. Beaucoup : on obéit surtout à l’étiquette.</p>`,
      suite: 'Étape suivante : un réglage que tous ces outils ont.',
      oui: 'Continuer',
    },
    apres3: {
      sur: 'Étape 4 · Ce que vous venez de voir',
      titre: 'Obéir un peu, beaucoup, trop',
      corps: `
        <p>À <b>0</b>, le réseau ignore l’étiquette : il fait retomber un peu de tout ce qu’il connaît, les six gâteaux à la fois.</p>
        <p>Au <b>maximum</b>, il en fait trop : contours durs, couleurs forcées, perles égarées. Une caricature.</p>
        <p>Le secret : à chaque pas, le réseau calcule <b>deux fois</b>, avec l’étiquette et sans. L’insistance dit de combien pousser dans la direction qui sépare les deux réponses.</p>
        <p class="note">Dans les générateurs d’images, ce réglage s’appelle « guidance » ou « CFG ».</p>`,
      suite: 'Dernière étape : demander ce qu’il n’a jamais vu.',
      oui: 'Continuer',
    },
    apres4: {
      sur: 'Étape 5 · Ce que vous venez de voir',
      titre: 'Un gâteau qui n’existe pas',
      corps: `
        <p>Ce réseau n’a vu que six gâteaux, jamais celui-ci.</p>
        <p>Mais pour lui, une étiquette n’est pas un mot : c’est une liste de 16 nombres. Entre deux listes, il y a un milieu, et le réseau accepte ce milieu comme une étiquette de plus.</p>
        <p>C’est pour cette raison qu’un générateur peut produire une image qu’aucune photo ne montre : il mélange ce qu’il a appris.</p>`,
      oui: 'Ce qu’il faut retenir',
    },
    bilan: {
      sur: 'Pour finir',
      titre: 'Ce qu’il faut retenir',
      corps: `
        <ol class="retenir">
          <li><b>Abîmer est facile, réparer s’apprend.</b> On ajoute du hasard à des exemples, et le réseau apprend à deviner ce hasard.</li>
          <li><b>Une image naît du hasard</b>, nettoyé en quelques dizaines de pas.</li>
          <li><b>Le texte oriente chaque pas.</b> L’insistance règle à quel point.</li>
          <li><b>Peu de hasard retouche, beaucoup remplace.</b></li>
        </ol>
        <p class="note"><b>Ce qui est simplifié ici.</b> Chaque perle est tirée à part et tient en 6 nombres (sa place, sa couleur) : c’est le nuage entier qui dessine le gâteau. Dans un générateur, c’est une image entière qui est un seul tirage, fait de milliers de nombres au moins. Ce réseau compte ${reglages} réglages ; celui de Stable Diffusion 1, environ 860 millions.</p>
        <p class="sources">Sources :
          <a href="https://arxiv.org/abs/2006.11239" target="_blank" rel="noopener">la diffusion (Ho et al., 2020)</a>,
          <a href="https://arxiv.org/abs/2207.12598" target="_blank" rel="noopener">l’insistance (Ho et Salimans, 2022)</a>,
          <a href="https://arxiv.org/abs/2108.01073" target="_blank" rel="noopener">secouer peu (Meng et al., 2021)</a>,
          <a href="https://arxiv.org/abs/2112.10752" target="_blank" rel="noopener">Stable Diffusion (Rombach et al., 2021)</a>.</p>`,
      oui: 'Jeu libre', non: 'Recommencer',
    },
  }
}
