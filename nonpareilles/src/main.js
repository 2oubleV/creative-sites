import './style.css'
import { createStage } from './stage.js'
import { createSound } from './sound.js'
import { creerReseau } from './reseau.js'
import { creerScene } from './scene.js'
import { pages, NOMS, ETAPES, CONSIGNES, SUITE_INSISTANCE, SUITE_INSISTANCE_0 } from './pages.js'

const $ = id => document.getElementById(id)
const tactile = matchMedia('(pointer: coarse)').matches
document.body.classList.toggle('doigt', tactile)
const etroit = matchMedia('(max-width: 760px)')
const DUREE = 2, PAS = 30, PLEIN = .93, ZONE = [.15, .45]   // secondes pour une secousse complète ; pas de débruitage ; seuil d'une secousse « à fond »

const requete = new URLSearchParams(location.search)
const [modele, tampon] = await Promise.all([fetch('./modele.json').then(r => r.json()), fetch('./modele.bin').then(r => r.arrayBuffer())])
const poids = new Float32Array(tampon)
let stage
try { stage = createStage($('scene'), { fov: 22, maxDpr: 2 }) } catch (e) { $('secours').hidden = false; throw e } // pas de WebGL du tout
const cote = +requete.get('p') || (tactile || Math.min(innerWidth, innerHeight) < 600 ? 96 : 128)
const R = creerReseau(stage.renderer, modele, poids, cote)
if (!R) { $('secours').hidden = false; throw new Error('rendu en nombres flottants indisponible') }
const S = creerScene(stage, R, modele)
const sound = createSound({ volume: .42 })
const PAGES = pages(modele, R.n)

// ---------- L'état du jeu ----------
const J = {
  etat: 'retombe',          // 'secoue' (on tient), 'retombe' (le réseau travaille), 'pose' (un gâteau est servi)
  etape: 0, pause: true, premier: true,
  tenu: 0, d: 0, phase: Math.random() * 6.28, mix: 1, tremble: 0, saut: 0, repos: 0,
  melange: [[0, 1]], insistance: 2, ajout: false,
  sous: [[0, 1]],           // ce qu'il y a sous la cloche
  cours: null, pasTotal: PAS, vu0: false, vuMax: false, indice: '', attente: 0,
}
const calme = stage.reducedMotion || requete.has('calme')
S.calme = calme
const cadence = calme ? 3 : 1    // passes du réseau par image : un pas dure 6 images, ou 2 en mode calme
const libre = () => J.etape >= 5
const permis = () => ({ etiquettes: J.etape >= 1, insistance: J.etape >= 3, melange: J.etape >= 4, meme: J.etape >= 1 })
const nomDe = m => m.map(([k]) => NOMS[k]).join(' × ')
const pareil = (a, b) => a.length === b.length && a.every(([k]) => b.some(([q]) => q === k))

