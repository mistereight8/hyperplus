# scrive solo-elenco.js: personaggi (id, nome, segreto) e file del gioco, come li legge NFCGame in Sources/NFC.swift
import json,os,sys
R=sys.argv[1];P=[]
for d in sorted(os.listdir(R+'/personaggi')):
    f=R+'/personaggi/'+d+'/personaggio.json'
    if os.path.exists(f):o=json.load(open(f,encoding='utf-8'));P.append([o.get('id',d),o.get('nome',d),1 if o.get('segreto') else 0])
S=[l.strip() for l in open(R+'/hyper-scripts.txt',encoding='utf-8') if l.strip() and l[0]!='#']
print('window.NFC_SOLO.pers = '+json.dumps(P,ensure_ascii=False)+';\nwindow.NFC_SOLO.script = '+json.dumps(S)+';')
