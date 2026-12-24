/* space background and cloud banks for the ending: gcc -O3 -march=native -ffast-math sky.c -o sky -lm
   ./sky stars|nebula W H > raw rgb24    ./sky cloud W H seed > raw rgba */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef unsigned char u8;static unsigned sd=7;static unsigned hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u+sd*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r01(int x,int y,int z){return (hs(x,y,z)&0xffffff)/16777216.f;}
static float sm(float t){return t*t*t*(t*(t*6-15)+10);}static float cl(float v,float a,float b){return v<a?a:v>b?b:v;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static float ns(float x,float y,int z){int i=floorf(x),j=floorf(y);float u=sm(x-i),v=sm(y-j);float a=r01(i,j,z),b=r01(i+1,j,z),c=r01(i,j+1,z),d=r01(i+1,j+1,z);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
static float fb(float x,float y,int o,int z){float s=0,a=.5,n=0;for(int i=0;i<o;i++){s+=a*ns(x,y,z+i*17);n+=a;a*=.52f;float t=x*1.6f+y*1.2f;y=y*1.6f-x*1.2f;x=t+3.1f;}return s/n;}
static float rg(float x,float y,int o,int z){float s=0,a=.5,n=0;for(int i=0;i<o;i++){float v=1-fabsf(2*ns(x,y,z+i*13)-1);s+=a*v*v;n+=a;a*=.55f;float t=x*1.6f+y*1.2f;y=y*1.6f-x*1.2f;x=t;}return s/n;}
int main(int c,char**v){int W=atoi(v[2]),H=atoi(v[3]);
 if(strcmp(v[1],"cloud")){int st=!strcmp(v[1],"stars");float*P=calloc(W*H*3,4);
  if(!st)for(int y=0;y<H;y++)for(int x=0;x<W;x++){float X=x/(float)H*2.2f,Y=y/(float)H*2.2f,q=fb(X*1.1f,Y*1.1f,6,1)-.5f,r=fb(X*1.1f+4,Y*1.1f+9,6,40)-.5f;float a=X+q*1.5f,b=Y+r*1.5f;
   float bd=(y-(H*.86f-x*.42f*H/(float)H*.8f))/(float)H+q*.55f,band=expf(-bd*bd*9);
   float d=fb(a*1.3f,b*1.3f,9,80),f=rg(a*2.1f,b*2.1f,8,120),k=ss(.36f,.75f,d)*band,dust=ss(.45f,.75f,fb(a*2.6f+7,b*2.6f,8,160));
   float w=ss(.38f,.62f,fb(X*.8f+20,Y*.8f+3,4,200)),g=k*(.35f+.9f*f)*(1-.8f*dust*band);
   float R=g*(.10f+.30f*w)+powf(g,3)*.5f,G=g*(.085f+.02f*w)+powf(g,3)*.34f,B=g*(.30f-.03f*w)+powf(g,3)*.5f;float*p=P+(y*W+x)*3;p[0]=R;p[1]=G;p[2]=B;}
  int N=st?W*(long)H/560:0;for(int i=0;i<N;i++){float x=r01(i,1,9)*W,y=r01(i,2,9)*H,m=powf(r01(i,3,9),46),t=r01(i,4,9);float I=.10f+m*2.2f,s=.55f+m*1.25f;float cr=t<.5f?.75f:1.f,cb=t<.5f?1.f:(t<.8f?.95f:.65f),cg=t>.8f?.82f:.9f;int R=6+m*46;
   for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++){int X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;float dx=X-x,dy=Y-y,d2=dx*dx+dy*dy,e=I*expf(-d2/(2*s*s));if(m>.25f)e+=I*.05f*m/(1+d2*.06f)*ss(R,R*.3f,sqrtf(d2))+I*.22f*m*(expf(-fabsf(dy)*1.1f)*expf(-fabsf(dx)/(R*.22f))+expf(-fabsf(dx)*1.1f)*expf(-fabsf(dy)/(R*.22f)))*ss(R,R*.5f,sqrtf(d2));float*p=P+(Y*W+X)*3;p[0]+=e*cr;p[1]+=e*cg;p[2]+=e*cb;}}
  u8*o=malloc(W*H*3);for(long i=0;i<W*(long)H*3;i++){float q=1-expf(-P[i]*(st?1.25f:.8f));q=powf(q,1/2.2f)*255+(r01(i,5,5)-.5f);o[i]=cl(q,0,255);}fwrite(o,1,W*(long)H*3,stdout);}
 else{sd=atoi(v[4]);u8*o=malloc(W*H*4);float*D=malloc(W*H*4);/* billowing cloud bank, lit from the upper left, see-through at the edges */
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float X=x/(float)H*2.4f,Y=y/(float)H*2.4f,q=fb(X,Y,5,1)-.5f,r=fb(X+5,Y+2,5,30)-.5f;float n=fb(X*1.1f+q*.9f,Y*1.7f+r*.9f,9,60),bl=1-rg(X*2.2f+q,Y*2.8f+r,6,90);float ex=ss(0,.22f,x/(float)W)*ss(1,.78f,x/(float)W),yy=y/(float)H,ey=ss(0,.42f,yy)*ss(1,.62f,yy);D[y*W+x]=cl((n*.75f+bl*.33f+ex*ey*.62f-1.02f)*2.6f,0,1);}
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float d=D[y*W+x],sh=0;for(int k=1;k<=22;k++){int X=x-k*H/150,Y=y-k*H/95;if(X<0||Y<0)break;sh+=D[Y*W+X];}float l=expf(-sh*.17f),e=l*(.75f+.25f*(1-expf(-d*4)));float a=1-expf(-d*4.2f);u8*p=o+(y*W+x)*4;float R=.36f+.64f*e,G=.42f+.56f*e,B=.54f+.44f*e;p[0]=cl(R*255,0,255);p[1]=cl(G*253,0,255);p[2]=cl(B*255,0,255);p[3]=a*255;}
  fwrite(o,1,W*(long)H*4,stdout);}
}
