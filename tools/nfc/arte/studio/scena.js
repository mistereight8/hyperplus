// Studio al tramonto: i primi 105 fotogrammi della sigla (24 al secondo). Tutto dipende solo dal numero del fotogramma.
var K=1.5,W=1280,H=720,Y0=35,Y1=685,cv=document.getElementById('c'),c=cv.getContext('2d'),I={},SUOLO=553,OR=SUOLO-34;
function lim(x,a,b){return x<a?a:x>b?b:x} function fase(t,a,b){return lim((t-a)/(b-a),0,1)} function dolce(x){return x*x*(3-2*x)} function esci(x){return 1-Math.pow(1-x,3)}
function molla(x){var q=1.9;return 1+(q+1)*Math.pow(x-1,3)+q*Math.pow(x-1,2)}
var seme=5;function R(){seme=(seme*16807)%2147483647;return seme/2147483647}
function h2(x,y){var s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function rum(x,y){var a=Math.floor(x),b=Math.floor(y),u=dolce(x-a),v=dolce(y-b);return (h2(a,b)*(1-u)+h2(a+1,b)*u)*(1-v)+(h2(a,b+1)*(1-u)+h2(a+1,b+1)*u)*v}
function tela(w,h){var q=document.createElement('canvas');q.width=w;q.height=h;return q}
// stanze: [x da, x a (foto 2560), istante di accensione]
var ST=[[640,905,.42],[126,455,.62],[1150,1330,.78],[905,1150,.95],[455,640,1.12],[1330,1418,1.24],[1418,1705,1.36],[1705,1800,1.5],[1800,1940,1.6],[1940,2080,1.7],[2080,2250,1.8],[2250,2470,1.92],[2470,2560,2.0]];
function acc(k,t){var u=t-ST[k][2];if(u<0)return 0;if(k===2||k===7){return u<.05?.75:u<.11?.1:u<.16?.85:u<.21?.3:1}return u<.04?.55:Math.min(1,.7+u*1.3)}
// ---- prato
var fili=[],spighe=[],rug=[],pol=[];
(function(){
  for(var dy=33;dy<285;dy*=1.0165){var p=.024*dy,riga=[];
    for(var x=-60-R()*p;x<1340;x+=p*(.55+R()*.9)){var sX=(x-640)/dy,mac=rum(sX*2.2+40,700/dy+9);
      riga.push({x:x,y:OR+dy+(R()-.5)*dy*.02,h:dy*(.115+.15*R()*R()+.10*mac),w:Math.max(.42,dy*.0085*(.7+R()*.8)),l:(R()-.5)*.95,f:R()*6.28,c:R(),d:R(),m:mac})}
    fili.push({dy:dy,r:riga})}
  for(var i=0;i<40;i++){var q=70+Math.pow(R(),.7)*190,x=R()*1320-20;if(q>120&&Math.abs(x-640)<330&&R()<.7)x=x<640?x*.45:1280-(1280-x)*.45;spighe.push({x:x,dy:q,h:q*(.42+R()*.26),f:R()*6.28,l:(R()-.4)*.4})}
  for(i=0;i<85;i++)pol.push({x:R()*1400-60,y:430+R()*260,z:R(),f:R()*6.28,v:6+R()*16});
})();
function vento(x,dy,t){var X=(x-640)/dy,Z=900/dy; // raffiche che attraversano il prato da sinistra
  var g=rum(X*.75-t*1.55+20,Z*.22+t*.12),g2=rum(X*2.4-t*3.1+7,Z*.7);return dolce(lim((g-.36)*2.3,0,1))*.8+g2*.28}
var occhio={x:0,y:0,z:1};
function luceSuolo(x,dy,a){ // luce delle vetrate a terra: angolo sotto cui si vede ogni finestra
  var z=25*34/dy,d=25-z+.35,X=(x-640)*34/dy+640,L=0;
  for(var k=0;k<ST.length;k++){if(a[k]<=0)continue;var x0=ST[k][0]/2,x1=ST[k][1]/2,f=k===4?.35:k>6?.55:1;if(k>6){var m=(x0+x1)/2;x0=m-11;x1=m+11}
    L+=a[k]*f*(Math.atan((x1-X)/29/d)-Math.atan((x0-X)/29/d))}
  return L/3.14*1.55*Math.exp(-d*.04)}
var PAL=[[34,66,34],[44,82,36],[58,96,40],[30,62,46],[74,104,40],[96,106,48]];
function prato(t,a,nut){
  var S=c;S.lineCap='round';
  var g=S.createLinearGradient(0,SUOLO-6,0,Y1+30);g.addColorStop(0,'#3a4a35');g.addColorStop(.25,'#243a28');g.addColorStop(1,'#0c1a1a');S.fillStyle=g;S.fillRect(-80,SUOLO-3,1440,220);
  for(var i=0;i<fili.length;i++){var F=fili[i],dy=F.dy,par=1+(dy-34)/250*.10*occhio.z,ox=occhio.x*(dy/34-1)*.5,vic=lim((dy-34)/200,0,1);
    if(nut&&dy>=NUT.dy&&!NUT.fatto){nutria(t);NUT.fatto=1}
    for(var j=0;j<F.r.length;j++){var b=F.r[j],x=640+(b.x-640)*par+ox;if(x<-50||x>1330)continue;
      var v=vento(b.x,dy,t),sc=0;if(nut&&Math.abs(dy-NUT.dy)<16){var q=Math.abs(x-NUT.x);if(q<70)sc=Math.sin(t*34+b.f)*.5*(1-q/70)*NUT.mossa}
      var lean=b.l*.55+v*1.15+Math.sin(t*5.2+b.f)*.07*(1+v)+sc,hh=b.h*(1-.16*v),ax=lean*hh*.8,y=b.y,w=b.w;
      var p=PAL[Math.floor(b.c*5.99)],L=luceSuolo(b.x,dy,a),br=(.40+.62*b.m+.20*b.d)*(1-.45*vic),sh=v*v*.42*(1-.25*vic);
      var cz=Math.exp(-Math.pow((x-560)/520,2)),r=p[0]*br+L*(95+p[0]*1.25),gg=p[1]*br+L*(70+p[1]*1.15),bb=p[2]*br*1.15+L*(18+p[2]*.7); // luce calda
      r+=(1-vic)*10;bb+=8+(1-vic)*10;
      // stelo scuro, poi la punta che prende il cielo
      S.fillStyle='rgb('+(r*.46|0)+','+(gg*.48|0)+','+(bb*.62|0)+')';
      var mx=x+ax*.36,my=y-hh*.62,tx=x+ax,ty=y-hh*(1-.22*Math.min(1,Math.abs(lean)));
      S.beginPath();S.moveTo(x-w,y+1);S.quadraticCurveTo(mx-w*.7,my,tx,ty);S.quadraticCurveTo(mx+w*.7,my,x+w,y+1);S.fill();
      var ru=.06+(b.d>.55?1.25*(b.d-.45)*cz:.05)+sh*1.1;
      S.fillStyle='rgb('+Math.min(255,r*1.05+78*ru+6|0)+','+Math.min(255,gg*1.12+66*ru+6|0)+','+Math.min(255,bb*1.0+40*ru+4|0)+')';var q0=.36,bx=x+(mx-x)*2*q0*(1-q0)+ax*q0*q0,by=y-(y-my)*2*q0*(1-q0)-(y-ty)*q0*q0,ww=Math.max(.24,w*(.55+.2*b.d)),cx=x+(mx-x)*.60+ax*.40,cy=y-(y-my)*.54-(y-ty)*.44;S.beginPath();S.moveTo(bx-ww*.5,by);S.quadraticCurveTo(cx-ww,cy,tx,ty);S.quadraticCurveTo(cx+ww,cy,bx+ww*.5,by);S.fill();
      if(b.c>.955&&b.d>.80&&dy>56){ // rugiada
        var s=Math.pow(Math.max(0,Math.sin(t*2.3+b.f*3)),6)*(.4+L*2+cz*.5);if(s>.05)brilla(tx,ty,0.8+dy*.013,s*.9,b.f>3?'255,236,190':'214,232,255')}
    }
    for(j=0;j<spighe.length;j++){var P=spighe[j];if(P.dy<dy||P.dy>=dy*1.0165)continue;spiga(P,640+(P.x-640)*par+ox,OR+P.dy,t,a)}
  }
}
function brilla(x,y,r,s,col){c.save();c.globalCompositeOperation='lighter';var g=c.createRadialGradient(x,y,0,x,y,r*2.4);g.addColorStop(0,'rgba('+col+','+.9*s+')');g.addColorStop(.25,'rgba('+col+','+.32*s+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(x-r*3,y-r*3,r*6,r*6);
  c.fillStyle='rgba('+col+','+.55*s+')';c.beginPath();c.moveTo(x-r*2.6,y);c.lineTo(x,y-.35);c.lineTo(x+r*2.6,y);c.lineTo(x,y+.35);c.fill();c.beginPath();c.moveTo(x,y-r*2.6);c.lineTo(x-.35,y);c.lineTo(x,y+r*2.6);c.lineTo(x+.35,y);c.fill();c.restore()}
function spiga(P,x,y,t,a){var v=vento(P.x,P.dy,t-.08),le=P.l+v*1.0+Math.sin(t*3.1+P.f)*.06,h=P.h,k=P.dy/200,ax=le*h*.62,tx=x+ax,ty=y-h*(1-.14*Math.abs(le));
  c.strokeStyle='#6b6238';c.lineWidth=Math.max(.5,1.5*k);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+ax*.25,y-h*.62,tx,ty);c.stroke();
  var an=Math.atan2(ty-(y-h*.62),tx-(x+ax*.25)),n=15,L=h*.17;
  for(var i=0;i<n;i++){var u=i/n,px=tx+Math.cos(an)*(u-.8)*L,py=ty+Math.sin(an)*(u-.8)*L,s=(1-Math.abs(u-.35)*1.1)*2.3*k+.5;
    for(var d=-1;d<2;d+=2){c.save();c.translate(px,py);c.rotate(an+d*.42);c.fillStyle=d<0?'#d9a765':'#6f5640';c.beginPath();c.ellipse(s*.8,0,s*1.15,s*.34,0,0,6.3);c.fill();c.strokeStyle='rgba(255,214,150,.55)';c.lineWidth=.35;c.beginPath();c.moveTo(s,0);c.lineTo(s*4.2,d*s*.5);c.stroke();c.restore()}}
}
// ---- nutria: Nane sbuca dal prato, si gode lo studio e se ne torna giu'
var NUT={dy:104,x:1052,fatto:0,mossa:0};
function nutria(t){var su=t<2.35?0:t<2.62?molla(fase(t,2.35,2.62)):t<3.62?1:1-Math.pow(fase(t,3.62,3.80),2);if(su<=0)return;
  var y=OR+NUT.dy,s=.205,im=I.nane,gir=t>3.18&&t<3.62,sq=1+.05*Math.sin(t*9)*(su<1?1:.25),w=im.width*s,h=im.height*s;
  c.save();c.translate(NUT.x+occhio.x*1.0,y+4+(1-su)*h*.95);c.beginPath();c.rect(-120,-260,240,262-(1-su)*h*.95);c.clip();
  c.rotate((gir?.05:-.03)+Math.sin(t*4)*.012);c.scale((gir?1:-1)*(2-sq),sq);c.drawImage(I.naneS,-w*.45,-h,w,h);c.restore()}
// ---- cielo
function strato(im,x,y,w,h){c.drawImage(im,x,y,w,h)}
function uccelli(t){c.strokeStyle='rgba(28,20,48,.85)';c.lineCap='round';for(var i=0;i<9;i++){var lato=i%2?1:-1,k=Math.ceil(i/2),x=215+t*52-k*19+h2(i,3)*7+(i?0:4),y=428-t*17+lato*k*7+Math.sin(t*1.4+i)*1.6+h2(i,8)*4,s=5.4-k*.45,b=Math.sin(t*9.5+i*1.3+h2(i,1)*4);
  c.lineWidth=1.15;c.beginPath();c.moveTo(x-s,y-b*s*.55);c.quadraticCurveTo(x-s*.45,y-s*.35-b*s*.15,x,y);c.quadraticCurveTo(x+s*.45,y-s*.35-b*s*.15,x+s,y-b*s*.55);c.stroke()}}
var stelle=[];for(var i=0;i<150;i++)stelle.push([R()*1280,30+Math.pow(R(),1.5)*300,R(),R()*6]);
function alberi(t){var im=I.alberi,n=140,sh=im.height/n;for(var i=0;i<n;i++){var y=i*sh,alt=1-i/n,dx=(Math.sin(t*1.5+i*.028)*1.9+Math.sin(t*3.7+i*.09)*.55)*Math.pow(alt,1.25)+Math.sin(t*6.1+i*.5)*.22*alt;c.drawImage(im,0,y,2560,sh+.6,dx,y/2,1280,sh/2+.35)}}
// ---- marchio
var L0=null;
function marchio(){var X=110,Yt=169,w=1060,h=Math.round(1060*150/2377*10)/10,q=tela(W*2,200*2),g=q.getContext('2d');g.scale(2,2);
  function tinta(col,dx,dy){var m=tela(W*2,400),n=m.getContext('2d');n.scale(2,2);n.drawImage(I.logo,X+dx,40+dy,w,h);n.globalCompositeOperation='source-in';n.fillStyle=col;n.fillRect(0,0,W,200);g.setTransform(1,0,0,1,0,0);g.drawImage(m,0,0);g.scale(2,2)}
  tinta('#d4289c',0,6.6);tinta('#d4289c',0,5.6);tinta('#5fb4e8',0,4.3);tinta('#0d0a2a',0,3.2);tinta('#0d0a2a',0,1.8);tinta('#0d0a2a',0,.9);
  var f=g.createLinearGradient(0,40,0,40+h);f.addColorStop(0,'#ffffff');f.addColorStop(.16,'#e6fdff');f.addColorStop(.455,'#c8f7ff');f.addColorStop(.47,'#5fb0f2');f.addColorStop(.50,'#6cb4f4');f.addColorStop(.515,'#ffb6ea');f.addColorStop(.75,'#ffd2e0');f.addColorStop(1,'#fff0d2');tinta(f,0,0);
  // solo sagoma bianca, per lampi e riflesso
  var b=tela(W*2,400),n=b.getContext('2d');n.scale(2,2);n.drawImage(I.logo,X,40,w,h);n.globalCompositeOperation='source-in';n.fillStyle='#fff';n.fillRect(0,0,W,200);
  // lettere: colonne vuote della maschera
  var d=n.getImageData(0,0,W*2,400).data,pie=[],da=-1;for(var x=0;x<W*2;x++){var p=0;for(var y=80;y<230;y+=1)if(d[(y*W*2+x)*4+3]>60){p=1;break}if(p&&da<0)da=x;if(!p&&da>=0){pie.push([da/2-1.5,x/2+1.5]);da=-1}}
  L0={c:q,b:b,l:pie}}
function titolo(t){if(!L0)marchio();
  var lr=esci(fase(t,.30,1.25)),z=1+.012*fase(t,1.4,4.3);c.save();c.translate(640,203);c.scale(z,z);c.translate(-640,-203);
  // ombra d'appoggio dietro al marchio
  var va=dolce(fase(t,.5,1.6))*.42,gr=c.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(14,8,44,'+va+')');gr.addColorStop(.6,'rgba(14,8,44,'+va*.6+')');gr.addColorStop(1,'rgba(14,8,44,0)');c.save();c.translate(640,215);c.scale(760,150);c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
  if(lr>0){[[145,'115,247,248',1],[261,'255,82,161',-1]].forEach(function(r){var m=510*lr;c.save();c.shadowColor='rgba('+r[1]+',.9)';c.shadowBlur=10;c.fillStyle='rgb('+r[1]+')';c.fillRect(640-m,r[0]-1,m*2,2);c.restore();if(t<1.5){var s=1-fase(t,1.1,1.5);brilla(640-m,r[0],5,s,r[1]);brilla(640+m,r[0],5,s,r[1])}})}
  var n=L0.l.length;
  for(var i=0;i<n;i++){var l=L0.l[i],a0=.46+Math.abs(i-(n-1)/2)*.052,u=fase(t,a0,a0+.42);if(u<=0)continue;var e=esci(u),mx=(l[0]+l[1])/2,w=l[1]-l[0],s=1+(1-e)*.55,dc=(1-e)*26;
    c.save();c.translate(mx,203+(1-e)*-10);c.scale(s,s);c.translate(-mx,-203);
    if(u<1){c.globalAlpha=.65*Math.sin(u*3.14);c.globalCompositeOperation='lighter';c.filter='blur('+(3+(1-e)*9)*K+'px)';c.drawImage(tinto('#38e8ff'),l[0]*2,0,w*2,400,l[0]-dc,129,w,200);c.drawImage(tinto('#ff2bb0'),l[0]*2,0,w*2,400,l[0]+dc,129,w,200);c.filter='none';c.globalCompositeOperation='source-over'}
    c.globalAlpha=dolce(fase(u,.25,.8));c.drawImage(L0.c,l[0]*2,0,w*2,400,l[0],129,w,200);
    var lam=Math.max(0,1-Math.abs(u-.72)/.28);if(lam>0){c.globalAlpha=lam*.9;c.globalCompositeOperation='lighter';c.drawImage(L0.b,l[0]*2,0,w*2,400,l[0],129,w,200)}
    c.restore()}
  // riflesso che passa sulle lettere
  var px=fase(t,1.95,3.55);if(px>0&&px<1){var xx=60+px*1160,m=tela(W,200),q=m.getContext('2d');q.drawImage(L0.b,0,0,W,200);q.globalCompositeOperation='source-in';var g=q.createLinearGradient(xx-70,0,xx+70,40);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,W,200);c.save();c.globalCompositeOperation='lighter';c.drawImage(m,0,129,W,200);c.restore();brilla(xx,177,7,Math.sin(px*3.14)*1,'235,250,255')}
  // presenta
  var p=fase(t,1.55,2.15);if(p>0){var e2=esci(p),sp=6.2+(1-e2)*13,T='PRESENTA';c.font='italic 700 31px BC';c.textAlign='left';var tot=0,ws=[];for(i=0;i<8;i++){ws[i]=c.measureText(T[i]).width+sp;tot+=ws[i]}var x=641-(tot-sp)/2;c.save();c.globalAlpha=dolce(p);
    for(i=0;i<8;i++){c.fillStyle='rgba(20,8,40,.75)';c.fillText(T[i],x+1.5,318.5);c.fillStyle='#ffdf85';c.fillText(T[i],x,317);x+=ws[i]}c.restore()}
  c.restore()}
