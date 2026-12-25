/* the menu moves with your mouse: near things more, far things less (owner: keep that from the 3D hangar).
   Never edit it in index.html: tools/menu/look.js, then python3 tools/menu/pack.py. Without WebGL the plain picture stays. */
window.MLK=(()=>{const $=i=>document.getElementById(i),K={x:0,y:0,on:0,mv:0};let gl,cv,U,W=0,H=0,tx=0,ty=0,lt=0,drag=null,lost=0;
const A=.030,PV=.30,ZM=1.075;/* how far the nearest things move (part of the picture's width), what stands still, how much closer the picture is so no edge shows */
const F=`#version 300 es
precision highp float;uniform sampler2D t,d;uniform vec4 v;uniform vec2 m;in vec2 u;out vec4 o;
void main(){vec2 q=v.xy+u*v.zw,p=q;for(int i=0;i<7;i++)p=mix(p,q+m*(texture(d,p).r-${PV.toFixed(2)}),.8);vec3 c=texture(t,p).rgb;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;o=vec4(c,1.);}`;
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(Error("picture"));i.src=s});let im;
function setup(){gl=cv.getContext("webgl2",{alpha:false,antialias:false,powerPreference:"high-performance"});if(!gl)throw Error("no webgl2");const p=gl.createProgram();
 for(const[t,s]of[[gl.VERTEX_SHADER,`#version 300 es
in vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`],[gl.FRAGMENT_SHADER,F]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,"p");gl.linkProgram(p);gl.useProgram(p);U=Object.fromEntries(["t","d","v","m"].map(n=>[n,gl.getUniformLocation(p,n)]));
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const mx=gl.getParameter(gl.MAX_TEXTURE_SIZE);im.forEach((i,n)=>{let s=i;if(i.width>mx){s=document.createElement("canvas");s.width=mx;s.height=Math.round(i.height*mx/i.width);s.getContext("2d").drawImage(i,0,0,s.width,s.height)}
  gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);if(!n)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,n?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)});
 gl.uniform1i(U.t,0);gl.uniform1i(U.d,1);W=0;lost=0}
function paint(){const w=innerWidth,h=innerHeight,d=Math.min(1.5,devicePixelRatio||1,Math.sqrt(4.2e6/(w*h)));if(W!=w||H!=h){W=w;H=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d);gl.viewport(0,0,cv.width,cv.height)}
 const r=(w/h)/(im[0].width/im[0].height),vw=(r<1?r:1)/ZM,vh=(r<1?1:1/r)/ZM;gl.uniform4f(U.v,(1-vw)/2,(1-vh)/2,vw,vh);gl.uniform2f(U.m,A*K.x,A*.55*K.y);gl.drawArrays(gl.TRIANGLES,0,3)}
const vis=()=>!lost&&!$("hangar").classList.contains("hide")&&!$("menu").classList.contains("hide")&&!document.hidden;
/* mechs and pedestals: how many screen pixels they move. f = how near (1 = the front one) */
K.dx=f=>K.on?-K.x*A*coverW()*(.55+1.0*(f-.66)/.34*.58-PV):0;K.dy=f=>K.on?-K.y*A*.55*coverW()*.45*(.4+.6*(f-.66)/.34):0;
const coverW=()=>Math.max(innerWidth,innerHeight*im[0].width/im[0].height)*ZM;
function loop(now){requestAnimationFrame(loop);if(!vis()){K.mv=0;return}const dt=Math.min(120,now-lt),k=1-Math.exp(-dt/190);lt=now;K.x+=(tx-K.x)*k;K.y+=(ty-K.y)*k;const mv=Math.abs(tx-K.x)+Math.abs(ty-K.y)>.002;
 if(!mv&&!K.mv&&W==innerWidth&&H==innerHeight&&K.p)return;K.mv=mv;K.p=1;try{paint();mcDraw()}catch(e){console.log("menu look:",e.message)}}
async function start(){const u=/url\(["']?(.*?)["']?\)/.exec(getComputedStyle($("menu")).backgroundImage)[1];im=await Promise.all([load(u),load(window.MLD)]);cv=document.createElement("canvas");cv.id="mbg3";$("menu").insertBefore(cv,$("mc"));try{setup()}catch(e){cv.remove();throw e}
 cv.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=1;cv.style.display="none"});cv.addEventListener("webglcontextrestored",()=>{try{setup();cv.style.display="";K.p=0}catch(e){}});K.on=1;paint();requestAnimationFrame(loop);
 const at=(x,y)=>{const s=q=>Math.sign(q)*Math.pow(Math.min(1,Math.abs(q)),1.15);tx=s(x/innerWidth*2-1);ty=s(y/innerHeight*2-1)};
 addEventListener("pointermove",e=>{if(!vis())return;if(e.pointerType=="touch"){if(drag&&drag.id==e.pointerId){tx=Math.max(-1,Math.min(1,drag.x-(e.clientX-drag.a)/innerWidth*2.2));ty=Math.max(-1,Math.min(1,drag.y-(e.clientY-drag.b)/innerHeight*2.2))}return}
  const t=e.target;/* a window over the menu: it stands still */if(t&&t.closest&&(t.closest("#menu")||t.closest("body>button")||t.closest("header")))at(e.clientX,e.clientY)},{passive:true});
 $("mc").addEventListener("pointerdown",e=>{if(e.pointerType=="touch")drag={id:e.pointerId,a:e.clientX,b:e.clientY,x:tx,y:ty}});for(const n of["pointerup","pointercancel"])addEventListener(n,()=>{drag=null});
 document.documentElement.addEventListener("mouseleave",()=>{tx=ty=0})}
K.set=(x,y)=>{tx=K.x=x;ty=K.y=y;K.p=0};K.ready=start().catch(e=>console.log("menu look:",e.message));if(window.FVX){FVX.n++;K.ready.then(()=>FVX.ok++)}return K})();
