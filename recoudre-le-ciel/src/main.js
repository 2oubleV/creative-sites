import { creerCouture, TB, borne, doux } from './couture.js'
import { creerScene, mesurer, plan, versEcran, versPlan, local, depuis } from './scene.js'
import { brin, creerCorde, trou, dessinerPoints, dessinerAiguille, dessinerCouturiere, dessinerOiseaux } from './fil.js'
import { son, sons } from './sons.js'

const $ = id => document.getElementById(id), planche = $('planche'), filCanvas = $('fil'), g = filCanvas.getContext('2d'), legende = $('legende'), garder = $('garder'), boutonSon = $('son')
const alea = (a, b) => a + Math.random() * (b - a), couture = creerCouture()
function placer() {
  mesurer(innerWidth, innerHeight); Object.assign(planche.style, { left: plan.x + 'px', top: plan.y + 'px', width: plan.w + 'px', height: plan.h + 'px' })
  const dpr = Math.min(devicePixelRatio || 1, 2); filCanvas.width = innerWidth * dpr; filCanvas.height = innerHeight * dpr; filCanvas.dpr = dpr
  const bas = plan.y + plan.h, zone = innerHeight - bas; legende.style.top = bas + (innerWidth < 560 ? 36 : zone * .5 + 4) + 'px'; legende.style.transform = 'translateY(-50%)'
  boutonSon.style.top = bas + (innerWidth < 560 ? 12 : zone / 2 - 20) + 'px'; garder.style.top = bas + (innerWidth < 560 ? 50 : zone / 2 - 20) + 'px'; boutonSon.style.right = plan.x - 9 + 'px'; garder.style.left = plan.x - 6 + 'px'
}
placer()
couture.garde = .122 / plan.long + .012
let S
try { S = creerScene($('gravure'), couture) } catch (e) { $('secours').hidden = false; throw e } // pas de WebGL : une phrase et une image
const { stage, U } = S, calme = () => stage.reducedMotion
const libre = creerCorde(24), amarre = creerCorde(18), oiseaux = []
const j = { phase: 'intro', t: 0, temps: 0, ancre: null, faits: 0, pour: 0, choc: 0, oeil: 0, paupiere: 0, paupCible: 0, regard: { x: 0, y: 0 }, doigts: null, piqures: 0, vus: false, jour: 0, bouton: { x: 0, y: 0, r: 0, points: 0, vy: 0 }, vent: 0, ventCible: .15, demo: false, defait: 0, fini: 0, tourne: 0 }
const ai = { x: .5, y: -.2, vx: 0, vy: 0, angle: .7, appui: false, tactile: false, souris: null, auto: null, bout: null }
let texte = ''
function dire(s) { if (s === texte) return; texte = s; legende.style.opacity = 0; setTimeout(() => { legende.textContent = s; legende.style.opacity = 1 }, legende.textContent ? 420 : 0) }

