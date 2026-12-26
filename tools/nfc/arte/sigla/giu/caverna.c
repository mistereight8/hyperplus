// La caverna: soffitto con radici, pareti piene di nicchie accese (le arene vere, con le lotte), terrazze col pubblico, lampadine. La camera esce dal buco, segue Nane e s'infila nella nicchia centrale.
// ./caverna CARTELLA campioni riduci da a passo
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
// ---- nicchie: centro, angolo di giro, mezza larghezza, mezza altezza
typedef struct{V c,dx,dz;float w,h;int tex,nf;float sf;V lu;}NI;
#define NN 17
static NI ni[NN];static unsigned char*tn[NN];static int tw[NN],th[NN];
#define RM 15.f
static void nicchia(int i,float gradi,float y,float w,int tex){float a=gradi*3.14159265f/180;ni[i].c=v(RM*sinf(a),y,RM*cosf(a));ni[i].dz=v(sinf(a),0,cosf(a));ni[i].dx=v(cosf(a),0,-sinf(a));ni[i].w=w;ni[i].h=w*203.f/400.f;ni[i].tex=tex;}
static V tex(int i,float u,float w,int f){int W=tw[i],H=th[i];f=f<0?0:f>=ni[i].nf?ni[i].nf-1:f;unsigned char*b=tn[i]+(size_t)f*W*H*3;float x=cl(u*W-.5f,0,W-1.01f),y=cl(w*H-.5f,0,H-1.01f);int ix=x,iy=y;x-=ix;y-=iy;float r[3];for(int c=0;c<3;c++){float p=mx(mx(b[(iy*W+ix)*3+c],b[(iy*W+ix+1)*3+c],x),mx(b[((iy+1)*W+ix)*3+c],b[((iy+1)*W+ix+1)*3+c],x),y)/255.f;r[c]=powf(p,2.2f);}return v(r[0],r[1],r[2]);}
// ---- pubblico
typedef struct{V b;float h;int s;V dx,n;float fase,am;V lu;int inv;}PE;static PE pe[900];static int np;static unsigned char*spr;static int nspr;
#define SW 260
#define SH 300
static unsigned char*cade;
// ---- lampadine
typedef struct{V p;V c;float r;}LA;static LA la[400];static int nl;
// distanza della roccia
static float roccia(V p,int fine){float ro=sqrtf(p.x*p.x+p.z*p.z),y=p.y;float R=RM+1.1f-.035f*(y-1)*(y-1)+0.f;R=R-(p.z<0?0:0);
  float o=fine?fb(mu(p,.55f),5):fb(mu(p,.55f),3);float d=(R-ro)+o*2.3f; // parete
  float th=atan2f(p.x,p.z);
  float so=9.6f-y-.028f*(-ro*ro*.0f+0)+o*2.6f-3.6f*powf(cl(no(v(p.x*.8f+3,0,p.z*.8f)),0,1),4.f)*ss(3.0f,6.f,sqrtf((p.x-.4f)*(p.x-.4f)+(p.z-1.f)*(p.z-1.f)));so=so*.8f;
  float bu=sqrtf((p.x-.4f)*(p.x-.4f)+(p.z+1.6f)*(p.z+1.6f))-1.05f;so=fmaxf(so,-(bu+o*.5f)*.8f>0?-1e3f:so);if(bu+o*.6f<0)so=fmaxf(so,.05f-(bu+o*.6f))*1.f; // buco nel soffitto
  float pa=y+6.5f+o*.7f;
  d=fminf(d,fminf(so,pa));
  // terrazze sotto ogni fila di nicchie
  for(int k=0;k<3;k++){float yy=k==0?-3.62f:k==1?.10f:4.05f,sp=k==1?2.6f:1.9f;float tx=fmaxf(R-sp-ro+o*.9f+.35f*sinf(th*7+k),fabsf(y-(yy-.35f))-.35f+o*.22f);d=fminf(d,tx);}
  // nicchie scavate
  float ci=1e9f;for(int i=0;i<NN;i++){V q=su(p,ni[i].c);float X=dt(q,ni[i].dx),Z=dt(q,ni[i].dz),Y=q.y;if(fabsf(X)>ni[i].w+1.2f||fabsf(Y)>ni[i].h+1.6f||fabsf(Z)>3.5f)continue;float w=ni[i].w*.97f,h=ni[i].h*.97f;float ax=fabsf(X)-w,ay=(Y>0?Y-h*(i?1.f-.20f*X*X/(w*w):1.f):-Y-h);float bx=fmaxf(ax,ay);float bb=fmaxf(bx+(fine?.10f:.0f)*fb(mu(p,1.9f),3)*(i?1.6f:.8f),fabsf(Z+.6f)-1.75f);ci=fminf(ci,bb);}
  if(ci<1e8f){float k=.10f,h=cl(.5f-.5f*(-ci-(-d))/k,0,1);(void)h;d=fmaxf(d,-ci);}
  return d*.62f;}
