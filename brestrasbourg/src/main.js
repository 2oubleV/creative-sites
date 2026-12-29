import '@fontsource-variable/roboto-flex/standard.css'
import './style.css'
import { C, lettres, lire, suites, versMer } from './mots.js'
import { V, TERRE, BLEU, ENCRE, JAUNE, GRIS, ROSE, cadrer, dessiner, remplir, vider, touchees } from './carte.js'
import { tracer, hauteur, largeur } from './lettres.js'
import { son, sons } from './sons.js'
import { DEPS } from './departements.js'

const $ = s => document.querySelector(s), toile = $('#carte'), calme = matchMedia('(prefers-reduced-motion: reduce)')
let x = toile.getContext('2d')
const MERS = [null, 'la Manche', 'l\'Atlantique', 'la Méditerranée']
const dep = c => c.code.startsWith('97') ? c.code.slice(0, 3) : c.code.slice(0, 2), lieu = c => `${DEPS[dep(c)] || ''} (${dep(c)})`

// ---- l'état ----
let chaine = []      // [{ c, n }] : les villages, et le nombre de lettres partagées avec le précédent
let tendus = []      // les mots posés, entre deux villages
let tete = null      // le dernier village : son mot est l'élastique qu'on tire
let cands = [], etiquettes = [], indice = null, vise = -1
let ondes = [], pointeur = null, tire = false, bouge = false, joue = false, guide = true, fin = false, etroit = false, bande = 100
let sale = 2, avant = 0

const pris = () => new Set(chaine.map(e => e.c)), km = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const vibrer = ms => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms) }
const reveiller = (t = .2) => { sale = Math.max(sale, t) }

// ---- le mot élastique ----
function repos(c, t) { // où pend la fin du mot quand on ne tire pas : la première direction où il tient à l'écran
  const h = etroit ? 21 : 30, L = Math.max(etroit ? 54 : 74, largeur(t) * h), g = { x0: 14, x1: V.W - 22, y0: etroit ? 178 : 40, y1: V.H - bande - 26 }
  let m = null; for (const a of [0, -14, 14, -28, 28, -45, 45, -65, 65, -90, 90, -115, 115, -140, 140, 180]) { const r = a * Math.PI / 180, X = c.sx + Math.cos(r) * L, Y = c.sy + Math.sin(r) * L, dehors = Math.max(0, g.x0 - X, X - g.x1) + Math.max(0, g.y0 - Y, Y - g.y1), gene = !etroit && X < 390 && Y < 470 ? 120 : 0, s = dehors * 5 + gene + Math.abs(a) * .5; if (!m || s < m.s) m = { s, x: X, y: Y } }
  return { x: m.x, y: m.y, L, h }
}
function poser(c, n) { // le village c devient la tête
  const t = c.k.slice(n), r = repos(c, t)
  tete = { c, n, t, r, x: c.sx + (r.x - c.sx) * .15, y: c.sy + (r.y - c.sy) * .15, vx: 0, vy: 0, corde: 0, vcorde: 0, but: null, fil: null }
  const p = pris(); cands = suites(c, p); indice = null; vise = -1
  const reste = [1, 2, 3].filter(m => !touchees().includes(m))
  for (const s of cands) { s.mer = reste.includes(s.c.mer) ? s.c.mer : 0; s.note = (s.mer ? 100 : 0) + s.n * 9 + s.c.p * .55 }
  cands.sort((a, b) => b.note - a.note); etiqueter()
}
function etiqueter() { // peu de noms, jamais l'un sur l'autre ; les autres villages restent des points
  etiquettes = []; if (!tete) return
  const max = etroit ? 7 : 15, occupe = [[tete.c.sx - 12, tete.c.sy - 20, tete.c.sx + 12, tete.c.sy + 20]]; { const a = tete.c, b = tete.r; for (let i = 1; i < 6; i++) { const X = a.sx + (b.x - a.sx) * i / 5, Y = a.sy + (b.y - a.sy) * i / 5; occupe.push([X - 26, Y - 22, X + 26, Y + 22]) } }
  for (const t of tendus) { const L = Math.hypot(t.b.sx - t.a.sx, t.b.sy - t.a.sy), q = Math.max(1, Math.round(L / 26)); for (let i = 0; i <= q; i++) { const X = t.a.sx + (t.b.sx - t.a.sx) * i / q, Y = t.a.sy + (t.b.sy - t.a.sy) * i / q; occupe.push([X - 12, Y - 9, X + 12, Y + 9]) } }
  x.font = police(15); let parMer = [0, 0, 0, 0]
  for (const s of cands) {
    s.et = null; if (etiquettes.length >= max || (s.mer && parMer[s.mer] >= (etroit ? 1 : 2))) continue
    const w = x.measureText(s.c.nom).width + (s.mer ? 26 : 12), h = 23
    for (const [X, Y] of [[s.c.sx + 8, s.c.sy - h / 2], [s.c.sx - 8 - w, s.c.sy - h / 2], [s.c.sx - w / 2, s.c.sy - h - 8], [s.c.sx - w / 2, s.c.sy + 8]]) {
      const b = [X, Y, X + w, Y + h]; if (b[0] < 8 || b[2] > V.W - 8 || b[1] < (etroit ? 176 : 8) || b[3] > V.H - bande - 6 || (!etroit && b[0] < 372 && b[1] < 440)) continue
      if (occupe.some(o => b[0] < o[2] + 5 && b[2] > o[0] - 5 && b[1] < o[3] + 4 && b[3] > o[1] - 4)) continue
      s.et = { x: X, y: Y, w, h }; occupe.push(b, [s.c.sx - 5, s.c.sy - 5, s.c.sx + 5, s.c.sy + 5]); etiquettes.push(s); if (s.mer) parMer[s.mer]++; break
    }
  }
}
const police = (t, g = 700) => `${g} ${t}px "Roboto Flex Variable", sans-serif`