// ---- coudre
function choc(f) { j.choc = Math.min(1.6, j.choc + f) }
function envoler(n) { if (calme()) return; for (let i = 0; i < n; i++) oiseaux.push({ x: alea(-.5, .5) * plan.w / plan.U, y: plan.horizon * plan.h / plan.U / 2 + alea(.02, .1), vx: alea(-.12, .12), vy: alea(.10, .24), s: alea(4, 9), t: 0, p: alea(0, 6) }) }
function faireUnPoint(t, tA, tB, coteA) {
  couture.ajouter(borne(t, .015, .985), borne(tA, t - .035, t + .035), borne(tB, t - .035, t + .035), coteA); j.faits++; sons.point(couture.points.length)
  choc(.55); envoler(5); j.tourne += .001; j.vent = Math.min(1, j.vent + .5)
}
function piquer(p, debut) {
  const { t, n } = local(p), cote = n > 0 ? 1 : -1
  if (j.phase === 'bouton' && j.t > 1.2 && debut && Math.hypot(p.x - j.bouton.x, p.y - j.bouton.y) < j.bouton.r * 1.15) return coudreBouton()
  if (j.doigts && j.doigts.age > 1.5 && !j.doigts.pique && Math.abs(t - j.doigts.t) * plan.long < .12 && cote === j.doigts.cote && Math.abs(n) < .24) return piquerDoigts()
  if (j.doigts && Math.abs(t - j.doigts.t) < .08) return
  if (t < -.02 || t > 1.02 || Math.abs(n) < couture.demi(t, cote) + .003) return
  if (!j.ancre) { j.inactif = 0; j.ancre = { cote, t }; sons.pique(j.faits); return }
  if (j.ancre.cote === cote) { if (debut) sons.pique(j.faits); if (debut || !j.doigts) j.ancre.t = t; return } // l'ancre suit la main : le point se fait là où l'on traverse
  if (Math.abs(j.ancre.t - t) > .12) j.ancre.t = t
  let milieu = (j.ancre.t + t) / 2; const avant = j.ancre
  if (j.phase === 'bouton') { j.ancre = { cote, t }; if (j.t > 1.2 && Math.abs(milieu - TB) < .16) coudreBouton(); return }
  const garde = couture.garde // on ne coud pas devant l'œil : le point glisse sur le côté
  if (Math.abs(milieu - TB) < garde) milieu = TB + (milieu < TB ? -garde : garde)
  const pris = () => couture.points.some(q => Math.abs(q.t - milieu) < .032)
  if (pris()) { const g = couture.plusGrand(); if (couture.beance > .01 && Math.abs(g - milieu) < .08) milieu = g } // presque bon : on aide
  if (pris()) { j.ancre = { cote, t }; sons.refus(); if (Math.abs(milieu - TB) < garde * 1.2) { j.paupiere = 0; choc(.2); if (j.vus) dire('L\'œil n\'aima pas qu\'on le pique.') } return }
  const glisse = milieu - (avant.t + t) / 2 // le point entier glisse avec son milieu : aucun bout ne mord sur le bouton
  faireUnPoint(milieu, avant.t + glisse, t + glisse, avant.cote); j.ancre = { cote, t: borne(t, milieu - .035, milieu + .035) }; j.pour++; j.inactif = 0
}
function coudreBouton() { if (j.bouton.points >= 2 || j.t - (j.bouton.dernier ?? -9) < .35) return; j.bouton.dernier = j.t; j.bouton.points++; sons.point(14 + j.bouton.points * 2); choc(.8); if (j.bouton.points === 2) { j.phase = 'aube'; j.t = 0 } }
function piquerDoigts() { j.doigts.pique = true; j.doigts.fuite = 0; j.piqures++; sons.aie(); choc(1.4); envoler(14); j.paupCible = -.1; setTimeout(() => { j.paupCible = .8 }, 900); dire('Il y eut un « aïe » grand comme une vallée.') }
function pointAuto() {
  if (j.phase === 'fini') return tirerLeFil()
  if (j.phase === 'bouton') { const q = depuis(TB, 0); ai.auto = { x: q.x, y: q.y, t: 0, fin: () => coudreBouton() }; return }
  if (j.phase !== 'couture' || ai.auto) return
  if (j.doigts && !j.doigts.pique) { if (j.doigts.age < 1.5) return; const q = depuis(j.doigts.t, j.doigts.cote * .15); ai.auto = { ...q, t: 0, fin: piquerDoigts }; return }
  const t = couture.plusGrand(), cote = j.ancre ? -j.ancre.cote : 1; if (!j.ancre) j.ancre = { cote: -1, t }
  const q = depuis(t, cote * (couture.demi(t, cote) + .07)); ai.auto = { ...q, t: 0, fin: () => { j.ancre.t = t - .012; piquer(depuis(t + .012, cote * (couture.demi(t, cote) + .03)), true) } }
}
function tirerLeFil() { if (j.phase !== 'fini') return; j.phase = 'decoud'; j.t = 0; j.defait = 0; garder.hidden = true; dire('Il ne fallait pas tirer sur le fil.') }

