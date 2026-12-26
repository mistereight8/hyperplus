// Dal prato al buco: stessa inquadratura e stessi fili d'erba di scena.js, ma in tre dimensioni. Si carica dopo scena.js e cammino.js.
var ERBA=null,ZOLLE=[],SPRUZZI=[],FONDALE=null;
(function(){seme=77})();
function prepara(){ // posizioni nel mondo di tutti i fili di scena.js alla loro inquadratura di T0
  var cam=dolce(fase(T0,-.6,4.6)),ox0=10-20*cam;ERBA=[];
  fili.forEach(function(F){var dy=F.dy,par=1+(dy-34)/250*.10*cam,ox=ox0*(dy/34-1)*.5;F.r.forEach(function(b){var x=640+(b.x-640)*par+ox;ERBA.push({X:(x-640)/dy,Z:FUOCO0/dy,h:b.h/dy,w:b.w/dy,l:b.l,f:b.f,c:b.c,d:b.d,m:b.m,bx:b.x,dy:dy,n:0,g:R()*6.28})});
    var p=.024*dy;for(var x=1338;x<3000;x+=p*(.55+R()*.9)){var sX=(x-640)/dy,mac=rum(sX*2.2+40,700/dy+9);ERBA.push({X:sX,Z:FUOCO0/(dy+(R()-.5)*dy*.02),h:.115+.15*R()*R()+.10*mac,w:Math.max(.42/dy,.0085*(.7+R()*.8)),l:(R()-.5)*.95,f:R()*6.28,c:R(),d:R(),m:mac,bx:x,dy:dy,n:0,g:R()*6.28})}});
  // erba nuova attorno al buco: da davanti si confonde con l'altra, dall'alto riempie
  for(var i=0;i<62000;i++){var r=Math.sqrt(R())*5.2,a=R()*6.283;if(R()<fase(r,2.2,5.2)*.75)continue;var X=BUCO.x+r*Math.cos(a),Z=BUCO.z+r*Math.sin(a);if(r<BUCO.r*1.25||(r<BUCO.r*2&&R()>fase(r,BUCO.r*1.2,BUCO.r*2)))continue;
    var dy=FUOCO0/Z,mac=rum(X*2.2+40,Z*.8+9);ERBA.push({X:X,Z:Z,h:.12+.13*R()*R()+.09*mac,w:Math.max(.0062,.0085*(.7+R()*.8)),l:(R()-.5)*.95,f:R()*6.28,c:R(),d:R(),m:mac,bx:640+X*dy,dy:dy,n:1,g:R()*6.28})}
  ERBA=ERBA.filter(function(b){return Math.hypot(b.X-BUCO.x,b.Z-BUCO.z)>BUCO.r*1.06});
  for(i=0;i<5200;i++){var q=Math.pow(R(),.8),rr=BUCO.r*(.97+q*1.3),an=R()*6.283,on=.75+.5*rum(Math.cos(an)*2+9,Math.sin(an)*2+4),al=.21*on*Math.exp(-Math.pow((q-.2)/.30,2));if(q>.62&&R()<.55)continue;
    ZOLLE.push({X:BUCO.x+rr*Math.cos(an),Z:BUCO.z+rr*Math.sin(an),Y:al*(.45+R()*.6),r:(.010+.055*Math.pow(R(),4.5))*(1-.35*q),k:R(),s:R()*6.28,t:R(),n:5+Math.floor(R()*4),e:.6+R()*.4,o:R()*3.14})}
  for(i=0;i<150;i++){var a2=R()*6.283,v=1.2+R()*2.6;SPRUZZI.push({a:a2,vx:v*.42*Math.cos(a2),vz:v*.42*Math.sin(a2),vy:2.3+R()*3.4,t0:3.2+Math.pow(R(),.7)*1.15,r:.012+.04*Math.pow(R(),3),n:6,e:.75,o:R()*3,s:R()*6.28,k:R()})}
  // cielo e studio, fermi a T0, su una tela con margine: poi diventano un cartellone lontano
  var g=c;FONDALE=tela(W*K,H*K);disegnaFondo(T0);FONDALE.getContext('2d').drawImage(cv,0,0)}
function disegnaFondo(t){ // la parte di scena.js prima del prato, senza titolo
  var a=ST.map(function(s,k){return acc(k,t)}),pr=prato,pp=primoPiano,ti=titolo,po=polvere;prato=function(){};primoPiano=polvere=function(){};titolo=function(){};disegna(Math.round(t*24));prato=pr;primoPiano=pp;titolo=ti;polvere=po}
