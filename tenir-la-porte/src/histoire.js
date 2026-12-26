// z : distance au seuil, en mètres. x : place dans la largeur du couloir (0 = milieu).
export const VAGUES = [
  { fond: 90, acteurs: [{ type: 'monsieur', z: 33 }] },
  { fond: 96, acteurs: [{ type: 'dossiers', z: 52 }] },
  { fond: 104, acteurs: [{ type: 'plante', z: 56 }, { type: 'chien', z: 62, x: .2 }] },
  { fond: 112, acteurs: [{ type: 'canape', z: 58, x: .1 }] },
  { fond: 118, acteurs: [{ type: 'patissier', z: 56 }] },
  { fond: 124, acteurs: [{ type: 'escargot' }] },
  { fond: 160, cortege: true, acteurs: [
    { type: 'tambourmajor', z: 74 }, { type: 'trompette', z: 77, x: -.06 }, { type: 'trompette', z: 78.5, x: .28 }, { type: 'tuba', z: 81 }, { type: 'caisse', z: 84, x: .08 },
    { type: 'marie', z: 89, x: -.02 }, { type: 'mariee', z: 89.6, x: .26 }, { type: 'enfant', z: 92.5, x: 0 }, { type: 'enfant', z: 93.4, x: .27 },
    { type: 'plongeur', z: 97 }, { type: 'girafe', z: 102, x: .1 }, { type: 'monsieur', z: 107 },
  ] },
]
