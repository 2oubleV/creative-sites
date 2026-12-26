import { C, vue, ech, px, py, poly, prox, hasard } from './vue.js'

const MODULE = 6
export const porte = { angle: 0, vitesse: 0, L: 4, impact: 0 }
export const RAD = Math.PI / 180
export const tetes = [] // têtes curieuses aux portes des bureaux : { m, cote, v, cible }

// ---- lumière : le jour entre par l'ouverture et penche vers la droite
const K = .16
export function lumiere() {
  const a = porte.angle * RAD, G = -vue.W / 2
  const bx = G + porte.L * Math.cos(a), bz = porte.L * Math.sin(a)
  const fin = Math.min(bz + (vue.W / 2 - bx) / K, 34)
  return { bx, bz, fin, G, D: vue.W / 2 }
}
export function eclaire(x, z, l = lumiere()) {
  if (porte.angle < 2 || z > l.fin) return false
  if (x < l.bx) return z < l.bz * (x - l.G) / Math.max(.01, l.bx - l.G)
  return z < l.bz + (x - l.bx) / K
}
function tracerLumiere(g, l) {
  const zn = Math.max(0, prox())
  g.beginPath()
  const p = (x, y, z) => g.lineTo(px(x, z), py(y, z))
  g.moveTo(px(l.G, zn), py(0, zn)); p(l.bx, 0, l.bz); p(l.D, 0, l.fin); p(l.D, 0, zn); g.closePath()
  g.moveTo(px(l.D, zn), py(0, zn)); p(l.D, 0, l.fin); p(l.D, Math.max(0, vue.H * (1 - l.fin / 36)), l.fin); p(l.D, vue.H, zn); g.closePath()
}

function couloir(g, fond, p, details) {
  const { W, H } = vue, zn = Math.max(0, prox()), G = -W / 2, D = W / 2
  const mur = (x, y0, y1, c) => { g.fillStyle = c; poly(g, [[x, y0, zn], [x, y1, zn], [x, y1, fond], [x, y0, fond]]); g.fill() }
  g.fillStyle = p.plafond; poly(g, [[G, H, zn], [D, H, zn], [D, H, fond], [G, H, fond]]); g.fill()
  g.fillStyle = p.sol; poly(g, [[G, 0, zn], [D, 0, zn], [D, 0, fond], [G, 0, fond]]); g.fill()
  // damier du lino
  const n = Math.max(3, Math.round(W / .8)), pas = W / n, r0 = Math.floor(zn / pas)
  g.fillStyle = p.solBis; g.beginPath()
  for (let r = r0; r < r0 + 62 && r * pas < fond; r++) {
    const a = Math.max(zn, r * pas), b = Math.min(fond, (r + 1) * pas)
    const ya = py(0, a), yb = py(0, b), sa = ech(a), sb = ech(b), ox = vue.cx - vue.x * 0
    for (let c = r & 1; c < n; c += 2) {
      const x0 = G + c * pas - vue.x, x1 = x0 + pas
      g.moveTo(ox + x0 * sa, ya); g.lineTo(ox + x1 * sa, ya); g.lineTo(ox + x1 * sb, yb); g.lineTo(ox + x0 * sb, yb)
    }
  }
  g.fill()
  for (const x of [G, D]) { mur(x, 0, H, p.mur); mur(x, 0, 1.12, p.murBas); mur(x, 1.12, 1.17, p.encre); mur(x, 0, .14, p.encre) }
  details?.(zn)
}

const SOMBRE = { plafond: C.plafond, sol: C.sol, solBis: C.solBis, mur: C.mur, murBas: C.murBas, encre: C.encre, bois: C.bois }
const CLAIR = { plafond: C.jour, sol: C.jour, solBis: C.jourOmbre, mur: C.jour, murBas: C.jourOmbre, encre: C.encre, bois: '#E39A22' }

const rnd = hasard(21)
const PLAN = Array.from({ length: 40 }, (_, i) => ({ g: rnd(), d: rnd(), clignote: i === 3 || i === 9 }))