static float radice(V p){float d=1e9f;if(p.y<3.5f)return p.y<2?2.f:1.f;for(int i=0;i<16;i++){float a=h1(i,3,3)*6.283f,r=1.4f+9.f*h1(i,4,3),L=1.6f+4.2f*h1(i,5,3);float s=cl((10.2f-p.y)/L,0,1);float x=r*sinf(a)+.45f*sinf(p.y*1.3f+i)*s+.18f*sinf(p.y*3.1f+i*2),z=r*cosf(a)*.9f+1.5f+.45f*cosf(p.y*1.1f+i*3)*s;float q=sqrtf((p.x-x)*(p.x-x)+(p.z-z)*(p.z-z))-(.02f+.15f*(.4f+h1(i,6,3))*(1-s));if(p.y<10.2f-L)q=sqrtf(q*q+(10.2f-L-p.y)*(10.2f-L-p.y));d=fminf(d,q);}return d*.7f;}
typedef struct{V p,d,s,a;float f,py;float t;V nane;float gira,forza;}K;
static V bez(const float*T,const V*P,int n,float t){int i=0;while(i<n-2&&t>T[i+1])i++;V a=P[i?i-1:0],b=P[i],c=P[i+1],d=P[i+2<n?i+2:n-1];float Ta=T[i?i-1:0],Tb=T[i],Tc=T[i+1],Td=T[i+2<n?i+2:n-1],h=Tc-Tb,u=cl((t-Tb)/h,0,1);V m0=i?mu(su(c,a),h/(Tc-Ta)):mu(su(c,b),1.f),m1=i+2<n?mu(su(d,b),h/(Td-Tb)):v(0,0,0);float u2=u*u,u3=u2*u;return ad(ad(mu(b,2*u3-3*u2+1),mu(m0,u3-2*u2+u)),ad(mu(c,-2*u3+3*u2),mu(m1,u3-u2)));}
static float D0,YC;
static void camera(K*k,float t){k->t=t; // Nane: dal buco alla nicchia centrale
  static const float T[]={7.64f,8.10f,8.62f,9.12f,9.52f,9.80f};float fz=RM-.0f;V P[]={v(.3f,8.9f,-3.4f),v(.35f,7.0f,-3.0f),v(.15f,4.9f,.9f),v(-.05f,2.75f,6.7f),v(0,YC+.12f,fz-D0-1.55f),v(0,YC,fz-D0)};
  static const V M[]={{.2f,4.6f,2.5f},{.2f,3.6f,7.f},{0,2.3f,11.f},{0,1.75f,15.f},{0,1.9f,15.f},{0,1.9f,15.f}};V m[6];memcpy(m,M,sizeof M);m[4].y=m[5].y=YC;k->p=bez(T,P,6,t);V mi=bez(T,m,6,t);
  k->a=nm(su(mi,k->p));float ro=.42f*(1-ss(7.6f,8.7f,t))*1.f+.05f*sinf(t*2.5f)*(1-ss(8.9f,9.5f,t));V de=nm(cr(v(0,1,0),k->a)),su_=cr(k->a,de);float c=cosf(ro),s=sinf(ro);k->d=ad(mu(de,c),mu(su_,s));k->s=ad(mu(su_,c),mu(de,-s));k->f=mx(560,700,ss(8.3f,9.6f,t));k->py=325;
  float q=t<9.02f?0:expf(-(t-9.02f)*9)*.09f;k->p.y+=q*sinf(t*70);
  float u=cl((t-7.70f)/(9.0417f-.42f-7.70f),0,1.4f);k->nane=ad(mv(v(.35f,8.0f,.6f),v(-1.16f,3.9f,RM+.05f),u*u*.45f+u*.55f),v(0,1.6f*u*(1-u)-0.f*u,0));k->gira=5.6f*(1-cl(u,0,1));k->forza=t;}
