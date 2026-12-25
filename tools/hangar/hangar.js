/* 3D hangar for the main menu. The room is a real 3D scene (tools/hangar/scene.py, Blender); here it is put back on its
   3D shape (depth net), so the camera can turn and move. Edit tools/hangar/hangar.js, then run tools/hangar/pack.py. */
window.HG3=(()=>{
const $=i=>document.getElementById(i),PI=Math.PI,RAD=PI/180,LON=62*RAD,LAT=30*RAD,GW=513,GH=249,CAM=[0,-13.5,4.15];
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 u;layout(location=2)in vec3 c;uniform vec3 T;uniform vec4 R;uniform vec4 F;out vec2 v;out vec3 k;
void main(){vec3 q=p-T;float x=q.x*R.x-q.y*R.y,y=q.x*R.y+q.y*R.x,z=q.z;float d=y*R.z+z*R.w;z=-y*R.w+z*R.z;v=u;k=c;gl_Position=vec4(x*F.x,z*F.y+F.z*d,(d-.5)/90.*2.*d-d,d);}`;
const FS=`#version 300 es
precision highp float;uniform sampler2D t;uniform vec4 H[4];uniform float hv;uniform float fg;uniform float mk;uniform vec2 px;uniform float tm;in vec2 v;in vec3 k;out vec4 o;
float ins(vec4 a,vec4 b){vec2 P[4];P[0]=a.xy;P[1]=a.zw;P[2]=b.xy;P[3]=b.zw;float m=1.;for(int i=0;i<4;i++){vec2 e=P[(i+1)&3]-P[i],q=v-P[i];e.y*=.484;q.y*=.484;m=min(m,smoothstep(-.0022,.0022,(e.x*q.y-e.y*q.x)/max(length(e),1e-5)));}return m;}
void main(){vec4 c=texture(t,v);if(fg>.5&&c.a<.02)discard;vec3 q=c.rgb;
 if(mk>.5){q=q*k;c.a=1.;}
 if(hv>.003){float h=max(ins(H[0],H[1]),ins(H[2],H[3]))*hv;q=q*(1.+h*.62)+h*vec3(.035,.045,.06);}
 vec2 s=gl_FragCoord.xy/px*2.-1.;q*=1.-.30*pow(clamp(s.x*s.x*.7+s.y*s.y*.4,0.,1.),1.4);/* calm and dark behind the icons at the sides */q*=1.-.66*smoothstep(.72,.93,abs(s.x))*smoothstep(-.35,.1,s.y);
 q+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;o=fg>.5||mk>.5?vec4(q*c.a,c.a):vec4(q,1.);}`;
const PVS=`#version 300 es
precision highp float;layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform vec3 T;uniform vec4 R;uniform vec4 F;uniform float hh;out vec4 k;
void main(){vec3 q=p.xyz-T;float x=q.x*R.x-q.y*R.y,y=q.x*R.y+q.y*R.x,z=q.z;float d=y*R.z+z*R.w;z=-y*R.w+z*R.z;k=c;gl_Position=vec4(x*F.x,z*F.y+F.z*d,0.,max(d,.01));gl_PointSize=min(p.w*F.y*hh/max(d,.5),420.);}`;
const PFS=`#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.2);o=vec4(k.rgb*a*k.a,0.);}`;
/* places: s = side (-1 left, 1 right), y0 = how far in the room, h = sign (centre x, z, half width, half height), what a press does */
const ev=id=>()=>{const b=$(id);if(b)b.click()},nv=k=>()=>{const b=document.querySelector('#menu [data-go="'+k+'"]');if(b)b.click()};
const wall=(k,s,n,f)=>{const sg=[1.42,1.2,1,.92][k],y=[26.8,19.4,12,4.6][k],x=s*([17.8,19.2,19.3,19.3][k]-3.9*sg/2),z=[10.5,10.1,9.5,8.95][k],a=2.05*sg,b=1.1*sg;return{n,f,q:[[[x-a,y-.4,z-b],[x+a,y-.4,z-b],[x+a,y-.4,z+b],[x-a,y-.4,z+b]],(s<0?[[-20.3,y+1.6,0],[-20.3,y+5.8,0],[-20.3,y+5.8,6.4],[-20.3,y+1.6,6.4]]:[[20.3,y+5.8,0],[20.3,y+1.6,0],[20.3,y+1.6,6.4],[20.3,y+5.8,6.4]])]}};
const PL=[{n:"Arena",f:nv("arena"),q:[[[-3.4,35.6,12.9],[3.4,35.6,12.9],[3.4,35.6,18.1],[-3.4,35.6,18.1]],[[-8.1,36.2,7.2],[8.1,36.2,7.2],[8.1,36.2,19.6],[-8.1,36.2,19.6]]]},
 wall(0,-1,"Campaign",nv("camp")),wall(1,-1,"Drone Expedition",ev("dxbtn")),wall(2,-1,"Skills",nv("prof")),wall(3,-1,"Quests",ev("qbtn")),
 wall(0,1,"Workshop",nv("work")),wall(1,1,"Shop",nv("store")),wall(2,1,"Upgrade",nv("upg")),wall(3,1,"Battle Pass",ev("rwbp"))];
/* turntables: x, y, radius, height (scene.py: stage) */
const TT=[[0,11,4.5,1.15],[10.4,19.5,3.33,.95],[-10.4,19.5,3.33,.95]],MU=.0541;
let gl,cv,P1,P2,U1,U2,tx=[],vb,ib,nI,vf,mb,mV,pb,ok=0,bad=0,W=0,H=0,D=1,C={},cam={a:0,b:0},tg={a:0,b:0},hov=-1,hi=0,hq=null,lt=0,last=0,drag=null,seen=0,img=[],dep,dust=[];
const uv=p=>{const x=p[0]-CAM[0],y=p[1]-CAM[1],z=p[2]-CAM[2];return[(Math.atan2(x,y)/LON+1)/2,(1-Math.atan2(z,Math.hypot(x,y))/LAT)/2]};
PL.forEach(p=>{p.u=p.q.map(q=>{const a=q.map(uv);/* clockwise or not: the shader wants one direction */let s=0;for(let i=0;i<4;i++){const b=a[(i+1)&3];s+=a[i][0]*b[1]-b[0]*a[i][1]}if(s<0)a.reverse();return a.flat()})});
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
const uni=(p,l)=>Object.fromEntries(l.map(n=>[n.replace("[0]",""),gl.getUniformLocation(p,n)]));
function setup(){
 gl=cv.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"high-performance"});if(!gl)throw new Error("no webgl2");
 P1=prog(VS,FS);P2=prog(PVS,PFS);U1=uni(P1,["T","R","F","t","H[0]","hv","fg","mk","px","tm"]);U2=uni(P2,["T","R","F","hh"]);
 const mx=gl.getParameter(gl.MAX_TEXTURE_SIZE),an=gl.getExtension("EXT_texture_filter_anisotropic");
 tx=img.map(im=>{let s=im;if(im.width>mx){s=document.createElement("canvas");s.width=mx;s.height=Math.round(im.height*mx/im.width);s.getContext("2d").drawImage(im,0,0,s.width,s.height)}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t});
 const net=o=>{const a=new Float32Array(GW*GH*5);let n=0;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const q=((j+o)*GW+i)*4,d=4*65535/Math.max(1,dep[q]*256+dep[q+1]),u=i/(GW-1),v=j/(GH-1),l=(u*2-1)*LON,f=(1-v*2)*LAT;a[n++]=Math.sin(l)*Math.cos(f)*d;a[n++]=Math.cos(l)*Math.cos(f)*d;a[n++]=Math.sin(f)*d;a[n++]=u;a[n++]=v}const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return b};
 vb=net(0);vf=net(GH);const I=new Uint32Array((GW-1)*(GH-1)*6);let n=0;for(let j=0;j<GH-1;j++)for(let i=0;i<GW-1;i++){const a=j*GW+i;I[n++]=a;I[n++]=a+1;I[n++]=a+GW;I[n++]=a+1;I[n++]=a+GW+1;I[n++]=a+GW}nI=n;ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
 mb=gl.createBuffer();pb=gl.createBuffer();ok=1}
