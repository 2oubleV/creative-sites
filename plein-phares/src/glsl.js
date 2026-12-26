// La nuit est noire : chaque matière ne montre que ce que les phares lui envoient.
export const COMMUN = /* glsl */`
uniform vec3 uCam, uDir; uniform vec2 uCos; uniform float uOn, uPlein, uCodes, uT;
float cone(vec3 p) { vec3 v = p - uCam; float s = smoothstep(uCos.x, uCos.y, dot(normalize(v), uDir)); return s * s; }
float faisceau(vec3 p) { return cone(p) * uOn + uPlein; }
// la bruine avale ce qui est loin ; plein phares, on voit jusqu'au bout
float brume(vec3 p) { float d = length(p - uCam) / mix(250., 2600., uPlein); return exp(-d * d); }
float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x), mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y); }
`
const VERT = /* glsl */`
varying vec2 vUv; varying vec3 vW;
void main() {
  vUv = uv; vec4 p = vec4(position, 1.);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #endif
}`

// Ce qui se perd dans la bruine disparaît en pointillé, au lieu de rester en silhouette noire.
const PERCER = /* glsl */`
void percer(vec3 p) { if (brume(p) < .2 + .1 * hasard(gl_FragCoord.xy)) discard; }`

// Film rétroréfléchissant : il renvoie la lumière vers celui qui éclaire, avec sa trame en nid d'abeille.
const NID = /* glsl */`
float nid(vec2 uv, float n) { vec2 h = uv * n; h.x += floor(h.y) * .5; vec2 f = fract(h) - .5; return .86 + .14 * smoothstep(.5, .3, max(abs(f.x), abs(f.y))); }`

export const panneau = {
  vertexShader: VERT,
  fragmentShader: COMMUN + PERCER + NID + /* glsl */`
uniform sampler2D map; uniform float uAmb, uExtra, uLarge, uGain; varying vec2 vUv; varying vec3 vW;
void main() {
  vec4 t = texture2D(map, vUv); if (t.a < .5) discard; percer(vW);
  float f = min(faisceau(vW) * uGain + uExtra, 1.6);
  vec3 c = t.rgb * (uAmb + uCodes * .03 + f * nid(vUv * vec2(uLarge, 1.), 46.));
  c *= min(1., 1.18 / max(max(c.r, c.g), max(c.b, .001))); // le blanc ne déborde pas : le fond coloré garde sa couleur, le mot reste lisible
  gl_FragColor = vec4(c * brume(vW), 1.);
}` }

// Le grand panneau brun : lamelles à trois faces qui tournent selon uX (-1 : sens B, 0 : attente, +1 : sens A).
export const cible = {
  vertexShader: VERT,
  fragmentShader: COMMUN + PERCER + NID + /* glsl */`
uniform sampler2D map, faces; uniform vec4 uRect; uniform float uAmb, uExtra, uX, uLames; varying vec2 vUv; varying vec3 vW;
void main() {
  vec4 t = texture2D(map, vUv); if (t.a < .5) discard; percer(vW);
  vec3 col = t.rgb; vec2 q = (vUv - uRect.xy) / uRect.zw;
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float i = floor(q.x * uLames), u = fract(q.x * uLames), r = hasard(vec2(i, 3.));
    float a = abs(uX); a += (1. - step(.97, a)) * .035 * sin(uT * (5. + r * 6.) + i * 2.4) * step(.02, a) + (1. - step(.97, a)) * .02 * step(.985, sin(uT * .9 + r * 40.));
    float p = clamp(a * 1.7 - r * .7, 0., 1.); p = p * p * (3. - 2. * p);
    float cote = uX > 0. ? 0. : 2., b = 1. - p, ombre; vec2 uvf;
    if (u < b) { uvf = vec2((1. + (i + u / max(b, .001)) / uLames) / 3., q.y); ombre = mix(1., .3, p); }
    else { uvf = vec2((cote + (i + (u - b) / max(1. - b, .001)) / uLames) / 3., q.y); ombre = mix(.3, 1., p); }
    col = texture2D(faces, uvf).rgb * ombre * (.55 + .45 * smoothstep(0., .08, u) * smoothstep(1., .92, u));
  }
  float f = faisceau(vW) * .45 + uExtra;
  gl_FragColor = vec4(col * (uAmb + f * nid(vUv, 40.)) * brume(vW), 1.);
}` }

