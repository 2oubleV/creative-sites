import { E, N, calme, cadre, entre, cadrer, pretes, indice } from './commun/oeuvres.js'
import { remplir } from './commun/lettres.js'
import { jouer, grande } from './commun/films.js'
import { creerEntree, vues } from './commun/entree.js'
import { creerBouton } from './commun/son.js'
import { creerSons } from './sons.js'
import { LARGE, HAUT, DETAILS } from './accrochage.js'

const $ = i => document.getElementById(i), mur = $('mur'), galerie = $('galerie'), sons = creerSons(), mod = (a, n) => ((a % n) + n) % n
let W, H, u, A, CL, CH, tout = false, ecart = 1
// la caméra : le point du mur au centre de l'écran, et la distance ; elle vise toujours une œuvre
const cam = { x: 0, y: 0, vx: 0, vy: 0, s: calme ? 1 : .42, vs: 0 }, cible = { a: 0, b: 0 }
let libre = false, tenue = null, vite = 0, touche = false, actif = null, survol = null

// ---- le mur : une grille en quinconce, sans fin, où deux voisins ne montrent jamais le même site (dès cinq sites)
const PAS = Math.max(1, Math.min(N - 2, Math.max(2, Math.round(N * .38))))
const quel = (a, b) => mod(a + b * PAS, N), centre = (a, b) => [(a + (mod(b, 2) ? .5 : 0)) * CL, b * CH]
function proche(x, y) { let m = Infinity, r; const b0 = Math.round(y / CH); for (let b = b0 - 1; b <= b0 + 1; b++) { const a = Math.round(x / CL - (mod(b, 2) ? .5 : 0)), [X, Y] = centre(a, b), d = (X - x) ** 2 + (Y - y) ** 2; if (d < m) { m = d; r = { a, b, d } } } return r }