static V luce(V p,V n,V alb,const K*k,float ao){V o=v(0,0,0);
  for(int i=0;i<NN;i++){V l=su(ad(ni[i].c,mu(ni[i].dz,-1.0f)),p);float L2=dt(l,l);if(L2>90)continue;float L=sqrtf(L2);l=mu(l,1/L);float w=.25f+.75f*cl(dt(n,l),0,1);o=ad(o,mu(mm(alb,ni[i].lu),w*w*2.1f*ni[i].w/(.8f+L2)));}
  for(int i=0;i<nl;i+=3){V l=su(la[i].p,p);float L2=dt(l,l);if(L2>14)continue;l=mu(l,1/sqrtf(L2));o=ad(o,mu(mm(alb,la[i].c),(.3f+.7f*cl(dt(n,l),0,1))*.42f/(.12f+L2)));}
  {V l=nm(v(.1f,1,-.3f));float x=p.x-.35f,z=p.z+1.2f-(8-p.y)*.25f,q=expf(-(x*x+z*z)*.35f);o=ad(o,mu(mm(alb,v(.9f,.75f,1.05f)),q*1.1f*cl(dt(n,l),0,1)+.012f));}
  o=ad(o,mu(mm(alb,v(.22f,.13f,.42f)),.085f+.06f*n.y));return mu(o,ao);}
