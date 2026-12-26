// La déchirure : deux bords, des points qui les rapprochent, et une texture que le ciel lit pour se déformer.
import * as THREE from 'three'
export const N = 192, TB = .54 // TB : là où se trouvera le bouton
const SIGMA = .046, h16 = THREE.DataUtils.toHalfFloat
export const borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const doux = v => { v = borne(v); return v * v * (3 - 2 * v) }
export function hasard(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function bruit1(graine, n) { const r = hasard(graine), v = Array.from({ length: n + 2 }, r); return t => { const x = borne(t) * n, i = x | 0, f = x - i, s = f * f * (3 - 2 * f); return v[i] + (v[i + 1] - v[i]) * s - .5 } }

export function creerCouture() {
  const data = new Uint16Array(N * 4), tex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.HalfFloatType)
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  const a1 = bruit1(5, 9), a2 = bruit1(11, 31), b1 = bruit1(23, 8), b2 = bruit1(41, 27), dent = bruit1(77, 70), dent2 = bruit1(78, 64)
  const gauche = new Float32Array(N), droite = new Float32Array(N), L = new Float32Array(N), R = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), env = Math.pow(Math.max(0, Math.sin(Math.PI * t)), .8) * (.72 + .28 * Math.exp(-(((t - TB) / .2) ** 2)))
    gauche[i] = Math.max(0, env * (.118 + a1(t) * .07 + a2(t) * .034 + dent(t) * .022)); droite[i] = Math.max(0, env * (.118 + b1(t) * .07 + b2(t) * .034 + dent2(t) * .022))
  }
  const c = {
    tex, L, R, points: [], ouverture: 0, boutonCousu: 0, tire: { t: .5, force: 0 }, reste: 1, garde: .12,
    demi(t, cote) { const x = borne(t) * (N - 1), i = Math.min(N - 2, x | 0), f = x - i, T = cote < 0 ? L : R; return t < 0 || t > 1 ? 0 : T[i] + (T[i + 1] - T[i]) * f },
    ajouter(t, tA, tB, coteA) { const p = { t, tA, tB, coteA, k: 0, v: 0, age: 0 }; c.points.push(p); return p },
    avancer(dt) {
      for (const p of c.points) { p.age += dt; if (p.age < .1) continue; for (let r = dt; r > 0; r -= 1 / 240) { const h = Math.min(r, 1 / 240); p.v += ((1 - p.k) * 70 - p.v * 9.5) * h; p.k += p.v * h } }
      let reste = 0, total = 0
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1); let ouvert = 1, glisse = 0, or = 0
        for (const p of c.points) { const d = t - p.t, g = Math.exp(-((d / SIGMA) ** 2)); ouvert *= 1 - Math.min(.985, p.k * g); glisse += p.k * d * Math.exp(-((d / .045) ** 2)); or += p.k * Math.exp(-((d / .03) ** 2)) }
        const trou = Math.exp(-(((t - TB) / .075) ** 2)); ouvert = Math.max(ouvert, trou * .74 * (1 - c.boutonCousu)); ouvert *= 1 - c.boutonCousu
        const plus = c.tire.force * .075 * Math.exp(-(((t - c.tire.t) / .06) ** 2)) * Math.sin(Math.PI * t)
        const o = c.ouverture * 1.25 - t, rip = c.ouverture >= 1 ? 1 : doux(o / .25)
        L[i] = (gauche[i] * ouvert + plus) * rip; R[i] = (droite[i] * ouvert + plus) * rip
        if (Math.abs(t - TB) > c.garde + .015) { reste += L[i] + R[i]; total += gauche[i] + droite[i] }
        data[i * 4] = h16(L[i]); data[i * 4 + 1] = h16(R[i]); data[i * 4 + 2] = h16(Math.max(-.02, Math.min(.02, glisse * .55))); data[i * 4 + 3] = h16(Math.min(1.5, or))
      }
      c.reste = reste / total; tex.needsUpdate = true
    },
    plusGrand() { let m = 0, k = .5; for (let i = 4; i < N - 4; i++) { const t = i / (N - 1); if (Math.abs(t - TB) < c.garde + .002 || c.points.some(p => Math.abs(p.t - t) < .034)) continue; if (L[i] + R[i] > m) { m = L[i] + R[i]; k = t } } c.beance = m; return k },
  }
  return c
}
