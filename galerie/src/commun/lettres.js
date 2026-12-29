// La mesure exacte de l'encre d'un titre, pour 100 px de corps, à toutes les largeurs que sa fonte permet.
const z = document.createElement('canvas').getContext('2d')
export function mesurer(e) {
  const texte = e.texte ??= e.mot.textContent, c = getComputedStyle(e.mot), essai = document.createElement('span'); essai.textContent = texte
  essai.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${c.fontStyle} ${c.fontWeight} 100px ${c.fontFamily};letter-spacing:0`; document.body.append(essai)
  const [a, b] = e.largeurs, pas = b > a ? [0, .2, .4, .6, .8, 1].map(t => a + (b - a) * t) : [100]
  // pour chaque largeur de fonte : la largeur du titre, puis celle de l'espace qui le sépare de sa copie
  const T = pas.map(s => { essai.style.fontStretch = s + '%'; essai.textContent = texte; const un = essai.getBoundingClientRect().width; essai.textContent = texte + ' ' + texte; return [un, s, essai.getBoundingClientRect().width - 2 * un] }); essai.textContent = texte
  // la ligne de base, prise sur un repère sans hauteur
  essai.style.lineHeight = '1'; const r = document.createElement('span'); r.style.cssText = 'display:inline-block;width:1px;height:0'; essai.append(r)
  const base = r.getBoundingClientRect().bottom - essai.getBoundingClientRect().top; essai.remove()
  z.font = `${c.fontStyle} ${c.fontWeight} 100px ${c.fontFamily}`; const m = z.measureText(texte), w = m.width
  // débord : ce que l'encre dépasse à gauche et à droite de la boîte, en part de la largeur
  return { T, base, haut: m.actualBoundingBoxAscent, bas: Math.max(0, m.actualBoundingBoxDescent), g: m.actualBoundingBoxLeft / w, d: (m.actualBoundingBoxRight - w) / w }
}
// Combien de copies d'un titre remplissent une ligne sans le défigurer.
export function copies({ T, haut, bas }, w, h) { const trop = (w / h) / (T.at(-1)[0] / (haut + bas)); return trop > 3.7 ? Math.round(trop / 2.4) : 1 }
// Pose un titre dans une boîte : l'encre la remplit exactement, la fonte s'élargit d'abord, l'étirement fait le reste.
// k : le nombre de copies visibles. Entre deux entiers, la dernière est en train de sortir par la droite.
export function remplir(e, x, y, w, h, k = 1) {
  const { T, haut, bas, base, g, d } = e.mesure, ky = h / (haut + bas), long = ([un, , esp]) => k * (un + esp) - esp + (g + d) * un, voulue = w / ky
  let i = T.findIndex(t => long(t) >= voulue), un, st
  if (i > 0) { const a = T[i - 1], b = T[i], t = (voulue - long(a)) / (long(b) - long(a)); un = a.map((v, j) => v + (b[j] - v) * t) } else un = i ? T.at(-1) : T[0]
  const kx = w / long(un); st = Math.round(un[1] * 2) / 2; if (st !== e.st) { e.st = st; e.mot.style.fontStretch = st + '%' }
  const n = Math.ceil(k - .001); if (n !== (e.n ?? 1)) { e.n = n; e.mot.textContent = Array(n).fill(e.texte).join(' ') }
  e.mot.style.transform = `translate(${(x + g * un[0] * kx).toFixed(2)}px,${(y - (base - haut) * ky).toFixed(2)}px) scale(${kx.toFixed(4)},${ky.toFixed(4)})`
}
