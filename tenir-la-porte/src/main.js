import { C, vue, mesurer, ech, px, py, prox, borne, doux, RECUL } from './vue.js'
import { porte, RAD, tetes, dessinerCouloir, dessinerLumiere, dessinerFond, dessinerPorte, dessinerFacade, surPorte, PLAQUE, eclaire, lumiere, regler, HUBLOT } from './decor.js'
import { dessinerActeur, TYPES, dessinerMain } from './acteurs.js'
import { VAGUES } from './histoire.js'
import { dire, avancer, vider } from './mots.js'
import { son, sons } from './sons.js'

const canvas = document.getElementById('scene'), g = canvas.getContext('2d', { alpha: false })
const annonce = document.getElementById('annonce'), boutonSon = document.getElementById('son')
const media = matchMedia('(prefers-reduced-motion: reduce)'); let calme = media.matches
media.addEventListener('change', e => { calme = e.matches })
const alea = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.random() * l.length | 0]

let jeu, tenu = false, souris = null, temps = 0, vitesse = 1
const main = { x: 0, y: 0, ferme: 0, s: 1 }

function nouveau() {
  vider(); tetes.length = 0; document.getElementById('mots').style.clipPath = ''
  vue.z = 0; vue.x = 0; vue.saut = 0
  porte.angle = 82; porte.vitesse = 0
  jeu = { etat: 'intro', t: 0, touche: false, acteurs: [], vague: -1, fond: 90, fatigue: 0, vexes: [], passes: [], premier: null, secousse: 0, attente: 0, fondOuvert: 0, vit: 0, foulee: 0, temps: 0, battement: 0, photo: 0, rideau: 0, splat: 0 }
  ajouter({ type: 'commis', z: 5.2, intro: true })
  ajouter({ type: 'escargot', z: 64, x: -.32, patient: true })
}
function ajouter(o) {
  const T = TYPES[o.type]
  jeu.acteurs.push({ phase: Math.random(), v: 0, bras: 0, etat: 'court', t: 0, pas: 0, squash: 0, dit: 1 + Math.random() * 2, vexe: false, merci: false, ...o, T, x: (o.x ?? HUBLOT.u - .5) * vue.W })
}
function vagueSuivante() {
  jeu.vague++
  const v = VAGUES[jeu.vague]
  if (!v) { jeu.etat = 'vide'; jeu.t = 0; return }
  jeu.fondCible = v.fond
  for (const a of v.acteurs) if (a.type === 'escargot') { const e = jeu.acteurs.find(b => b.type === 'escargot'); if (e) { e.patient = false; e.presse = Math.max(1, e.z / 14) } } else ajouter(a)
  const tete = jeu.acteurs.at(-1); if (jeu.vague < 5) annonce.textContent = `Quelqu'un arrive de très loin.`
  jeu.cortege = !!v.cortege
}

// ---- le geste
function appuyer() {
  if (tenu) return; tenu = true
  son.unlock().then(() => sons.ambiance()).catch(() => {})
  if (jeu.etat === 'photo') { if (jeu.photo > 2.2 && !jeu.rideau) { jeu.rideau = .001; sons.ouvre() } return }
  if (jeu.etat === 'fond' || jeu.etat === 'course') return
  if (!jeu.touche) jeu.touche = true
  sons.ouvre(); porte.vitesse = Math.max(porte.vitesse, 160); jeu.elan = .4 // un simple tap ouvre déjà en grand
}
function lacher() { if (!tenu) return; tenu = false; son.unlock().then(() => sons.ambiance()).catch(() => {}); if (jeu.etat === 'jeu' || jeu.etat === 'intro' || jeu.etat === 'vide') sons.relache() }
canvas.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); canvas.focus({ preventScroll: true }); document.body.classList.remove('clavier'); try { canvas.setPointerCapture(e.pointerId) } catch {} souris = [e.clientX, e.clientY]; appuyer() })
canvas.addEventListener('pointermove', e => { souris = [e.clientX, e.clientY] })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, e => { if (e.pointerType !== 'mouse') souris = null; lacher() })
canvas.addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('mouseleave', () => { souris = null })
addEventListener('keydown', e => { document.body.classList.add('clavier'); if ((e.code === 'Space' || e.key === 'Enter') && document.activeElement !== boutonSon) { e.preventDefault(); if (!e.repeat) appuyer() } })
addEventListener('keyup', e => { if (e.code === 'Space' || e.key === 'Enter') lacher() })
addEventListener('blur', lacher)
document.addEventListener('visibilitychange', () => { if (document.hidden) lacher(); if (son.ctx) document.hidden ? son.ctx.suspend() : son.ctx.resume() })
boutonSon.addEventListener('click', () => { son.unlock().then(() => sons.ambiance()); son.setMuted(!son.muted); boutonSon.setAttribute('aria-pressed', son.muted); boutonSon.setAttribute('aria-label', son.muted ? 'Remettre le son' : 'Couper le son') })

