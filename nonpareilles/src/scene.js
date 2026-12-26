// La vitrine : un présentoir, une cloche de verre, et les perles de sucre (une par pixel de la texture d'état du réseau).
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const PRUNE = '#2A1626', ROSE = '#F3C9CF', LAITON = '#C9A24B'
const RC = 2.6, HC = 2.3, EPAULE = .9      // la cloche, vue de l'intérieur : rayon, hauteur du dôme, hauteur où il commence

export function creerScene(stage, R, modele) {
  const { scene, camera, renderer } = stage
  const SOL = modele.sol, PIED = SOL - 1.8
  renderer.toneMapping = THREE.NoToneMapping
  scene.background = new THREE.Color(PRUNE)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture
  scene.environmentIntensity = .55
  const soleil = new THREE.DirectionalLight('#FFE9D2', 1.6); soleil.position.set(-6, 9, 8); scene.add(soleil)

  // ---------- Le fond : un halo de vitrine et quelques lumières floues de la rue ----------
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uCalme: { value: 0 }, uSecousse: { value: 0 } }, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uCalme, uSecousse;
      float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      void main() { vec2 p = (vUv - .5) * vec2(140., 90.);
        vec3 c = mix(vec3(.165, .086, .149), vec3(.36, .17, .27) + uSecousse * vec3(.3, .12, .16), exp(-dot(p - vec2(0., 3.), p - vec2(0., 3.)) / (420. + 500. * uSecousse)));
        for (int i = 0; i < 9; i++) { float f = float(i);
          vec2 q = vec2(h(f) * 120. - 60., h(f + 9.) * 46. - 12.) + (1. - uCalme) * vec2(sin(uT * (.05 + .04 * h(f + 3.)) + f), cos(uT * .04 + f * 2.)) * 3.;
          float r = (3. + 5. * h(f + 5.)) * (1. + .5 * uSecousse), d = length(p - q);
          vec3 t = mix(vec3(.95, .62, .55), vec3(.72, .84, .62), step(.6, h(f + 7.)));
          c += t * (.07 + .09 * uSecousse) * pow(smoothstep(r * 1.5, 0., d), 2.) * (.7 + .3 * sin(uT * (.6 + 9. * uSecousse) + f * 4.) * (1. - uCalme)); }
        gl_FragColor = vec4(c, 1.); }`,
  }))
  fond.position.set(0, 6, -42); scene.add(fond)

  // ---------- Le comptoir et le présentoir ----------
  const comptoir = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,   // un comptoir sombre, qui se fond dans le mur
    vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vP; void main() { float r = length(vP);
      vec3 c = mix(vec3(.3, .155, .26), vec3(.165, .086, .149), smoothstep(2., 30., r));
      c *= .86 + .14 * smoothstep(.0, .5, abs(fract(vP.x * .09 + vP.y * .035) - .5));          // de larges veines, à peine visibles
      gl_FragColor = vec4(c, 1. - smoothstep(9., 40., r)); }`,
  }))
  comptoir.renderOrder = -1; comptoir.rotation.x = -Math.PI / 2; comptoir.position.y = PIED; scene.add(comptoir)
  const tache = (rayon, y, force) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rayon, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: { value: force } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uF; void main() { float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.09, .03, .08, uF * pow(smoothstep(1., .15, d), 1.6)); }` }))
    m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m }
  tache(4.4, PIED + .01, .8)
  const ombre = tache(2.4, SOL + .012, .5)   // l'ombre du gâteau sur l'assiette, quand il y en a un

  const v2 = (x, y) => new THREE.Vector2(x, y)
  const rose = new THREE.MeshStandardMaterial({ color: ROSE, roughness: .42, metalness: 0 })
  const presentoir = new THREE.Mesh(new THREE.LatheGeometry([   // de bas en haut : le pied, la tige, l'assiette
    v2(0, PIED), v2(1.8, PIED), v2(1.8, PIED + .06), v2(1.35, PIED + .14), v2(.5, PIED + .36), v2(.3, PIED + .7), v2(.42, PIED + 1.0), v2(.3, PIED + 1.25),
    v2(.4, PIED + 1.5), v2(.9, SOL - .24), v2(2.85, SOL - .18), v2(3.25, SOL - .1), v2(3.33, SOL + .02), v2(3.27, SOL + .07), v2(3.12, SOL), v2(0, SOL),
  ], 72), rose)
  scene.add(presentoir)

  // ---------- La cloche ----------
  const cloche = new THREE.Group(), HAUT = 2.55; scene.add(cloche)
  const profil = [v2(2.87, SOL + .02)]
  for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI / 2; profil.push(v2(Math.max(.001, 2.85 * Math.cos(a)), EPAULE + HAUT * Math.sin(a))) }
  const verre = new THREE.Mesh(new THREE.LatheGeometry(profil, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uGivre: { value: 0 } },
    vertexShader: `varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN, vV; uniform float uT, uGivre;
      void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), v = normalize(vV); vec3 r = reflect(-v, n);
        float f = pow(1. - abs(dot(n, v)), 2.6);
        float haut = smoothstep(.5, .66, r.y) * smoothstep(.75, .35, abs(r.x + .25));               // la boîte à lumière du photographe, au-dessus
        float bande = smoothstep(.07, .0, abs(r.x - .5 - .12 * r.y + .02 * sin(uT * .3))) * smoothstep(-.7, .1, r.y) * smoothstep(.95, .5, r.y);   // et une bande, sur le côté
        float a = .03 + .42 * f + (gl_FrontFacing ? .55 * haut + .4 * bande : .12 * haut) + uGivre * .05;
        gl_FragColor = vec4(mix(vec3(1., .93, .9), vec3(1.), haut + bande), clamp(a, 0., .9)); }`,
  }))
  verre.renderOrder = 3; cloche.add(verre)
  const laiton = new THREE.MeshStandardMaterial({ color: LAITON, roughness: .22, metalness: 1 })
  const bouton = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, -.03], [.2, -.01], [.1, .2], [.16, .3], [.33, .47], [.36, .65], [.25, .83], [.001, .89]].map(([x, y]) => v2(x, EPAULE + HAUT + y))).getPoints(48).map(q => v2(Math.max(.001, q.x), q.y)), 48), laiton)
  cloche.add(bouton)
  const cercle = new THREE.Mesh(new THREE.TorusGeometry(2.88, .045, 10, 96), laiton); cercle.rotation.x = Math.PI / 2; cercle.position.y = SOL + .05; cloche.add(cercle)

  // ---------- Les perles ----------
  const n = R.n, P = R.P, ref = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { ref[2 * i] = i % P; ref[2 * i + 1] = Math.floor(i / P) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('ref', new THREE.BufferAttribute(ref, 2))
  const u = { uEtat: { value: null }, uAvant: { value: null }, uB1: { value: R.bruits[0] }, uB2: { value: R.bruits[1] }, uP: { value: P },
    uMix: { value: 1 }, uCos: { value: 1 }, uSin: { value: 0 }, uPhase: { value: new THREE.Vector2(1, 0) }, uTaille: { value: 100 }, uSol: { value: SOL }, uSaut: { value: 0 }, uT: { value: 0 } }
  const perles = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: `precision highp sampler2D;
      uniform sampler2D uEtat, uAvant, uB1, uB2; uniform float uP, uMix, uCos, uSin, uTaille, uSol, uSaut, uT; uniform vec2 uPhase;
      attribute vec2 ref; varying vec3 vCol; varying float vGrand;
      void main() { ivec2 p = ivec2(ref), q = p + ivec2(int(uP), 0);
        vec3 x = mix(texelFetch(uAvant, p, 0).xyz, texelFetch(uEtat, p, 0).xyz, uMix), c = mix(texelFetch(uAvant, q, 0).xyz, texelFetch(uEtat, q, 0).xyz, uMix);
        x = uCos * x + uSin * (uPhase.x * texelFetch(uB1, p, 0).xyz + uPhase.y * texelFetch(uB2, p, 0).xyz);
        c = uCos * c + uSin * (uPhase.x * texelFetch(uB1, q, 0).xyz + uPhase.y * texelFetch(uB2, q, 0).xyz);
        float h = fract(sin(dot(ref, vec2(12.9898, 78.233))) * 43758.5453);
        x.y += uSaut * step(.965, h) * abs(sin(uT * 9. + h * 40.)) * .5;                 // quelques perles sursautent quand la cloche frémit
        float r = length(x.xz), hy = x.y - ${EPAULE.toFixed(2)};                                    // les perles restent sous le verre
        if (hy > 0.) { float k = length(vec2(r / ${RC.toFixed(2)}, hy / ${HC.toFixed(2)})); if (k > 1.) { x.xz /= k; x.y = ${EPAULE.toFixed(2)} + hy / k; } }
        else if (r > ${RC.toFixed(2)}) x.xz *= ${RC.toFixed(2)} / r;
        x.y = max(x.y, uSol + .05);
        vCol = clamp(c * .25 + .5, 0., 1.);
        vec3 rond = normalize(vec3(x.x, .3 * (x.y - uSol - 1.6), x.z) + 1e-4);            // un faux relief d'ensemble : la lumière vient d'en haut à gauche
        vGrand = .8 + .28 * dot(rond, normalize(vec3(-.55, .5, .67)));
        vec4 mv = modelViewMatrix * vec4(x, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = uTaille * (.82 + .36 * h) / -mv.z; }`,
    fragmentShader: `varying vec3 vCol; varying float vGrand;
      void main() { vec2 d = gl_PointCoord * 2. - 1.; float r2 = dot(d, d); if (r2 > 1.) discard;
        vec3 n = vec3(d.x, -d.y, sqrt(1. - r2)), L = normalize(vec3(-.5, .62, .6));
        float diff = max(dot(n, L), 0.), spec = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 28.);
        vec3 ombre = vCol * vec3(.5, .36, .46);                                            // ombre teintée de prune, jamais grise
        vec3 col = mix(ombre, vCol * 1.06, smoothstep(0., .85, diff)) * vGrand + spec * .5;
        gl_FragColor = vec4(col, 1.); }`,
  }))
  perles.frustumCulled = false; perles.layers.enable(1); scene.add(perles)

  // ---------- Cadrage ----------
  const cible = new THREE.Vector3(0, 0, 0)
  let bas = 0   // part de l'écran que l'interface occupe en bas
  function cadrer() {
    const a = camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), haut = innerWidth > 760 ? .075 : .09
    const contenu = (EPAULE + HAUT + .95 - PIED) * 1.09, libre = 1 - bas - haut
    const D = Math.max(contenu / libre / (2 * t), 7.4 / (2 * t * a))
    S.D = D; cible.y = (EPAULE + HAUT + .9 + PIED) / 2 - (bas - haut) * D * t      // le présentoir remonte pour laisser la place aux étiquettes
    u.uTaille.value = S.diametre * renderer.domElement.height / (2 * t)
  }
  const vignCam = new THREE.PerspectiveCamera(22, 1, 1, 100); vignCam.position.set(0, 2.2, 15.5); vignCam.lookAt(0, -.15, 0); vignCam.layers.set(1)
  const vignCible = new THREE.WebGLRenderTarget(160, 160)

  const S = {
    perles, cloche, diametre: .108 * Math.sqrt(16384 / n), D: 36, calme: stage.reducedMotion,
    interface(part) { bas = part; cadrer() },
    // d : force de la secousse (0 à 1) ; phase : où en est le hasard ; mix : entre deux pas ; tremble : la cloche
    maj(dt, t, { d, phase, mix, tremble, saut, forme }) {
      const a = d * Math.PI / 2
      u.uEtat.value = R.etat; u.uAvant.value = R.avant; u.uMix.value = mix; u.uCos.value = Math.cos(a); u.uSin.value = Math.sin(a); u.uPhase.value.set(Math.cos(phase), Math.sin(phase))
      u.uSaut.value = saut; u.uT.value = t
      fond.material.uniforms.uT.value = t; fond.material.uniforms.uCalme.value = S.calme ? 1 : 0; fond.material.uniforms.uSecousse.value = tremble; verre.material.uniforms.uT.value = t; verre.material.uniforms.uGivre.value = tremble
      const k = S.calme ? 0 : tremble
      cloche.position.set(Math.sin(t * 47) * .07 * k, Math.abs(Math.sin(t * 31)) * .06 * k, Math.cos(t * 53) * .05 * k)
      cloche.rotation.z = Math.sin(t * 39) * .012 * k; cloche.rotation.x = Math.cos(t * 43) * .01 * k
      presentoir.rotation.z = -cloche.rotation.z * .4
      ombre.material.uniforms.uF.value = .5 * forme
      const s = S.calme ? 0 : 1
      camera.position.set(Math.sin(t * .11) * .9 * s + stage.pointer.sx * 1.1 * s + Math.sin(t * 61) * .1 * k, 3.4 + Math.sin(t * .17) * .25 * s + stage.pointer.sy * .5 * s + Math.cos(t * 67) * .08 * k, S.D * (1 - .1 * k))
      camera.lookAt(cible)
    },
    // Une petite image du gâteau seul, pour l'étagère.
    vignette() {
      const avant = renderer.getRenderTarget(), taille = u.uTaille.value, fondScene = scene.background
      u.uTaille.value = S.diametre * 160 / (2 * Math.tan(THREE.MathUtils.degToRad(11))); u.uMix.value = 1; u.uCos.value = 1; u.uSin.value = 0; u.uSaut.value = 0
      scene.background = null; renderer.setRenderTarget(vignCible); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, vignCam)
      const px = new Uint8Array(160 * 160 * 4); renderer.readRenderTargetPixels(vignCible, 0, 0, 160, 160, px)
      renderer.setRenderTarget(avant); scene.background = fondScene; u.uTaille.value = taille
      const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), im = g.createImageData(160, 160)
      for (let y = 0; y < 160; y++) im.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640)
      g.putImageData(im, 0, 0); return c.toDataURL('image/png')
    },
  }
  stage.onResize(cadrer)
  return S
}
