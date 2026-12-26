const fs=require('fs'),[dir,style,label,seed='99',count='16',other=style]=process.argv.slice(2)
global.window=global;global.Image=class{};global.document={createElement:()=>({getContext:()=>({})})}
for(let [,f] of fs.readFileSync(dir+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 let src=fs.readFileSync(dir+'/'+f,'utf8')
 new Function(src)()
}
const N=NFC,ids=N.personaggi.map(x=>x.id)
const assert=require('assert')
function sim(i=0,mode='allenamento'){
 let g=N.crea({modo:mode,p1:{personaggio:ids[i]},p2:{personaggio:ids[(i+1)%ids.length]}})
 let s=g.stato();s.fase='lotta';s.giocatori[1].x=750;g.carica(s);return g
}
function run(g,t,a=0,b=0){for(let j=0;j<t;j++)g.passo(a,b);return g.stato()}
for(let i=0;i<ids.length;i++)for(let n of [0,1])for(let ind of [0,1]){
 let g=sim(i),c=48|(ind?n?2:1:0),s=run(g,19,n?0:c,n?c:0)
 assert(s.lancio&&s.lancio.i===n)
 let h=sim();h.carica(JSON.parse(JSON.stringify(s)))
 for(let j=0;j<66;j++){s=run(g,1);assert.deepStrictEqual(s,run(h,1))}
 assert.equal(s.danni[n?'p2':'p1'],ind?120:130)
 assert.equal(s.giocatori[n].super,0)
 assert.equal(s.giocatori[0].x>s.giocatori[1].x,!!ind)
}
let g=sim();run(g,5,48);assert(!run(g,1,0,48).lancio);assert(!run(g,70).danni.p1)
assert(!run(sim(),5,48,48).lancio)
assert(!run(sim(),5,48,4).lancio)
assert.equal(run(sim(),81,48,128).danni.p1,130)
g=sim();run(g,1,16);assert.equal(run(g,81,48).danni.p1,130)
g=sim();let s=g.stato();s.giocatori[1].x=1400;g.carica(s);assert(run(g,5,48).giocatori[0].stordito);assert(!run(g,70).danni.p1)
g=sim(0,'partita');s=g.stato();s.giocatori[1].vita=37;g.carica(s);s=run(g,81,48);assert.equal(s.danni.p1,37);assert.equal(s.round[0].vincitore,1)
console.log("192 lanci, ripristini, fuga, simultanea, salto, guardia, input sfalsato, vuoto e KO OK")
for(const x of [210,1488])for(const mask of [48,49]){
 const gioco=sim(), stato=gioco.stato()
 stato.giocatori[0].x=x;stato.giocatori[1].x=x+222;gioco.carica(stato)
 const esito=run(gioco,85,mask)
 assert(esito.giocatori.every(g=>g.x>=210&&g.x<=1710))
 assert(Math.abs(esito.giocatori[0].x-esito.giocatori[1].x)>=222)
}
console.log("Angoli OK")