function sousMain(p, r) { // le village visé : une étiquette sous la main, sinon le point le plus proche
  let m = null, d0 = r
  for (const s of cands) { let d = Math.hypot(p.x - s.c.sx, p.y - s.c.sy); if (s.et && p.x > s.et.x - 3 && p.x < s.et.x + s.et.w + 3 && p.y > s.et.y - 3 && p.y < s.et.y + s.et.h + 3) d = Math.min(d, 1); if (s === indice) d *= .5; if (d < d0) { d0 = d; m = s } }
  return m
}

// ---- souder ----
function souder(s, vite) {
  const a = tete.c, dist = km(a, s.c); tendus.push({ a, b: s.c, t: tete.t, n: s.n, km: dist, vib: vite ? 0 : 13, ph: 0, r: null })
  chaine.push({ c: s.c, n: s.n }); const mer = s.c.mer && !touchees().includes(s.c.mer) ? s.c.mer : 0; if (mer) remplir(mer, s.c, vite)
  poser(s.c, s.n); defile.neuf = vite ? 1 : 0
  if (vite) return
  if (!calme.matches) { ondes.push({ x: s.c.sx, y: s.c.sy, t: 0, v: 760, R: Math.max(520, V.H) }); for (const t of tendus.slice(-4, -1)) t.vib = Math.max(t.vib, 5) }
  sons.soude(); sons.corde(dist, .55); vibrer(12)
  const p3 = touchees().length === 3
  if (mer) setTimeout(sons.mer, 160)
  if (mer && p3) { fin = true; setTimeout(rejouer, 1700) }
  if (!cands.length && !p3) setTimeout(() => { sons.impasse(); if (tete) tete.vcorde += 900; reveiller(2) }, 260)
  memoriser(); dire(mer); reveiller(2)
}
function revenir() {
  if (chaine.length < 2) return; const part = chaine.pop(), t = tendus.pop(), e = chaine.at(-1)
  for (const m of [1, 2, 3]) if (touchees().includes(m) && !chaine.some(q => q.c.mer === m)) vider(m)
  fin = false; poser(e.c, e.n); tete.x = part.c.sx; tete.y = part.c.sy; defile.neuf = 1; sons.rate(); if (t) sons.corde(t.km, .25); memoriser(); dire(); reveiller(2)
}
function partir(c, suite = []) {
  chaine = [{ c, n: 0 }]; tendus = []; fin = false; ondes = []; for (const m of [1, 2, 3]) vider(m); if (c.mer) remplir(c.mer, c, !!suite.length)
  defile.x = 0; defile.neuf = suite.length ? 1 : 0; poser(c, 0)
  for (const q of suite) { const s = cands.find(s => s.c === q); if (!s) break; souder(s, true) }
  if (touchees().length === 3) fin = true
  dire(); reveiller(2)
}
function memoriser() { history.replaceState(null, '', '#' + chaine.map(e => e.c.code).join('-')) }

