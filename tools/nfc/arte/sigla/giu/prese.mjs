// Le lotte delle nicchie grandi, pulite (senza targhe ne' lampi), dal fotogramma in cui si intravedono a quando ci si allontana. GIOCO=gioco2 node prese.mjs
import {apri} from '../film.mjs';import fs from 'fs';
// n = ripresa di riprese.js, su = fotogramma nuovo in cui cade l'evento, da/a = fotogrammi da girare
const P=[{k:1,n:5,su:326,da:262,a:392,tr:12},{k:2,n:6,su:418,da:340,a:482,tr:14},{k:3,n:9,su:501,da:428,a:570,tr:16}];
const {b,p}=await apri();await p.evaluate(()=>pronti);fs.mkdirSync('gra',{recursive:true});const ev={};
for(const q of P){if(process.argv[2]&&+process.argv[2]!==q.k)continue;
  ev[q.k]=await p.evaluate(q=>{const r=RIPRESE[q.n],o={a:r.p[0],b:r.p[1],scena:r.scena,seme:r.seme,xa:r.xa,xb:r.xb,vitaB:r.vitaB,c:r.c,plotter:r.plotter};
    if(r.plotter){o.c=[[86,0,B.d,34]];for(let k=124;k<520;k+=13)o.c.push([k,0,k%3?B.p:B.k,3]);o.prima=function(P){if(P.k===190)P.g._salta(420,30*60-560)}}
    let P=prepara(o),log=[],et=-1;while(P.k<900&&et<0){const l=log.length;avanti(P,log);if(log.length>l&&log[l].split(':')[1].split('+').indexOf(r.ev)>=0)et=P.k}
    const passo=f=>passoDi(r,(f-q.su)/24);let via=et;for(let f=q.su-1;f>=q.da;f--)via-=passo(f);
    window.Q={r,q,P:prepara(o),t:via,log:[],o,S:[]};while(Q.P.k<Math.floor(via))avanti(Q.P);return [et,via]},q);
  console.log(q.k,ev[q.k]);let L=[];
  for(let f=q.da-6;f<=q.a;f++){const x=await p.evaluate(f=>{const q=Q.q,r=Q.r;const vero=f>=q.da;let l=[];if(vero){while(Q.P.k<Math.floor(Q.t))avanti(Q.P,l)}quadro(Q.P);
      const u=Math.max(0,Math.min(1,(f-q.da)/(q.a-q.da)));let z=r.z[0]+(r.z[1]-r.z[0])*u;const dh=(f-q.su)/24;if(dh>=0&&dh<.2)z*=1+.035*(1-dh/.2);const w=1920/z,h=975/z,X=Math.max(0,Math.min(1920-w,r.f[0]-w/2)),Y=Math.max(0,Math.min(1080-h,913-802/z,r.alt||128));
      fx.setTransform(1,0,0,1,0,0);fx.globalAlpha=1;const o=window.OO||(window.OO=Object.assign(document.createElement('canvas'),{width:1280,height:650})),c=o.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(tela,X,Y,w,h,0,0,1280,650);if(vero)Q.t+=passoDi(r,(f-q.su)/24,Q.P);return [o.toDataURL('image/jpeg',.95),l]},f);
    if(f<q.da){await p.waitForTimeout(120);continue}x[1].forEach(s=>L.push([f,s.split(':')[1]]));fs.writeFileSync(`gra/${q.k}_${String(f-q.da).padStart(3,'0')}.jpg`,Buffer.from(x[0].split(',')[1],'base64'))}
  ev[q.k]=L;fs.writeFileSync('gra/eventi'+q.k+'.json',JSON.stringify(L));console.log(JSON.stringify(L))}
// targhe su fondo trasparente
if(!process.argv[2])for(const [k,n] of [[1,'JACK SPACCAOSSI'],[2,'LA GRAN NUTRIA DEL SILE'],[3,'GIULIO SBREGACASSE']])for(let i=0;i<13;i++){const d=await p.evaluate(([n,t])=>{fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,1280,720);targa(t,n);return fo.toDataURL('image/png')},[n,i/24]);fs.writeFileSync(`gra/t${k}_${String(i).padStart(2,'0')}.png`,Buffer.from(d.split(',')[1],'base64'))}
await b.close();