// ---- la porte
function bougerPorte(dt) {
  const intro = jeu.etat === 'intro' && !jeu.touche
  jeu.elan = Math.max(0, (jeu.elan ?? 0) - dt)
  const ouverte = (tenu || jeu.elan > 0) && ['jeu', 'intro', 'vide'].includes(jeu.etat) || intro && jeu.t < 1.75 || ['fond', 'course', 'splat'].includes(jeu.etat)
  porte.tenue = ouverte
  if (ouverte) {
    const mou = Math.max(0, jeu.fatigue - .5) * 9, cible = 80 - mou
    for (let r = dt; r > 0; r -= 1 / 240) { const h = Math.min(r, 1 / 240); porte.vitesse += ((cible - porte.angle) * 95 - porte.vitesse * 11) * h; porte.angle += porte.vitesse * h }
    if (porte.angle > 86) { porte.angle = 86; if (porte.vitesse > 60) { sons.mur(); jeu.secousse = 1; for (let m = 0; m < 4; m++) if (Math.random() < .3) curieux(m) } porte.vitesse *= -.3 }
  } else if (porte.angle > 0) {
    let v = porte.angle > 16 ? 36 : 14
    if (intro) v = porte.angle > 38 ? 30 : jeu.t < 7.5 ? Math.sin(temps * 5) * 5 : 9
    porte.vitesse += (-v - porte.vitesse) * (1 - Math.exp(-7 * dt)); porte.angle += porte.vitesse * dt
    if (porte.angle <= 0) { porte.angle = 0; porte.vitesse = 0; sons.loquet() }
  }
}
function curieux(m, duree = 2.2) { const cote = Math.random() < .5 ? -1 : 1; if (tetes.length < 7 && !tetes.some(t => t.m === m && t.cote === cote)) tetes.push({ m, cote, v: 0, t: 0, duree: duree * alea(.8, 1.3), retard: m * .12 }) }

