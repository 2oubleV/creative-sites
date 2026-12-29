import { E, calme } from './oeuvres.js'
// Un seul film tourne à la fois. Les voisins gardent le leur en pause, les autres le rendent.
export function grande(e) { if (e.grande) return; e.grande = true; const im = new Image(); im.src = `./films/${e.id}.jpg`; im.decode().then(() => { e.img.src = im.src; dispatchEvent(new Event('image')) }, () => {}) }
let actuel = null
export function jouer(e, proches = []) {
  if (calme || document.hidden) e = null
  if (e) grande(e); for (const p of proches) grande(p)
  if (e === actuel && (!e || (!e.video?.paused && e.video?.parentNode === e.plan))) return
  actuel = e
  for (const o of E) {
    if (o === e) {
      if (!o.video) { const v = o.video = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `./films/${o.id}.mp4#t=${o.pose}`; v.addEventListener('playing', () => v.classList.add('joue')); o.plan.append(v) }
      if (o.video.parentNode !== o.plan) o.plan.append(o.video) // l'image a changé de place
      o.video.play().catch(() => {})
    } else if (o.video) { o.video.pause(); if (!proches.includes(o)) { o.video.removeAttribute('src'); o.video.load(); o.video.remove(); o.video = null } }
  }
}
