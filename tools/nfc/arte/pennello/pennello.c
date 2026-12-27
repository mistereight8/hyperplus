/* Pennello: toglie la grana da fotografia e lascia pennellate piatte coi contorni ripassati, come nelle arene disegnate.
   Kuwahara anisotropo (le pennellate seguono la forma) + inchiostro sui contorni. Non sposta niente: maschere ed effetti restano validi.
   gcc -O3 -march=native -ffast-math -o /tmp/pennello pennello.c -lm
   pennello largo alto < rgb+mappa(un byte per punto: raggio*16) > rgb   (vedi pennello.py) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define S 8
static int W,H;
static float *ga(const float *a,float s){ /* sfoca, separabile */
  int r=(int)ceilf(s*2.6f);float k[64],t=0;for(int i=-r;i<=r;i++)t+=k[i+r]=expf(-i*i/(2*s*s));for(int i=0;i<=2*r;i++)k[i]/=t;
  float *b=malloc(4L*W*H),*c=malloc(4L*W*H);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float v=0;for(int i=-r;i<=r;i++){int q=x+i;q=q<0?0:q>=W?W-1:q;v+=a[y*W+q]*k[i+r];}b[y*W+x]=v;}
  for(int y=0;y<H;y++){memset(c+y*W,0,4L*W);for(int i=-r;i<=r;i++){int q=y+i;q=q<0?0:q>=H?H-1:q;for(int x=0;x<W;x++)c[y*W+x]+=b[q*W+x]*k[i+r];}}
  free(b);return c;}
int main(int n,char**v){
  W=atoi(v[1]);H=atoi(v[2]);float ink=n>3?atof(v[3]):.5f;long N=(long)W*H;
  unsigned char*I=malloc(3*N),*M=malloc(N),*O=malloc(3*N);if(fread(I,1,3*N,stdin)!=3*N||fread(M,1,N,stdin)!=N)return 1;
  float*L=malloc(4*N);for(long i=0;i<N;i++)L[i]=.299f*I[3*i]+.587f*I[3*i+1]+.114f*I[3*i+2];
  float*E=malloc(4*N),*F=malloc(4*N),*G=malloc(4*N);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int a=x?x-1:0,b=x<W-1?x+1:x,c=y?y-1:0,d=y<H-1?y+1:y;
    float p=(L[c*W+b]+2*L[y*W+b]+L[d*W+b]-L[c*W+a]-2*L[y*W+a]-L[d*W+a])/4,q=(L[d*W+a]+2*L[d*W+x]+L[d*W+b]-L[c*W+a]-2*L[c*W+x]-L[c*W+b])/4;
    E[y*W+x]=p*p;F[y*W+x]=q*q;G[y*W+x]=p*q;}
  E=ga(E,3);F=ga(F,3);G=ga(G,3);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){long i=y*W+x;float R=M[i]/16.f;
    if(R<1){memcpy(O+3*i,I+3*i,3);continue;}
    float e=E[i],f=F[i],g=G[i],d=sqrtf((e-f)*(e-f)+4*g*g),l1=(e+f+d)/2,l2=(e+f-d)/2,A=l1+l2>1e-3f?(l1-l2)/(l1+l2):0;
    float t=.5f*atan2f(2*g,e-f)+1.5707963f; /* lungo il bordo */
    float a=R*(1+A),b=R/(1+A);if(a>14)a=14;float ct=cosf(t),st=sinf(t);
    int mx=(int)ceilf(sqrtf(a*a*ct*ct+b*b*st*st)),my=(int)ceilf(sqrtf(a*a*st*st+b*b*ct*ct));
    float w[S]={0},m[S][3]={{0}},s[S]={0};
    for(int j=-my;j<=my;j++){int Y=y+j;if(Y<0||Y>=H)continue;for(int k=-mx;k<=mx;k++){int X=x+k;if(X<0||X>=W)continue;
      float u=(k*ct+j*st)/a,z=(-k*st+j*ct)/b,q=u*u+z*z;if(q>1)continue;long o=Y*W+X;float ge=expf(-1.6f*q),B=I[3*o],C=I[3*o+1],D=I[3*o+2],l=L[o];
      /* pesi polinomiali: otto settori che si sovrappongono */
      float P[S],T=0,h;const float ze=.08f,et=.5f;float vx=u,vy=z,vv;
      vv=ze-et*vx*vx;h=vy+vv;h=h>0?h:0;T+=P[0]=h*h;h=-vy+vv;h=h>0?h:0;T+=P[4]=h*h;
      vv=ze-et*vy*vy;h=-vx+vv;h=h>0?h:0;T+=P[2]=h*h;h=vx+vv;h=h>0?h:0;T+=P[6]=h*h;
      float ux=.70710678f*(vx-vy),uy=.70710678f*(vx+vy);
      vv=ze-et*ux*ux;h=uy+vv;h=h>0?h:0;T+=P[1]=h*h;h=-uy+vv;h=h>0?h:0;T+=P[5]=h*h;
      vv=ze-et*uy*uy;h=-ux+vv;h=h>0?h:0;T+=P[3]=h*h;h=ux+vv;h=h>0?h:0;T+=P[7]=h*h;
      ge/=T+1e-6f;for(int c=0;c<S;c++){float p=P[c]*ge;w[c]+=p;m[c][0]+=p*B;m[c][1]+=p*C;m[c][2]+=p*D;s[c]+=p*l*l;}}}
    float r0=0,r1=0,r2=0,rw=0;for(int c=0;c<S;c++)if(w[c]>1e-6f){float B=m[c][0]/w[c],C=m[c][1]/w[c],D=m[c][2]/w[c],l=.299f*B+.587f*C+.114f*D,V=fabsf(s[c]/w[c]-l*l);
      float q=1/(1+powf(V*.35f,4));r0+=q*B;r1+=q*C;r2+=q*D;rw+=q;}
    O[3*i]=r0/rw+.5f;O[3*i+1]=r1/rw+.5f;O[3*i+2]=r2/rw+.5f;}
  /* contorni: dove il disegno piatto ha una piega scura, l'inchiostro la ripassa; e un filo di nitidezza alle pennellate */
  for(long i=0;i<N;i++)L[i]=.299f*O[3*i]+.587f*O[3*i+1]+.114f*O[3*i+2];
  float*a=ga(L,.9f),*b=ga(L,2.6f);
  for(long i=0;i<N;i++){float d=a[i]-b[i],k=1;if(d<-2){float q=(-d-2)/22;q=q>1?1:q;k=1-ink*q;}float h=(L[i]-a[i])*.9f;if(M[i]<16){k=1;h=0;}
    for(int c=0;c<3;c++){float z=O[3*i+c]*k+h;O[3*i+c]=z<0?0:z>255?255:z;}}
  fwrite(O,1,3*N,stdout);return 0;}
