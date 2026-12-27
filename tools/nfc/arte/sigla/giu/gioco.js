// Suoni veri del gioco fuori tempo reale -> aud/g1.f32 g2 g3 g4 (stereo float interlacciato, 29,25 s)
const {chromium}=require("/opt/npm-tools/node_modules/playwright/index.js"),fs=require("fs"),D="/home/claude/hyperplus/Resources/nfc/",G=__dirname+"/../gra/";
const E=n=>JSON.parse(fs.readFileSync(G+`eventi${n}.json`)),F={1:[],2:[],3:[],4:[]},add=(n,f,s,o)=>F[n].push([s,Object.assign({dopo:f/24},o)]);
const J="nfc45",N="nfc35",C="nfc46";
for(const [f,s] of E(1)){if(s==="fendente")add(1,f,s,{x:820,k:1});if(s==="botto"){add(1,f,"presa",{x:930,k:0});add(1,f,"botto",{x:1040});add(1,f+4,"ooh",{forza:.6})}}
for(const [f,s] of E(2))for(const e of s.split("+")){
  if(e==="super")add(2,f,e,{x:900,id:N});if(e==="getto")add(2,f,e,{x:900,k:2});if(e==="terra")add(2,f,e,{x:1300});
  if(e==="botto")add(2,f,e,f===413?{x:1150,id:N,k:4}:{x:1300,forza:f>430?.3:1});
  if(e==="sfonda")add(2,f,"scena",{x:1350,scena:"crepa",ogg:"",id:N,k:3})}
add(2,421,"ooh",{forza:.9});
let k=0;for(const [f,s] of E(3))for(const e of s.split("+")){
  if(e==="fendente")add(3,f,e,{x:860,k:k%2});if(e==="colpo"){add(3,f,e,{x:1060,k:[0,1,-1,1,2][k%5],id:C});k++}
  if(e==="ko"){add(3,f,"ko",{x:1000});add(3,f,"botto",{x:1060,scena:"esplode",id:C});add(3,f+5,"ooh",{forza:1})}
  if(e==="super")add(3,f,e,{x:960})}
add(4,24.9*24,"ovazione",{forza:1});add(4,25.21*24,"gong",{x:960,forza:0});
(async()=>{const b=await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--autoplay-policy=no-user-gesture-required","--no-proxy-server"]});
for(const n of [1,2,3,4]){const p=await b.newPage();p.on("pageerror",e=>console.log("ERR",String(e).slice(0,300)));await p.goto("about:blank");
 await p.evaluate(s=>{let x=s;Math.random=()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}},77+n);
 await p.addScriptTag({path:D+"suono.js"});
 const r=await p.evaluate(async ev=>{const S=NFCSuono,C=new OfflineAudioContext(2,1289925,44100);S.avvia(C);S.prepara(["nfc45","nfc35","nfc46"]);await S.pronto;await new Promise(r=>setTimeout(r,1500));
  ev.forEach(e=>S.suona(e[0],e[1]));const B=await C.startRendering(),L=B.getChannelData(0),R=B.getChannelData(1),o=new Float32Array(L.length*2);for(let i=0;i<L.length;i++){o[2*i]=L[i];o[2*i+1]=R[i]}
  const u=new Uint8Array(o.buffer);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));const st=S.stato();return [btoa(s),st.errori,st.ultimoErrore,st.suonati]},F[n]);
 fs.writeFileSync(`${__dirname}/g${n}.f32`,Buffer.from(r[0],"base64"));console.log(n,r.slice(1),JSON.stringify(F[n].map(e=>[e[0],+e[1].dopo.toFixed(3)])));await p.close()}
await b.close()})();