function ombraTerra(k,l){var A=[[44,31,24],[60,42,30],[78,55,37],[50,37,31]][Math.floor(k*3.99)];return 'rgb('+A.map(function(v,i){return Math.min(255,v*l*[1.06,.97,1.0][i]+[8,6,14][i])|0}).join(',')+')'}
function zolla(x,y,r,s,k,l,z){var n=z&&z.n||6,e=z&&z.e||.8,o=z&&z.o||0,C=Math.cos(o),S=Math.sin(o);function giro(q0,dx,dy,st){c.beginPath();for(var i=0;i<n;i++){var a=s+i*6.283/n+(h2(i,s*3)-.5)*.7,q=r*q0*(.62+.55*h2(i+st,s*9)),u=q*Math.cos(a),v=q*e*Math.sin(a);c[i?'lineTo':'moveTo'](x+dx*r+u*C-v*S,y+dy*r+u*S+v*C)}c.fill()}
  if(r<1.3){c.fillStyle=ombraTerra(k,l*.95);c.fillRect(x-r*.8,y-r*.8,r*1.6,r*1.6);return}
  c.fillStyle='rgba(8,5,8,.55)';giro(1.12,.16,.22,0);c.fillStyle=ombraTerra(k,l*.60);giro(1,0,0,0);c.fillStyle=ombraTerra(k,l);giro(.80,-.10,-.16,0);if(r>3){c.fillStyle=ombraTerra(k,l*1.45);giro(.42,-.22,-.34,2);for(var i=0;i<4;i++){c.fillStyle=ombraTerra(k,l*(.5+h2(i,s)*.9));c.fillRect(x+(h2(i,s+1)-.5)*r*1.1,y+(h2(i,s+2)-.5)*r*1.1,r*.12,r*.1)}}}
