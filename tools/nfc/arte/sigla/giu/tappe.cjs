// tabella delle camere per tunnel.c: per ogni fotogramma 8 istanti (mosso)
const K=require('./cammino.js'),fs=require('fs'),da=+process.argv[2],a=+process.argv[3],S=8;let o=`${da} ${a} ${S}\n`;
for(let i=da;i<=a;i++)for(let k=0;k<S;k++){const t=(i+(k+.5)/S*.38)/24,c=K.camera(t),q=Math.max(0,t-K.TE);let n=Math.max(0,(t-3.45)*1.62),m=K.profondita(t)+1.38;const w=.35,h=Math.max(0,Math.min(1,.5+.5*(m-n)/w));n=n*(1-h)+m*h+w*h*(1-h);o+=[t,...c.p,...c.d,...c.s,...c.a,c.f,c.py-35,n].map(v=>v.toFixed(5)).join(' ')+'\n'}
fs.writeFileSync('tappe.txt',o);console.log('camera a 5.18-7.8:',[5.18,5.6,6,6.5,7,7.5,7.75].map(t=>K.profondita(t).toFixed(2)).join(' '));