// ---------- Le son ----------
let crepite = null
const PENTA = [0, 2, 4, 7, 9]
const note = (n, base = 523.25) => base * 2 ** ((PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12)
function ouvrirSon() { sound.unlock().then(() => { if (!crepite && sound.ctx) crepite = sound.bed({ freq: 5200, q: .7, type: 'highpass' }) }) }
function carillon() { sound.pluck(1318.5, { peak: .2, decay: 1.3 }); setTimeout(() => sound.pluck(1046.5, { peak: .2, decay: 1.6 }), 190) }

// ---------- Secouer, relâcher ----------
function debut() {
  if (J.pause || J.etat === 'secoue') return
  ouvrirSon()
  R.cours = null; J.etat = 'secoue'; J.tenu = 0; J.d = 0; J.mix = 1; J.indice = ''; J.repos = 0
  document.body.classList.add('tenu')
  sound.thud({ freq: 170, peak: .28, decay: .12 })
}
function fin() {
  if (J.etat !== 'secoue') return
  document.body.classList.remove('tenu')
  if (J.d < .06) {            // un simple tapotement : rien n'a bougé
    J.d = 0; sound.pluck(2400, { peak: .08, decay: .06, type: 'sine' })
    if (R.niveau > 0) retomber(J.cours ? J.cours.force : R.niveau); else { J.etat = 'pose'; J.indice = tactile ? 'Gardez le doigt appuyé pour secouer.' : 'Maintenez appuyé pour secouer.' }
    return
  }
  const avant = J.sous
  R.figer(J.d, J.phase); J.d = 0
  retomber(R.niveau, avant)
  sound.whoosh({ from: 2600, to: 500, peak: .12, time: .5 })
}
function retomber(force, avant = J.sous) {
  J.pasTotal = R.lancer({ melange: J.melange, insistance: J.insistance, pas: PAS })
  J.cours = { melange: J.melange.map(m => [...m]), insistance: J.insistance, force, avant }
  J.etat = 'retombe'; J.mix = 1
}
function meme() {
  if (J.pause || J.etat === 'secoue' || !permis().meme) return
  ouvrirSon(); R.reprendre(); J.indice = ''; retomber(R.niveau)
  sound.whoosh({ from: 500, to: 2600, peak: .1, time: .25 })
}

function fini() {
  J.etat = 'pose'; J.sous = J.cours.melange
  carillon()
  if (J.premier) { J.premier = false; return }
  const c = J.cours
  ranger(c)
  if (libre() || J.attente) return
  const plein = c.force >= PLEIN
  let ok = false
  if (J.etape === 0) { ok = plein; if (!ok) J.indice = 'Pas assez : gardez appuyé jusqu’à ce que la jauge soit pleine.' }
  else if (J.etape === 1) {
    ok = plein && !pareil(c.melange, [[0, 1]])
    if (!ok) J.indice = plein ? 'Choisissez d’abord une autre étiquette que la religieuse.' : 'Secouez à fond : la jauge doit être pleine.'
  } else if (J.etape === 2) {
    const religieuse = pareil(c.melange, [[0, 1]]), autre = !pareil(c.avant, [[0, 1]])
    ok = religieuse && autre && c.force >= ZONE[0] && c.force <= ZONE[1]
    if (!ok) J.indice = !religieuse ? 'Remettez d’abord l’étiquette Religieuse, puis secouez un peu.'
      : !autre ? 'Il y a déjà une religieuse sous la cloche : faites retomber un autre gâteau à fond, puis revenez.'
      : c.force > ZONE[1] ? 'Trop fort : il ne restait presque rien de l’ancien gâteau. Refaites-en un autre, puis visez la zone dorée.' : 'Trop peu : presque rien n’a bougé. Visez la zone dorée.'
  } else if (J.etape === 3) {
    if (plein && c.insistance <= .25) J.vu0 = true
    if (plein && c.insistance >= 4.75) J.vuMax = true
    ok = J.vu0 && J.vuMax
    if (!ok && !plein) J.indice = 'Secouez à fond pour bien voir la différence.'
    else if (!ok && !J.vu0 && !J.vuMax) J.indice = 'Réglez l’insistance tout en bas (0) ou tout en haut (5), puis secouez.'
  } else if (J.etape === 4) {
    ok = plein && c.melange.length === 2
    if (!ok) J.indice = c.melange.length === 2 ? 'Secouez à fond pour voir le mélange.' : tactile ? 'Touchez « Mélanger », puis une seconde étiquette.' : 'Tenez MAJ et tapez un autre chiffre pour ajouter une étiquette.'
  }
  if (ok) { const k = J.etape; J.attente = 1; setTimeout(() => ouvrirPage('apres' + k, { oui: () => suivante(k) }), calme ? 900 : 1700) }
}
function suivante(k) {
  J.attente = 0
  if (k < 4) { J.etape = k + 1; majInterface(); return }
  ouvrirPage('bilan', { oui: () => { J.etape = 5; majInterface() }, non: recommencer, echap: () => { J.etape = 5; majInterface() } })
}
function recommencer() {
  Object.assign(J, { etape: 0, melange: [[0, 1]], insistance: 2, ajout: false, vu0: false, vuMax: false, indice: '', attente: 0, premier: true })
  $('etagere').replaceChildren(); majInterface()
  R.brouiller(J.phase); retomber(1)
}

// ---------- L'étagère ----------
function ranger(c) {
  const f = document.createElement('figure'), im = new Image(), l = document.createElement('figcaption')
  im.src = S.vignette(); im.alt = ''
  l.textContent = c.insistance === 0 ? 'Sans étiquette' : nomDe(c.melange)
  f.append(im, l); $('etagere').prepend(f)
  while ($('etagere').children.length > (innerHeight < 980 ? 5 : 6)) $('etagere').lastChild.remove()
}

// ---------- Les étiquettes et les réglages ----------
function choisir(k, ajout) {
  if (J.pause || !permis().etiquettes) return
  if ((ajout || J.ajout) && permis().melange) {
    const a = J.melange[0][0]
    if (J.melange.length === 2 && J.melange.some(([q]) => q === k)) J.melange = [[J.melange.find(([q]) => q !== k)[0], 1]]
    else if (k !== a) J.melange = [[a, .5], [k, .5]]
  } else J.melange = [[k, 1]]
  J.indice = ''; sound.pluck(note(k, 880), { peak: .09, decay: .12 }); majInterface()
}
function regler(v) {
  if (J.pause || !permis().insistance) return
  J.insistance = Math.max(0, Math.min(5, Math.round(v * 2) / 2)); J.indice = ''
  sound.pluck(note(Math.round(J.insistance * 2), 440), { peak: .07, decay: .1 }); majInterface()
}

const boutons = NOMS.map((nom, k) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'etiq'; b.innerHTML = `<b>${k + 1}</b>${nom}`
  b.addEventListener('click', e => { choisir(k, e.shiftKey); $('scene').focus({ preventScroll: true }) })
  $('etiquettes').append(b); return b
})
$('insistance').addEventListener('input', e => regler(+e.target.value))
$('insistance').addEventListener('change', () => $('scene').focus({ preventScroll: true }))
$('melanger').addEventListener('click', () => { J.ajout = !J.ajout; if (!J.ajout && J.melange.length === 2) J.melange = [[J.melange[0][0], 1]]; majInterface(); $('scene').focus({ preventScroll: true }) })
$('meme').addEventListener('click', () => { meme(); $('scene').focus({ preventScroll: true }) })