var TUNNEL=null;                               // immagine del tunnel per il fotogramma, se c'e'
function volo(t){
  var Q=camera(t),a=ST.map(function(){return 1}),u=fase(t,T0,T0+.45);
  c.setTransform(K,0,0,K,0,0);c.globalAlpha=1;c.fillStyle='#09050e';c.fillRect(0,0,W,H);c.save();c.beginPath();c.rect(0,Y0,W,Y1-Y0);c.clip();
  // suolo: prima il piano fin dove c'e' orizzonte, poi il cartellone
  var gr=c.createLinearGradient(0,Y0,0,Y1);gr.addColorStop(0,'#1f3324');gr.addColorStop(1,'#13251c');c.fillStyle=gr;c.fillRect(0,0,W,H);
  var Zf=FUOCO0/34,b=proietta(Q,0,0,Zf),b2=proietta(Q,1,0,Zf);
  if(b[2]>.2&&b[1]>-200){var sc=Math.hypot(b2[0]-b[0],b2[1]-b[1])/34,an=Math.atan2(b2[1]-b[1],b2[0]-b[0]);c.save();c.translate(b[0],b[1]);c.rotate(an);c.scale(sc,sc);
    c.drawImage(FONDALE,0,0,W*K,553*K,-640,-553,1280,553);c.save();c.translate(1279.2,0);c.scale(-1,1);c.drawImage(FONDALE,0,0,W*K,553*K,-640,-553,1280,553);c.restore();c.fillStyle='#09050e';c.restore()}
  // luci delle vetrate sull'erba lontana, poi tutto cio' che sta a terra dal piu' lontano
  var L=[];
  for(var i=0;i<ERBA.length;i++){var e=ERBA[i],p=proietta(Q,e.X,0,e.Z);if(p[2]<.12||p[0]<-60||p[0]>1340||p[1]<-60||p[1]>800)continue;if(e.n&&u<=0)continue;L.push([p[2],0,e,p])}
  for(i=0;i<ZOLLE.length;i++){var z=ZOLLE[i];p=proietta(Q,z.X,z.Y,z.Z);if(p[2]>.1)L.push([p[2]-.02,1,z,p])}
  for(i=0;i<SPRUZZI.length;i++){var s=SPRUZZI[i],d=t-s.t0;if(d<0)continue;var y=.05+s.vy*d-4.6*d*d;if(y<-.02)continue;p=proietta(Q,BUCO.x+s.vx*d*1.6,y,BUCO.z+s.vz*d*1.6);if(p[2]>.1)L.push([p[2],2,s,p])}
  var cam0=dolce(fase(T0,-.6,4.6)),ox0=10-20*cam0;spighe.forEach(function(P){var dy=P.dy,x=640+(P.x-640)*(1+(dy-34)/250*.10*cam0)+ox0*(dy/34-1)*.5,X=(x-640)/dy,Z=FUOCO0/dy,p=proietta(Q,X,0,Z);if(p[2]>.15&&p[0]>-200&&p[0]<1480&&p[1]<1100)L.push([p[2]-.01,5,[P,X,Z],p])});
  var pn=proietta(Q,BUCO.x,0,BUCO.z);L.push([pn[2]+.02,3,null,pn]);if(t<3.5)L.push([pn[2]-.03,4,null,pn]);
  L.sort(function(m,n){return n[0]-m[0]});
  var giu=dolce(fase(t,3.35,4.5));
  for(i=0;i<L.length;i++){var o=L[i],ti=o[1];p=o[3];
    if(ti===0)filo(Q,o[2],p,t,a,u,giu);
    else if(ti===1){z=o[2];if(z.t>fase(t,2.6,3.0)&&t<3)continue;zolla(p[0],p[1],Math.max(.5,z.r*Q.f/p[2]),z.s,z.k,(.62+.55*z.t)*(.72+4.2*z.Y)*(1+.35*Math.sin(Math.atan2(z.Z-BUCO.z,z.X-BUCO.x))),z)}
    else if(ti===2){z=o[2];zolla(p[0],p[1],Math.max(.4,z.r*Q.f/p[2]),z.s+t*9,z.k,1.25,z)}
    else if(ti===3)bocca(Q,t);
    else if(ti===5){var P=o[2][0],Ph=P.h/P.dy,pt=proietta(Q,o[2][1],Ph,o[2][2]);if(pt[2]>.12){var sc1=Q.f/p[2]/P.dy,al=Math.hypot(pt[0]-p[0],pt[1]-p[1])/P.h;c.save();c.translate(p[0],p[1]);c.rotate(Math.atan2(pt[0]-p[0],p[1]-pt[1]));c.scale(sc1,Math.max(.12*sc1,al));spiga(P,0,0,t,a);c.restore()}}
    else nane3(Q,t,p)}
  polvereVolo(t);
  if(t<T0+.5){c.save();c.globalAlpha=1-dolce(fase(t,T0,T0+.4));primoPianoVolo(t);c.restore()}
  // alone e vignettatura: il cartellone li ha gia' addosso, quindi li' entrano piano
  var fd=dolce(fase(t,T0,T0+.6)),riga=Math.max(Y0,Math.min(Y1,b[2]>.2?b[1]-1:Y0));
  fc.globalCompositeOperation='copy';fc.filter='brightness(.62) contrast(2.3) blur(5px)';fc.drawImage(cv,0,0,480,270);fc.filter='none';function zone(op,al,fn){[[Y0,riga,al*fd],[riga,Y1,al]].forEach(function(z){if(z[1]-z[0]<.5||z[2]<=0)return;c.save();c.beginPath();c.rect(0,z[0],W,z[1]-z[0]);c.clip();c.globalCompositeOperation=op;c.globalAlpha=z[2];fn();c.restore()})}
  zone('screen',.20,function(){c.drawImage(fio,0,0,W,H)});
  gr=c.createRadialGradient(640,390,330,640,390,840);gr.addColorStop(0,'rgba(8,4,24,0)');gr.addColorStop(1,'rgba(8,4,24,.62)');zone('source-over',1,function(){c.fillStyle=gr;c.fillRect(0,0,W,H)});
  var via=fase(t,T0,T0+.42);if(via<1){c.save();var lv=tela(1,1);c.globalAlpha=1-dolce(via);c.translate(0,-150*dolce(via)*dolce(via));titolo(t);c.restore()}
  c.restore()}
