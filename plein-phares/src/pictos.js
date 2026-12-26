// Les dessins des panneaux bruns, dans le style des panneaux touristiques d'autoroute :
// de grands aplats crème sur brun, quelques détails en brun foncé. Chaque dessin tient dans une boîte 400 × 300.
export const BRUN = '#6B3D1F', FONCE = '#3A200F', CREME = '#F1E4C8', ROUGE = '#E0301F'

const rond = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
const trait = (c, pts, l) => { c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke() }
function poire(c, x, y, s) { // demi-avocat : petit bout en haut
  c.beginPath(); c.moveTo(x, y - 118 * s)
  c.bezierCurveTo(x + 42 * s, y - 118 * s, x + 50 * s, y - 40 * s, x + 78 * s, y + 10 * s)
  c.bezierCurveTo(x + 112 * s, y + 70 * s, x + 62 * s, y + 122 * s, x, y + 122 * s)
  c.bezierCurveTo(x - 62 * s, y + 122 * s, x - 112 * s, y + 70 * s, x - 78 * s, y + 10 * s)
  c.bezierCurveTo(x - 50 * s, y - 40 * s, x - 42 * s, y - 118 * s, x, y - 118 * s); c.closePath()
}

export const pictos = {
  fruit(c) {
    c.save(); c.translate(132, 158); c.rotate(-.32); c.fillStyle = FONCE; poire(c, 0, 0, 1); c.fill()
    c.strokeStyle = CREME; c.lineWidth = 7; poire(c, 0, 0, 1); c.stroke(); c.restore()
    c.save(); c.translate(258, 150); c.rotate(.2); c.fillStyle = CREME; poire(c, 0, 0, 1.06); c.fill()
    c.fillStyle = BRUN; poire(c, 0, 4, .86); c.fill(); c.fillStyle = CREME; poire(c, 0, 6, .76); c.fill()
    c.fillStyle = FONCE; rond(c, 0, 52, 40); c.fillStyle = BRUN; rond(c, -12, 40, 11); c.restore()
  },
  robe(c) {
    c.fillStyle = CREME; rond(c, 150, 62, 32) // la tête
    c.fillStyle = FONCE; c.strokeStyle = CREME; c.lineWidth = 7; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(118, 100); c.lineTo(182, 100); c.lineTo(236, 148); c.lineTo(300, 96); c.lineTo(322, 122); c.lineTo(244, 204); c.lineTo(214, 186)
    c.lineTo(232, 290); c.lineTo(68, 290); c.lineTo(88, 190); c.lineTo(52, 250); c.lineTo(24, 234); c.lineTo(84, 124); c.closePath(); c.fill(); c.stroke()
    c.fillStyle = CREME; c.beginPath(); c.moveTo(136, 100); c.lineTo(164, 100); c.lineTo(172, 168); c.lineTo(152, 160); c.lineTo(131, 168); c.closePath(); c.fill() // le rabat
    c.strokeStyle = FONCE; trait(c, [[151, 104], [151, 158]], 4)
    c.strokeStyle = CREME; trait(c, [[318, 30], [318, 100]], 8); trait(c, [[268, 44], [368, 44]], 8) // la balance, à bout de bras
    for (const x of [272, 364]) { trait(c, [[x, 44], [x - 22, 84]], 4); trait(c, [[x, 44], [x + 22, 84]], 4); c.fillStyle = CREME; c.beginPath(); c.arc(x, 84, 24, 0, Math.PI); c.fill() }
  },
  liege(c) {
    c.fillStyle = CREME
    c.beginPath(); c.moveTo(150, 300); c.lineTo(150, 236); c.bezierCurveTo(150, 214, 168, 206, 168, 186); c.lineTo(232, 186); c.bezierCurveTo(232, 206, 250, 214, 250, 236); c.lineTo(250, 300); c.closePath(); c.fill() // le goulot
    c.fillStyle = FONCE; c.fillRect(160, 240, 80, 14)
    c.save(); c.translate(214, 96); c.rotate(.3); c.fillStyle = CREME // le bouchon, parti
    c.beginPath(); c.moveTo(-26, 52); c.lineTo(-34, -6); c.bezierCurveTo(-64, -10, -62, -62, 0, -62); c.bezierCurveTo(62, -62, 64, -10, 34, -6); c.lineTo(26, 52); c.closePath(); c.fill()
    c.strokeStyle = BRUN; trait(c, [[-33, 2], [33, 2]], 5); trait(c, [[-28, 30], [28, 30]], 4); c.restore()
    c.strokeStyle = CREME; for (const [a, b] of [[[150, 176], [112, 132]], [[200, 172], [196, 150]], [[250, 176], [290, 140]], [[128, 196], [82, 182]], [[272, 196], [318, 184]]]) trait(c, [a, b], 7)
    c.fillStyle = CREME; for (const [x, y, r] of [[96, 96, 7], [320, 84, 9], [300, 228, 6], [86, 236, 8], [338, 150, 5]]) rond(c, x, y, r)
  },
  file(c) {
    const auto = (x, y, s) => { // une voiture vue de dos
      c.fillStyle = CREME; c.beginPath(); c.roundRect(x - 60 * s, y - 34 * s, 120 * s, 62 * s, 14 * s); c.fill()
      c.beginPath(); c.moveTo(x - 46 * s, y - 30 * s); c.lineTo(x - 34 * s, y - 74 * s); c.lineTo(x + 34 * s, y - 74 * s); c.lineTo(x + 46 * s, y - 30 * s); c.closePath(); c.fill()
      c.fillStyle = FONCE; c.beginPath(); c.moveTo(x - 36 * s, y - 36 * s); c.lineTo(x - 27 * s, y - 65 * s); c.lineTo(x + 27 * s, y - 65 * s); c.lineTo(x + 36 * s, y - 36 * s); c.closePath(); c.fill()
      c.fillRect(x - 52 * s, y + 24 * s, 24 * s, 18 * s); c.fillRect(x + 28 * s, y + 24 * s, 24 * s, 18 * s)
      c.fillStyle = ROUGE; c.beginPath(); c.roundRect(x - 54 * s, y - 20 * s, 26 * s, 15 * s, 5 * s); c.roundRect(x + 28 * s, y - 20 * s, 26 * s, 15 * s, 5 * s); c.fill()
      c.fillStyle = FONCE; c.fillRect(x - 16 * s, y + 2 * s, 32 * s, 12 * s)
    }
    auto(292, 84, .5); auto(226, 122, .72); auto(120, 216, 1.45)
    c.strokeStyle = CREME; c.setLineDash([16, 16]); trait(c, [[330, 60], [396, 290]], 6); c.setLineDash([])
  },
  tour(c) {
    c.fillStyle = CREME; c.beginPath(); c.moveTo(172, 112); c.lineTo(228, 112); c.lineTo(250, 270); c.lineTo(150, 270); c.closePath(); c.fill()
    c.fillStyle = FONCE; for (const [y, h] of [[150, 26], [210, 28]]) { const a = (y - 112) / 158 * 22, b = (y + h - 112) / 158 * 22; c.beginPath(); c.moveTo(172 - a, y); c.lineTo(228 + a, y); c.lineTo(228 + b, y + h); c.lineTo(172 - b, y + h); c.closePath(); c.fill() }
    c.fillStyle = CREME; c.fillRect(160, 100, 80, 13); c.fillRect(176, 62, 48, 40); c.beginPath(); c.moveTo(168, 64); c.lineTo(200, 34); c.lineTo(232, 64); c.closePath(); c.fill()
    c.fillStyle = FONCE; c.fillRect(184, 70, 32, 24)
    c.fillStyle = CREME; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(200 + d * 30, 76); c.lineTo(200 + d * 196, 36); c.lineTo(200 + d * 196, 62); c.lineTo(200 + d * 30, 88); c.closePath(); c.fill(); c.beginPath(); c.moveTo(200 + d * 30, 92); c.lineTo(200 + d * 180, 122); c.lineTo(200 + d * 176, 138); c.closePath(); c.fill() }
    c.strokeStyle = CREME; for (const y of [280, 296]) { c.lineWidth = 7; c.beginPath(); for (let x = 20; x <= 380; x += 4) c.lineTo(x, y + Math.sin(x / 15 + y) * 5); c.stroke() }
  },
  auto(c) {
    c.fillStyle = CREME; c.beginPath(); c.roundRect(60, 142, 280, 96, 26); c.fill() // la voiture, de face
    c.beginPath(); c.moveTo(96, 150); c.lineTo(128, 74); c.lineTo(272, 74); c.lineTo(304, 150); c.closePath(); c.fill()
    c.fillStyle = FONCE; c.beginPath(); c.moveTo(118, 142); c.lineTo(140, 90); c.lineTo(260, 90); c.lineTo(282, 142); c.closePath(); c.fill()
    c.fillRect(80, 230, 46, 34); c.fillRect(274, 230, 46, 34); c.fillRect(150, 196, 100, 20)
    c.fillStyle = FONCE; rond(c, 104, 180, 26); rond(c, 296, 180, 26); c.fillStyle = CREME; rond(c, 104, 180, 17); rond(c, 296, 180, 17)
    c.strokeStyle = CREME; for (const d of [-1, 1]) for (const [dy, l] of [[-34, 62], [-12, 74], [12, 74], [34, 62]]) trait(c, [[200 + d * 136, 180 + dy * .6], [200 + d * (136 + l), 180 + dy * 1.5]], 7)
  },
  attente(c) { c.fillStyle = CREME; c.textAlign = 'center'; c.font = "800 250px Overpass, 'Arial Narrow', sans-serif"; c.fillText('?', 200, 238) },
}
