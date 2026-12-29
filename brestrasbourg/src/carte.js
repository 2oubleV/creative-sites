// La carte : la France en lettres, les terres voisines vides, et trois mers qui se remplissent.
import { C } from './mots.js'
import terres from './terres.json'
export const TERRE = '#ECEFF1', PALE = '#DAE2E7', BLEU = '#5C8BFF', ENCRE = '#111111', JAUNE = '#E6FF2A', GRIS = '#8F9AA1', ROSE = '#FF4FA3'
const BOITE = [95, 6045, 1245, 7115]
export const V = { W: 0, H: 0, dpr: 1, k: 1, ox: 0, oy: 0, x: x => V.ox + (x - BOITE[0]) * V.k, y: y => V.oy + (BOITE[3] - y) * V.k }

let semis = [], pale, bleue, atlas, bassins, pas = 11 // deux fonds prêts : mers endormies, mers touchées
const bleu = [0, 0, 0, 0], source = [null, null, null, null] // part remplie de chaque mer, et le point d'où elle part
export const touchees = () => [1, 2, 3].filter(m => source[m])

export function cadrer(W, H, dpr, zone) { // zone : où tient la France
  Object.assign(V, { W, H, dpr }); const [x0, y0, x1, y1] = BOITE
  V.k = Math.min((zone.x1 - zone.x0) / (x1 - x0), (zone.y1 - zone.y0) / (y1 - y0)); V.ox = zone.x0 + ((zone.x1 - zone.x0) - (x1 - x0) * V.k) * (zone.cale ?? .5); V.oy = zone.y0 + ((zone.y1 - zone.y0) - (y1 - y0) * V.k) / 2
  for (const c of C) { c.sx = V.x(c.x); c.sy = V.y(c.y) }
  // une lettre par commune, mais on n'écrit que celles qui ont la place : les plus peuplées d'abord
  pas = Math.max(7.5, 17 * V.k); const g = new Map(), pris = []; semis = pris
  for (const c of [...C].sort((a, b) => b.p - a.p)) { const a = Math.floor(c.sx / pas), b = Math.floor(c.sy / pas); let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2; j++) { const v = g.get((a + i) + ',' + (b + j)); if (v && v.some(q => (q.sx - c.sx) ** 2 + (q.sy - c.sy) ** 2 < pas * pas)) { ok = false; break } } if (ok) { pris.push(c); const k = a + ',' + b; (g.get(k) || g.set(k, []).get(k)).push(c) } }
  // l'alphabet, dessiné une fois en grand
  const t = 64; atlas = document.createElement('canvas'); atlas.width = 26 * t; atlas.height = t; const z = atlas.getContext('2d'); z.font = `800 ${t * .8}px "Roboto Flex Variable", sans-serif`; z.textAlign = 'center'; z.textBaseline = 'alphabetic'; z.fillStyle = ENCRE; for (let i = 0; i < 26; i++) z.fillText(String.fromCharCode(65 + i), i * t + t / 2, t * .79)
  const chemin = new Path2D(); chemin.rect(-2000, -2000, W + 4000, H + 4000); for (const r of terres) { for (let i = 0; i < r.length; i += 2) chemin[i ? 'lineTo' : 'moveTo'](V.x(r[i]), V.y(r[i + 1])); chemin.closePath() }
  const fond = mer => { const f = document.createElement('canvas'); f.width = W * dpr; f.height = H * dpr; const b = f.getContext('2d'); b.scale(dpr, dpr); b.fillStyle = TERRE; b.fillRect(0, 0, W, H); b.fillStyle = mer; b.fill(chemin, 'evenodd'); b.globalAlpha = .33; for (const c of semis) lettre(b, c, pas * 1.12); return f }
  pale = fond(PALE); bleue = fond(BLEU)
  const poly = P => { const p = new Path2D(); P.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](V.x(x), V.y(y))); p.closePath(); return p }
  // les limites passent par la terre (Angleterre, Espagne) ; la seule qui coupe l'eau va de la pointe de Corsen à la Cornouaille
  const mn = [[175, 6790], [175, 6846], [122, 6850], [78, 7040], [215, 7110], [330, 7170], [355, 7460], [270, 7720], [260, 7935]], ma = [[430, 6790], [430, 6200], [150, 5850], [-55, 5460]]
  bassins = [null, poly([...mn, [200, 12000], [5000, 12000], [5000, 6790]]), poly([...mn, [200, 12000], [-6000, 12000], [-6000, 5460], [-55, 5460], [150, 5850], [430, 6200], [430, 6790]]), poly([[430, 6790], [5000, 6790], [5000, 2000], [-55, 2000], ...ma.slice(1).reverse()])]
}
const lettre = (x, c, s) => { const i = c.k.charCodeAt(0) - 65; if (i >= 0 && i < 26) x.drawImage(atlas, i * 64, 0, 64, 64, c.sx - s / 2, c.sy - s / 2, s, s) }

export function remplir(m, c, vite) { if (!source[m]) { source[m] = c; bleu[m] = vite ? 1 : 0 } }
export function vider(m) { source[m] = null; bleu[m] = 0 }

export function dessiner(x, dt, ondes, main) {
  let bouge = false
  x.drawImage(pale, 0, 0, V.W, V.H)
  const R = Math.hypot(V.W, V.H)
  for (const m of [1, 2, 3]) if (source[m]) {
    if (bleu[m] < 1) { bleu[m] = Math.min(1, bleu[m] + dt / 1.5); bouge = true }
    x.save(); x.clip(bassins[m]); x.beginPath(); x.arc(source[m].sx, source[m].sy, Math.max(1, R * bleu[m] ** 1.7), 0, 7); x.clip(); x.drawImage(bleue, 0, 0, V.W, V.H); x.restore()
  }
  // la foule des lettres se dresse au passage de l'onde, et sous la main
  const s = pas * 1.12
  if (ondes.length || main) for (const c of semis) {
    let p = 0
    for (const o of ondes) { const d = Math.hypot(c.sx - o.x, c.sy - o.y), f = (d - o.t * o.v) / (46 + d * .05); if (f > -3 && f < 3) p = Math.max(p, Math.exp(-f * f) * Math.max(0, 1 - d / o.R)) }
    if (main) { const d = Math.hypot(c.sx - main.x, c.sy - main.y); if (d < 70) p = Math.max(p, .55 * (1 - d / 70)) }
    if (p > .04) { x.globalAlpha = Math.min(1, .25 + p); const e = s * (1 + 1.5 * p); lettre(x, { k: c.k, sx: c.sx, sy: c.sy - p * 5 }, e) }
  }
  x.globalAlpha = 1
  return bouge
}
