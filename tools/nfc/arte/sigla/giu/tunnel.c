// Il tunnel di Nane: terra, radici, sassi, lui che scava davanti con la lampada, zolle che volano. Raymarching, luce col corpo che fa ombra, polvere nell'aria.
// ./tunnel tappe.txt CARTELLA campioni [riduci] [da a]
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
#define F static inline float
#define FV static inline V
FV v(float x,float y,float z){V r={x,y,z};return r;} FV ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} FV su(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} FV mu(V a,float k){return v(a.x*k,a.y*k,a.z*k);} F dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} F ln(V a){return sqrtf(dt(a,a));} FV nm(V a){return mu(a,1.f/(ln(a)+1e-9f));} FV cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} FV mm(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
F cl(float x,float a,float b){return x<a?a:x>b?b:x;} F mx(float a,float b,float u){return a+(b-a)*u;} FV mv(V a,V b,float u){return ad(mu(a,1-u),mu(b,u));} F ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline unsigned hi(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
F h1(int x,int y,int z){return (hi(x,y,z)&0xffffff)/16777216.f;}
F no(V p){float fx=floorf(p.x),fy=floorf(p.y),fz=floorf(p.z);int x=fx,y=fy,z=fz;float u=p.x-fx,w=p.y-fy,q=p.z-fz;u=u*u*(3-2*u);w=w*w*(3-2*w);q=q*q*(3-2*q);
  return mx(mx(mx(h1(x,y,z),h1(x+1,y,z),u),mx(h1(x,y+1,z),h1(x+1,y+1,z),u),w),mx(mx(h1(x,y,z+1),h1(x+1,y,z+1),u),mx(h1(x,y+1,z+1),h1(x+1,y+1,z+1),u),w),q);}
F fb(V p,int n){float a=.5f,s=0;for(int i=0;i<n;i++){s+=a*(no(p)-.5f);p=mu(p,2.03f);p.x+=7.1f;a*=.5f;}return s;}
#define HX 3.905f
#define HZ 8.654f
#define HR .62f
static inline void asse(float d,float*x,float*z){if(d<0)d=0;float k=d*d/(d*d+3.2f);*x=HX+k*(.62f*sinf(d*.62f)+.25f*sinf(d*1.37f));*z=HZ+k*(.70f*sinf(d*.5f+.6f)-.25f);}
typedef struct{float t;V p,d,s,a;float f,py,n;}K;
typedef struct{V c,ta,u,w;float t,dep;float fronte;V luce;float forza,crepe;}N; // stato di Nane e della luce in un istante
static void stato(N*q,const K*k){q->t=k->t;q->dep=k->n;float x,z,x2,z2;asse(k->n,&x,&z);asse(k->n+.4f,&x2,&z2);q->c=v(x+.05f*sinf(k->t*11),-k->n,z+.04f*sinf(k->t*13+1));q->ta=nm(v(x2-x+.10f*cosf(k->t*11),-.4f,z2-z));q->u=nm(cr(q->ta,v(0,0,1)));q->w=cr(q->ta,q->u);q->fronte=k->n+.98f;
  float r=.10f*sinf(k->t*14);V u=ad(mu(q->u,cosf(r)),mu(q->w,sinf(r)));q->w=cr(q->ta,u);q->u=u;q->luce=ad(q->c,ad(mu(q->ta,.74f),mu(q->w,.12f)));q->crepe=ss(7.05f,7.62f,k->t);q->forza=1.f+.15f*sinf(k->t*31)+2.2f*q->crepe;}
F elli(V p,float a,float b,float c){float k0=sqrtf(p.x*p.x/(a*a)+p.y*p.y/(b*b)+p.z*p.z/(c*c)),k1=sqrtf(p.x*p.x/(a*a*a*a)+p.y*p.y/(b*b*b*b)+p.z*p.z/(c*c*c*c));return k0*(k0-1)/(k1+1e-6f);}
F caps(V p,V a,V b,float r){V pa=su(p,a),ba=su(b,a);float h=cl(dt(pa,ba)/dt(ba,ba),0,1);return ln(su(pa,mu(ba,h)))-r;}
F smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return mx(b,a,h)-k*h*(1-h);}
// corpo: x = avanti nel tunnel, y e z di lato
static float corpo(V p,const N*q,int*mat){V r=su(p,q->c);V l=v(dt(r,q->ta),dt(r,q->u),dt(r,q->w));float far=sqrtf(l.y*l.y+l.z*l.z)-.50f,lx=fabsf(l.x+.1f)-1.15f;if(far>.25f||lx>.3f){*mat=1;return fmaxf(fmaxf(far,lx),.12f);}
  float T=q->t,d=1e9f;int m=1;
  float busto=elli(su(l,v(.36f,0,.02f)),.44f,.27f,.25f),pieghe=.012f*sinf(l.x*34+3*l.z*9)*ss(.5f,-.1f,l.x);busto+=pieghe;
  float orlo=elli(su(l,v(.02f,0,.0f)),.16f,.285f,.265f);busto=smin(busto,orlo,.08f);
  float fianchi=elli(su(l,v(-.10f,0,0)),.20f,.235f,.22f);
  for(int s=-1;s<2;s+=2){float ki=sinf(T*15+s*1.4f),zx=-.36f-.13f*ki;V an=v(-.14f,s*.13f,-.05f),gi=v(-.26f-.05f*ki,s*.20f,-.10f),pi=v(zx-.06f,s*.17f,-.07f+.05f*ki);float g=fminf(caps(l,an,gi,.098f),caps(l,gi,pi,.078f));fianchi=smin(fianchi,g,.05f);
    V b=su(l,pi);float cr_=cosf(s*.5f),sr_=sinf(s*.5f);b=v(b.x,b.y*cr_+b.z*sr_,-b.y*sr_+b.z*cr_);float gam=caps(l,gi,pi,.088f);gam=fminf(gam,fabsf(caps(l,ad(gi,mu(su(pi,gi),.12f)),ad(gi,mu(su(pi,gi),.22f)),.094f))-.008f);float st=smin(gam,elli(su(b,v(-.05f,0,.075f)),.075f,.080f,.15f),.05f);
    V u=su(b,v(-.125f,0,.055f));float so=fmaxf(sqrtf(u.y*u.y*2.9f+u.z*u.z*.86f)-.150f+.022f*(fabsf(u.z+.03f)<.03f),fabsf(u.x)-.026f);so=fmaxf(so,-(fabsf(u.x+.034f)-.020f>0?1.f:fmaxf(fmaxf(0,.012f-fabsf(fmodf(u.z+1.f,.052f)-.026f))-.004f,(fabsf(u.y)<.011f?.006f:-.01f))));if(st<d){d=st;m=3;}if(so*.8f<d){d=so*.8f;m=5;}
    float ph=sinf(T*17+s*1.57f);V sp=v(.52f,s*.20f,.02f),go=v(.60f+.10f*ph,s*(.40f-.03f*ph),.02f+.10f*ph),ma=v(.84f+.10f*ph,s*(.27f+.06f*ph),.04f);float br=smin(caps(l,sp,go,.088f),caps(l,go,ma,.074f),.03f)+.006f*sinf(l.x*60);if(br<d){d=br;m=1;}float ma_=elli(su(l,ma),.09f,.075f,.06f);if(ma_<d){d=ma_;m=6;}}
  if(fianchi<d){d=fianchi;m=2;} if(busto<d){d=busto;m=1;}
  float s=cl((-.24f-l.x)/.80f,0,1),yy=.17f*s*sinf(T*8.5f-s*3.2f),zz=.06f+.16f*s+.10f*s*sinf(T*6-s*2),tail=sqrtf((l.y-yy)*(l.y-yy)+(l.z-zz)*(l.z-zz)+(l.x<-1.04f?(l.x+1.04f)*(l.x+1.04f):l.x>-.24f?(l.x+.24f)*(l.x+.24f):0))-(.062f*(1-.78f*s)+.003f*sinf(l.x*90));tail*=.8f;if(tail<d){d=tail;m=4;}
  *mat=m;return d;}
static const float RT[9][6]={{.3f,.5f,.9f,.10f,.042f,5.5f},{1.4f,.6f,.7f,-.14f,.030f,4.2f},{2.5f,.4f,1.1f,.08f,.050f,6.5f},{3.3f,.7f,.8f,-.06f,.026f,3.4f},{4.2f,.5f,1.f,.12f,.036f,5.f},{5.2f,.6f,.6f,-.10f,.045f,7.2f},{5.9f,.4f,1.3f,.05f,.022f,3.f},{.9f,.8f,1.7f,.2f,.014f,3.8f},{3.8f,.9f,1.5f,-.2f,.013f,4.6f}};
// parete: distanza e materiale (10 terra, 11 sasso, 12 radice, 13 terra davanti)
static float parete(V p,const N*q,int fine,int*mat){float d=-p.y,ax,az;asse(d,&ax,&az);float x=p.x-ax,z=p.z-az,ro=sqrtf(x*x+z*z),R=HR*(1+.10f*ss(1.2f,0,d));if(ro<R-.30f&&q->fronte-d>.35f){*mat=10;return fminf(R-.24f-ro,q->fronte-d-.25f)*.85f;}
  float th=atan2f(z,x);R+=.028f*sinf(th*3+d*1.3f)+.02f*sinf(th*2-d*2.1f);
  float disp=fb(v(p.x*4.2f,p.y*4.2f,p.z*4.2f),fine?5:3)*.17f,solco=fabsf(sinf(th*5.5f+d*4.2f+3*no(v(p.x*2,p.y*2,p.z*2))));disp+=.030f*(1-solco*solco)-.012f;
  float e=(R-ro)+disp;int m=10;
  // sassi incastonati
  float cs=.30f,gu=th*HR/cs,gv=d/cs;int iu=floorf(gu),iv=floorf(gv);float sa=2.f;int giro=(int)roundf(6.2832f*HR/cs);
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){int cu=iu+a,cv=iv+b,ku=((cu%giro)+giro)%giro;float pr=h1(ku,cv,7),den=mx(.18f,.62f,ss(4.6f,6.2f,d))*(1-.5f*ss(8.2f,9.2f,d));if(pr>den)continue;float ou=(cu+.2f+.6f*h1(ku,cv,1)-gu)*cs,ov=(cv+.2f+.6f*h1(ku,cv,2)-gv)*cs,rr=mx(.045f,.13f,h1(ku,cv,3)*h1(ku,cv,4)*1.4f),ar=ro-(R+.02f+rr*.25f);float an=h1(ku,cv,5)*3.14f,c=cosf(an),s=sinf(an),uu=(ou*c+ov*s)/1.35f,vv=-ou*s+ov*c;float q2=sqrtf(uu*uu+vv*vv+ar*ar)-rr;if(fine)q2+=.012f*(no(v(p.x*22,p.y*22,p.z*22))-.5f);if(q2<sa)sa=q2;}
  if(sa<e+.0f){m=11;}e=smin(e,sa,.02f);
  for(int k=0;k<9;k++){if(d>RT[k][5]||d<-.02f)continue;float u=d/RT[k][5],tk=RT[k][4]*(1.15f-u)*(1+.15f*sinf(d*17+k)),tq=RT[k][0]+RT[k][1]*sinf(d*RT[k][2]+k*2)+RT[k][3]*d+.10f*sinf(d*4.3f+k),da=th-tq;da-=6.2832f*roundf(da/6.2832f);float rk=R-.012f-.055f*fabsf(sinf(d*1.9f+k*1.7f))-tk*.4f,dd=sqrtf((ro-rk)*(ro-rk)+da*da*rk*rk)*.8f-tk;if(dd<e){e=smin(e,dd,.012f);m=12;}else e=smin(e,dd,.012f);}
  float pl=q->fronte-d+.16f*fb(v(p.x*3.1f,p.y*3.1f+q->t*.0f,p.z*3.1f),fine?5:3)*1.6f+.10f*(ro*ro);if(pl<e){e=smin(e,pl,.05f);m=13;}
  *mat=m;return e*.72f;}