/* camera */
const lim=()=>{const h=Math.atan(W/2/fpx());return Math.max(6*RAD,Math.min(27*RAD,59*RAD-h))},fpx=()=>H*1.54,HY=.545;
function V(){const a=cam.a,b=cam.b;return{T:[1.15*a/(27*RAD),0,.30*b/(5*RAD)],ca:Math.cos(a),sa:Math.sin(a),cb:Math.cos(b),sb:Math.sin(b)}}
function pr(v,p){const x0=p[0]-CAM[0]-v.T[0],y0=p[1]-CAM[1]-v.T[1],z0=p[2]-CAM[2]-v.T[2],x=x0*v.ca-y0*v.sa,y=x0*v.sa+y0*v.ca,d=y*v.cb+z0*v.sb,z=-y*v.sb+z0*v.cb,f=fpx();return[W/2+f*x/d,H*HY-f*z/d,d]}
function cu(U,v){gl.uniform3f(U.T,v.T[0],v.T[1],v.T[2]);gl.uniform4f(U.R,v.ca,v.sa,v.cb,v.sb);gl.uniform4f(U.F,2*fpx()/W,2*fpx()/H,1-2*HY,0)}
/* the marks on the discs and the teeth of the gear ring: real little shapes that turn, lit by the picture under them */
function marks(rot){const o=[],put=(p,k)=>{const u=uv(p);o.push(p[0]-CAM[0],p[1]-CAM[1],p[2]-CAM[2],u[0],u[1],k[0],k[1],k[2])},quad=(a,b,c,d,k)=>{put(a,k);put(b,k);put(c,k);put(a,k);put(c,k);put(d,k)};
 TT.forEach(([cx,cy,R,h],n)=>{const w=rot[n],P=(r,a,z)=>[cx+r*Math.sin(a),cy-r*Math.cos(a),z],Y=[2.5,1.75,.42],K=[.42,.42,.42],z=h+.045;
  for(let i=0;i<12;i++){const a=w+i*PI/6,g=(r0,r1,hw,k)=>{const e0=hw/r0,e1=hw/r1;quad(P(r1,a-e1,z),P(r1,a+e1,z),P(r0,a+e0,z),P(r0,a-e0,z),k)};
   g(R*.64,R*.89,.035,K);if(i%3==0){const e=.34/(R-.42);put(P(R-.42,a-e,z),Y);put(P(R-.42,a+e,z),Y);put(P(R-.98,a,z),Y)}
   else for(let j=-2;j<2;j++){const e=.052;quad(P(R-.09,a+j*e,h+.01),P(R-.09,a+(j+1)*e,h+.01),P(R-.24,a+(j+1)*e,h+.01),P(R-.24,a+j*e,h+.01),Y)}
   g(R*.485,R*.515,.07,K)}
  const N=n?52:64,z0=h*.728,z1=h*.822,r=R+.055;for(let i=0;i<N;i++){const a=w+i*2*PI/N,e=PI/N*.5;const m=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(m)>1.32)continue;quad(P(r,a-e,z0),P(r,a+e,z0),P(r,a+e,z1),P(r,a-e,z1),[.13,.13,.14])}});
 mV=o.length/8;gl.bindBuffer(gl.ARRAY_BUFFER,mb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.DYNAMIC_DRAW)}
