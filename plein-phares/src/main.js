// Plein phares : on éclaire les voisins d'un mot, et le modèle dit ce que le mot veut dire.
import { createStage } from './stage.js'
import { creerScene, PAS } from './scene.js'
import { TABLEAUX, MODELE, PART_VIDE } from './tableaux.js'
import { score, combinaison } from './modele.js'
import { son, sons } from './sons.js'
import { PAGES, ETAPES, CONSIGNES } from './pages.js'

const $ = id => document.getElementById(id)
const canvas = $('route'), led = $('led'), temoin = $('temoin'), bSon = $('son'), demi = $('demi'), voile = $('voile')
const page = $('page'), pOui = $('page-oui'), pNon = $('page-non'), fil = $('fil'), mots = $('mots')
await Promise.all([document.fonts.load('800 150px Overpass'), document.fonts.load('900 120px Doto')]).catch(() => {})

let stage
try { stage = createStage(canvas, { maxDpr: 2, fov: 36 }) } catch (e) { $('secours').hidden = false; throw e } // pas de WebGL : une phrase et une image
const S = creerScene(stage, TABLEAUX), { U } = S
const P = stage.pointer; P.x = P.sx = 0; P.y = P.sy = -.2
const borne = (v, a, b) => Math.min(b, Math.max(a, v)), tactile = matchMedia('(pointer: coarse)').matches
document.body.classList.toggle('doigt', tactile)
const depart = () => S.portrait ? 120 : 170 // on arrive de loin, phares éteints
const LOIN = -700 // le portique attend hors de vue tant qu'on n'a pas démarré
const portique = z => { S.placerSignaux(z); S.signaux.forEach(s => { s.visible = z !== LOIN }) }
const GARDE = .8 // secondes pendant lesquelles un panneau reste allumé après le faisceau

const J = { etat: 'noir', k: 0, t: 0, z: 170, x: 0, vx: 0, cote: 0, tenu: 0, trouves: [0, 0], depuis: 0, appel: 0, tenir: 0, leve: 0, plein: 0, allume: -1, trajet: null, bits: -1, vus: new Set(), dit: {}, touches: {}, etage: -1, bout: 0 }
const file = []
const apres = (d, fn) => file.push({ t: d, fn })
// une espace insécable avant « : ? ! » et dans les guillemets : aucun signe ne part seul à la ligne
const soude = t => t.replace(/« /g, '«\u00a0').replace(/ (?=[»:?!])/g, '\u00a0')
function dire(texte) { texte = soude(texte); if (led.textContent === texte) return; led.textContent = texte; led.classList.remove('change'); void led.offsetWidth; led.classList.add('change') }
const nomme = signes => signes.map(s => `« ${TABLEAUX[J.k].blocs[s.bloc].replace(/[,.]/g, '').toUpperCase()} »`).join(' + ')
// l'indice dit les mots à éclairer, et au clavier la touche de chacun
const essai = bons => `ESSAYEZ : ${nomme(bons)}${tactile ? '' : ` (TOUCHE${bons.length > 1 ? 'S' : ''} ${bons.map(s => S.T[J.k].contexte.indexOf(s) + 1).join(' + ')})`}`
const INVITE = tactile ? 'POUR TOUT ÉCLAIRER D\'UN COUP : TOUCHEZ L\'ÉCRAN' : 'POUR TOUT ÉCLAIRER D\'UN COUP : ESPACE OU UN CLIC'

