// Tout ce qui est posé sur la gravure : le fil d'or, l'aiguille, la couturière et sa bobine.
import { plan, versEcran, depuis } from './scene.js'
const OR = '#E0A021', CLAIR = '#FBDD86', NOIR = '#17130F', PAPIER = '#EDE3CD', FONCE = '#8A5A0A'

export function brin(g, pts, ep, phase = 0) { // pts : [X, Y] à l'écran
  if (pts.length < 2) return
  const tracer = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts.at(-1)); }
  g.lineCap = 'round'; g.lineJoin = 'round'
  tracer(); g.strokeStyle = NOIR; g.lineWidth = ep + 2.4; g.stroke()
  tracer(); g.strokeStyle = OR; g.lineWidth = ep; g.stroke()
  g.lineCap = 'butt'; g.setLineDash([ep * .55, ep * .75]); g.lineDashOffset = -phase
  tracer(); g.strokeStyle = CLAIR; g.lineWidth = ep * .55; g.stroke(); g.lineDashOffset = -phase - ep * .7; g.setLineDash([1, ep * 1.3 - 1]); tracer(); g.strokeStyle = FONCE; g.lineWidth = ep; g.stroke(); g.setLineDash([])
}
export function creerCorde(n = 22) {
  const p = Array.from({ length: n }, () => ({ x: 0, y: 0, ox: 0, oy: 0 })); let pret = false
  return { p, relacher() { pret = false }, avancer(dt, a, b, long, vent = 0) { // b nul : le bout pend
    if (!pret) { p.forEach((q, i) => { const k = i / (n - 1), e = b ?? { x: a.x, y: a.y - long }; q.x = q.ox = a.x + (e.x - a.x) * k; q.y = q.oy = a.y + (e.y - a.y) * k }); pret = true }
    const pas = long / (n - 1), fr = Math.pow(.06, dt)
    for (const q of p) { const vx = (q.x - q.ox) * fr, vy = (q.y - q.oy) * fr; q.ox = q.x; q.oy = q.y; q.x += vx + vent * dt * dt; q.y += vy - 1.9 * dt * dt }
    for (let k = 0; k < 14; k++) { p[0].x = a.x; p[0].y = a.y; if (b) { p[n - 1].x = b.x; p[n - 1].y = b.y } for (let i = 1; i < n; i++) { const u = p[i - 1], v = p[i], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1e-6; if (d < pas) continue; const c = (d - pas) / d / 2; u.x += dx * c; u.y += dy * c; v.x -= dx * c; v.y -= dy * c } }
    p[0].x = a.x; p[0].y = a.y; if (b) { p[n - 1].x = b.x; p[n - 1].y = b.y }
  }, ecran: () => p.map(q => versEcran(q.x, q.y)) }
}
export const trou = (couture, t, cote) => depuis(t, cote * (couture.demi(t, cote) + .017))
export function dessinerPoints(g, couture, ep) {
  for (const p of couture.points) {
    const a = trou(couture, p.tA, p.coteA), b = trou(couture, p.tB, -p.coteA), A = versEcran(a.x, a.y), B = versEcran(b.x, b.y), mou = (1 - Math.min(1, p.k)) * plan.U * .05, n = Math.min(1, p.age / .1)
    brin(g, [A, [A[0] + (B[0] - A[0]) * .5 * n, A[1] + (B[1] - A[1]) * .5 * n + mou], [A[0] + (B[0] - A[0]) * n, A[1] + (B[1] - A[1]) * n]], ep * 1.15)
    g.fillStyle = NOIR; for (const q of [A, B]) { g.beginPath(); g.arc(q[0], q[1], ep * .62, 0, 7); g.fill() }
  }
}
export function dessinerAiguille(g, X, Y, angle, L, appui) { // la pointe est en X, Y ; angle : direction du corps
  g.save(); g.translate(X, Y); g.rotate(angle); const w = L * .034
  if (!appui) { g.save(); g.translate(7, 13); g.globalAlpha = .28; corps(g, L, w); g.fillStyle = NOIR; g.fill(); g.restore() }
  corps(g, L, w); g.fillStyle = PAPIER; g.fill('evenodd'); g.strokeStyle = NOIR; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke()
  g.save(); corps(g, L, w); g.clip('evenodd'); g.strokeStyle = NOIR; g.lineWidth = 1.1; g.beginPath(); for (let x = L * .1; x < L; x += 4.2) { g.moveTo(x, 0); g.lineTo(x + 3, w * 1.4) } g.stroke(); g.fillStyle = NOIR; g.fillRect(L * .04, w * .55, L, w); g.restore(); g.restore()
}
function corps(g, L, w) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .3, -w * .9, L * .8, -w); g.quadraticCurveTo(L * .9, -w * 1.7, L * .97, -w * 1.1); g.quadraticCurveTo(L * 1.02, 0, L * .97, w * 1.1); g.quadraticCurveTo(L * .9, w * 1.7, L * .8, w); g.quadraticCurveTo(L * .3, w * .9, 0, 0); g.closePath(); g.moveTo(L * .955, 0); g.ellipse(L * .9, 0, L * .055, w * .55, 0, 0, Math.PI * 2, true) }
export function dessinerCouturiere(g, X, Y, h, t, tourne, vent, regard) { // debout sur son piton, à côté de la bobine
  const r = h * .5; g.save(); g.translate(X, Y + 3)
  // bobine
  g.save(); g.translate(h * .52, 0); const bw = h * .62, bh = h * .66
  g.fillStyle = NOIR; g.beginPath(); g.roundRect(-bw / 2 - 1.5, -bh - 1.5, bw + 3, bh + 3, 3); g.fill(); g.fillStyle = OR; g.fillRect(-bw * .4, -bh * .86, bw * .8, bh * .72)
  g.strokeStyle = FONCE; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 9; i++) { const y = -bh * .84 + ((i + tourne % 1) / 9) * bh * .7; g.moveTo(-bw * .4, y); g.lineTo(bw * .4, y + bh * .06) } g.stroke()
  g.fillStyle = CLAIR; g.fillRect(-bw * .26, -bh * .86, bw * .1, bh * .72); g.fillStyle = PAPIER; g.fillRect(-bw / 2 + 1, -bh, bw - 2, bh * .11); g.fillRect(-bw / 2 + 1, -bh * .12, bw - 2, bh * .11); g.restore()
  // silhouette : longue cape, chignon, un bras levé vers le fil
  const v = Math.sin(t * 2.1) * .06 + vent * .35
  g.fillStyle = NOIR; g.strokeStyle = PAPIER; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-h * .06, -h * .8); g.quadraticCurveTo(-h * .2, -h * .5, -h * (.28 + v), -h * .02 - h * v * .3); g.lineTo(h * .17, 0); g.quadraticCurveTo(h * .15, -h * .5, h * .08, -h * .8); g.closePath(); g.stroke(); g.fill()
  g.beginPath(); g.arc(h * .015, -h * .9, h * .105, 0, 7); g.moveTo(-h * .02, -h * 1.02); g.arc(-h * .07, -h * 1.0, h * .06, 0, 7); g.stroke(); g.fill()
  g.lineCap = 'round'; for (const [c, l] of [[PAPIER, h * .085 + 2.4], [NOIR, h * .085]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(h * .06, -h * .7); g.quadraticCurveTo(h * .22, -h * .74, h * .3, -h * (.86 + regard * .1)); g.stroke() }
  g.restore()
}
export function dessinerOiseaux(g, oiseaux) { g.strokeStyle = NOIR; g.lineCap = 'round'; for (const o of oiseaux) { const [X, Y] = versEcran(o.x, o.y), b = Math.sin(o.t * 16 + o.p) * .6, s = o.s; g.lineWidth = 2; g.beginPath(); g.moveTo(X - s, Y - s * b); g.quadraticCurveTo(X - s * .4, Y - s * .4 * (1 + b), X, Y); g.quadraticCurveTo(X + s * .4, Y - s * .4 * (1 + b), X + s, Y - s * b); g.stroke() } }