// ---- les gens
const zPorte = x => (x + vue.W / 2) * Math.tan(Math.min(porte.angle, 88) * RAD)
const barre = x => porte.L * Math.cos(porte.angle * RAD) > x + vue.W / 2 - .4
function bougerActeurs(dt) {
  jeu.acteurs.sort((a, b) => a.z - b.z)
  let file = 0
  for (const a of jeu.acteurs) {
    a.t += dt; a.squash = Math.max(0, a.squash - dt * 2.2)
    const T = a.T, dehors = a.z < 0
    let v = a.patient ? (a.z > 14 ? .85 : 0) : T.v * (a.presse ?? 1) * (jeu.cortege && !a.vexe ? 1 : porte.tenue ? 1 : 1.3)
    a.bras += ((!a.patient && T.bras !== false && !dehors && a.z > 5 && (a.t < 2.4 || !porte.tenue) ? 1 : 0) - a.bras) * (1 - Math.exp(-9 * dt))
    // porte assez ouverte : on se décale pour passer, on ne reste jamais coincé derrière un bras fatigué
    const passage = porte.angle > 55
    if (passage && !dehors && a.z < 12) { const bord = porte.L * Math.cos(porte.angle * RAD) - vue.W / 2 + .45; if (a.x < bord) a.x += (bord - a.x) * (1 - Math.exp(-3 * dt)) }
    const bloque = !passage && barre(a.x) && !dehors, arret = zPorte(a.x) + .32 + file * .85
    if (bloque && a.z > zPorte(a.x) - .2) {
      if (a.z <= arret + .02) {
        if (a.etat === 'court' && porte.angle < 40 && !file && porte.vitesse <= 0) {
          a.etat = 'ecrase'; a.squash = 1; a.t = 0; jeu.secousse = 1.4; sons.ecrase(); porte.angle = Math.min(porte.angle, 6)
          for (let m = 0; m < 5; m++) curieux(m)
          if (jeu.touche && !a.intro) { a.vexe = true; if (!jeu.vexes.includes(a.type)) jeu.vexes.push(a.type); annonce.textContent = 'La porte se ferme au nez de quelqu\'un.' }
        } else if (a.etat === 'court') a.etat = 'attend'
        a.z += Math.max(0, arret - a.z) * Math.min(1, dt * 30); v = 0 // la porte qui s'ouvre repousse
      } else v = Math.min(v, (a.z - arret) * 12 + .3)
      file++
      if (a.etat !== 'court') { a.toc = (a.toc ?? 1.6) - dt; if (a.toc < 0 && file === 1 && porte.angle < 1) { a.toc = alea(2.2, 3.4); a.cogne = .4; sons.toc() } }
    } else if (a.etat !== 'court') a.etat = 'court'
    if (a.cogne > 0) a.cogne -= dt
    a.v += (v - a.v) * (1 - Math.exp(-8 * dt))
    a.z -= a.v * dt
    if (a.v > .1) { a.phase += a.v / T.foulee * dt } 
    const p = Math.floor(a.phase * 2); if (p !== a.pas && a.v > .1) { a.pas = p; const f = .75 * Math.exp(-Math.max(0, a.z) / 13); T.pas === 'couic' ? sons.couic(f) : jeu.cortege && !T.sonore ? sons.pas(f * .35, T.grave) : sons.pas(f, T.grave ?? 1) }
    if (a.type === 'escargot' && !a.patient && !dehors) a.x += (.1 * vue.W - a.x) * (1 - Math.exp(-.35 * dt))
    if (dehors) a.x += (vue.W * .5 + 1.2 - a.x) * (1 - Math.exp(-1.6 * dt))
    parler(a, dt)
  }
  jeu.acteurs = jeu.acteurs.filter(a => { if (a.z > -RECUL + .9) return true; if (!a.intro) jeu.passes.push(a.type); return false })
}
const teteDe = a => () => [px(a.x, a.z), py(a.T.h + .22, a.z)]
function parler(a, dt) {
  if (!a.merci && a.z < 1.1 && (a.z < 0 || porte.angle > 55 || !barre(a.x))) {
    a.merci = true; if (!jeu.premier && !a.intro) jeu.premier = a.type
    if (a.vexe) { sons.merci(a.T.ton, .8, true); dire(choix(['…', 'hmpf', 'bravo']), { suivre: teteDe(a), taille: Math.max(26, vue.s0 * .16), large: 90, duree: 1.1, petit: true }); return }
    const mot = choix(a.T.merci ?? ['merci', 'merci bien', 'merci !']); sons.merci(a.T.ton ?? 140, jeu.cortege ? .5 : 1)
    const max = Math.min(vue.s0 * (jeu.cortege ? .3 : .46), vue.w * (vue.w > vue.h ? .44 : .74) / (mot.length * .9)), p = [0, 0], tete = teteDe(a)
    dire(mot, { suivre: m => { if (m.t < .28 || !p[0]) { const q = tete(); p[0] = q[0]; p[1] = Math.max(q[1], vue.h * .16) } return p }, taille: m => max * (.45 + .55 * doux(m.t / .3)), large: m => 50 + 100 * doux((m.t - .04) / .34), gras: 900, duree: jeu.cortege ? .75 : 1.15, penche: alea(-5, 2) })
    return
  }
  if (a.merci || a.patient || a.etat !== 'court' || jeu.cortege && Math.random() > .2) return
  a.dit -= dt
  if (a.dit < 0 && a.z > 9 && a.z < 60) {
    a.dit = alea(2.2, 3.8)
    dire(choix(porte.tenue ? a.T.loin ?? ['j\'arrive', 'merci merci', 'désolé', 'pardon', 'j\'arrive j\'arrive'] : ['attendez !', 'la porte !', 'hep !']), { suivre: teteDe(a), taille: Math.max(17, vue.s0 * .085), large: 80, gras: 700, duree: 1.1, petit: true })
  }
}

