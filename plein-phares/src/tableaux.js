// Les quatre phrases, avec les réponses du modèle (donnees.json) et la place de chaque panneau à l'écran.
// Une case : [x, y, largeur]. x et y vont de -1 à 1 depuis le centre de l'écran, la largeur
// est une part de la largeur d'écran (2 = tout). La distance se déduit de la hauteur à l'écran.
import donnees from './donnees.json'

const MISE = {
  avocat: {
    styles: ['bleu', null, 'vert', 'blanc'], question: "L'AVOCAT : LE FRUIT OU LE JURISTE ?",
    noms: ['UN FRUIT', 'UN JURISTE'], morale: ['MÊME MOT, AUTRES VOISINS, AUTRE SENS'],
    paysage: [[-.66, .34, .44], [-.06, .36, .5], [.5, .56, .3], [.62, .06, .5]],
    portrait: [[-.3, .74, 1.1], [.06, .3, 1.2], [-.42, -.13, .78], [.2, -.33, 1.3]],
  },
  bouchon: {
    styles: [null, 'jaune', 'bleu', 'blanc', 'vert'], question: 'LE BOUCHON : DE LIÈGE OU DE VOITURES ?',
    noms: ['UN BOUCHON DE LIÈGE', 'UN EMBOUTEILLAGE'], morale: ['« SAUTE » N\'Y CHANGE RIEN : TOUS LES VOISINS NE COMPTENT PAS'],
    paysage: [[-.54, .36, .5], [.1, .66, .46], [.7, .5, .26], [.06, .2, .36], [.56, .0, .58]],
    portrait: [[-.08, .5, 1.1], [.2, .9, 1.15], [-.5, .06, .66], [.42, .02, .82], [0, -.26, 1.4]],
  },
  phare: {
    styles: ['vert', null, 'jaune', 'bleu', 'blanc'], question: 'LE PHARE : EN MER OU SUR UNE VOITURE ?',
    noms: ['UN PHARE EN MER', 'UN PHARE DE VOITURE'],
    morale: ['TOUT ALLUMÉ, ELLE HÉSITE : LA MER D\'UN CÔTÉ, LA VOITURE DE L\'AUTRE'],
    paysage: [[-.64, .56, .46], [-.04, .36, .48], [.58, .6, .46], [.5, .22, .3], [.62, -.12, .36]],
    portrait: [[-.3, .88, 1.2], [0, .42, 1.06], [.14, .0, 1.2], [-.46, -.18, .7], [.42, -.3, .74]],
  },
  fin: {
    styles: ['jaune', 'bleu', 'blanc', 'vert', null], question: 'ELLE DOIT DEVINER LE DERNIER MOT',
    paysage: [[-.64, .6, .46], [-.02, .66, .5], [.62, .56, .42], [-.56, .16, .36], [.16, .14, .66]],
    portrait: [[-.3, .9, 1.16], [.3, .7, 1.16], [-.4, .5, .98], [.46, .32, .8], [0, -.06, 1.5]],
  },
}
const voyelle = /^[AEIOUYÉÈH]/
export const TABLEAUX = donnees.phrases.map(p => {
  const t = { ...p, ...MISE[p.id] }
  if (p.scores) {
    // la plus petite combinaison de voisins qui fait basculer le panneau vers chaque sens : sert aux indices
    t.recette = [1, -1].map(signe => {
      let mieux = null
      p.scores.forEach((s, bits) => { const n = bits.toString(2).split('1').length - 1; if (s * signe >= p.seuil && (!mieux || n < mieux.n || (n === mieux.n && s * signe > mieux.s))) mieux = { bits, n, s: s * signe } })
      return mieux.bits
    })
  }
  return t
})
export const MODELE = donnees.modele
// part de l'attention du mot « phare » qui va aux repères invisibles de début et de fin de phrase (calculé, pas écrit à la main)
const A = donnees.phrases[2].attention, dernier = A[0][0].length - 1
export const PART_VIDE = A.flat().reduce((s, tete) => s + tete[dernier], 0) / 144