function bureaux(g, p, zn, fond, cote) {
  const x = cote * vue.W / 2
  const m0 = Math.max(0, Math.floor(zn / MODULE) - 1)
  for (let m = Math.min(m0 + 12, Math.floor(fond / MODULE) - 1); m >= m0; m--) {
    const plan = PLAN[m % 40], decal = cote > 0 ? 3.2 : 1.4
    const a = m * MODULE + decal + 2.4, b = a + 1.15
    if (b < zn + .1) continue
    const za = Math.max(zn, a)
    const plaque = (z0, z1, y0, y1, c) => { if (z1 <= zn) return; z0 = Math.max(z0, zn); g.fillStyle = c; poly(g, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]); g.fill() }
    plaque(za - .1, b + .1, 0, 2.28, p.encre)
    plaque(za, b, 0, 2.18, p.bois)
    plaque(a + .28, b - .28, 1.35, 1.95, p === CLAIR ? C.papier : C.murFond)
    const autre = a - 2.2
    if (m % 2 === (cote > 0 ? 1 : 0)) { // panneau d'affichage
      plaque(autre, autre + 1.5, 1.35, 2.2, p.encre); plaque(autre + .06, autre + 1.44, 1.4, 2.15, C.papier)
      plaque(autre + .2, autre + .6, 1.6, 2.05, p.murBas); plaque(autre + .8, autre + 1.25, 1.75, 2.05, p === CLAIR ? C.encre : C.jour); plaque(autre + .8, autre + 1.25, 1.5, 1.58, p.encre)
    } else if (plan.g > .4) { // radiateur
      plaque(autre, autre + 1.5, .22, .92, p.encre)
      for (let k = 0; k < 6; k++) plaque(autre + .07 + k * .235, autre + .24 + k * .235, .28, .86, p.mur)
    }
    const t = tetes.find(t => t.m === m && t.cote === cote)
    if (t && t.v > .01) curieux(g, x, (a + b) / 2 - .3, cote, t.v, m)
  }
}
function curieux(g, x, z, cote, v, m) {
  if (z < prox()) return
  const s = ech(z), X = px(x - cote * (.28 * v - .22), z), Y = py(1.72, z)
  g.save(); g.translate(X, Y); g.scale(s * cote, s); g.rotate(-.3 * v)
  g.fillStyle = C.encre; g.beginPath(); g.ellipse(.03, -.05, .26, .27, 0, 0, 7); g.fill()
  g.fillStyle = C.peau; g.beginPath(); g.ellipse(-.03, .02, .21, .24, 0, 0, 7); g.fill()
  g.fillStyle = C.papier; g.beginPath(); g.arc(-.13, -.02, .07, 0, 7); g.arc(.03, -.02, .07, 0, 7); g.fill()
  g.fillStyle = C.encre; g.beginPath(); g.arc(-.15, -.02, .03, 0, 7); g.arc(.01, -.02, .03, 0, 7); g.fill()
  g.restore()
}

export function dessinerCouloir(g, fond, t, calme) {
  const { W, H } = vue
  couloir(g, fond, SOMBRE, zn => {
    bureaux(g, SOMBRE, zn, fond, -1); bureaux(g, SOMBRE, zn, fond, 1)
    for (let m = Math.max(0, Math.floor(zn / MODULE) - 1), k = 0; k < 22 && m * MODULE < fond - 4; m++, k++) { // néons
      const a = Math.max(zn, m * MODULE + 1.5), b = m * MODULE + 4; if (b <= zn) continue
      const eteint = !calme && PLAN[m % 40].clignote && Math.sin(t * 23) + Math.sin(t * 7.3) > 1.1
      g.fillStyle = C.encre; poly(g, [[-.62, H, a - .06], [.62, H, a - .06], [.62, H, b + .06], [-.62, H, b + .06]]); g.fill()
      g.fillStyle = eteint ? C.murBas : C.papier; poly(g, [[-.5, H, a], [.5, H, a], [.5, H, b], [-.5, H, b]]); g.fill()
    }
  })
  // profondeur en paliers francs : tout ce qui est au delà de z tient dans le rectangle projeté à z
  g.fillStyle = 'rgba(207,230,211,.3)'
  for (const pas of [12, 24, 42, 70]) {
    const z = pas + vue.z; if (z > fond) break
    g.fillRect(px(-W / 2, z), py(H, z), W * ech(z), H * ech(z))
  }
}
export function dessinerLumiere(g, fond) {
  const l = lumiere(); if (porte.angle < .5 || vue.z > 12) return
  g.save(); tracerLumiere(g, l); g.clip()
  couloir(g, Math.min(fond, 40), CLAIR, zn => bureaux(g, CLAIR, zn, Math.min(fond, 40), 1))
  g.restore()
}