static float scena(V p,const N*q,int fine,int*mat){int a,b;float d=parete(p,q,fine,&a),e=corpo(p,q,&b);if(e<d){*mat=b;return e;}*mat=a;return d;}
static float ombra(V p,V l,const N*q){V d=su(l,p);float L=ln(d);d=mu(d,1/L);float t=.03f,r=1;int m;for(int i=0;i<11&&t<L-.05f;i++){float h=corpo(ad(p,mu(d,t)),q,&m);r=fminf(r,9*h/t);if(r<.01f)return 0;t+=cl(h,.035f,.30f);}return cl(r,0,1);}
static V colore(V p,int m,const N*q,V n){float d=-p.y,g=no(mu(p,9)),g2=no(mu(p,31));V c;
  if(m==11){V a=v(.34f,.33f,.32f),b=v(.52f,.46f,.38f);c=mv(a,b,no(mu(p,3.3f)));if(d>8.2f)c=v(.42f,.18f,.11f);return mu(c,.65f+.5f*g2);}
  if(m==12)return mu(mv(v(.40f,.27f,.15f),v(.24f,.15f,.08f),g),.7f+.6f*no(v(p.x*60,p.y*8,p.z*60)));
  if(m==1){return mu(v(1.05f,.60f,.05f),.75f+.35f*g);} if(m==2||m==3){float a=no(v(p.x*38+3,(p.y+q->dep)*38,p.z*38));V o=mu(v(.20f,.19f,.075f),.8f+.4f*g);return a>.80f?v(.17f,.12f,.065f):o;} if(m==5)return mu(v(.36f,.23f,.13f),.7f+.6f*g2); if(m==6)return mu(v(.36f,.19f,.09f),.7f+.6f*no(v(p.x*50,p.y*12,p.z*50))); if(m==4)return mu(v(.50f,.25f,.15f),.8f+.4f*sinf(dt(su(p,q->c),q->ta)*90)*.5f);
  float w=d+.55f*(no(mu(p,1.7f))-.5f)+.15f*(g-.5f);V h=v(.085f,.052f,.032f),b=v(.21f,.125f,.068f),o=v(.42f,.25f,.105f),k=v(.21f,.215f,.225f),r=v(.30f,.125f,.075f);
  c=mv(h,b,ss(.35f,1.1f,w));c=mv(c,o,ss(2.7f,3.15f,w));c=mv(c,b,.8f*ss(4.0f,4.12f,w)*ss(4.55f,4.4f,w));c=mv(c,k,ss(5.3f,5.6f,w));c=mv(c,r,ss(7.9f,8.4f,w));return mu(c,.55f+.55f*g+.35f*g2);}