// ---- la main
function position(e) { return versPlan(borne(e.clientX, plan.x, plan.x + plan.w), borne(e.clientY, plan.y, plan.y + plan.h)) }
const eveiller = () => son.unlock().then(() => sons.ambiance()).catch(() => {})
filCanvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return; e.preventDefault(); filCanvas.focus({ preventScroll: true }); document.body.classList.remove('clavier'); try { filCanvas.setPointerCapture(e.pointerId) } catch {}
  ai.tactile = e.pointerType !== 'mouse'; eveiller(); ai.appui = true; ai.souris = position(e); ai.auto = null
  if (j.phase === 'intro' && j.t > 2.2) commencer()
  if (j.phase === 'fini') { const b = libre.p.at(-1), q = versPlan(e.clientX, e.clientY); if (Math.min(...libre.p.slice(8).map(r => Math.hypot(r.x - q.x, r.y - q.y))) < 46 / plan.U) ai.bout = { x: q.x, y: q.y, b } ; return }
  if (['couture', 'bouton'].includes(j.phase)) { ai.x = ai.souris.x; ai.y = ai.souris.y; piquer(ai.souris, true) }
})
filCanvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') ai.tactile = false
  if (ai.bout) { const q = versPlan(e.clientX, e.clientY); ai.bout.px = q.x; ai.bout.py = q.y; if (Math.hypot(q.x - ai.bout.x, q.y - ai.bout.y) > .09) { ai.bout = null; tirerLeFil() } return }
  if (!ai.appui && e.pointerType !== 'mouse') return
  for (const v of e.getCoalescedEvents?.() ?? [e]) { ai.souris = position(v); if (ai.appui && ['couture', 'bouton'].includes(j.phase)) piquer(ai.souris, false) } ai.souris = position(e)
})
for (const n of ['pointerup', 'pointercancel']) filCanvas.addEventListener(n, () => { ai.appui = false; ai.bout = null; eveiller() })
filCanvas.addEventListener('contextmenu', e => e.preventDefault())
addEventListener('keydown', e => { document.body.classList.add('clavier'); if ((e.code === 'Space' || e.key === 'Enter') && !['garder', 'son'].includes(document.activeElement.id)) { e.preventDefault(); if (e.repeat) return; eveiller(); if (j.phase === 'intro' && j.t > 2.2) commencer(); pointAuto() } })
boutonSon.addEventListener('click', () => { eveiller(); son.setMuted(!son.muted); boutonSon.setAttribute('aria-pressed', son.muted); boutonSon.setAttribute('aria-label', son.muted ? 'Remettre le son' : 'Couper le son') })
document.addEventListener('visibilitychange', () => { if (son.ctx) document.hidden ? son.ctx.suspend() : son.ctx.resume() })
addEventListener('resize', () => { placer(); couture.garde = .122 / plan.long + .012; libre.relacher(); amarre.relacher() })
garder.addEventListener('click', () => {
  const W = 1600, k = W / innerWidth, c = document.createElement('canvas'); c.width = W; c.height = Math.round(innerHeight * k); const x = c.getContext('2d'); x.fillStyle = '#EDE3CD'; x.fillRect(0, 0, c.width, c.height)
  j.photo = true; image(.001, j.temps); j.photo = false; x.drawImage($('gravure'), plan.x * k, plan.y * k, plan.w * k, plan.h * k); x.drawImage(filCanvas, 0, 0, c.width, c.height); x.strokeStyle = '#17130F'; x.strokeRect(plan.x * k, plan.y * k, plan.w * k, plan.h * k)
  x.fillStyle = '#17130F'; x.textAlign = 'center'; x.font = `italic ${Math.min(24 * k, W * .04)}px "IM Fell Great Primer"`; x.fillText(`Ciel recousu en ${couture.points.length} points`, W / 2, (plan.y + plan.h + (innerHeight - plan.y - plan.h) * .58) * k)
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mon-ciel-recousu.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }, 'image/jpeg', .92)
})

