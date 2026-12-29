import { createSound } from './commun/sound.js'
// L'atelier : un grand papier qu'on fait glisser, une note sourde quand un site arrive au centre.
const GAMME = [0, 2, 4, 7, 9]
export function creerSons() {
  const son = createSound({ volume: .5 }), h = (a, b) => a + Math.random() * (b - a)
  const papier = (de, a, peak, time) => son.whoosh({ from: de * h(.92, 1.08), to: a * h(.92, 1.08), peak, time })
  const note = i => { const f = 131 * 2 ** ((GAMME[i % 5] + 12 * (Math.floor(i / 5) % 2)) / 12); son.pluck(f, { peak: .26, decay: .7 }); son.pluck(f * 2.01, { peak: .07, decay: .4, type: 'sine' }) }
  return {
    preparer: () => son.preparer(), reveiller: () => son.unlock(), couper: oui => son.setMuted(oui),
    saisir() { son.thud({ freq: 110 * h(.94, 1.06), peak: .22, decay: .07 }) },
    lancer(v) { papier(1700, 420, Math.min(.24, .05 + v * .2), .3 + v * .3) },
    arriver(i) { note(i) },
    reculer() { papier(1900, 320, .22, .55) }, approcher() { papier(320, 1900, .22, .5) },
    temoin() { note(2) },
    envol() { son.whoosh({ from: 260, to: 2600, peak: .26, time: .75 }) },
    retour() { son.whoosh({ from: 2200, to: 260, peak: .2, time: .6 }) },
  }
}