// ---- ce que dit le panneau ----
const pluriel = (n, m) => `${n.toLocaleString('fr-FR')} ${m}${n > 1 ? 's' : ''}`
export const motEntier = () => chaine.map(e => e.c.k.slice(e.n)).join('')
function surligne(nom, n) { // les n dernières lettres du nom, surlignées, en gardant tirets et accents
  let i = nom.length, reste = n; while (i > 0 && reste > 0) { i--; reste -= lettres(nom[i]).length } return [nom.slice(0, i), nom.slice(i)]
}
function dire(mer) {
  const c = tete.c, nMax = fin ? 0 : cands.length ? Math.max(...cands.slice(0, 400).map(s => s.n)) : 2, [a, b] = surligne(c.nom, nMax), T = touchees(), reste = [1, 2, 3].filter(m => !T.includes(m))
  $('#village').replaceChildren(a, Object.assign(document.createElement('mark'), { textContent: b })); $('#village').classList.toggle('long', c.nom.length > 16); $('#lieu').textContent = lieu(c)
  document.body.classList.toggle('impasse', !cands.length && !fin); document.body.classList.toggle('fin', fin); document.body.classList.toggle('guide', guide)
  const proche = reste.map(m => [versMer[m][c.i], m]).filter(q => q[0] > 0).sort((p, q) => p[0] - q[0])[0]
  $('#phrase').textContent = fin ? `Les trois mers en un seul mot : ${pluriel(motEntier().length, 'lettre')}, ${pluriel(chaine.length, 'village')}, ${pluriel(Math.round(tendus.reduce((s, t) => s + t.km, 0)), 'kilomètre')}.`
    : !cands.length ? 'Cul-de-sac : aucun village ne commence par ces lettres.'
    : `${mer ? `Tu touches ${MERS[mer]} ! ` : ''}${pluriel(cands.length, 'village')} ${cands.length > 1 ? 'commencent' : 'commence'} par ces lettres.`
  for (const m of [1, 2, 3]) $('#mers').children[m - 1].classList.toggle('oui', T.includes(m))
  $('#indice').hidden = fin || !cands.length; $('#revenir').hidden = chaine.length < 2 || fin; $('#hasard').hidden = fin || cands.length > 0 || chaine.length > 1; $('#finale').hidden = !fin; $('#revenir').classList.toggle('plein', !cands.length)
  $('#annonce').textContent = `${chaine.length > 1 ? motEntier().toLowerCase() + '. ' : ''}${c.nom}, ${lieu(c)}. ${$('#phrase').textContent}${proche && !fin ? ` ${MERS[proche[1]]} est à ${pluriel(proche[0], 'village')}.` : ''}`
}
function donnerIndice() {
  const reste = [1, 2, 3].filter(m => !touchees().includes(m)), P = pris(), note = s => Math.min(...reste.map(q => versMer[q][s.c.i]).filter(d => d >= 0)) * 100 - s.n * 3 - s.c.p * .1
  const m = cands.map(s => [note(s), s]).sort((a, b) => a[0] - b[0]).find(([v, s]) => v < Infinity && (reste.length === 1 && s.mer || suites(s.c, P).length))?.[1] // le plus près d'une mer, sans finir en cul-de-sac
  if (!m) return; indice = m; vise = cands.indexOf(m); sons.feutre(); $('#annonce').textContent = `Indice : ${m.c.nom}, ${lieu(m.c)}. Entrée pour souder.`; reveiller(4)
}
function rejouer() { tendus.forEach((t, i) => setTimeout(() => { if (tendus[i] !== t) return; t.vib = calme.matches ? 4 : 12; sons.corde(t.km, .55); reveiller(2) }, i * 330)) }