export const sol = {
  vertexShader: VERT,
  fragmentShader: COMMUN + /* glsl */`
varying vec3 vW;
void main() {
  float dz = uCam.z - vW.z, dx = vW.x - uCam.x, ax = abs(vW.x);
  float g = bruit(vW.xz * 7.) * .55 + bruit(vW.xz * 41.) * .45;
  float route = smoothstep(9.2, 8.6, ax);
  vec3 mat = mix(vec3(.012, .022, .014) * (.5 + g), vec3(.034, .036, .042) * (.55 + .9 * g), route);
  float codes = uCodes * exp(-pow(dx / (2.4 + dz * .11), 2.)) * smoothstep(1., 7., dz) * exp(-dz / 34.) * 1.15;
  float f = (cone(vW) * uOn + uPlein * .32) / (1. + dz * dz * .0007);
  float lum = codes + f * 1.1;
  float tiret = step(fract(vW.z / 13.), 3. / 13.);
  float m = (1. - smoothstep(.08, .11, abs(ax - 1.75))) * tiret + (1. - smoothstep(.10, .14, abs(ax - 5.4))) ;
  m *= .75 + .25 * g;
  vec3 c = mat * lum * 5.2 + vec3(.92, .94, .88) * m * lum * 2.4 * route;
  c += vec3(.9, .95, 1.) * pow(g, 9.) * lum * route * .6; // l'asphalte mouillé scintille
  // phares éteints, la chaussée mouillée renvoie un peu de la lueur de la ville : on devine la route
  c += vec3(.24, .11, .045) * smoothstep(8., 90., dz) * exp(-dx * dx * .002) * (route * (.16 + .55 * m) + (1. - route) * .025);
  gl_FragColor = vec4(c, 1.);
}` }

// Poteaux, portiques, glissières : de l'acier galvanisé qui ne brille que dans le faisceau.
export const acier = {
  vertexShader: `varying vec3 vCol;` + VERT,
  fragmentShader: COMMUN + PERCER + /* glsl */`
varying vec3 vW; varying vec2 vUv; varying vec3 vCol;
void main() {
  percer(vW); float dz = uCam.z - vW.z;
  float codes = uCodes * exp(-pow((vW.x - uCam.x) / (5. + dz * .12), 2.)) * exp(-dz / 40.) * step(0., dz) * .1;
  gl_FragColor = vec4(vCol * (.004 + codes + faisceau(vW) * .5) * brume(vW), 1.);
}` }

// Petits réflecteurs et panneaux lointains : des pastilles qui renvoient tout ce qu'elles reçoivent.
export const pastille = {
  vertexShader: `varying vec3 vCol;` + VERT,
  fragmentShader: COMMUN + /* glsl */`
varying vec3 vW; varying vec2 vUv; varying vec3 vCol;
void main() {
  float dz = uCam.z - vW.z;
  float codes = uCodes * exp(-dz / 55.) * smoothstep(2., 10., dz) * .5;
  gl_FragColor = vec4(vCol * (.004 + codes + faisceau(vW) * 3.) * brume(vW), 1.);
}` }

// Panneaux lointains : seize mots dans une planche, invisibles tant qu'aucune lumière ne les touche.
export const lointain = {
  vertexShader: /* glsl */`
attribute float aCase; varying vec2 vUv; varying vec3 vW;
void main() { vUv = (vec2(mod(aCase, 4.), floor(aCase / 4.)) + uv) / 4.; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: COMMUN + /* glsl */`
uniform sampler2D map; varying vec2 vUv; varying vec3 vW;
void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * t.a * min(faisceau(vW) * 1.5, 1.5) * brume(vW), 1.); }` }

export const signal = {
  vertexShader: VERT,
  fragmentShader: COMMUN + /* glsl */`
