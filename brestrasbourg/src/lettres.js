// Des lettres élastiques : cinq dessins de chaque capitale (de très étroit à très large), mélangés point par point.
// Le dernier dessin n'ouvre que les blancs : les fûts gardent leur épaisseur.
import D from './lettres.json'
const G = {}
for (const [c, g] of Object.entries(D.g)) {
  // chaque contour devient une suite de courbes entre des points, ou des milieux de points
  const cmds = []; let deb = 0
  for (const fin of g.e) {
    const P = []; for (let i = deb; i <= fin; i++) { const j = i === fin ? deb : i + 1; P.push([i, i, g.o[i] === '1']); if (g.o[i] === '0' && g.o[j] === '0') P.push([i, j, true]) }
    const k = P.findIndex(p => p[2]), Q = [...P.slice(k), ...P.slice(0, k)]; cmds.push([0, Q[0]])
    for (let i = 1; i <= Q.length; i++) { const p = Q[i % Q.length]; if (p[2]) cmds.push([1, p]); else { cmds.push([2, p, Q[(i + 1) % Q.length]]); i++ } }
    deb = fin + 1
  }
  G[c] = { a: g.a, p: g.p, cmds }
}
const M = 5, LOIN = 1.5
export const largeur = (t, k = 2) => { let s = 0; for (const c of t) s += G[c].a[k]; return s } // en hauteurs de capitale
// hauteur de lettre pour un mot qui doit couvrir L pixels
export const hauteur = (t, L, max, min = 6) => { const h = L / largeur(t); return h > max ? max : h < min ? Math.min(min, L / largeur(t, 0)) : h }

// Le mot t, étiré sur L pixels, haut de h, centré sur sa ligne. pli(x) le courbe comme une corde.
export function tracer(t, L, h, pli = null) {
  const u = L / h, som = Array.from({ length: M }, (_, k) => largeur(t, k)), P = new Path2D(), bords = [0]
  let k = 0; while (k < M - 2 && u > som[k + 1]) k++
  // hors des dessins (trop serré, ou étiré bien au-delà du plus large), la lettre est simplement mise à l'échelle
  const f = u < som[0] ? 0 : Math.min(LOIN, (u - som[k]) / (som[k + 1] - som[k])), serre = u / (som[k] + (som[k + 1] - som[k]) * f)
  let x0 = 0
  for (const c of t) {
    const g = G[c], A = g.p[k], B = g.p[k + 1]
    const X = (i, j) => (x0 + ((A[2 * i] + (B[2 * i] - A[2 * i]) * f) + (A[2 * j] + (B[2 * j] - A[2 * j]) * f)) / 2 * serre) * h
    const Y = (i, j, x) => (.5 - ((A[2 * i + 1] + (B[2 * i + 1] - A[2 * i + 1]) * f) + (A[2 * j + 1] + (B[2 * j + 1] - A[2 * j + 1]) * f)) / 2) * h + (pli ? pli(x) : 0)
    for (const m of g.cmds) { const x = X(m[1][0], m[1][1]), y = Y(m[1][0], m[1][1], x); if (m[0] === 0) P.moveTo(x, y); else if (m[0] === 1) P.lineTo(x, y); else { const x2 = X(m[2][0], m[2][1]); P.quadraticCurveTo(x, y, x2, Y(m[2][0], m[2][1], x2)) } }
    x0 += (g.a[k] + (g.a[k + 1] - g.a[k]) * f) * serre; bords.push(x0 * h)
  }
  return { P, bords, L, h, t }
}
