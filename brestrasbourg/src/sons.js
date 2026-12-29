// Une corde pincée par village : plus le mot est tendu loin, plus la corde est longue, plus elle est grave.
import { createSound } from './sound.js'
export const son = createSound({ volume: .5 })
const GAMME = [0, 2, 4, 7, 9]
export const note = km => { const r = Math.round(Math.max(0, Math.min(1, 1 - Math.log(Math.max(12, km) / 12) / Math.log(80))) * 15); return 98 * 2 ** ((GAMME[r % 5] + 12 * Math.floor(r / 5)) / 12) }
const vary = (v, a) => v * (1 + (Math.random() - .5) * 2 * a)
export const sons = {
  corde: (km, gain = .5) => son.corde(note(km), { peak: gain }),
  tire: (km, m) => son.corde(note(km) * 2, { peak: .1 + .05 * m, time: .5 }),
  soude: () => { son.thud({ freq: vary(150, .08), peak: .4, decay: .12 }); son.whoosh({ from: 2600, to: 900, peak: .1, time: .16 }) },
  feutre: () => son.whoosh({ from: vary(3000, .1), to: 4200, peak: .05, time: .14 }),
  rate: () => { son.thud({ freq: 90, peak: .35, decay: .2 }); son.corde(82, { peak: .2, time: .4 }) },
  impasse: () => { son.thud({ freq: 70, peak: .55, decay: .4 }); son.corde(65, { peak: .4, time: .7 }); son.corde(69, { peak: .3, time: .7 }) },
  mer: () => { son.whoosh({ from: 220, to: 1100, peak: .3, time: 1.5 }); [196, 294, 392, 587].forEach((f, i) => setTimeout(() => son.corde(f, { peak: .26 }), 120 + i * 85)) },
}
