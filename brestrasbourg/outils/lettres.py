# Extrait les capitales de Roboto Flex à cinq largeurs ; le site étire les lettres entre elles, et au-delà.
# python outils/lettres.py node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-full-normal.woff2 src/lettres.json   (fonttools, brotli)
import json,sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
src,out=sys.argv[1:3]
# le dernier dessin n'élargit que les blancs (axe XTRA) : les fûts gardent leur épaisseur
W=[(25,None),(60,None),(100,None),(151,None),(151,603)]
G={c:{'a':[],'p':[]} for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'}; cap=None
f=TTFont(src); print({a.axisTag:(a.minValue,a.defaultValue,a.maxValue) for a in f['fvar'].axes})
for w,xtra in W:
    f=TTFont(src); loc={a.axisTag:a.defaultValue for a in f['fvar'].axes}; loc.update(wght=900,wdth=w)
    if xtra: loc['XTRA']=xtra
    if 'opsz' in loc: loc['opsz']=min(144,[a.maxValue for a in f['fvar'].axes if a.axisTag=='opsz'][0])
    t=instancer.instantiateVariableFont(f,loc,overlap=instancer.OverlapMode.KEEP_AND_SET_FLAGS); cm=t.getBestCmap(); g=t['glyf']; h=t['hmtx']; cap=t['OS/2'].sCapHeight or 1456
    for c in G:
        n=cm[ord(c)]; co,ends,fl=g[n].getCoordinates(g)
        G[c]['a'].append(round(h[n][0]/cap,4)); G[c]['p'].append([round(v/cap,4) for xy in co for v in xy])
        sig=(list(ends),[int(x&1) for x in fl])
        if 's' in G[c]: assert G[c]['s']==sig,c
        G[c]['s']=sig
R={c:{'a':v['a'],'e':v['s'][0],'o':''.join(map(str,v['s'][1])),'p':v['p']} for c,v in G.items()}
json.dump({'g':R},open(out,'w'),separators=(',',':')); print(cap,{c:R[c]['a'] for c in 'BIMS'},len(open(out).read()))