// ---------- Les pages d'explication ----------
// Une page met la route en pause : on lit à son rythme, puis Espace, Entrée ou le bouton pour repartir.
let pageOuverte = null, ZQSD = 'Z Q S D'
navigator.keyboard?.getLayoutMap?.().then(m => { ZQSD = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => (m.get(c) ?? '').toUpperCase()).join(' ').trim() || ZQSD; const z = $('zqsd'); if (z) z.textContent = ZQSD }).catch(() => {})
function ouvrirPage(id, { oui, echap, reprise = false } = {}) {
  const p = PAGES[id]; pageOuverte = { oui, echap: echap ?? oui }
  $('page-sur').textContent = p.sur; $('page-titre').textContent = soude(p.titre); $('page-corps').innerHTML = soude(p.corps)
  $('page-suite').textContent = soude(p.suite ?? ''); $('page-suite').hidden = reprise || !p.suite
  pOui.textContent = reprise ? p.reprise : p.oui; pOui.append(' ', Object.assign(document.createElement('kbd'), { textContent: 'Espace' }))
  pNon.hidden = !p.non || reprise; pNon.textContent = p.non ?? ''
  const z = $('zqsd'); if (z) z.textContent = ZQSD
  J.pause = true; J.touches = {}; if (!page.open) page.showModal(); page.scrollTop = 0; pOui.focus({ preventScroll: true })
}
function fermerPage(fn) { if (!pageOuverte) return; pageOuverte = null; page.close(); J.pause = false; canvas.focus({ preventScroll: true }); fn?.() }
pOui.addEventListener('click', () => fermerPage(pageOuverte?.oui))
pNon.addEventListener('click', () => fermerPage(pageOuverte?.echap))
page.addEventListener('cancel', e => { e.preventDefault(); fermerPage(pageOuverte?.echap) })
const rien = () => {}
function aide() {
  if (pageOuverte) return
  if (J.etat === 'noir') ouvrirPage('intro', { oui: demarrer, echap: rien })
  else if (J.etat === 'bout') ouvrirPage('bilan', { oui: rejouer, echap: rien })
  else ouvrirPage('intro', { reprise: true })
}
$('aide').addEventListener('click', aide)

// ---------- Le rappel des touches et le bandeau de la phrase ----------
const VISIBLES = { noir: 'espace aide son', arrive: 'aide son', trajet: 'aide son', jeu: 'viser mots espace indice aide son', elle: 'viser mots aide son', fin: 'viser mots espace indice aide son', plein: 'aide son', tunnel: 'aide son', bout: 'rejouer aide son' }
const ESPACE = { noir: 'allumer les phares', jeu: 'appel de phares', fin: 'plein phares' }
let cleLegende = '', cleFil = '', puces = [], pSens = null
const etroit = matchMedia('(max-width: 760px)')
function legende() {
  const cle = J.etat + J.k; if (cle === cleLegende) return; cleLegende = cle
  const v = VISIBLES[J.etat].split(' '); for (const li of $('touches').children) li.hidden = !v.includes(li.dataset.t)
  $('t-espace').textContent = ESPACE[J.etat] ?? ''; $('t-n').textContent = S.T[J.k].contexte.length
}
const ecrire = (el, texte) => { if (el.textContent !== texte) el.textContent = texte }
// La phrase, telle que l'IA la voit : un mot éclairé est visible, un mot éteint lui est caché.
function majFil() {
  const montre = ['jeu', 'elle', 'fin'].includes(J.etat); if (fil.hidden === montre) fil.hidden = !montre
  if (!montre) return
  const T = S.T[J.k]
  if (cleFil !== 'k' + J.k) {
    cleFil = 'k' + J.k; puces = []; mots.textContent = ''
    T.signes.forEach(s => {
      const el = document.createElement(s.estCible ? 'span' : 'button'); el.className = s.estCible ? 'mot cible' : 'mot'
      if (s.estCible) { pSens = document.createElement('i'); el.append(T.blocs[s.bloc], pSens) }
      else { const i = puces.length; el.type = 'button'; el.append(Object.assign(document.createElement('kbd'), { textContent: i + 1 }), T.blocs[s.bloc]); el.addEventListener('click', () => viserMot(i)); puces.push({ el, s, vu: null }) }
      mots.append(el, ' ')
    })
  }
  for (const p of puces) { const vu = p.s.lit > .5; if (vu !== p.vu) { p.vu = vu; p.el.classList.toggle('vu', vu); p.el.setAttribute('aria-pressed', vu) } }
  ecrire(pSens, T.trou != null ? (J.bits >= 0 ? `${T.devine[J.bits][0][0]} ?` : '?') : J.cote ? T.noms[J.cote > 0 ? 0 : 1].toLowerCase() : '?')
  ecrire($('etape'), J.etat === 'elle' ? 'Les projecteurs du modèle' : ETAPES[J.k])
  ecrire($('consigne'), CONSIGNES[J.etat === 'elle' ? 'elle' : J.etat === 'fin' ? 'fin' : ['rien', 'un', 'deux'][J.trouves[0] + J.trouves[1]]][etroit.matches ? 1 : 0])
}
function viserMot(i) {
  if (J.pause || !['jeu', 'elle', 'fin'].includes(J.etat)) return
  const s = S.T[J.k].contexte[i]; if (!s) return
  const o = S.ecran(s.centre); P.x = borne(o.x, -1, 1); P.y = borne(o.y, -1, 1)
}
const bonsRestants = () => { const T = S.T[J.k], reste = J.trouves[0] ? J.trouves[1] ? -1 : 1 : 0; return reste < 0 ? null : T.contexte.filter((s, i) => T.recette[reste] >> i & 1) }
function indice() {
  if (J.pause) return
  if (J.etat === 'jeu') { const bons = bonsRestants(); if (!bons) return; bons.forEach(s => { s.eclat = 1 }); J.dit['essai' + J.trouves[0]] = 1; dire(essai(bons)); sons.frisson() }
  else if (J.etat === 'fin') { J.dit.invite = 1; dire(INVITE) }
}
function rejouer() { file.length = 0; demi.hidden = true; sons.reprendre(); demarrer(); canvas.focus({ preventScroll: true }) }

