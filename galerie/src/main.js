import { creerPassage } from './passage.js'
import { creerSons } from './sons.js'

const $ = i => document.getElementById(i), racine = document.documentElement, galerie = $('galerie'), scene = $('scene'), envol = $('envol')
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, doigt = matchMedia('(pointer: coarse)').matches
const garder = (k, v) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }, relire = k => { try { return localStorage.getItem(k) } catch { return null } }
const cadre = (x, a, b) => Math.max(a, Math.min(b, x)), entre = (a, b, t) => a + (b - a) * t, part = (t, a, b) => cadre((t - a) / (b - a), 0, 1), doux = t => t * t * (3 - 2 * t)

// ---- les estampes, lues dans la page
const E = [...scene.querySelectorAll('.estampe')].map((el, i) => {
  const q = s => el.querySelector(s), nom = document.createElement('span'); nom.className = 'nom'; nom.setAttribute('aria-hidden', 'true'); nom.innerHTML = '<span></span>'
  const titre = q('b').textContent; nom.firstChild.textContent = titre; scene.append(nom)
  return { i, el, nom, titre, id: el.dataset.id, pose: +el.dataset.pose, phrase: q('.phrase').textContent, technique: q('.technique').textContent, b: q('b'), image: q('.image'), img: q('img'), voile: q('.voile'), video: null, leve: 0, cache: null, bas: null, grande: i === 0 }
})
const N = E.length, borne = x => cadre(x, 0, N - 1), indice = id => E.findIndex(e => e.id === id)
const vues = new Set(JSON.parse(relire('galerie-vues') ?? '[]')), marquer = () => E.forEach(e => { e.el.classList.toggle('vue', vues.has(e.id)); e.nom.classList.toggle('vue', vues.has(e.id)) }); marquer()

const sons = creerSons(), passage = creerPassage($('oeuvre'), () => sortir())
let phase = 'bac' // bac, entre, dedans, sort
let cible = 0, pos = 0, vit = 0, planche = false, g = 0, ne = calme ? 1 : 0, defil = 0, dvu = 0, elan = 0, survol = -1, devant = -1, appui = 0, appuiVu = 0, touche = false, signe = 0, coup = null
let W, H, P, T, LB, vw, vh, haut, place, ecart1, K, G = { s: 0 }

// ---- mesures
function mesurer() {
  vw = innerWidth; vh = innerHeight; const m = cadre(vw * .024, 16, 36), s = racine.style, bas = vh < 520
  P = cadre(vh * .02, 10, 20); T = bas ? 32 : 42; s.setProperty('--p', P + 'px'); s.setProperty('--t', T + 'px')
  // le bord du bac prend la hauteur de la plus longue phrase, mesurée sur la largeur la plus probable
  const large = l => { s.setProperty('--lc', l + 'px'); let h = 0; const p = $('phrase'), t = p.textContent; for (const e of E) { p.textContent = e.phrase; h = Math.max(h, $('cartel').offsetHeight) } p.textContent = t; return h + (bas ? 12 : 20) }
  // écran large : l'image entière ; écran étroit : elle est recadrée plus haute, pour rester grande
  let IH; const taille = l => { const libre = vh - l - (bas ? 44 : 66), pl = cadre(libre * .2, 22, 130), h = libre - pl - T - P, iw = Math.min(vw - 2 * m - 2 * P, h * 1.6, 1280); IH = Math.max(iw / 1.6, Math.min(h, iw / .9)); return iw + 2 * P }
  W = taille(vh * .13); LB = large(Math.max(W, Math.min(vw - 2 * m, 640))); W = Math.max(180, taille(LB)); LB = large(Math.max(W, Math.min(vw - 2 * m, 640)))
  H = IH + T + P; LB += Math.max(0, vh - LB - H - vh * .3 - 80) * .4 // écran en hauteur : le bac remonte vers le milieu
  haut = vh - LB + 2 - H; place = Math.max(18, Math.min(haut - (bas ? 46 : 68), vh * .3))
  ecart1 = cadre(place / Math.max(1, N - 1), T + 4, T + 16); K = Math.max(1, place / ecart1)
  s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px'); s.setProperty('--l', LB + 'px')
  // la planche : le plus grand format pour lequel tout tient à l'écran, sinon elle défile
  const ax = vw - 2 * m, y0 = bas ? 58 : 96, ay = vh - y0 - 24, mini = Math.min(150, (ax - 22) / 2); G = { s: 0 }
  for (let c = N > 2 && vw < 700 ? 2 : 1; c <= N; c++) { const l = Math.ceil(N / c), e = Math.min((ax - (c - 1) * 22) / c / W, (ay - l * 34 - (l - 1) * 6) / l / H, .5); if (e > G.s) G = { s: e, c, l } }
  if (W * G.s < mini - 1) { const c = Math.max(2, Math.floor((ax + 22) / (mini + 22))); G = { s: (ax - (c - 1) * 22) / c / W, c, l: Math.ceil(N / c) } }
  G.pw = W * G.s + 22; G.ph = H * G.s + 40; G.x0 = (vw - (G.pw * G.c - 22)) / 2; G.y0 = y0 + Math.max(0, (ay - G.ph * G.l) / 2); G.max = Math.max(0, G.ph * G.l - ay)
  defil = Math.min(defil, G.max); s.setProperty('--n', W * G.s + 14 + 'px'); eveil()
}