// ---- la bande du bas : le mot entier ----
const defile = { x: 0, neuf: 1 }
function dessinerBande(dt) {
  const y0 = V.H - bande, yc = y0 + bande * .5, marge = etroit ? 16 : 28, plein = bande * .46
  const entier = largeur(motEntier() + (tete.but ? tete.but.c.k.slice(tete.but.n) : '')), visee = Math.max(plein * .6, Math.min(plein, (V.W - marge * 2) / entier)) // un mot court tient en entier, un long défile
  if (!defile.h || calme.matches || defile.bande !== bande) defile.h = visee; defile.bande = bande; defile.h += (visee - defile.h) * (1 - Math.exp(-dt * 10)); if (Math.abs(visee - defile.h) > .1) reveiller(); else defile.h = visee
  const h = defile.h
  x.fillStyle = ENCRE; x.fillRect(0, y0, V.W, bande)
  if (defile.neuf < 1) { defile.neuf = Math.min(1, defile.neuf + dt / (calme.matches ? .01 : .5)); reveiller() }
  const e = defile.neuf, el = e >= 1 ? 1 : 1 - Math.exp(-6 * e) * Math.cos(9 * e), parts = chaine.map((q, i) => { const t = q.c.k.slice(q.n), L = largeur(t) * h; return { t, L: i === chaine.length - 1 ? Math.max(h * .3, L * el) : L, n: chaine[i + 1]?.n || 0 } })
  const but = tete.but || (indice && !tire ? indice : null)
  if (but) { parts.at(-1).n = but.n; parts.push({ t: but.c.k.slice(but.n), L: largeur(but.c.k.slice(but.n)) * h, n: 0, futur: true }) }
  const total = parts.reduce((s, p) => s + p.L, 0), cible = defile.fige ? 0 : Math.max(0, total - (V.W - marge * 2)); defile.x += (cible - defile.x) * (1 - Math.exp(-dt * 9)); if (Math.abs(cible - defile.x) > .4) reveiller()
  let X = marge - defile.x, long = 0; const pos = []
  for (const p of parts) { if (X + p.L > -400 && X < V.W + 50) { const cle = p.t + '|' + Math.round(p.L * 2) + '|' + h; p.r = memo.get(cle) || tracer(p.t, p.L, h); if (memo.size > 300) memo.clear(); memo.set(cle, p.r) } pos.push([X, p]); X += p.L; long += p.t.length }
  for (let i = 0; i < pos.length; i++) { // les lettres communes : la fin d'un nom est le début du suivant
    let [X, p] = pos[i], n = p.n; for (let j = i; n > 0 && j >= 0; j--) { const [Xj, q] = pos[j], k = Math.min(n, q.t.length); n -= k; if (q.r) { x.fillStyle = JAUNE; const g = q.r.bords[q.t.length - k]; x.fillRect(Xj + g, yc - h * .82, q.L - g + .5, h * 1.64); (q.jaune ||= []).push([g, q.L]) } }
  }
  for (const [X, p] of pos) if (p.r) {
    x.save(); x.translate(X, yc); if (p.futur) { x.strokeStyle = '#8C979E'; x.lineWidth = 1.4; x.stroke(p.r.P) } else { x.fillStyle = '#fff'; x.fill(p.r.P); if (p.jaune) { x.beginPath(); for (const [a, b] of p.jaune) x.rect(a, -h, b - a + 1, h * 2); x.clip(); x.fillStyle = ENCRE; x.fill(p.r.P) } } x.restore()
  }
}
const memo = new Map()

// ---- dessiner un mot tendu ----
function mot(ax, ay, bx, by, t, { n = 0, hmax, amp = 0, marque = JAUNE, fond = TERRE, encre = ENCRE, geo } = {}) {
  const L = Math.max(4, Math.hypot(bx - ax, by - ay)), h = hauteur(t, L, hmax, 7), pli = Math.abs(amp) > .2 ? v => amp * Math.sin(Math.PI * v / L) : null, r = !pli && geo && Math.abs(geo.L - L) < .01 && geo.h === h ? geo : tracer(t, L, h, pli)
  x.save(); x.translate(ax, ay); x.rotate(Math.atan2(by - ay, bx - ax))
  if (fond) { x.strokeStyle = fond; x.lineWidth = Math.max(4, h * .22); x.lineJoin = 'round'; x.stroke(r.P) }
  if (n) { const g = r.bords[Math.max(0, t.length - n)], e = h * .74, f = pli || (() => 0); x.fillStyle = marque; x.beginPath(); for (let i = 0; i <= 8; i++) { const v = g + (L - g) * i / 8; x[i ? 'lineTo' : 'moveTo'](v, f(v) - e) } for (let i = 8; i >= 0; i--) { const v = g + (L - g) * i / 8; x.lineTo(v, f(v) + e) } x.fill() }
  x.fillStyle = encre; x.fill(r.P); x.restore(); return r
}
function pastille(s, fort) {
  const c = s.c, e = s.et; if (!e && !fort) return
  const t = fort ? 17 : 15; x.font = police(t); const w = fort || !e ? x.measureText(c.nom).width + (s.mer ? 28 : 14) : e.w, h = fort ? 28 : 23
  let X = e && !fort ? e.x : e ? e.x + e.w / 2 - w / 2 : c.sx - w / 2, Y = e && !fort ? e.y : e ? e.y + e.h / 2 - h / 2 : c.sy - (tire ? 58 : 40); X = Math.max(6, Math.min(V.W - w - 6, X)); Y = Math.max(6, Y)
  x.fillStyle = s.mer ? BLEU : fort ? '#fff' : TERRE; x.beginPath(); x.roundRect(X, Y, w, h, 3); x.fill(); if (fort) { x.strokeStyle = ENCRE; x.lineWidth = 2; x.stroke() }
  let q = 0, r = s.n; while (q < c.nom.length && r > 0) { r -= lettres(c.nom[q]).length; q++ } // les lettres partagées, en jaune
  const m = x.measureText(c.nom.slice(0, q)).width; x.fillStyle = JAUNE; x.fillRect(X + 5, Y + 3, m + 2, h - 6); x.fillStyle = ENCRE; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(c.nom, X + 6, Y + h / 2 + 1)
  if (s.mer) { x.strokeStyle = ENCRE; x.lineWidth = 1.8; x.beginPath(); for (const d of [-3, 3]) { x.moveTo(X + w - 18, Y + h / 2 + d); x.bezierCurveTo(X + w - 15, Y + h / 2 + d - 5, X + w - 12, Y + h / 2 + d + 5, X + w - 6, Y + h / 2 + d - 1) } x.stroke() }
}