uniform sampler2D map; uniform float uEtat, uFlash; varying vec2 vUv; varying vec3 vW;
void main() { vec3 c = texture2D(map, vec2((vUv.x + uEtat) * .5, vUv.y)).rgb; gl_FragColor = vec4(c * (1.5 + uFlash * 3.) * brume(vW), 1.); }` }

export const ciel = {
  vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position.z = gl_Position.w; }`,
  fragmentShader: COMMUN + /* glsl */`
varying vec3 vD; uniform float uBout;
void main() {
  vec3 d = normalize(vD); float h = max(d.y, 0.);
  vec3 c = mix(vec3(.016, .022, .045), vec3(.003, .004, .010), pow(h, .45));
  float az = atan(d.x, -d.z);
  c += vec3(.20, .09, .03) * exp(-h * 16.) * exp(-az * az * 2.2) * .55;                 // la ville, loin devant
  vec2 e = vec2(az * 60., d.y * 95.); vec2 ie = floor(e); float r = hasard(ie);
  c += step(.985, r) * smoothstep(.16, .03, length(fract(e) - .5)) * (.5 + .5 * sin(uT * (1. + r * 3.) + r * 90.)) * smoothstep(.05, .3, d.y) * .5;
  float s = smoothstep(uCos.x - .012, 1., dot(d, uDir)); c += vec3(1., .93, .8) * s * s * .045 * uOn + uPlein * vec3(.02, .022, .03); // le halo dans la bruine
  for (int i = 0; i < 2; i++) { float fi = float(i); vec2 b = vec2(-.42 + fi * .93, .028 + .016 * fi);          // balises d'antennes
    c += vec3(1., .08, .05) * smoothstep(.006, .001, length(vec2(az, d.y) - b)) * step(.5, fract(uT * (.42 + fi * .09) + fi * .3)); }
  c += vec3(1., .97, .9) * uBout * exp(-(az * az + d.y * d.y * 3.) * mix(900., 1.5, pow(uBout, 1.4)));                               // le bout du tunnel
  gl_FragColor = vec4(c, 1.);
}` }

export const bruine = {
  vertexShader: COMMUN + /* glsl */`
attribute float aR; varying float vL; uniform float uPx;
void main() {
  vec3 p = position;
  p.y = mod(p.y - uT * (9. + aR * 5.), 32.);
  p.x = uCam.x + mod(p.x - uCam.x + 34., 68.) - 34.;
  p.z = uCam.z + 3. - mod(p.z - uCam.z, 96.);
  float d = length(p - uCam), dz = uCam.z - p.z;
  vL = (cone(p) * uOn * 1.2 + uPlein * .4) / (1. + d * d * .0009) + uCodes * exp(-pow((p.x - uCam.x) / (3. + dz * .12), 2.)) * exp(-dz / 22.) * smoothstep(6., 0., p.y) * .3;
  vL *= smoothstep(3., 9., d);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  gl_PointSize = clamp(uPx * 2.2 / gl_Position.w, 1.5, 12.);
}`,
  fragmentShader: /* glsl */`
varying float vL;
void main() { vec2 q = gl_PointCoord - .5; if (vL < .004) discard; float a = smoothstep(.09, 0., abs(q.x + q.y * .12)) * smoothstep(.5, .1, abs(q.y)); gl_FragColor = vec4(vec3(1., .96, .88) * a * vL, 1.); }` }

// Les faisceaux des projecteurs du modèle : des rubans de lumière.
export const rayon = {
  vertexShader: /* glsl */`attribute float aA; varying float vA; varying vec2 vUv; void main() { vA = aA; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */`varying float vA; varying vec2 vUv; void main() { float b = smoothstep(.5, 0., abs(vUv.x - .5)); gl_FragColor = vec4(vec3(1., .93, .78) * b * b * vA * mix(1., .35, vUv.y), 1.); }` }
