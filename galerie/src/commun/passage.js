// Le passage : le vrai site est chargé dans la page, sous l'image qui s'envole.
export function creerPassage(boite, echap) {
  let cadre = null, id = null, attente = null
  const P = {
    preparer(nom, titre) {
      if (id === nom && cadre) return attente
      P.vider(); id = nom
      const c = cadre = document.createElement('iframe'); c.title = titre; c.allow = 'autoplay; fullscreen'; c.src = `./${nom}/`
      attente = new Promise(ok => {
        const secours = setTimeout(ok, 9000) // un site très lent finit par s'afficher quand même
        c.addEventListener('load', () => { clearTimeout(secours); setTimeout(ok, 350)
          try { c.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !c.contentDocument.querySelector('dialog[open]')) echap() }) } catch { /* autre origine : le bouton suffit */ } })
      })
      boite.append(c); return attente
    },
    entrer() { cadre?.focus() },
    vider() { cadre?.remove(); cadre = null; id = null; attente = null },
  }
  return P
}
