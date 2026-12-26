// i primi fotogrammi della prima lotta senza la tendina arancione: ora ci si arriva dalla caverna
import {apri} from '../film.mjs';import fs from 'fs';const {b,p}=await apri();await p.evaluate(()=>pronti);fs.mkdirSync('pre',{recursive:true});
await p.evaluate(()=>{window.quadroRipresa=eval('('+quadroRipresa.toString().replace('f<110','f<0')+')');window.G=giraRipresa(1);for(let k=0;k<2;k++)quadroRipresa(G)});await p.waitForTimeout(700);await p.evaluate(()=>quadro(G.P));await p.waitForTimeout(300);await p.evaluate(()=>{window.G=giraRipresa(1)});
for(let f=105;f<112;f++){const d=await p.evaluate(()=>quadroRipresa(G));fs.writeFileSync('pre/'+f+'.jpg',Buffer.from(d.split(',')[1],'base64'))}await b.close();