const RED=[];for(const s of[-1,1]){for(let k=0;k<4;k++)RED.push([s*19.1,26.8-7.4*k,13.6,3.4,k*.9]);RED.push([s*10.5,29.2,17.6,3,1.2])}
for(let i=0;i<90;i++)dust.push([(Math.random()-.5)*30,Math.random()*34-6,Math.random()*15+1,Math.random()*9,.5+Math.random()]);
function parts(t){const a=[];for(const r of RED){const f=Math.pow(.5+.5*Math.sin(t*2.1+r[4]),3);a.push(r[0]-CAM[0],r[1]-CAM[1],r[2]-CAM[2],r[3],1,.09,.03,.05+.34*f)}
 const n=window.PSN?Math.round(90*[0,.25,.55,1][S.pt==null?3:Math.min(3,S.pt)]):90;for(let i=0;i<n;i++){const d=dust[i],s=t*.13*d[4]+d[3];a.push(d[0]+Math.sin(s)*1.6-CAM[0],d[1]+Math.cos(s*.8)*1.4-CAM[1],1+(d[2]+t*.10*d[4])%15-CAM[2],.05+.03*d[4],1,.92,.78,.30+.25*Math.sin(s*5+i))}
 gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);return a.length/8}
/* switching mechs: every disc makes half a turn, the mech turns with it (a flat picture gets thin, changes, gets wide again) */
const TURN=820;let base=0;function turn(){const A=window._mbA;if(!A)return null;if(!A.h3){A.h3=1;A.b0=base;try{playBuf("uitap",.35,.6)}catch(e){}}const t=A.fz!=null?A.fz:(performance.now()-A.t0)/TURN;/* fz: the test holds the turn still */if(t>=1){base=A.b0+PI*A.ph;window._mbA=null;return null}const e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;return{ph:A.ph,e,r:A.b0+PI*A.ph*e}}
const same=q=>q&&(q.t!=null||q.l!=null);
function mechs(){const ms=S.mechs||[],o=[];for(let i=0;i<3;i++){const q=i?ms[((S.mi||0)+i)%3]:S.sel;o.push(same(q)||!i?q:null)}return o}
function sprite(i,q,now,old){const k=H/250,id=old?i+3:i,c=C[id]||(C[id]={cv:document.createElement("canvas"),t:0}),s=fpx()*MU*fitFm(q)/(i?33:24.5)*(i?.92:1),un=s,bw=Math.ceil(300*k*(i?.75:1)),bh=Math.ceil(235*k*(i?.75:1)),w=Math.ceil(bw*D),h=Math.ceil(bh*D);
 const key=i?JSON.stringify(q):"";if(c.t&&now-c.t<(i?64:30)&&c.key==key&&c.w==w)return c;c.t=now;if(c.w!=w||c.h!=h){c.cv.width=w;c.cv.height=h;c.w=w;c.h=h}
 let m;if(!i&&!old)m=myMech();else{if(c.key!=key||!c.mm){try{c.mm=mechFor(q)}catch(e){c.mm=null}}m=c.mm}c.key=key;c.bw=bw;c.bh=bh;c.ax=bw/2;c.ay=bh-10*k*(i?.75:1);
 const g=c.cv.getContext("2d");g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,w,h);if(!m)return c;g.setTransform(D,0,0,D,0,0);g.save();g.scale(un,un);m._nd=1;try{drawMech(g,c.ax/un-(i?11.5:6.5),c.ay/un-4,1,m,0)}catch(e){}finally{m._nd=0}g.restore();
 /* the light of the room: a little warm light from the disc below, the ones further back are a bit darker */
 g.globalCompositeOperation="source-atop";const L=g.createLinearGradient(0,c.ay,0,c.ay-120*k*(i?.75:1));L.addColorStop(0,"rgba(255,170,60,.17)");L.addColorStop(.35,"rgba(255,170,60,0)");g.fillStyle=L;g.fillRect(0,0,bw,bh);if(i){g.fillStyle="rgba(9,11,15,.26)";g.fillRect(0,0,bw,bh)}g.globalCompositeOperation="source-over";return c}