typedef struct{V c;float r;}Z;
static V raggio(V ro,V rd,const K*k,int px,int py,int sj){float T=34,t=.05f;int m=0;float ft=(k->t*24-184);
  for(int i=0;i<120;i++){V p=ad(ro,mu(rd,t));float d=roccia(p,0),r=radice(p);if(r<d)d=r;if(d<.0014f*t+.001f){m=r<=d?2:1;break;}t+=d;if(t>T)break;if(i==119)m=1;}
  float tb=t;V col=v(0,0,0);int vin=-1;float U=0,W_=0;
  // schermi delle nicchie, un metro dentro
  for(int i=0;i<NN;i++){float dn=dt(rd,ni[i].dz);if(dn<.02f)continue;float x=dt(su(ni[i].c,ro),ni[i].dz)/dn;if(x<.01f||x>tb+(1.6f))continue;V p=su(ad(ro,mu(rd,x)),ni[i].c);float X=dt(p,ni[i].dx),Y=p.y;if(fabsf(X)>ni[i].w||fabsf(Y)>ni[i].h)continue;V pp=ad(ro,mu(rd,x));if(x>tb-.01f&&roccia(pp,0)<0)continue;if(x<tb){tb=x;vin=i;U=.5f+X/ni[i].w*.5f;W_=.5f-Y/ni[i].h*.5f;}}
  // pubblico e Nane
  int vp=-1;V cp=v(0,0,0);
  for(int i=0;i<np;i++){PE*q=pe+i;float jy=q->am*fabsf(sinf((k->t-.41f)*6.912f+q->fase));float dn=dt(rd,q->n);if(fabsf(dn)<.02f)continue;V b=v(q->b.x,q->b.y+jy,q->b.z);float x=dt(su(b,ro),q->n)/dn;if(x<.05f||x>tb)continue;V p=su(ad(ro,mu(rd,x)),b);float w=q->h*SW/SH,X=dt(p,q->dx)/w+.5f,Y=1-p.y/q->h;if(X<0||X>=1||Y<0||Y>=1)continue;if(q->inv)X=.9999f-X;unsigned char*a=spr+(size_t)q->s*SW*SH*4+(((int)(Y*SH))*SW+(int)(X*SW))*4;if(a[3]<128)continue;tb=x;vp=i;cp=v(powf(a[0]/255.f,2.2f),powf(a[1]/255.f,2.2f),powf(a[2]/255.f,2.2f));}
  int nv=0;{V n=k->a;float dn=dt(rd,n),x=dt(su(k->nane,ro),n)/dn;if(k->t<9.0417f-.36f&&x>.05f&&x<tb){V p=su(ad(ro,mu(rd,x)),k->nane);float X=dt(p,k->d),Y=dt(p,k->s),c=cosf(k->gira),s=sinf(k->gira),h=2.75f;float a=(X*c-Y*s)/h+.5f,b=.5f-(X*s+Y*c)/h;if(a>=0&&a<1&&b>=0&&b<1){unsigned char*q=cade+((int)(b*700)*700+(int)(a*700))*4;if(q[3]>127){tb=x;nv=1;vp=-1;cp=v(powf(q[0]/255.f,2.2f),powf(q[1]/255.f,2.2f),powf(q[2]/255.f,2.2f));}}}}
  // terra che cade col suo corpo
  float t0=k->t-7.66f;for(int i=0;i<110;i++){float a=h1(i,1,9)*6.283f,r=.9f*sqrtf(h1(i,2,9)),v0=1.5f+5.5f*h1(i,3,9),s0=h1(i,4,9)*.5f,u=t0-s0;if(u<0)continue;float vx=cosf(a)*(1.6f+3.2f*h1(i,5,9)),vz=sinf(a)*(1.f+2.6f*h1(i,5,9))+2.6f;V c=v(.4f+r*cosf(a)+vx*u,9.f-v0*u-5.5f*u*u,-1.6f+r*sinf(a)+vz*u);float R=.025f+.13f*powf(h1(i,6,9),4);V oc=su(ro,c);float b=dt(oc,rd),q=dt(oc,oc)-R*R,D=b*b-q;if(D<0)continue;float x=-b-sqrtf(D);if(x<.1f||x>tb)continue;V p=ad(ro,mu(rd,x)),nn=nm(su(p,c));if(no(ad(mu(nn,2.2f),v(i,u*5,0)))<.42f*sqrtf(1-D/(R*R)))continue;tb=x;nv=2;vp=-1;cp=mu(v(.20f,.11f,.065f),.5f+no(mu(p,20)));nn=nm(ad(nn,mu(v(no(mu(p,17))-.5f,no(mu(p,19))-.5f,no(mu(p,23))-.5f),1.4f)));col=luce(p,nn,cp,k,1);}
  V p=ad(ro,mu(rd,tb));
  if(nv==1){col=mm(cp,v(1.15f,.95f,.85f));col=ad(col,mu(cp,.0f));}
  else if(nv==2){}
  else if(vp>=0){PE*q=pe+vp;col=mm(cp,q->lu);}
  else if(vin>=0){int f=ni[vin].nf>30?(int)cl(ft,0,57):((int)(ft*.5f)+vin*7)%26;V c=tex(vin,U,W_,f);float bo=ss(0,.10f,U)*ss(1,.90f,U)*ss(0,.12f,W_+.06f);col=mu(c,vin?1.30f*(.35f+.65f*bo):1.f+.30f*(1-ss(9.1f,9.7f,k->t)));}
  else if(m){V n;float e=.004f+.0016f*tb;if(m==2){n=nm(v(radice(ad(p,v(e,0,0)))-radice(su(p,v(e,0,0))),radice(ad(p,v(0,e,0)))-radice(su(p,v(0,e,0))),radice(ad(p,v(0,0,e)))-radice(su(p,v(0,0,e)))));col=luce(p,n,mu(v(.30f,.19f,.10f),.6f+.7f*no(v(p.x*30,p.y*4,p.z*30))),k,1);}
    else{float d0=roccia(p,1);n=nm(v(roccia(ad(p,v(e,0,0)),1)-d0,roccia(ad(p,v(0,e,0)),1)-d0,roccia(ad(p,v(0,0,e)),1)-d0));n=nm(ad(n,mu(v(no(mu(p,9))-.5f,no(mu(p,9.7f))-.5f,no(mu(p,10.3f))-.5f),.55f)));float ao=0,w=1;for(int i=1;i<4;i++){float h=.22f*i;ao+=w*fmaxf(0,h-roccia(ad(p,mu(n,h)),0)/.62f);w*=.6f;}ao=cl(1-1.1f*ao,.15f,1);
      float w2=p.y+1.6f*(no(mu(p,.5f))-.5f),g=no(mu(p,6)),s=.5f+.5f*sinf(w2*5.5f+3*no(mu(p,1.1f)));V a=mv(v(.20f,.105f,.065f),v(.36f,.19f,.105f),s);a=mv(a,v(.17f,.15f,.17f),.55f*ss(.55f,.75f,no(mu(p,.9f))));a=mu(a,(.35f+.9f*g)*(1-.6f*ss(.10f,.0f,fabsf(fb(mu(p,.8f),4)))));
      if(p.y<-5.6f){ // acqua del Sile sotto terra: specchia le luci
        float on=no(v(p.x*2.2f,k->t*1.6f,p.z*1.1f));a=v(.03f,.05f,.06f);n=nm(v((on-.5f)*.3f,1,(no(v(p.x*2.7f,k->t*1.5f+9,p.z*1.3f))-.5f)*.3f));ao=1;V r=su(rd,mu(n,2*dt(rd,n)));V s2=v(0,0,0);for(int i=0;i<NN;i++){V l=nm(su(ni[i].c,p));s2=ad(s2,mu(ni[i].lu,powf(cl(dt(l,r),0,1),60)*.55f));}for(int i=0;i<nl;i+=2){V l=nm(su(la[i].p,p));s2=ad(s2,mu(la[i].c,powf(cl(dt(l,r),0,1),900)*.9f));}col=s2;ao=.25f;}
      col=ad(col,luce(p,n,a,k,ao));}}
  // aria: caldo diffuso, colonna di luce dal buco, aloni delle lampadine
  float L=fminf(tb,T);V in=v(0,0,0);float j=h1(px,py,sj+5);for(int i=0;i<6;i++){float x=(i+j)*L/6;V q=ad(ro,mu(rd,x));float X=q.x-.35f,Zz=q.z+1.6f,a=expf(-(X*X+Zz*Zz)*(.55f-.02f*(9-q.y)))*ss(-7,8,q.y);in=ad(in,mu(v(.95f,.78f,1.f),a*L/6*.017f*(.6f+.8f*no(mu(q,1.3f)))));in=ad(in,mu(v(1.f,.56f,.26f),L/6*.0011f*(.5f+no(ad(mu(q,.5f),v(k->t*.3f,0,0))))));}
  for(int i=0;i<nl;i++){V l=su(la[i].p,ro);float b=dt(l,rd);if(b<.05f||b>tb+.1f)continue;float q=dt(l,l)-b*b;if(q>.5f)continue;float tw_=.85f+.15f*sinf(k->t*3+i);in=ad(in,mu(la[i].c,tw_*(.0011f/(q+.0008f)*expf(-q*9))));}
  return ad(mu(col,expf(-.012f*tb)),in);}