// ---- feuilleter
const rang = () => Math.round(borne(cible))
function aller(k, bruit = true) {
  if (phase !== 'bac') return
  const de = rang(); if (k < 0 || k > N - 1) { vit += k < 0 ? -2.4 : 2.4; if (bruit) sons.butee(); if (k < 0 && !touche) hocher(); return eveil() }
  cible = k; if (k !== de) { if (bruit) sons.bascule(k - de); touche = true } eveil()
}
function hocher() { if (!calme) { signe = 1; setTimeout(() => { signe = 0; eveil() }, 260); eveil() } } // l'estampe de devant s'incline d'elle-même : c'est ça, le geste
let essais = 0; const invite = setInterval(() => { if (touche || essais > 3) return clearInterval(invite); if (phase === 'bac' && !planche && !coup && !document.hidden) { essais++; hocher() } }, 5200)

function etaler(oui) {
  if (planche === oui || phase !== 'bac') return
  planche = oui; elan = 0; cible = rang(); if (oui) defil = dvu = cadre((rang() / G.c | 0) * G.ph - vh * .45, 0, G.max)
  galerie.classList.toggle('planche', oui); $('tout').textContent = oui ? 'Le bac' : 'Tout voir'; sons.etale(N); tabuler(); eveil()
}
$('tout').onclick = () => etaler(!planche)
// au clavier : dans le bac, seule l'estampe de devant se prend ; sur la planche, toutes
function tabuler() { E.forEach(e => { e.el.tabIndex = planche || e.i === devant ? 0 : -1 }) }

let cumul = 0, dernier = 0, pas = 0, D = []
addEventListener('wheel', e => {
  if (e.ctrlKey || phase !== 'bac') return
  const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 30 : 1), t = e.timeStamp
  if (planche) { elan = 0; defil = cadre(defil + d, 0, G.max); return eveil() }
  if (t - dernier > 180) { cumul = 0; D = [] } dernier = t; D.push(Math.abs(d)); if (D.length > 5) D.shift()
  // un pavé tactile continue sur son élan après le geste : ces restes ne tournent pas d'estampe
  if (D.length === 5 && D[4] < D[0] && D.every((x, i) => !i || x <= D[i - 1])) { cumul = 0; return }
  cumul += cadre(d, -100, 100); if (Math.abs(cumul) >= 60 && t - pas > 120) { aller(rang() + Math.sign(cumul)); cumul = 0; pas = t }
}, { passive: true })

