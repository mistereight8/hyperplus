// Dio Falso contro tutti, dai due lati: lo stato salvato e ricaricato ogni 97 tick deve dare la stessa partita; a round finito torna lui
const N=require('./lib.cjs');const NFC=N.NFC||N.N||N;
const F='nfc209',ids=NFC.personaggi.map(p=>p.id);let par=0,scambi=0,ritorni=0,male=[],lati=[0,0];
for(const id of ids)for(const lato of [0,1]){
  const p=[{personaggio:F,nome:'A'},{personaggio:id,nome:'B'}];if(lato)p.reverse();
  let op={seme:par*7919+3,modo:'partita',scena:'01-restera',p1:p[0],p2:p[1]},g,h;try{g=NFC.crea(op);h=NFC.crea(op);}catch(e){male.push([id,'crea',e.message]);continue;}
  par++;let r=par*31+7,prima=0;const caso=()=>(r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296;let a=[0,0];
  try{for(let t=0;t<5200;t++){
    if(t%7===0)a=[0,1].map(()=>{const x=caso();return x<.2?2:x<.4?1:x<.5?16:x<.6?32:x<.66?64+16:x<.72?64:x<.78?128:x<.84?4:0;});
    const s=g.stato();if(t%180===0){const z=JSON.parse(JSON.stringify(s));z.giocatori[lato].super=100;g.carica(z);h.carica(z);}
    if(t%180===3)a[lato]=64+16;
    g.passo(a[0],a[1]);h.passo(a[0],a[1]);
    if(t%97===0)h.carica(JSON.parse(JSON.stringify(h.stato())));
    const u=g.stato(),q=u.giocatori[lato];
    if(JSON.stringify(u)!==JSON.stringify(h.stato())){male.push([id,lato,'diverso',t]);break;}
    if(q.finge&&!prima)scambi++;if(!q.finge&&prima)ritorni++;prima=q.finge||0;
    if(!q.finge&&q.id!==F&&!(id===F)){male.push([id,lato,'rimasto',t,q.id]);break;}
    if(u.fase==='esito'&&q.id!==F){male.push([id,lato,'esito',t]);break;}
    if(u.giocatori.some(z=>!isFinite(z.x)||!isFinite(z.vita)||!isFinite(z.y))){male.push([id,lato,'nan',t]);break;}
    if(u.risultato||u.fase==='fine')break;
  }}catch(e){male.push([id,lato,'errore',e.message]);}
}
console.log(JSON.stringify({partite:par,scambi,ritorni,male:male.slice(0,12),tot:male.length}));
