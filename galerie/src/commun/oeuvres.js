import { mesurer } from './lettres.js'
// Les œuvres, lues dans la page.
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, doigt = matchMedia('(pointer: coarse)').matches
export const cadre = (x, a, b) => Math.max(a, Math.min(b, x)), entre = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t)
export const garder = (k, v) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }, relire = k => { try { return localStorage.getItem(k) } catch { return null } }
export const E = [...document.querySelectorAll('.oeuvre')].map((el, i) => {
  const q = s => el.querySelector(s), vue = q('.vue'), plan = document.createElement('span'), img = q('img'); plan.className = 'plan'; plan.append(img); vue.append(plan)
  return { i, el, id: el.dataset.id, titre: q('.mot').getAttribute('aria-label'), phrase: q('.phrase').textContent, technique: q('.technique').textContent, fond: el.dataset.fond, encre: el.dataset.encre, pose: +el.dataset.pose, cadrage: +el.dataset.cadrage / 100,
    largeurs: el.dataset.largeurs ? el.dataset.largeurs.split(',').map(Number) : [100, 100], mot: q('.mot'), vue, plan, img, video: null, grande: i === 0 }
})
export const N = E.length, indice = id => E.findIndex(e => e.id === id)
// Les écritures se chargent avant la mesure ; une fonte absente n'empêche pas la galerie de s'ouvrir.
export async function pretes() {
  const tout = Promise.all([...E.map(e => { const c = getComputedStyle(e.mot); return document.fonts.load(`${c.fontStyle} ${c.fontWeight} 80px ${c.fontFamily}`, e.mot.textContent) }), document.fonts.load("450 16px 'Roboto Flex Variable'")])
  await Promise.race([tout.catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]); for (const e of E) e.mesure = mesurer(e)
  // une écriture arrivée en retard : tout est remesuré
  document.fonts.addEventListener('loadingdone', () => { for (const e of E) { e.mesure = mesurer(e); e.st = null } dispatchEvent(new Event('lettres')) })
}
// Place l'image entière derrière sa fenêtre : elle la couvre, cadrée à la hauteur voulue.
export function cadrer(e, w, h, zoom = 1, cx = .5, cy = e.cadrage, dx = 0, dy = 0) {
  const W = Math.max(w, h * 1.6) * zoom, H = W / 1.6, x = cadre(w / 2 - W * cx + dx, w - W, 0), y = cadre(h / 2 - H * cy + dy, h - H, 0)
  Object.assign(e.plan.style, { width: W + 'px', height: H + 'px', transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` })
}
