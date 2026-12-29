# Creative sites

Small non-commercial sites, about everything and nothing, made with Claude.

Online: https://2oublev.github.io/creative-sites/ (the sites are in French)

| Site | The idea | Technique |
|---|---|---|
| [Derrière la toile](https://2oublev.github.io/creative-sites/) (Behind the canvas) | The gallery itself: each title is set in that site's own typeface and opens onto the live site. | Variable fonts and springs, no library |
| [Brestrasbourg](https://2oublev.github.io/creative-sites/brestrasbourg/) | You stretch the name of a French village until it reaches the next one, and the whole country becomes a single word. | Canvas 2D, elastic letters taken from a variable font; communes from geo.api.gouv.fr (ODbL) |
| [Tenir la porte](https://2oublev.github.io/creative-sites/tenir-la-porte/) (Holding the door) | You hold the door for someone who is still much too far away. | Canvas 2D, synthesized sound |
| [Recoudre le ciel](https://2oublev.github.io/creative-sites/recoudre-le-ciel/) (Sewing the sky back up) | The sky has torn; you have a needle and some gold thread left. | Three.js, engraving computed in a shader |
| [Plein phares](https://2oublev.github.io/creative-sites/plein-phares/) (High beams) | You light up a sentence on highway signs, and see how a text AI understands a word. | Three.js, real answers from the CamemBERT model |
| [Nonpareilles](https://2oublev.github.io/creative-sites/nonpareilles/) (Sprinkles) | You shake a dome full of sugar beads, and a neural network makes them fall back into a cake: how an AI makes an image. | Three.js, a real small diffusion model computed in shaders |

Each site has its own folder: Vite without a framework, fully static.

To work on one of them:

```bash
cd plein-phares
npm install
npm run dev
```

A push to `main` builds everything and puts it online on GitHub Pages.

## Adding a site to the gallery

1. Build it in its own folder (`npm run build`).
2. Add one entry to `galerie/oeuvres.json`: title, sentence, technique, year, `style` (typeface, weight, colors, vertical framing of the film) and what to play while filming.
3. If the typeface is new: install its `@fontsource` package in `galerie` and add one line to `src/commun/polices.css`.
4. Film it: `cd galerie && npm run filmer <name>` (needs ffmpeg and Chrome). It also uses the `creative-review` skill, installed in `~/.claude/skills/`. This writes the loop and the two stills.

The layout rearranges itself (tried with 40 sites), and the deployment reads the same file: nothing else to edit. To see everything together: `node assembler.mjs --construire`, then serve `_site`.

## Data

Two sites come with the script that produced their data:

- `plein-phares/outils/attention.py` queries CamemBERT and produces `src/donnees.json`.
- `nonpareilles/outils/entrainer.py` (PyTorch) draws the six cakes in beads, trains the diffusion model and produces `public/modele.bin` and `public/modele.json`.