// ---- la porte du fond, qu'on nous tient à la fin (ouverture 0 à 1)
export const LF = 2.1, HF = 2.7
export function dessinerFond(g, fond, ouverture) {
  const { W, H } = vue, s = ech(fond), rect = (x0, y0, x1, y1, c) => { g.fillStyle = c; g.fillRect(px(x0, fond), py(y1, fond), (x1 - x0) * s, (y1 - y0) * s) }
  rect(-W / 2, 0, W / 2, H, C.murFond)
  const l = Math.min(LF, W * .8), h = Math.min(HF, H * .85)
  rect(-l / 2 - .12, 0, l / 2 + .12, h + .12, C.encre)
  rect(-l / 2, 0, l / 2, h, ouverture > .01 ? C.jour : C.porte)
  if (ouverture > .01) {
    const a = ouverture * 80 * RAD, xb = -l / 2 + l * Math.cos(a), zb = fond + l * Math.sin(a)
    g.fillStyle = C.porte; poly(g, [[-l / 2, 0, fond], [-l / 2, h, fond], [xb, h, zb], [xb, 0, zb]]); g.fill()
    const lg = 26 * ouverture
    g.fillStyle = C.jour; poly(g, [[-l / 2, 0, fond], [l / 2, 0, fond], [W * .5, 0, Math.max(prox(), fond - lg)], [-W * .25, 0, Math.max(prox(), fond - lg)]]); g.fill()
  } else { g.fillStyle = C.papier; g.beginPath(); g.arc(px(.25, fond), py(1.75, fond), .4 * s, 0, 7); g.fill(); g.strokeStyle = C.encre; g.lineWidth = .06 * s; g.stroke() }
}

// ---- la porte battante. HUBLOT en fraction de largeur
export const HUBLOT = { u: .64, v: 1.62, r: .52 }
export const PLAQUE = { u: .86, v: 1.3 }
export function surPorte(u, v) { const a = porte.angle * RAD; return [-vue.W / 2 + u * Math.cos(a), v, u * Math.sin(a)] }
function pan(g, u0, u1, v0, v1) {
  const zmin = prox(), s = Math.sin(porte.angle * RAD); if (s > .05) u0 = Math.max(u0, zmin / s)
  if (u0 >= u1) return false
  poly(g, [surPorte(u0, v0), surPorte(u0, v1), surPorte(u1, v1), surPorte(u1, v0)]); return true
}
function cercle(g, u, v, r) { for (let i = 0; i <= 40; i++) { const a = -i / 40 * Math.PI * 2, [x, y, z] = surPorte(u + Math.cos(a) * r, v + Math.sin(a) * r); i ? g.lineTo(px(x, z), py(y, z)) : g.moveTo(px(x, z), py(y, z)) } g.closePath() }
export function dessinerPorte(g, voile) {
  const { L } = porte, H = vue.H, hu = HUBLOT.u * L
  if (prox() > L * Math.sin(porte.angle * RAD)) return
  const cache = prox() > .1
  // chant
  const e = .1, a = porte.angle * RAD, [bx, , bz] = surPorte(L, 0)
  g.fillStyle = C.encre; poly(g, [[bx, 0, bz], [bx, H, bz], [bx - e * Math.sin(a), H, bz + e * Math.cos(a)], [bx - e * Math.sin(a), 0, bz + e * Math.cos(a)]]); g.fill()
  if (!pan(g, 0, L, .02, H)) return
  if (!cache) { cercle(g, hu, HUBLOT.v, HUBLOT.r) }
  g.fillStyle = C.porte; g.fill('evenodd')
  // ombre lithographique : le bord des gonds
  if (pan(g, 0, L * .1, .02, H)) { g.fillStyle = C.porteOmbre; g.fill() }
  if (pan(g, L * .06, L * .94, .16, .62)) { g.fillStyle = C.porteOmbre; g.fill() }
  if (cache) return
  g.lineWidth = Math.max(3, .07 * ech(hu * Math.sin(a))); g.strokeStyle = C.encre
  g.beginPath(); cercle(g, hu, HUBLOT.v, HUBLOT.r + .03); g.stroke()
  g.beginPath(); cercle(g, hu, HUBLOT.v, HUBLOT.r + .13); g.lineWidth *= .5; g.stroke()
  if (voile) { g.save(); g.beginPath(); cercle(g, hu, HUBLOT.v, HUBLOT.r); g.clip(); voile(); g.restore() }
  const lp = Math.min(.3, L * .075), hp = .46, up = PLAQUE.u * L
  if (pan(g, up - lp - .03, up + lp + .03, PLAQUE.v - hp - .03, PLAQUE.v + hp + .03)) { g.fillStyle = C.encre; g.fill() }
  if (pan(g, up - lp, up + lp, PLAQUE.v - hp, PLAQUE.v + hp)) { g.fillStyle = C.papier; g.fill() }
  empreinte(g, up, lp)
  for (const v of [.5, H * .5, H - .5]) if (pan(g, -.02, .16, v - .16, v + .16)) { g.fillStyle = C.encre; g.fill() }
}

