// Ébauches de mise en page : trois façons de présenter les mêmes sites.
const STYLES = {
  brestrasbourg: { y: 14, fond: '#5C8BFF', encre: '#111111', police: 'Flex', graisse: 900, largeur: 110, casse: 1 },
  'tenir-la-porte': { fond: '#FFD84A', encre: '#E5412D', police: 'Any', graisse: 850, largeur: 125, casse: 1 },
  'recoudre-le-ciel': { y: 38, fond: '#EDE3CD', encre: '#17130F', police: 'Fell', graisse: 400 },
  'plein-phares': { fond: '#0B0E16', encre: '#FF9A1A', police: 'Doto', graisse: 900, casse: 1 },
  nonpareilles: { fond: '#4A2039', encre: '#F3C9CF', police: 'Bodoni', graisse: 500 },
}
const base = (await fetch('/oeuvres.json').then(r => r.json())).map(o => ({ ...o, ...STYLES[o.id], mot: STYLES[o.id].casse ? o.titre.toUpperCase() : o.titre, film: `/films/${o.id}.mp4`, image: `/films/${o.id}.jpg` }))
const n = +new URLSearchParams(location.search).get('n') || base.length
export const oeuvres = Array.from({ length: n }, (_, i) => ({ ...base[i % base.length], i }))
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
export const styleDe = o => `font-family:${o.police};font-weight:${o.graisse};font-stretch:${o.largeur || 100}%`
await Promise.all(base.map(o => document.fonts.load(`${o.graisse} 80px ${o.police}`, o.mot)))
// la boîte exacte de l'encre d'un mot, pour 100 px de corps
const z = document.createElement('canvas').getContext('2d')
export function mesure(o) { z.font = `${o.graisse} 100px ${o.police}`; z.fontStretch = 'normal'; const s = document.createElement('span'); s.style.cssText = styleDe(o) + ';position:absolute;visibility:hidden;white-space:nowrap;font-size:100px'; s.textContent = o.mot; document.body.append(s); const w = s.offsetWidth; s.remove(); const m = z.measureText(o.mot); return { w, haut: m.actualBoundingBoxAscent, bas: m.actualBoundingBoxDescent } }
const ici = location.pathname.split('/').pop().replace('.html', ''), nav = document.createElement('nav'); nav.id = 'choix'
nav.innerHTML = [['bandeaux', '1. Bandeaux'], ['plongee', '2. Plongée'], ['mur', '3. Mur']].map(([f, t]) => `<a href="${f}.html"${f === ici ? ' class="ici"' : ''}>${t}</a>`).join(''); document.body.append(nav)
export const entrer = o => { location.href = `/${o.id}/` }
