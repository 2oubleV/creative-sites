import { createSound } from './sound.js'
export const son = createSound({ volume: .5 })
const alea = (a, b) => a + Math.random() * (b - a)
let neon

function souffleBande(freq, q, crete, attaque, chute, quand, type = 'bandpass') {
  const n = son.bruit(), f = son.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  n.connect(f).connect(son.env(crete, attaque, chute, quand)); n.start(quand); n.stop(quand + attaque + chute + .05); return f
}
function note(freq, crete, duree, quand, type = 'sawtooth', coupe = 1800) {
  const o = son.ctx.createOscillator(), f = son.ctx.createBiquadFilter(); o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = coupe
  o.connect(f).connect(son.env(crete, .015, duree, quand)); o.start(quand); o.stop(quand + duree + .1)
}
export const sons = {
  ouvre() { if (!son.pret) return; const t = son.ctx.currentTime; const f = souffleBande(500, .8, .3, .03, .32, t); f.frequency.exponentialRampToValueAtTime(2200, t + .3); son.thud({ freq: 95 * alea(.94, 1.06), peak: .35, decay: .12 }) },
  mur() { son.thud({ freq: 78, peak: .7, decay: .3 }); son.pluck(140 * alea(.95, 1.05), { peak: .12, decay: .35, type: 'square' }) },
  relache() { if (!son.pret) return; const t = son.ctx.currentTime; const f = souffleBande(2600, .7, .13, .25, 1.5, t); f.frequency.exponentialRampToValueAtTime(700, t + 1.7) },
  loquet() { if (!son.pret) return; const t = son.ctx.currentTime; son.thud({ freq: 150, peak: .5, decay: .09 }); souffleBande(3200, 3, .2, .002, .03, t + .03) },
  pas(force, grave = 1) { if (!son.pret || force < .01) return; const t = son.ctx.currentTime; souffleBande(1500 * grave * alea(.9, 1.1), 1.4, .32 * force, .002, .05, t); son.thud({ freq: 210 * grave * alea(.93, 1.07), peak: .34 * force, decay: .06 }) },
  couic(force) { if (!son.pret) return; const o = son.ctx.createOscillator(), t = son.ctx.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(900 * alea(.9, 1.1), t + .12); o.connect(son.env(.07 * force, .03, .12)); o.start(); o.stop(t + .2) },
  ecrase() { if (!son.pret) return; const t = son.ctx.currentTime; son.thud({ freq: 170, peak: .9, decay: .22 }); souffleBande(900, .6, .4, .002, .12, t); const o = son.ctx.createOscillator(); o.frequency.setValueAtTime(700, t + .12); o.frequency.exponentialRampToValueAtTime(180, t + .8); o.connect(son.env(.06, .05, .65, t + .12)); o.start(t + .12); o.stop(t + .9) },
  toc() { if (!son.pret) return; for (const d of [0, .17]) { const t = son.ctx.currentTime + d; souffleBande(1900, 6, .3, .002, .05, t); note(620, .16, .06, t, 'sine') } },
  // « merci » : un bourdon nasal, deux formants qui glissent, et du souffle pour r, s
  merci(ton = 140, force = 1, colere = false) {
    if (!son.pret) return
    const c = son.ctx, t = c.currentTime + .01, v = alea(.88, 1.14), o = c.createOscillator(), sortie = c.createGain()
    o.type = 'sawtooth'; ton *= alea(.96, 1.05)
    if (colere) { o.frequency.setValueAtTime(ton * .8, t); o.frequency.linearRampToValueAtTime(ton * .62, t + .4); o.connect(son.env(.1 * force, .05, .4, t)); o.start(t); o.stop(t + .5); return }
    o.frequency.setValueAtTime(ton, t); o.frequency.linearRampToValueAtTime(ton * 1.08, t + .16 * v); o.frequency.linearRampToValueAtTime(ton * 1.5, t + .48 * v)
    const g = sortie.gain; g.setValueAtTime(.0001, t)
    for (const [d, n] of [[.03, .5], [.08, .5], [.1, 1], [.17, .9], [.2, .25], [.23, .02], [.31, .02], [.34, 1], [.5, .8], [.62, .0001]]) g.linearRampToValueAtTime(n * .55 * force, t + d * v)
    for (const [gain, q, pts] of [[1, 5, [[0, 260], [.08, 280], [.12, 620], [.2, 480], [.33, 290], [.6, 280]]], [.7, 9, [[0, 900], [.08, 1000], [.12, 1700], [.2, 1500], [.33, 2250], [.6, 2350]]]]) {
      const f = c.createBiquadFilter(), k = c.createGain(); f.type = 'bandpass'; f.Q.value = q; k.gain.value = gain; f.frequency.setValueAtTime(pts[0][1], t)
      for (const [d, h] of pts) f.frequency.linearRampToValueAtTime(h, t + Math.max(.001, d * v)); o.connect(f).connect(k).connect(sortie)
    }
    sortie.connect(son.sortie); o.start(t); o.stop(t + .7 * v)
    souffleBande(5200, 1.2, .2 * force, .02, .08, t + .22 * v)
  },
  grince() { if (!son.pret) return; const t = son.ctx.currentTime, o = son.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(330, t + .5); const f = son.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 8; o.connect(f).connect(son.env(.2, .1, .5)); o.start(); o.stop(t + .7) },
  // la fanfare : un temps à la fois, de plus en plus proche
  marche(temps, force) {
    if (!son.pret || force < .02) return
    const t = son.ctx.currentTime, n = d => 174.6 * 2 ** (d / 12), b = temps % 16, coupe = 500 + force * 2600
    const basse = [0, 7, 0, 7, 5, 0, 5, 0, 0, 7, 0, 7, 7, 2, 0, 0][b]
    note(n(basse - 24), .5 * force, .2, t, 'triangle', 600); note(n(basse - 12), .14 * force, .16, t, 'sawtooth', coupe * .4)
    son.thud({ freq: 70, peak: .4 * force, decay: .16 })
    for (const d of [.13, .195]) souffleBande(2600, .8, .13 * force, .002, .05, t + d)
    const air = [[12, 12], [16, null], [19, 19], [16, null], [21, 21], [19, 16], [17, null], [null, 14], [12, 12], [16, null], [19, 21], [24, null], [23, 21], [19, 14], [12, null], [null, null]][b]
    air.forEach((d, i) => { if (d == null) return; const quand = t + i * .13; note(n(d) * alea(.997, 1.004), .17 * force, .15, quand, 'sawtooth', coupe); note(n(d) * 1.006, .1 * force, .15, quand, 'square', coupe * .7) })
  },
  photo() { if (!son.pret) return; const t = son.ctx.currentTime; souffleBande(4000, 1, .4, .001, .03, t); souffleBande(2400, 1, .4, .001, .05, t + .09); [0, 4, 7, 12].forEach((d, i) => son.ctx && note(349 * 2 ** (d / 12), .14, .9, t + .25 + i * .09, 'triangle', 3000)) },
  ambiance() { if (neon || !son.pret) return; neon = son.bed({ freq: 190, q: 6, type: 'bandpass' }); neon.level(.05) },
}
