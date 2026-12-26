var fo=document.createElement('canvas');fo.width=1280;fo.height=720;var fx=fo.getContext('2d');fx.imageSmoothingQuality='high';
var LG=new Image();LG.src='../l/logo.png';
var ff=[new FontFace('BC8','url(../l/bc8.woff2)'),new FontFace('BC9','url(../l/bc9.woff2)')];window.pronti=Promise.all(ff.map(function(q){document.fonts.add(q);return q.load()}).concat([LG.decode()]));
function cl(x){return Math.max(0,Math.min(1,x))}function es(x){return 1-Math.pow(1-cl(x),3)}function rim(x){x=cl(x);var q=1.9;return 1+(q+1)*Math.pow(x-1,3)+q*Math.pow(x-1,2)}
function targa(t,nome,destra){ // la targa del nome, stessa grafica di prima
  var e=es(t/.22);if(e<=0)return;fx.save();fx.font='800 58px BC8';var w=fx.measureText(nome).width;fx.globalAlpha=cl(t/.1);fx.translate(destra?1160-w+(1-e)*(w+120):22-(1-e)*(w+120),0);
  fx.save();fx.transform(1,-.035,0,1,0,14);fx.fillStyle='rgba(18,12,34,.95)';fx.beginPath();fx.moveTo(0,575);fx.lineTo(w+98,575);fx.lineTo(w+60,656);fx.lineTo(2,656);fx.fill();fx.fillStyle='#ff7a2e';fx.fillRect(2,656,(w+58)*es((t-.1)/.25),5);
  fx.textBaseline='alphabetic';fx.lineJoin='round';fx.lineWidth=7;fx.strokeStyle='#120c22';fx.strokeText(nome,38,637);var g=fx.createLinearGradient(0,592,0,640);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#fff3c4');g.addColorStop(1,'#ffbe45');fx.fillStyle=g;fx.fillText(nome,38,637);fx.restore();fx.restore()}
function lettere(T,x,y,px,k,cols,sposta,luce){ // una riga del titolo
  fx.save();fx.translate(x+sposta,y);fx.rotate(-.0665);fx.scale(k,k);fx.font='900 '+px+'px BC9';fx.textAlign='center';fx.textBaseline='alphabetic';fx.lineJoin='round';
  fx.strokeStyle='#160c26';fx.lineWidth=px*.115;fx.strokeText(T,0,px*.045);fx.strokeText(T,0,0);fx.fillStyle='#a83018';fx.fillText(T,0,px*.035);
  var h=px*.70,g=fx.createLinearGradient(0,-h,0,0);cols.forEach(function(q){g.addColorStop(q[0],q[1])});fx.fillStyle=g;fx.fillText(T,0,0);
  if(luce>0&&luce<1){var w=px*2,a=-px*2.2+luce*px*4.6;g=fx.createLinearGradient(a-60,0,a+60,30);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');fx.fillStyle=g;fx.fillText(T,0,0)}fx.restore()}
function caso(n){var v=Math.sin(n*127.1+3.3)*43758.5453;return v-Math.floor(v)}
function titolo(t){ // t dall'inizio della ripresa
  fx.fillStyle='rgba(16,8,34,'+.30*cl(t/.3)+')';fx.fillRect(0,0,1280,720);
  fx.save();fx.globalCompositeOperation='lighter';for(var i=0;i<46;i++){var v=22+50*caso(i),y=700-((t*v+caso(i+40)*700)%700),x=caso(i+90)*1320-20+Math.sin(t*1.3+i)*22,s=1.1+2*caso(i+7);fx.fillStyle='rgba(255,'+(170+70*caso(i+3)|0)+',90,'+(.75*Math.min(1,(y-30)/160))+')';fx.save();fx.translate(x,y);fx.rotate(caso(i)*6+t*2);fx.fillRect(-s*1.8,-s*.5,s*3.6,s);fx.restore()}fx.restore();
  var a=es((t-.17)/.26),b=es((t-.93)/.26),lu=(t-1.75)/1.0,lu2=(t-4.0)/1.0;
  if(a>0)lettere('NUTRIA',640,318-(b<1?0:0),236,1+1.1*(1-a),[[0,'#fffbe6'],[.44,'#fff3b4'],[.47,'#ffc24a'],[1,'#ffab2e']],-900*(1-a),lu>1?lu2:lu);
  if(b>0)lettere('FIGHT CLUB',652,480,176,1+.9*(1-b),[[0,'#fff0b8'],[.40,'#ffc24a'],[.44,'#ff8a34'],[1,'#ff4a1c']],900*(1-b),(lu>1?lu2:lu)-.12);
  var u=es((t-1.2)/.4);if(u>0){fx.save();fx.strokeStyle='#ffc043';fx.lineWidth=4;fx.beginPath();fx.moveTo(270,549);fx.lineTo(270+765*u,549-54*u);fx.stroke();fx.restore()}
  var l=cl((t-1.6)/.5);if(l>0){fx.save();fx.globalAlpha=l;fx.shadowColor='rgba(10,4,24,.9)';fx.shadowBlur=10;fx.drawImage(LG,437,594,406,406*150/2377);fx.restore()}
  [.43,1.19].forEach(function(q){var d=t-q;if(d>=0&&d<.17){fx.fillStyle='rgba(255,244,214,'+.38*(1-d/.17)+')';fx.fillRect(0,0,1280,720)}})}
function ko(dt){if(dt<.04)return;var e=es((dt-.04)/.2);fx.save();fx.globalAlpha=cl((dt-.04)/.1);lettere('K.O.',640,238,235,1+1.6*(1-e)+dt*.03,[[0,'#fffbe0'],[.42,'#ffd23c'],[.46,'#ff8a2a'],[1,'#e8241a']],0,(dt-.5)/.7);fx.restore()}
var folla0=N.pubblico;
function giraRipresa(n){N.pubblico=n===11?null:folla0;var r=RIPRESE[n],f0=Math.ceil(r.da*24-1e-6),f1=Math.ceil(r.a*24-1e-6),q={a:r.p[0],b:r.p[1],scena:r.scena,seme:r.seme,xa:r.xa,xb:r.xb,vitaB:r.vitaB,c:r.c,plotter:r.plotter};
  if(r.plotter){q.c=[[86,0,B.d,34]];for(var k=124;k<520;k+=13)q.c.push([k,0,k%3?B.p:B.k,3]);q.prima=function(P){if(P.k===190)P.g._salta(420,30*60-560)}}
  // prima passata: a che tick cade l'evento
  var ev=-1,P,log=[];if(r.ev){P=prepara(q);while(P.k<900&&ev<0){var l=log.length;avanti(P,log);if(log.length>l&&log[l].split(':')[1].split('+').indexOf(r.ev)>=0)ev=P.k}if(ev<0)throw new Error('ripresa '+n+': evento assente '+log.join(' '))}
  // quanti tick prima dell'evento comincia l'inquadratura
  var fe=r.ev?Math.round(r.su*24):f0,prima=0;for(k=fe-1;k>=f0;k--)prima+=passoDi(r,(k-fe)/24);var via=r.ev?Math.max(0,ev-prima):30;
  P=prepara(q);while(P.k<Math.floor(via))avanti(P);
  return {r:r,P:P,f0:f0,f1:f1,fe:fe,f:f0,tick:via,ev:ev,log:log,evPrima:via}}
function quadroRipresa(G){var r=G.r,f=G.f,t=(f-G.f0)/24,dt=(f-G.fe)/24,u=(f-G.f0)/(G.f1-G.f0-1);
  while(G.P.k<Math.floor(G.tick))avanti(G.P);
  var SP=N.spettacolo,sc0=SP&&SP.scritta;if(r.n===10&&dt>=0)SP.scritta=function(){};
  quadro(G.P);if(sc0)SP.scritta=sc0;
  var z=r.z[0]+(r.z[1]-r.z[0])*u,col=f<G.f0+5&&r.n>1&&!r.titolo?1+.05*(1-(f-G.f0)/5):1;z*=col;
  if(r.ev&&dt>=0&&dt<.2&&r.n!==6&&r.n!==9)z*=1+.035*(1-dt/.2);
  var w=1920/z,h=975/z,x=Math.max(0,Math.min(1920-w,r.f[0]-w/2)),y=Math.max(0,Math.min(1080-h,913-802/z,r.alt||128));                   // i piedi stanno sempre sopra la targa
  fx.setTransform(1,0,0,1,0,0);fx.globalAlpha=1;fx.fillStyle='#09050e';fx.fillRect(0,0,1280,720);fx.save();fx.beginPath();fx.rect(0,35,1280,650);fx.clip();
  fx.drawImage(tela,x,y,w,h,0,35,1280,650);
  if(r.titolo)titolo(t);
  if(r.n===10&&dt>=0){fx.fillStyle='rgba(20,4,20,'+.22*cl(dt/.3)+')';fx.fillRect(0,0,1280,720);ko(dt)}
  if(r.nome&&(!r.finoA||f/24<r.finoA)&&!(r.n===10&&dt>.0))targa(t-.05,r.nome);
  if(r.nome2&&f/24>=r.da2)targa(f/24-r.da2,r.nome2,1);
  if(f<G.f0+3&&r.n>1){fx.fillStyle='rgba(255,246,224,'+[.5,.22,.08][f-G.f0]+')';fx.fillRect(0,0,1280,720)}
  if(r.n===1&&f<110){var o=300*(f-105)+40,X=function(yy){return o+130-.381*(yy-360)};fx.fillStyle='#100d1e';fx.beginPath();fx.moveTo(X(35),35);fx.lineTo(1290,35);fx.lineTo(1290,685);fx.lineTo(X(685),685);fx.fill();fx.fillStyle='#ffa726';fx.beginPath();fx.moveTo(X(35)-18,35);fx.lineTo(X(35),35);fx.lineTo(X(685),685);fx.lineTo(X(685)-18,685);fx.fill()}
  if(r.titolo&&t>5.45){fx.fillStyle='rgba(0,0,0,'+0+')'}
  fx.restore();G.tick+=passoDi(r,dt,G.P);G.f++;return fo.toDataURL('image/jpeg',.95)}