// ---- la boucle ----
function image(ms) {
  requestAnimationFrame(image); const dt = Math.min(.05, (ms - avant) / 1000 || .016); avant = ms
  if (!tete || (sale -= dt) < 0) return
  const T = tete, survol = !tire && pointeur && !pointeur.doigt ? sousMain(pointeur, 14) : null
  // la fin du mot suit la main, avec du ressort
  let bx = T.r.x, by = T.r.y, raide = 130, frein = 9
  if (T.auto) { const a = T.auto; a.t += dt; const u = Math.min(1, a.t / a.d), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; T.x = a.x + (a.s.c.sx - a.x) * e; T.y = a.y + (a.s.c.sy - a.y) * e; T.but = a.s; reveiller(); if (u >= 1) { T.auto = null; T.but = null; souder(a.s); a.apres?.() } }
  else {
    const b = tire && bouge ? sousMain(pointeur, pointeur.doigt ? 30 : 22) : vise >= 0 && !tire ? cands[vise] : null
    if (b !== T.but) { if (b && tire) { sons.tire(km(T.c, b.c), b.n); vibrer(5) } T.but = b }
    if (b) { bx = b.c.sx; by = b.c.sy; raide = 420; frein = 26 } else if (tire && bouge) { bx = pointeur.x; by = pointeur.y; raide = 700; frein = 40 }
    if (calme.matches) frein = 2 * Math.sqrt(raide)
    for (let r = dt; r > 0; r -= 1 / 240) { const h = Math.min(r, 1 / 240); T.vx += ((bx - T.x) * raide - T.vx * frein) * h; T.vy += ((by - T.y) * raide - T.vy * frein) * h; T.x += T.vx * h; T.y += T.vy * h }
    if (Math.hypot(T.vx, T.vy) > 1 || Math.hypot(bx - T.x, by - T.y) > .3) reveiller()
  }
  { const L = Math.hypot(T.x - T.c.sx, T.y - T.c.sy) || 1, trav = calme.matches ? 0 : (-(T.y - T.c.sy) * T.vx + (T.x - T.c.sx) * T.vy) / L; for (let r = dt; r > 0; r -= 1 / 240) { const h = Math.min(r, 1 / 240); T.vcorde += (-T.corde * 900 - T.vcorde * 11 - trav * 14) * h; T.corde += T.vcorde * h } if (Math.abs(T.corde) > .2) reveiller() }
  for (const o of ondes) o.t += dt; ondes = ondes.filter(o => o.t * o.v < o.R + 200); if (ondes.length) reveiller()

  x.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  if (dessiner(x, dt, ondes, pointeur && (tire || !pointeur.doigt) && !calme.matches ? pointeur : null)) reveiller()
  // les villages possibles
  if (!T.auto && !fin) { x.fillStyle = ENCRE; x.globalAlpha = cands.length > 500 ? .5 : 1; x.beginPath(); for (const s of cands) { const r = s.et || s.mer ? 3.6 : cands.length > 500 ? 1.7 : 2.6; x.moveTo(s.c.sx + r, s.c.sy); x.arc(s.c.sx, s.c.sy, r, 0, 7) } x.fill(); x.globalAlpha = 1 }
  // les mots posés
  const hp = etroit ? 15 : 23
  for (const t of tendus) { if (t.vib > .25) { t.ph += dt * 38; t.vib *= Math.exp(-dt * 3.4); reveiller() } else t.vib = 0; const g = mot(t.a.sx, t.a.sy, t.b.sx, t.b.sy, t.t, { n: t.n, hmax: hp, amp: t.vib * Math.cos(t.ph), geo: t.r }); t.r = t.vib ? null : g }
  if (!T.auto && !fin) for (const s of etiquettes) if (s !== T.but && s !== survol && s !== indice) pastille(s)
  // l'élastique
  const LT = Math.hypot(T.x - T.c.sx, T.y - T.c.sy), montre = T.but?.n || (cands.length ? Math.min(T.t.length, cands[0]?.n || 2) : 2)
  const h = (etroit ? 21 : 30) * Math.max(.55, Math.min(1.12, (T.r.L / Math.max(30, LT)) ** .32))
  mot(T.c.sx, T.c.sy, T.x, T.y, T.t, { n: fin ? 0 : montre, hmax: h, amp: Math.max(-LT * .16, Math.min(LT * .16, T.corde)), marque: cands.length ? JAUNE : ROSE })
  if (!T.auto && cands.length && !tire && !T.but && !fin) { const u = Math.atan2(T.y - T.c.sy, T.x - T.c.sx), b = guide && !calme.matches ? (Math.sin(ms / 260) + 1) * 4 : 0; if (guide) reveiller(); x.strokeStyle = ENCRE; x.lineWidth = 2.6; x.lineCap = 'round'; x.save(); x.translate(T.x, T.y); x.rotate(u); for (const d of [9, 17]) { x.beginPath(); x.moveTo(d + b, -7); x.lineTo(d + 7 + b, 0); x.lineTo(d + b, 7); x.stroke() } x.restore() }
  for (const s of [indice, survol, T.but]) if (s && !T.auto) { x.strokeStyle = ENCRE; x.lineWidth = 2.5; x.beginPath(); x.arc(s.c.sx, s.c.sy, 8, 0, 7); x.stroke(); pastille(s, true) }
  toile.style.cursor = tire ? 'grabbing' : survol ? 'pointer' : 'grab'
  dessinerBande(dt)
}