addEventListener('keydown', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
  if (phase !== 'bac') { if (e.key === 'Escape') sortir(); return }
  if (e.key === 'Escape' && planche) { etaler(false); return poser() }
  if (planche) { const k = E.findIndex(x => x.el === document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: G.c, ArrowUp: -G.c }[e.key]; if (d) { e.preventDefault(); const n = k < 0 ? rang() : k + d; if (E[n]) E[n].el.focus({ preventScroll: true }) } return }
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key], bout = { Home: 0, End: N - 1 }[e.key], sur = document.activeElement, dansBac = sur?.classList.contains('estampe')
  if (e.key === ' ' && (sur === document.body || dansBac)) { e.preventDefault(); aller(rang() + (e.shiftKey ? -1 : 1)) }
  else if (d || bout !== undefined) { e.preventDefault(); aller(bout ?? rang() + d); if (dansBac) poser() }
  else if (e.key === 'Enter' && sur === document.body) entrer(rang())
})
function poser() { const e = E[rang()]; e.el.tabIndex = 0; e.el.focus({ preventScroll: true }) }
scene.addEventListener('focusin', e => { const k = E.findIndex(x => x.el === e.target); if (k < 0) return
  if (planche) { const y = (k / G.c | 0) * G.ph; defil = cadre(defil, y + G.ph - (vh - G.y0 - 24), y); defil = cadre(defil, 0, G.max) } eveil() })
addEventListener('scroll', () => { scrollTo(0, 0); scene.scrollTop = scene.scrollLeft = 0 }, true)

// tirer l'estampe vers soi, ou balayer de côté
scene.addEventListener('dragstart', e => e.preventDefault())
scene.addEventListener('pointerdown', e => {
  if (e.button || phase !== 'bac') return
  coup = { x: e.clientX, y: e.clientY, c: rang(), d: defil, t: e.timeStamp, v: 0, bouge: false, py: e.clientY }; elan = 0
  const k = E.findIndex(x => x.el === e.target.closest('.estampe')); if (k === rang() && !planche) appui = 1; eveil()
})
addEventListener('pointermove', e => {
  if (!coup) { const k = e.pointerType === 'mouse' && phase === 'bac' ? E.findIndex(x => x.el === e.target.closest?.('.estampe')) : -1; if (k !== survol) { survol = k; if (k >= 0 && k !== rang()) sons.effleure(); eveil() } return }
  const dx = e.clientX - coup.x, dy = e.clientY - coup.y; if (Math.hypot(dx, dy) > 7) coup.bouge = true; if (!coup.bouge) return
  appui = 0
  if (planche) { const dt = Math.max(1, e.timeStamp - coup.t); coup.v = entre(coup.v, (e.clientY - coup.py) / dt * 1000, .5); coup.t = e.timeStamp; coup.py = e.clientY; defil = dvu = cadre(coup.d - dy, 0, G.max) }
  else { const a = Math.abs(dy) >= Math.abs(dx) ? dy / (H * .5) : -dx / (W * .5); cible = cadre(coup.c + a, -.12, N - 1 + .12) }
  eveil()
})
let mange = false
function lacher(e) {
  if (!coup) return; const c = coup; coup = null; appui = 0; mange = c.bouge; setTimeout(() => { mange = false }, 0); eveil(); if (!c.bouge) return
  if (planche) { elan = e.timeStamp - c.t < 60 ? -c.v : 0; return }
  const k = cible > c.c + .16 ? Math.max(c.c + 1, Math.round(cible)) : cible < c.c - .16 ? Math.min(c.c - 1, Math.round(cible)) : c.c
  cible = c.c; k !== c.c ? aller(k) : 0
}
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher)
scene.addEventListener('click', e => {
  const k = E.findIndex(x => x.el === e.target.closest('.estampe')); if (mange) return e.preventDefault(); if (k < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault(); if (phase !== 'bac') return
  if (planche) { cible = pos = k; vit = 0; touche = true; etaler(false); if (!e.detail) poser() } else if (k === rang()) entrer(k); else aller(k)
})
$('entrer').addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); entrer(rang()) })

// ---- les films : seule l'estampe de devant bouge
function grande(e) { if (e.grande) return; e.grande = true; const im = new Image(); im.onload = () => { e.img.src = im.src }; im.src = `./films/${e.id}.jpg` }
function filmer() {
  const joue = phase === 'bac' && !document.hidden && !calme ? planche ? survol : g === 0 ? rang() : -1 : -1
  for (const e of E) {
    const a = Math.abs(e.i - rang())
    if (a <= 2 || (planche && W * G.s * devicePixelRatio > 520)) grande(e)
    if (e.i === joue) {
      if (!e.video) { const v = e.video = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `./films/${e.id}.mp4#t=${e.pose}`; v.addEventListener('playing', () => v.classList.add('joue')); e.image.append(v) }
      if (e.video.paused) e.video.play().catch(() => {})
    } else if (e.video) { if (!e.video.paused) e.video.pause(); if (a > 2) { e.video.removeAttribute('src'); e.video.load(); e.video.remove(); e.video = null } }
  }
}
document.addEventListener('visibilitychange', () => { eveil() })