function filo(Q,b,p,t,a,u,giu){var v=vento(b.bx,b.dy,t),r=Math.hypot(b.X-BUCO.x,b.Z-BUCO.z),sc=0;if(t>3.15&&t<4.4&&r<1.6)sc=Math.sin(t*34+b.f)*.4*(1-r/1.6);
  var le=b.l*.55+v*1.15+Math.sin(t*5.2+b.f)*.07*(1+v)+sc,h=b.h*(1-.16*v)*(b.n?dolce(u):1),fu=.55*dolce(u)*Math.exp(-Math.pow((r-BUCO.r)/.5,2)); // vicino al buco l'erba e' schiacciata in fuori
  var dx=le*h*.8+fu*h*(b.X-BUCO.x)/r+Math.cos(b.g)*h*.38*dolce(u),dz=fu*h*(b.Z-BUCO.z)/r+Math.sin(b.g)*h*.38*dolce(u),m=proietta(Q,b.X+dx*.36,h*.62,b.Z+dz*.36),q=proietta(Q,b.X+dx,h*(1-.22*Math.min(1,Math.abs(le)))*(1-.4*fu),b.Z+dz);if(m[2]<.1||q[2]<.1)return;
  var w=Math.max(.35,b.w*Q.f/p[2]*(1+.35*giu)),A=PAL[Math.floor(b.c*5.99)],lu=luceSuolo(b.bx,b.dy,a),vic=lim((b.dy-34)/200,0,1)*(1-giu*.6),br=(.40+.62*b.m+.20*b.d)*(1-.45*vic)*(1+.25*giu),sh=v*v*.42*(1-.25*vic),cz=Math.exp(-Math.pow((b.bx-560)/520,2))*(1-giu)+.55*giu;
  var R0=A[0]*br+lu*(95+A[0]*1.25)+(1-vic)*10,G0=A[1]*br+lu*(70+A[1]*1.15),B0=A[2]*br*1.15+lu*(18+A[2]*.7)+8+(1-vic)*10,nx=-(q[1]-p[1]),ny=q[0]-p[0],ln=Math.hypot(nx,ny)||1;nx=nx/ln*w;ny=ny/ln*w;
  c.fillStyle='rgb('+(R0*.46|0)+','+(G0*.48|0)+','+(B0*.62|0)+')';c.beginPath();c.moveTo(p[0]-nx,p[1]-ny);c.quadraticCurveTo(m[0]-nx*.7,m[1]-ny*.7,q[0],q[1]);c.quadraticCurveTo(m[0]+nx*.7,m[1]+ny*.7,p[0]+nx,p[1]+ny);c.fill();
  var ru=.06+(b.d>.55?1.25*(b.d-.45)*cz:.05)+sh*1.1+.10*giu;c.fillStyle='rgb('+Math.min(255,R0*1.05+78*ru+6|0)+','+Math.min(255,G0*1.12+66*ru+6|0)+','+Math.min(255,B0+40*ru+4|0)+')';
  var x0=p[0]+(m[0]-p[0])*.6,y0=p[1]+(m[1]-p[1])*.6;c.beginPath();c.moveTo(x0-nx*.45,y0-ny*.45);c.quadraticCurveTo(m[0]-nx*.4,m[1]-ny*.4,q[0],q[1]);c.quadraticCurveTo(m[0]+nx*.4,m[1]+ny*.4,x0+nx*.45,y0+ny*.45);c.fill();
  if(!b.n&&b.c>.955&&b.d>.80&&b.dy>56&&giu<1){var s1=Math.pow(Math.max(0,Math.sin(t*2.3+b.f*3)),6)*(.4+lu*2+.5*Math.exp(-Math.pow((b.bx-560)/520,2)))*(1-giu);if(s1>.05)brilla(q[0],q[1],(.8+b.dy*.013)*Q.f/p[2]/b.dy,s1*.9,b.f>3?'255,236,190':'214,232,255')}}