// ---------- Le déroulé ----------
// Au doigt et au clavier, rien ne ramène le faisceau : on le repose sur la route avant chaque phrase, sinon il allume un sens tout seul.
const reposer = () => { if (tactile || document.body.classList.contains('clavier')) { P.x = 0; P.y = -.8 } }
function demarrer() {
  son.unlock().then(() => { sons.contact() }); reposer()
  J.etat = 'arrive'; J.allume = 0; dire(''); portique(-150)
  S.T.forEach(t => { if (t.cible.mat.uniforms.uX) t.cible.mat.uniforms.uX.value = 0; t.cible.led?.ecrire('') })
  rouler(depart(), 0, stage.reducedMotion ? .01 : 4.6, x => 1 - (1 - x) ** 3, () => entrer(0))
}
function rouler(de, vers, duree, courbe, fin, demiChemin) { J.trajet = { de, vers, duree, courbe, fin, demiChemin, t: 0, passe: false } }
function entrer(k) {
  Object.assign(J, { k, t: 0, etat: k === 3 ? 'fin' : 'jeu', trouves: [0, 0], depuis: 0, cote: 0, tenu: 0, x: 0, vx: 0, bits: -1, dit: {} }); J.vus.clear()
  apres(.9, () => dire(TABLEAUX[k].question))
}
function partir(k) {
  J.etat = 'trajet'; dire(''); reposer(); S.T[J.k].contexte.forEach(s => { s.garde = 0 })
  const cible = S.T[k].z
  if (stage.reducedMotion) { fondu('#05070D', () => { J.z = cible; S.placerSignaux(cible - 150); fermer(); entrer(k) }); return }
  rouler(J.z, cible, 5.4, x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, () => entrer(k), () => { S.placerSignaux(cible - 150); fermer() })
  apres(1.5, () => sons.portique())
}
function fondu(couleur, milieu, duree = .35) { voile.style.background = couleur; J.voile = { t: 0, duree, milieu } }
const fermer = () => S.signaux.forEach(s => { s.material.uniforms.uEtat.value = 0 })
function ouvrir(i) { const u = S.signaux[i].material.uniforms; if (u.uEtat.value) return; u.uEtat.value = 1; u.uFlash.value = 1 }