const G = new Map(), reserve = Array.from({ length: N }, () => []) // les groupes accrochés, et ceux qu'on a décrochés
function creer(i) {
  const e = E[i], P = A.plans[i % A.plans.length], el = document.createElement('div'), g = { i, e, el, cadres: [] }; el.className = 'groupe'
  const cadreDe = ([x, y, w, h], [cx, cy, z], fond) => {
    const vue = document.createElement('div'), plan = document.createElement('div'), img = new Image(); vue.className = 'vue'; plan.className = 'plan'; img.alt = ''; img.draggable = false; img.src = e.img.src; plan.append(img); vue.append(plan)
    const c = { vue, plan, img, cadrage: cy, cx, z, x: x * u, y: y * u, w: w * u, h: h * u, fond }; Object.assign(vue.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' })
    if (fond) { c.toile = document.createElement('canvas'); const k = Math.min(devicePixelRatio, 700 / c.w); c.toile.width = c.w * k; c.toile.height = c.h * k; vue.append(c.toile) }
    el.append(vue); g.cadres.push(c)
  }
  cadreDe(P.film, [.5, P.film[2] / P.film[3] > 1.5 ? .5 : e.cadrage, 1.04], 0); if (P.detail) cadreDe(P.detail, DETAILS[i % DETAILS.length], .5)
  const mot = document.createElement('b'), [x, y, w, h] = P.titre.map(v => v * u), m = e.mesure, boite = document.createElement('div'); mot.className = 'mot'; mot.style.cssText = e.el.style.cssText; mot.textContent = e.texte
  // le titre garde ses proportions : au plus la largeur prévue, au plus la hauteur prévue
  const r = m.T[m.T.length >> 1][0] / (m.haut + m.bas), th = Math.min(h, w / r), tw = Math.min(w, th * r * 1.25), t = { mot, mesure: m }
  if (P.debout) { boite.className = 'debout'; Object.assign(boite.style, { left: x + h - th + 'px', top: y + w + 'px' }); remplir(t, 0, 0, tw, th) } else remplir(t, x, P.bas ? y + h - th : y, tw, th)
  boite.append(mot); el.append(boite)
  const tx = document.createElement('div'); tx.className = 'texte'; tx.innerHTML = '<b></b><span></span>'; tx.firstChild.textContent = e.phrase; tx.lastChild.textContent = e.technique; Object.assign(tx.style, { left: P.texte[0] * u + 'px', top: P.texte[1] * u + 'px', width: P.texte[2] * u + 'px' }); el.append(tx); g.texte = tx.lastChild
  el.onclick = ev => { if (mange) return; const c = g.cadres.find(c => c.vue.contains(ev.target)); if (c) toucher(g, c) }
  return g
}
function accrocher() {
  const s = Math.min(cam.s, 1), dx = W / 2 / s + CL * .55, dy = H / 2 / s + CH * .55, garde = new Set()
  for (let b = Math.floor((cam.y - dy) / CH); b <= Math.ceil((cam.y + dy) / CH); b++) for (let a = Math.floor((cam.x - dx) / CL) - 1; a <= Math.ceil((cam.x + dx) / CL); a++) {
    const [X, Y] = centre(a, b); if (Math.abs(X - cam.x) > dx || Math.abs(Y - cam.y) > dy) continue
    const k = a + ',' + b; garde.add(k); if (G.has(k)) continue
    const i = quel(a, b), g = reserve[i].pop() ?? creer(i); Object.assign(g, { a, b, X, Y }); g.el.style.display = ''; if (!g.el.parentNode) mur.append(g.el); if (vues.has(g.e.id)) g.texte.textContent = g.e.technique + '. Déjà visité'; G.set(k, g)
  }
  for (const [k, g] of G) if (!garde.has(k)) { G.delete(k); reserve[g.i].push(g); g.el.style.display = 'none' }
}
function mesurer() {
  if (!E[0]?.mesure) return
  const la = u ? { x: cam.x / CL, y: cam.y / CH } : { x: 0, y: 0 }; W = innerWidth; H = innerHeight; A = W / H < .85 ? HAUT : LARGE
  u = A === HAUT ? Math.min(W / 8.9, H / 12.4) : Math.max(46, Math.min(W / 17.4, H / 10.2)); CL = A.l * u; CH = A.h * u; cam.x = la.x * CL; cam.y = la.y * CH
  ecart = cadre(Math.sqrt(W * H / (CL * CH * N * 1.15)), (W < 700 ? 165 : 250) / CL, .5); galerie.style.setProperty('--u', u + 'px')
  for (const g of [...G.values(), ...reserve.flat()]) g.el.remove(); G.clear(); reserve.forEach(r => { r.length = 0 }); actif = null; survol = null; eveil()
}

// ---- se déplacer
function viser(a, b, bruit = true) { if (bruit && (a !== cible.a || b !== cible.b)) sons.arriver(quel(a, b)); cible.a = a; cible.b = b; libre = false; eveil() }
function pousser(da, db) { touche = true; const p = proche(cam.x, cam.y), { a, b } = libre ? p : cible; viser(a + da, b + db) }
function versOeuvre(i) { // l'exemplaire le plus proche de ce site
  let m = Infinity, r = cible; const c = proche(cam.x, cam.y); for (let b = c.b - N; b <= c.b + N; b++) { const a0 = mod(i - b * PAS, N); for (let a = a0 + Math.floor((c.a - a0) / N) * N; a <= c.a + N; a += N) { const [X, Y] = centre(a, b), d = (X - cam.x) ** 2 + (Y - cam.y) ** 2; if (d < m) { m = d; r = { a, b } } } }
  return r
}
function voirTout(oui, vers) {
  if (oui === tout || entree.phase !== 'galerie') return
  tout = oui; touche = true; survol = null; oui ? sons.reculer() : sons.approcher(); $('tout').textContent = oui ? 'Voir de près' : 'Tout voir'; mur.classList.toggle('loin', oui)
  if (vers) viser(vers.a, vers.b, false); else if (!oui) { const p = proche(cam.x, cam.y); viser(p.a, p.b, false) } eveil()
}
$('tout').onclick = () => voirTout(!tout)
function toucher(g, c) { if (entree.phase !== 'galerie') return; if (tout) return voirTout(false, g); touche = true; viser(g.a, g.b, false); Object.assign(g.e, { plan: g.cadres[0].plan, vue: g.cadres[0].vue }); entree.entrer(g.i, { plan: c.plan, vue: c.vue }) }
const entree = creerEntree({ sons, change: () => { for (const g of G.values()) if (vues.has(g.e.id)) g.texte.textContent = g.e.technique + '. Déjà visité'; eveil() }, montrer(e) {
  touche = true; tout = false; mur.classList.remove('loin'); $('tout').textContent = 'Tout voir'; const g = versOeuvre(e.i); viser(g.a, g.b, false); const [x, y] = centre(g.a, g.b); Object.assign(cam, { x, y, vx: 0, vy: 0, s: 1, vs: 0 }); dessiner(0)
} })

// tirer : le mur suit la main, puis va se poser sur le site vers lequel on l'a lancé
const doigts = new Map(); let mange = false, pince = 0
mur.addEventListener('dragstart', e => e.preventDefault())
mur.addEventListener('pointerdown', e => {
  if (e.button || entree.phase !== 'galerie') return
  doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const [p, q] = [...doigts.values()]; pince = Math.hypot(p[0] - q[0], p[1] - q[1]) }
  tenue = { x: e.clientX, y: e.clientY, t: e.timeStamp, d: 0, vx: 0, vy: 0 }; eveil()
})
addEventListener('pointermove', e => {
  if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY])
  if (!tenue) { if (tout && e.pointerType === 'mouse') { const g = [...G.values()].find(g => g.el.contains(e.target)) ?? null; if (g && g !== survol) { survol = g; eveil() } } return }
  if (doigts.size === 2) { const [p, q] = [...doigts.values()], r = Math.hypot(p[0] - q[0], p[1] - q[1]) / pince; tenue.d = 99; if (r < .8) voirTout(true); else if (r > 1.25) voirTout(false); return }
  const dx = e.clientX - tenue.x, dy = e.clientY - tenue.y, dt = Math.max(1, e.timeStamp - tenue.t); tenue.d += Math.hypot(dx, dy); if (tenue.d < 6) { tenue.x = e.clientX; tenue.y = e.clientY; return }
  if (!tenue.va) { tenue.va = true; touche = true; libre = true; mur.classList.add('tire'); sons.saisir() }
  cam.x -= dx / cam.s; cam.y -= dy / cam.s; tenue.vx = entre(tenue.vx, -dx / dt * 1000 / cam.s, .4); tenue.vy = entre(tenue.vy, -dy / dt * 1000 / cam.s, .4); Object.assign(tenue, { x: e.clientX, y: e.clientY, t: e.timeStamp }); eveil()
})
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {
  doigts.delete(e.pointerId); if (!tenue || doigts.size) return; const t = tenue; tenue = null; mur.classList.remove('tire'); mange = t.d >= 6; setTimeout(() => { mange = false }, 0); if (!t.va) return eveil()
  if (e.timeStamp - t.t > 80) t.vx = t.vy = 0; cam.vx = t.vx; cam.vy = t.vy; const [ox, oy] = centre(cible.a, cible.b); const v = Math.hypot(t.vx, t.vy); if (v > 300) sons.lancer(Math.min(1, v / 4000)); poser(.26, (cam.x - ox) * .35, (cam.y - oy) * .35)
})
// où le mur se pose : le site le plus proche de l'endroit où l'élan l'emmène
function poser(elan, ax = 0, ay = 0) { if (tout) { libre = true; return eveil() } const p = proche(cam.x + cam.vx * elan + ax, cam.y + cam.vy * elan + ay); viser(p.a, p.b) }
let fin = 0, pincee = 0
addEventListener('wheel', e => {
  e.preventDefault(); if (entree.phase !== 'galerie') return
  if (e.ctrlKey) { pincee += e.deltaY; if (Math.abs(pincee) > 18) { voirTout(pincee > 0); pincee = 0 } return }
  const k = (e.deltaMode === 1 ? 30 : 1) / cam.s; touche = true; libre = true; cam.x += (e.shiftKey ? e.deltaY : e.deltaX) * k; cam.y += (e.shiftKey ? 0 : e.deltaY) * k; cam.vx = cam.vy = 0
  clearTimeout(fin); fin = setTimeout(() => { if (!tenue) poser(0) }, 180); eveil()
}, { passive: false })
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || entree.phase !== 'galerie') return
  const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], corps = !document.activeElement || document.activeElement === document.body || document.activeElement.classList.contains('oeuvre')
  if (d) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement?.blur(); pousser(...d) }
  else if (e.key === 'Escape') voirTout(false); else if (corps && e.key === ' ') { e.preventDefault(); voirTout(!tout) }
  else if (e.key === 'Enter' && corps) { e.preventDefault(); if (tout) voirTout(false, cible); else entrerIci(libre ? proche(cam.x, cam.y) : cible) }
})
function entrerIci({ a, b }) { const g = G.get(a + ',' + b); if (g) toucher(g, g.cadres[0]) }
$('scene').addEventListener('focusin', e => { const k = E.findIndex(x => x.el === e.target); if (k < 0 || !e.target.matches(':focus-visible') || quel(cible.a, cible.b) === k) return; const g = versOeuvre(k); touche = true; viser(g.a, g.b) })
$('scene').addEventListener('focusout', () => eveil())
$('scene').addEventListener('click', e => { const k = E.findIndex(x => x.el === e.target.closest('.oeuvre')); if (k < 0 || e.metaKey || e.ctrlKey) return; e.preventDefault(); const g = versOeuvre(k); if (!G.has(g.a + ',' + g.b)) entree.phase === 'galerie' && entree.entrer(k, { direct: true }); else { if (tout) voirTout(false, g); entrerIci(g) } })
addEventListener('scroll', () => scrollTo(0, 0), true); document.addEventListener('visibilitychange', () => eveil())

