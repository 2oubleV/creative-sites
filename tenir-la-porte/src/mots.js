// Les mots sont du vrai texte : la largeur de la police suit la distance.
const boite = document.getElementById('mots'), vifs = []
export function dire(texte, { suivre, taille, large = 50, gras = 800, duree = .9, penche = 0, petit }) {
  if (vifs.length > 9) retirer(vifs[0])
  const el = document.createElement('span'); el.className = 'mot'; el.textContent = texte
  if (petit) el.classList.add('petit')
  boite.append(el)
  const m = { el, suivre, taille, large, gras, duree, t: 0, penche }
  vifs.push(m); return m
}
function retirer(m) { m.el.remove(); const i = vifs.indexOf(m); if (i >= 0) vifs.splice(i, 1) }
export function vider() { while (vifs.length) retirer(vifs[0]) }
const val = (v, m) => typeof v === 'function' ? v(m) : v
export function avancer(dt, w) {
  for (const m of [...vifs]) {
    m.t += dt; if (m.t > m.duree) { retirer(m); continue }
    const p = m.suivre(m), taille = val(m.taille, m), sortie = Math.min(1, (m.duree - m.t) / .12), entree = Math.min(1, m.t / .09)
    m.el.style.fontSize = taille.toFixed(1) + 'px'
    m.el.style.fontVariationSettings = `"wdth" ${val(m.large, m).toFixed(0)}, "wght" ${m.gras}`
    const lw = m.el.offsetWidth, x = Math.max(lw / 2 + 16, Math.min(w - lw / 2 - 16, p[0]))
    m.el.style.transform = `translate(${(x - lw / 2).toFixed(1)}px, ${(Math.max(taille * .3 + 16, p[1] - taille)).toFixed(1)}px) rotate(${m.penche}deg) scale(${(entree * 1.25 - .25 * Math.max(0, Math.min(1, (m.t - .09) / .08))).toFixed(3)}, ${sortie.toFixed(3)})`
  }
}