function people(g,v,now,T){const q=mechs();window._mbHit=[];S_=[];if(T){const n=q.slice();/* what stood there before the switch: everything moved by ph */q.old=[0,1,2].map(i=>n[(i-T.ph+3)%3])}
 for(const i of[1,2,0]){let x=1,p=q[i],old=0;if(T){x=Math.cos(T.e*PI);if(x>0){p=q.old[i];old=1}x=Math.abs(x)}if(!p)continue;const t=TT[i],a=pr(v,[t[0],t[1],t[3]+.09]),z=(i?33:24.5)/a[2],c=sprite(i,p,now,old),R=t[2]*fpx()/a[2];
  g.save();g.translate(a[0],a[1]);g.save();g.scale(1,.20);const sh=g.createRadialGradient(0,0,0,0,0,R*.66);sh.addColorStop(0,"rgba(0,0,0,.72)");sh.addColorStop(.55,"rgba(0,0,0,.45)");sh.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=sh;g.beginPath();g.arc(0,0,R*.66,0,7);g.fill();g.restore();
  g.scale(Math.max(.02,x)*z,z);if(x<.999)g.globalAlpha=1;g.drawImage(c.cv,-c.ax,-c.ay,c.bw,c.bh);g.restore();
  if(i&&!T)S_.push({x0:a[0]-R*.8,x1:a[0]+R*.8,y0:a[1]-7.4*fpx()/a[2],y1:a[1]+R*.42,dr:i==1?1:-1})}}