// ---- la main ----
const ici = e => ({ x: e.clientX, y: e.clientY, doigt: e.pointerType !== 'mouse' })
let depart = null
function premier() { son.unlock(); if (guide) { guide = false; document.body.classList.remove('guide') } joue = true; if (tete?.auto) finirAuto() }
function finirAuto() { const a = tete.auto; tete.auto = null; tete.but = null; souder(a.s); a.apres?.() }
toile.addEventListener('pointerdown', e => { if (e.button) return; premier(); pointeur = ici(e); if (pointeur.y > V.H - bande || fin || !cands.length) { if (!cands.length && !fin && pointeur.y < V.H - bande) { sons.rate(); tete.vcorde += 500; reveiller(1) } return } toile.setPointerCapture(e.pointerId); tire = true; bouge = false; depart = pointeur; sons.feutre(); tete.vcorde += 160; reveiller(1) })
addEventListener('pointermove', e => {
  const p = ici(e), q = pointeur; pointeur = p; if (tire && !bouge && Math.hypot(p.x - depart.x, p.y - depart.y) > 6) { bouge = true; vise = -1 }
  if (!tire && q && !p.doigt) for (const t of tendus) { // passer sur un mot posé le fait sonner
    const L = Math.hypot(t.b.sx - t.a.sx, t.b.sy - t.a.sy), cote = r => ((t.b.sx - t.a.sx) * (r.y - t.a.sy) - (t.b.sy - t.a.sy) * (r.x - t.a.sx)) / L, long = ((t.b.sx - t.a.sx) * (p.x - t.a.sx) + (t.b.sy - t.a.sy) * (p.y - t.a.sy)) / L
    if (long > 0 && long < L && cote(p) * cote(q) < 0) { t.vib = Math.min(14, 5 + Math.hypot(p.x - q.x, p.y - q.y) * .3); sons.corde(t.km, .3) }
  }
  reveiller()
})
function lacher(e) {
  if (!tire) return; tire = false; const p = ici(e), s = bouge ? tete.but : sousMain(p, p.doigt ? 26 : 16); tete.but = null
  if (e.type === 'pointercancel') { reveiller(1); return }
  if (s && bouge) souder(s); else if (s) lancer(s, .34); else if (bouge) { sons.rate(); reveiller(2) }
  if (p.doigt) pointeur = null
}
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher); toile.addEventListener('pointerleave', () => { if (!tire) { pointeur = null; reveiller() } })
function lancer(s, d, apres) { vise = -1; indice = null; if (calme.matches) d = .01; tete.auto = { s, d, t: 0, x: tete.x, y: tete.y, apres }; reveiller() }

addEventListener('keydown', e => { // partout, sauf dans un champ, sur un bouton ou devant l'affiche
  if (e.target.closest?.('input, button, a, dialog') || $('#cadre').open || !tete) return
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (tete.auto && /^(Arrow|Enter$| $|i$|I$)/.test(e.key)) premier() // finir l'intro avant de choisir
  const L = etiquettes.length ? cands.filter(s => s.et) : cands
  if (e.key.startsWith('Arrow') && L.length && !fin) { e.preventDefault(); premier(); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1, i = vise >= 0 ? L.indexOf(cands[vise]) : -1, s = L[(i < 0 ? (d > 0 ? 0 : L.length - 1) : i + d + L.length) % L.length]; vise = cands.indexOf(s); indice = null; sons.tire(km(tete.c, s.c), s.n); $('#annonce').textContent = `${s.c.nom}, ${lieu(s.c)}${s.mer ? ', au bord de ' + MERS[s.mer].replace(/^la |^l'/, m => m) : ''}. Entrée pour souder.` }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); premier(); if (vise >= 0) { const s = cands[vise]; lancer(s, .25) } }
  else if (e.key === 'Backspace') { e.preventDefault(); revenir() }
  else if (e.key === 'i' || e.key === 'I') { premier(); donnerIndice() }
  reveiller(1)
})

