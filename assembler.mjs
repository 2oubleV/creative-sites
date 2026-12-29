#!/usr/bin/env node
// Réunit la galerie et tous les sites de galerie/oeuvres.json dans un seul dossier, prêt à publier.
// node sites/assembler.mjs [dossier] [--construire]   (--construire : npm ci puis npm run build partout, comme en ligne)
import { readFile, rm, cp, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { join, resolve } from 'node:path'

const lancer = promisify(exec), ici = import.meta.dirname, args = process.argv.slice(2)
const sortie = resolve(args.find(a => !a.startsWith('--')) ?? join(ici, '../_site')), construire = args.includes('--construire')
const oeuvres = JSON.parse(await readFile(join(ici, 'galerie/oeuvres.json'), 'utf8')), dossiers = ['galerie', ...oeuvres.map(o => o.id)]

if (construire) await Promise.all(dossiers.map(d => lancer('npm ci --no-audit --no-fund && npm run build', { cwd: join(ici, d), maxBuffer: 1e8 })))
for (const d of dossiers) if (!existsSync(join(ici, d, 'dist/index.html'))) { console.error(`${d} n'est pas construit : ajoute --construire`); process.exit(1) }
for (const o of oeuvres) for (const f of [`${o.id}.mp4`, `${o.id}.jpg`, `${o.id}-petit.jpg`]) if (!existsSync(join(ici, 'galerie/dist/films', f))) { console.error(`il manque le film ${f} : cd sites/galerie && npm run filmer ${o.id}`); process.exit(1) }
await rm(sortie, { recursive: true, force: true }); await mkdir(sortie, { recursive: true })
await cp(join(ici, 'galerie/dist'), sortie, { recursive: true })
for (const o of oeuvres) await cp(join(ici, o.id, 'dist'), join(sortie, o.id), { recursive: true })
console.log(`${dossiers.length} dossiers réunis dans ${sortie}`)