function trouver(i) {
  const T = S.T[J.k]; J.trouves[i] = 1; J.depuis = 0; sons.trouve(i); ouvrir(i ? 2 : 0); T.cible.eclat = 1
  const allumes = T.contexte.filter(s => s.lit > .6); dire(`AVEC ${nomme(allumes.length ? allumes : [T.contexte.reduce((a, b) => a.lit > b.lit ? a : b)])} : ${T.noms[i]}`)
  if (!J.trouves[1 - i]) return
  apres(.7, () => { ouvrir(1); sons.ouvert() })
  T.morale.forEach((m, n) => apres(2.6 + n * 4.4, () => { dire(m); if (m.startsWith('TOUT ALLUMÉ')) { J.tenir = 2.6; sons.appel() } }))
  const k = J.k; apres(2.6 + T.morale.length * 3.8, () => ouvrirPage('apres' + k, { oui: () => k < 2 ? partir(k + 1) : elle() }))
}
// Le modèle montre ses propres projecteurs : ses vrais poids d'attention, étage par étage.
function elle() { J.etat = 'elle'; J.t = 0; J.etage = -1; dire('VOICI SES PROJECTEURS À ELLE : 12 PAR ÉTAGE, SUR 12 ÉTAGES'); for (let i = 0; i < 12; i++) apres(.5 + i * .09, () => sons.projecteur(i)) }
function pleinPhares() {
  const T = S.T[3]; J.etat = 'plein'; J.t = 0; sons.plein(); J.bits = (1 << T.contexte.length) - 1; afficher(T)
  dire('PLEIN PHARES : CHAQUE MOT ÉCLAIRE TOUS LES AUTRES, EN MÊME TEMPS')
  ;[0, 2, 1].forEach((i, n) => apres(.5 + n * .22, () => ouvrir(i)))
  apres(6, () => {
    dire('LE CHAUFFEUR VOIT ENFIN LE BOUT DU TUNNEL'); sons.bout(); J.etat = 'tunnel'
    if (stage.reducedMotion) { apres(2.5, () => fondu('#F6F1E4', bout, 1.2)); return }
    rouler(J.z, J.z - 1500, 6.5, x => x * x, () => fondu('#F6F1E4', bout, 1.4))
  })
}
function bout() {
  Object.assign(J, { etat: 'bout', plein: 0, bout: 0, allume: -1, t: 0 }); U.uOn.value = U.uCodes.value = U.uPlein.value = 0; sons.couper(); S.rayons([])
  portique(LOIN); fermer(); dire('TOUTES CES RÉPONSES VIENNENT D\'UN VRAI MODÈLE DE LANGUE : CAMEMBERT')
  demi.hidden = false; apres(4, () => J.etat === 'bout' && ouvrirPage('bilan', { oui: rejouer, echap: rien })); apres(6, () => J.etat === 'bout' && dire('DEMI-TOUR POUR RECOMMENCER'))
}
function afficher(T) { const [mot, p] = T.devine[J.bits][0]; T.cible.led.ecrire(mot.toUpperCase(), `${Math.max(1, Math.round(p * 100))} %`) }

function action() {
  if (J.pause) return
  if (J.etat === 'noir') demarrer()
  else if (J.etat === 'fin' && J.t > 1.5) pleinPhares()
  else if (['jeu', 'elle', 'fin'].includes(J.etat)) { J.appel = 1; sons.appel() }
}