let S_=[],slow=1,sn=0;
function at(x,y){const v=V();for(const m of S_)if(x>=m.x0&&x<=m.x1&&y>=m.y0&&y<=m.y1)return{m};/* the big mech is in front of the door */const f=pr(v,[0,11,1.2]);if(Math.abs(x-f[0])<2.6*fpx()/f[2]&&y>f[1]-6.2*fpx()/f[2]&&y<f[1]+20)return null;
 for(let i=0;i<PL.length;i++)for(const q of PL[i].q){const a=q.map(p=>pr(v,p));if(a.some(p=>p[2]<1))continue;let s=0,in_=1;for(let j=0;j<4;j++){const b=a[(j+1)&3],c=(b[0]-a[j][0])*(y-a[j][1])-(b[1]-a[j][1])*(x-a[j][0]);if(!s)s=Math.sign(c);else if(Math.sign(c)!=s)in_=0}if(in_)return{p:i}}return null}
function size(){const w=innerWidth,h=innerHeight,q=S.gq>0||document.getElementById("cfs")&&$("cfs").classList.contains("lite")?1:1.5,d=Math.max(.75,Math.min(q,devicePixelRatio||1,Math.sqrt(4.2e6/(w*h))))*slow;if(w==W&&h==H&&d==D&&cv.width)return;W=w;H=h;D=d;C={};for(const c of[cv,$("mc")]){c.width=Math.round(W*d);c.height=Math.round(H*d)}}
function draw(now){size();const v=V(),t=now/1000,T=turn(),w=T?T.r:base;
 gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(.02,.022,.027,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(P1);cu(U1,v);gl.uniform2f(U1.px,cv.width,cv.height);gl.uniform1f(U1.hv,hi);if(hq)gl.uniform4fv(U1.H,hq);gl.uniform1f(U1.mk,0);gl.uniform1i(U1.t,0);gl.activeTexture(gl.TEXTURE0);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.disableVertexAttribArray(2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
 const net=(b,x,f)=>{gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1f(U1.fg,f);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);gl.drawElements(gl.TRIANGLES,nI,gl.UNSIGNED_INT,0)};
 net(vb,tx[0],0);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);net(vf,tx[1],1);
 marks([w,-w*1,w*1]);gl.disable(gl.DEPTH_TEST);gl.uniform1f(U1.mk,1);gl.uniform1f(U1.fg,0);gl.bindBuffer(gl.ARRAY_BUFFER,mb);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,32,12);gl.vertexAttribPointer(2,3,gl.FLOAT,false,32,20);gl.drawArrays(gl.TRIANGLES,0,mV);
 gl.disableVertexAttribArray(2);gl.useProgram(P2);cu(U2,v);gl.uniform1f(U2.hh,cv.height/2);const n=parts(t);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,n);
 const g=$("mc").getContext("2d");g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";people(g,v,now,T)}
const vis=()=>ok&&!$("hangar").classList.contains("hide")&&!$("menu").classList.contains("hide")&&!document.hidden;
function loop(now){requestAnimationFrame(loop);if(!vis()){if(hov>=0)hov=-1;hi=0;return}const dt=Math.min(120,now-lt);lt=now;const m=lim(),k=1-Math.exp(-dt/170);tg.a=Math.max(-m,Math.min(m,tg.a));const da=tg.a-cam.a,db=tg.b-cam.b;cam.a+=da*k;cam.b+=db*k;const mv=Math.abs(da)+Math.abs(db)>.00012,h=hov>=0?1:0,dh=h-hi;hi=Math.abs(dh)<.01?h:hi+dh*(1-Math.exp(-dt/70));
 /* full speed while something moves, 30 pictures a second when all is quiet */
 if(!mv&&!window._mbA&&Math.abs(dh)<.01&&now-last<30)return;/* a PC without a graphics card: fewer pixels, never less movement */if(mv&&now-last<900){sn=now-last>42?sn+1:Math.max(0,sn-2);if(sn>25&&slow>.5){slow-=.17;sn=0}}last=now;try{draw(now)}catch(e){fail(e)}}
