import pw from '/opt/npm-tools/node_modules/playwright/index.js';
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--allow-file-access-from-files']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('file:///tmp/nfcm/prova-sincronia.html'); await p.waitForFunction(()=>window.NFC&&NFC.caricato,null,{timeout:90000});
console.log(JSON.stringify(await p.evaluate(()=>{const o=[];
// nessuno tocca niente: tre pari, poi lo spareggio, anch'esso pari
let g=NFC.crea({seme:5,modo:'partita',scena:'c1',p1:{personaggio:'nfc46',nome:'A'},p2:{personaggio:'nfc22',nome:'B'}});let n=0;while(!g.stato().risultato&&n<60000){g.passo(0,0);n++;const s=g.stato();if(s.fase==='lotta'&&s.spareggio&&!o.length)o.push(['spareggio',s.tempo,s.giocatori.map(x=>[x.vita,x.super]),s.round.length]);}
let s=g.stato();o.push(['fine',n,s.round.length,s.risultato]);
// a caso, due copie identiche con gli stessi comandi: devono restare uguali
let div=0,sp=0,ris={};for(let q=0;q<24;q++){const ids=NFC.personaggi.map(x=>x.id),c={seme:100+q,modo:'partita',scena:'c1',p1:{personaggio:ids[q*2%48],nome:'A'},p2:{personaggio:ids[(q*7+3)%48],nome:'B'}};const a=NFC.crea(c),d=NFC.crea(c);let z=q+1,c1=0,c2=0,k=0;const r=()=>(z=Math.imul(z,1103515245)+12345>>>0)>>>16;while(!a.stato().risultato&&k<40000){if(k%6===0){c1=r()&255;c2=r()&255;}a.passo(c1,c2);d.passo(c1,c2);k++;}
const x=JSON.stringify(a.stato()),y=JSON.stringify(d.stato());if(x!==y)div++;if(a.stato().spareggio)sp++;const v=a.stato().risultato;ris[v?v.vincitore:'mai']=(ris[v?v.vincitore:'mai']||0)+1;}
o.push(['copie diverse',div,'spareggi',sp,'vincitori',ris]);return o;})));await b.close();
