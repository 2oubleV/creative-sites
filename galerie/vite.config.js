import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs'
import { join, extname, resolve, sep } from 'node:path'

const sites = resolve(import.meta.dirname, '..')
// OEUVRES=autre.json permet d'essayer la galerie avec une autre liste, par exemple quarante œuvres.
const lire = () => JSON.parse(readFileSync(process.env.OEUVRES ?? join(import.meta.dirname, 'oeuvres.json'), 'utf8'))
const sur = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Les œuvres sont écrites dans la page à la construction : elles existent sans JavaScript et pour les moteurs de recherche.
const oeuvre = (o, i) => { const s = o.style ?? {}, titre = s.capitales ? o.titre.toUpperCase() : o.titre
  const css = `--fond:${s.fond ?? '#111'};--encre:${s.encre ?? '#fff'};--police:'${s.police ?? 'Roboto Flex Variable'}';--graisse:${s.graisse ?? 700};--pente:${s.italique ? 'italic' : 'normal'}`
  return `<a class="oeuvre" id="o-${sur(o.id)}" data-id="${sur(o.id)}" data-pose="${o.film?.pose ?? (o.film?.duree ?? 6) / 2}" data-cadrage="${s.cadrage ?? 50}" data-largeurs="${s.largeurs ?? ''}" data-fond="${sur(s.fond ?? '#111')}" data-encre="${sur(s.encre ?? '#fff')}" href="./${sur(o.id)}/" style="${sur(css)}" draggable="false">
<b class="mot" aria-label="${sur(o.titre)}">${sur(titre)}</b><span class="vue"><img src="./films/${sur(o.id)}${i ? '-petit' : ''}.jpg" alt="" width="1280" height="800" draggable="false"${i > 3 ? ' decoding="async"' : ''}></span>
<span class="phrase">${sur(o.phrase.replace(/ ([:;!?])/g, '\u00a0$1'))}</span><small class="technique">${sur(o.technique)}, ${sur(o.annee)}</small></a>` }
const oeuvres = { name: 'oeuvres', transformIndexHtml: html => html.replace('<!--oeuvres-->', () => lire().map(oeuvre).join('\n')) }

// En développement, les autres sites sont servis depuis leur dossier dist, comme en ligne.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }
const voisins = {
  name: 'voisins',
  configureServer(serveur) {
    serveur.middlewares.use((q, r, suite) => {
      const [, id, ...reste] = decodeURIComponent(q.url.split('?')[0]).split('/')
      if (!lire().some(o => o.id === id)) return suite()
      const racine = join(sites, id, 'dist'), f = resolve(racine, reste.join('/') || 'index.html')
      if (!f.startsWith(racine + sep) || !existsSync(f) || !statSync(f).isFile()) return suite()
      r.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); createReadStream(f).pipe(r)
    })
  },
}
export default { base: './', build: { assetsInlineLimit: 0 }, plugins: [oeuvres, voisins] }
