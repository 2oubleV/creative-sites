// Entre deux combinaisons calculées, on interpole : chaque panneau compte selon sa part de lumière.
export function score(scores, lits) {
  const n = lits.length; let s = 0
  for (let b = 0; b < 1 << n; b++) { let w = 1; for (let i = 0; i < n; i++) w *= b >> i & 1 ? lits[i] : 1 - lits[i]; s += w * scores[b] }
  return s
}
export const combinaison = lits => lits.reduce((b, l, i) => b | (l > .5) << i, 0)