// ---- le déroulé
function avancerHistoire(dt) {
  jeu.t += dt; jeu.fond += ((jeu.fondCible ?? jeu.fond) - jeu.fond) * (1 - Math.exp(-1.2 * dt))
  jeu.fatigue = borne(jeu.fatigue + (tenu ? dt / 34 : -dt / 5), 0, 1.6)
  const marcheurs = jeu.acteurs.filter(a => !a.patient)
  if (jeu.etat === 'intro' && (jeu.t > 1.5 || jeu.touche)) { if (jeu.vague < 0) vagueSuivante(); if (jeu.touche) jeu.etat = 'jeu' }
  else if (jeu.etat === 'jeu' && jeu.vague < VAGUES.length && !marcheurs.some(a => a.z > (VAGUES[jeu.vague + 1] ? 4 : -9)) && (porte.angle > 30 || !marcheurs.some(a => a.z > 0))) vagueSuivante()
  if (jeu.cortege) {
    jeu.temps -= dt
    const f = jeu.acteurs.find(a => a.T.fanfare)
    if (jeu.temps <= 0) { jeu.temps += .39; if (f) sons.marche(jeu.battement++, .75 * Math.exp(-Math.max(0, Math.abs(f.z) - 2) / 32)) }
    if (Math.random() < dt * 1.6) curieux(1 + Math.random() * 6 | 0, 3)
  }
  if (jeu.etat === 'vide' && jeu.t > 2.4) { jeu.etat = 'fond'; jeu.t = 0; jeu.cortege = false; sons.grince(); annonce.textContent = 'Le couloir est vide. Tout au bout, quelqu\'un te tient la porte. Garde appuyé pour courir.' }
  if (jeu.etat === 'fond') {
    jeu.fondOuvert = doux(jeu.t / .7); jeu.fondCible = undefined
    if (jeu.t > .9 && !jeu.appel) { jeu.appel = 1; appelFond('allez-y !') }
    if (jeu.t > 6 && jeu.appel === 1) { jeu.appel = 2; appelFond('je vous en prie') }
    if (tenu && jeu.t > 1.7) { jeu.etat = 'course'; jeu.t = 0 }
  }
  if (jeu.etat === 'course') courir(dt)
  if (jeu.etat === 'splat') {
    jeu.vit = 0
    if (jeu.t > 2.1) { jeu.fondOuvert = doux((jeu.t - 2.1) / .4); if (jeu.t > 2.6) { jeu.etat = 'course'; jeu.pardonne = true } }
  }
  if (jeu.etat === 'photo') {
    const avant = jeu.photo; jeu.photo += dt
    if (avant < 1.6 && jeu.photo >= 1.6) { jeu.eclair = 1; sons.photo(); annonce.textContent = 'Dehors, tout le monde t\'attendait pour la photo. Appuie pour recommencer.' }
    jeu.eclair = Math.max(0, (jeu.eclair ?? 0) - dt * 2.4)
    if (jeu.rideau) { jeu.rideau += dt / .55; if (jeu.rideau > 1.12) { sons.loquet(); nouveau() } }
  }
}
const appelFond = mot => dire(mot, { suivre: () => [px(0, jeu.fond), py(2.9, jeu.fond)], taille: () => Math.max(20, vue.s0 * .1), large: 80, gras: 700, duree: 1.7, petit: true })
function courir(dt) {
  const reste = jeu.fond - vue.z + RECUL, forcer = jeu.pardonne || reste < 4.5
  jeu.vit += ((tenu || forcer ? 17.5 : 0) - jeu.vit) * (1 - Math.exp(-(tenu ? 1.1 : 3) * dt))
  jeu.reel = (jeu.reel ?? 0) + jeu.vit * dt
  jeu.foulee += jeu.vit / 5.4 * dt
  if (calme) { while (jeu.reel > 11 || jeu.reel > 0 && reste < 14) { vue.z += Math.min(11, jeu.reel, Math.max(.05, reste - .7)); jeu.reel = Math.max(0, jeu.reel - 11); if (reste < 14) break } } else { vue.z += jeu.reel; jeu.reel = 0 }
  vue.x += (.28 * borne(1 - reste / 90) - vue.x) * (1 - Math.exp(-2 * dt))
  const p = Math.floor(jeu.foulee * 2); if (p !== jeu.dernierPas) { jeu.dernierPas = p; sons.pas(.6, .8) }
  vue.saut = calme ? 0 : Math.abs(Math.sin(jeu.foulee * Math.PI * 2)) * .05 * borne(jeu.vit / 8)
  jeu.presse = (jeu.presse ?? 2.2) - dt
  if (jeu.presse < 0 && reste > 22) { jeu.presse = 2.6; appelFond(choix(['prenez votre temps', 'y a pas le feu', 'je tiens, je tiens'])) }
  if (jeu.vexes.length && !jeu.pardonne && reste < 3.4) { jeu.etat = 'splat'; jeu.t = 0; vider(); jeu.fondOuvert = 0; vue.z = jeu.fond + RECUL - 1.9; vue.saut = 0; jeu.secousse = 2.4; sons.ecrase(); return }
  if (reste < .8) { jeu.etat = 'photo'; jeu.photo = 0; vider(); vue.z = 0; vue.x = 0; vue.saut = 0; tenu = false; dire('merci', { suivre: () => [vue.w / 2, vue.h * (vue.w > vue.h ? .19 : .21)], taille: () => Math.min(vue.w * (vue.w > vue.h ? .185 : .165), vue.h * .16), large: m => 50 + 100 * doux(m.t / .9), gras: 900, duree: 1e9 }); sons.merci(150, 1) }
}