function majInterface() {
  const p = permis()
  $('etiquettes').hidden = !p.etiquettes
  $('reglages').hidden = !(p.insistance || p.melange || p.meme)
  $('l-insistance').hidden = !p.insistance; $('melanger').hidden = !p.melange || !tactile; $('meme').hidden = !p.meme
  boutons.forEach((b, k) => { const oui = J.melange.some(([q]) => q === k); b.classList.toggle('choisie', oui); b.setAttribute('aria-pressed', oui) })
  $('insistance').value = J.insistance; $('v-insistance').textContent = String(J.insistance).replace('.', ',')
  $('melanger').setAttribute('aria-pressed', J.ajout)
  $('nom').textContent = nomDe(J.melange); $('nom').classList.toggle('double', J.melange.length > 1)
  $('zone').hidden = J.etape !== 2; $('zone').style.left = ZONE[0] * 100 + '%'; $('zone').style.width = (ZONE[1] - ZONE[0]) * 100 + '%'
  $('etape').textContent = ETAPES[J.etape]
  for (const li of $('touches').children) li.hidden = { etiquettes: !p.etiquettes, insistance: !p.insistance, melange: !p.melange, meme: !p.meme }[li.dataset.t] || false
  mesurer()
}
function mesurer() { S.interface(Math.min(.5, ($('fil').offsetHeight - 14) / innerHeight)) }
new ResizeObserver(mesurer).observe($('fil'))

