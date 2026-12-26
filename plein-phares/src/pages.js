// Les pages d'explication : une au départ, une après chaque étape, une à l'arrivée.
// Chaque page : sur (petit titre), titre, corps (HTML), suite (ce qui vient après), oui (bouton principal).
import { PART_VIDE } from './tableaux.js'

const brun = '<b class="brun">panneau brun</b>'
const k = (...t) => t.map(x => `<kbd>${x}</kbd>`).join('')

export const PAGES = {
  intro: {
    sur: 'Plein phares',
    titre: 'Comment une IA comprend-elle un mot ?',
    corps: `
      <p>« Avocat » : un fruit ou un juriste ? Impossible à dire sans les mots autour. Une IA de texte fait comme nous : pour comprendre un mot, elle regarde ses voisins.</p>
      <p>Ici, une phrase est écrite sur des panneaux d'autoroute. <strong>Vos phares décident quels mots l'IA a le droit de voir.</strong></p>
      <ol>
        <li><span class="souris">Visez un panneau avec la souris</span><span class="doigt">Glissez le doigt vers un panneau</span> pour l'éclairer. Un mot éteint est caché à l'IA.</li>
        <li>Regardez le ${brun} : il montre ce que l'IA comprend à cet instant.</li>
        <li>Trouvez les deux sens du mot pour rouler jusqu'à la phrase suivante.</li>
      </ol>
      <dl class="clavier">
        <dt>${k('←', '↑', '↓', '→')}</dt><dd>viser (ou <span id="zqsd">Z Q S D</span>)</dd>
        <dt>${k('1', '2', '3')}…</dt><dd>viser directement un mot de la phrase</dd>
        <dt>${k('Espace')}</dt><dd>appel de phares : tout s'éclaire un instant</dd>
        <dt>${k('I')}</dt><dd>un indice</dd>
        <dt>${k('H')} ${k('M')}</dt><dd>cette aide, le son</dd>
      </dl>
      <p class="note">Rien n'est écrit à la main : les réponses viennent d'un vrai modèle de langue, CamemBERT, interrogé à l'avance.</p>`,
    oui: 'Allumer les phares', reprise: 'Reprendre la route',
  },
  apres0: {
    sur: 'Phrase 1 sur 3 : ce que vous venez de voir',
    titre: 'Même mot, autres voisins, autre sens',
    corps: `
      <p>Le mot « avocat » n'a pas bougé. Vous avez seulement changé les voisins que l'IA pouvait voir : avec « En salade », elle y voit un fruit ; avec « plaide », un juriste.</p>
      <p>Une IA de texte n'a donc pas un sens rangé par mot. <strong>Elle le recalcule à chaque phrase, d'après les mots autour.</strong></p>`,
    suite: 'Phrase suivante : tous les voisins comptent-ils autant ?',
    oui: 'Continuer',
  },
  apres1: {
    sur: 'Phrase 2 sur 3 : ce que vous venez de voir',
    titre: 'Tous les voisins ne pèsent pas pareil',
    corps: `
      <p>« de champagne » suffit pour un bouchon de liège. « au péage » ou « de l'autoroute » suffisent pour un embouteillage. Mais « saute », tout seul, ne change presque rien.</p>
      <p><strong>Pour chaque mot, le modèle dose ce que chaque voisin apporte.</strong> Certains décident de tout, d'autres comptent à peine.</p>`,
    suite: 'Phrase suivante : que se passe-t-il quand deux voisins se contredisent ?',
    oui: 'Continuer',
  },
  apres2: {
    sur: 'Phrase 3 sur 3 : ce que vous venez de voir',
    titre: 'Deux voisins se contredisent, et elle hésite',
    corps: `
      <p>« Face à la mer » tire vers le phare du port, « de sa voiture » vers celui d'une auto. Vous, vous tranchez : c'est le phare de la voiture. Le modèle, avec toute la phrase allumée, reste entre les deux.</p>
      <p>Ce dosage entre voisins porte un nom : <strong>l'attention</strong>. C'est le mécanisme au cœur des IA de texte depuis 2017.</p>`,
    suite: 'Jusqu\'ici, c\'est vous qui éclairiez. Maintenant, le modèle allume ses propres projecteurs : 12 par étage, sur 12 étages. Regardez où ils visent quand il lit le mot « phare ».',
    oui: 'Voir ses projecteurs',
  },
  apres3: {
    sur: 'Les projecteurs du modèle : ce que vous venez de voir',
    titre: 'Elle ne regarde pas comme nous',
    corps: `
      <p>Ces faisceaux étaient les vrais réglages d'attention du modèle pour le mot « phare ». Environ ${Math.round(PART_VIDE * 10)} sur 10 visaient le vide : deux repères invisibles que le modèle ajoute au début et à la fin de chaque phrase.</p>
      <p><strong>Regarder où va l'attention ne suffit donc pas à expliquer ce qu'une IA décide.</strong> Les chercheurs le disent aussi.</p>`,
    suite: 'Dernière étape : le dernier mot de la phrase est caché, et l\'IA doit le deviner. C\'est en devinant des mots cachés, sur des millions de phrases, que ce modèle a appris le français. Éclairez les panneaux, et regardez sa réponse changer.',
    oui: 'Continuer',
  },
  bilan: {
    sur: 'Arrivée',
    titre: 'Ce qu\'il faut retenir',
    corps: `
      <ul>
        <li>Un mot n'a pas de sens tout seul : le modèle le recalcule d'après ses voisins.</li>
        <li>Tous les voisins ne pèsent pas pareil. Ce dosage s'appelle l'attention.</li>
        <li>L'attention n'explique pas tout : une bonne part vise des repères invisibles.</li>
        <li>Ce modèle-ci, CamemBERT, complète des phrases à trous. Les IA de conversation utilisent le même mécanisme pour écrire le mot suivant, à partir des mots déjà écrits.</li>
      </ul>
      <p class="note">Pour aller plus loin :
        <a href="https://arxiv.org/abs/1706.03762" target="_blank" rel="noopener">l'article qui a lancé l'attention (2017)</a>,
        <a href="https://arxiv.org/abs/1911.03894" target="_blank" rel="noopener">CamemBERT (2020)</a>,
        <a href="https://arxiv.org/abs/1906.04341" target="_blank" rel="noopener">où regarde un tel modèle (2019)</a>,
        <a href="https://arxiv.org/abs/1902.10186" target="_blank" rel="noopener">l'attention n'est pas une explication (2019)</a>.</p>`,
    oui: 'Recommencer', non: 'Rester ici',
  },
}

// Le bandeau du bas : où on en est, et quoi faire maintenant.
export const ETAPES = ['Phrase 1 sur 3', 'Phrase 2 sur 3', 'Phrase 3 sur 3', 'Le mot caché']
// Deux longueurs : la phrase entière sur un grand écran, quelques mots sur un téléphone.
export const CONSIGNES = {
  rien: ['Éclairez un mot voisin : le panneau brun dit ce que l\'IA comprend.', 'Éclairez un voisin'],
  un: ['Un sens trouvé sur deux. Éclairez un autre voisin pour trouver le second.', '1 sens sur 2'],
  deux: ['Les deux sens sont trouvés.', '2 sens sur 2'],
  elle: ['Ici, c\'est le modèle qui éclaire. Regardez où vont ses faisceaux.', 'Le modèle éclaire'],
  fin: ['Éclairez des mots : l\'IA devine le mot caché.', 'L\'IA devine'],
}
