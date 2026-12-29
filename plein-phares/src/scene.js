// L'autoroute de nuit : la route, les panneaux géants, le faisceau, la bruine.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import * as G from './glsl.js'
import { panneauMot, panneauCible, atlasFaces, panneauLed, atlasSignaux, atlasLointains, texture } from './panneaux.js'

export const PAS = 420 // mètres entre deux phrases
const OEIL = 1.25, V = THREE.Vector3
const rad = d => d * Math.PI / 180

export function creerScene(stage, tableaux) {
  const { scene, camera, renderer } = stage
  camera.near = .3; camera.far = 5000; camera.rotation.order = 'YXZ'
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1
  const U = { uCam: { value: camera.position }, uDir: { value: new V(0, 0, -1) }, uCos: { value: new THREE.Vector2(.99, .999) }, uOn: { value: 0 }, uPlein: { value: 0 }, uCodes: { value: 0 }, uT: { value: 0 } }
  const mat = (def, extra = {}, opts = {}) => new THREE.ShaderMaterial({ ...def, uniforms: { ...U, ...extra }, ...opts })
  const plan = new THREE.PlaneGeometry(1, 1), boite = new THREE.BoxGeometry(1, 1, 1)

  // Ciel, sol, bruine
  const cielMat = mat(G.ciel, { uBout: { value: 0 } }, { side: THREE.BackSide, depthWrite: false, depthTest: false })
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), cielMat); ciel.frustumCulled = false; ciel.renderOrder = -10; scene.add(ciel)
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(600, 6400), mat(G.sol)); sol.rotation.x = -Math.PI / 2; sol.position.z = -2600; scene.add(sol)
  const N = 2600, pos = new Float32Array(N * 3), ar = new Float32Array(N)
  for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 68; pos[i * 3 + 1] = Math.random() * 32; pos[i * 3 + 2] = Math.random() * 96; ar[i] = Math.random() }
  const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gb.setAttribute('aR', new THREE.BufferAttribute(ar, 1))
  const bruineMat = mat(G.bruine, { uPx: { value: 600 } }, { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
  const bruine = new THREE.Points(gb, bruineMat); bruine.frustumCulled = false; scene.add(bruine)

  // Acier : glissières, poteaux, portique des signaux
  const acier = new THREE.InstancedMesh(boite, mat(G.acier), 96); acier.frustumCulled = false; scene.add(acier)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color()
  let nAcier = 0
  const poser = (i, x, y, z, sx, sy, sz, gris = .5) => { M.compose(new V(x, y, z), Q, new V(sx, sy, sz)); acier.setMatrixAt(i, M); acier.setColorAt(i, C.setRGB(gris, gris * 1.03, gris * 1.08)) }
  poser(nAcier++, -6.9, .45, -2600, .55, .9, 6400, .3); poser(nAcier++, 8.95, .62, -2600, .12, .32, 6400, .6)
  const FIXES = nAcier

  // Réflecteurs des glissières
  const NR = 2 * 260, reflets = new THREE.InstancedMesh(plan, mat(G.pastille), NR); reflets.frustumCulled = false; scene.add(reflets)
  for (let i = 0; i < NR; i++) { const g = i % 2, k = i >> 1; M.compose(new V(g ? 8.85 : -6.6, g ? .78 : .95, 160 - k * 13), Q, new V(.2, .15, 1)); reflets.setMatrixAt(i, M); reflets.setColorAt(i, g ? C.setRGB(1, 1, .95) : C.setRGB(1, .55, .08)) }

  // Signaux de voie : trois croix rouges qui passent au vert
  const texSignal = texture(atlasSignaux())
  const signaux = [-3.5, 0, 3.5].map(x => { const m = new THREE.Mesh(plan, mat(G.signal, { map: { value: texSignal }, uEtat: { value: 0 }, uFlash: { value: 0 } })); m.scale.set(1.7, 1.7, 1); m.userData.x = x; scene.add(m); return m })
  function placerSignaux(z) { signaux.forEach(s => s.position.set(s.userData.x, 6.9, z)); poser(FIXES, -7.4, 4.1, z - .4, .5, 8.2, .5); poser(FIXES + 1, 9.4, 4.1, z - .4, .5, 8.2, .5); poser(FIXES + 2, 1, 8.1, z - .4, 17.4, .55, .5); acier.instanceMatrix.needsUpdate = true }
  nAcier += 3

  // Les panneaux de chaque phrase
  const T = tableaux.map((ph, k) => {
    const signes = ph.blocs.map((bloc, i) => {
      const estCible = i === (ph.cible ?? ph.trou); let m, face, led
      if (estCible && ph.trou != null) { led = panneauLed(); face = { ratio: led.ratio }; m = mat(G.panneau, { map: { value: led.tex }, uAmb: { value: 1.25 }, uExtra: { value: 0 }, uLarge: { value: led.ratio }, uGain: { value: .2 } }) }
      else if (estCible) { face = panneauCible(bloc.toUpperCase()); m = mat(G.cible, { map: { value: texture(face.canvas) }, faces: { value: texture(atlasFaces(...ph.pictos)) }, uRect: { value: new THREE.Vector4(...face.rect) }, uAmb: { value: .5 }, uExtra: { value: 0 }, uX: { value: 0 }, uLames: { value: 18 } }) }
      else { face = panneauMot(bloc.toUpperCase(), ph.styles[i]); m = mat(G.panneau, { map: { value: texture(face.canvas) }, uAmb: { value: .012 }, uExtra: { value: 0 }, uLarge: { value: face.ratio }, uGain: { value: 1.5 } }) }
      const mesh = new THREE.Mesh(plan, m); scene.add(mesh)
      return { mesh, mat: m, ratio: face.ratio, estCible, led, bloc: i, centre: mesh.position, hw: 1, hh: 1, lit: 0 }
    })
    return { ...ph, k, z: -k * PAS, signes, cible: signes.find(s => s.estCible), contexte: signes.filter(s => !s.estCible) }
  })

  // Panneaux lointains, pour la fin : toute la route s'allume, des mots jusqu'à l'horizon
  const NL = 240, glo = plan.clone(), cases = new Float32Array(NL)
  const texLoin = texture(atlasLointains()); texLoin.flipY = true
  const lointains = new THREE.InstancedMesh(glo, mat(G.lointain, { map: { value: texLoin } }, { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), NL); lointains.frustumCulled = false; scene.add(lointains)
  for (let i = 0; i < NL; i++) {
    const d = 190 + (i / NL) ** 1.6 * 2300 + Math.random() * 30, c = i % 2 ? -1 : 1, l = 7 + Math.random() * 9
    M.compose(new V(c * (11 + Math.random() * (16 + d * .05)) + (c < 0 ? -3 : 0), 4 + Math.random() * (12 + d * .02), -(tableaux.length - 1) * PAS - d), Q, new V(l, l / 3.2, 1)); lointains.setMatrixAt(i, M)
    cases[i] = (i * 7) % 16
  }
  glo.setAttribute('aCase', new THREE.InstancedBufferAttribute(cases, 1))

  // Projecteurs du modèle : douze lampes sur le portique du mot, et leurs rubans de lumière
  const lampes = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 16), new THREE.MeshBasicMaterial(), 12); lampes.frustumCulled = false; scene.add(lampes)
  const NRAY = 40, gr = new THREE.BufferGeometry(), rp = new Float32Array(NRAY * 12), ruv = new Float32Array(NRAY * 8), ra = new Float32Array(NRAY * 4), ri = []
  for (let i = 0; i < NRAY; i++) { ruv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); ri.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2) }
  gr.setAttribute('position', new THREE.BufferAttribute(rp, 3)); gr.setAttribute('uv', new THREE.BufferAttribute(ruv, 2)); gr.setAttribute('aA', new THREE.BufferAttribute(ra, 1)); gr.setIndex(ri)
  const rubans = new THREE.Mesh(gr, new THREE.ShaderMaterial({ ...G.rayon, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide })); rubans.frustumCulled = false; rubans.visible = false; scene.add(rubans)
  const lampePos = Array.from({ length: 12 }, () => new V()), a = new V(), b = new V(), c = new V()
  function placerLampes(t) { const s = t.cible; lampePos.forEach((p, i) => { p.set(s.centre.x + (i / 11 - .5) * s.hw * 1.8, s.centre.y + s.hh + 1.1, s.centre.z + .6); M.compose(p, Q, new V(1, 1, 1).multiplyScalar(s.hw * .09)); lampes.setMatrixAt(i, M); lampes.setColorAt(i, C.setRGB(.01, .01, .012)) }); lampes.instanceMatrix.needsUpdate = true; lampes.instanceColor.needsUpdate = true }
  // liste : [{ lampe, vers: Vector3, a }]
  function rayons(liste) {
    rubans.visible = liste.length > 0; ra.fill(0); const forces = new Array(12).fill(0)
    liste.slice(0, NRAY).forEach((r, i) => {
      const de = lampePos[r.lampe]; a.subVectors(r.vers, de); b.subVectors(camera.position, de); c.crossVectors(a, b).normalize()
      const l0 = .18, l1 = .9 + a.length() * .035
      rp.set([de.x - c.x * l0, de.y - c.y * l0, de.z - c.z * l0, de.x + c.x * l0, de.y + c.y * l0, de.z + c.z * l0, r.vers.x - c.x * l1, r.vers.y - c.y * l1, r.vers.z - c.z * l1, r.vers.x + c.x * l1, r.vers.y + c.y * l1, r.vers.z + c.z * l1], i * 12)
      ra.fill(r.a, i * 4, i * 4 + 4); forces[r.lampe] += r.a
    })
    forces.forEach((f, i) => lampes.setColorAt(i, C.setRGB(.01 + f * 5, .01 + f * 4.6, .012 + f * 3.8))); lampes.instanceColor.needsUpdate = true
    gr.attributes.position.needsUpdate = true; gr.attributes.aA.needsUpdate = true
  }

  // Mise en place : chaque panneau a une case à l'écran, qu'on reporte dans le monde à sa distance.
  const oeil = new THREE.PerspectiveCamera(), r = new V()
  let portrait = false
  function disposer() {
    portrait = camera.aspect < .8
    camera.fov = portrait ? 54 : camera.aspect < 1.25 ? 44 : 36; camera.rotation.set(portrait ? .2 : .145, 0, 0); camera.updateProjectionMatrix()
    const large = portrait ? Math.min(camera.aspect, .58) : camera.aspect // sur tablette debout : ni panneaux qui se couvrent, ni faisceau qui mord sur le voisin
    const demi = rad(camera.fov / 2), ouv = portrait ? Math.atan(Math.tan(demi) * large) * .5 : rad(6.6)
    U.uCos.value.set(Math.cos(ouv), Math.cos(ouv * .22))
    let n = FIXES + 3
    for (const t of T) {
      oeil.copy(camera); oeil.position.set(0, OEIL, t.z); oeil.updateMatrixWorld(true)
      const cases = portrait ? t.portrait : t.paysage
      t.signes.forEach((s, i) => {
        const [x, y, w] = cases[i], D = 58 + 46 * THREE.MathUtils.clamp((y + .4) / 1.3, 0, 1) // plus bas à l'écran, plus près : aucun poteau ne passe devant un mot
        r.set(x, y, .5).unproject(oeil).sub(oeil.position).normalize(); const d = D / -r.z, prof = D * Math.cos(camera.rotation.x) + (r.y * d) * Math.sin(camera.rotation.x)
        s.mesh.position.copy(oeil.position).addScaledVector(r, d)
        const W = w * prof * Math.tan(demi) * large, H = W / s.ratio; s.mesh.scale.set(W, H, 1); s.hw = W / 2; s.hh = H / 2
        const bas = s.centre.y - s.hh, e = .3 + W * .022
        if (W > 7) { poser(n++, s.centre.x - W * .3, bas / 2, s.centre.z - .5, e, bas, e); poser(n++, s.centre.x + W * .3, bas / 2, s.centre.z - .5, e, bas, e) }
        else poser(n++, s.centre.x, bas / 2, s.centre.z - .5, e, bas, e)
      })
    }
    for (let i = n; i < 96; i++) poser(i, 0, -50, 0, .01, .01, .01)
    acier.count = 96; acier.instanceMatrix.needsUpdate = true; acier.instanceColor.needsUpdate = true
    placerLampes(T[2])
  }

  // Le faisceau : visé depuis l'écran, et mesuré panneau par panneau avec la même formule que le shader.
  function viser(nx, ny) { camera.updateMatrixWorld(); U.uDir.value.set(nx, ny, .5).unproject(camera).sub(camera.position).normalize() }
  function eclairement(s) {
    const d = U.uDir.value, o = camera.position, k = (s.centre.z - o.z) / d.z; if (!(k > 0)) return 0
    a.set(THREE.MathUtils.clamp(o.x + d.x * k, s.centre.x - s.hw, s.centre.x + s.hw), THREE.MathUtils.clamp(o.y + d.y * k, s.centre.y - s.hh, s.centre.y + s.hh), s.centre.z).sub(o).normalize()
    const v = THREE.MathUtils.smoothstep(a.dot(d), U.uCos.value.x, U.uCos.value.y); return v * v
  }
  function ecran(p, out = {}) { a.copy(p).project(camera); out.x = a.x; out.y = a.y; return out }

  // Rendu : la scène, puis l'éblouissement
  const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  const compo = new EffectComposer(renderer, cible); compo.addPass(new RenderPass(scene, camera))
  const halo = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .45, .95); compo.addPass(halo); compo.addPass(new OutputPass())
  stage.onResize((w, h, dpr) => { compo.setPixelRatio(dpr); compo.setSize(w, h); bruineMat.uniforms.uPx.value = h * dpr; disposer() })
  stage.render = () => compo.render()
  placerSignaux(-150)

  return { U, T, signaux, placerSignaux, rayons, lampePos, viser, eclairement, ecran, disposer, cielMat, halo, get portrait() { return portrait }, get tangage() { return portrait ? .2 : .145 } }
}