var TI={};function tinto(col){if(TI[col])return TI[col];var m=tela(W*2,400),n=m.getContext('2d');n.drawImage(L0.b,0,0);n.globalCompositeOperation='source-in';n.fillStyle=col;n.fillRect(0,0,W*2,400);return TI[col]=m}
// ---- primissimo piano sfocato
var PP=[];(function(){for(var i=0;i<44;i++){var lato=i%2,x=lato?1290-Math.pow(R(),1.6)*300:-10+Math.pow(R(),1.6)*300,d=Math.min(1,Math.abs(x-640)/600);PP.push({x:x,h:(70+R()*150)*(.35+.75*d*d),w:2.5+R()*5,l:(lato?-.35:.4)+(R()-.5)*1.1,f:R()*6,c:R()})}})();
function primoPiano(t){c.save();c.filter='blur('+4.2*K+'px)';for(var i=0;i<PP.length;i++){var b=PP[i],x=640+(b.x-640)*(1+.10*occhio.z)+occhio.x*4.2,v=vento(b.x,260,t),le=b.l+v*.75+Math.sin(t*2.4+b.f)*.05,h=b.h,ax=le*h*.7,y=Y1+26;
  var g=c.createLinearGradient(0,y,0,y-h);g.addColorStop(0,'rgba(6,16,18,.96)');g.addColorStop(.55,b.c<.5?'rgba(28,62,34,.92)':'rgba(44,72,32,.92)');g.addColorStop(1,b.c<.6?'rgba(150,140,70,.9)':'rgba(214,150,84,.9)');c.fillStyle=g;
  c.beginPath();c.moveTo(x-b.w,y);c.quadraticCurveTo(x+ax*.3-b.w*.7,y-h*.6,x+ax,y-h);c.quadraticCurveTo(x+ax*.3+b.w*.7,y-h*.6,x+b.w,y);c.fill()}c.restore()}
