"""Nonpareilles : entraîne le petit modèle de diffusion du site.

Les données : six gâteaux dessinés en perles de sucre par ce script (une perle = une place x, y, z
et une couleur r, v, b). Le modèle : un réseau qui, pour une perle bruitée, un niveau de bruit et
une étiquette, prédit la « vitesse » v (Salimans et Ho, 2022) d'où l'on tire le bruit à retirer.
Une fois sur sept environ, l'étiquette est cachée pendant l'entraînement : c'est ce qui permet
ensuite de régler l'insistance (guidage sans classifieur).

Usage : python entrainer.py [largeur] [pas] [dossier de sortie]
Sorties : modele.bin (les poids, en nombres de 32 bits) et modele.json (leur plan).
"""
import json, math, sys, time
import numpy as np
import torch
from torch import nn

GATEAUX = ['religieuse', 'paris-brest', 'croquembouche', 'mille-feuille', 'eclair', 'macaron']
SOL = -1.7            # hauteur de l'assiette, avant mise à l'échelle
ECHELLE = 1.45        # pour que les gâteaux aient à peu près la taille du nuage de bruit (écart-type proche de 1)
FREQ = [1.0, 2.0, 4.0, 8.0, 16.0]
rng = np.random.default_rng(7)

# ---------- Les couleurs ----------
def hexa(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
CHOU, CHOU_CLAIR, CARAMEL, CREME = hexa('#D9A45A'), hexa('#EBC27E'), hexa('#B86F1C'), hexa('#FFF1D2')
CHOCOLAT, CAFE, ROSE, ROSE_CLAIR = hexa('#4A2A1A'), hexa('#7A4A2A'), hexa('#E98DA6'), hexa('#F6B7C6')
BLANC, PRALINE, FEUILLETE = hexa('#FFFFFF'), hexa('#E6BE86'), hexa('#C68E42')

# ---------- Des formes simples, en nuages de points ----------
def sphere(n, c, r, ecrase=1.0):
    d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    p = d * r; p[:, 1] *= ecrase
    return p + np.array(c), d

def teinte(n, couleur, bruit=.035): return np.clip(couleur + rng.normal(scale=bruit, size=(n, 3)), 0, 1)

def religieuse(n):
    n1, n2, n3 = int(n * .56), int(n * .24), n - int(n * .56) - int(n * .24)
    corps, d = sphere(n1, (0, SOL + .95, 0), 1.05, .9)
    c1 = teinte(n1, CHOU); haut = d[:, 1] > .42 + .08 * np.sin(np.arctan2(d[:, 2], d[:, 0]) * 7); c1[haut] = teinte(haut.sum(), CHOCOLAT, .02)
    tete, d = sphere(n2, (0, SOL + 2.28, 0), .56, .92)
    c2 = teinte(n2, CHOU); haut = d[:, 1] > .25 + .1 * np.sin(np.arctan2(d[:, 2], d[:, 0]) * 6); c2[haut] = teinte(haut.sum(), CHOCOLAT, .02)
    k = rng.integers(0, 11, n3); a = k / 11 * 2 * math.pi
    col, _ = sphere(n3, (0, 0, 0), .19); col += np.stack([np.cos(a) * .66, np.full(n3, SOL + 1.78), np.sin(a) * .66], 1)
    return np.concatenate([corps, tete, col]), np.concatenate([c1, c2, teinte(n3, CREME, .02)])

def paris_brest(n):
    u, v = rng.uniform(0, 2 * math.pi, n), rng.uniform(0, 2 * math.pi, n)
    R, r = 1.3, .43
    creme = np.abs(np.sin(v)) < .28                       # la bande du milieu : la crème pochée, en festons
    rr = np.where(creme, r * (1.1 + .13 * np.cos(u * 16)), r)
    p = np.stack([(R + rr * np.cos(v)) * np.cos(u), SOL + .47 + r * np.sin(v) * 1.05, (R + rr * np.cos(v)) * np.sin(u)], 1)
    c = teinte(n, CHOU); c[creme] = teinte(creme.sum(), PRALINE, .025)
    sucre = (~creme) & (np.sin(v) > .35) & (rng.random(n) < .45); c[sucre] = teinte(sucre.sum(), BLANC, .015)   # le voile de sucre glace
    return p, c

def croquembouche(n):
    centres, y, H, R0, r = [], SOL + .25, 3.45, 1.12, .25
    k = 0
    while y < SOL + H - .3:
        R = R0 * (1 - (y - SOL) / H); m = max(1, int(2 * math.pi * R / (2 * r * .93)))
        for j in range(m):
            a = (j + .5 * (k % 2)) / m * 2 * math.pi
            centres.append((R * math.cos(a), y, R * math.sin(a)))
        y += .41; k += 1
    centres.append((0, SOL + H - .12, 0)); centres = np.array(centres)
    i = rng.integers(0, len(centres), n)
    p, d = sphere(n, (0, 0, 0), r); p += centres[i]
    c = teinte(n, CARAMEL, .04); clair = d[:, 1] < -.1; c[clair] = teinte(clair.sum(), CHOU_CLAIR, .03)
    perle = rng.random(n) < .06; c[perle] = teinte(perle.sum(), BLANC, .01)
    return p, c

def boite(n, c, t):
    c, t = np.array(c), np.array(t); aires = np.array([t[1] * t[2], t[0] * t[2], t[0] * t[1]])
    f = rng.choice(3, n, p=aires / aires.sum()); p = rng.uniform(-1, 1, (n, 3)); p[np.arange(n), f] = rng.choice([-1, 1], n)
    return p * t + c, f, p

def mille_feuille(n):
    L, l = 1.4, .62; pts, cols = [], []
    for j, y in enumerate([.1, .66, 1.22]):
        m = n // 5 if j < 2 else int(n * .28)
        p, f, q = boite(m, (0, SOL + y, 0), (L, .1, l)); c = teinte(m, FEUILLETE, .05)
        if j == 2:                                        # le glaçage : blanc, avec ses chevrons de chocolat
            dessus = (f == 1) & (q[:, 1] > 0); c[dessus] = teinte(dessus.sum(), BLANC, .015)
            ray = dessus & (np.sin(p[:, 0] * 7.5 + np.abs(p[:, 2]) * 4.5) > .55); c[ray] = teinte(ray.sum(), CHOCOLAT, .02)
        pts.append(p); cols.append(c)
    m = n - sum(len(p) for p in pts)                      # deux étages de crème pochée
    gx, gz = np.meshgrid(np.linspace(-L + .2, L - .2, 7), np.linspace(-l + .2, l - .2, 3)); g = np.stack([gx.ravel(), gz.ravel()], 1)
    i = rng.integers(0, len(g), m); e = rng.integers(0, 2, m)
    p, _ = sphere(m, (0, 0, 0), .2, .95); p += np.stack([g[i, 0], SOL + .38 + e * .56, g[i, 1]], 1)
    pts.append(p); cols.append(teinte(m, CREME, .02))
    return np.concatenate(pts), np.concatenate(cols)

def eclair(n):
    L, r = 1.0, .5
    a = rng.uniform(-L - r, L + r, n); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    p = d * r; corps = np.abs(a) <= L                       # un tube, fermé par deux demi-boules
    dc = d.copy(); dc[:, 0] = 0; dc /= np.linalg.norm(dc, axis=1, keepdims=True)
    p[corps] = dc[corps] * r; p[corps, 0] = a[corps]
    p[~corps, 0] = np.sign(a[~corps]) * (L + np.abs(p[~corps, 0]))
    ny = p[:, 1] / r; p[:, 1] = p[:, 1] * .86 + SOL + .46
    c = teinte(n, CHOU); glace = ny > .38 + .06 * np.sin(p[:, 0] * 9); c[glace] = teinte(glace.sum(), CAFE, .02)
    reflet = glace & (np.abs(p[:, 2] + .12) < .05) & (np.abs(p[:, 0]) < .8); c[reflet] = teinte(reflet.sum(), CHOU_CLAIR, .02)
    return p, c

def macaron(n):
    R, h = 1.22, .42; n1 = int(n * .38); pts, cols = [], []
    for signe in (1, -1):                                 # deux coques bombées
        rho = R * np.sqrt(rng.uniform(0, 1, n1)); a = rng.uniform(0, 2 * math.pi, n1)
        y = h * (1 - (rho / R) ** 3.2)
        pts.append(np.stack([rho * np.cos(a), SOL + .66 + signe * (.17 + y), rho * np.sin(a)], 1)); cols.append(teinte(n1, ROSE, .03))
    m = n - 2 * n1; a = rng.uniform(0, 2 * math.pi, m); e = rng.uniform(-1, 1, m)
    pied = np.abs(e) > .45                                 # la collerette, plus claire et frisée, puis la ganache au milieu
    rr = np.where(pied, R * (1.0 + .035 * np.sin(a * 40)), R * .93)
    pts.append(np.stack([rr * np.cos(a), SOL + .66 + e * .2, rr * np.sin(a)], 1))
    c = teinte(m, CREME, .02); c[pied] = teinte(pied.sum(), ROSE_CLAIR, .03); cols.append(c)
    return np.concatenate(pts), np.concatenate(cols)

FORMES = [religieuse, paris_brest, croquembouche, mille_feuille, eclair, macaron]

def donnees(n=60000):
    X, K = [], []
    for k, f in enumerate(FORMES):
        p, c = f(n); p = p + rng.normal(scale=.012, size=p.shape)
        X.append(np.concatenate([p * ECHELLE, (c - .5) / .25], 1)); K.append(np.full(len(p), k))
    return np.concatenate(X).astype(np.float32), np.concatenate(K)

# ---------- Le réseau ----------
def traits(x):   # la place d'une perle, vue à plusieurs échelles (sinus et cosinus), et sa couleur
    w = torch.tensor(FREQ, device=x.device); a = x[:, :3, None] * w
    return torch.cat([x, torch.sin(a).flatten(1), torch.cos(a).flatten(1)], 1)

def temps(t):
    w = torch.tensor([1., 2., 4., 8.], device=t.device) * math.pi; a = t[:, None] * w
    return torch.cat([torch.sin(a), torch.cos(a)], 1)

class Reseau(nn.Module):
    def __init__(self, H=96, couches=4, E=16):
        super().__init__()
        self.etiquettes = nn.Embedding(len(GATEAUX) + 1, E)   # la dernière : « pas d'étiquette »
        self.entree = nn.Linear(6 + 6 * len(FREQ) + 8 + E, H)
        self.milieu = nn.ModuleList([nn.Linear(H, H) for _ in range(couches - 1)])
        self.sortie = nn.Linear(H, 6)
    def forward(self, x, t, e):       # e : le vecteur d'étiquette (permet aussi les mélanges)
        h = nn.functional.silu(self.entree(torch.cat([traits(x), temps(t), e], 1)))
        for c in self.milieu: h = nn.functional.silu(c(h))
        return self.sortie(h)

def echantillonner(net, e, n=8000, pas=30, insistance=1.0, graine=0, depart=None, t0=1.0):
    """DDIM déterministe en prédiction v : chaque pas est une petite rotation entre bruit et gâteau."""
    g = torch.Generator().manual_seed(graine); x = torch.randn(n, 6, generator=g) if depart is None else depart
    nul = net.etiquettes.weight[-1].expand(n, -1); e = e.expand(n, -1)
    ts = torch.linspace(t0, 0, pas + 1)
    with torch.no_grad():
        for a, b in zip(ts[:-1], ts[1:]):
            t = torch.full((n,), float(a)); v = net(x, t, e)
            if insistance != 1.0: vn = net(x, t, nul); v = vn + insistance * (v - vn)
            d = (a - b) * math.pi / 2; x = math.cos(d) * x - math.sin(d) * v
    return x

def exporter(net, H, PAS, sortie):
    """Les poids, à plat, dans l'ordre où le site les lit, et de quoi vérifier que le site calcule comme PyTorch."""
    plan, blocs, n = {}, [], 0
    for nom, p in net.state_dict().items():
        a = p.detach().numpy().astype(np.float32); plan[nom] = {'debut': n, 'forme': list(a.shape)}; blocs.append(a.ravel()); n += a.size
    np.concatenate(blocs).tofile(f'{sortie}/modele.bin')
    g = torch.Generator().manual_seed(3); controle = []
    for t, k in [(.3, 2), (.8, len(GATEAUX)), (1., 0)]:
        x = torch.randn(16, 6, generator=g)
        with torch.no_grad(): v = net(x, torch.full((16,), t), net.etiquettes.weight[k].expand(16, -1))
        controle.append({'t': t, 'etiquette': k, 'x': [round(float(a), 6) for a in x.ravel()], 'v': [round(float(a), 6) for a in v.ravel()]})
    json.dump({'gateaux': GATEAUX, 'largeur': H, 'couches': 4, 'sol': SOL * ECHELLE, 'echelle': ECHELLE, 'freq': FREQ, 'reglages': n,
               'pas_entrainement': PAS, 'plan': plan, 'controle': controle}, open(f'{sortie}/modele.json', 'w'), ensure_ascii=False)
    print('réglages', n)

if __name__ == '__main__':
    H = int(sys.argv[1]) if len(sys.argv) > 1 else 96
    PAS = int(sys.argv[2]) if len(sys.argv) > 2 else 40000
    sortie = sys.argv[3] if len(sys.argv) > 3 else '.'
    torch.manual_seed(0)
    X, K = donnees(); X, K = torch.tensor(X), torch.tensor(K)
    print('perles', len(X), 'écart-type par axe', X.std(0).numpy().round(2))
    net, moy = Reseau(H), Reseau(H); moy.load_state_dict(net.state_dict())
    opt = torch.optim.AdamW(net.parameters(), lr=2e-3, weight_decay=0)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=PAS, pct_start=.03)
    debut = time.time()
    for pas in range(PAS):
        i = torch.randint(0, len(X), (8192,)); x0, k = X[i], K[i].clone()
        k[torch.rand(len(k)) < .15] = len(GATEAUX)                      # on cache l'étiquette, parfois
        t = torch.rand(len(i)); a, s = torch.cos(t * math.pi / 2)[:, None], torch.sin(t * math.pi / 2)[:, None]
        bruit = torch.randn_like(x0); xt = a * x0 + s * bruit; cible = a * bruit - s * x0
        perte = ((net(xt, t, net.etiquettes(k)) - cible) ** 2).mean()
        opt.zero_grad(); perte.backward(); opt.step(); plan.step()
        with torch.no_grad():
            d = min(.999, (1 + pas) / (10 + pas))
            for p, q in zip(moy.parameters(), net.parameters()): p.lerp_(q, 1 - d)
        if pas % 2000 == 0 or pas == PAS - 1: print(pas, round(perte.item(), 4), f'{time.time() - debut:.0f} s', flush=True)
    torch.save(moy.state_dict(), f'{sortie}/modele-{H}.pt')
    exporter(moy, H, PAS, sortie)