// ---------- Les gestes ----------
let bas = null
canvas.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, t: performance.now() }; document.body.classList.remove('clavier') })
canvas.addEventListener('click', e => { if (bas && (Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 12 || performance.now() - bas.t > 450)) return; action() })
// Les touches : flèches ou ZQSD pour viser, chiffres pour viser un mot, Espace pour agir, I indice, H aide, M son, R recommencer.
const FLECHES = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' } // par position : ZQSD sur un clavier français
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const bouton = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement, valide = e.key === ' ' || e.key === 'Enter'
  if (pageOuverte) { if (valide && !bouton) { e.preventDefault(); if (!e.repeat) pOui.click() } return }
  if (bouton && valide) return
  const fleche = FLECHES[e.code] ?? (e.key.startsWith('Arrow') ? e.key : null)
  if (fleche) { J.touches[fleche] = 1; document.body.classList.add('clavier'); e.preventDefault(); return }
  if (valide) { e.preventDefault(); if (!e.repeat) action(); return }
  if (e.repeat) return
  const chiffre = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (chiffre) { document.body.classList.add('clavier'); viserMot(chiffre[1] - 1); return }
  const c = e.key.toLowerCase()
  if (c === 'h' || c === '?') aide(); else if (c === 'm') bSon.click(); else if (c === 'i') indice(); else if (c === 'r' && J.etat === 'bout') rejouer()
})
addEventListener('keyup', e => { delete J.touches[FLECHES[e.code] ?? e.key] })
addEventListener('blur', () => { J.touches = {} })
bSon.addEventListener('click', () => { const coupe = !son.muted; son.setMuted(coupe); bSon.setAttribute('aria-pressed', coupe); bSon.setAttribute('aria-label', coupe ? 'Remettre le son' : 'Couper le son'); if (!coupe) son.unlock() })
demi.addEventListener('click', rejouer)

