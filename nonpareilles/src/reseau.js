// Le réseau de neurones du site, calculé dans la carte graphique.
// Chaque perle est un pixel d'une texture d'état (moitié gauche : sa place ; moitié droite : sa couleur).
// Un pas de débruitage = six passes : quatre couches, la sortie, puis la mise à jour des perles.
// Le réseau tourne deux fois à chaque pas, avec et sans étiquette : c'est ce qui permet de régler l'insistance.
import * as THREE from 'three'

const VS = `in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }`
const ENTETE = `precision highp float; precision highp int; precision highp sampler2D; out vec4 o;
vec4 silu(vec4 s) { return s / (1. + exp(-s)); }`

export function creerReseau(renderer, modele, poids, P) {
  const gl = renderer.getContext()
  const flottant = renderer.extensions.has('EXT_color_buffer_float')
  if (!flottant && !renderer.extensions.has('EXT_color_buffer_half_float')) return null
  const type = flottant ? THREE.FloatType : THREE.HalfFloatType
  const H = modele.largeur, G = H / 4, NF = modele.freq.length, NE = 6 + 6 * NF
  const bloc = nom => { const b = modele.plan[nom], n = b.forme.reduce((a, c) => a * c, 1); return poids.subarray(b.debut, b.debut + n) }
  const cible = (w, h) => new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false })
  const donnee = (a, w, h) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t }

  // Les poids d'une couche, rangés par paquets de quatre neurones de sortie : texel (entrée i, paquet k).
  function couche(nom, entrees, biais = true, par = 4) {
    const W = bloc(nom + '.weight'), B = bloc(nom + '.bias'), [sorties, total] = modele.plan[nom + '.weight'].forme
    const g = Math.ceil(sorties / par), w = entrees + (biais ? 1 : 0), a = new Float32Array(w * g * 4)
    for (let k = 0; k < g; k++) for (let c = 0; c < par; c++) {
      const s = par * k + c; if (s >= sorties) continue
      for (let i = 0; i < entrees; i++) a[(k * w + i) * 4 + c] = W[s * total + i]
      if (biais) a[(k * w + entrees) * 4 + c] = B[s]
    }
    return donnee(a, w, g)
  }
  const W1 = couche('entree', NE, false)
  const WM = [0, 1, 2].map(i => couche(`milieu.${i}`, H))
  const WS = couche('sortie', H, true, 3)   // deux paquets de trois : la place, puis la couleur
  const entree = { W: bloc('entree.weight'), B: bloc('entree.bias'), total: modele.plan['entree.weight'].forme[1] }
  const etiquettes = bloc('etiquettes.weight'), E = modele.plan['etiquettes.weight'].forme[1], NUL = modele.gateaux.length

  // Le temps et l'étiquette sont les mêmes pour toutes les perles : leur part de la première couche se calcule ici, une fois par pas.
  const biais = new Float32Array(2 * G * 4)
  function preparer(t, e) {
    const f = new Float32Array(8 + E)
    for (let i = 0; i < 4; i++) { f[i] = Math.sin(t * 2 ** i * Math.PI); f[4 + i] = Math.cos(t * 2 ** i * Math.PI) }
    for (let m = 0; m < 2; m++) {
      for (let i = 0; i < E; i++) f[8 + i] = m ? etiquettes[NUL * E + i] : e[i]
      for (let s = 0; s < H; s++) { let v = entree.B[s]; for (let i = 0; i < 8 + E; i++) v += entree.W[s * entree.total + NE + i] * f[i]; biais[m * H + s] = v }
    }
  }
  const vecteur = melange => { const e = new Float32Array(E); for (const [k, p] of melange) for (let i = 0; i < E; i++) e[i] += p * etiquettes[k * E + i]; return e }

  const u = { uP: { value: P }, uEtat: { value: null }, uA: { value: null }, uW: { value: null }, uB: { value: biais }, uV: { value: null },
    uCos: { value: 1 }, uSin: { value: 0 }, uInsistance: { value: 1 }, uB1: { value: null }, uB2: { value: null }, uPhase: { value: new THREE.Vector2(1, 0) } }
  const mat = fs => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: ENTETE + fs, uniforms: u, depthTest: false, depthWrite: false })
  const m = {
    // Couche 1 : la place de la perle (vue à plusieurs échelles) et sa couleur.
    entree: mat(`uniform sampler2D uEtat, uW; uniform vec4 uB[${2 * G}]; uniform int uP;
      void main() { ivec2 f = ivec2(gl_FragCoord.xy); int moitie = f.x / uP, k = f.y / uP; ivec2 p = ivec2(f.x % uP, f.y % uP);
        vec3 x = texelFetch(uEtat, p, 0).xyz, c = texelFetch(uEtat, p + ivec2(uP, 0), 0).xyz;
        float e[${NE}]; e[0] = x.x; e[1] = x.y; e[2] = x.z; e[3] = c.x; e[4] = c.y; e[5] = c.z;
        for (int d = 0; d < 3; d++) { float w = 1.; for (int j = 0; j < ${NF}; j++) { e[6 + ${NF} * d + j] = sin(x[d] * w); e[${6 + 3 * NF} + ${NF} * d + j] = cos(x[d] * w); w *= 2.; } }
        vec4 s = uB[moitie * ${G} + k];
        for (int i = 0; i < ${NE}; i++) s += texelFetch(uW, ivec2(i, k), 0) * e[i];
        o = silu(s); }`),
    milieu: mat(`uniform sampler2D uA, uW; uniform int uP;
      void main() { ivec2 f = ivec2(gl_FragCoord.xy); int k = f.y / uP, y = f.y % uP;
        vec4 s = texelFetch(uW, ivec2(${H}, k), 0);
        for (int j = 0; j < ${G}; j++) { vec4 a = texelFetch(uA, ivec2(f.x, y + j * uP), 0); int i = 4 * j;
          s += texelFetch(uW, ivec2(i, k), 0) * a.x + texelFetch(uW, ivec2(i + 1, k), 0) * a.y + texelFetch(uW, ivec2(i + 2, k), 0) * a.z + texelFetch(uW, ivec2(i + 3, k), 0) * a.w; }
        o = silu(s); }`),
    sortie: mat(`uniform sampler2D uA, uW; uniform int uP;
      void main() { ivec2 f = ivec2(gl_FragCoord.xy); int k = f.y / uP, y = f.y % uP;
        vec4 s = texelFetch(uW, ivec2(${H}, k), 0);
        for (int j = 0; j < ${G}; j++) { vec4 a = texelFetch(uA, ivec2(f.x, y + j * uP), 0); int i = 4 * j;
          s += texelFetch(uW, ivec2(i, k), 0) * a.x + texelFetch(uW, ivec2(i + 1, k), 0) * a.y + texelFetch(uW, ivec2(i + 2, k), 0) * a.z + texelFetch(uW, ivec2(i + 3, k), 0) * a.w; }
        o = s; }`),
    // Le pas lui-même : une petite rotation qui éloigne la perle du bruit que le réseau vient de deviner.
    pas: mat(`uniform sampler2D uEtat, uV; uniform int uP; uniform float uCos, uSin, uInsistance;
      void main() { ivec2 f = ivec2(gl_FragCoord.xy); int quoi = f.x / uP; ivec2 p = ivec2(f.x % uP, f.y + quoi * uP);
        vec3 avec = texelFetch(uV, p, 0).xyz, sans = texelFetch(uV, p + ivec2(uP, 0), 0).xyz;
        vec3 v = sans + uInsistance * (avec - sans);
        o = vec4(uCos * texelFetch(uEtat, f, 0).xyz - uSin * v, 1.); }`),
    // La secousse : la perle glisse vers un tirage au hasard (deux tirages fixes, que l'on fait tourner).
    secousse: mat(`uniform sampler2D uEtat, uB1, uB2; uniform float uCos, uSin; uniform vec2 uPhase;
      void main() { ivec2 f = ivec2(gl_FragCoord.xy);
        vec3 b = uPhase.x * texelFetch(uB1, f, 0).xyz + uPhase.y * texelFetch(uB2, f, 0).xyz;
        o = vec4(uCos * texelFetch(uEtat, f, 0).xyz + uSin * b, 1.); }`),
    copie: mat(`uniform sampler2D uEtat; void main() { o = texelFetch(uEtat, ivec2(gl_FragCoord.xy), 0); }`),
  }
  const scene = new THREE.Scene(), camera = new THREE.Camera()
  const plein = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m.copie)
  plein.frustumCulled = false; scene.add(plein)
  function passe(materiau, vers) { plein.material = materiau; const avant = renderer.getRenderTarget(); renderer.setRenderTarget(vers); renderer.render(scene, camera); renderer.setRenderTarget(avant) }

  let etat = [cible(2 * P, P), cible(2 * P, P)], depart = cible(2 * P, P)
  const act = [cible(2 * P, G * P), cible(2 * P, G * P)], V = cible(2 * P, 2 * P)

  // Le hasard : deux tirages gaussiens, fixés par une graine.
  function hasard(graine) {
    let s = graine >>> 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    const a = new Float32Array(2 * P * P * 4)
    for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) a[i + c] = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
    return donnee(a, 2 * P, P)
  }
  u.uB1.value = hasard(11); u.uB2.value = hasard(23)

  const R = {
    P, n: P * P, type, flottant,
    niveau: 1,            // ce qu'il reste de hasard dans les perles : 1 = que du hasard, 0 = un gâteau fini
    cours: null,          // le débruitage en cours : { pas, total, passe, ... }
    get etat() { return etat[0].texture }, get avant() { return etat[1].texture },
    bruits: [u.uB1.value, u.uB2.value],
    vecteur,
    // Remplit les perles de hasard pur.
    brouiller(phase = 0) { R.figer(1, phase) },
    // Fige une secousse de force d (0 à 1, part de quart de tour) dans l'état des perles.
    figer(d, phase) {
      const a = d * Math.PI / 2
      u.uEtat.value = etat[0].texture; u.uCos.value = Math.cos(a); u.uSin.value = Math.sin(a); u.uPhase.value.set(Math.cos(phase), Math.sin(phase))
      passe(m.secousse, etat[1]); etat.reverse()
      R.niveau = Math.acos(Math.min(1, Math.cos(a) * Math.cos(R.niveau * Math.PI / 2))) / (Math.PI / 2)
      u.uEtat.value = etat[0].texture; passe(m.copie, etat[1]); passe(m.copie, depart)
      R.departNiveau = R.niveau; R.cours = null
    },
    // Revient au nuage d'avant le dernier débruitage (la même secousse, à la perle près).
    reprendre() { u.uEtat.value = depart.texture; passe(m.copie, etat[0]); passe(m.copie, etat[1]); R.niveau = R.departNiveau; R.cours = null },
    // Lance le débruitage : melange = [[étiquette, part], ...].
    lancer({ melange, insistance = 1, pas = 30 }) {
      const total = Math.max(4, Math.round(pas * R.niveau))
      R.cours = { e: vecteur(melange), insistance, total, pas: 0, passe: 0, t0: R.niveau }
      return total
    },
    // Fait une passe. Renvoie vrai quand un pas entier vient de finir.
    avancer() {
      const c = R.cours; if (!c) return false
      const ta = c.t0 * (1 - c.pas / c.total), tb = c.t0 * (1 - (c.pas + 1) / c.total)
      if (c.passe === 0) { preparer(ta, c.e); u.uEtat.value = etat[0].texture; u.uW.value = W1; passe(m.entree, act[0]) }
      else if (c.passe <= 3) { u.uA.value = act[0].texture; u.uW.value = WM[c.passe - 1]; passe(m.milieu, act[1]); act.reverse() }
      else if (c.passe === 4) { u.uA.value = act[0].texture; u.uW.value = WS; passe(m.sortie, V) }
      else {
        const d = (ta - tb) * Math.PI / 2
        u.uEtat.value = etat[0].texture; u.uV.value = V.texture; u.uCos.value = Math.cos(d); u.uSin.value = Math.sin(d); u.uInsistance.value = c.insistance
        passe(m.pas, etat[1]); etat.reverse()
        c.passe = 0; c.pas++; R.niveau = tb
        if (c.pas >= c.total) { R.niveau = 0; R.cours = null }
        return true
      }
      c.passe++; return false
    },
    finir() { while (R.cours) R.avancer(); u.uEtat.value = etat[0].texture; passe(m.copie, etat[1]) },
    // Pour vérifier le calcul contre PyTorch : écrit des perles, fait tourner le réseau une fois, relit sa sortie.
    verifier(x, t, k) {
      const b = new Float32Array(2 * P * P * 4)
      for (let i = 0; i < P * P; i++) { const px = i % P, py = Math.floor(i / P), j = i % 16
        for (let c = 0; c < 3; c++) { b[(py * 2 * P + px) * 4 + c] = x[j * 6 + c]; b[(py * 2 * P + P + px) * 4 + c] = x[j * 6 + 3 + c] } }
      const tex = donnee(b, 2 * P, P); u.uEtat.value = tex; passe(m.copie, etat[0])
      R.niveau = 1; R.cours = { e: vecteur([[k, 1]]), insistance: 1, total: 1, pas: 0, passe: 0, t0: t }
      for (let i = 0; i < 5; i++) R.avancer()
      const lu = new Float32Array(2 * P * 2 * P * 4); renderer.readRenderTargetPixels(V, 0, 0, 2 * P, 2 * P, lu)
      const v = [], moitie = 0
      for (let j = 0; j < 16; j++) { const px = j % P, py = Math.floor(j / P)
        for (let c = 0; c < 3; c++) v.push(lu[(py * 2 * P + moitie + px) * 4 + c])
        for (let c = 0; c < 3; c++) v.push(lu[((py + P) * 2 * P + moitie + px) * 4 + c]) }
      R.cours = null; tex.dispose(); return v
    },
  }
  return R
}