// ---- l'histoire
function commencer() { if (j.phase !== 'intro') return; couture.ouverture = 1; if (!j.demo) { j.demo = true; j.ancre = { cote: -1, t: .20 } ; faireUnPoint(.2, .19, .21, -1); j.ancre = { cote: 1, t: .21 } } j.phase = 'couture'; j.t = 0; j.pour = 0; dire('Quelqu\'un avait encore du fil.') }
function histoire(dt) {
  j.t += dt; j.inactif = ai.auto ? 0 : (j.inactif ?? 0) + dt; const b = j.bouton
  if (j.phase === 'intro') {
    if (j.t > .9) { if (!j.dechire) { j.dechire = true; sons.dechire(); choc(1.6); envoler(16); dire('Cette nuit-là, le ciel se déchira.'); j.vent = 1 } couture.ouverture = calme() ? 1 : doux((j.t - .9) / 1.1) }
    if (j.t > 2.5 && !j.demo) { const k = doux((j.t - 2.5) / .8), a = depuis(.19, -.16), c = depuis(.215, .15); ai.souris = null; ai.guide = { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k }; if (k >= .75) { j.demo = true; faireUnPoint(.2, .19, .21, -1); j.ancre = { cote: 1, t: .21 } } }
    if (j.t > 4) { ai.guide = null; commencer() }
  }
  if (j.phase === 'couture') {
    if (j.pour >= 1 && j.pour < 3) dire('Le vent n\'aima pas cela.')
    if (j.pour >= 3 && !j.vus) { j.vus = true; j.vuA = j.t; j.paupCible = .85; sons.oeil(); dire('Derrière, quelqu\'un regardait.') }
    if (j.vus && j.t - j.vuA > 3 && (j.pour >= 7 || couture.reste < .2) && !j.piqures && !j.doigts) { const t = TB + (couture.points.at(-1).t < TB ? .13 : -.13); for (const p of couture.points.filter(p => Math.abs(p.t - t) < .06)) { couture.points.splice(couture.points.indexOf(p), 1); sons.lache(p.t * 10) } j.doigts = { t, cote: j.ancre.cote, sortie: 0, age: 0, pique: false }; sons.doigts(); dire('Et de l\'autre côté, on tira.'); choc(.9) }
    if (!j.doigts && j.piqures && (couture.reste < .1 || (couture.plusGrand(), couture.beance < .022))) { j.phase = 'bouton'; j.t = 0; j.paupCible = -.1; const q = depuis(TB, 0); Object.assign(b, { x: q.x, y: q.y, r: 0, points: 0, vy: 0 }); dire('On ne tirait plus. On tendait un bouton.'); sons.bouton() }
  }
  if (j.doigts) {
    const d = j.doigts; d.age += dt
    if (d.pique) { d.fuite += dt; d.sortie = Math.max(0, d.sortie - dt * (d.fuite > .25 ? 2.4 : 0)); if (!d.sortie) j.doigts = null } else { d.sortie = Math.min(1, d.sortie + dt * 1.6); if (d.age > 15) { const p = couture.points.splice(-1)[0]; if (p) sons.lache(p.t * 10); j.piqures = .5; d.pique = true; d.fuite = .3; dire('Un point céda. Il fallut le refaire.') } }
  }
  couture.tire.t = j.doigts?.t ?? couture.tire.t; couture.tire.force += ((j.doigts && !j.doigts.pique ? j.doigts.sortie * (1 + .12 * Math.sin(j.temps * 5)) : 0) - couture.tire.force) * (1 - Math.exp(-7 * dt))
  if (j.phase === 'bouton') { const k = borne((j.t - .3) / 1.1); b.r = .115 * (1 - Math.pow(1 - k, 3)) * (1 + .02 * Math.sin(j.temps * 3)) }
  if (j.phase === 'aube') { couture.boutonCousu = Math.min(1, couture.boutonCousu + dt * 2.4); b.r = .115 + .012 * Math.sin(Math.min(1, j.t / .3) * Math.PI); if (j.t > .55) { if (!j.lever) { j.lever = true; sons.jour(); choc(1.5); envoler(26); dire('Et le jour tint.') } j.jour = Math.min(1, j.jour + dt / (calme() ? .6 : 3.4)) } if (j.t > 6.5) { j.phase = 'fini'; j.t = 0; libre.relacher(); garder.hidden = false; const [un, ...reste] = couture.points; couture.points.splice(0, 99, un, ...reste.sort((a, b) => a.t - b.t)); dire('Surtout, ne pas tirer sur le fil.') } }
  if (j.phase === 'decoud') {
    j.jour = Math.max(0, j.jour - dt / 1.6); j.defait += dt; b.vy -= 1.6 * dt; b.y += b.vy * dt; couture.boutonCousu = Math.max(0, couture.boutonCousu - dt * 3); j.vent = 1
    if (j.defait > .13 && couture.points.length) { j.defait = 0; const p = couture.points.pop(); sons.lache(couture.points.length); choc(.35); void p }
    if (!couture.points.length && j.t > 2.4) { Object.assign(j, { phase: 'couture', t: 0, ancre: null, pour: 0, vus: false, paupCible: -.1, piqures: 0, doigts: null, lever: false }); ai.souris = null; b.r = 0; b.points = 0; j.jour = 0; dire('Le ciel se rouvrit. Tout était à refaire.') }
  }
}

