import { createSound } from './sound.js'
export const son = createSound({ volume: .5 })
const alea = (a, b) => a + Math.random() * (b - a), GAMME = [0, 3, 5, 7, 10], hz = m => { const n = Math.round(m); return 110 * 2 ** ((GAMME[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12) }
let vent, bourdon
function souffle(freq, q, crete, att, chute, quand, type = 'bandpass') { const n = son.bruit(), f = son.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; n.connect(f).connect(son.env(crete, att, chute, quand)); n.start(quand); n.stop(quand + att + chute + .05); return f.frequency }
function voix(freq, crete, att, tenue, quand, type = 'sawtooth', coupe = 900) { for (const d of [-5, 4]) { const o = son.ctx.createOscillator(), f = son.ctx.createBiquadFilter(); o.type = type; o.frequency.value = freq; o.detune.value = d; f.type = 'lowpass'; f.frequency.value = coupe; o.connect(f).connect(son.env(crete, att, tenue, quand)); o.start(quand); o.stop(quand + att + tenue + .1) } }
const T = () => son.ctx.currentTime
export const sons = {
  ambiance() { if (vent || !son.pret) return; vent = son.bed({ freq: 420, q: .9, type: 'bandpass' }); bourdon = son.bed({ freq: 90, q: 3, type: 'lowpass' }); vent.level(.10); bourdon.level(.22) },
  vent(v) { vent?.level(.08 + v * .32); vent?.tone(360 + v * 900) },
  dechire() { if (!son.pret) return; const t = T(); const f = souffle(2400, .7, .5, .05, 1.5, t); f.linearRampToValueAtTime(500, t + 1.5); for (let i = 0; i < 26; i++) souffle(alea(1200, 5200), 3, .22, .002, .04, t + i * .05 + alea(0, .03)); son.thud({ freq: 60, peak: .9, decay: 1.3 }) },
  pique(n = 0) { if (!son.pret) return; const t = T(); souffle(5200, 5, .22, .001, .035, t); son.pluck(hz(n + 10) * 2, { peak: .07, decay: .35, type: 'sine' }) },
  point(n) { // le tissu se tend, une corde de plus à la harpe, un coup sourd dans la montagne
    if (!son.pret) return; const t = T(), f = souffle(700, 2.5, .3, .12, .28, t); f.linearRampToValueAtTime(2600, t + .34)
    son.pluck(hz(n + 3), { peak: .26, decay: 1.9 }); son.pluck(hz(n + 8), { peak: .10, decay: 1.4, type: 'sine' }); setTimeout(() => son.thud({ freq: 74, peak: .75, decay: .5 }), 240); voix(hz(n % 5) / 1, .035, .5, 2.6, t + .1, 'sawtooth', 420)
  },
  refus() { if (!son.pret) return; souffle(1800, 6, .16, .004, .07, T()) },
  oeil() { if (!son.pret) return; const t = T(); voix(55, .13, 1.1, 2.4, t, 'sawtooth', 260); voix(58.3, .09, 1.3, 2.2, t, 'sawtooth', 240) },
  doigts() { if (!son.pret) return; const t = T(); voix(41, .22, .3, 1.6, t, 'sawtooth', 300); const f = souffle(260, 1.4, .4, .3, 1.1, t); f.linearRampToValueAtTime(900, t + 1.2) },
  aie() { if (!son.pret) return; const t = T(), o = son.ctx.createOscillator(), f = son.ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(150, t + .12); o.frequency.exponentialRampToValueAtTime(48, t + .9); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(230, t + .9); o.connect(f).connect(son.env(.8, .04, .95)); o.start(); o.stop(t + 1.1); son.thud({ freq: 55, peak: .8, decay: .9 }) },
  lache(n) { if (!son.pret) return; son.pluck(hz(n + 3), { peak: .2, decay: .5 }); souffle(1500, 2, .25, .004, .12, T()) },
  bouton() { if (!son.pret) return; const t = T(); [0, 4, 7].forEach((n, i) => son.pluck(hz(n + 5), { peak: .14, decay: 1.6 })); voix(110, .06, .6, 2, t, 'triangle', 800) },
  jour() { if (!son.pret) return; const t = T(); son.thud({ freq: 50, peak: 1, decay: 1.8 }); [110, 164.8, 220, 277.2, 329.6, 440, 554.4].forEach((f, i) => voix(f, .055, 1.4 + i * .12, 6, t + i * .1, 'sawtooth', 700 + i * 260)); for (let i = 0; i < 14; i++) setTimeout(() => son.pluck(220 * 2 ** ([0, 4, 7, 9, 12, 16, 19][i % 7] / 12) * (i > 6 ? 2 : 1), { peak: .1, decay: 1.8, type: 'sine' }), 300 + i * 150) },
}