// l'empreinte où poser la main, et le mot qu'on lit sur toutes les portes
function empreinte(g, u, l) {
  const p = (du, dv) => { const [x, y, z] = surPorte(u + du, PLAQUE.v + dv); return [px(x, z), py(y, z)] }
  const o = p(0, 0), a = p(.1, 0), b = p(0, -.1), k = l / .3, mot = l > .24
  g.save(); g.transform((a[0] - o[0]) * 10, (a[1] - o[1]) * 10, (b[0] - o[0]) * 10, (b[1] - o[1]) * 10, o[0], o[1])
  g.save(); g.translate(.01, mot ? -.06 : -.25); g.scale(mot ? k : .72, mot ? k : .72); g.fillStyle = C.encre; g.beginPath(); g.roundRect(-.12, -.05, .24, .25, .07); g.fill()
  for (const [x, y, r, h] of [[-.09, -.02, -.22, .17], [-.032, -.04, -.07, .22], [.032, -.04, .07, .21], [.09, -.01, .22, .16], [-.1, .13, -.95, .16]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.roundRect(-.026, -h, .052, h + .05, .026); g.fill(); g.restore() }
  g.restore()
  g.scale(.01, .01); g.fillStyle = C.encre; g.font = "800 12.5px 'Anybody Variable', sans-serif"; g.textAlign = 'center'
  if (mot) g.fillText('poussez', 0, 34, 52); else { g.translate(4, 18); g.rotate(-Math.PI / 2); g.fillText('poussez', 0, 0, 50) }
  g.restore()
}

// ---- dehors : la façade jaune, le chambranle, le ferme-porte
export function dessinerFacade(g) {
  const { W, H } = vue
  if (prox() > -.05) return
  const s = ech(0), x0 = px(-W / 2, 0), x1 = px(W / 2, 0), y0 = py(H, 0), y1 = py(0, 0)
  g.fillStyle = C.jour; g.beginPath(); g.rect(-vue.w, -vue.h, vue.w * 3, vue.h * 3); g.rect(x0, y0, x1 - x0, y1 - y0); g.fill('evenodd')
  g.fillStyle = C.jourOmbre; g.fillRect(-vue.w, y1, vue.w * 3, vue.h * 2)
  g.fillStyle = C.encre; const e = .1 * s
  g.fillRect(x0 - e, y0 - e, e, y1 - y0 + e); g.fillRect(x1, y0 - e, e, y1 - y0 + e); g.fillRect(x0 - e, y0 - e, x1 - x0 + e * 2, e)
  g.fillRect(x0 - e * 2.2, y1, x1 - x0 + e * 4.4, e * .8)
  // ferme-porte : un piston qui se comprime
  const [ax, , az] = surPorte(porte.L * .3, 0), y = H - .16
  if (az > prox()) {
    g.strokeStyle = C.encre; g.lineWidth = .07 * s; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(px(W * .06, 0), y0 + .02 * s); g.lineTo(px(ax, az), py(y, az)); g.stroke()
    if (pan(g, porte.L * .13, porte.L * .34, H - .3, H - .06)) { g.fillStyle = C.encre; g.fill() }
  }
}
export function regler() { // en portrait la porte est étroite : hublot plus petit, plaque plus au bord
  porte.L = vue.W; const etroit = vue.W < 3.2
  HUBLOT.u = etroit ? .59 : .64; HUBLOT.r = etroit ? .43 : .52; PLAQUE.u = etroit ? .9 : .86
}
