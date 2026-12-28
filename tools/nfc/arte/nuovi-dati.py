#!/usr/bin/env python3
"""Scrive Resources/nfc/nuovi-dati.js (figure snodate e schede dei personaggi del menu nuovo) e le schede in personaggi/.
Uso: nuovi-dati.py dati.json elenco.txt   (i disegni di partenza stanno fuori dal repository)"""
import json,sys,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../Resources/nfc/')
D=json.load(open(sys.argv[1])); ids=D['n']; d=D['d']
righe=[r.strip().split('|') for r in open(sys.argv[2],encoding='utf-8') if r.strip()]
out=['/* Personaggi del menu nuovo: schede e articolazioni (scritto da tools/nfc/arte/nuovi-dati.py). */','window.NFC_NUOVI = {','  schede: [']
for r in righe: out.append('    '+json.dumps([ids[r[0]]]+r[1:],ensure_ascii=False)+',')
out[-1]=out[-1][:-1]; out.append('  ],'); out.append('  figure: {')
for k,v in d.items(): out.append('    '+k+': '+json.dumps(v,separators=(',',':'))+',')
out[-1]=out[-1][:-1]; out+=['  }','};','']
open(R+'nuovi-dati.js','w',encoding='utf-8').write('\n'.join(out))
for i,r in enumerate(righe):
    f=R+'personaggi/'+ids[r[0]]; os.makedirs(f,exist_ok=True)
    json.dump({"id":ids[r[0]],"nome":r[1],"num":71+i,"col":r[3],"key":"wave","h":round(int(r[6])/4.38),"v":int(r[5]),"segreto":True,"nascosto":True,"sottotitolo":r[2],"frasi":r[26:28],
      "mosse":[{"nome":n,"tipo":"proiettile" if j>1 and r[8+j-2][:2].rstrip(':') in("T","A","G","R","ST","SR","SW") else "contatto"} for j,n in enumerate(r[11:16])],"idx":71+i,"build":1.3,"angle":0,"ritratto":"ritratto.png"},open(f+'/personaggio.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print(len(righe),'schede',os.path.getsize(R+'nuovi-dati.js'))