// ---- dessiner
function acteur(a, l) {
  if (a.z < prox() + .3) return
  const s = ech(a.z), lum = a.z < 0 || eclaire(a.x, a.z, l), H = a.T.h
  if (lum && a.z > 0) { // ombre longue, vers le fond
    g.fillStyle = C.sapin; g.beginPath(); const lg = 5, d = .28 * (a.T.large ?? 1)
    g.moveTo(px(a.x - d, a.z), py(0, a.z)); g.lineTo(px(a.x + d, a.z), py(0, a.z)); g.lineTo(px(Math.min(vue.W / 2, a.x + d + lg * .16), a.z + lg), py(0, a.z + lg)); g.lineTo(px(a.x - d + lg * .16, a.z + lg), py(0, a.z + lg)); g.fill()
  }
  g.save(); g.translate(px(a.x, a.z), py(0, a.z)); g.scale(s, s)
  if (a.squash > 0) { const k = a.squash * a.squash; g.scale(1 + k * .25, 1 - k * .06) }
  dessinerActeur(g, a, lum || a.etat !== 'court' && a.z < 1.4 ? null : C.encre, temps); g.restore()
}
function devant(a) { return a.z < 0 || a.z < zPorte(a.x) && !barre(a.x) || a.x + vue.W / 2 > porte.L * Math.cos(porte.angle * RAD) && a.z < porte.L * Math.sin(porte.angle * RAD) }
function cadre() {
  const m = vue.marge; g.fillStyle = C.papier; g.beginPath(); g.rect(0, 0, vue.w, vue.h); g.rect(m, m, vue.w - 2 * m, vue.h - 2 * m); g.fill('evenodd')
}
function dessiner(dt) {
  const { dpr, w, h } = vue; g.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (jeu.etat === 'photo') { photo(); cadre(); return }
  jeu.secousse = Math.max(0, jeu.secousse - dt * 3.2)
  const tr = calme ? 0 : jeu.secousse * jeu.secousse * 7 + Math.max(0, jeu.fatigue - .45) * 3 * (tenu ? 1 : 0)
  g.fillStyle = C.jour; g.fillRect(0, 0, w, h)
  g.save(); g.translate(Math.sin(temps * 71) * tr, Math.cos(temps * 59) * tr * .7)
  const course = ['fond', 'course', 'splat'].includes(jeu.etat)
  dessinerCouloir(g, jeu.fond, temps, calme); dessinerLumiere(g, jeu.fond)
  dessinerFond(g, jeu.fond, jeu.fondOuvert)
  if (course) hoteDuFond()
  const l = lumiere(), tri = jeu.acteurs // du plus loin au plus près
  for (let i = tri.length - 1; i >= 0; i--) if (!devant(tri[i])) acteur(tri[i], l)
  dessinerPorte(g, null)
  for (let i = tri.length - 1; i >= 0; i--) if (devant(tri[i]) && tri[i].z >= 0) acteur(tri[i], l)
  dessinerFacade(g)
  for (let i = tri.length - 1; i >= 0; i--) if (tri[i].z < 0) acteur(tri[i], l)
  bras(dt, course)
  g.restore(); cadre()
}
function hoteDuFond() {
  const type = jeu.vexes[0] ?? jeu.premier ?? 'monsieur', T = TYPES[type], z = jeu.fond, s = ech(z)
  if (s < 0) return
  g.save()
  if (jeu.etat === 'splat' && jeu.fondOuvert === 0) { g.beginPath(); g.arc(px(.25, z), py(1.75, z), .4 * s, 0, 7); g.clip(); g.fillStyle = C.jour; g.fillRect(0, 0, vue.w, vue.h); g.translate(px(.25, z), py(1.75 - 1.56 * (T.h < 1.5 ? .55 : 1), z)) } else g.translate(px(-.62, z), py(0, z))
  g.scale(s, s)
  dessinerActeur(g, { T, type, phase: 0, bras: jeu.etat === 'fond' ? .5 + .5 * Math.sin(temps * 9) : 0, etat: jeu.vexes.length ? 'attend' : 'photo', vexe: jeu.vexes.length > 0, squash: 0, t: 9, v: 0 }, null, temps); g.restore()
}
function bras(dt, course) {
  const k = 1 - Math.exp(-(porte.tenue ? 26 : 13) * dt), intro = jeu.etat === 'intro' && !jeu.touche
  if (course) { if (jeu.etat !== 'splat') for (const c of [-1, 1]) { const e = Math.sin(jeu.foulee * Math.PI * 2) * c, X = vue.cx + c * vue.s0 * .95, Y = vue.h - vue.marge + vue.s0 * (.42 - .72 * borne(jeu.vit / 6) * (.35 + .65 * (.5 + .5 * e))); dessinerMain(g, X, Y, vue.s0 * .62, X + c * vue.s0 * .5, vue.h + vue.s0 * .7, 1, c, 0) } return }
  const [x, y, z] = surPorte(PLAQUE.u * porte.L, PLAQUE.v), cible = porte.tenue
  let X, Y, S
  if (cible) { X = px(x, z); Y = py(y, z); S = Math.max(ech(z), vue.s0 * .42) * 1.0; const tr = calme ? 0 : Math.max(0, jeu.fatigue - .35) * 9; X += Math.sin(temps * 47) * tr; Y += Math.cos(temps * 53) * tr }
  else if (souris && !intro) { [X, Y] = souris; S = vue.s0 * .62 }
  else { const tape = calme ? 0 : Math.max(0, Math.sin(temps * 2.6)) ** 6; X = px(x, z) + vue.s0 * (.3 - .28 * tape); Y = py(y, z) + vue.s0 * (.62 - .56 * tape); S = vue.s0 * (.68 - .06 * tape) }
  if (!main.x) { main.x = X; main.y = Y; main.s = S }
  main.x += (X - main.x) * k; main.y += (Y - main.y) * k; main.s += (S - main.s) * k; main.ferme += ((cible ? 1 : 0) - main.ferme) * k
  dessinerMain(g, main.x, main.y, main.s, vue.cx - vue.W * vue.s0 * .1, vue.h + vue.s0 * .5, main.ferme, -1, porte.angle)
}
function photo() {
  const { w, h, marge } = vue; g.fillStyle = C.jour; g.fillRect(0, 0, w, h)
  const sol = h * .86; g.fillStyle = C.jourOmbre; g.fillRect(0, sol - h * .05, w, h); g.fillStyle = C.encre; g.fillRect(0, sol - h * .05, w, 3)
  const gens = [...new Set([...jeu.passes, 'escargot'])].map(t => ({ t, T: TYPES[t] })).sort((a, b) => b.T.h - a.T.h)
  const haut = w / h < 1, rangs = haut ? 5 : 2, large = p => .5 + .42 * (p.T.large ?? 1)
  const total = gens.reduce((n, p) => n + large(p), 0), lignes = [[]]; let l = 0
  for (const p of gens) { if (l + large(p) / 2 > total / rangs && lignes.length < rangs) { lignes.push([]); l = 0 } lignes.at(-1).push(p); l += large(p) }
  const larg = Math.max(...lignes.map(r => r.reduce((n, p) => n + large(p), 0))) + .3, marche = haut ? .92 : .74
  const s = Math.min((w - marge * 4) / larg, h * .62 / (2.6 + (lignes.length - 1) * marche))
  lignes.forEach((rang, r) => {
    const banc = lignes.length - 1 - r, bas = sol - banc * s * marche, ordre = rang.map((x, i) => [x, (i % 2 ? 1 : -1) * Math.ceil(i / 2)]).sort((a, b) => a[1] - b[1]).map(e => e[0])
    if (banc) { const L = larg * s; g.fillStyle = C.encre; g.fillRect(w / 2 - L / 2, bas - .03 * s, L, (marche + .06) * s); g.fillStyle = r % 2 ? C.bois : C.murBas; g.fillRect(w / 2 - L / 2 + 3, bas - .03 * s + 3, L - 6, (marche + .06) * s - 6); g.fillStyle = C.papier; g.fillRect(w / 2 - L / 2 + 3, bas - .03 * s + 3, L - 6, .1 * s) }
    let x = -ordre.reduce((n, p) => n + large(p), 0) / 2
    ordre.forEach((p, i) => {
      const X = w / 2 + (x + large(p) / 2) * s, saute = calme ? 0 : Math.max(0, Math.sin(borne((jeu.photo - .1 - i * .06 - r * .1) / .4) * Math.PI)) * .3; x += large(p)
      g.save(); g.translate(X, bas); g.scale(s, s); if (!banc) { g.fillStyle = C.jourOmbre; g.beginPath(); g.ellipse(0, .01, .42 * (p.T.large ?? 1), .07, 0, 0, 7); g.fill() } g.translate(0, -saute)
      dessinerActeur(g, { ...p, type: p.t, phase: 0, bras: 0, etat: 'photo', vexe: jeu.vexes.includes(p.t), squash: 0, t: 9, v: 0, x: 0 }, null, temps + i * 1.7); g.restore()
    })
  })
  if (jeu.eclair > 0) { g.globalAlpha = jeu.eclair ** 2 * (calme ? .3 : 1); g.fillStyle = C.papier; g.fillRect(0, 0, w, h); g.globalAlpha = 1 }
  if (jeu.rideau) { document.getElementById('mots').style.clipPath = `inset(0 0 0 ${Math.min(100, doux(jeu.rideau) * 100)}%)`; g.fillStyle = C.porte; g.fillRect(0, 0, w * doux(jeu.rideau), h); g.fillStyle = C.encre; g.fillRect(w * doux(jeu.rideau) - 4, 0, 10, h) } else document.getElementById('mots').style.clipPath = ''
}