static int S_,spp,W,H,fot,riga;static float rid;static float*im;static pthread_mutex_t mu_=PTHREAD_MUTEX_INITIALIZER;
static void*lavora(void*x_){K ks[8];for(int s=0;s<8;s++)camera(&ks[s],(fot+(s+.5f)/8*.40f)/24.f);for(;;){pthread_mutex_lock(&mu_);int y=riga++;pthread_mutex_unlock(&mu_);if(y>=H)break;for(int i=0;i<W;i++){V c=v(0,0,0);for(int j=0;j<spp;j++){const K*k=&ks[(j*8/spp+(int)(h1(i,y,j)*8/spp))%8];float ox=(j+.5f)/spp,oy=fmodf(j*.618034f+.31f,1.f);float X=(i+ox)*rid-640,Y=k->py-(y+oy)*rid;V rd=nm(ad(mu(k->a,k->f),ad(mu(k->d,X),mu(k->s,Y))));V r=raggio(k->p,rd,k,i,y,j);float M=fmaxf(r.x,fmaxf(r.y,r.z));if(M>5)r=mu(r,5/M);c=ad(c,r);}float*o=im+(y*W+i)*3;o[0]=c.x/spp;o[1]=c.y/spp;o[2]=c.z/spp;}}return 0;}
static unsigned char*leggi(const char*n,size_t b){FILE*f=fopen(n,"rb");if(!f){fprintf(stderr,"manca %s\n",n);exit(1);}unsigned char*q=malloc(b);size_t r=fread(q,1,b,f);if(r<b)fprintf(stderr,"corto %s %zu/%zu\n",n,r,b);fclose(f);return q;}
static void gente(float gradi,float R,float y,float h,int s,int seme,V lu,float am){float a=gradi*3.14159265f/180;PE*q=pe+np++;q->b=v(R*sinf(a),y,R*cosf(a));q->h=h;q->s=s;V ve=nm(v(sinf(a)*.8f,0,cosf(a)));q->n=ve;q->dx=v(ve.z,0,-ve.x);q->fase=h1(seme,1,2)*3.14f*.35f+(h1(seme,8,2)<.3f?1.57f:0);q->am=am*(.35f+.65f*h1(seme,2,2));q->inv=h1(seme,3,2)<.5f;q->lu=mu(lu,.75f+.5f*h1(seme,4,2));}
static void festone(V a,V b,float giu,int n,int c0){static const V C[4]={{1.f,.72f,.34f},{1.f,.42f,.20f},{.45f,.85f,1.f},{1.f,.52f,.75f}};for(int i=0;i<=n;i++){float u=(float)i/n;V p=mv(a,b,u);p.y-=giu*4*u*(1-u);la[nl].p=p;la[nl].c=c0<0?C[0]:C[(i*3+c0)%7<4?0:1+(i%3)];nl++;}}
F tm(float x){x*=1.15f;x=x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f);return powf(cl(x,0,1),1/2.2f);}
int main(int n,char**a){spp=atoi(a[2]);rid=atof(a[3]);int d0=atoi(a[4]),d1=atoi(a[5]),pa=atoi(a[6]);W=(int)(1280/rid+.5f)&~3;H=(int)(650/rid+.5f)&~3;im=malloc(W*H*12);
  YC=1.62f;nicchia(0,0,YC,2.9f,0);D0=2.9f/640*700; // la nicchia centrale riempie il quadro alla fine
  float g1[]={-31,31,-57,57,-84,84},g2[]={-15,15,-41,41,-68,68},g3[]={-17,17,-44,44};int q=1;for(int i=0;i<6;i++)nicchia(q,g1[i],1.75f+.25f*h1(i,1,1),2.15f,q),q++;for(int i=0;i<6;i++)nicchia(q,g2[i],5.75f+.35f*h1(i,2,1),1.80f,q),q++;for(int i=0;i<4;i++)nicchia(q,g3[i],-2.25f+.2f*h1(i,3,1),1.95f,q),q++;
  ni[0].nf=58;tw[0]=1280;th[0]=650;tn[0]=leggi("nic/00.rgb",(size_t)1280*650*3*58);for(int i=1;i<NN;i++){char f[60];sprintf(f,"nic/%02d.rgb",i);ni[i].nf=26;tw[i]=400;th[i]=203;tn[i]=leggi(f,400*203*3*26);}
  for(int i=0;i<NN;i++){ni[i].c=ad(ni[i].c,mu(ni[i].dz,0));V s=v(0,0,0);for(int k=0;k<400;k++)s=ad(s,tex(i,h1(k,1,1),h1(k,2,1),i?13:50));s=mu(s,1/400.f);float M=fmaxf(s.x,fmaxf(s.y,s.z));ni[i].lu=mu(ad(mu(s,.6f/M),i?v(.40f,.24f,.10f):v(.30f,.26f,.42f)),.5f);}
  nspr=63;spr=leggi("spr/tutti.rgba",(size_t)SW*SH*4*126);cade=leggi("spr/cade.rgba",700*700*4);
  // pubblico: ai bordi delle terrazze e in primo piano
  int s=0;for(int fila=0;fila<3;fila++)for(int g=-88;g<=88;g+=(fila==1?4:5)){float yy=fila==0?-3.62f:fila==1?.12f:4.08f,G=g+2.f*(h1(g+99,fila,4)-.5f);if(fila==1&&fabsf(G)<12.f)continue;for(int r=0;r<2;r++){if(h1(g+99,fila*2+r,6)<.12f)continue;s++;gente(G+r*2.1f,RM-1.35f-r*.75f-.25f*h1(s,1,7),yy+.0f,1.18f+.12f*h1(s,2,7),((s*23)%63)*2+(h1(s,3,7)<.65f),s,r?v(.26f,.17f,.15f):v(.60f,.42f,.30f),.30f);}}
  for(int i=0;i<26;i++){s++;float g=-62+i*5.f;if(fabsf(g)<15)continue;gente(g,7.2f+.5f*h1(i,1,8),-.95f-.5f*h1(i,2,8)+.012f*g*g*.0f,1.9f,((i*17+5)%63)*2+1,s,v(.05f,.028f,.045f),.34f);}
  festone(v(-13,6.6f,5),v(-1.5f,5.0f,13.6f),1.0f,26,0);festone(v(13,6.6f,5),v(1.5f,5.0f,13.6f),1.0f,26,1);festone(v(-10,8.4f,1),v(10,8.2f,3),1.7f,44,2);festone(v(-14,-.6f,4),v(-3.4f,-.35f,13),.8f,22,1);for(int i=1;i<NN;i++)for(int k=-4;k<5;k++){float u=k/4.f;la[nl].p=ad(ad(ni[i].c,mu(ni[i].dx,u*ni[i].w*1.06f)),ad(v(0,ni[i].h*(1.10f-.20f*u*u),0),mu(ni[i].dz,-1.15f)));la[nl].c=v(1.f,.66f,.28f);nl++;}
  festone(v(14,-.6f,4),v(3.4f,-.35f,13),.8f,22,0);
  for(fot=d0;fot<=d1;fot+=pa){riga=0;pthread_t h[2];for(int i=0;i<2;i++)pthread_create(&h[i],0,lavora,0);for(int i=0;i<2;i++)pthread_join(h[i],0);
    int w=W/4,q_=H/4;float*g=calloc(w*q_*3,4),*g2=calloc(w*q_*3,4);float so=mx(.75f,1.6f,ss(9.3f,9.75f,fot/24.f));for(int y=0;y<q_;y++)for(int x=0;x<w;x++)for(int c=0;c<3;c++){float s_=0;for(int j=0;j<4;j++)for(int i=0;i<4;i++)s_+=im[((y*4+j)*W+x*4+i)*3+c];g[(y*w+x)*3+c]=fmaxf(0,s_/16-so);}
    int ra=18/rid+1;for(int k=0;k<3;k++){for(int y=0;y<q_;y++)for(int c=0;c<3;c++){float z=0;for(int x=-ra;x<w;x++){if(x+ra<w)z+=g[(y*w+x+ra)*3+c];if(x-ra-1>=0)z-=g[(y*w+x-ra-1)*3+c];if(x>=0)g2[(y*w+x)*3+c]=z/(2*ra+1);}}for(int x=0;x<w;x++)for(int c=0;c<3;c++){float z=0;for(int y=-ra;y<q_;y++){if(y+ra<q_)z+=g2[((y+ra)*w+x)*3+c];if(y-ra-1>=0)z-=g2[((y-ra-1)*w+x)*3+c];if(y>=0)g[(y*w+x)*3+c]=z/(2*ra+1);}}}
    float fin=ss(9.3f,9.78f,fot/24.f);unsigned char*b=malloc(W*H*3);for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int c=0;c<3;c++){float fx=cl((x+.5f)/4-.5f,0,w-1.01f),fy=cl((y+.5f)/4-.5f,0,q_-1.01f);int ix=fx,iy=fy;fx-=ix;fy-=iy;float B=mx(mx(g[(iy*w+ix)*3+c],g[(iy*w+ix+1)*3+c],fx),mx(g[((iy+1)*w+ix)*3+c],g[((iy+1)*w+ix+1)*3+c],fx),fy),I=im[(y*W+x)*3+c];b[(y*W+x)*3+c]=mx(tm(I+.8f*B),powf(cl(I,0,1),1/2.2f),fin)*255.f+.5f;}
    free(g);free(g2);char nf[300];sprintf(nf,"%s/%03d.ppm",a[1],fot);FILE*o=fopen(nf,"wb");fprintf(o,"P6\n%d %d\n255\n",W,H);fwrite(b,1,W*H*3,o);fclose(o);free(b);fprintf(stderr,"%d ",fot);}return 0;}