// ---- entrer dans un site, en revenir
let vol = null, jeton = 0
function decoller(e) {
  const b = document.createElement('div'), c = document.createElement('canvas'); c.width = 1280; c.height = 800
  const x = c.getContext('2d'), v = e.video?.classList.contains('joue') ? e.video : null; try { x.drawImage(v ?? e.img, 0, 0, 1280, 800) } catch { /* image absente */ } b.append(c)
  const k = Math.max(vw / 1.6, vh), w = k * 1.6; Object.assign(b.style, { width: w + 'px', height: k + 'px', left: (vw - w) / 2 + 'px', top: (vh - k) / 2 + 'px' })
  // le film reprend là où l'estampe l'a laissé, pendant que le site se charge
  let f = null; if (!calme) { f = document.createElement('video'); f.muted = f.loop = f.playsInline = true; f.style.opacity = 0; f.src = `./films/${e.id}.mp4#t=${v?.currentTime ?? e.pose}`; f.addEventListener('playing', () => { f.style.opacity = 1 }, { once: true }); f.play().catch(() => {}); b.append(f) }
  envol.replaceChildren(b); return { e, b, f, x }
}
function depuis(vol) { // l'image pleine page, ramenée et recadrée sur celle de l'estampe
  const r = vol.e.image.getBoundingClientRect(), [l, t, w, h] = ['left', 'top', 'width', 'height'].map(c => parseFloat(vol.b.style[c])), s = Math.max(r.width / w, r.height / h)
  return { transform: `translate(${r.left + r.width / 2 - l - w * s / 2}px,${r.top + r.height / 2 - t - h * s / 2}px) scale(${s})`, clipPath: `inset(${Math.max(0, (h - r.height / s) / 2)}px ${Math.max(0, (w - r.width / s) / 2)}px)` }
}
const PLEIN = { transform: 'none', clipPath: 'inset(0px 0px)' }
async function entrer(k, { direct = false } = {}) {
  if (phase !== 'bac' || planche) return
  const e = E[k], j = ++jeton; phase = 'entre'; cible = k; survol = -1; touche = true; if (direct) { pos = k; ne = 1; dessiner(0) }
  if (location.hash !== '#' + e.id) history.pushState({ bac: true }, '', '#' + e.id)
  document.title = `${e.titre} · Derrière la toile`
  const pret = passage.preparer(e.id, e.titre); vol = decoller(e); if (!direct) sons.envol(); eveil()
  if (!calme && !direct) await vol.b.animate([depuis(vol), PLEIN], { duration: 850, easing: 'cubic-bezier(.65,0,.12,1)' }).finished.catch(() => {})
  if (j !== jeton) return; $('retour').hidden = false
  await pret; if (j !== jeton) return
  $('oeuvre').classList.add('la'); passage.entrer(); phase = 'dedans'; vues.add(e.id); garder('galerie-vues', JSON.stringify([...vues])); marquer()
  setTimeout(() => { if (j === jeton) { racine.classList.add('dedans'); envol.style.visibility = 'hidden'; vol?.f?.pause() } }, 550)
}
function sortir() { if (phase !== 'entre' && phase !== 'dedans') return; if (history.state?.bac) history.back(); else { history.replaceState(null, '', location.pathname + location.search); refermer() } }
async function refermer() {
  if (phase !== 'entre' && phase !== 'dedans') return
  const j = ++jeton, v = vol; phase = 'sort'; racine.classList.remove('dedans'); envol.style.visibility = ''; $('retour').hidden = true; $('oeuvre').classList.remove('la'); document.title = 'Derrière la toile'; sons.retour()
  mesurer(); dessiner(0); const st = getComputedStyle(v.b), la = { transform: st.transform, clipPath: st.clipPath === 'none' ? PLEIN.clipPath : st.clipPath }; v.b.getAnimations().forEach(a => a.cancel())
  if (!calme) await v.b.animate([la, depuis(v)], { duration: 700, delay: 120, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'both' }).finished.catch(() => {})
  if (j !== jeton) return; passage.vider(); envol.replaceChildren(); vol = null; phase = 'bac'; poser(); eveil()
  const k = indice(location.hash.slice(1)); if (k >= 0) entrer(k) // on est reparti en avant pendant le retour
}
$('retour').onclick = sortir
addEventListener('popstate', () => { const k = indice(location.hash.slice(1)); if (k < 0) refermer(); else if (phase === 'bac') { if (planche) etaler(false); entrer(k, { direct: true }) } })