// ---- l'affiche : la carte en haut, le mot entier en bas, chaque ligne étirée sur toute la largeur ----
async function garder() {
  const W = 1800, H = 2520, M = 90, haut = 1530, c = document.createElement('canvas'), ecran = x; c.width = W; c.height = H; x = c.getContext('2d')
  cadrer(W, haut, 1, { x0: 150, x1: W - 150, y0: 50, y1: haut - 50 }); dessiner(x, 10, [], null)
  for (const t of tendus) mot(t.a.sx, t.a.sy, t.b.sx, t.b.sy, t.t, { n: t.n, hmax: 56 })
  const f = tete.c, L = Math.max(110, largeur(tete.t) * 56), droite = f.sx + L < W - 40; mot(f.sx, f.sy, droite ? f.sx + L : f.sx - L * .5, droite ? f.sy : f.sy + L * .86, tete.t, { hmax: 56 })
  x.fillStyle = ENCRE; x.fillRect(0, haut, W, H - haut)
  const m = motEntier(), jaune = new Set(); { let o = 0; for (const e of chaine) { for (let i = 0; i < e.n; i++) jaune.add(o - e.n + i); o += e.c.k.length - e.n } }
  const zone = H - haut - 330, nl = Math.max(1, Math.min(7, Math.round(Math.sqrt(m.length * zone * .95 / (W - 2 * M))))), pas = zone / nl, h = pas * .8, poids = [...m].map(q => largeur(q)), tot = poids.reduce((a, b) => a + b, 0), lignes = [[]]; let s = 0
  ;[...m].forEach((q, i) => { if (s + poids[i] / 2 > tot / nl * lignes.length && lignes.length < nl) lignes.push([]); lignes.at(-1).push(i); s += poids[i] })
  lignes.forEach((l, k) => { const r = tracer(l.map(i => m[i]).join(''), W - 2 * M, h), yc = haut + 90 + pas * (k + .5); x.save(); x.translate(M, yc); x.fillStyle = JAUNE; l.forEach((i, j) => { if (jaune.has(i)) x.fillRect(r.bords[j] - .5, -h * .58, r.bords[j + 1] - r.bords[j] + 1, h * 1.16) }); x.fillStyle = '#fff'; x.fill(r.P); x.beginPath(); l.forEach((i, j) => { if (jaune.has(i)) x.rect(r.bords[j] - .5, -h, r.bords[j + 1] - r.bords[j] + 1, h * 2) }); x.clip(); x.fillStyle = ENCRE; x.fill(r.P); x.restore() })
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; const noms = chaine.map(e => e.c.nom).join(', '); let t = 40; x.font = police(t); while (t > 20 && x.measureText(noms).width > W - 2 * M) x.font = police(--t); x.fillText(noms, M, H - 150)
  x.font = police(32, 500); x.fillText(`${pluriel(m.length, 'lettre')}, ${pluriel(chaine.length, 'village')}, ${pluriel(Math.round(tendus.reduce((a, b) => a + b.km, 0)), 'kilomètre')}`, M, H - 90); x.textAlign = 'right'; x.font = police(32, 800); x.fillText('Brestrasbourg', W - M, H - 90)
  x = ecran; taille(); const b = await new Promise(r => c.toBlob(r, 'image/png')), url = URL.createObjectURL(b), nom = m.toLowerCase().slice(0, 40) + '.png', fichier = new File([b], nom, { type: 'image/png' })
  $('#image').src = url; $('#image').alt = `Affiche : ${m}`; const a = $('#telecharger'); a.href = url; a.download = nom
  const p = $('#partager'); p.hidden = !(navigator.canShare?.({ files: [fichier] }) && matchMedia('(pointer: coarse)').matches); p.onclick = () => navigator.share({ files: [fichier] }).catch(() => {})
  $('#cadre').showModal()
}