let dernierTexte = ''
function majTexte() {
  const court = etroit.matches || tactile ? 1 : 0
  let c
  if (J.etat === 'secoue') c = J.etape === 2 ? 'Relâchez dans la zone dorée.' : J.d < 1 ? 'Encore, jusqu’au bout de la jauge…' : 'Relâchez !'
  else if (J.etat === 'retombe') c = J.premier ? 'Le réseau fait retomber les perles…' : 'Le réseau retire le hasard, pas à pas.'
  else if (J.indice) c = J.indice
  else if (J.attente) c = 'Voilà, c’est réussi.'   // la page arrive : ne pas redonner une consigne déjà suivie
  else if (J.etape === 3 && J.vu0 && !J.vuMax) c = SUITE_INSISTANCE[court]
  else if (J.etape === 3 && J.vuMax && !J.vu0) c = SUITE_INSISTANCE_0[court]
  else c = CONSIGNES[J.etape][court]
  const hasard = J.etat === 'secoue' ? Math.acos(Math.min(1, Math.cos(J.d * Math.PI / 2) * Math.cos(R.niveau * Math.PI / 2))) / (Math.PI / 2) : R.niveau
  const pc = Math.round(hasard * 100)
  const etat = J.etat === 'secoue' ? `${pc} % de hasard` : J.etat === 'retombe' ? `Pas ${Math.min(J.pasTotal, (R.cours ? R.cours.pas : J.pasTotal) + 1)} sur ${J.pasTotal} · ${pc} % de hasard` : '0 % de hasard : le gâteau est servi'
  $('niveau').style.width = pc + '%'
  const cle = c + '|' + etat + '|' + J.etat
  if (cle === dernierTexte) return
  dernierTexte = cle
  $('consigne').textContent = c; $('consigne').classList.toggle('indice', J.etat === 'pose' && !!J.indice)
  $('etat').textContent = etat
  $('t-espace').textContent = J.etat === 'secoue' ? 'relâcher : laisser retomber' : 'maintenir : secouer'
  $('touches').querySelector('[data-t=espace]').classList.toggle('vif', J.etat === 'secoue')
}

// ---------- Les pages ----------
const page = $('page'), pOui = $('page-oui'), pNon = $('page-non')
let apres = null
// une espace insécable avant « : ; ? ! » et dans les guillemets : aucun signe ne part seul à la ligne
const soude = t => t.replace(/« /g, '«\u00a0').replace(/ (?=[»:;?!])/g, '\u00a0')
function ouvrirPage(id, { oui, non, echap, reprise } = {}) {
  const p = PAGES[id]; if (page.open) page.close()
  fin()
  $('page-sur').textContent = p.sur; $('page-titre').textContent = soude(p.titre); $('page-corps').innerHTML = soude(p.corps)
  $('page-suite').textContent = reprise ? '' : soude(p.suite || ''); $('page-suite').hidden = reprise || !p.suite
  pOui.textContent = reprise ? p.reprise : p.oui; pNon.hidden = reprise || !p.non; pNon.textContent = p.non || ''
  apres = { oui, non, echap: echap || oui }
  J.pause = true; page.showModal(); page.querySelector('.feuille').scrollTop = 0; pOui.focus()
}
function fermerPage(fn) { J.pause = false; apres = null; if (page.open) page.close(); $('scene').focus({ preventScroll: true }); fn && fn(); majInterface() }
pOui.addEventListener('click', () => { ouvrirSon(); fermerPage(apres && apres.oui) })
pNon.addEventListener('click', () => fermerPage(apres && apres.non))
page.addEventListener('cancel', e => { e.preventDefault(); fermerPage(apres && apres.echap) })
function aide() { if (page.open) return; ouvrirPage('intro', { reprise: true }) }
$('aide').addEventListener('click', aide)

