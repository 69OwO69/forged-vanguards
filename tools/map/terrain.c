/* Real terrain for a campaign map: heights from noise + distance to the coast, sun with cast shadows, sea.
   terrain planet(1-5) W H dist.f32 line.u8 out.rgb   (dist = pixels to the coast, + on land; line = the old map's buildings) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define F float
static inline unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline F gr(int x,int y,int s,F dx,F dy){unsigned h=hs(x,y,s)&15;static const F c[16]={1,.924f,.707f,.383f,0,-.383f,-.707f,-.924f,-1,-.924f,-.707f,-.383f,0,.383f,.707f,.924f};return c[h]*dx+c[(h+12)&15]*dy;}
static F ns(F x,F y,int s){int X=floorf(x),Y=floorf(y);F a=x-X,b=y-Y,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10);F p=gr(X,Y,s,a,b),q=gr(X+1,Y,s,a-1,b),r=gr(X,Y+1,s,a,b-1),t=gr(X+1,Y+1,s,a-1,b-1);return 1.5f*(p+(q-p)*u+((r+(t-r)*u)-(p+(q-p)*u))*v);}
static F fbm(F x,F y,int o,int s){F a=.5f,r=0;for(int i=0;i<o;i++){r+=a*ns(x,y,s+i);F t=x*1.6f+y*1.2f;y=y*1.6f-x*1.2f;x=t;a*=.5f;}return r;}
static F rid(F x,F y,int o,int s){F a=.5f,r=0,w=1;for(int i=0;i<o;i++){F n=1-fabsf(ns(x,y,s+i))*1.6f;if(n<0)n=0;n*=n*w;w=n*1.6f;if(w>1)w=1;r+=a*n;F t=x*1.6f+y*1.2f;y=y*1.6f-x*1.2f;x=t;a*=.5f;}return r;}
static void cell(F x,F y,int s,F*d1,F*d2,unsigned*id){int X=floorf(x),Y=floorf(y);*d1=*d2=9;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){unsigned h=hs(X+i,Y+j,s);F a=X+i+(h&1023)/1023.f-x,b=Y+j+((h>>10)&1023)/1023.f-y,d=sqrtf(a*a+b*b);if(d<*d1){*d2=*d1;*d1=d;*id=h;}else if(d<*d2)*d2=d;}}
static inline F cl(F v){return v<0?0:v>1?1:v;}static inline F ss(F a,F b,F x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}static inline F mx(F a,F b,F k){return a+(b-a)*k;}
typedef struct{F r,g,b;}C;static inline C mc(C a,C b,F k){k=cl(k);return(C){mx(a.r,b.r,k),mx(a.g,b.g,k),mx(a.b,b.b,k)};}static inline C sc(C a,F k){return(C){a.r*k,a.g*k,a.b*k};}static inline C ad(C a,C b,F k){return(C){a.r+b.r*k,a.g+b.g*k,a.b+b.b*k};}
#define H3(x) ((C){((x)>>16&255)/255.f,((x)>>8&255)/255.f,((x)&255)/255.f})
int main(int n,char**v){int P=atoi(v[1]),W=atoi(v[2]),H=atoi(v[3]);size_t N=(size_t)W*H;F*D=malloc(N*4),*h=malloc(N*4),*sh=malloc(N*4),*lo=malloc(N*4),*em=calloc(N,4);unsigned char*L=malloc(N),*o=malloc(N*3),*M=calloc(N,1);/* M = what moves in the game: sea, lava, light lines */FILE*f=fopen(v[4],"rb");if(fread(D,4,N,f)!=N)return 1;fclose(f);f=fopen(v[5],"rb");if(fread(L,1,N,f)!=N)return 1;fclose(f);
 F S=W/3304.f;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;F X=x/S,Y=y/S,d=D[i]/S;
  F wx=fbm(X/210,Y/210,4,11),wy=fbm(X/210+7,Y/210+3,4,31);d+=9*fbm(X/40,Y/40,4,77);D[i]=d;
  F U=X+90*wx,V=Y+90*wy,in=ss(0,150,d),z;
  if(d<0){z=-ss(0,260,-d);h[i]=z*30;continue;}
  F mt=ss(-.05f,.38f,fbm(X/520+3,Y/520+P*5,3,51));
  if(P==4){z=10*in+16*fbm(U/170,V/170,5,61);/* craters */
   static const F sz[4]={520,250,120,58},dp[4]={34,20,11,6};for(int k=0;k<4;k++){F a,b;unsigned id;cell(X/sz[k]+.3f*wx,Y/sz[k]+.3f*wy,90+k,&a,&b,&id);F R=.2f+.2f*((id>>20&255)/255.f);if((id>>4&3)==0&&k<3)continue;F q=a/R;if(q<1.7f)z+=dp[k]*(q<1?(q*q*1.35f-.95f):.4f*expf(-(q-1)*6));if(k<2&&q<.16f)z+=dp[k]*.4f*(1-q/.16f);}
   z=z*in+6;}
  else if(P==5){F a=X*.866f+Y*.5f,b=-X*.5f+Y*.866f;int cx=floorf(a/118),cy=floorf(b/118);z=0;F q=118;for(int k=0;k<3;k++){int gx=floorf(a/q),gy=floorf(b/q);z+=(hs(gx,gy,5+k)&255)/255.f*(k==0?26:k==1?13:6);F fx=a/q-gx,fy=b/q-gy,e=fminf(fminf(fx,1-fx),fminf(fy,1-fy))*q;if(e<(k==0?3.2f:1.5f))z-=k==0?16:5;if(k==0&&e<2.6f)em[i]=1-e/2.6f;q/=2;if((hs(gx,gy,40+k)&3)==0)break;}z=z*ss(0,40,d)+8*ss(0,14,d)+3*fbm(X/60,Y/60,4,71);(void)cx;(void)cy;}
  else{F r=rid(U/330,V/330,8,41);z=14*in+(P==3?72:92)*r*mt*in+17*fbm(U/130,V/130,6,81)*in+5;
   if(P==2){F a,b;unsigned id;cell((X+38*wx)/150,(Y+38*wy)/150,7,&a,&b,&id);F c=b-a;F k=1-ss(.02f,.13f,c+.05f*fbm(X/26,Y/26,3,5));k*=ss(-.35f,.1f,fbm(X/430,Y/430,2,9)+.06f);em[i]=k;z-=k*13;}
   if(P==3){F c=fabsf(ns((X+50*wx)/190,(Y+50*wy)/190,8));z-=(1-ss(0,.035f,c))*12*in;}}
  h[i]=z<1?1+z*.05f:z;}
 /* sun from the top left; cast shadows by walking towards it */
 F sx=-.72f,sy=-.70f,el=P==5?.62f:P==4?.42f:.5f;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;F z=h[i]>0?h[i]:0,m=0;for(int k=1;k<46;k++){F t=k*(1+k*.045f)*1.35f;int a=x+sx*t*S,b=y+sy*t*S;if(a<0||b<0||a>=W||b>=H)break;F q=h[(size_t)b*W+a]-z-t*el;if(q>m)m=q;}sh[i]=1-ss(0,5,m);}
 /* wide average for hollows */
 {int R=16*S+1;double*q=malloc((W+H+2)*8);F*t=malloc(N*4);for(int y=0;y<H;y++){q[0]=0;for(int x=0;x<W;x++)q[x+1]=q[x]+(h[y*(size_t)W+x]>0?h[y*(size_t)W+x]:0);for(int x=0;x<W;x++){int a=x-R<0?0:x-R,b=x+R>=W?W-1:x+R;t[y*(size_t)W+x]=(q[b+1]-q[a])/(b-a+1);}}for(int x=0;x<W;x++){q[0]=0;for(int y=0;y<H;y++)q[y+1]=q[y]+t[y*(size_t)W+x];for(int y=0;y<H;y++){int a=y-R<0?0:y-R,b=y+R>=H?H-1:y+R;lo[y*(size_t)W+x]=(q[b+1]-q[a])/(b-a+1);}}free(q);free(t);}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;F X=x/S,Y=y/S,d=D[i],z=h[i];int a=x?x-1:0,b=x<W-1?x+1:x,c=y?y-1:0,e=y<H-1?y+1:y;
  F gx=(h[(size_t)y*W+b]-h[(size_t)y*W+a])*.5f*S,gy=(h[(size_t)e*W+x]-h[(size_t)c*W+x])*.5f*S;C k;F fn=fbm(X/17,Y/17,4,101),md=fbm(X/95,Y/95,4,121);
  if(d<0){F q=-d,sh0=expf(-q/26),dp=1-expf(-q/210);F wv=fbm(X/70+Y/300,Y/34,5,141),w2=fbm(X/13,Y/8,3,151);C dk,md2,shl,fo;
   if(P==1)dk=H3(0x04101f),md2=H3(0x0b3350),shl=H3(0x2f8f96),fo=H3(0xbfe6e6);else if(P==2)dk=H3(0x1c0402),md2=H3(0x7a1a03),shl=H3(0xff8a1c),fo=H3(0xffe08a);else if(P==3)dk=H3(0x03131f),md2=H3(0x0d3f5c),shl=H3(0x6fd0e6),fo=H3(0xffffff);else if(P==4)dk=H3(0x05020c),md2=H3(0x1c0d3a),shl=H3(0x6a3fc0),fo=H3(0xc9a8ff);else dk=H3(0x040103),md2=H3(0x1f0308),shl=H3(0x8a0f1e),fo=H3(0xff5a66);
   k=mc(mc(shl,md2,1-sh0),dk,dp);k=sc(k,1+.32f*wv+.1f*w2);
   F fl=ss(.62f,1,sinf(q*.42f+6*md)*.5f+.5f)*expf(-q/17)*ss(-.2f,.3f,fn+.1f);k=mc(k,fo,(P==4||P==5?.18f:.5f)*fl+.6f*ss(3.4f,0,q));
   if(P==2){F cr=1-ss(0,.09f,fabsf(ns((X+40*md)/90,(Y+40*md)/90,8))+.02f);k=ad(k,H3(0xff7a18),.5f*cr*(.35f+.65f*sh0));F pl=ss(.1f,.4f,fbm(X/120,Y/120,4,201));k=mc(k,H3(0x140604),pl*.7f*dp);}
   if(P==3){F A,Bb;unsigned id;cell((X+20*md)/74,(Y+20*md)/74,9,&A,&Bb,&id);F fc=ss(.05f,.1f,Bb-A)*((id&255)<(unsigned)(150*expf(-q/150)+14));k=mc(k,sc(H3(0xd8f1fa),.8f+.4f*md),fc*.9f);}
   if(P==4||P==5){F st=(hs(x,y,3)&4095)<3?1:0;k=ad(k,P==4?H3(0xd8c8ff):H3(0xff9aa4),st*.7f*dp);}
   /* the land throws its shadow on the water */k=sc(k,.62f+.38f*sh[i]);{F e_=fminf(fminf(X,3303-X),fminf(Y,2177-Y));k=mc(dk,k,ss(0,230,e_));}/* the edges end in one plain colour, the screen goes on in it */{F q=ss(0,10,-d);if(P==3){F A,Bb;unsigned id;cell((X+20*md)/74,(Y+20*md)/74,9,&A,&Bb,&id);if((id&255)<(unsigned)(150*expf(d/150)+14)&&Bb-A>.05f)q=0;}{F e_=ss(0,230,fminf(fminf(X,3303-X),fminf(Y,2177-Y)));M[i]=255*q*(P==1||P==3?1:e_*(P==2?.45f:P==4?.5f:.2f));}}}
  else{F sl=sqrtf(gx*gx+gy*gy),nl=1/sqrtf(1+sl*sl),l=cl((-(gx*sx+gy*sy)*.86f+.52f)*nl);F hh=z,cv=cl(.5f+(z-lo[i])*.045f),steep=ss(.55f,1.35f,sl);C hi=H3(0xffffff);
   if(P==1){C gr=mc(H3(0x3c4a26),H3(0x5f6a34),.5f+md*1.3f),du=mc(H3(0x7d6a45),H3(0x9c8558),.5f+fn),ro=mc(H3(0x5b5046),H3(0x7c6c5e),.5f+fn*1.4f);F dry=ss(-.08f,.26f,fbm(X/380,Y/380,3,171));k=mc(gr,du,dry*.85f);F fo=ss(.02f,.16f,fbm(X/140,Y/140,4,181)-dry*.25f)*(1-steep);F tr=ss(-.1f,.25f,fbm(X/5.5f,Y/5.5f,2,191));k=mc(k,sc(H3(0x20331a),.65f+.7f*tr),fo*.85f);k=mc(k,ro,fmaxf(steep*.9f,ss(38,58,hh)));k=mc(k,mc(H3(0x8f4d2c),H3(0xb06a3c),.5f+fn),.45f*ss(.05f,.3f,fbm(X/260+9,Y/260,4,211)));k=mc(k,H3(0xe9eef2),ss(66,84,hh+10*fn));k=mc(k,H3(0xc0a878),ss(13,3,d));}
   else if(P==2){k=mc(H3(0x231c1a),H3(0x41332d),.5f+md*1.2f);k=mc(k,H3(0x5a463c),ss(35,75,hh)*.8f);k=mc(k,H3(0x6d2c16),.4f*ss(.0f,.3f,fbm(X/200,Y/200,4,211)));k=mc(k,H3(0x14100f),steep*.6f);}
   else if(P==3){k=mc(H3(0xc9dce8),H3(0xeaf4fa),.5f+md*1.4f);k=mc(k,H3(0x7fb6cf),.55f*ss(.02f,.3f,fbm(X/210,Y/210,4,211)));k=mc(k,H3(0x5f7788),steep*.85f);F c=fabsf(ns((X+50*0)/190,Y/190,8));(void)c;k=mc(k,H3(0x9fd8ec),ss(16,3,d));}
   else if(P==4){k=mc(H3(0x4a3d63),H3(0x7c6a98),.5f+md*1.3f);k=mc(k,H3(0x34284c),.6f*ss(0,.3f,fbm(X/300,Y/300,4,211)));k=mc(k,H3(0xa995c8),ss(20,42,hh)*.5f);}
   else{int q=hs(floorf((X*.866f+Y*.5f)/59),floorf((-X*.5f+Y*.866f)/59),8)&255;k=sc(H3(0x2a2226),.7f+.7f*q/255.f);k=mc(k,H3(0x45363b),ss(18,40,hh)*.7f);}
   k=sc(k,1+.28f*fn);C sun=P==1?(C){1.22f,1.1f,.9f}:P==2?(C){1.15f,.9f,.75f}:P==3?(C){1.0f,1.0f,1.0f}:P==4?(C){1.05f,.95f,1.15f}:(C){1.1f,.95f,.95f},am=P==1?(C){.2f,.26f,.36f}:P==2?(C){.26f,.16f,.14f}:P==3?(C){.26f,.36f,.5f}:P==4?(C){.2f,.15f,.32f}:(C){.24f,.13f,.15f};
   F s=l*sh[i]*(P==3?1.02f:1.5f),ao=.45f+.75f*cv;k=(C){k.r*(am.r+sun.r*s)*ao,k.g*(am.g+sun.g*s)*ao,k.b*(am.b+sun.b*s)*ao};
   if(P==2)M[i]=255*ss(.15f,.8f,em[i]);if(P==5)M[i]=255*em[i];if(P==4)M[i]=200*ss(6,0,d);{F q=L[i]/255.f;C lc=P==1?H3(0xffd890):P==2?H3(0xffa850):P==3?H3(0x9fe8ff):P==4?H3(0xd9a6ff):H3(0xff5060);k=ad(k,lc,q*(P==1?.1f:P==3?.13f:P==4?.17f:.28f));}
   if(P==2){F q=em[i];k=mc(k,H3(0xd93a06),ss(.1f,.6f,q));k=ad(k,H3(0xffb030),ss(.55f,1,q)*.9f);}
   if(P==5){k=ad(k,H3(0xff2438),em[i]*.75f);}
   k=mc(k,P==2?H3(0xff9a30):P==5?H3(0xff3848):P==4?H3(0xc79aff):k,(P==2||P==5||P==4)?ss(5,0,d)*.7f:0);(void)hi;}
  F q[3]={k.r,k.g,k.b};for(int j=0;j<3;j++){F t=q[j]<0?0:q[j];t=t/(1+.18f*t)*1.12f;t+=((hs(x,y,300+j)&255)/255.f-.5f)*.012f;o[i*3+j]=cl(t)*255+.5f;}}
 f=fopen(v[6],"wb");fwrite(o,1,N*3,f);fclose(f);f=fopen(v[7],"wb");fwrite(M,1,N,f);fclose(f);return 0;}