// ---- dessiner
let tourne = false, avant = 0, ink = null
function eveil() { if (!tourne && u) { tourne = true; avant = performance.now(); requestAnimationFrame(image) } }
function image(t) { const dt = cadre((t - avant) / 1000, 0, .034); avant = t; if (dessiner(dt)) requestAnimationFrame(image); else tourne = false }
function dessiner(dt) {
  const [bx, by] = centre(cible.a, cible.b), v = tenue?.va ? Math.hypot(tenue.vx, tenue.vy) : Math.hypot(cam.vx, cam.vy)
  vite = entre(vite, calme ? 0 : cadre((v * cam.s - 250) / 3200, 0, 1), 1 - Math.exp(-7 * dt)); const bs = tout ? ecart : 1 - .16 * vite // on tire fort, le mur recule
  if (calme) { cam.s = bs; if (!libre) { cam.x = bx; cam.y = by } cam.vx = cam.vy = cam.vs = 0 } else for (let k = 0; k < 4; k++) {
    const h = dt / 4; cam.vs += ((bs - cam.s) * 62 - cam.vs * 15) * h; cam.s += cam.vs * h
    if (tenue?.va) continue
    if (libre) { cam.vx *= Math.exp(-3.4 * h); cam.vy *= Math.exp(-3.4 * h) } else { cam.vx += ((bx - cam.x) * 46 - cam.vx * 12.2) * h; cam.vy += ((by - cam.y) * 46 - cam.vy * 12.2) * h }
    cam.x += cam.vx * h; cam.y += cam.vy * h
  }
  accrocher()
  // le site au centre donne sa couleur au mur ; il la garde un peu, pour ne pas clignoter entre deux
  const p = tout && survol && G.has(survol.a + ',' + survol.b) ? survol : libre || tenue ? proche(cam.x, cam.y) : cible, g = G.get(p.a + ',' + p.b)
  if (g && g !== actif) { const [x, y] = actif ? centre(actif.a, actif.b) : [Infinity, 0], d = Math.hypot(x - cam.x, y - cam.y), n = Math.hypot(g.X - cam.x, g.Y - cam.y); if (!actif || !tenue || tout || n < d * .82) { if (tenue?.va && actif) sons.arriver(g.i); actif = g; Object.assign(g.e, { plan: g.cadres[0].plan, vue: g.cadres[0].vue }) } }
  if (actif && ink !== actif.i) { ink = actif.i; galerie.style.setProperty('--mur', actif.e.fond); galerie.style.setProperty('--trait', actif.e.encre); document.querySelector('meta[name=theme-color]').content = actif.e.fond }
  const s = cam.s, film = actif?.e.video, joue = film?.classList.contains('joue') && !film.paused, focus = $('scene').contains(document.activeElement) && document.activeElement.matches(':focus-visible')
  for (const g of G.values()) {
    const x = (g.X - cam.x - A.l * u / 2 + .3 * u) * s + W / 2, y = (g.Y - cam.y - A.h * u / 2 + .45 * u) * s + H / 2; g.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`; g.el.classList.toggle('choisi', focus && g === actif); g.el.classList.toggle('actif', g === actif)
    if (s * (g.cadres[0].w) * devicePixelRatio > 520) grande(g.e)
    for (const c of g.cadres) {
      if (c.img.src !== g.e.img.src) c.img.src = g.e.img.src
      // l'image glisse un peu dans sa fenêtre, et le détail flotte devant le film
      const rx = calme ? 0 : cadre((x + (c.x + c.w / 2) * s - W / 2) / W, -1, 1), ry = calme ? 0 : cadre((y + (c.y + c.h / 2) * s - H / 2) / H, -1, 1), k = c.fond ? .22 : .02, dx = -rx * c.w * k, dy = -ry * c.h * k
      cadrer(c, c.w, c.h, c.z, c.cx, c.cadrage, dx, dy); if (c.fond && !calme) c.vue.style.transform = `translate(${(rx * u * .4).toFixed(2)}px,${(ry * u * .4).toFixed(2)}px)`
      if (c.toile) { const oui = joue && g === actif; if (c.oui !== oui) { c.oui = oui; c.toile.classList.toggle('joue', oui) } if (oui) { const L = Math.max(c.w, c.h * 1.6) * c.z, k = 1280 / L, sx = cadre(L * c.cx - c.w / 2 - dx, 0, L - c.w), sy = cadre(L / 1.6 * c.cadrage - c.h / 2 - dy, 0, L / 1.6 - c.h); try { c.toile.getContext('2d').drawImage(film, sx * k, sy * k, c.w * k, c.h * k, 0, 0, c.toile.width, c.toile.height) } catch { /* pas encore d'image */ } } }
    }
  }
  jouer(entree.phase === 'galerie' && actif ? actif.e : null, [])
  if (entree.phase !== 'galerie' && !tenue && dt) return Math.abs(cam.s - 1) > .001
  return !!(joue && entree.phase === 'galerie' && !document.hidden && actif?.cadres[1]) || !!tenue || Math.hypot(cam.vx, cam.vy) > 2 || Math.abs(bs - cam.s) > .0005 || (!libre && Math.hypot(bx - cam.x, by - cam.y) > .3) || vite > .002 || (actif && !calme && !joue && entree.phase === 'galerie' && !document.hidden)
}

creerBouton($('son'), sons); addEventListener('resize', mesurer); addEventListener('lettres', mesurer)
pretes().then(() => {
  mesurer(); document.documentElement.classList.add('pret'); const k = indice(location.hash.slice(1)); if (k >= 0) return entree.entrer(k, { direct: true })
  dessiner(0) // on arrive de loin, le mur s'approche ; puis il glisse tout seul une fois ou deux, tant qu'on n'y a pas touché
  let fois = 0; const seul = () => { if (touche || fois > 2 || entree.phase !== 'galerie') return; if (!document.hidden && !calme) { fois++; cam.vx = 2600; cam.vy = 700; eveil() } setTimeout(seul, 5200) }; setTimeout(seul, 4200)
})
