import * as THREE from 'three'
import { createStage } from './stage.js'
import { CIEL_FRAG, TERRE_VERT, TERRE_FRAG } from './glsl.js'
import { hasard, borne, doux } from './couture.js'

// plan : repère de la planche. Origine au centre, y vers le haut, U pixels par unité.
export const plan = { x: 0, y: 0, w: 1, h: 1, U: 1, c: { x: 0, y: .1 }, dir: { x: 1, y: 0 }, long: 1, paysage: true, horizon: -.5 }
export function mesurer(W, H) {
  const petit = W < 560, bas = petit ? 96 : Math.max(74, H * .1), m = petit ? 16 : Math.max(24, Math.min(W, H) * .032)
  Object.assign(plan, { x: m, y: m, w: W - 2 * m, h: H - m - bas })
  const r = plan.w / plan.h; plan.paysage = r > 1
  let a
  if (r > 1) { plan.U = Math.min(plan.h, plan.w / 1.35); a = -20 * Math.PI / 180; plan.long = Math.min(1.42, plan.w / plan.U * .75); plan.c = { x: -.035, y: plan.h / plan.U * .5 - .335 }; plan.horizon = -.52 }
  else { plan.U = Math.min(plan.w * 1.22, plan.h * .8); a = -76 * Math.PI / 180; const ciel = plan.h / plan.U; plan.long = Math.min(1.25, ciel * .68); plan.c = { x: .075, y: ciel * .5 - plan.long * .5 - .03 }; plan.horizon = -.56 }
  plan.dir = { x: Math.cos(a), y: Math.sin(a) }
}
export const versEcran = (x, y) => [plan.x + plan.w / 2 + x * plan.U, plan.y + plan.h / 2 - y * plan.U]
export const versPlan = (X, Y) => ({ x: (X - plan.x - plan.w / 2) / plan.U, y: -(Y - plan.y - plan.h / 2) / plan.U })
export const local = p => { const dx = p.x - plan.c.x, dy = p.y - plan.c.y; return { t: (dx * plan.dir.x + dy * plan.dir.y) / plan.long + .5, n: -dx * plan.dir.y + dy * plan.dir.x } }
export const depuis = (t, n) => { const l = (t - .5) * plan.long; return { x: plan.c.x + plan.dir.x * l - plan.dir.y * n, y: plan.c.y + plan.dir.y * l + plan.dir.x * n } }

