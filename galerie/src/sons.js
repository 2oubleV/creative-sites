import { createSound } from './sound.js'
// Trois bruits de papier : l'estampe qui bascule, la pile qu'on étale, l'image qui s'envole.
export function creerSons() {
  const son = createSound({ volume: .5 }), h = (a, b) => a + Math.random() * (b - a)
  return {
    reveiller: () => son.unlock(), couper: oui => son.setMuted(oui),
    bascule(sens) { const k = h(.92, 1.08)
      son.whoosh(sens > 0 ? { from: 2600 * k, to: 700 * k, peak: .3, time: .2 } : { from: 800 * k, to: 2400 * k, peak: .24, time: .22 })
      setTimeout(() => { son.thud({ freq: 150 * k, peak: .34, decay: .09 }); son.whoosh({ from: 1500 * k, to: 500, peak: .16, time: .06 }) }, 190) },
    effleure() { son.whoosh({ from: 3200 * h(.9, 1.1), to: 2100, peak: .05, time: .07 }) },
    etale(n) { for (let i = 0; i < Math.min(n, 14); i++) setTimeout(() => son.whoosh({ from: h(1500, 2600), to: h(600, 1000), peak: .13, time: .09 }), i * 34) },
    envol() { son.whoosh({ from: 260, to: 2600, peak: .26, time: .8 }) },
    retour() { son.whoosh({ from: 2200, to: 260, peak: .2, time: .6 }); setTimeout(() => son.thud({ freq: 130, peak: .4, decay: .12 }), 640) },
    butee() { son.thud({ freq: 95, peak: .3, decay: .1 }) },
  }
}