typedef struct{V c;float r;int k;}Z;
static int zolle(Z*z,const N*q,const K*k){int n=0;for(int i=0;i<64;i++){float per=.55f+.5f*h1(i,1,1),fa=h1(i,2,2),x=q->t/per+fa,gi=floorf(x),u=x-gi;int g=gi;float an=h1(i,g,3)*6.283f,ra=.16f+.30f*h1(i,g,4),dep=q->dep+.55f-u*2.9f;if(dep<.05f&&q->t>5.18f)continue;float ax,az;asse(dep,&ax,&az);float r=ra*(.5f+.9f*u);if(r>.52f)continue;z[n].c=v(ax+r*cosf(an),-dep,az+r*sinf(an));z[n].r=.008f+.040f*powf(h1(i,g,5),3.f);z[n].k=i;n++;}(void)k;return n;}
static V luceDi(V p,V n,V vd,V alb,float sp,const N*q,const K*k,float ao,int corpo_){V o=v(0,0,0);
  {V l=su(q->luce,p);float L=ln(l);l=mu(l,1/L);float nl=dt(n,l);float w=cl(nl,0,1);if(w>0||sp>0){float sh=ombra(ad(p,mu(n,.02f)),q->luce,q);float at=q->forza*1.15f/(.10f+L*L);V c=mv(v(1.f,.66f,.30f),v(1.f,.50f,.20f),q->crepe);V h=nm(su(l,vd));o=ad(o,mm(ad(mu(alb,w),mu(v(1,1,1),sp*powf(cl(dt(n,h),0,1),28))),mu(c,at*sh)));}}
  {V c0=ad(k->p,mu(k->s,.12f));V l=su(c0,p);float L=ln(l);l=mu(l,1/L);float w=.25f+.75f*cl(dt(n,l),0,1),at=(k->p.y>0?.0f:.50f*ss(5.0f,5.7f,q->t))/(.30f+L*L*.85f);o=ad(o,mu(mm(alb,v(.80f,.66f,.62f)),w*at*(corpo_?1.35f:1.f)));}
  {float d=-p.y,g=expf(-fmaxf(d,0)*1.05f);V l=nm(v(.15f,1,.35f));float w=.35f+.65f*cl(dt(n,l),0,1);o=ad(o,mu(mm(alb,v(1.25f,.95f,1.15f)),w*g*.85f));}
  o=ad(o,mu(alb,.012f));return mu(o,ao);}
