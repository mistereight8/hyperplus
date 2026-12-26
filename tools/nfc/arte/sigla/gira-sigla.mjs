// node gira-sigla.mjs [riprese, es. 5 oppure 1,2,3] [ogni quanti fotogrammi salvare]   -> fs/NNN.jpg
import {apri} from './film.mjs';import fs from 'fs';
const L=(process.argv[2]||'1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number),og=+(process.argv[3]||1);fs.mkdirSync('/home/claude/intro/fs',{recursive:true});
const {b,p}=await apri();await p.evaluate(()=>pronti);
for(const n of L){
// a vuoto: cielo, acqua e sagome dell'arena si caricano prima di girare
await p.evaluate(n=>{window.G=giraRipresa(n);for(let k=0;k<(n===6?50:2);k++)quadroRipresa(G)},n);await p.waitForTimeout(700);await p.evaluate(()=>{quadro(G.P)});await p.waitForTimeout(300);
const i=await p.evaluate(n=>{window.G=giraRipresa(n);return [G.f0,G.f1,G.fe,G.ev,G.evPrima,G.log.join(' ')]},n);console.log(n,JSON.stringify(i));const t=Date.now();
for(let f=i[0];f<i[1];f++){const d=await p.evaluate(()=>quadroRipresa(G));if((f-i[0])%og===0)fs.writeFileSync('/home/claude/intro/fs/'+String(f).padStart(3,'0')+'.jpg',Buffer.from(d.split(',')[1],'base64'))}console.log('  ',i[1]-i[0],'fot',Date.now()-t,'ms')}
await b.close();