// un trait de patron, en pointillés, quand la main hésite
function indice(ep) {
  const delai = j.pour < 2 ? 1.6 : 4.5, al = borne((j.inactif - delai) * 2); if (!al) return
  const trait = (pts, teinte = '#EDE3CD') => { for (const [c, l] of [['#17130F', ep * 1.3 + 3], [teinte, ep * 1.3]]) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'butt'; g.setLineDash(teinte === '#EDE3CD' ? [ep * 3.2, ep * 2.4] : []); g.lineDashOffset = -j.temps * 26; g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...versEcran(q.x, q.y))); g.stroke() } }
  g.save(); g.globalAlpha = al
  if (j.phase === 'couture' && j.doigts && !j.doigts.pique && j.doigts.sortie > .9) { const d = j.doigts, r = .02 + .006 * Math.sin(j.temps * 6), c = depuis(d.t - d.cote * .5 * .058 / plan.long, d.cote * .146); trait([{ x: c.x - r, y: c.y - r }, { x: c.x + r, y: c.y + r }], '#E0A021'); trait([{ x: c.x - r, y: c.y + r }, { x: c.x + r, y: c.y - r }], '#E0A021') }
  else if (j.phase === 'couture' && !j.doigts) { const t = couture.plusGrand(), c = j.ancre?.cote ?? -1; trait([trou(couture, borne(t - .012), c), trou(couture, borne(t + .012), -c)]) }
  else if (j.phase === 'bouton' && j.t > 1.6) { const b = j.bouton, k = .23 * b.r; trait(b.points ? [{ x: b.x + k, y: b.y + k }, { x: b.x - k, y: b.y - k }] : [{ x: b.x - k, y: b.y + k }, { x: b.x + k, y: b.y - k }]) }
  g.setLineDash([]); g.restore()
}
// ---- une image
function image(dt, t) {
  j.temps = t; histoire(dt); couture.avancer(dt)
  j.choc = Math.max(0, j.choc - dt * 2.6); j.vent += ((j.phase === 'aube' || j.phase === 'fini' ? .05 : .16 + couture.reste * .22) - j.vent) * (1 - Math.exp(-1.4 * dt)); sons.vent(j.vent)
  // l'aiguille
  const dernier = j.ancre ? trou(couture, j.ancre.t, j.ancre.cote) : null
  let but = ai.guide ?? ai.souris
  if (ai.auto) { ai.auto.t += dt; but = ai.auto; if (Math.hypot(ai.x - but.x, ai.y - but.y) < .02 || ai.auto.t > .7) { const f = ai.auto.fin; ai.auto = null; ai.souris = { x: ai.x, y: ai.y }; f() } }
  if (!but) { const q = depuis(.36, .16); but = { x: q.x + Math.sin(t * 1.3) * .012, y: q.y + Math.sin(t * 1.9) * .016 } }
  const k = 1 - Math.exp(-(ai.auto || ai.guide ? 13 : ai.souris ? 34 : 4) * dt), ox = ai.x, oy = ai.y; ai.x += (but.x - ai.x) * k; ai.y += (but.y - ai.y) * k
  const vx = (ai.x - ox) / dt, vy = (ai.y - oy) / dt, sp = Math.hypot(vx, vy); if (sp > .12) { const a = Math.atan2(vy, -vx); let d = a - ai.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); ai.angle += d * (1 - Math.exp(-Math.min(14, sp * 7) * dt)) }
  // le regard suit l'aiguille
  const o = depuis(TB, 0), rx = borne((ai.x - o.x) * 2.6, -1, 1), ry = borne((ai.y - o.y) * 2.6, -1, 1); j.regard.x += (rx - j.regard.x) * (1 - Math.exp(-7 * dt)); j.regard.y += (ry - j.regard.y) * (1 - Math.exp(-7 * dt))
  const cligne = Math.sin(t * .9) > .985 ? 0 : 1; j.paupiere += (borne(j.paupCible * cligne, 0, 1) - j.paupiere) * (1 - Math.exp(-(j.paupCible * cligne > j.paupiere ? 3.2 : 16) * dt)); j.oeil += ((j.vus && ['couture', 'bouton'].includes(j.phase) ? 1 : 0) - j.oeil) * (1 - Math.exp(-1.6 * dt))
  U.uTemps.value = t; U.uJour.value = j.jour; U.uVent.value = j.vent; U.uOr.value = borne(couture.points.length / 9); U.uOeil.value.set(j.regard.x, j.regard.y, j.paupiere, j.oeil)
  U.uDoigts.value.set(j.doigts?.t ?? .5, j.doigts ? doux(j.doigts.sortie) : 0, j.doigts?.cote ?? 1, j.doigts?.pique ? 1 : 0); U.uBouton.value.set(j.bouton.x, j.bouton.y, j.bouton.r, j.jour); U.uPlis.value = borne(couture.ouverture * 3); U.uPenche.value = calme() ? 0 : j.choc * 2.2
  const s = calme() ? 0 : j.choc * j.choc * .0035; S.cadrer(Math.sin(t * 61) * s, Math.cos(t * 47) * s); S.dessiner(dt, t)
  // le dessus
  const d = filCanvas.dpr, ep = Math.max(3.2, plan.U * .0052); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight)
  for (const b of [...oiseaux]) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt * Math.exp(-b.t * .4); if (b.t > 4) oiseaux.splice(oiseaux.indexOf(b), 1) }
  g.save(); g.beginPath(); g.rect(plan.x, plan.y, plan.w, plan.h); g.clip(); dessinerOiseaux(g, oiseaux); g.restore()
  const pied = S.sommet(), [PX, PY] = versEcran(pied.x, pied.y), taille = Math.max(38, plan.U * .085); j.tourne += sp * dt * .4
  const bobine = versPlan(PX + taille * .52, PY - taille * .62), premier = couture.points[0] ? trou(couture, couture.points[0].tA, couture.points[0].coteA) : dernier ?? { x: ai.x, y: ai.y }
  if (j.phase !== 'intro' || j.t > 2.3) { amarre.avancer(dt, bobine, premier, Math.hypot(bobine.x - premier.x, bobine.y - premier.y) * (plan.paysage ? 1.045 + .02 * Math.sin(t * .8) : 1.006 + .003 * Math.sin(t * .8)), Math.sin(t * 1.7) * .3 * j.vent); brin(g, amarre.ecran(), ep * .85, j.tourne * 60) }
  dessinerCouturiere(g, PX, PY, taille, t, j.tourne, calme() ? 0 : j.vent * .4, borne(ai.y))
  dessinerPoints(g, couture, ep); indice(ep)
  if (j.bouton.points > 0) { const B = j.bouton, c = .23 * B.r, q = (x, y) => versEcran(B.x + x * c, B.y + y * c); if (j.phase !== 'decoud') { brin(g, [q(-1, 1), q(0, 0), q(1, -1)], ep * 1.5); if (B.points > 1) brin(g, [q(1, 1), q(0, 0), q(-1, -1)], ep * 1.5) } }
  if (['fini', 'decoud'].includes(j.phase)) { if (couture.points.length) { const p = couture.points.at(-1), a = trou(couture, p.tB, -p.coteA); libre.avancer(dt, a, ai.bout?.px != null ? { x: ai.bout.px, y: ai.bout.py } : null, plan.paysage ? .3 : .34, Math.sin(t * 1.6) * .22); brin(g, libre.ecran(), ep * 1.1) } }
  if (!['aube', 'fini', 'decoud'].includes(j.phase) && (j.phase !== 'intro' || j.t > 2.3)) {
    const L = plan.U * (ai.appui ? .165 : .175), [X, Y] = versEcran(ai.x, ai.y), chas = versPlan(X + Math.cos(ai.angle) * L * .9, Y + Math.sin(ai.angle) * L * .9)
    const de = dernier ?? bobine; libre.avancer(dt, de, chas, Math.hypot(de.x - chas.x, de.y - chas.y) * 1.02 + .07, Math.sin(t * 2.1) * j.vent * .8); brin(g, libre.ecran(), ep, j.tourne * 60); dessinerAiguille(g, X, Y, ai.angle, L, ai.appui)
  } else if (j.phase === 'fini' && ai.souris && !ai.tactile && !j.photo) { const [X, Y] = versEcran(ai.souris.x, ai.souris.y); g.fillStyle = '#EDE3CD'; g.strokeStyle = '#17130F'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, ai.appui ? 7 : 10, 0, 7); g.fill(); g.stroke() }
}
stage.render = () => {}; stage.onFrame(image); stage.start()
if (import.meta.env.DEV) window.__ciel = { libre, j, couture, ai, plan, depuis, trou, commencer, point: (t) => { const c = j.ancre?.cote ?? 1; if (!j.ancre) j.ancre = { cote: -1, t }; j.ancre.t = t - .012; piquer(depuis(t + .012, -j.ancre.cote * .3), true) }, versEcran, coudreBouton, pointAuto }
