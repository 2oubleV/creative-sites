import { createSound } from './sound.js'
export const son = createSound({ volume: .5 })
const alea = (a, b) => a + Math.random() * (b - a), GAMME = [0, 2, 4, 7, 9], hz = (n, base = 220) => { n = Math.round(n); return base * 2 ** ((GAMME[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12) }
const T = () => son.ctx.currentTime
let moteur, pluie, roule, ronfle
function tic(freq, q, crete, chute, quand = T(), type = 'bandpass') { const n = son.bruit(), f = son.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; n.connect(f).connect(son.env(crete, .002, chute, quand)); n.start(quand); n.stop(quand + chute + .05) }
function nappe(freq, crete, att, tenue, quand = T(), type = 'sawtooth', coupe = 900) { for (const d of [-6, 5]) { const o = son.ctx.createOscillator(), f = son.ctx.createBiquadFilter(); o.type = type; o.frequency.value = freq; o.detune.value = d; f.type = 'lowpass'; f.frequency.value = coupe; o.connect(f).connect(son.env(crete, att, tenue, quand)); o.start(quand); o.stop(quand + att + tenue + .1) } }
export const sons = {
  contact() { // la clé, le relais des phares, le moteur
    if (!son.pret) return; tic(2600, 4, .5, .03); son.thud({ freq: 150, peak: .5, decay: .12 }); setTimeout(() => { tic(3200, 5, .4, .025); son.thud({ freq: 90, peak: .6, decay: .3 }) }, 160)
    if (moteur) return
    moteur = son.bed({ freq: 82, q: 2.4 }); pluie = son.bed({ freq: 5200, q: .6, type: 'bandpass' }); roule = son.bed({ freq: 320, q: .7, type: 'bandpass' }); moteur.level(.34); pluie.level(.035); roule.level(0)
    ronfle = son.ctx.createOscillator(); const f = son.ctx.createBiquadFilter(), g = son.ctx.createGain(); ronfle.type = 'sawtooth'; ronfle.frequency.value = 41; f.type = 'lowpass'; f.frequency.value = 160; g.gain.value = .11; ronfle.connect(f).connect(g).connect(son.sortie); ronfle.start()
  },
  route(v) { if (!moteur) return; roule.level(v * .3); roule.tone(260 + v * 700); moteur.tone(82 + v * 90); ronfle.frequency.setTargetAtTime(41 + v * 38, T(), .25) },
  couper() { if (!moteur) return; moteur.level(0); pluie.level(.02); roule.level(0); ronfle.frequency.setTargetAtTime(20, T(), .4) },
  reprendre() { if (!moteur) return; moteur.level(.34); pluie.level(.035) },
  tinte(i) { if (!son.pret) return; son.pluck(hz(i + 5, 440) * alea(.985, 1.015), { peak: .1, decay: .9, type: 'sine' }); tic(6400, 8, .05, .03) },
  lamelles(sens) { if (!son.pret) return; const t = T(); for (let i = 0; i < 16; i++) tic(alea(1700, 2600) * (sens > 0 ? 1.15 : .9), 6, .13, .022, t + i * .017 + alea(0, .008)); son.thud({ freq: 120, peak: .3, decay: .14 }) },
  frisson() { if (!son.pret) return; tic(alea(2000, 3000), 9, .035, .015) },
  trouve(n) { if (!son.pret) return; const t = T(); tic(1500, 3, .3, .05, t); son.thud({ freq: 170, peak: .45, decay: .16 }); setTimeout(() => { son.pluck(hz(n * 2, 330), { peak: .2, decay: 1.4 }); son.pluck(hz(n * 2 + 2, 330), { peak: .13, decay: 1.6, type: 'sine' }) }, 110) },
  ouvert() { if (!son.pret) return; [0, 2, 4].forEach((n, i) => setTimeout(() => son.pluck(hz(n + 5, 330), { peak: .16, decay: 1.2 }), i * 120)) },
  portique() { if (!son.pret) return; son.whoosh({ from: 1400, to: 180, peak: .3, time: .55 }) },
  projecteur(i) { if (!son.pret) return; tic(1800 + i * 60, 5, .16, .03); son.thud({ freq: 200 - i * 4, peak: .22, decay: .09 }) },
  etage(n) { if (!son.pret) return; son.pluck(hz(n, 110), { peak: .12, decay: .5, type: 'square' }); tic(900, 3, .1, .04) },
  devine() { if (!son.pret) return; son.pluck(880 * alea(.97, 1.03), { peak: .05, decay: .06, type: 'square' }); tic(4200, 8, .06, .015) },
  appel() { if (!son.pret) return; tic(3000, 5, .3, .02); son.thud({ freq: 110, peak: .4, decay: .1 }) },
  plein() { if (!son.pret) return; const t = T(); tic(2400, 3, .6, .05, t); son.thud({ freq: 60, peak: .9, decay: 1.4 }); [110, 165, 220, 277.2, 330, 440, 554.4].forEach((f, i) => nappe(f, .05, .9 + i * .1, 5.5, t + .12 + i * .08, 'sawtooth', 600 + i * 240)); for (let i = 0; i < 10; i++) setTimeout(() => son.pluck(hz(i + 5, 330), { peak: .09, decay: 1.6, type: 'sine' }), 250 + i * 110) },
  bout() { if (!son.pret) return; son.whoosh({ from: 200, to: 3600, peak: .35, time: 4.5 }) },
}
