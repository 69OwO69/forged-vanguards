/* tileable smoke (1024 x 1024 grey): gcc -O3 -march=native -ffast-math smoke.c -o smoke -lm; ./smoke > smoke.pgm */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define N 1024
static unsigned h(unsigned x,unsigned y,unsigned s){unsigned a=x*374761393u+y*668265263u+s*2246822519u;a=(a^(a>>13))*1274126177u;return a^(a>>16);}
static float gr(int x,int y,int p,int s,float dx,float dy){float a=h(((x%p)+p)%p,((y%p)+p)%p,s)*(6.2831853f/4294967296.f);return cosf(a)*dx+sinf(a)*dy;}
static float pn(float x,float y,int p,int s){int i=floorf(x),j=floorf(y);float u=x-i,v=y-j,a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10);
 float q=gr(i,j,p,s,u,v),r=gr(i+1,j,p,s,u-1,v),t=gr(i,j+1,p,s,u,v-1),w=gr(i+1,j+1,p,s,u-1,v-1);return (q+(r-q)*a)+((t+(w-t)*a)-(q+(r-q)*a))*b;}
static float fb(float x,float y,int p,int o,int s){float r=0,a=1;for(int i=0;i<o;i++){r+=a*pn(x*p,y*p,p,s+i);p*=2;a*=.52f;}return r;}
int main(){static unsigned char o[N*N];for(int y=0;y<N;y++)for(int x=0;x<N;x++){float u=x/(float)N,v=y/(float)N;
 float a=fb(u,v,3,5,1),b=fb(u,v,3,5,40);float c=fb(u+a*.16f,v+b*.16f,3,5,90),d=fb(u+c*.13f+b*.05f,v+a*.13f,4,8,150);
 float r=.5f+d*.75f+c*.35f;r=r<0?0:r>1?1:r;r=r*r*(3-2*r);o[y*N+x]=r*255;}
 printf("P5\n%d %d\n255\n",N,N);fwrite(o,1,N*N,stdout);return 0;}
