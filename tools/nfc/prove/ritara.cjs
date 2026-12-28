// ritara ogni nuovo con incontri veri della CPU: cerca il numero di TARA che lo porta fra 45 e 56 per cento contro le nutrie di riferimento
const fs=require('fs'),src=fs.readFileSync(__dirname+'/bil-duello.cjs','utf8').split('\n');
const { N, ids } = require('./lib.cjs');
const duello=eval('('+src[1].replace(/^function duello/,'function').replace(/\}\s*$/,'}')+')');
const camp=['01-nane','nfc4','nfc7','nfc12','nfc17','nfc22','nfc28','nfc34','nfc39','nfc45','nfc50','nfc55','nfc60','nfc66'];
const T=fs.readFileSync((process.env.NFCDIR||__dirname+'/../../../Resources/nfc')+'/nuovi.js','utf8').match(/const TARA = "([^"]+)"/)[1].split(' ').map(Number),ID=N.nuovi.ID;const p=+process.argv[2],m=+process.argv[3];
ID.forEach((id,j)=>{if(j%m!==p)return;const base=N.tempi[id].map(x=>x.danno);let t=T[j],lo=0,hi=0,best=null;
 for(let giro=0;giro<5;giro++){N.tempi[id].forEach((x,k)=>x.danno=Math.max(1,Math.round(base[k]*t/T[j])));let v=0,n=0;for(const b of camp)for(let q=0;q<2;q++){if(duello(id,b,q,2)===1)v++;if(duello(b,id,q+9,2)===2)v++;n+=2;}
  const r=100*v/n,d=Math.abs(r-51);if(!best||d<best[0])best=[d,t,r];if(r>=45&&r<=56)break;if(r>51)hi=t;else lo=t;let nt=Math.round(t*(1-(r-51)*0.0042));if(lo&&hi)nt=Math.round((lo+hi)/2);if(nt===t)nt+=r>51?-1:1;t=nt;}
 console.log(id,T[j],best[1],Math.round(best[2]),N.dati[id].nome);});