function giroBuco(Q,k,y){c.beginPath();for(var i=0;i<=96;i++){var a=i/96*6.2832,r=BUCO.r*k*(1+.06*Math.sin(a*3+1)+.035*Math.sin(a*7)+.05*(rum(i%96*.7,3)-.5)),p=proietta(Q,BUCO.x+r*Math.cos(a),y||0,BUCO.z+r*Math.sin(a));if(p[2]<.02)p=[p[0]>640?4000:-4000,p[1],1];c[i?'lineTo':'moveTo'](p[0],p[1])}c.closePath()}
function bocca(Q,t){if(t<2.3)return;giroBuco(Q,1.75);c.fillStyle='rgba(20,12,12,.55)';c.fill();giroBuco(Q,1.28);c.fillStyle='#1d130f';c.fill();c.save();giroBuco(Q,1);c.clip();c.fillStyle='#070308';c.fillRect(0,0,W,H);if(TUNNEL)c.drawImage(TUNNEL,0,Y0,W,Y1-Y0);var bu=1-dolce(fase(t,4.35,5.16));if(bu>0){var pc=proietta(Q,BUCO.x,0,BUCO.z),rr=BUCO.r*Q.f/pc[2],gr=c.createRadialGradient(pc[0],pc[1],rr*.15,pc[0],pc[1],rr*1.05);gr.addColorStop(0,'rgba(7,3,9,'+.45*bu+')');gr.addColorStop(.6,'rgba(7,3,9,'+(.30+.42*bu)*Math.min(1,bu*2.5)+')');gr.addColorStop(1,'rgba(7,3,9,'+.96*Math.min(1,bu*3)+')');c.fillStyle=gr;c.fillRect(0,0,W,H);if(t<4.35){c.fillStyle='rgba(7,3,8,'+(1-fase(t,4.08,4.35))+')';c.fillRect(0,0,W,H)}}c.restore()}
function nane3(Q,t,p){var su=t<3.2?1:t<3.3?1+.10*Math.sin(fase(t,3.2,3.3)*3.14):1-Math.pow(fase(t,3.3,3.47),2);if(su<=0)return;var s=.205/104*Q.f/p[2]*(FUOCO0/900),im=I.nane,w=im.width*s,h=im.height*s,gir=t>3.14;
  c.save();c.translate(p[0],p[1]+4*s/.205+(1-su)*h*.95);c.beginPath();c.rect(-w,-h*2,w*2,h*2-(1-su)*h*.95);c.clip();c.rotate((gir?.05:-.03)+Math.sin(t*4)*.012);c.scale(gir?1:-1,1+.25*fase(t,3.3,3.42));c.drawImage(I.naneS,-w*.45,-h,w,h);c.restore()}
function polvereVolo(t){var k=1-fase(t,T0,T0+.8);if(k>0){c.save();c.globalAlpha=k;polvere(t,ST.map(function(){return 1}));c.restore()}}
function primoPianoVolo(t){c.save();var d=fase(t,T0,T0+.4);c.translate(0,260*d*d);primoPiano(t);c.restore()}
window.fotoVolo=function(i,sub){ // media di piu' istanti: mosso vero
  var n=sub||3,acc2=null;if(n===1){volo(i/24);return cv.toDataURL('image/jpeg',.95)}
  var o=tela(cv.width,cv.height),q=o.getContext('2d',{willReadFrequently:true}),som=null;
  for(var k=0;k<n;k++){volo((i+(k+.5)/n*.55)/24);var d=c.getImageData(0,0,cv.width,cv.height).data;if(!som)som=new Uint16Array(d.length);for(var j=0;j<d.length;j++)som[j]+=d[j]}
  var id=q.createImageData(cv.width,cv.height);for(j=0;j<som.length;j++)id.data[j]=som[j]/n;q.putImageData(id,0,0);return o.toDataURL('image/jpeg',.95)};

var nutriaVecchia=nutria;nutria=function(t){var g=dolce(fase(t,2.33,2.6));if(!ERBA||g<=0)return nutriaVecchia(t);var Q=camera(T0),dx=occhio.x-(10-20*dolce(fase(T0,-.6,4.6)));function meta(dietro){ZOLLE.forEach(function(z){if((z.Z>BUCO.z)!==dietro||z.t>g)return;var p=proietta(Q,z.X,z.Y*g,z.Z);zolla(p[0]+dx,p[1],Math.max(.5,z.r*Q.f/p[2]),z.s,z.k,(.62+.55*z.t)*(.72+4.2*z.Y),z)})}
  meta(true);nutriaVecchia(t);meta(false);for(var i=0;i<60;i++){var a=h2(i,1)*6.28,v=1+h2(i,2)*2.2,d=t-2.35-h2(i,3)*.1;if(d<0)continue;var y=.1+v*1.7*d-10.5*d*d;if(y<0)continue;var p=proietta(Q,BUCO.x+v*.4*Math.cos(a)*d,y,BUCO.z+v*.2*Math.sin(a)*d);zolla(p[0]+dx,p[1],1+h2(i,4)*2.2,i+t*8,h2(i,5),1.2)}};