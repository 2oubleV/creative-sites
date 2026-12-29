import { calme, garder, relire, indice, E } from './oeuvres.js'
import { creerPassage } from './passage.js'
// Entrer dans un site et en revenir : l'image quitte la galerie, remplit l'écran, et le vrai site apparaît dessous.
const $ = i => document.getElementById(i), racine = document.documentElement, envol = $('envol'), PLEIN = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' }
export const vues = new Set(JSON.parse(relire('galerie-vues') ?? '[]'))
// options : montrer(e) place la galerie sur une œuvre sans animation, change() prévient d'une nouvelle phase, sons
export function creerEntree({ montrer, change, sons }) {
  const nom = document.title, passage = creerPassage($('oeuvre'), () => X.sortir()); let vol = null, jeton = 0
  const taille = b => { const k = Math.max(innerWidth / 1.6, innerHeight), w = k * 1.6; Object.assign(b.style, { width: w + 'px', height: k + 'px', left: (innerWidth - w) / 2 + 'px', top: (innerHeight - k) / 2 + 'px' }) }
  function decoller(e) {
    const b = document.createElement('div'), c = document.createElement('canvas'); c.width = 1280; c.height = 800; b.append(c); taille(b)
    const v = e.video?.classList.contains('joue') ? e.video : null; try { c.getContext('2d').drawImage(v ?? e.img, 0, 0, 1280, 800) } catch { /* image absente */ }
    // le film reprend là où la galerie l'a laissé, pendant que le site se charge
    let f = null; if (!calme) { f = document.createElement('video'); f.muted = f.loop = f.playsInline = true; f.style.opacity = 0; f.src = `./films/${e.id}.mp4#t=${v?.currentTime ?? e.pose}`; f.addEventListener('playing', () => { f.style.opacity = 1 }, { once: true }); f.play().catch(() => {}); b.append(f) }
    envol.replaceChildren(b); return { e, b, f }
  }
  // l'image pleine page, ramenée sur celle de la galerie et recadrée par sa fenêtre
  function depuis({ e, b }, plan = e.plan, vue = e.vue) {
    const r = plan.getBoundingClientRect(), v = vue.getBoundingClientRect(), [l, t, w, h] = ['left', 'top', 'width', 'height'].map(c => parseFloat(b.style[c])), s = r.width / w || 1
    const d = (a, m) => Math.max(0, Math.min(m, a / s)).toFixed(1) + 'px'
    return { transform: `translate(${r.left - l}px,${r.top - t}px) scale(${s})`, clipPath: `inset(${d(v.top - r.top, h)} ${d(r.right - v.right, w)} ${d(r.bottom - v.bottom, h)} ${d(v.left - r.left, w)})` }
  }
  const X = {
    phase: 'galerie', // galerie, entre, dedans, sort
    async entrer(k, { direct = false, plan, vue } = {}) {
      if (X.phase !== 'galerie') return
      const e = E[k], j = ++jeton; X.phase = 'entre'; if (direct) montrer(e)
      if (location.hash !== '#' + e.id) history.pushState({ galerie: true }, '', '#' + e.id)
      document.title = `${e.titre} · ${nom}`; const pret = passage.preparer(e.id, e.titre); vol = decoller(e); change(); if (!direct) sons.envol()
      if (!calme && !direct) await vol.b.animate([depuis(vol, plan, vue), PLEIN], { duration: 800, easing: 'cubic-bezier(.65,0,.12,1)' }).finished.catch(() => {})
      if (j !== jeton) return; $('retour').hidden = false
      await pret; if (j !== jeton) return
      $('oeuvre').classList.add('la'); passage.entrer(); X.phase = 'dedans'; vues.add(e.id); garder('galerie-vues', JSON.stringify([...vues])); change()
      setTimeout(() => { if (j === jeton) { racine.classList.add('dedans'); envol.style.visibility = 'hidden'; vol?.f?.pause() } }, 550)
    },
    sortir() { if (X.phase !== 'entre' && X.phase !== 'dedans') return; if (history.state?.galerie) history.back(); else { history.replaceState(null, '', location.pathname + location.search); refermer() } },
  }
  async function refermer() {
    if (X.phase !== 'entre' && X.phase !== 'dedans') return
    const j = ++jeton, v = vol; X.phase = 'sort'; racine.classList.remove('dedans'); envol.style.visibility = ''; $('retour').hidden = true; $('oeuvre').classList.remove('la'); document.title = nom; sons.retour()
    montrer(v.e); const st = getComputedStyle(v.b), la = { transform: st.transform, clipPath: st.clipPath === 'none' ? PLEIN.clipPath : st.clipPath }; v.b.getAnimations().forEach(a => a.cancel())
    if (!calme) await v.b.animate([la, depuis(v)], { duration: 700, delay: 120, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'both' }).finished.catch(() => {})
    if (j !== jeton) return; passage.vider(); envol.replaceChildren(); vol = null; X.phase = 'galerie'; change(); v.e.el.focus({ preventScroll: true })
    const k = indice(location.hash.slice(1)); if (k >= 0) X.entrer(k) // on est reparti en avant pendant le retour
  }
  $('retour').onclick = X.sortir
  addEventListener('popstate', () => { const k = indice(location.hash.slice(1)); if (k < 0) refermer(); else if (X.phase === 'galerie') X.entrer(k, { direct: true }) })
  addEventListener('resize', () => { if (vol && X.phase !== 'sort') taille(vol.b) })
  addEventListener('keydown', e => { if (e.key === 'Escape' && X.phase !== 'galerie') X.sortir() })
  return X
}