// ---- le son : allumé dès le premier geste qui l'autorise, sauf si on l'a coupé une autre fois
let muet = relire('galerie-son') === 'non', reveille = false
const dire = () => { const oui = reveille && !muet; $('son').textContent = oui ? 'Couper le son' : 'Activer le son' }
async function reveiller() { if (reveille) return; reveille = true; sons.couper(muet); try { await sons.reveiller() } catch { reveille = false } dire() }
addEventListener('pointerdown', e => { if (!e.target.closest?.('#son')) reveiller() }, true); addEventListener('pointerup', e => { if (!e.target.closest?.('#son')) reveiller() }, true); addEventListener('keydown', e => { if (e.target !== $('son')) reveiller() }, true)
$('son').onclick = async () => { muet = reveille ? !muet : false; garder('galerie-son', muet ? 'non' : 'oui'); await reveiller(); sons.couper(muet); dire(); if (!muet) sons.bascule(1) }

// ---- dessiner : la boucle ne tourne que lorsque quelque chose bouge
let tourne = false, avant = 0
function eveil() { if (!tourne) { tourne = true; avant = performance.now(); requestAnimationFrame(image) } }
function image(t) { const dt = cadre((t - avant) / 1000, 0, .034); avant = t; if (dessiner(dt)) requestAnimationFrame(image); else tourne = false }
const hauteur = a => N - 1 <= K + .5 ? a * ecart1 * Math.min(1, place / (ecart1 * Math.max(1, N - 1))) : place * (1 - Math.exp(-a / K)), ecart = a => a < 1 ? 99 : hauteur(a) - hauteur(a - 1)
function dessiner(dt) {
  if (calme) { pos = cible; vit = 0; g = +planche; dvu = defil; appuiVu = 0 } else {
    const but = cible + signe * .2
    for (let k = 0; k < 4; k++) { vit += ((but - pos) * 130 - vit * 20.500) * dt / 4; pos += vit * dt / 4; appuiVu += (appui - appuiVu) * (1 - Math.exp(-30 * dt / 4)) }
    g = cadre(g + (planche ? dt : -dt) / .95, 0, 1); ne = Math.min(1, ne + dt / 1.3)
    if (elan) { defil = cadre(defil + elan * dt, 0, G.max); elan *= Math.exp(-3.2 * dt); if (Math.abs(elan) < 12) elan = 0 }
    dvu += (defil - dvu) * (1 - Math.exp(-18 * dt))
  }
  let bouge = Math.abs(cible - pos) > .0004 || Math.abs(vit) > .002 || g !== +planche || ne < 1 || elan || Math.abs(defil - dvu) > .2 || Math.abs(appui - appuiVu) > .005 || signe
  const r = rang(), pmax = Math.max(1, hauteur(Math.max(1, N - 1)))
  for (const e of E) {
    const i = e.i, d = i - pos, a = Math.max(0, d), f = cadre(-d, 0, 1), monte = hauteur(a), prof = Math.min(1, monte / pmax), rg = i / N
    const but = !planche && i === survol && i !== r && !coup ? 1 : 0; if (e.leve !== but) { e.leve = calme ? but : e.leve + (but - e.leve) * (1 - Math.exp(-16 * dt)); if (Math.abs(e.leve - but) < .01) e.leve = but; else bouge = true }
    const q = doux(planche ? part(g, .3 * rg, .3 * rg + .7) : part(g, .3 * (1 - rg), .3 * (1 - rg) + .7)), n = 1 - (1 - part(ne, .35 * (1 - rg), .35 * (1 - rg) + .65)) ** 3
    let s = 1 - .13 * prof, x = (vw - W) / 2, y = haut - monte - H * (1 - s) - e.leve * 9 + (1 - n) * (H + 80) + f * f * vh * .12, ang = -f * 96 - (i === r ? appuiVu * 3.500 : 0), o = 1 - part(f, .8, 1)
    const cx = G.x0 + (i % G.c) * G.pw, cy = G.y0 + (i / G.c | 0) * G.ph - dvu
    if (q > 0) { x = entre(x, cx + W * G.s / 2 - W / 2, q); y = entre(y, cy + H * G.s - H, q); s = entre(s, G.s, q); ang *= 1 - q; o = entre(o, 1, Math.min(1, q * 3)) }
    const cache = o < .01 || (q === 0 && a > 1 && ecart(a) < .25) || (q === 1 && (cy > vh || cy + G.ph < 0))
    if (cache !== e.cache) { e.cache = cache; e.el.style.visibility = cache ? 'hidden' : 'visible' }
    if (!cache) {
      e.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)}) rotateX(${ang.toFixed(2)}deg)`; e.el.style.opacity = o; e.el.style.zIndex = f > 0 && q < .5 ? N + 1 + i : N - i
      const bas = a > 0 && a < 1.3 ? Math.round((monte + H * (1 - s) + 9) * (1 - q)) + 2 : 0; if (bas !== e.bas) { e.bas = bas; e.el.style.setProperty('--b', bas + 'px') } // le bas plonge dans le bac pendant qu'elle avance
      e.voile.style.opacity = Math.max(prof * .5 * (1 - q) * (1 - e.leve * .6), Math.sin(f * Math.PI) * .25).toFixed(3); e.el.style.setProperty('--o', entre(.13, .02, prof * (1 - q)).toFixed(3))
      const lu = Math.max(0, 1 - part(q, 0, .3) - (1 - part(ecart(a), T * .6, T * .8))); e.b.style.opacity = lu; e.el.style.setProperty('--pa', lu)
    }
    e.nom.style.opacity = part(q, .75, 1); if (q > .7) e.nom.style.transform = `translate(${cx.toFixed(1)}px,${(cy + H * G.s + 6).toFixed(1)}px)`
  }
  if (r !== devant) { const premier = devant < 0; devant = r; const e = E[r]; $('phrase').textContent = e.phrase; $('entrer').href = e.el.href; $('entrer').setAttribute('aria-label', `Entrer dans ${e.titre}`); $('rang').textContent = `${r + 1} sur ${N}`; tabuler(); if (!premier) $('annonce').textContent = `${e.titre}. ${e.phrase} ${r + 1} sur ${N}.` }
  const detail = touche ? E[r].technique : doigt ? "Tire l'image vers toi pour voir la suivante." : 'Molette ou flèches pour feuilleter, clic pour entrer.'; if ($('detail').textContent !== detail) $('detail').textContent = detail
  $('bord').style.transform = `translateY(${doux(part(g, 0, .5)) * (LB + 30)}px)`; $('bord').style.visibility = g > .6 ? 'hidden' : ''; $('cartel').style.opacity = Math.max(0, 1 - Math.abs(pos - r) * 2.2)
  filmer(); return bouge
}

addEventListener('resize', () => { mesurer(); if (vol && phase !== 'sort') { const k = Math.max(vw / 1.6, vh), w = k * 1.6; Object.assign(vol.b.style, { width: w + 'px', height: k + 'px', left: (vw - w) / 2 + 'px', top: (vh - k) / 2 + 'px' }) } })
const lance = () => { mesurer(); racine.classList.add('pret'); const k = indice(location.hash.slice(1)); if (k >= 0) entrer(k, { direct: true }); else eveil() }
Promise.race([document.fonts.load("500 16px 'Instrument Sans'").then(() => document.fonts.load("16px 'Instrument Sans'")), new Promise(ok => setTimeout(ok, 800))]).then(lance, lance)