static V raggio(V ro,V rd,const N*q,const K*k,int px,int py,int sj,float*al){float t0=.01f;*al=1;if(ro.y>0){if(rd.y>=-1e-4f){*al=0;return v(0,0,0);}t0=-ro.y/rd.y;V h=ad(ro,mu(rd,t0));float rr=hypotf(h.x-HX,h.z-HZ);if(rr>HR*1.25f){*al=0;return v(0,0,0);}t0+=.001f;}
  float t=t0,T=12;int m=0,hit=0;for(int i=0;i<110;i++){V p=ad(ro,mu(rd,t));float d=scena(p,q,0,&m);if(d<.0016f*t+.0008f){hit=1;break;}t+=d;if(t>T)break;if(i==109)hit=1;}
  V col=v(0,0,0);Z z[64];int nz=zolle(z,q,k),iz=-1;float tz=t;V nzv={0,0,0};for(int i=0;i<nz;i++){V oc=su(ro,z[i].c);float b=dt(oc,rd),c=dt(oc,oc)-z[i].r*z[i].r*1.3f,D=b*b-c;if(D<0)continue;float x=-b-sqrtf(D);if(x<.05f||x>=tz)continue;float R0=z[i].r;int ok=0;V nn={0,0,0};float sg=i*3.1f,ro_=q->t*(3+i%5);for(int g=0;g<7;g++){V o=mu(su(ad(ro,mu(rd,x)),z[i].c),1/R0);float C=cosf(ro_),Sn=sinf(ro_);V w=v(o.x*C-o.y*Sn+sg,o.x*Sn+o.y*C,o.z);float e=ln(o)-(.70f+.36f*no(mu(w,1.5f))+.14f*no(mu(w,4.f)));nn=o;if(e<.02f){ok=1;break;}x+=e*R0*.8f;if(ln(o)>1.35f&&dt(o,rd)>0)break;}if(!ok||x>=tz)continue;V p=ad(ro,mu(rd,x));nn=nm(nn);tz=x;iz=i;nzv=nm(ad(nn,mu(v(no(mu(su(p,z[i].c),2.6f/R0))-.5f,no(mu(su(p,z[i].c),2.9f/R0))-.5f,no(mu(su(p,z[i].c),3.3f/R0))-.5f),.75f)));}
  if(iz>=0){V p=ad(ro,mu(rd,tz));V a=mu(mv(colore(p,10,q,nzv),v(.19f,.11f,.065f),.55f),.55f+.5f*no(mu(su(p,z[iz].c),7.f/z[iz].r)));col=luceDi(p,nzv,rd,a,.02f,q,k,1,0);t=tz;}
  else if(hit){V p=ad(ro,mu(rd,t));int mm_;float e=.0022f+.0012f*t,d0=scena(p,q,1,&mm_);V n=nm(v(scena(ad(p,v(e,0,0)),q,1,&mm_)-d0,scena(ad(p,v(0,e,0)),q,1,&mm_)-d0,scena(ad(p,v(0,0,e)),q,1,&mm_)-d0));float ao=0,w=1;for(int i=1;i<5;i++){float h=.035f*i;ao+=w*fmaxf(0,h-scena(ad(p,mu(n,h)),q,0,&mm_)/.72f);w*=.7f;}ao=cl(1-5.f*ao,.12f,1);
    if(m>=10){float g=.35f;V bu=v(no(mu(p,70))-.5f,no(mu(p,73))-.5f,no(mu(p,77))-.5f);n=nm(ad(n,mu(bu,g)));}
    V a=colore(p,m,q,n);float d=-p.y,ba=ss(5.2f,6.2f,d)*(1-ss(8,8.6f,d)),sp=m==1?.55f:(m==3||m==2)?.45f:m==4?.18f:m==11?.10f+.35f*ba:.02f+.30f*ba;col=luceDi(p,n,rd,a,sp,q,k,ao,m<10);
    if(m<=4){float ri=powf(1-fabsf(dt(n,rd)),3);col=ad(col,mu(m==1?v(1.f,.55f,.12f):v(.8f,.6f,.3f),ri*.16f*q->forza*(m==1?1.f:.6f)));}
    if(m==13&&q->crepe>0){float cc=fabsf(fb(mu(p,2.6f),4)),g=expf(-cc*cc*mx(9000,260,q->crepe));V w2=mv(v(1.f,.62f,.25f),v(1.f,.86f,.6f),q->crepe);col=ad(col,mu(w2,g*q->crepe*6.f));}}
  // polvere illuminata
  float L=fminf(t,6),st=L/5,jj=h1(px,py,sj+11);V in=v(0,0,0);for(int i=0;i<5;i++){V p=ad(ro,mu(rd,t0+(i+jj)*(L-t0)/5));if(p.y>0)continue;float D=ln(su(q->luce,p)),sh=ombra(p,q->luce,q),de=.055f*(.5f+1.2f*no(ad(mu(p,2.2f),v(0,q->t*.7f,0))));in=ad(in,mu(v(1.f,.62f,.28f),st*de*q->forza*sh*1.5f/(.10f+D*D)));in=ad(in,mu(v(.9f,.7f,.95f),st*.014f*expf(p.y*1.3f)));}
  float nb=expf(-.10f*fmaxf(0,t-t0));return ad(mu(col,nb),in);}
