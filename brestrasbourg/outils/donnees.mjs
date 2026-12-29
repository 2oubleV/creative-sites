#!/usr/bin/env node
// Fabrique public/communes.txt : une ligne par commune de métropole.
// node outils/donnees.mjs communes.json land-10m.json contours/ [noms à contrôler]
//   communes.json : https://geo.api.gouv.fr/communes?fields=nom,code,centre,population (données ODbL)
//   land-10m.json : paquet npm world-atlas (Natural Earth, domaine public)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const [, , fc, ft, fd] = process.argv, lire = f => JSON.parse(readFileSync(f, 'utf8'))

// Lambert 93, en kilomètres
const R = Math.PI / 180, e = .0818191910428158, a = 6378.137, n = .7256077650532670, C = 11754.255426, X0 = 700, Y0 = 12655.612050
const L93 = ([lon, lat]) => { const p = lat * R, q = Math.log(Math.tan(Math.PI / 4 + p / 2) * ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2)), r = C * Math.exp(-n * q), t = n * (lon - 3) * R; return [X0 + r * Math.sin(t), Y0 - r * Math.cos(t)] }

// le trait de côte autour de la France, en petits segments
const T = lire(ft), { scale: [sx, sy], translate: [tx, ty] } = T.transform, cotes = []
for (const arc of T.arcs) { let x = 0, y = 0, avant = null; for (const [dx, dy] of arc) { x += dx; y += dy; const p = [x * sx + tx, y * sy + ty], ok = p[0] > -6 && p[0] < 10 && p[1] > 41 && p[1] < 52, q = ok ? L93(p) : null; if (q && avant) cotes.push([avant, q]); avant = q } }
const dSeg = ([x, y], [[x1, y1], [x2, y2]]) => { const u = x2 - x1, v = y2 - y1, k = Math.max(0, Math.min(1, ((x - x1) * u + (y - y1) * v) / (u * u + v * v || 1))); return Math.hypot(x - x1 - k * u, y - y1 - k * v) }

// Au bord de la mer : un bout du contour de la commune n'appartient à aucune voisine, et suit le trait de côte.
// (contours/*.json : https://geo.api.gouv.fr/departements/29/communes?fields=code,contour, départements côtiers)
const cle = ([a, b]) => Math.round(a * 1e4) + ',' + Math.round(b * 1e4), vus = new Map(), D = readdirSync(fd).flatMap(f => lire(fd + '/' + f)), anneaux = c => (c.contour.type === 'Polygon' ? [c.contour.coordinates] : c.contour.coordinates).map(p => p[0])
for (const c of D) for (const k of new Set(anneaux(c).flat().map(cle))) vus.set(k, (vus.get(k) || 0) + 1)
const grille = new Map(), G = 5; for (const s of cotes) { const n = Math.ceil(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) / G) || 1; for (let i = 0; i <= n; i++) { const x = s[0][0] + (s[1][0] - s[0][0]) * i / n, y = s[0][1] + (s[1][1] - s[0][1]) * i / n; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (Math.floor(x / G) + a) + ',' + (Math.floor(y / G) + b); (grille.get(k) || grille.set(k, new Set()).get(k)).add(s) } } }
const dCote = p => { let d = 99; for (const s of grille.get(Math.floor(p[0] / G) + ',' + Math.floor(p[1] / G)) || []) d = Math.min(d, dSeg(p, s)); return d }
const mers = new Set()
for (const c of D) { let km = 0; for (const r of anneaux(c)) for (let i = 1; i < r.length; i++) if (vus.get(cle(r[i])) === 1 && vus.get(cle(r[i - 1])) === 1) { const p = L93(r[i]), q = L93(r[i - 1]); if (dCote(p) < 1.5) km += Math.hypot(p[0] - q[0], p[1] - q[1]) } if (km > .4) mers.add(c.code) }

// quelle mer : 1 Manche et mer du Nord, 2 Atlantique (dès la pointe de Corsen, rade de Brest comprise), 3 Méditerranée
const bassin = ([x, y]) => x > 430 && y < 6500 ? 3 : y > (x < 175 ? 6846 : 6790) ? 1 : 2
const lignes = [], n3 = [0, 0, 0, 0]
for (const c of lire(fc)) {
  if (/^9[78]/.test(c.code) || !c.centre) continue
  const p = L93(c.centre.coordinates), m = mers.has(c.code) ? bassin(p) : 0; n3[m]++
  lignes.push([c.nom, c.code, Math.round(p[0] * 10), Math.round(p[1] * 10), Math.round(Math.log10((c.population || 0) + 1) * 10), m || ''].join(';'))
}
writeFileSync(new URL('../public/communes.txt', import.meta.url), lignes.join('\n'))
console.log(lignes.length, 'communes,', n3.slice(1), 'au bord des trois mers')
const dit = v => lignes.filter(l => l.startsWith(v + ';')).map(l => ['terre', 'Manche', 'Atlantique', 'Méditerranée'][+l.split(';')[5]])
console.log(process.argv.slice(5).map(v => v + ' ' + dit(v)).join(' | '))

// les terres autour, pour dessiner la mer : anneaux coupés au cadre, simplifiés, en kilomètres
const B = [-25, 34, 30, 60], arcs = T.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]) })
const coupe = (P, dedans, croise) => { const r = []; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i]; if (dedans(b)) { if (!dedans(a)) r.push(croise(a, b)); r.push(b) } else if (dedans(a)) r.push(croise(a, b)) } return r }
const enX = v => (a, b) => [v, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0])], enY = v => (a, b) => [a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]), v]
const simple = (P, tol) => { if (P.length < 3) return P; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const d = dSeg(P[i], [P[0], P.at(-1)]); if (d > m) { m = d; k = i } } return m < tol ? [P[0], P.at(-1)] : [...simple(P.slice(0, k + 1), tol).slice(0, -1), ...simple(P.slice(k), tol)] }
const sol = []
for (const g of T.objects.land.geometries) for (const poly of g.type === 'Polygon' ? [g.arcs] : g.arcs) {
  let P = poly[0].flatMap(i => i < 0 ? [...arcs[~i]].reverse() : arcs[i])
  P = coupe(P, p => p[0] > B[0], enX(B[0])); P = coupe(P, p => p[0] < B[2], enX(B[2])); P = coupe(P, p => p[1] > B[1], enY(B[1])); P = coupe(P, p => p[1] < B[3], enY(B[3])); if (P.length < 4) continue
  const Q = P.map(L93), m = Q.length >> 1, S = [...simple(Q.slice(0, m + 1), 1.2).slice(0, -1), ...simple(Q.slice(m), 1.2)]
  if (S.length > 4) sol.push(S.flatMap(p => [Math.round(p[0]), Math.round(p[1])]))
}
writeFileSync(new URL('../src/terres.json', import.meta.url), JSON.stringify(sol)); console.log(sol.length, 'terres,', sol.flat().length / 2, 'points')