const NUAGES = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uV, uT;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float f(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * b(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= .48; } return s / .94; }
void main() {
  vec2 q = (vUv - .5) * 3.2; vec2 w = vec2(f(q * 1.5 + uV * .05), f(q * 1.5 + 31.7 - uV * .04));
  float n = f(q * vec2(1.7, 2.7) + w * 2.1 + vec2(uV * .07, 0.)); vec2 r = q * .8 + 3.; vec2 w2 = vec2(f(r * 1.4), f(r * 1.4 + 11.));
  gl_FragColor = vec4(n, f(r * vec2(1.6, 2.6) + w2 * 1.7 + vec2(uT * .02, 0.)), 0., 1.);
}`

export function creerScene(canvas, couture) {
  const stage = createStage(canvas, { maxDpr: 2, fov: 30, antialias: true }), { renderer, scene, camera } = stage
  renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  const r = hasard(3), oct = new Uint8Array(256 * 256 * 4).map(() => r() * 256), bruit = new THREE.DataTexture(oct, 256, 256, THREE.RGBAFormat)
  bruit.wrapS = bruit.wrapT = THREE.RepeatWrapping; bruit.minFilter = bruit.magFilter = THREE.LinearFilter; bruit.needsUpdate = true
  const cible = new THREE.WebGLRenderTarget(640, 640, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false })
  const v = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), v4 = (...a) => ({ value: new THREE.Vector4(...a) }), f = x => ({ value: x })
  const U = { uTaille: v(1, 1), uDpr: f(1), uEchelle: f(1), uTemps: f(0), uJour: f(0), uVent: f(0), uOr: f(0), uPas: f(4.6), uBruit: { value: bruit }, uCouture: { value: couture.tex }, uNuages: { value: cible.texture }, uCentre: v(), uDir: v(), uLong: f(1), uBouton: v4(), uOeil: v4(), uDoigts: v4(), uPlis: f(0), uTb: f(.54), uPenche: f(0), uCible: f(0) }
  const plein = new THREE.PlaneGeometry(2, 2), VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }'
  const ciel = new THREE.Mesh(plein, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: CIEL_FRAG, depthTest: false, depthWrite: false })); ciel.frustumCulled = false; ciel.renderOrder = -1; scene.add(ciel)
  const uN = { uV: f(0), uT: f(0) }, sn = new THREE.Scene(), qn = new THREE.Mesh(plein, new THREE.ShaderMaterial({ uniforms: uN, vertexShader: VERT, fragmentShader: NUAGES, depthTest: false })); qn.frustumCulled = false; sn.add(qn)

  // ---- la terre
  const mat = (o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, uProche: f(24), uFin: f(150), uEau: f(0), uFreq: f(3), ...o }, vertexShader: TERRE_VERT, fragmentShader: TERRE_FRAG })
  const g2 = hasard(19), T = 64, tab = Float32Array.from({ length: T * T }, g2), at = (i, j) => tab[(i & 63) + (j & 63) * T]
  const val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = doux(x - i), b = doux(y - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b }
  const crete = (x, y) => { let s = 0, a = .55, p = 1; for (let o = 0; o < 6; o++) { const n = 1 - Math.abs(val(x, y) * 2 - 1); s += a * n * n * p; p = borne(n * n * 1.5); const X = x * 1.6 + y * 1.2 + 3; y = y * 1.6 - x * 1.2 + 5; x = X; a *= .5 } return s }
  const hauteur = (x, z) => { const dx = x - 3 * Math.sin(z * .06), bord = Math.abs(dx) - (dx > 0 ? 6.5 : 0), m = doux((bord - 5 - Math.max(0, -z) * .035) / (dx > 0 ? 34 : 24)), fond = doux((-z - 92) / 40); return Math.max(m, fond * .8) * (3 + crete(x * .043 + 9, z * .043 + 2) * (19 + 11 * m)) - .6 + (1 - m) * -.6 }
  const geo = new THREE.PlaneGeometry(230, 165, 300, 230); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -72)
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hauteur(P.getX(i), P.getZ(i))); geo.computeVertexNormals(); scene.add(new THREE.Mesh(geo, mat()))
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(240, 170).rotateX(-Math.PI / 2).translate(0, 0, -72), mat({ uEau: f(1) })); scene.add(eau)
  // un village au bord de l'eau, pour l'échelle
  const village = new THREE.Group(), pierre = mat({ uFreq: f(9), uProche: f(60) }), rv = hasard(8), socle = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12).scale(3.4, .55, 2.4), pierre); village.add(socle)
  for (let i = 0; i < 15; i++) { const w = .28 + rv() * .22, h = .3 + rv() * .3, x = (rv() - .5) * 4.6, z = (rv() - .5) * 2.4, y = .5 * Math.sqrt(Math.max(0, 1 - (x / 3.4) ** 2 - (z / 2.4) ** 2)); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 1.3), pierre); m.position.set(x, y + h / 2, z); village.add(m); const toit = new THREE.Mesh(new THREE.ConeGeometry(w * .95, .28, 4).rotateY(Math.PI / 4), pierre); toit.position.set(x, y + h + .14, z); village.add(toit) }
  const tour = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.3, .3), pierre); tour.position.set(.3, 1.1, 0); const fleche = new THREE.Mesh(new THREE.ConeGeometry(.24, 1.1, 4).rotateY(Math.PI / 4), pierre); fleche.position.set(.3, 2.3, 0); village.add(tour, fleche); scene.add(village)
  // le piton où se tient la couturière
  const roc = new THREE.CylinderGeometry(.34, 3.4, 6.4, 64, 46), Q = roc.attributes.position
  for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), a = Math.atan2(z, x), bas = borne((3.2 - y) / 6.4), k = 1 + (crete(a * 1.6 + 20, y * .7 + 4) - .5) * .95 * Math.min(1, bas * 5) + (val(a * 7 + 30, y * 3) - .5) * .25 * Math.min(1, bas * 8); Q.setX(i, x * k); Q.setZ(i, z * k) } roc.computeVertexNormals()
  const piton = new THREE.Mesh(roc, mat({ uProche: f(100), uFreq: f(6) })); scene.add(piton)
  const sommet = new THREE.Vector3(), tmp = new THREE.Vector3()

  camera.near = .5; camera.far = 260
  function cadrer(secousseX = 0, secousseY = 0) {
    const tan = Math.tan(camera.fov * Math.PI / 360); camera.position.set(stage.reducedMotion ? 0 : stage.pointer.sx * .35, 5.2 + (stage.reducedMotion ? 0 : stage.pointer.sy * .12), 26)
    camera.rotation.set(Math.atan(-plan.horizon * tan) + secousseY, secousseX, 0)
  }
  stage.onResize((w, h, dpr) => {
    U.uTaille.value.set(w, h); U.uDpr.value = dpr; U.uEchelle.value = plan.U; U.uCentre.value.set(plan.c.x, plan.c.y); U.uDir.value.set(plan.dir.x, plan.dir.y); U.uLong.value = plan.long; U.uPas.value = Math.max(3.4, Math.min(5, plan.U / 175))
    camera.fov = plan.paysage ? 30 : 34; camera.updateProjectionMatrix(); cadrer(); camera.updateMatrixWorld()
    const demi = w / 2 / plan.U, x = plan.paysage ? -demi * .60 : -demi * .66, y = -h / 2 / plan.U + (plan.paysage ? .235 : .27)
    tmp.set(x * plan.U / (w / 2), y * plan.U / (h / 2), .5).unproject(camera).sub(camera.position).normalize(); sommet.copy(camera.position).addScaledVector(tmp, 13); piton.position.set(sommet.x, sommet.y - 3.2, sommet.z)
    village.scale.setScalar(1.35); village.position.set(plan.paysage ? 6.5 : 3.6, -.2, -26)
  })
  let vent = 0, dernier = 99
  return { stage, U, cadrer, sommet: () => { tmp.copy(sommet).project(camera); return { x: tmp.x * plan.w / 2 / plan.U, y: tmp.y * plan.h / 2 / plan.U } },
    dessiner(dt, t) {
      vent += dt * (.35 + U.uVent.value * 3); uN.uV.value = vent; uN.uT.value = t; dernier += dt
      if (dernier > (stage.reducedMotion ? 1e9 : .03)) { dernier = 0; renderer.setRenderTarget(cible); renderer.render(sn, camera); renderer.setRenderTarget(null) } else if (vent < .1) { renderer.setRenderTarget(cible); renderer.render(sn, camera); renderer.setRenderTarget(null) }
      renderer.clear(); renderer.render(scene, camera)
    } }
}
