#include <math.h>
#include <stdlib.h>
#include <string.h>
static unsigned rs; static inline float rn(){rs=rs*1664525u+1013904223u;return (int)rs/2147483648.0f;}
/* corda: br brillantezza del plettro, sm smorzamento 0..1, t60 secondi, pk punto di pizzico */
void ks(float*o,int n,float f,float sr,unsigned seed,float br,float sm,float t60,float pk,float v){
  rs=seed*2654435761u+1;for(int i=0;i<5;i++)rn();
  double T=sr/f-sm;int N=(int)T+1;if(N<4)return;double fr=N-T;float*L=calloc(N,4),*E=calloc(N,4);float y=0;
  for(int i=0;i<N;i++){y+=(rn()-y)*br;E[i]=y;}
  int d=(int)(pk*N);if(d<1)d=1;float mx=0;for(int i=0;i<N;i++){L[i]=E[i]-E[(i+N-d)%N];if(fabsf(L[i])>mx)mx=fabsf(L[i]);}
  float m=0;for(int i=0;i<N;i++){L[i]/=mx+1e-9;m+=L[i];}m/=N;for(int i=0;i<N;i++)L[i]-=m;
  float g=exp(-6.9078/(f*t60)),x1=0;int p=0;
  for(int i=0;i<n;i++){int q=p+1==N?0:p+1;float x=L[p]*(1-fr)+L[q]*fr;float w=(x*(1-sm)+x1*sm)*g;x1=x;L[p]=w;p=q;o[i]+=w*v;}
  free(L);free(E);}
/* passa-basso 24 dB con taglio variabile (due SVF) */
void lpv(float*x,int n,const float*c,float q,float sr){double a1=0,a2=0,b1=0,b2=0;for(int i=0;i<n;i++){double g=tan(M_PI*fmin(c[i],sr*.45)/sr),k=1/q,h=1/(1+g*(g+k));
  double v3=x[i]-a2,v1=h*a1+g*h*v3,v2=a2+g*v1;a1=2*v1-a1;a2=2*v2-a2;double y=v2;v3=y-b2;v1=h*b1+g*h*v3;v2=b2+g*v1;b1=2*v1-b1;b2=2*v2-b2;x[i]=v2;}}
/* compressore stereo collegato: chiave k (puo' essere il segnale stesso) */
void comp(float*l,float*r,const float*k,int n,float sr,float thr,float ratio,float at,float re,float kn){float e=-90,ca=exp(-1/(at*sr)),cr=exp(-1/(re*sr));float g=0;for(int i=0;i<n;i++){float d=20*log10f(fabsf(k[i])+1e-6f);float o=d-thr;float t=o<=-kn/2?0:o>=kn/2?o*(1-1/ratio):(1-1/ratio)*(o+kn/2)*(o+kn/2)/(2*kn);g=t>g?t+(g-t)*ca:t+(g-t)*cr;float a=powf(10,-g/20);l[i]*=a;r[i]*=a;}(void)e;}
/* limitatore: pk = picco vero per campione, anticipo la, tetto c */
void limi(float*l,float*r,const float*pk,int n,float c,int la,float re,float sr){float*g=malloc(4*n);for(int i=0;i<n;i++)g[i]=pk[i]>c?c/pk[i]:1;
  int*dq=malloc(4*n);int h=0,t=0;float*m=malloc(4*n);for(int i=0,j=0;i<n;i++){while(j<n&&j<=i+la){while(t>h&&g[dq[t-1]]>=g[j])t--;dq[t++]=j;j++;}while(dq[h]<i-2)h++;m[i]=g[dq[h]];}
  float cr=exp(-1/(re*sr)),e=1;for(int i=0;i<n;i++){e=m[i]<e?m[i]:m[i]+(e-m[i])*cr;g[i]=e;}
  double s=0;int w=la;for(int i=0;i<n;i++){s+=g[i];if(i>=w)s-=g[i-w];float a=s/(i<w?i+1:w);m[i]=a;}
  for(int i=0;i<n;i++){l[i]*=m[i];r[i]*=m[i];}free(g);free(dq);free(m);}