function fail(e){bad=1;ok=0;console.log("hangar:",e&&e.message);$("menu").classList.remove("h3");if(cv)cv.remove();const c=$("mc");c.width=1}
function look(x,y){const s=q=>Math.sign(q)*Math.pow(Math.abs(q),1.25),nx=Math.max(-1,Math.min(1,x/innerWidth*2-1)),ny=Math.max(-1,Math.min(1,y/innerHeight*2-1));tg.a=s(nx)*lim();tg.b=-ny*3.2*RAD}
const setHov=h=>{const i=h&&h.p!=null?h.p:-1;if(i>=0)hq=new Float32Array(PL[i].u.flat());if(i!=hov){hov=i;if(i>=0)try{playBuf("uitap",.12,1.3)}catch(e){}}$("mc").style.cursor=h?"pointer":""};
function start(){const m=$("menu"),mc=$("mc");cv=document.createElement("canvas");cv.id="hg3";m.insertBefore(cv,mc);
 setup();m.classList.add("h3");size();marks([0,0,0]);draw(performance.now());
 cv.addEventListener("webglcontextlost",e=>{e.preventDefault();ok=0});cv.addEventListener("webglcontextrestored",()=>{try{setup()}catch(e){fail(e)}});
 addEventListener("pointermove",e=>{if(!vis())return;if(drag&&e.pointerId==drag.id){const dx=e.clientX-drag.x;if(Math.abs(dx)>8||Math.abs(e.clientY-drag.y)>8)drag.mv=1;if(drag.t&&drag.mv){tg.a=drag.a-dx/fpx()*1.15;tg.b=Math.max(-3.2*RAD,Math.min(3.2*RAD,drag.b+(e.clientY-drag.y)/fpx()*.7))}if(drag.t)return}
  if(e.pointerType=="touch")return;/* a window over the menu: the room stands still */const el=e.target;if(!(el&&el.closest&&(el.closest("#menu")||el.closest("body>button")||el.closest("header"))))return setHov(null);look(e.clientX,e.clientY);setHov(el===mc?at(e.clientX,e.clientY):null)},{passive:true});
 mc.addEventListener("pointerdown",e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:tg.a,b:tg.b,t:e.pointerType=="touch"}});
 const up=e=>{if(drag&&drag.id==e.pointerId)drag={...drag,id:-1}};addEventListener("pointerup",up);addEventListener("pointercancel",up);
 mc.addEventListener("click",e=>{if(bad)return;const d=drag;drag=null;if(d&&d.t&&d.mv)return;const r=mc.getBoundingClientRect(),h=at((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);if(!h)return;if(h.m)return window._mbA?0:mvSwitch(h.m.dr,1);const p=PL[h.p];try{playBuf("click",.5)}catch(x){}p.f()});
 mc.addEventListener("mouseleave",()=>setHov(null));
 const o=mcDraw;window.mcDraw=function(){if(bad||!ok)return o()};requestAnimationFrame(loop)}
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error("picture"));i.src=s});
const ready=(async()=>{const P=window.HGP;const[a,b,d]=await Promise.all([load(P.bg),load(P.fg),load(P.dp)]);img=[a,b];if(window.createImageBitmap)try{img=await Promise.all([a,b].map(x=>createImageBitmap(x,{premultiplyAlpha:"none",colorSpaceConversion:"none"})))}catch(e){img=[a,b]}
 const c=document.createElement("canvas");c.width=GW;c.height=GH*2;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(d,0,0);dep=g.getImageData(0,0,GW,GH*2).data;start()})().catch(fail);
if(window.FVX){FVX.n++;ready.then(()=>FVX.ok++,()=>FVX.ok++)}
return{ready,cam,tg,PL,pr:p=>pr(V(),p),at,set:(a,b)=>{tg.a=cam.a=a*RAD;tg.b=cam.b=b*RAD},get ok(){return ok},get hov(){return hov}}})();