// ---- taille, grain, boucle
function taille() {
  const w = innerWidth, h = innerHeight; mesurer(w, h); regler()
  vue.dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(w * vue.dpr); canvas.height = Math.round(h * vue.dpr); main.x = 0
}
function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'), im = k.createImageData(256, 256), d = im.data
  for (let i = 0; i < d.length; i += 4) { const r = Math.random(), blanc = r > .55; d[i] = blanc ? 244 : 27; d[i + 1] = blanc ? 247 : 33; d[i + 2] = blanc ? 242 : 82; d[i + 3] = r > .965 ? 120 : r > .55 ? 16 : r < .012 ? 70 : 10 }
  k.putImageData(im, 0, 0); document.getElementById('grain').style.background = `url(${c.toDataURL()}) 0 0 / 192px`
}
let avant = 0
function boucle(ms) {
  requestAnimationFrame(boucle)
  const reel = Math.min(.05, (ms - avant) / 1000 || 0); avant = ms
  for (let i = 0; i < vitesse; i++) { temps += reel; bougerPorte(reel); bougerActeurs(reel); avancerHistoire(reel); avancerTetes(reel) }
  dessiner(reel); avancer(reel * vitesse, vue.w)
}
function avancerTetes(dt) { for (const t of [...tetes]) { t.t += dt; const vis = t.t > t.retard && t.t < t.duree + t.retard; t.v += ((vis ? 1 : 0) - t.v) * (1 - Math.exp(-14 * dt)); if (t.t > t.duree + t.retard + .6) tetes.splice(tetes.indexOf(t), 1) } }
addEventListener('resize', () => { const W = vue.W; taille(); for (const a of jeu.acteurs) a.x *= vue.W / W })
if (import.meta.env.DEV) window.__jeu = { get: () => jeu, vite: v => { vitesse = v }, porte, vue, vagueSuivante, aller: n => { jeu.acteurs = jeu.acteurs.filter(a => a.patient); jeu.vague = n - 1; jeu.etat = 'jeu'; jeu.touche = true }, fin: (passes, vexes = []) => { jeu.acteurs = []; jeu.passes = passes; jeu.vexes = vexes; jeu.etat = 'vide'; jeu.t = 2; jeu.touche = true }, photo: (p, v = []) => { jeu.acteurs = []; jeu.passes = p; jeu.vexes = v; jeu.etat = 'course'; jeu.fondOuvert = 1; jeu.pardonne = true; vue.z = jeu.fond + RECUL - 1 }, types: () => Object.keys(TYPES) }
taille(); grain(); nouveau(); requestAnimationFrame(boucle)