function polvere(t,a){var tot=0;for(var k=0;k<7;k++)tot+=a[k]/7;for(var i=0;i<pol.length;i++){var p=pol[i],x=((p.x+t*p.v*(1+p.z)+60)%1400)-60+occhio.x*(1+p.z*3),y=p.y+Math.sin(t*1.1+p.f)*9-t*3,s=(.35+.65*Math.sin(t*1.7+p.f*2)*Math.sin(t*1.7+p.f*2)),gr=p.z>.88,r=gr?5+p.z*5:.8+p.z*1.4;
  c.save();c.globalCompositeOperation='lighter';var al=(gr?.10:.5)*s*(.35+.65*tot),g=c.createRadialGradient(x,y,0,x,y,r*(gr?1:2.2));if(gr){g.addColorStop(0,'rgba(255,214,140,'+al+')');g.addColorStop(.8,'rgba(255,214,140,'+al*1.1+')');g.addColorStop(1,'rgba(255,200,120,0)')}else{g.addColorStop(0,'rgba(255,236,180,'+al+')');g.addColorStop(.4,'rgba(255,214,140,'+al*.4+')');g.addColorStop(1,'rgba(255,200,120,0)')}c.fillStyle=g;c.fillRect(x-r*3,y-r*3,r*6,r*6);c.restore()}}
