#!/bin/sh
# Construit les sites et les met en ligne sur https://2oublev.github.io/skills/
# Ce dépôt est privé : les pages construites partent dans le dépôt public 2oubleV/2oublev.github.io, dossier skills/.
# sh sites/publier.sh [--essai]   (--essai : construit dans _site sans rien envoyer)
set -e
cd "$(dirname "$0")/.."
rm -rf _site
if [ -f sites/assembler.mjs ]; then
  node sites/assembler.mjs _site --construire
else
  mkdir _site
  cp sites/index.html _site/
  for p in sites/*/package.json; do
    s=$(basename "$(dirname "$p")")
    (cd "sites/$s" && npm ci --no-audit --no-fund && npm run build)
    cp -r "sites/$s/dist" "_site/$s"
  done
fi
[ -f _site/index.html ] || { echo "pas de page d'accueil dans _site" >&2; exit 1; }
[ "$1" = "--essai" ] && { echo "prêt dans _site, rien n'est envoyé"; exit 0; }
public=$(mktemp -d)
git clone -q --depth 1 git@github.com:2oubleV/2oublev.github.io.git "$public"
rm -rf "$public/skills"
cp -r _site "$public/skills"
git -C "$public" add -A
if git -C "$public" diff --cached --quiet; then echo "rien de nouveau"; exit 0; fi
git -C "$public" commit -q -m "Mettre les sites à jour"
git -C "$public" push -q origin main
echo "envoyé : en ligne dans une minute environ"
