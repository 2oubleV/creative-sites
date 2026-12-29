import { garder, relire } from './oeuvres.js'
// Le son s'allume au premier geste que le navigateur accepte, sauf si on l'a coupé une autre fois.
export function creerBouton(bouton, sons) {
  let muet = relire('galerie-son') === 'non', reveille = false
  sons.preparer()
  const dire = () => { bouton.textContent = reveille && !muet ? 'Couper le son' : 'Activer le son' }
  async function reveiller() { if (reveille) return; reveille = true; sons.couper(muet); try { await sons.reveiller() } catch { reveille = false } dire() }
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, e => { if (!e.target.closest?.('#' + bouton.id)) reveiller() }, true)
  bouton.onclick = async () => { muet = reveille ? !muet : false; garder('galerie-son', muet ? 'non' : 'oui'); await reveiller(); sons.couper(muet); dire(); if (!muet) sons.temoin() }
}
