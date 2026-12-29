// Les accrochages : où vont le film, le détail agrandi, le titre et le texte d'un site. Positions en unités du mur.
// titre : [x, y, largeur, hauteur maximale], posé vers le haut, ou vers le bas s'il est au-dessus d'une image ; debout : tourné d'un quart.
export const LARGE = { l: 13.4, h: 8.7, plans: [
  { film: [0, 0, 8.6, 5.375], detail: [9.2, 1.1, 3.6, 4.9], titre: [0, 5.7, 8.6, 1.7], texte: [9.2, 6.25, 3.8] },
  { film: [4.7, 2.2, 8, 5], detail: [.5, 2.9, 3.6, 3.4], titre: [.5, 0, 12.2, 1.85], bas: true, texte: [.5, 6.55, 3.8] },
  { film: [5, 1.9, 7.7, 4.8125], detail: [0, 0, 4.4, 6.3], titre: [5, 0, 7.7, 1.55], bas: true, texte: [5, 6.95, 7] },
  { film: [2.5, 0, 10.2, 6.375], titre: [0, 0, 6.375, 2.1], debout: true, texte: [2.5, 6.65, 8] },
  { film: [4.1, 0, 8.7, 5.4375], detail: [0, 3.3, 3.5, 4], titre: [4.1, 5.75, 8.7, 1.6], texte: [0, .1, 3.6] },
] }
export const HAUT = { l: 8.6, h: 13, plans: [
  { film: [0, 0, 7.6, 7.6], detail: [5, 9.8, 2.6, 2.5], titre: [0, 7.9, 7.6, 1.6], texte: [0, 9.8, 4.7] },
  { film: [.6, 1.9, 7.2, 7.2], detail: [0, 9.4, 3, 2.8], titre: [.6, 0, 7.2, 1.6], bas: true, texte: [3.4, 9.4, 4.5] },
  { film: [0, 3, 7.9, 7], detail: [4.7, 0, 3.2, 2.7], titre: [0, 10.3, 7.9, 1.7], texte: [0, .1, 4.4] },
] }
// ce qu'on agrandit dans chaque détail : le point visé et le grossissement
export const DETAILS = [[.62, .34, 2.1], [.3, .5, 1.9], [.5, .42, 2.3], [.7, .55, 1.8]]