// ---------- Chaque image ----------
const ciel = new (S.lampePos[0].constructor)()
stage.onFrame((dt, t) => {
  U.uT.value = t; if (J.pause) dt = 0 // une page d'explication est ouverte : le temps du jeu s'arrête, la bruine continue
  J.t += dt
  const veille = J.etat === 'noir' || J.etat === 'bout'; if (veille) J.z = depart()
  temoin.classList.toggle('attend', J.etat === 'noir')
  if (J.etat === 'noir' && J.t > 8 && !J.dit.clic) { J.dit.clic = 1; dire(tactile ? 'TOUCHEZ L\'ÉCRAN POUR LES ALLUMER' : 'ESPACE OU UN CLIC POUR LES ALLUMER') }
  for (let i = file.length - 1; i >= 0; i--) if ((file[i].t -= dt) <= 0) file.splice(i, 1)[0].fn()
  legende(); majFil()
  if (J.voile) { const v = J.voile; v.t += dt; const x = v.t / v.duree; if (x >= 1 && v.milieu) { v.milieu(); v.milieu = null } voile.style.opacity = borne(x < 1 ? x : 2.6 - x * 1.6, 0, 1); if (x > 1.7) { J.voile = null; voile.style.opacity = 0 } }

  // les flèches du clavier promènent le faisceau
  const v = 1.15 * dt; if (J.touches.ArrowLeft) P.x -= v; if (J.touches.ArrowRight) P.x += v; if (J.touches.ArrowUp) P.y += v; if (J.touches.ArrowDown) P.y -= v
  P.x = borne(P.x, -1, 1); P.y = borne(P.y, -1, 1)

  // la route
  let vitesse = 0
  if (J.trajet) {
    const r = J.trajet, avant = r.courbe(borne(r.t / r.duree, 0, 1)); r.t += dt; const x = borne(r.t / r.duree, 0, 1), apresC = r.courbe(x)
    J.z = r.de + (r.vers - r.de) * apresC; vitesse = dt ? Math.abs((apresC - avant) * (r.vers - r.de)) / dt / 150 : 0
    if (!r.passe && x > .5) { r.passe = true; r.demiChemin?.() }
    if (J.etat === 'tunnel') J.bout = x
    if (x >= 1) { J.trajet = null; r.fin?.() }
  }
  sons.route(borne(vitesse, 0, 1.4))
  const tremble = stage.reducedMotion ? 0 : .004 + vitesse * .012
  stage.camera.position.set(Math.sin(t * 23) * tremble * .5, 1.25 + Math.sin(t * 31) * tremble, J.z)
  S.cielMat.uniforms.uBout.value = J.bout
  // quand le modèle allume ses projecteurs, on lève un peu les yeux : la plupart visent le ciel
  if (!stage.reducedMotion) { J.leve += ((J.etat === 'elle' && J.t > 1.2 ? 1 : 0) - J.leve) * (1 - Math.exp(-1.6 * dt)); stage.camera.rotation.x = S.tangage + J.leve * (S.portrait ? .03 : .1) }

  // les phares : ils s'allument en hésitant, comme de vieilles ampoules
  if (J.allume >= 0) { J.allume += dt; const a = J.allume, f = a < .07 ? 1 : a < .16 ? .15 : a < .25 ? .9 : a < .31 ? .4 : 1; U.uCodes.value = f; U.uOn.value = a > .45 ? Math.min(1, U.uOn.value + dt * 5) : 0 }
  if (J.tenir > 0) { J.tenir -= dt; J.appel = 1 } // « tout allumé » : on tient l'appel de phares un moment
  J.appel = Math.max(0, J.appel - dt * 4.5); J.plein += ((J.etat === 'plein' || J.etat === 'tunnel' ? 1 : 0) - J.plein) * (1 - Math.exp(-7 * dt))
  U.uPlein.value = Math.max(J.plein, J.appel * .8); temoin.classList.toggle('allume', U.uPlein.value > .25)
  S.viser(P.sx, P.sy)
  for (const s of S.signaux) s.material.uniforms.uFlash.value *= Math.exp(-3 * dt)

  const T = S.T[J.k], jeu = J.etat === 'jeu' || J.etat === 'elle'
  if (J.etat === 'noir' || J.etat === 'bout') return
  // ce que chaque panneau reçoit
  T.contexte.forEach((s, i) => {
    // un panneau éclairé garde la lumière un instant après le passage du faisceau : on peut ainsi en allumer deux
    const direct = S.eclairement(s) * U.uOn.value, avant = s.lit
    if (direct > .8 && (J.etat === 'jeu' || J.etat === 'fin')) s.garde = GARDE; else s.garde = Math.max(0, (s.garde || 0) - dt)
    const c = Math.max(direct, U.uPlein.value, s.garde > 0 || J.tenir > 0 ? 1 : 0)
    s.lit += (c - s.lit) * (1 - Math.exp(-(c > s.lit ? 18 : 7) * dt))
    if (avant < .5 && s.lit >= .5 && J.etat !== 'trajet' && J.etat !== 'arrive') sons.tinte(i)
    s.eclat = Math.max(0, (s.eclat || 0) - dt * 1.6); s.mat.uniforms.uExtra.value = s.eclat * s.eclat * 1.4 + (s.modele || 0) + s.lit * s.lit * .8
  })
  T.cible.eclat = Math.max(0, (T.cible.eclat || 0) - dt * 1.2); T.cible.mat.uniforms.uExtra.value = T.cible.eclat * 1.2
  const lits = T.contexte.map(s => s.lit)

  if (T.scores && (jeu || J.etat === 'trajet')) {
    // le sens que le modèle donne au mot, et les lamelles qui suivent (un ressort, pour qu'elles claquent)
    const sc = score(T.scores, lits), cible = sc >= T.seuil ? 1 : sc <= -T.seuil ? -1 : sc / T.seuil * .42
    for (let h = Math.min(dt, .05); h > 0; h -= 1 / 240) { const p = Math.min(h, 1 / 240); J.vx += ((cible - J.x) * 150 - J.vx * 17) * p; J.x += J.vx * p }
    T.cible.mat.uniforms.uX.value = borne(J.x, -1.04, 1.04); J.score = sc
    const cote = Math.abs(J.x) > .9 ? Math.sign(J.x) : Math.abs(J.x) < .7 ? 0 : J.cote
    if (cote !== J.cote) { J.cote = cote; J.tenu = 0; if (cote && J.etat !== 'trajet') sons.lamelles(cote) }
    if (!cote && Math.abs(J.x) > .12 && Math.random() < dt * 9 * Math.abs(J.x)) sons.frisson()
    if (J.etat === 'jeu') {
      if (cote) { J.tenu += dt; const i = cote > 0 ? 0 : 1; if (J.tenu > .45 && !J.trouves[i]) trouver(i) }
      // les indices : rien, puis un reflet sur les bons panneaux, puis les mots eux-mêmes
      J.depuis += dt; const reste = J.trouves[0] ? J.trouves[1] ? -1 : 1 : 0
      if (reste >= 0) {
        const bons = T.contexte.filter((s, i) => T.recette[reste] >> i & 1)
        if (J.k === 0 && !J.dit.promener && J.depuis > 9 && !J.trouves[0] && !J.trouves[1]) { J.dit.promener = 1; dire('PROMENEZ VOS PHARES SUR LES AUTRES PANNEAUX') }
        if (J.depuis > 17 && Math.floor(J.depuis / 2.4) !== Math.floor((J.depuis - dt) / 2.4)) bons.forEach(s => { s.eclat = 1 })
        if (J.depuis > 36 && !J.dit['essai' + reste]) { J.dit['essai' + reste] = 1; dire(essai(bons)) }
      }
    }
  }

  if (J.etat === 'elle') {
    const debut = 2.4, pas = .72, e = Math.floor((J.t - debut) / pas), A = T.attention, n = T.blocs.length, liste = []
    if (J.t > debut) {
      const moyenne = e >= 12, monte = borne((J.t - debut - (moyenne ? 12 : e) * pas) / .22, 0, 1), fin = borne((debut + 12 * pas + 8 - J.t) / .8, 0, 1)
      if (e !== J.etage && e < 12) { J.etage = e; sons.etage(e); dire(`ÉTAGE ${e + 1} SUR 12`) }
      if (moyenne && J.etage !== 12) { J.etage = 12; sons.ouvert(); dire(`${Math.round(PART_VIDE * 10)} FAISCEAUX SUR 10 VISENT LE VIDE : LE DÉBUT ET LA FIN DE LA PHRASE`); apres(4, () => dire('ELLE NE REGARDE PAS COMME NOUS. MAIS CACHEZ-LUI UN MOT, ET TOUT CHANGE.')); apres(8.2, () => { T.contexte.forEach(s => { s.modele = 0 }); S.rayons([]); ouvrirPage('apres3', { oui: () => partir(3) }) }) }
      const recu = new Array(n).fill(0)
      for (let h = 0; h < 12; h++) {
        const w = moyenne ? A[0][h].map((_, j) => A.reduce((s, et) => s + et[h][j], 0) / 12) : A[e][h]
        T.signes.forEach(s => { if (!s.estCible && w[s.bloc] > .05) { liste.push({ lampe: h, vers: s.centre, a: Math.min(1, w[s.bloc] * 1.5) * monte * fin }); recu[s.bloc] += w[s.bloc] } })
        const vide = w[n] + w[n + 1]; if (vide > .05) { ciel.copy(S.lampePos[h]); ciel.x += (h - 5.5) * 9; ciel.y += 150; ciel.z -= 60 + (h % 3) * 30; liste.push({ lampe: h, vers: ciel.clone(), a: vide * .8 * monte * fin }) }
      }
      T.contexte.forEach(s => { s.modele = Math.min(1.6, recu[s.bloc] * 1.1) * monte * fin })
      if (J.etat === 'elle') S.rayons(liste)
    }
  }

  if (J.etat === 'fin') {
    const bits = combinaison(lits)
    if (bits !== J.bits) { J.bits = bits; afficher(T); sons.devine(); J.vus.add(bits) }
    if (!J.dit.invite && J.t > 7 && (J.vus.size >= 6 || J.t > 18)) { J.dit.invite = 1; dire(INVITE) }
  }
})

dire('ALLUMEZ VOS PHARES'); portique(LOIN)
stage.camera.position.set(0, 1.25, J.z)
stage.start()
canvas.focus({ preventScroll: true })
ouvrirPage('intro', { oui: demarrer, echap: rien })
if (import.meta.env.DEV) window.__phares = { J, S, P, T: TABLEAUX, action, partir, entrer, MODELE }
