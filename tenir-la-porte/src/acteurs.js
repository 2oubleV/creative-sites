import { C } from './vue.js'
// Personnages vus de face, en mètres : pieds en y = 0, le haut est négatif.
// `plat` : une seule encre (silhouette loin de la lumière). Sinon, couleurs et détails.
const TAU = Math.PI * 2, BRUN = '#C98468', FONCE = '#8E5B5C'
let g, plat, T0
const f = c => { g.fillStyle = plat || c }, tr = (c, w) => { g.strokeStyle = plat || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round' }
const rond = (x, y, r, c, ry = r, rot = 0) => { f(c); g.beginPath(); g.ellipse(x, y, r, ry, rot, 0, TAU); g.fill() }
const boite = (x, y, w, h, c, r = 0) => { f(c); g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill() }
const trait = (c, w, ...p) => { tr(c, w); g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
const forme = (c, ...p) => { f(c); g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill() }
const courbe = (c, w, x0, y0, x1, y1, x2, y2) => { tr(c, w); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke() }

function jambes(o, s) {
  for (const c of [-1, 1]) {
    const leve = Math.max(0, -c * s) * .26, x = c * (o.ecart ?? .12), bas = -leve - .06
    trait(o.bas ?? C.encre, o.jambe ?? .15, c * .1, -.72, x, bas - .02)
    if (o.palmes) { g.save(); g.translate(x, bas); g.rotate(c * .25); forme(C.papier, -.06, -.04, .06, -.04, .17, .1 - leve * .9, -.17, .1 - leve * .9); g.restore() }
    else rond(x + c * .02, bas, .115, o.pied ?? C.encre, .065 + leve * .16)
  }
}
function visage(a, o, x = 0, y = -1.52) {
  const peau = o.peau ?? C.peau, ecr = a.etat === 'ecrase' || a.etat === 'attend' && a.t < .5
  g.save(); g.translate(x, y); if (ecr) g.scale(1.3, .94)
  o.derriere?.(a)
  rond(-.18, .02, .05, peau); rond(.18, .02, .05, peau); rond(0, 0, .18, peau, .22)
  if (!plat) {
    const vexe = a.vexe, heureux = (a.merci || a.etat === 'photo') && !vexe, cligne = !ecr && Math.sin(T0 * 1.3 + (o.graine ?? 0) * 9) > .985
    if (o.joues !== false) { g.globalAlpha = .6; rond(-.11, .07, .04, C.peauOmbre); rond(.11, .07, .04, C.peauOmbre); g.globalAlpha = 1 }
    if (heureux && !cligne) { courbe(C.encre, .022, -.1, -.035, -.07, -.075, -.04, -.035); courbe(C.encre, .022, .04, -.035, .07, -.075, .1, -.035) }
    else if (cligne) { trait(C.encre, .018, -.1, -.04, -.045, -.04); trait(C.encre, .018, .045, -.04, .1, -.04) }
    else { const r = ecr ? .055 : .036; rond(-.07, -.04, r, C.papier); rond(.07, -.04, r, C.papier); rond(-.07, -.04, .021, C.encre); rond(.07, -.04, .021, C.encre) }
    if (vexe) { trait(C.encre, .024, -.12, -.12, -.035, -.085); trait(C.encre, .024, .12, -.12, .035, -.085) } else if (a.etat === 'court' && !heureux) { trait(C.encre, .018, -.11, -.1, -.045, -.12); trait(C.encre, .018, .11, -.1, .045, -.12) }
    rond(0, .03, ecr ? .085 : .042, ecr ? C.papier : peau === C.peau ? C.peauOmbre : peau === BRUN ? '#A96A54' : '#6F4450', ecr ? .06 : .062)
    if (vexe && !ecr) { g.save(); g.translate(0, .02); g.rotate(-.35); boite(-.075, -.022, .15, .044, C.papier, .015); g.restore() }
    if (ecr) rond(0, .13, .075, C.encre, .03)
    else if (vexe) trait(C.encre, .02, -.05, .135, .05, .135)
    else if (heureux) { f(C.encre); g.beginPath(); g.arc(0, .105, .07, 0, Math.PI); g.fill(); boite(-.05, .105, .1, .02, C.papier) }
    else rond(0, .135, .032, C.encre, a.etat === 'court' ? .03 : .012)
    if (a.etat === 'court' && !heureux && a.v > 3) { const k = (T0 * 1.7 + (o.graine ?? 0)) % 1; rond(-.24 - k * .12, -.12 - k * .12, .025 * (1 - k), C.papier, .04 * (1 - k)); rond(.25 + k * .1, -.08 - k * .15, .025 * (1 - k), C.papier, .04 * (1 - k)) }
    o.moustache && (g.save(), o.moustache(), g.restore())
  }
  o.chapeau?.(a); g.restore()
}
function manteau(o) {
  const h = o.epaules ?? .25, b = o.ourlet ?? .3, y0 = -1.3, y1 = o.long ?? -.6
  const trace = () => { g.beginPath(); g.moveTo(-h, y0 + .1); g.quadraticCurveTo(-h, y0, -h + .1, y0); g.lineTo(h - .1, y0); g.quadraticCurveTo(h, y0, h, y0 + .1); g.lineTo(b, y1); g.lineTo(-b, y1); g.closePath() }
  f(o.haut); trace(); g.fill()
  if (!plat) { g.save(); trace(); g.clip(); g.fillStyle = 'rgba(27,33,82,.17)'; g.fillRect(-.6, -1.4, .47, 1.6); o.detail?.(); g.restore() }
}
function bras(a, o, s) {
  const leve = a.bras ?? 0, w = o.manche ?? .12, coul = o.manches ?? o.haut, peau = o.peau ?? C.peau
  for (const c of [-1, 1]) {
    let ex = c * .36, ey = -1.0, mx = c * .3, my = -.82 - Math.max(-.12, c * s) * .32
    if (o.porte) { mx = c * o.porte[0]; my = o.porte[1]; ex = c * (o.porte[0] + .14); ey = my + .16 }
    if (c === 1 && leve > .02 && !o.porte) { const onde = Math.sin(T0 * 14) * .09; mx += (.42 + onde - mx) * leve; my += (-2.02 - my) * leve; ex += (.42 - ex) * leve; ey += (-1.5 - ey) * leve }
    trait(coul, w, c * .23, -1.2, ex, ey, mx, my); rond(mx, my, .07, peau); o.main?.(c, mx, my, a)
  }
}
function bonhomme(a, o) {
  const p = Math.floor(a.phase * 8) / 8 * TAU, s = a.v > .1 ? Math.sin(p) : 0, k = o.taille ?? 1
  g.save(); g.scale(k, k); jambes(o, s)
  g.rotate(s * .05); g.translate(0, a.v > .1 ? -Math.abs(Math.cos(p)) * .06 : Math.sin(T0 * 2 + (o.graine ?? 0)) * .006)
  o.dos?.(a, s); manteau(o); if (!o.brasDevant) bras(a, o, s)
  trait(o.peau ?? C.peau, .12, 0, -1.32, 0, -1.36)
  visage(a, o, o.tx ?? 0, o.ty ?? -1.52); o.devant?.(a, s); if (o.brasDevant) bras(a, o, s); g.restore()
}

// ---- accessoires
const feutre = c => () => { rond(0, -.13, .3, c, .055); f(c); g.beginPath(); g.moveTo(-.18, -.13); g.lineTo(-.15, -.36); g.quadraticCurveTo(0, -.3, .15, -.36); g.lineTo(.18, -.13); g.fill(); if (!plat) boite(-.175, -.19, .35, .05, C.papier) }
const melon = () => { rond(0, -.14, .27, C.encre, .045); f(C.encre); g.beginPath(); g.arc(0, -.15, .19, Math.PI, 0); g.fill() }
const cheveux = (c, y = -.06) => () => { f(c); g.beginPath(); g.ellipse(0, y, .2, .19, 0, Math.PI, 0); g.quadraticCurveTo(.1, y - .1, -.05, y - .09); g.quadraticCurveTo(-.17, y - .06, -.2, y); g.fill() }
const shako = plumet => () => { forme(C.papier, -.16, -.12, .16, -.12, .19, -.46, -.19, -.46); boite(-.2, -.15, .4, .05, C.encre, .02); if (!plat) { rond(0, -.29, .06, C.jour); } rond(0, -.55, plumet, C.peauOmbre, .13) }
const uniforme = { haut: C.sapin, bas: C.papier, detail: () => { trait(C.papier, .07, -.25, -1.32, .27, -.65); trait(C.papier, .07, .25, -1.32, -.27, -.65); rond(0, -.98, .05, C.jour) } }
const cravate = (c, col = C.papier) => () => { forme(col, -.12, -1.31, .12, -1.31, 0, -.95); forme(c, -.03, -1.29, .03, -1.29, .045, -1.02, 0, -.95, -.045, -1.02) }

const PLANS = {
  commis: a => bonhomme(a, { haut: C.papier, bas: C.sapin, detail: cravate(C.encre), chapeau: cheveux(C.encre), graine: 1 }),
  monsieur: a => bonhomme(a, { haut: C.sapin, ourlet: .36, long: -.42, detail: () => { cravate(C.encre)(); trait(C.encre, .02, 0, -.94, 0, -.4); rond(.06, -.8, .02, C.encre); rond(.06, -.6, .02, C.encre) }, chapeau: feutre(C.encre), graine: 2,
    moustache: () => { f(C.encre); g.beginPath(); g.moveTo(0, .075); g.quadraticCurveTo(.13, .06, .13, .13); g.quadraticCurveTo(.06, .12, 0, .1); g.quadraticCurveTo(-.06, .12, -.13, .13); g.quadraticCurveTo(-.13, .06, 0, .075); g.fill() },
    main: (c, x, y) => { if (c < 0) { boite(x - .2, y + .03, .36, .27, C.encre, .03); if (!plat) boite(x - .05, y + .11, .06, .05, C.jour) } } }),
  dossiers: a => bonhomme(a, { haut: C.papier, bas: BRUN, jambe: .1, peau: BRUN, joues: false, ourlet: .24, graine: 3, brasDevant: true, porte: [.24, -.86],
    detail: () => forme(C.sapin, -.3, -.88, .3, -.88, .34, -.5, -.34, -.5), long: -.52,
    derriere: () => { rond(0, -.05, .23, C.encre, .23); rond(0, -.31, .11, C.encre) },
    chapeau: () => { f(C.encre); g.beginPath(); g.ellipse(0, -.07, .19, .16, 0, Math.PI, 0); g.fill(); if (!plat) { tr(C.papier, .018); g.beginPath(); g.arc(-.075, -.035, .062, 0, TAU); g.moveTo(.137, -.035); g.arc(.075, -.035, .062, 0, TAU); g.stroke() } },
    devant: a => { const n = 9; for (let i = 0; i < n; i++) { const d = Math.sin(i * 2.4) * .035 + Math.sin(T0 * 9 + i * .5) * .004 * i; boite(-.26 + d, -.9 - i * .062, .52, .055, [C.jour, C.papier, C.murBas, C.peau][i % 4]); if (!plat) boite(-.26 + d, -.855 - i * .062, .52, .012, C.encre) }
      if (!plat || 1) for (let i = 0; i < 4; i++) { const k = (T0 * .9 + i * .27) % 1; g.save(); g.translate((i % 2 ? 1 : -1) * (.3 + k * .5), -1.5 - Math.sin(k * 3) * .3 + k * .9); g.rotate(k * 7 + i); g.scale(1, Math.cos(k * 9)); boite(-.08, -.11, .16, .22, C.papier); g.restore() } } }),
  plante: a => bonhomme(a, { haut: C.encre, bas: C.sapin, tx: 0, graine: 4, brasDevant: true, porte: [.2, -.92], chapeau: () => { rond(0, -.12, .21, C.papier, .1); boite(-.21, -.13, .42, .05, C.papier) },
    devant: (a, s) => { for (let i = 0; i < 11; i++) { const an = -Math.PI / 2 + (i - 5) * .3 + s * .06, l = .72 + .16 * Math.sin(i * 5), x = Math.cos(an) * l, y = -1.1 + Math.sin(an) * l * 1.15; g.save(); g.translate(0, -1.08); courbe(C.sapin, .035, 0, 0, Math.cos(an) * .2, Math.sin(an) * .6, x, y + 1.08); g.translate(x, y + 1.08); g.rotate(an + Math.PI / 2 + Math.sin(i) * .3); f(i % 3 ? C.bois : C.sapin); g.beginPath(); g.moveTo(0, .22); g.quadraticCurveTo(.2, .02, 0, -.26); g.quadraticCurveTo(-.2, .02, 0, .22); g.fill(); if (!plat) trait(C.mur, .012, 0, .16, 0, -.18); g.restore() }
      forme(C.peauOmbre, -.23, -1.1, .23, -1.1, .17, -.72, -.17, -.72); boite(-.26, -1.14, .52, .1, C.peau, .02) } }),
  chien: a => { const p = Math.floor(a.phase * 8) / 8 * TAU, s = a.v > .1 ? Math.sin(p) : 0; g.save(); g.translate(0, -Math.abs(s) * .05); for (const c of [-1, 1]) trait(C.encre, .07, c * .09, -.2, c * .11, -.03 - Math.max(0, c * s) * .1); courbe(C.encre, .05, 0, -.4, .2 * Math.sin(T0 * 16), -.55, .24 * Math.sin(T0 * 16), -.66); rond(0, -.27, .17, C.encre, .16); rond(0, -.42, .13, C.encre, .13); g.save(); g.rotate(s * .06); rond(-.15, -.4 - Math.abs(s) * .05, .05, C.encre, .13, .5); rond(.15, -.4 - Math.abs(s) * .05, .05, C.encre, .13, -.5); g.restore()
    if (!plat) { rond(0, -.36, .075, C.papier, .06); rond(0, -.39, .03, C.encre, .022); rond(-.05, -.47, .026, C.papier); rond(.05, -.47, .026, C.papier); rond(-.05, -.47, .012, C.encre); rond(.05, -.47, .012, C.encre); rond(.02, -.29, .028, C.peauOmbre, .05) } g.restore() },
  canape: a => {
    for (const c of [-1, 1]) { g.save(); g.translate(c * .72, 0); bonhomme({ ...a, bras: 0, phase: a.phase + (c > 0 ? .5 : 0) }, { haut: C.papier, bas: C.encre, porte: [.12, -.86], graine: c, peau: c > 0 ? FONCE : C.peau, joues: c < 0, chapeau: () => { rond(0, -.1, .2, C.encre, .12); boite(-.2, -.12, .4, .05, C.encre) }, detail: () => boite(-.2, -1.05, .4, .6, C.encre) }); g.restore() }
    const s = a.v > .1 ? Math.sin(Math.floor(a.phase * 8) / 8 * TAU) : 0; g.save(); g.translate(0, -.02); g.rotate(s * .025)
    boite(-.68, -1.22, 1.36, .6, C.bois, .1); boite(-.66, -.82, 1.32, .34, C.sapin, .05); boite(-.84, -1.0, .22, .55, C.sapin, .1); boite(.62, -1.0, .22, .55, C.sapin, .1)
    if (!plat) { boite(-.6, -.86, .58, .14, C.mur, .05); boite(.02, -.86, .58, .14, C.mur, .05) }
    for (const x of [-.6, .6]) trait(C.encre, .06, x, -.48, x, -.38)
    // le chat, que rien ne dérange
    const d = Math.sin(T0 * 2) * .008; rond(.2, -.93 - d, .25, C.encre, .11 + d); rond(-.04, -.98, .1, C.encre, .085); forme(C.encre, -.13, -1.0, -.11, -1.12, -.05, -1.05); forme(C.encre, .05, -1.0, .03, -1.12, -.03, -1.05); courbe(C.encre, .045, .42, -.9, .5, -.78, .34, -.74)
    if (!plat) { courbe(C.papier, .012, -.09, -.985, -.07, -.97, -.05, -.985); courbe(C.papier, .012, -.02, -.985, 0, -.97, .02, -.985) } g.restore()
  },
  patissier: a => bonhomme(a, { haut: C.papier, bas: C.murBas, tx: -.27, ty: -1.42, graine: 6, brasDevant: true, porte: [.3, -.93], detail: () => { rond(-.08, -1.1, .02, C.encre); rond(-.08, -.95, .02, C.encre) },
    chapeau: () => { g.save(); g.rotate(-.2); boite(-.15, -.3, .3, .18, C.papier); rond(-.12, -.36, .11, C.papier); rond(.12, -.36, .11, C.papier); rond(0, -.42, .13, C.papier); if (!plat) boite(-.15, -.17, .3, .03, C.murBas); g.restore() },
    devant: (a, s) => { let y = -.98, x = .06; boite(-.36, y, .84, .05, C.encre, .02); for (let i = 0; i < 6; i++) { const w = .36 - i * .05, d = Math.sin(T0 * 5 - i * .55) * .012 * i * i * .55 + s * .008 * i * i; const c = [C.peau, C.papier, C.murBas][i % 3]; boite(x - w + d, y - .24, w * 2, .245, c, .02); if (!plat) { f(i % 3 === 1 ? C.peau : C.papier); g.beginPath(); g.moveTo(x - w + d, y - .25); for (let k = 0; k < 6; k++) { const q = w / 3; g.lineTo(x - w + d + k * q, y - .17); g.arc(x - w + d + (k + .5) * q, y - .17, q / 2, Math.PI, 0, true) } g.lineTo(x + w + d, y - .25); g.fill(); g.fillStyle = 'rgba(27,33,82,.15)'; g.fillRect(x - w + d, y - .24, w * .4, .24) } y -= .235; if (i === 5) { rond(x + d, y - .07, .07, C.peauOmbre); courbe(C.encre, .015, x + d, y - .13, x + d + .02, y - .22, x + d + .09, y - .25) } } } }),
  escargot: a => { const r = Math.sin(T0 * 2.2) * .03; g.save()
    f(C.papier); g.beginPath(); g.moveTo(-.5 - r, 0); g.quadraticCurveTo(-.46, -.14, -.2, -.16); g.lineTo(.4, -.14); g.quadraticCurveTo(.62 + r, -.06, .62 + r, 0); g.fill()
    rond(.16, -.42, .37, C.peau); if (!plat) { g.save(); g.beginPath(); g.arc(.16, -.42, .37, 0, TAU); g.clip(); rond(.3, -.3, .37, C.peauOmbre); rond(.12, -.46, .33, C.peau); g.restore(); tr(C.encre, .035); g.beginPath(); for (let i = 0; i <= 60; i++) { const an = i / 60 * TAU * 2.4, q = .33 * (1 - i / 66); g.lineTo(.16 + Math.cos(an) * q, -.42 + Math.sin(an) * q) } g.stroke() }
    trait(C.papier, .2, -.3, -.12, -.3, -.44); rond(-.3, -.5, .15, C.papier, .16)
    trait(C.papier, .045, -.36, -.6, -.42, -.78 + r); trait(C.papier, .045, -.24, -.6, -.17, -.78 - r); rond(-.42, -.8 + r, .065, C.papier); rond(-.17, -.8 - r, .065, C.papier)
    if (!plat) { rond(-.43, -.79 + r, .032, C.encre); rond(-.18, -.79 - r, .032, C.encre); tr(C.encre, .018); g.beginPath(); g.arc(-.17, -.8 - r, .085, 0, TAU); g.stroke(); courbe(C.encre, .01, -.09, -.78, -.02, -.6, -.14, -.38); a.vexe ? trait(C.encre, .018, -.35, -.45, -.25, -.45) : courbe(C.encre, .018, -.36, -.47, -.3, -.42, -.24, -.47); forme(C.encre, -.3, -.33, -.41, -.39, -.41, -.27); forme(C.encre, -.3, -.33, -.19, -.39, -.19, -.27) }
    g.save(); g.translate(-.3, -.6); g.rotate(-.06); g.scale(.62, .62); g.translate(0, .12); melon(); g.restore(); g.restore() },
  tambourmajor: a => { const o = { ...uniforme, taille: 1.06, graine: 8, chapeau: shako(.07), moustache: () => courbe(C.encre, .03, -.12, .1, 0, .05, .12, .1), main: (c, x, y) => { if (c > 0) { g.save(); g.translate(x, y); g.rotate(Math.sin(T0 * 8) * .3); trait(C.papier, .035, 0, .55, 0, -.55); rond(0, -.6, .08, C.jourOmbre); g.restore() } } }; bonhomme({ ...a, bras: a.etat === 'photo' ? .3 : .75 }, o) },
  trompette: a => bonhomme(a, { ...uniforme, graine: 9 + a.x, brasDevant: true, porte: [.09, -1.32], chapeau: shako(.05), peau: a.x > .1 ? BRUN : C.peau, joues: !(a.x > .1), devant: () => { rond(0, -1.36, .15, C.papier); rond(0, -1.36, .115, C.jourOmbre); rond(0, -1.36, .045, C.encre) } }),
  tuba: a => bonhomme(a, { ...uniforme, taille: 1.02, epaules: .3, ourlet: .38, graine: 11, brasDevant: true, porte: [.2, -1.0], chapeau: shako(.05), dos: () => { rond(.2, -2.06, .42, C.papier, .3); rond(.2, -2.06, .34, C.jourOmbre, .23); rond(.2, -2.04, .16, C.encre, .1) }, devant: (a, s) => { trait(C.papier, .15, .3, -1.75, .34, -.8); tr(C.papier, .15); g.beginPath(); g.arc(.06, -.86, .28, 0, Math.PI); g.stroke(); trait(C.papier, .1, -.22, -.86, -.16, -1.3, -.03, -1.4); if (!plat) { tr(C.encre, .02); g.beginPath(); g.arc(.06, -.86, .21, 0, Math.PI); g.stroke() } } }),
  caisse: a => bonhomme(a, { ...uniforme, graine: 12, peau: FONCE, joues: false, chapeau: shako(.05), brasDevant: true, devant: (a, s) => { rond(0, -.88, .52, C.encre); rond(0, -.88, .45, C.papier); if (!plat) { rond(0, -.88, .2 + Math.abs(s) * .04, C.peau); rond(0, -.88, .07, C.encre) } }, main: (c, x, y, a) => { trait(C.encre, .03, x, y, x + c * .02 - c * .1, y - .16); rond(x - c * .1, y - .2, .08, C.papier) } }),
  marie: a => bonhomme(a, { haut: C.encre, detail: () => { cravate(C.jour)(); rond(.17, -1.12, .05, C.peau) }, graine: 13, chapeau: () => { rond(0, -.14, .28, C.encre, .045); boite(-.17, -.52, .34, .38, C.encre, .02); if (!plat) boite(-.17, -.24, .34, .05, C.papier) } }),
  mariee: a => bonhomme(a, { haut: C.papier, bas: C.papier, pied: C.papier, ourlet: .56, long: -.06, epaules: .2, manche: .09, peau: BRUN, joues: false, graine: 14, brasDevant: true, porte: [.09, -.98], dos: (a, s) => { f(C.papier); g.beginPath(); g.moveTo(-.2, -1.7); g.quadraticCurveTo(-.7, -1.1 + s * .06, -.62, -.2); g.lineTo(.62, -.2); g.quadraticCurveTo(.7, -1.1 - s * .06, .2, -1.7); g.fill() }, derriere: () => rond(0, -.03, .22, C.encre, .24), chapeau: () => { f(C.encre); g.beginPath(); g.ellipse(0, -.06, .19, .17, 0, Math.PI, 0); g.fill(); for (let i = -2; i < 3; i++) rond(i * .07, -.21 + Math.abs(i) * .02, .045, i % 2 ? C.jour : C.peau) },
    detail: () => { for (let i = -2; i < 3; i++) trait(C.papierOmbre, .012, i * .06, -.85, i * .2, 0) }, devant: () => { for (let i = 0; i < 7; i++) rond(Math.cos(i * .9) * .1 * (i ? 1 : 0), -1.0 + Math.sin(i * .9) * .08 * (i ? 1 : 0), .055, [C.peauOmbre, C.jour, C.peau][i % 3]) } }),
  enfant: a => bonhomme({ ...a, bras: a.etat === 'photo' ? .5 : a.x > 0.2 ? .8 : a.bras }, { taille: .64, haut: a.x > .2 ? C.peauOmbre : C.murBas, bas: C.encre, graine: 15 + a.x, chapeau: () => { rond(0, -.1, .19, C.papier, .13); boite(-.02, -.12, .24, .045, C.encre, .02) }, main: (c, x, y) => { if (c > 0) { trait(C.encre, .012, x, y, x + .06, y - .75); rond(x + .08 + Math.sin(T0 * 3) * .03, y - 1.0, .22, a.x > .2 ? C.papier : C.peau, .27) } } }),
  plongeur: a => bonhomme({ ...a, bras: a.bras }, { haut: C.encre, bas: C.encre, palmes: true, ecart: .2, epaules: .27, ourlet: .22, long: -.66, graine: 17, joues: false, dos: () => { boite(-.22, -1.42, .18, .5, C.murBas, .08); boite(.04, -1.42, .18, .5, C.murBas, .08) }, derriere: () => rond(0, -.02, .23, C.encre, .26),
    detail: () => trait(C.jour, .05, 0, -1.3, 0, -.7), chapeau: () => { f(C.encre); g.beginPath(); g.ellipse(0, -.08, .2, .17, 0, Math.PI, 0); g.fill(); if (!plat) { boite(-.165, -.12, .33, .16, C.jour, .06); boite(-.14, -.095, .28, .11, C.papier, .04); rond(-.06, -.04, .024, C.encre); rond(.06, -.04, .024, C.encre) } trait(C.jour, .045, .06, .14, .24, .1, .25, -.38) } }),
  girafe: a => { const p = Math.floor(a.phase * 8) / 8 * TAU, s = a.v > .1 ? Math.sin(p) : 0, R = C.peau, O = C.peauOmbre
    g.save(); for (const [x, d] of [[-.2, 1], [.2, -1]]) trait(O, .11, x * .8, -1.2, x * .9, -.05 - Math.max(0, d * s) * .1); for (const [x, d] of [[-.27, -1], [.27, 1]]) { trait(R, .13, x, -1.2, x * 1.1, -.08 - Math.max(0, d * s) * .22); rond(x * 1.1, -.05 - Math.max(0, d * s) * .22, .09, C.encre, .06) }
    g.translate(0, -Math.abs(Math.cos(p)) * .04); rond(0, -1.42, .42, R, .46); if (!plat) for (const [x, y, r] of [[-.2, -1.6, .1], [.16, -1.65, .12], [0, -1.35, .13], [-.25, -1.28, .09], [.26, -1.3, .1], [.05, -1.1, .08]]) rond(x, y, r, O, r * .8, x)
    const b = s * .05; tr(R, .27); g.beginPath(); g.moveTo(0, -1.6); g.bezierCurveTo(.1, -2.6, .15, -3.2, -.12 + b, -3.02); g.quadraticCurveTo(-.36 + b, -2.88, -.38 + b, -2.62); g.stroke(); if (!plat) for (const [x, y, r] of [[.03, -1.95, .08], [.1, -2.25, .075], [.06, -2.55, .07], [.08, -2.85, .06]]) rond(x, y, r, O, r * 1.2, .2)
    g.translate(-.4 + b, -2.45); rond(-.24, -.08, .12, R, .05, .3); rond(.24, -.08, .12, R, .05, -.3); trait(R, .045, -.07, -.18, -.1, -.34); trait(R, .045, .07, -.18, .1, -.34); rond(-.1, -.35, .045, C.encre); rond(.1, -.35, .045, C.encre); rond(0, -.05, .17, R, .19); rond(0, .15, .14, O, .12)
    if (!plat) { rond(-.05, .13, .018, C.encre, .025); rond(.05, .13, .018, C.encre, .025); rond(-.12, -.07, .04, C.papier, .05); rond(.12, -.07, .04, C.papier, .05); rond(-.12, -.06, .024, C.encre); rond(.12, -.06, .024, C.encre); trait(C.encre, .02, -.18, -.12, -.08, -.13); trait(C.encre, .02, .18, -.12, .08, -.13); courbe(C.encre, .016, -.06, .21, 0, .25, .06, .21) } g.restore() },
}
export function dessinerActeur(ctx, a, silhouette, t) { g = ctx; plat = silhouette; T0 = t; PLANS[a.type](a) }

// v : m/s, foulee : mètres par cycle, h : hauteur de la tête, ton : hauteur de la voix en Hz
export const TYPES = {
  commis: { v: 5, foulee: 2.1, h: 1.78, ton: 165 },
  monsieur: { v: 5.4, foulee: 2.1, h: 1.9, ton: 118, merci: ['merci', 'oh merci', 'trop aimable'], loin: ['j\'arrive !', 'ne m\'attendez pas', 'oh merci', 'j\'arrive j\'arrive'] },
  dossiers: { v: 5.6, foulee: 1.7, h: 1.95, ton: 225, bras: false, merci: ['merci merci', 'merci !'], loin: ['pardon pardon', 'j\'arrive', 'oh là là'] },
  plante: { v: 5.4, foulee: 2, h: 2, ton: 135, bras: false, merci: ['merci', 'mfci'], loin: ['c\'est par où ?', 'mmf', 'j\'y vois rien'] },
  chien: { v: 6.2, foulee: 1, h: .7, ton: 420, bras: false, grave: 1.7, merci: ['ouaf'], loin: ['ouaf'], large: .6 },
  canape: { v: 4.9, foulee: 1.7, h: 1.85, ton: 98, bras: false, large: 2.6, grave: .7, merci: ['merci chef', 'merci'], loin: ['à gauche', 'ta gauche !', 'doucement'] },
  patissier: { v: 4.7, foulee: 1.7, h: 2.5, ton: 150, bras: false, merci: ['mille mercis', 'merci'], loin: ['ne respirez plus', 'attention', 'oh là'] },
  escargot: { v: .98, foulee: .5, h: 1.05, ton: 82, bras: false, pas: 'couic', large: 1.4, merci: ['bien aimable'], loin: ['je fais au plus vite', 'j\'accours'] },
  tambourmajor: { v: 5.2, foulee: 2.03, h: 2.2, ton: 120, bras: false },
  trompette: { v: 5.2, foulee: 2.03, h: 2, ton: 190, bras: false }, tuba: { v: 5.2, foulee: 2.03, h: 2.3, ton: 90, bras: false, fanfare: true, large: 1.3 },
  caisse: { v: 5.2, foulee: 2.03, h: 2, ton: 105, bras: false, large: 1.5 },
  marie: { v: 5.2, foulee: 2.03, h: 2.1, ton: 130, bras: false }, mariee: { v: 5.2, foulee: 2.03, h: 1.8, ton: 240, bras: false, large: 1.6 },
  enfant: { v: 5.2, foulee: 1.35, h: 1.4, ton: 330, large: .7 },
  plongeur: { v: 5.2, foulee: 1.6, h: 1.95, ton: 140, sonore: true, grave: .5, merci: ['mrblci', 'blurci'] },
  girafe: { v: 5.2, foulee: 2.6, h: 3, ton: 70, bras: false, large: 1.4, merci: ['…', 'merci'] },
}

// ---- ta main : la manche s'allonge autant qu'il faut
export function dessinerMain(ctx, x, y, s, bx, by, contact, cote, angle = 0) {
  g = ctx; plat = null
  const dx = x - bx, dy = y - by, an = Math.atan2(dy, dx) + Math.PI / 2, u = s * .62, r = an * .55
  const wx = x - Math.sin(r) * -u * .0 - Math.sin(an) * u * .5, wy = y + Math.cos(an) * u * .5
  const nx = Math.cos(an), ny = Math.sin(an), L0 = u * .62 + 26, L1 = u * .25, cx = (bx + wx) / 2 + nx * cote * u * .25, cy = (by + wy) / 2 + ny * cote * u * .25
  g.fillStyle = C.encre; g.beginPath(); g.moveTo(bx - nx * L0, by - ny * L0); g.quadraticCurveTo(cx - nx * (L0 + L1) / 2, cy - ny * (L0 + L1) / 2, wx - nx * L1, wy - ny * L1); g.lineTo(wx + nx * L1, wy + ny * L1); g.quadraticCurveTo(cx + nx * (L0 + L1) / 2, cy + ny * (L0 + L1) / 2, bx + nx * L0, by + ny * L0); g.fill()
  g.save(); g.translate(x, y); g.rotate(an * .8); g.scale(u * (1 - contact * .22 * Math.sin(Math.min(90, angle) * Math.PI / 180)), u)
  boite(-.3, .38, .6, .2, C.papier, .03); boite(-.3, .5, .6, .03, C.papierOmbre)
  const ecart = .1 + contact * .1, doigt = (x0, y0, a, l, w, c = C.peau) => { g.save(); g.translate(x0, y0); g.rotate(a); boite(-w / 2, -l, w, l + .1, c, w / 2); if (c === C.peau) { boite(-w * .28, -l + .03, w * .56, w * .62, C.papier, w * .25) } g.restore() }
  const tracer = () => { boite(-.25, -.12, .5, .54, C.peau, .13); doigt(-.18, -.04, -ecart * 1.5, .4, .125); doigt(-.06, -.08, -ecart * .45, .5, .13); doigt(.065, -.08, ecart * .5, .47, .13); doigt(.185, -.02, ecart * 1.5, .36, .115); doigt(-cote * -.2, .2, cote * (.75 + contact * .25), .34, .14) }
  g.save(); g.translate(-.045, .05); g.globalCompositeOperation = 'source-over'; const P = C.peau, W = C.papier; C.peau = C.papier = C.encre; tracer(); C.peau = P; C.papier = W; g.restore()
  tracer(); g.fillStyle = 'rgba(221,127,155,.75)'; g.beginPath(); g.roundRect(-.25, .1, .16, .3, .1); g.fill()
  for (const k of [-.12, 0, .125]) trait(C.peauOmbre, .018, k, -.06, k, .04)
  g.restore()
}
