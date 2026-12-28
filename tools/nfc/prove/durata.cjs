const { N, ids } = require('./lib.cjs');
const n=+process.argv[2]||90;let tot=0,round=0,tempo=0,sp=[0,0],su=[0,0],roba=[],t2=0,vinc=[0,0];
for(let q=0;q<n;q++){const a=ids[(q*37+3)%ids.length],b=ids[(q*53+11)%ids.length],g=N.crea({seme:5+q*71,scena:'c1',p1:{personaggio:a},p2:{personaggio:b},cpu:2,difficolta:2});let s=g.stato(),ia={attesa:0,tieni:0},seme=q*7+3,k=0,r0=0,pr=[-1,-1],in0=0;
 while(!s.risultato&&k++<60000){let c=0;if(s.fase==='lotta'){in0++;if(s.gelo)c=s.giocatori[0].ultimo;else{const x=Object.assign({},s,{ia,seme});c=N.decidi(x,0);ia=x.ia;seme=x.seme;}}g.passo(c,0);s=g.stato();
  s.giocatori.forEach((z,i)=>{if(z.azione!==pr[i]&&z.azione>=2){if(z.azione===4)su[i]++;else sp[i]++;}pr[i]=z.azione;});
  if(s.round.length>r0){r0=s.round.length;round++;const u=s.round[r0-1];roba.push(in0/60);in0=0;if(!u.ko)tempo++;}}
 if(s.risultato)vinc[s.risultato.vincitore-1]++;}
roba.sort((x,y)=>x-y);console.log(JSON.stringify({incontri:n,round,secMedi:+(roba.reduce((a,b)=>a+b,0)/round).toFixed(1),mediana:+roba[round>>1].toFixed(1),p90:+roba[Math.floor(round*.9)].toFixed(1),aTempo:tempo,specialiPerRoundATesta:+((sp[0]+sp[1])/2/round).toFixed(2),superPerRoundATesta:+((su[0]+su[1])/2/round).toFixed(2),vinc}));