const bSon = $('son')
bSon.addEventListener('click', () => { ouvrirSon(); const coupe = !sound.muted; sound.setMuted(coupe); bSon.setAttribute('aria-pressed', !coupe); bSon.setAttribute('aria-label', coupe ? 'Remettre le son' : 'Couper le son') })

// ---------- Les mains ----------
const scene = $('scene')
scene.addEventListener('pointerdown', e => { if (e.button) return; scene.focus({ preventScroll: true }); debut() })
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, fin)
addEventListener('blur', fin)
document.addEventListener('visibilitychange', () => { if (document.hidden) fin() })
scene.addEventListener('contextmenu', e => e.preventDefault())

addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (page.open) {
    if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement.tagName !== 'A' && document.activeElement !== pNon) { e.preventDefault(); if (!e.repeat) pOui.click() }
    return
  }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) debut(); return }
  if (e.target === $('insistance')) return
  const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code)
  if (m) { choisir(+m[1] - 1, e.shiftKey); return }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowDown') { e.preventDefault(); regler(J.insistance - .5) }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowUp') { e.preventDefault(); regler(J.insistance + .5) }
  else if (e.code === 'KeyR') meme()
  else if (e.key === 'h' || e.key === 'H' || e.key === '?') aide()
  else if (e.key === 'm' || e.key === 'M') bSon.click()
})
addEventListener('keyup', e => { if (e.code === 'Space') { if (!page.open) e.preventDefault(); fin() } })

// ---------- La boucle ----------
stage.onFrame((dt, t) => {
  if (J.etat === 'secoue') {
    J.tenu += dt; J.d = Math.min(1, J.tenu / DUREE); J.phase += dt * (calme ? .5 : 1.9)
    if (sound.pret && Math.random() < dt * (8 + 34 * J.d)) sound.pluck(2600 + Math.random() * 3800, { peak: .025 + .04 * Math.random(), decay: .03 + .04 * Math.random(), type: 'sine' })
  } else if (J.etat === 'retombe') {
    for (let i = 0; i < cadence && R.cours; i++) if (R.avancer()) {
      J.mix = 0
      const c = R.cours; if (c && c.pas % 2 === 0) sound.pluck(note(4 + Math.round(10 * c.pas / c.total), 392) * (1 + (Math.random() - .5) * .03), { peak: .05, decay: .09, type: 'sine' })
    }
    J.mix = Math.min(1, J.mix + cadence / 6)
    if (!R.cours && J.mix >= 1) fini()
  } else if (!J.pause && !calme) {       // personne ne touche : de temps en temps, la cloche frémit toute seule
    J.repos += dt
    if (J.repos > 9) { J.repos = 0; J.saut = 1; sound.pluck(3100, { peak: .03, decay: .2, type: 'sine' }) }
  }
  J.saut = Math.max(0, J.saut - dt * 1.4)
  const viser = J.etat === 'secoue' ? .3 + .7 * J.d : J.saut * .18
  J.tremble += (viser - J.tremble) * (1 - Math.exp(-14 * dt))
  if (crepite) crepite.level(J.etat === 'secoue' ? .03 + .1 * J.d : 0)
  S.maj(dt, t, { d: J.d, phase: J.phase, mix: J.mix, tremble: J.tremble, saut: J.saut, forme: 1 - Math.max(R.niveau, J.d) })
  majTexte()
})

// ---------- Départ : la première religieuse retombe pendant qu'on lit ----------
R.brouiller(J.phase); retomber(1); majInterface()
ouvrirPage('intro', {})
stage.start()

// Pour les essais : l'état du jeu, et la comparaison du calcul avec PyTorch.
window.__nonpareilles = {
  J, R,
  controle() {
    const T = creerReseau(stage.renderer, modele, poids, 4); let pire = 0
    for (const c of modele.controle) { const v = T.verifier(c.x, c.t, c.etiquette); c.v.forEach((a, i) => { pire = Math.max(pire, Math.abs(a - v[i])) }) }
    return pire
  },
}
