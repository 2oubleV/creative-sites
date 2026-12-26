"""Calcule, avec le vrai modèle CamemBERT, tout ce que le site affiche.

Pour chaque phrase :
- le sens que le modèle donne au mot cible, pour CHAQUE combinaison de panneaux éclairés
  (un panneau éteint = le modèle n'a pas le droit de le regarder : masque d'attention à 0) ;
- les vrais poids d'attention du mot cible, tête par tête, étage par étage ;
- pour la phrase finale, le mot que le modèle devine à la place du trou.

Usage : python attention.py phrases.json [sortie.json]
"""
import itertools, json, sys
import torch
from transformers import AutoModelForMaskedLM, AutoTokenizer

NOM = 'almanach/camembert-base'
tok = AutoTokenizer.from_pretrained(NOM)
modele = AutoModelForMaskedLM.from_pretrained(NOM, use_safetensors=True, attn_implementation='eager').eval()


def decoupe(blocs, cible=None, mot=None):
    """Texte complet, et pour chaque jeton le numéro de son bloc (-1 : jeton spécial)."""
    texte, bornes, pos = '', [], 0
    for i, b in enumerate(blocs):
        if i and not b.startswith((',', '.')): texte += ' '
        debut = len(texte); texte += b; bornes.append((debut, len(texte)))
    enc = tok(texte, return_offsets_mapping=True, return_tensors='pt')
    offs = enc.pop('offset_mapping')[0].tolist()
    bloc_de = []
    for a, z in offs:
        if a == z: bloc_de.append(-1); continue
        m = (a + z) / 2
        bloc_de.append(next(i for i, (d, f) in enumerate(bornes) if d <= m <= f))
    jetons_cible = []
    if mot is not None:
        d = texte.lower().index(mot.lower(), bornes[cible][0] if cible is not None else 0); f = d + len(mot)
        jetons_cible = [k for k, (a, z) in enumerate(offs) if a != z and a < f and z > d]
    return texte, enc, bloc_de, jetons_cible


@torch.no_grad()
def passe(enc, masque=None, attentions=False):
    e = dict(enc)
    if masque is not None: e['attention_mask'] = masque
    return modele(**e, output_hidden_states=True, output_attentions=attentions)


def vecteur(sortie, jetons):
    h = torch.stack(sortie.hidden_states[-4:]).mean(0)[0]
    return torch.nn.functional.normalize(h[jetons].mean(0), dim=0)


def prototype(phrases, mot):
    vs = []
    for p in phrases:
        _, enc, _, jc = decoupe([p], 0, mot)
        vs.append(vecteur(passe(enc), jc))
    return vs


def sous_ensembles(n):
    for bits in range(1 << n): yield bits, [i for i in range(n) if bits >> i & 1]


def phrase_sens(ph):
    blocs, cible, mot = ph['blocs'], ph['cible'], ph['mot']
    texte, enc, bloc_de, jc = decoupe(blocs, cible, mot)
    pa, pb = prototype(ph['sens'][0]['exemples'], mot), prototype(ph['sens'][1]['exemples'], mot)
    A, B = torch.stack(pa).mean(0), torch.stack(pb).mean(0)
    # échelle : écart typique entre les deux sens sur les phrases d'exemple (chacune jugée sans elle-même)
    ecarts = []
    for vs, autres, signe in ((pa, B, 1), (pb, A, -1)):
        for i, v in enumerate(vs):
            soi = torch.stack([x for j, x in enumerate(vs) if j != i]).mean(0)
            ecarts.append(float(v @ soi - v @ autres))
    echelle = sum(ecarts) / len(ecarts)
    contexte = [i for i in range(len(blocs)) if i != cible]
    scores = []
    for bits, visibles in sous_ensembles(len(contexte)):
        vus = {cible} | {contexte[i] for i in visibles}
        masque = torch.tensor([[1 if (b == -1 or b in vus) else 0 for b in bloc_de]])
        v = vecteur(passe(enc, masque), jc)
        scores.append(round(float(v @ A - v @ B) / echelle, 3))
    # attention du mot cible, phrase entière visible
    att = passe(enc, attentions=True).attentions  # 12 étages de [1, 12 têtes, T, T]
    etages, noms = [], tok.convert_ids_to_tokens(enc['input_ids'][0])
    for a in att:
        lignes = a[0][:, jc, :].mean(1)  # [têtes, T]
        tetes = []
        for l in lignes:
            # dernières cases : la ponctuation, puis les deux repères invisibles de début et de fin de phrase
            par_bloc = [0.0] * len(blocs); reperes = ponct = 0.0
            for k, b in enumerate(bloc_de):
                if b == -1: reperes += float(l[k])
                elif noms[k].strip('▁') in (',', '.', "'"): ponct += float(l[k])
                else: par_bloc[b] += float(l[k])
            tetes.append([round(x, 3) for x in par_bloc] + [round(ponct, 3), round(reperes, 3)])
        etages.append(tetes)
    return {'texte': texte, 'contexte': contexte, 'scores': scores, 'echelle': round(echelle, 4), 'attention': etages,
            'jetons': tok.convert_ids_to_tokens(enc['input_ids'][0])}


def phrase_trou(ph):
    blocs, trou = ph['blocs'], ph['trou']
    blocs2 = [b.replace('___', '<mask>') for b in blocs]
    texte, enc, bloc_de, _ = decoupe(blocs2)
    k = (enc['input_ids'][0] == tok.mask_token_id).nonzero()[0, 0]
    contexte = [i for i in range(len(blocs)) if i != trou]
    devine = []
    for bits, visibles in sous_ensembles(len(contexte)):
        vus = {trou} | {contexte[i] for i in visibles}
        masque = torch.tensor([[1 if (b == -1 or b in vus) else 0 for b in bloc_de]])
        p = passe(enc, masque).logits[0, k].softmax(-1)
        haut, mots = p.topk(60), []
        for prob, idx in zip(haut.values, haut.indices):
            j = tok.convert_ids_to_tokens(int(idx))
            if j.startswith('▁') and j[1:].isalpha() and len(j) > 2: mots.append([j[1:], round(float(prob), 3)])
            if len(mots) == 3: break
        devine.append(mots)
    return {'texte': texte, 'contexte': contexte, 'devine': devine}


if __name__ == '__main__':
    entree = json.load(open(sys.argv[1]))
    sortie = {'modele': NOM, 'phrases': []}
    parid = {p['id']: p for p in entree['phrases']}
    for ph in entree['phrases']:
        if 'comme' in ph: ph['sens'] = parid[ph['comme']]['sens']; ph['mot'] = parid[ph['comme']]['mot']
        r = phrase_trou(ph) if 'trou' in ph else phrase_sens(ph)
        sortie['phrases'].append({**{k: v for k, v in ph.items() if k != 'sens'}, **r,
                                  **({'sens': [s['nom'] for s in ph['sens']]} if 'sens' in ph else {})})
        ctx = r['contexte']
        print('\n==', r['texte'])
        if 'scores' in r:
            print('   échelle', r['echelle'])
            for bits, vis in sous_ensembles(len(ctx)):
                print(f"   {r['scores'][bits]:+.2f}  " + ' + '.join(ph['blocs'][ctx[i]] for i in vis))
        else:
            for bits, vis in sous_ensembles(len(ctx)):
                print('   ' + ' '.join(f'{m}({p:.2f})' for m, p in r['devine'][bits]).ljust(46) + ' | ' + ' + '.join(ph['blocs'][ctx[i]] for i in vis))
    if len(sys.argv) > 2: json.dump(sortie, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
