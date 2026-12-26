// Perspective à un point de fuite. Unités : mètres. z = 0 au seuil, z croît vers le fond du couloir.
export const C = {
  mur: '#8FC7A9', porte: '#E5412D', jour: '#FFD84A', encre: '#1B2152', peau: '#F5A3B7', papier: '#F4F7F2',
  // surimpressions : les mêmes encres posées l'une sur l'autre
  murBas: '#64A48F', murFond: '#CFE6D3', plafond: '#B4DBC1', sol: '#79B59B', solBis: '#558F82', bois: '#3F7D76',
  porteOmbre: '#B42C2B', jourOmbre: '#F0B92E', sapin: '#23605F', peauOmbre: '#DD7F9B', papierOmbre: '#C9D6D2',
}
export const OEIL = 1.9
export const RECUL = 6.5
export const vue = { w: 0, h: 0, dpr: 1, s0: 1, W: 4, H: 3.3, cx: 0, cy: 0, marge: 12, z: 0, x: 0, saut: 0, roulis: 0 }

export function mesurer(w, h) {
  const marge = Math.round(Math.max(10, Math.min(w, h) * .02))
  const utileW = w - marge * 2, utileH = h - marge * 2
  const s0 = Math.min(utileH * .9 / 3.3, utileW * .9 / 2.5)
  const W = Math.min(4.7, utileW * .9 / s0), H = Math.min(4.7, utileH * .9 / s0)
  const haut = marge + (utileH - H * s0) * .55
  Object.assign(vue, { w, h, s0, W, H, marge, cx: w / 2, cy: haut + (H - OEIL) * s0 })
}
export const ech = z => vue.s0 * RECUL / (z - vue.z + RECUL)
export const prox = () => vue.z - RECUL + .35
export const px = (x, z) => vue.cx + (x - vue.x) * ech(z)
export const py = (y, z) => vue.cy + vue.saut * vue.s0 - (y - OEIL) * ech(z)

// polygone de points [x, y, z]
export function poly(g, pts) {
  g.beginPath()
  for (let i = 0; i < pts.length; i++) {
    const [x, y, z] = pts[i]
    i ? g.lineTo(px(x, z), py(y, z)) : g.moveTo(px(x, z), py(y, z))
  }
  g.closePath()
}
export const hasard = graine => () => { graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const doux = v => { v = borne(v); return v * v * (3 - 2 * v) }