static K*ks;static int da,a_,S,spp,W,H;static float rid;static float*im;static int riga;static pthread_mutex_t mu_=PTHREAD_MUTEX_INITIALIZER;static int fot;
static void*lavora(void*x){N st[8];for(int s=0;s<S;s++)stato(&st[s],&ks[(fot-da)*S+s]);for(;;){pthread_mutex_lock(&mu_);int y=riga++;pthread_mutex_unlock(&mu_);if(y>=H)break;for(int i=0;i<W;i++){V c=v(0,0,0);float al=0;for(int j=0;j<spp;j++){int s=spp==1?3:(j*S/spp+(int)(h1(i,y,j)*S/spp))%S;const K*k=&ks[(fot-da)*S+s];float ox=(j+.5f)/spp,oy=fmodf(j*.618034f+.31f,1.f);float X=(i+ox)*rid-640,Y=k->py-(y+oy)*rid;V rd=nm(ad(mu(k->a,k->f),ad(mu(k->d,X),mu(k->s,Y))));float A;V r=raggio(k->p,rd,&st[s],k,i,y,j,&A);float M=fmaxf(r.x,fmaxf(r.y,r.z));if(M>8)r=mu(r,8/M);c=ad(c,mu(r,1.f/(1+0*M)));al+=A;}float*o=im+(y*W+i)*4;o[0]=c.x/spp;o[1]=c.y/spp;o[2]=c.z/spp;o[3]=al/spp;}}return 0;}
F tm(float x){x*=1.25f;x=x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f);return powf(cl(x,0,1),1/2.2f);}
int main(int n,char**v_){FILE*f=fopen(v_[1],"r");if(fscanf(f,"%d %d %d",&da,&a_,&S)!=3)return 1;int T=(a_-da+1)*S;ks=malloc(T*sizeof(K));for(int i=0;i<T;i++){K*k=ks+i;if(fscanf(f,"%f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f",&k->t,&k->p.x,&k->p.y,&k->p.z,&k->d.x,&k->d.y,&k->d.z,&k->s.x,&k->s.y,&k->s.z,&k->a.x,&k->a.y,&k->a.z,&k->f,&k->py,&k->n)!=16)return 2;}
  spp=atoi(v_[3]);rid=n>4?atof(v_[4]):1;int d0=n>6?atoi(v_[5]):da,d1=n>6?atoi(v_[6]):a_,passo=n>7?atoi(v_[7]):1;W=(int)(1280/rid+.5f)&~3;H=(int)(650/rid+.5f)&~3;im=malloc(W*H*16);unsigned char*b=malloc(W*H*3);
  for(fot=d0;fot<=d1;fot+=passo){riga=0;pthread_t h[2];for(int i=0;i<2;i++)pthread_create(&h[i],0,lavora,0);for(int i=0;i<2;i++)pthread_join(h[i],0);
    // alone delle luci forti: sfocatura larga a quarto di misura
    int w=W/4,q=H/4;float*g=calloc(w*q*3,4),*g2=calloc(w*q*3,4);for(int y=0;y<q;y++)for(int x=0;x<w;x++)for(int c=0;c<3;c++){float s=0;for(int j=0;j<4;j++)for(int i=0;i<4;i++)s+=im[((y*4+j)*W+x*4+i)*4+c];s/=16;g[(y*w+x)*3+c]=fmaxf(0,s-.55f);}
    int ra=26/rid+1;for(int k=0;k<3;k++){for(int y=0;y<q;y++)for(int c=0;c<3;c++){float s=0;for(int x=-ra;x<w;x++){if(x+ra<w)s+=g[(y*w+x+ra)*3+c];if(x-ra-1>=0)s-=g[(y*w+x-ra-1)*3+c];if(x>=0)g2[(y*w+x)*3+c]=s/(2*ra+1);}}for(int x=0;x<w;x++)for(int c=0;c<3;c++){float s=0;for(int y=-ra;y<q;y++){if(y+ra<q)s+=g2[((y+ra)*w+x)*3+c];if(y-ra-1>=0)s-=g2[((y-ra-1)*w+x)*3+c];if(y>=0)g[(y*w+x)*3+c]=s/(2*ra+1);}}}
    for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int c=0;c<3;c++){float fx=cl((x+.5f)/4-.5f,0,w-1.01f),fy=cl((y+.5f)/4-.5f,0,q-1.01f);int ix=fx,iy=fy;fx-=ix;fy-=iy;float B=mx(mx(g[(iy*w+ix)*3+c],g[(iy*w+ix+1)*3+c],fx),mx(g[((iy+1)*w+ix)*3+c],g[((iy+1)*w+ix+1)*3+c],fx),fy);b[(y*W+x)*3+c]=tm(im[(y*W+x)*4+c]+.75f*B)*255.f+.5f;}
    free(g);free(g2);char nf[300];sprintf(nf,"%s/%03d.ppm",v_[2],fot);FILE*o=fopen(nf,"wb");fprintf(o,"P6\n%d %d\n255\n",W,H);fwrite(b,1,W*H*3,o);fclose(o);fprintf(stderr,"%d ",fot);}return 0;}
