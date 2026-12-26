// Le burin : des lignes dont l'épaisseur dit l'ombre, et dont le nombre s'adapte pour rester à la même finesse à l'écran.
export const COMMUN = /* glsl */`
precision highp float;
uniform vec2 uTaille; uniform float uDpr, uEchelle, uTemps, uJour, uVent, uOr, uPas;
uniform sampler2D uBruit, uCouture, uNuages;
uniform vec2 uCentre, uDir; uniform float uLong;
uniform vec4 uBouton;
const vec3 PAPIER = vec3(.929, .890, .804), ENCRE = vec3(.075, .060, .048), OR = vec3(.86, .60, .10), ORCLAIR = vec3(.98, .84, .47);

float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(uBruit, (i + f + .5) / 256.).r; }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= .5; } return s / .9375; }
vec2 plan() { return (gl_FragCoord.xy / uDpr - uTaille * .5) / uEchelle; }

// c : coordonnée à travers les lignes. ombre : 0 papier, 1 encre. Rend la part d'encre.
float burin(float c, float ombre) {
  float g = max(length(vec2(dFdx(c), dFdy(c))), 1e-6);
  float l = log2(1. / (g * uPas * uDpr)), f = floor(l), b = fract(l), k = exp2(f);
  float x = c * k; float aa = g * k * 2.;
  float pair = abs(fract(x + .5) - .5) * 4.;          // distance à la ligne paire, 0 à 2
  float impair = 2. - pair, w = clamp(ombre, 0., 1.) * 2. / (1. + b);
  float s = max(smoothstep(-aa, aa, w - pair), smoothstep(-aa, aa, w * b * 1. + (1. - b) * -.2 - impair));
  return mix(s, ombre, clamp((aa - .9) * 1.4, 0., 1.));
}
float front(vec2 p) { return uJour <= 0. ? 0. : smoothstep(0., .22, uJour * 2.6 - distance(p, uBouton.xy) + (bruit(p * 14.) - .5) * .12); }
vec3 tirer(float encre, float or, vec2 p) { // encrage inégal et grain du papier
  float grain = texture2D(uBruit, gl_FragCoord.xy / uDpr / 97.).g;
  encre = clamp(encre * (.9 + .16 * grain) + (grain > .93 ? .06 : 0.), 0., 1.);
  vec3 papier = mix(PAPIER * (.975 + .04 * grain), ORCLAIR, clamp(or, 0., 1.) * .85), noir = mix(ENCRE, vec3(.36, .20, .03), clamp(or, 0., 1.) * .8);
  return mix(papier, noir, encre);
}
`
export const CIEL_FRAG = COMMUN + /* glsl */`
uniform vec4 uOeil;   // regard x y, ouverture, présence
uniform vec4 uDoigts; // t, sortie, côté, piqûre
uniform float uPlis, uTb;

float nuages(vec2 q) { return texture2D(uNuages, q / 3.2 + .5).r; }
float nuagesJour(vec2 q) { return texture2D(uNuages, q / 3.2 + .5).g; }

void main() {
  vec2 p = plan(), d = p - uCentre, nor = vec2(-uDir.y, uDir.x);
  float t = dot(d, uDir) / uLong + .5, n = dot(d, nor), dans = step(0., t) * step(t, 1.);
  vec4 c = texture2D(uCouture, vec2(clamp(t, .004, .996), .5)); c.xy *= dans;
  float bord = n < 0. ? c.x : c.y, an = abs(n), cote = n < 0. ? -1. : 1.;

  // le tissu du ciel : repoussé par l'ouverture, froncé vers chaque point
  float tb = clamp(t, 0., 1.); vec4 lisse = (texture2D(uCouture, vec2(tb - .03, .5)) + texture2D(uCouture, vec2(tb + .03, .5)) + texture2D(uCouture, vec2(tb, .5)) * 2.) * .25;
  float pousse = (n < 0. ? lisse.x : lisse.y) * exp(-max(an - bord, 0.) / .34) * exp(-pow(max(abs(t - .5) - .5, 0.) * 6., 2.));
  vec2 q = p - nor * cote * pousse + uDir * uLong * c.z * exp(-an / .085);

  // ---- la nuit
  float nu = nuages(q), nu2 = nuages(q + vec2(-.05, .07));
  float relief = (nu - nu2) * 3.4, haut = clamp(p.y + .35, 0., 1.);
  float lum = mix(.66, .20, haut) + relief + (nu - .5) * .75;
  lum += .30 * exp(-abs(an - bord) / .11) * dans * smoothstep(.0, .02, lisse.x);
  float plis = sin(t * uLong * 150. + sin(t * 91.) * 2.) * exp(-max(an - bord, 0.) / .055) * dans;
  lum += plis * (.10 + .5 * abs(c.w)) ;
  float lignes = q.y * 38. + (nu - .5) * 5.2 + relief * 1.2;
  float ombre = clamp(1. - lum, .05, .93);
  float encre = burin(lignes, ombre * .98);
  float croise = burin((q.x * .86 + q.y * .5) * 36. + nu * 3., clamp((ombre - .60) * 1.5, 0., .7)); encre = max(encre, croise);
  // étoiles
  vec2 g = floor(q * 13.), h = texture2D(uBruit, (g + .5) / 256.).ba; vec2 e = fract(q * 13.) - .2 - h * .6; float et = step(.80, h.x) * smoothstep(.55, .3, nu) * smoothstep(.0, .35, haut);
  float etoile = et * smoothstep(1., .4, (abs(e.x) * abs(e.y) * 900. + dot(e, e) * 70.) / (.35 + h.y)); encre *= 1. - clamp(etoile, 0., 1.);

  // ---- le jour : tout rayonne depuis le bouton
  float m = front(p);
  if (m > 0.) {
    vec2 r = p - uBouton.xy; float a = atan(r.y, r.x), l = length(r);
    float njour = nuagesJour(q), rj = (njour - nuagesJour(q - normalize(r + 1e-4) * .06)) * 2.6;
    float rai = bruit(vec2(a * 5.1 + 40., uTemps * .12)) * .6 + bruit(vec2(a * 13. + 9., 3.)) * .4;
    float lj = .80 + .16 * rai - .35 * smoothstep(.2, 1.2, l) * (1. - rai) - max(rj, -.1) * .9 - smoothstep(.52, .7, njour) * .22;
    float ej = burin(a / 6.28318 * 512. + (njour - .5) * 3., clamp(1. - lj, .03, .8)) ;
    encre = mix(encre, ej, m); encre *= 1. - .9 * smoothstep(.12, .0, abs(m - .5) - .25) * step(.02, m) * step(m, .98) * (1. - uJour * .5);
  }
  float or = clamp(c.w * exp(-an / .045) * 1.2, 0., 1.) * dans * .85;
  if (m > 0.) or = max(or, m * .75 * exp(-max(distance(p, uBouton.xy) - uBouton.z, 0.) / (.12 + .2 * uJour)));

  // ---- le bord déchiré : la trame claire, les fils
  float ouvert = dans * smoothstep(.0015, .006, bord), trame = bruit(vec2(t * 420., cote * 9.)) * .014 + bruit(vec2(t * 90., cote * 5.)) * .016;
  float ourlet = ouvert * smoothstep(trame + .002, trame, an - bord);
  encre = mix(encre, .42 * step(.5, fract(t * uLong * 95.)), ourlet);
  encre = mix(encre, 1., ouvert * smoothstep(.004, .0, abs(an - bord - trame - .002)) * .9);
  float couture = uPlis * dans * (1. - ouvert) * smoothstep(.0035, .001, an); encre = max(encre, couture * .9);

  // ---- derrière
  float vide = dans * smoothstep(-.0012, .0012, bord - an - bruit(vec2(t * 260., cote * 3.)) * .008 * ouvert) * ouvert;
  if (vide > 0.) {
    vec2 o = p - (uCentre + uDir * uLong * (uTb - .5)); float R = .185, r = length(o) / R;
    float peau = burin(r * 13. + bruit(o * 9.) * 1.2, .90 - .16 * uOeil.w * smoothstep(3.4, 1., r) * (.6 + .8 * bruit(o * 21.)));
    float ob = max(peau, 1. - uOeil.w * .9 * smoothstep(3.6, 1.6, r) - .06);
    vec2 oy = o / R; float paup = uOeil.z * sqrt(max(0., 1. - oy.x * oy.x * .92)), clos = (1. - uOeil.z) * .30 * max(0., 1. - oy.x * oy.x), hautp = paup * .86 - clos, basp = -paup * .66 - clos;
    float blanc = step(oy.y, hautp) * step(basp, oy.y) * step(abs(oy.x), 1.04) * uOeil.w;
    vec2 ir = oy - uOeil.xy * .34; float ri = length(ir), ai = atan(ir.y, ir.x);
    float so = .12 + .55 * smoothstep(.5, 1.05, length(oy)) + .5 * smoothstep(.22, .0, hautp - oy.y);
    float oe = burin(oy.y * 15. + oy.x * oy.x * 3., so);
    float iris = burin(ai / 6.28318 * 96., .50 + .35 * smoothstep(.30, .52, ri) + .25 * bruit(vec2(ai * 6., 2.)) - .25 * smoothstep(.34, .24, ri));
    oe = mix(oe, iris, smoothstep(.535, .52, ri)); oe = max(oe, smoothstep(.03, .01, abs(ri - .53))); oe = max(oe, smoothstep(.225, .21, ri));
    oe *= smoothstep(.055, .075, length(ir - vec2(-.13, .15)));
    ob = mix(ob, oe, blanc); float cil = min(abs(oy.y - hautp), abs(oy.y - basp)); ob = max(ob, smoothstep(.05, .02, cil) * step(abs(oy.x), 1.04) * uOeil.w * mix(smoothstep(.15, .12, abs(dot(o, uDir))), 1., smoothstep(.1, .4, uOeil.z)));
    encre = mix(encre, ob, vide); or *= 1. - vide;
    or *= 1. - vide;
  }

  // ---- les doigts, par dessus le bord
  if (uDoigts.y > .001) for (int i = 0; i < 4; i++) {
    float k = float(i) - 1.5, s = uDoigts.z, x = n * s, dt = (t - uDoigts.x) * uLong * s;
    float bout = mix(-.14, .178 + (i == 1 ? .022 : i == 2 ? .014 : i == 3 ? -.040 : -.004), uDoigts.y), l = bout - x;
    dt -= k * (.050 + .055 * max(x, -.05)) - .010 * sin(l * 15. + k * 1.7);
    float rr = (.0285 - (i == 3 ? .005 : 0.)) * mix(.74, 1., smoothstep(.0, .085, l)) * (1. + .10 * exp(-pow((l - .080) / .015, 2.)) + .13 * exp(-pow((l - .158) / .020, 2.)));
    float dist = l < rr ? length(vec2(l - rr, dt)) : abs(dt), dedans = smoothstep(-bord, -bord + .004, x);
    float corps = smoothstep(rr + .001, rr - .001, dist) * dedans; if (corps <= 0. && dist > rr + .026) continue;
    float u = dt / rr, noirci = smoothstep(.035, -.075, x);
    float pli = 0.; for (int w = 0; w < 3; w++) { float fw = float(w) - 1.; pli = max(pli, smoothstep(.0016, .0006, abs(l - .080 - fw * .0062 - u * u * .004 * fw)) * smoothstep(.72, .45, abs(u - fw * .1))); pli = max(pli, smoothstep(.0018, .0007, abs(l - .158 - fw * .0080 - u * u * .006 * fw)) * smoothstep(.80, .5, abs(u + fw * .1))); }
    float o = .10 + .62 * smoothstep(.05, 1.02, u) + .28 * smoothstep(-.55, -1., u) + .22 * exp(-pow((l - .118) / .016, 2.)) * smoothstep(-.6, .6, u) + .20 * exp(-pow((l - .205) / .022, 2.));
    float ed = burin(l * 118. + u * u * 2.1, clamp(o + noirci, 0., 1.)); ed = max(ed, burin((l + dt * 1.3) * 92., clamp((o - .55) * 1.4 + noirci, 0., 1.))); ed = max(ed, pli * (1. - noirci));
    vec2 on = vec2((l - .023) / .0185, u / .60); float ro = pow(pow(abs(on.x), 2.6) + pow(abs(on.y), 2.6), 1. / 2.6);
    float ongle = smoothstep(1.03, .97, ro), eo = burin(u * 5.5, .10 + .45 * smoothstep(.1, 1., on.y)); eo *= 1. - smoothstep(.50, .44, length(vec2(on.x - 1.0, on.y * .9)));
    ed = mix(ed, eo, ongle); ed = max(ed, smoothstep(.13, .05, abs(ro - 1.)) * mix(.35, 1., smoothstep(-.9, .5, on.x + on.y * .4)));
    ed = max(ed, smoothstep(.0040, .0020, rr - dist)); ed = max(ed, noirci * noirci);
    if (i == 1 && uDoigts.w > 0.) { float pq = length(vec2(l - .056, dt)); ed = mix(ed, 0., smoothstep(.011, .009, pq)); or = max(or, corps * smoothstep(.010, .008, pq)); ed = max(ed, smoothstep(.003, .001, abs(pq - .010))); }
    float sous = smoothstep(rr + .026, rr, dist) * dedans * step(bord, x + .004); encre = mix(max(encre, burin((x + dt) * 90., sous * .9)), ed, corps); or *= 1. - corps * (i == 1 && uDoigts.w > 0. ? 0. : .9);
  }

  // ---- le bouton
  if (uBouton.z > .002) {
    vec2 b = (p - uBouton.xy) / uBouton.z; float r = length(b);
    float ombreB = smoothstep(1.35, .95, length(b - vec2(.10, -.12))) * (1. - uJour); encre = max(encre, burin((b.x - b.y) * 9., ombreB * .95));
    float disque = smoothstep(1.01, .99, r);
    float lb = .82 + .3 * dot(normalize(b + 1e-4), vec2(-.6, .75)) * smoothstep(.62, 1., r) * (r > .8 ? 1. : -1.) + .12 * b.y;
    float eb = burin(r * 9.5, clamp(1. - lb, .04, .85)); eb = max(eb, smoothstep(.03, .01, abs(r - .98))); eb = max(eb, smoothstep(.022, .008, abs(r - .74)));
    vec2 tr = abs(b) - .23; float trou = smoothstep(.115, .10, length(tr)); eb = max(eb, trou);
    encre = mix(encre, eb, disque); or = mix(or, 1.05 - trou, disque);
  }
  gl_FragColor = vec4(tirer(encre, or, p), 1.);
}
`
export const TERRE_VERT = /* glsl */`
varying vec3 vM, vN; varying float vLoin; uniform float uPenche, uCible;
void main() { vec3 q = position; vec4 m = modelMatrix * vec4(q, 1.); m.x += (uCible - m.x) * uPenche * .012 * max(m.y, 0.) / 8.; vM = m.xyz; vN = mat3(modelMatrix) * normal; vec4 v = viewMatrix * m; vLoin = -v.z; gl_Position = projectionMatrix * v; }
`
export const TERRE_FRAG = COMMUN + /* glsl */`
varying vec3 vM, vN; varying float vLoin; uniform float uProche, uFin, uEau, uFreq;
void main() {
  vec2 p = plan(); vec3 N = normalize(vN), V = normalize(cameraPosition - vM); float m = front(p);
  float loin = smoothstep(uProche, uFin, vLoin), br = fbm(vM.xz * .55 + vM.y * .3);
  vec3 L = normalize(mix(vec3(-.45, .62, -.25), vec3(.25, .35, -.55), m)); float lum, encre, or = 0.;
  if (uEau > .5) {
    float vagues = bruit(vec2(vM.x * .35, vM.z * 1.1 + uTemps * .5)) * .6 + bruit(vec2(vM.x * 1.3 + uTemps * .3, vM.z * 3.)) * .4;
    float reflet = exp(-pow((p.x - uBouton.x) / (.10 + .10 * m), 2.)) * (.25 * uOr + m);
    lum = .52 + .45 * (vagues - .45) + .22 * loin + reflet * .6 + m * .2; encre = burin(vM.z * 2.2 + vagues * .5, clamp(1. - lum, .06, .9)); or = reflet * .9 * step(.35, vagues + reflet * .3);
  } else {
    float lam = dot(N, L); lum = .30 + .62 * smoothstep(-.25, .95, lam) + (br - .5) * .55 + m * .16;
    lum = mix(lum, .74 + .12 * lam, loin * .78); lum -= .22 * smoothstep(3., -.5, vM.y) * (1. - loin) * (1. - m);
    float o = clamp(1. - lum + smoothstep(.30, .05, dot(N, V)) * (1. - loin) * .5, .06, .95);
    float a = (vM.x * .55 + vM.y * 1.25 + vM.z * .30) * uFreq + br * 1.6, b = (-vM.x * .75 + vM.y * .55 + vM.z * .55) * uFreq + br;
    encre = burin(a, o * .95); encre = max(encre, burin(b, clamp((o - .50) * 1.6, 0., .85)));
    or = m * smoothstep(.2, .9, lam) * .45 * exp(-distance(p, uBouton.xy) / .5);
  }
  gl_FragColor = vec4(tirer(encre, or, p), 1.);
}
`
