// Les communes et leurs soudures : B suit A si les dernières lettres de A (deux au moins) sont les premières de B.
export const lettres = s => s.replace(/œ/gi, 'oe').normalize('NFD').replace(/[^a-z]/gi, '').toUpperCase()
export const C = []
const debuts = new Map()
export const versMer = [] // versMer[m][i] : nombre de villages de i jusqu'à la mer m (1 Manche, 2 Atlantique, 3 Méditerranée), -1 si jamais

export function lire(texte) {
  for (const l of texte.split('\n')) { const [nom, code, x, y, p, m] = l.split(';'), k = lettres(nom); C.push({ i: C.length, nom, code, x: x / 10, y: y / 10, p: +p, mer: +m || 0, k }) }
  for (const c of C) if (c.k.length > 2) { const d = c.k.slice(0, 2); (debuts.get(d) || debuts.set(d, []).get(d)).push(c) }
  // la distance à chaque mer, à rebours depuis les communes du bord
  const fins = new Map()
  for (const c of C) for (let n = 2; n < c.k.length; n++) { const f = c.k.slice(-n), t = fins.get(f); if (t) t.push(c); else fins.set(f, [c]) }
  for (const m of [1, 2, 3]) {
    const D = versMer[m] = new Int16Array(C.length).fill(-1), vus = new Set(); let file = C.filter(c => c.mer === m); for (const c of file) D[c.i] = 0
    for (let d = 1; file.length; d++) { const suite = []; for (const c of file) for (let n = 2; n < c.k.length; n++) { const f = c.k.slice(0, n); if (vus.has(f)) continue; vus.add(f); for (const a of fins.get(f) || []) if (D[a.i] < 0) { D[a.i] = d; suite.push(a) } } file = suite }
  }
}
// les suites possibles : [{ c, n }], n = nombre de lettres partagées (le plus grand possible)
export function suites(a, pris = new Set()) {
  const r = new Map(), k = a.k
  for (let n = k.length - 1; n >= 2; n--) { const f = k.slice(-n); for (const c of debuts.get(f.slice(0, 2)) || []) if (!r.has(c) && c !== a && c.k.length > n && !pris.has(c) && c.k.startsWith(f)) r.set(c, n) }
  return [...r].map(([c, n]) => ({ c, n }))
}
