// Il volo della camera, uguale per il prato (canvas) e per il tunnel (C). Mondo: la camera di partenza sta in (0,1,0), alta 1; il prato e' Y=0, lo studio in fondo a Z.
var FUOCO0=900,BUCO={x:3.905,z:8.654,r:.62},T0=3.05,TE=5.18,FONDO=12.2;    // TE: la camera passa la bocca; FONDO: dove cede l'ultima terra
function lim(x,a,b){return x<a?a:x>b?b:x} function fase(t,a,b){return lim((t-a)/(b-a),0,1)} function dolce(x){return x*x*(3-2*x)}
function mix(a,b,u){return a.map(function(v,i){return v+(b[i]-v)*u})}
function norm(v){var l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l]} function croce(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
// asse del tunnel in funzione della profondita'
function asse(d){d=Math.max(0,d);var k=d*d/(d*d+3.2);return [BUCO.x+k*(.62*Math.sin(d*.62)+.25*Math.sin(d*1.37)),-d,BUCO.z+k*(.70*Math.sin(d*.5+.6)-.25)]}
// tappe: tempo, posizione
var TAPPE=[[3.05,0,1,0],[3.45,.75,2.0,1.3],[3.95,2.55,3.75,5.0],[4.45,3.72,3.35,8.15],[4.85,3.9,1.75,8.62],[5.18,3.905,0,8.654]];
function profondita(t){ // quanto e' scesa la camera nel tunnel
  if(t<TE)return 0;var u=t-TE;return 5.0*u-1.05*u*u*.45*(u<1?1:1)-0.0}
function curva(t){var n=TAPPE.length,i=0;while(i<n-2&&t>TAPPE[i+1][0])i++;var a=TAPPE[Math.max(0,i-1)],b=TAPPE[i],c=TAPPE[i+1],d=TAPPE[Math.min(n-1,i+2)],h=c[0]-b[0],u=lim((t-b[0])/h,0,1),o=[];
  for(var k=1;k<4;k++){var m0=i===0?0:(c[k]-a[k])/(c[0]-a[0])*h,m1=i===n-2?(k===2?-5.0*h:0):(d[k]-b[k])/(d[0]-b[0])*h,u2=u*u,u3=u2*u;o.push((2*u3-3*u2+1)*b[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*c[k]+(u3-u2)*m1)}return o}
function camera(t){var p,av,su,fu,py;
  if(t<TE){p=curva(t);var g=dolce(fase(t,T0,3.95)),mira=[BUCO.x,-.25-.9*fase(t,4.4,TE),BUCO.z],d0=[0,0,1],d1=norm([mira[0]-p[0],mira[1]-p[1],mira[2]-p[2]]);
    av=norm(mix(d0,d1,g));var k=dolce(fase(t,3.35,4.5));su=mix([0,1,0],[0,0,1],k);fu=FUOCO0+(700-FUOCO0)*dolce(fase(t,3.9,TE));py=519+(360-519)*dolce(fase(t,T0,3.9));
    if(t>4.75){var q=asse(1.5),e=dolce(fase(t,4.75,TE));av=norm(mix(av,norm([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),e))}
    var ro=.5*dolce(fase(t,3.9,TE+.6))}
  else{var d=profondita(t);p=asse(d);var a=asse(d+1.5);av=norm([a[0]-p[0],a[1]-p[1],a[2]-p[2]]);su=[0,0,1];fu=700-60*dolce(fase(t,TE,TE+1));py=360;ro=.5*dolce(fase(t,3.9,TE+.6))+.35*Math.sin((t-TE)*1.5)}
  // scossoni di chi striscia
  if(t>TE){var v=fase(t,TE,TE+.5);p=[p[0]+.035*v*Math.sin(t*23),p[1],p[2]+.03*v*Math.sin(t*19+1)];ro+=.03*v*Math.sin(t*17)}
  var de=norm(croce(su,av));su=croce(av,de);var C=Math.cos(ro),S=Math.sin(ro),d2=[0,1,2].map(function(i){return de[i]*C+su[i]*S}),s2=[0,1,2].map(function(i){return su[i]*C-de[i]*S});
  return {p:p,d:d2,s:s2,a:av,f:fu,py:py}}
function proietta(K,X,Y,Z){var x=X-K.p[0],y=Y-K.p[1],z=Z-K.p[2],w=x*K.a[0]+y*K.a[1]+z*K.a[2];return [640+K.f*(x*K.d[0]+y*K.d[1]+z*K.d[2])/w,K.py-K.f*(x*K.s[0]+y*K.s[1]+z*K.s[2])/w,w]}
if(typeof module!=='undefined')module.exports={camera:camera,asse:asse,profondita:profondita,BUCO:BUCO,TE:TE,FONDO:FONDO};