var SF={};function sfuma(im,w,h,a,b){ // la luce di ogni stanza sfuma ai lati, senza spigoli
  var id=w,q=SF[id]||(SF[id]=tela(w,h)),n=q.getContext('2d');n.globalCompositeOperation='copy';var g=n.createLinearGradient(0,0,w,0),N=160;
  for(var i=0;i<=N;i++){var x=i/N*2560,s=0;for(var k=0;k<ST.length;k++){var d=dolce(lim((x-ST[k][0])/b/2+.5,0,1))*dolce(lim((ST[k][1]-x)/b/2+.5,0,1));s+=d*a[k]}g.addColorStop(i/N,'rgba(255,255,255,'+Math.min(1,s)+')')}
  n.fillStyle=g;n.fillRect(0,0,w,h);n.globalCompositeOperation='source-in';n.drawImage(im,0,0,w,h);return q}
var fio=tela(480,270),fc=fio.getContext('2d');
function disegna(i){var t=i/24,a=ST.map(function(s,k){return acc(k,t)}),cam=dolce(fase(t,-.6,4.6));
  occhio.x=10-20*cam;occhio.z=cam;NUT.fatto=0;NUT.mossa=(t>2.2&&t<2.75)?1:(t>3.55&&t<3.95)?1:.1;
  c.setTransform(K,0,0,K,0,0);c.globalAlpha=1;c.fillStyle='#09050e';c.fillRect(0,0,W,H);
  c.save();c.beginPath();c.rect(0,Y0,W,Y1-Y0);c.clip();
  // cielo, lontano: quasi fermo
  var zc=1.02+.02*cam;c.save();c.translate(640,SUOLO);c.scale(zc,zc);c.translate(-640,-SUOLO);
  c.drawImage(I.cielo,-80+occhio.x*.1,-70,1440,540);
  for(var k=0;k<stelle.length;k++){var s=stelle[k],al=(1-s[1]/340)*(.35+.65*Math.pow(Math.sin(t*2.2+s[3]),2))*(.4+s[2]*.6);c.fillStyle='rgba(226,222,255,'+al+')';var q=.5+s[2]*.75;c.beginPath();c.arc(s[0],s[1],q,0,6.3);c.fill()}
  strato(I.nuv2,-190+t*9+occhio.x*.2,-70,1600,560);strato(I.nuv1,-60-10+t*17+occhio.x*.3-90,-40,1600,520);uccelli(t);
  // foschia calda all'orizzonte
  var g=c.createLinearGradient(0,350,0,470);g.addColorStop(0,'rgba(255,170,110,0)');g.addColorStop(1,'rgba(255,186,120,.42)');c.fillStyle=g;c.fillRect(0,350,W,140);c.restore();
  // edificio
  var ze=1.045+.045*cam;c.save();c.translate(640,SUOLO);c.scale(ze,ze);c.translate(-640+occhio.x,-228.5);
  alberi(t);c.drawImage(I.spento,0,0,1280,260);
  for(k=0;k<ST.length;k++)if(a[k]>0){c.globalAlpha=a[k];c.drawImage(I.vetri,ST[k][0],0,ST[k][1]-ST[k][0],520,ST[k][0]/2,0,(ST[k][1]-ST[k][0])/2,260)}c.globalAlpha=1;c.drawImage(sfuma(I.muri,2560,520,a,26),0,0,1280,260);
  // riflesso del cielo che scorre sulle vetrate
  c.save();c.beginPath();[[84,227],[320,440],[453,575],[580,661],[665,707],[712,829]].forEach(function(v){c.rect(v[0],155,v[1]-v[0],63)});c.clip();c.globalCompositeOperation='lighter';
  for(k=0;k<4;k++){var rx=((k*330+t*95-120)%1300)-100,lu=.10+.10*(1-a[1]);g=c.createLinearGradient(rx,0,rx+120,40);g.addColorStop(0,'rgba(255,150,130,0)');g.addColorStop(.45,'rgba(255,170,150,'+lu+')');g.addColorStop(.55,'rgba(190,160,255,'+lu+')');g.addColorStop(1,'rgba(160,140,255,0)');c.fillStyle=g;c.fillRect(rx-40,150,220,72)}c.restore();
  // alone
  c.globalCompositeOperation='lighter';c.globalAlpha=.30;c.drawImage(sfuma(I.alone,640,190,a,60),0,-60,1280,380);c.restore();
  prato(t,a,true);
  // bruma leggera sul prato lontano
  g=c.createLinearGradient(0,SUOLO-16,0,SUOLO+44);g.addColorStop(0,'rgba(255,190,150,0)');g.addColorStop(.4,'rgba(255,196,150,.10)');g.addColorStop(1,'rgba(200,160,190,0)');c.fillStyle=g;c.fillRect(0,SUOLO-16,W,60);
  polvere(t,a);primoPiano(t);
  // bagliore generale
  fc.globalCompositeOperation='copy';fc.filter='brightness(.62) contrast(2.3) blur(5px)';fc.drawImage(cv,0,0,480,270);fc.filter='none';c.save();c.globalCompositeOperation='screen';c.globalAlpha=.20;c.drawImage(fio,0,0,W,H);c.restore();
  // bordi piu' scuri
  g=c.createRadialGradient(640,390,330,640,390,840);g.addColorStop(0,'rgba(8,4,24,0)');g.addColorStop(1,'rgba(8,4,24,.62)');c.fillStyle=g;c.fillRect(0,0,W,H);
  var bu=1-dolce(fase(t,0,.75));if(bu>0){c.fillStyle='rgba(4,2,10,'+bu+')';c.fillRect(0,0,W,H)}
  titolo(t);
  // tendina, identica a quella della sigla
  if(i>=100){var o=300*(i-100),x0=310-.381*(Y0-50)+o-28,x1=310-.381*(Y1-50)+o-28;c.fillStyle='#100d1e';c.beginPath();c.moveTo(-5,Y0);c.lineTo(x0+3,Y0);c.lineTo(x1+3,Y1);c.lineTo(-5,Y1);c.fill();c.fillStyle='#ffa726';c.beginPath();c.moveTo(x0,Y0);c.lineTo(x0+18,Y0);c.lineTo(x1+18,Y1);c.lineTo(x1,Y1);c.fill()}
  c.restore()}
window.carica=function(){var n={cielo:'cielo.jpg',nuv1:'nuv1.png',nuv2:'nuv2.png',alberi:'alberi.png',spento:'spento.png',vetri:'vetri.png',muri:'muri.png',alone:'alone.png',logo:'logo.png',nane:'nane.png'};
  var ff=new FontFace('BC','url(l/bci.woff2)');document.fonts.add(ff);return Promise.all(Object.keys(n).map(function(k){return new Promise(function(ok,no){var m=new Image();m.onload=function(){I[k]=m;ok()};m.onerror=no;m.src='l/'+n[k]})}).concat([ff.load()])).then(function(){
    var s=tela(720,600),q=s.getContext('2d');q.drawImage(I.nane,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(44,26,70,.20)';q.fillRect(0,0,720,600);var g=q.createLinearGradient(0,250,0,600);g.addColorStop(0,'rgba(12,16,30,0)');g.addColorStop(1,'rgba(12,20,26,.7)');q.fillStyle=g;q.fillRect(0,0,720,600);I.naneS=s})};
window.foto=function(i){disegna(i);return cv.toDataURL('image/jpeg',.95)};
