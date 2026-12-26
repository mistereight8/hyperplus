import json,base64,cv2,numpy as np,os
s=open('mezzi.src.js').read()
b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
Z=json.load(open('misure.json'));P={'c1':{}}
for n,v in Z.items():
    if n in('benna',):continue
    f='s_%s.%s'%(n,'jpg' if n[:5]=='fondo' else 'png');P['c1'][n]=v+[b(f)]
if os.path.exists('altri.json'):
    for id,d in json.load(open('altri.json')).items():
        P.setdefault(id,{})
        for n,(f,v) in d.items():P[id][n]=v+[b(f)]
C={}
if os.path.exists('cielo_c1.png'):C['c1']=b('cielo_c1.png')
if os.path.exists('cieli.json'):
    for id,f in json.load(open('cieli.json')).items():C[id]=b(f)
riga=lambda d:'{\n'+',\n'.join('      %s: {\n%s\n      }'%(json.dumps(i),',\n'.join('        %s: %s'%(n,json.dumps(v,separators=(',',':'))) for n,v in e.items())) for i,e in d.items())+'\n    }'
s=s.replace('/*PEZZI*/{}',riga(P)).replace('/*CIELO*/{}',json.dumps(C)).replace('/*SCHIENA*/[[], []]',json.dumps(json.load(open('schiena.json'))))
open('/home/claude/mezzi/nfc/mezzi.js','w').write(s);print(len(s)//1024,'KB')