// ---- les commandes ----
$('#indice').onclick = () => { premier(); donnerIndice() }
$('#revenir').onclick = () => { premier(); revenir() }
$('#reecouter').onclick = () => { premier(); rejouer() }
$('#hasard').onclick = $('#autre').onclick = () => { premier(); hasard() }
$('#garder').onclick = () => { premier(); garder() }
$('#fermer').onclick = () => $('#cadre').close()
$('#son').onclick = () => { son.unlock(); son.setMuted(!son.muted); const m = son.muted; $('#son').textContent = m ? 'Activer le son' : 'Couper le son'; if (!m) sons.corde(200, .4) }
const voix = () => window.speechSynthesis?.getVoices().find(v => v.lang.startsWith('fr')); const montreVoix = () => { $('#prononcer').hidden = !voix() }; if (window.speechSynthesis) { montreVoix(); speechSynthesis.onvoiceschanged = montreVoix }
$('#prononcer').onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(motEntier().toLowerCase()); u.lang = 'fr-FR'; u.voice = voix(); u.rate = .85; speechSynthesis.speak(u) }
function hasard() { const bons = C.filter(c => c.p > 28 && !c.mer && [1, 2, 3].every(m => versMer[m][c.i] > 0)); partir(bons[Math.floor(Math.random() * bons.length)]); history.replaceState(null, '', location.pathname + location.search); sons.corde(150, .4) }

// partir de chez soi
const champ = $('#depart'), liste = $('#propositions'); let choix = [], sel = -1
const montrer = () => { liste.replaceChildren(...choix.map((c, i) => { const b = Object.assign(document.createElement('li'), { id: 'p' + i, role: 'option' }); b.append(c.nom, Object.assign(document.createElement('span'), { textContent: ` ${lieu(c)}` })); b.setAttribute('aria-selected', i === sel); b.onpointerdown = e => { e.preventDefault(); choisir(c) }; return b })); liste.hidden = !choix.length; champ.setAttribute('aria-expanded', !!choix.length); sel >= 0 ? champ.setAttribute('aria-activedescendant', 'p' + sel) : champ.removeAttribute('aria-activedescendant') }
champ.oninput = () => { const q = lettres(champ.value); sel = -1; choix = q ? C.filter(c => c.k.startsWith(q)).sort((a, b) => (b.k === q) - (a.k === q) || b.p - a.p).slice(0, 5) : []; montrer() }
champ.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (choix.length) sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + choix.length + (sel < 0 && e.key === 'ArrowUp' ? 1 : 0)) % choix.length; montrer() } else if (e.key === 'Escape') { choix = []; montrer() } }
champ.onblur = () => { choix = []; montrer() }
$('#partir').onsubmit = e => { e.preventDefault(); const c = choix[Math.max(0, sel)]; if (c) choisir(c) }
function choisir(c) { premier(); champ.value = ''; choix = []; montrer(); champ.blur(); partir(c); memoriser(); sons.corde(150, .4); toile.focus({ preventScroll: true }) }

// ---- taille, départ ----
function taille() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1); etroit = W < 760; bande = etroit ? 84 : Math.max(92, Math.min(124, H * .15)); document.documentElement.style.setProperty('--bande', bande + 'px')
  toile.width = W * dpr; toile.height = H * dpr
  cadrer(W, H, dpr, etroit ? { x0: 8, x1: W - 4, y0: 186, y1: H - bande - 60 } : { x0: Math.min(330, W * .28), x1: W - 24, y0: 16, y1: H - bande - 34 })
  if (tete) { const e = chaine.at(-1); for (const t of tendus) t.r = null; poser(e.c, e.n); tete.x = tete.r.x; tete.y = tete.r.y } reveiller(1)
}
addEventListener('resize', taille)

const [texte] = await Promise.all([fetch('./communes.txt').then(r => r.text()), document.fonts.load(police(20), 'ABC').catch(() => {})])
lire(texte); taille(); document.body.classList.add('pret')
const parCode = code => C.find(c => c.code === code), codes = location.hash.slice(1).split('-').map(parCode)
if (codes[0]) { guide = codes.length < 2; partir(codes[0], codes.slice(1).filter(Boolean)) }
else { // le monde fait le geste une fois : BREST s'étire jusqu'à Strasbourg
  const brest = parCode('29019'), stras = parCode('67482'); partir(brest); tete.x = tete.r.x; tete.y = tete.r.y; defile.neuf = 1
  setTimeout(() => { if (!joue && chaine.length === 1 && tete.c === brest) { const s = cands.find(s => s.c === stras); if (s) lancer(s, 1.5) } }, 900)
}
champ.placeholder = 'Ton village'; setTimeout(() => son.preparer(), 60)
requestAnimationFrame(image)
if (import.meta.env.DEV || location.search.includes('essai')) window.jeu = { figer() { defile.fige = true; reveiller(2) }, get etat() { return { chaine: chaine.map(e => e.c.nom), mot: motEntier(), fin, mers: touchees(), tete: { x: tete.x, y: tete.y, sx: tete.c.sx, sy: tete.c.sy }, cands: cands.map(s => ({ nom: s.c.nom, code: s.c.code, n: s.n, mer: s.mer, x: s.c.sx, y: s.c.sy, et: !!s.et })) } } }
