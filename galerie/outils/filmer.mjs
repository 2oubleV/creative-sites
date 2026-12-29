#!/usr/bin/env node
// Filme un site en train d'être joué, et en fait une boucle courte pour la galerie.
// node outils/filmer.mjs [id ...]   (sans id : tous les sites de oeuvres.json)
// Il faut : les sites construits (dist), ffmpeg, et Chrome ou le Chromium de Playwright.
// Dans oeuvres.json, "film" dit quoi cacher, quoi jouer avant de filmer, puis pendant :
//   {"wait":ms} {"move":[x,y]} {"down":[x,y]} {"up":true} {"key":"Space"}   (positions de 0 à 1)
// --controle garde une planche d'images dans outils/controle/ pour vérifier d'un coup d'œil.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises'
import { existsSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, extname, resolve, sep, dirname } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ici = dirname(fileURLToPath(import.meta.url)), galerie = join(ici, '..'), sites = join(galerie, '..')
const { chromium } = createRequire(join(sites, '../skills/creative/creative-review/scripts/play.mjs'))('playwright-core')
const L = 1280, H = 800, IPS = 24, FONDU = .6
const args = process.argv.slice(2), controle = args.includes('--controle'), voulus = args.filter(a => !a.startsWith('--'))
const oeuvres = JSON.parse(await readFile(join(galerie, 'oeuvres.json'), 'utf8')).filter(o => !voulus.length || voulus.includes(o.id))

function navigateur() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const cache = join(homedir(), 'Library/Caches/ms-playwright'), app = 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
  const la = existsSync(cache) ? readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => b.split('-')[1] - a.split('-')[1]).map(d => join(cache, d, app)).find(existsSync) : null
  return la ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync)
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' }
const serveur = createServer(async (q, r) => {
  const [, id, ...reste] = decodeURIComponent(new URL(q.url, 'http://x').pathname).split('/'), racine = join(sites, id, 'dist')
  let f = resolve(racine, reste.join('/') || 'index.html')
  if (!f.startsWith(racine + sep)) return r.writeHead(403).end()
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)) } catch { r.writeHead(404).end() }
})
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok))
const chrome = await chromium.launch({ executablePath: navigateur(), headless: true, args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
await mkdir(join(galerie, 'public/films'), { recursive: true })

for (const o of oeuvres) {
  const film = o.film ?? {}, duree = film.duree ?? 6, l = 1280, h = 800
  const page = await chrome.newPage({ viewport: { width: l, height: h } }), cdp = await page.context().newCDPSession(page)
  await page.goto(`http://127.0.0.1:${serveur.address().port}/${o.id}/`, { waitUntil: 'load' })
  if (film.cacher) await page.addStyleTag({ content: `${film.cacher}{visibility:hidden!important}` })
  const jouer = async pas => { for (const p of pas ?? []) {
    if (p.move) await page.mouse.move(p.move[0] * l, p.move[1] * h, { steps: 24 })
    if (p.down) { await page.mouse.move(p.down[0] * l, p.down[1] * h); await page.mouse.down() }
    if (p.up) await page.mouse.up()
    if (p.key) await page.keyboard.press(p.key, { delay: 80 })
    if (p.wait) await page.waitForTimeout(p.wait)
  } }
  await jouer(film.avant ?? [{ wait: 3000 }])
  const images = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { images.push({ t: metadata.timestamp, data }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: l, maxHeight: h })
  await Promise.all([jouer(film.pendant), page.waitForTimeout((duree + FONDU + .3) * 1000)])
  await cdp.send('Page.stopScreencast'); await page.close()

  const tmp = join(tmpdir(), 'film-' + o.id); await rm(tmp, { recursive: true, force: true }); await mkdir(tmp, { recursive: true })
  let liste = ''
  for (let i = 0; i < images.length; i++) { await writeFile(join(tmp, `${i}.jpg`), Buffer.from(images[i].data, 'base64')); liste += `file '${i}.jpg'\nduration ${((images[i + 1]?.t ?? images[i].t + .04) - images[i].t).toFixed(4)}\n` }
  await writeFile(join(tmp, 'liste.txt'), liste)
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a])
  ff('-f', 'concat', '-safe', '0', '-i', join(tmp, 'liste.txt'), '-vf', `fps=${IPS},scale=${L}:${H}:flags=lanczos`, '-c:v', 'libx264', '-crf', '8', join(tmp, 'brut.mp4'))
  // la fin fond dans le début : la boucle ne saute pas
  const boucle = `[0]split[a][b];[a]trim=${FONDU}:${duree + FONDU},setpts=PTS-STARTPTS,fps=${IPS}[c];[b]trim=0:${FONDU},setpts=PTS-STARTPTS,fps=${IPS}[d];[c][d]xfade=transition=fade:duration=${FONDU}:offset=${duree - FONDU},format=yuv420p[v]`
  const sortie = join(galerie, 'public/films', o.id)
  ff('-i', join(tmp, 'brut.mp4'), '-filter_complex', boucle, '-map', '[v]', '-an', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'veryslow', '-crf', '26', '-maxrate', '4500k', '-bufsize', '9000k', '-g', '48', '-movflags', '+faststart', sortie + '.mp4')
  // deux images fixes prises au même instant : la grande pour l'estampe de devant, la petite pour la vue d'ensemble
  const pose = String(film.pose ?? duree / 2)
  ff('-ss', pose, '-i', sortie + '.mp4', '-frames:v', '1', '-q:v', '3', sortie + '.jpg')
  ff('-ss', pose, '-i', sortie + '.mp4', '-frames:v', '1', '-vf', 'scale=480:-1:flags=lanczos', '-q:v', '4', sortie + '-petit.jpg')
  if (controle) { await mkdir(join(ici, 'controle'), { recursive: true }); ff('-i', sortie + '.mp4', '-vf', 'fps=1.5,scale=420:-1,tile=3x3', '-frames:v', '1', join(ici, 'controle', o.id + '.png')) }
  await rm(tmp, { recursive: true, force: true })
  console.log(o.id, images.length, 'images,', Math.round((await stat(sortie + '.mp4')).size / 1024), 'Ko')
}
await chrome.close(); serveur.close()
