// Les faces des panneaux, dessinées dans des canvas : mots, grand panneau brun, panneau à diodes, signaux de voie.
import * as THREE from 'three'
import { pictos, BRUN, CREME } from './pictos.js'

const STYLES = { // fond, texte, liseré : les couleurs de la signalisation française
  bleu: ['#0D4A9E', '#F4F6EE', '#F4F6EE'], vert: ['#12683F', '#F4F6EE', '#F4F6EE'],
  blanc: ['#C2C5BE', '#0B0D12', '#0B0D12'], jaune: ['#F2C200', '#10131A', '#10131A'],
}
const POLICE = "800 150px Overpass, 'Arial Narrow', sans-serif"
function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
export function texture(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t }

export function panneauMot(mot, style) {
  const [fond, encre, lisere] = STYLES[style], [m, mc] = toile(8, 8); mc.font = POLICE
  const large = Math.ceil(mc.measureText(mot).width), W = large + 190, H = 290, [c, x] = toile(W, H)
  x.fillStyle = fond; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 34); x.fill()
  x.strokeStyle = lisere; x.lineWidth = 12; x.beginPath(); x.roundRect(26, 26, W - 52, H - 52, 20); x.stroke()
  x.fillStyle = encre; x.font = POLICE; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(mot, W / 2, H / 2 + 56)
  return { canvas: c, ratio: W / H }
}

// Le grand panneau brun : un cadre, le mot en bas, et au-dessus la zone des lamelles (rect, en coordonnées uv).
export function panneauCible(mot) {
  const W = 1024, H = 1000, [c, x] = toile(W, H)
  x.fillStyle = BRUN; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 44); x.fill()
  x.strokeStyle = CREME; x.lineWidth = 16; x.beginPath(); x.roundRect(30, 30, W - 60, H - 60, 26); x.stroke()
  x.fillStyle = CREME; x.textAlign = 'center'; let t = 170; do { x.font = `800 ${t}px Overpass, 'Arial Narrow', sans-serif`; t -= 6 } while (x.measureText(mot).width > W - 150)
  x.fillText(mot, W / 2, H - 92)
  const z = { x: 78, y: 78, w: W - 156, h: 640 }
  return { canvas: c, ratio: W / H, rect: [z.x / W, 1 - (z.y + z.h) / H, z.w / W, z.h / H] }
}

// Trois faces côte à côte pour les lamelles : sens A, attente, sens B.
export function atlasFaces(a, b) {
  const w = 868, h = 640, [c, x] = toile(w * 3, h)
  ;[a, 'attente', b].forEach((nom, i) => {
    x.save(); x.translate(i * w, 0); x.fillStyle = BRUN; x.fillRect(0, 0, w, h)
    const s = Math.min(w / 400, h / 300) * .94; x.translate(w / 2 - 200 * s, h / 2 - 150 * s); x.scale(s, s); pictos[nom](x); x.restore()
  })
  return c
}

// Panneau à messages variables : des diodes orange sur fond noir.
export function panneauLed() {
  const W = 1024, H = 520, [c, x] = toile(W, H), tex = texture(c)
  function ecrire(mot = '', pct = '') {
    x.fillStyle = '#07080B'; x.beginPath(); x.roundRect(0, 0, W, H, 30); x.fill()
    x.strokeStyle = '#2A2D33'; x.lineWidth = 14; x.beginPath(); x.roundRect(10, 10, W - 20, H - 20, 24); x.stroke()
    x.fillStyle = '#231505'; for (let j = 0; j < 22; j++) for (let i = 0; i < 46; i++) { x.beginPath(); x.arc(52 + i * 20.4, 46 + j * 20.4, 3, 0, 7); x.fill() }
    x.fillStyle = '#FFA21F'; x.textAlign = 'center'; let t = 250; do { x.font = `900 ${t}px Doto, monospace`; t -= 8 } while (x.measureText(mot).width > W - 110)
    x.fillText(mot, W / 2, pct ? 290 : 330); if (pct) { x.font = '900 120px Doto, monospace'; x.fillText(pct, W / 2, 440) }
    tex.needsUpdate = true
  }
  ecrire()
  return { canvas: c, tex, ratio: W / H, ecrire }
}

// Seize petits panneaux pour l'horizon de la fin : les mots de la route et ceux des phrases.
export function atlasLointains() {
  const mots = ['AVOCAT', 'SALADE', 'BOUCHON', 'PÉAGE', 'PHARE', 'GARDIEN', 'ROUTIER', 'TUNNEL', 'MOT', 'SENS', 'VOISIN', 'PHRASE', 'NUIT', 'ROUTE', 'SORTIE', 'LUMIÈRE']
  const w = 512, h = 160, [c, x] = toile(w * 4, h * 4), noms = Object.keys(STYLES)
  mots.forEach((mot, i) => {
    const [fond, encre, lisere] = STYLES[noms[(i * 3 + (i >> 2)) % 4]]; x.save(); x.translate((i % 4) * w, (i >> 2) * h)
    x.fillStyle = fond; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 20); x.fill(); x.strokeStyle = lisere; x.lineWidth = 7; x.beginPath(); x.roundRect(18, 18, w - 36, h - 36, 12); x.stroke()
    x.fillStyle = encre; x.textAlign = 'center'; let t = 96; do { x.font = `800 ${t}px Overpass, 'Arial Narrow', sans-serif`; t -= 4 } while (x.measureText(mot).width > w - 80); x.fillText(mot, w / 2, h / 2 + t * .38); x.restore()
  })
  return c
}

// Signaux de voie : croix rouge (fermée) et flèche verte (ouverte), en diodes.
export function atlasSignaux() {
  const S = 256, [c, x] = toile(S * 2, S)
  for (const i of [0, 1]) {
    x.save(); x.translate(i * S, 0); x.fillStyle = '#050608'; x.fillRect(0, 0, S, S); x.lineWidth = 34; x.lineCap = 'round'
    if (!i) { x.strokeStyle = '#FF2A1C'; x.beginPath(); x.moveTo(62, 62); x.lineTo(194, 194); x.moveTo(194, 62); x.lineTo(62, 194); x.stroke() }
    else { x.strokeStyle = '#2BE36B'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(128, 50); x.lineTo(128, 200); x.moveTo(66, 138); x.lineTo(128, 204); x.lineTo(190, 138); x.stroke() }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3; x.strokeStyle = '#000'; for (let k = 8; k < S; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, S); x.moveTo(0, k); x.lineTo(S, k); x.stroke() } // la trame des diodes
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#050608'; x.fillRect(0, 0, S, S); x.restore()
  }
  return c
}
