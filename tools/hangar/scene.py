import sys;sys.path.insert(0,'/tmp/hg')
import bpy,math,random,glob,os
from mathutils import Matrix,Vector
from mb import MB
import mats
random.seed(11);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;MT=mats.make();b=MB();BG=b;FG=MB();fgO=[];R=random.random
arg=dict(a.split('=') for a in sys.argv[1:] if '=' in a);W=int(arg.get('w',1600));SPP=int(arg.get('s',64))
Tr=Matrix.Translation;Rz=lambda d:Matrix.Rotation(math.radians(d),4,'Z');Ry=lambda d:Matrix.Rotation(math.radians(d),4,'Y');Rx=lambda d:Matrix.Rotation(math.radians(d),4,'X')
MX=Matrix.Scale(-1,4,(1,0,0));LIGHTS=[]
def light(kind,loc,col,e,size=.3,rot=None,spot=None):
    l=bpy.data.lights.new('l',kind);l.color=col;l.energy=e
    if kind=='AREA': l.shape='RECTANGLE';l.size,l.size_y=size if isinstance(size,tuple) else (size,size)
    else: l.shadow_soft_size=size
    if spot: l.spot_size=math.radians(spot);l.spot_blend=.7
    o=bpy.data.objects.new('l',l);S.collection.objects.link(o);m=Tr(Vector(loc))
    if rot is not None: m=m@rot.to_4x4()
    o.matrix_world=b.M@m if b.M.determinant()>0 else Tr((b.M@Vector(loc)))@((b.M@m).to_quaternion().to_matrix().to_4x4() if rot is None else (MX@(rot.to_4x4())@MX));o.visible_camera=False;return o
def text(t,x,z,y,h,mat='white',al='CENTER'):
    c=bpy.data.curves.new('t','FONT');c.body=t;c.font=bpy.data.fonts.load('/tmp/hg/font/s.ttf',check_existing=True);c.size=h;c.align_x=al;c.extrude=.004;c.materials.append(MT[mat]);o=bpy.data.objects.new('t',c);S.collection.objects.link(o);(fgO.append(o) if b is FG else 0)
    M=b.M;p=M@Vector((x,y,z))
    base=Rx(90)
    o.matrix_world=Tr(p)@(M.to_3x3().to_4x4() if M.determinant()>0 else (M.to_3x3().to_4x4()@MX))@base;return o
def icon(k,x,z,y,h,mat=None):
    im=bpy.data.images.load(f'/tmp/hg/ic_{k}.png',check_existing=True);w=h*im.size[0]/im.size[1];me=bpy.data.meshes.new('i');V=[b.M@Vector(q) for q in((x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2))]
    me.from_pydata(V,[],[(0,1,2,3)]);uv=me.uv_layers.new();fl=b.M.determinant()<0
    for l,q in zip(uv.data,((0,0),(1,0),(1,1),(0,1))): l.uv=((1-q[0]) if fl else q[0],q[1])
    m=bpy.data.materials.new('i'+k);m.use_nodes=True;n=m.node_tree;n.nodes.clear();t=n.nodes.new('ShaderNodeTexImage');t.image=im;e=n.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(1,.86,.62,1);e.inputs[1].default_value=2.0;tr=n.nodes.new('ShaderNodeBsdfTransparent');mx=n.nodes.new('ShaderNodeMixShader');o=n.nodes.new('ShaderNodeOutputMaterial')
    n.links.new(t.outputs[1],mx.inputs[0]);n.links.new(tr.outputs[0],mx.inputs[1]);n.links.new(e.outputs[0],mx.inputs[2]);n.links.new(mx.outputs[0],o.inputs[0]);me.materials.append(m)
    o=bpy.data.objects.new('i',me);S.collection.objects.link(o);(fgO.append(o) if b is FG else 0)
def glyph(k,x,z,y,h):
    if k=='quest':
        for i in(-1,0,1): b.box('sign',(x+h*.14,y,z+i*h*.32),(h*.62,.03,h*.13),.004);b.box('sign',(x-h*.38,y,z+i*h*.32),(h*.15,.03,h*.15),.004)
    elif k=='exped':
        b.prism('sign',[(x-h*.2,z-h*.12),(x+h*.2,z-h*.12),(x+h*.28,z+h*.06),(x+h*.12,z+h*.2),(x-h*.12,z+h*.2),(x-h*.28,z+h*.06)],y-.02,y,.004)
        for q in(-1,1): b.box('sign',(x+q*h*.42,y,z+h*.1),(h*.36,.03,h*.07),.004);b.box('sign',(x+q*h*.42,y,z+h*.27),(h*.46,.03,h*.07),.004);b.box('sign',(x+q*h*.42,y,z+h*.18),(h*.07,.03,h*.16),.004);b.box('sign',(x+q*h*.2,y,z-h*.24),(h*.07,.03,h*.2),.004)
    elif k=='star':
        P=[(x+(h*.5 if i%2==0 else h*.21)*math.sin(i*math.pi/5),z+(h*.5 if i%2==0 else h*.21)*math.cos(i*math.pi/5)) for i in range(10)][::-1];n=len(P);b.add('sign',[(p,y-.02,q) for p,q in P]+[(x,y-.02,z)],[(i,(i+1)%n,n) for i in range(n)],[0]*n,.5)
    else: icon(k,x,z,y-.02,h)
def bolts(P,y,r=.05,m='steel'):
    for x,z in P: b.cyl(m,(x,y,z),(x,y-r*.7,z),r,6,.012,rnd=.5)
def hazard(x0,x1,z,y,h=.28,t=.05,step=None):
    b.box('yel',((x0+x1)/2,y-t/2,z),(x1-x0,t,h),.012);step=step or h*1.5;n=int((x1-x0-h)/step);o=((x1-x0)-n*step)/2
    for i in range(n):
        a=x0+o+i*step+step*.25-h*.25;w=step*.5;b.add('blk',[(a,y-t-.003,z-h/2+.012),(a+w,y-t-.003,z-h/2+.012),(a+w+h*.6,y-t-.003,z+h/2-.012),(a+h*.6,y-t-.003,z+h/2-.012)],[(0,1,2,3)],[0],.5)
def vent(x,z,w,h,y,m='dark',n=None):
    b.box(m,(x,y-.05,z),(w,.12,h),.03);b.box('blk',(x,y-.112,z),(w-.16,.012,h-.16),.004);n=n or max(3,int(h/.13))
    for i in range(n): b.box(m,(x,y-.14,z-h/2+.12+(h-.24)*(i+.5)/n),(w-.2,.09,(h-.24)/n*.42),.012,rot=Matrix.Rotation(.5,3,'X'))
def hatch(x,z,w,h,y,m='panel'):
    b.box('dark',(x,y-.03,z),(w,.08,h),.02);c=min(w,h)*.18;a,e=w/2-.08,h/2-.08
    with b.push(Tr((x,0,z))): b.prism(m,[(-a+c,-e),(a-c,-e),(a,-e+c),(a,e-c),(a-c,e),(-a+c,e),(-a,e-c),(-a,-e+c)],y-.17,y-.05,.03)
    b.box('steel',(x+w*.28,y-.2,z),(.07,.07,h*.26),.015);bolts([(x-a+c*.7,z-e+c*.7),(x+a-c*.7,z+e-c*.7),(x-a+c*.7,z+e-c*.7),(x+a-c*.7,z-e+c*.7)],y-.17,.035)
def ribs(x,z,w,h,y,m='wall'):
    n=max(2,int(w/.42))
    for i in range(n): b.box(m,(x-w/2+w*(i+.5)/n,y-.1,z),(w/n*.5,.24,h),.05)
def boxes(x,z,w,h,y):
    b.box('olive',(x,y-.14,z),(w,.28,h),.04);b.box('dark',(x,y-.3,z+h*.16),(w*.7,.05,h*.42),.015);b.cyl('steel',(x-w*.2,y-.28,z-h*.3),(x-w*.2,y-.36,z-h*.3),.05,10);b.box('redl' if R()<.35 else 'yell',(x+w*.24,y-.29,z-h*.3),(.05,.04,.05),.008)
def plate(x0,z0,w,h,y,lvl=0,mm=('wall','panel','dark')):
    """split a wall field into plates, big first"""
    if lvl<3 and max(w,h)>(3.4 if lvl<2 else 2.4) and (lvl<1 or R()<.8):
        k=.5 if R()<.4 else (.36 if R()<.5 else .64)
        if w>h*1.15: plate(x0,z0,w*k,h,y,lvl+1,mm);plate(x0+w*k,z0,w*(1-k),h,y,lvl+1,mm)
        else: plate(x0,z0,w,h*k,y,lvl+1,mm);plate(x0,z0+h*k,w,h*(1-k),y,lvl+1,mm)
        return
    g=.035;d=random.choice((.06,.1,.1,.16,.26));m=random.choice(mm);x,z=x0+w/2,z0+h/2;b.box(m,(x,y-d/2,z),(w-2*g,d,h-2*g),.045);Y=y-d;q=R()
    if min(w,h)>.9:
        bolts([(x+sx*(w/2-.16),z+sz*(h/2-.16)) for sx in(-1,1) for sz in(-1,1)],Y,.04)
        if q<.17: vent(x,z,min(w*.62,1.9),min(h*.5,1.2),Y)
        elif q<.33: hatch(x,z,min(w*.66,1.7),min(h*.7,2.1),Y)
        elif q<.43: ribs(x,z,w*.72,h*.6,Y,'dark')
        elif q<.53: boxes(x,z,min(.8,w*.4),min(1.05,h*.5),Y)
        elif q<.62: b.box(m,(x,Y-.04,z),(w*.72,.08,h*.72),.04)
        elif q<.70:
            for i in(-1,0,1): b.cyl('steel',(x+i*.24,Y-.14,z0+.06),(x+i*.24,Y-.14,z0+h-.06),.075,10);b.box('dark',(x,Y-.12,z+h*.25*i),(.86,.18,.1),.02)
def rail(x0,x1,z,y,h=1.05,m='olive'):
    n=max(1,round((x1-x0)/1.5))
    for i in range(n+1): b.box(m,(x0+(x1-x0)*i/n,y,z+h/2),(.075,.075,h),.015)
    for k in(1,.55): b.cyl(m,(x0,y,z+h*k),(x1,y,z+h*k),.036,8)
    b.box(m,((x0+x1)/2,y,z+.09),(x1-x0,.03,.18),.008)
def beacon(x,z,y,e=90):
    b.box('dark',(x,y-.06,z),(.34,.12,.95),.03)
    for s in(-.22,.22): b.cyl('redl',(x,y-.22,z+s-.11),(x,y-.22,z+s+.11),.085,12);b.cyl('steel',(x,y-.22,z+s*1.75-.03),(x,y-.22,z+s*1.75+.03),.12,12)
    light('POINT',(x,y-.5,z),(1,.06,.025),e,.12)
def tubes(x,z0,z1,y,k=2,gap=.55):
    for i in range(k):
        X=x+(i-(k-1)/2)*gap
        for a,c in((z0,(z0+z1)/2-.3),((z0+z1)/2+.3,z1)):
            b.box('blk',(X,y+.02,(a+c)/2),(.30,.06,c-a+.3),.02);b.cyl('tube',(X,y-.09,a),(X,y-.09,c),.05,10,.01)
            for e in(a,c): b.cyl('steel',(X,y-.09,e-.09),(X,y-.09,e+.09),.09,10)
            for f in(-.17,.17): b.box('steel',(X+f,y-.07,(a+c)/2),(.03,.12,c-a+.2),.008)
def cable(pts,r=.05,m='rub'):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;c.resolution_u=8;s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=b.M@Vector(q);p.handle_left_type=p.handle_right_type='AUTO'
    c.materials.append(MT[m]);o=bpy.data.objects.new('c',c);S.collection.objects.link(o);(fgO.append(o) if b is FG else 0)
def sag(a,c,d,r=.05): m=[(a[i]+c[i])/2 for i in range(3)];m[2]-=d;cable([a,m,c],r)
def flood(loc,yaw,pitch,e=2600,cone=True):
    M=Tr(Vector(loc))@Rz(yaw)@Rx(pitch)
    with b.push(M):# faces -z
        b.box('dark',(0,0,.12),(1.5,.95,.22),.05);b.box('steel',(0,0,.34),(.5,.3,.3),.05)
        for i in range(5):
            for j in range(3): b.box('flood',((i-2)*.27,(j-1)*.27,-.005),(.2,.2,.03),.02)
        light('SPOT',(0,0,-.15),(.90,.95,1),e,.45,Matrix.Identity(3),78)
        if cone:
            bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=4.6,radius2=.55,depth=11,end_fill_type='NOTHING');o=bpy.context.object;o.matrix_world=b.M@Tr((0,0,-5.6));o.data.materials.append(MT['cone']);o.visible_shadow=False;o.visible_diffuse=o.visible_glossy=False
            for p in o.data.polygons: p.use_smooth=True
# ---- Poly Haven parts (CC0)
PH={}
def load(n):
    k=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'/tmp/hg/mod/{n}/{n}_1k.gltf')
    for o in list(bpy.data.objects):
        if o in k: continue
        if o.type=='MESH': PH[o.name]=o.data
        bpy.data.objects.remove(o)
for n in('modular_industrial_pipes_01','modular_airduct_circular_01','modular_airduct_rectangular_01','overhead_crane','power_box_01','utility_box_01','utility_box_02','exterior_aircon_unit','portable_generator','security_camera_02'): load(n)
for m in bpy.data.materials:# everything a bit darker and greyer, so it fits the room
    if m.name in MT or not m.node_tree: continue
    p=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
    if p and p.inputs[0].is_linked:
        l=p.inputs[0].links[0].from_socket;h=m.node_tree.nodes.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=.45;h.inputs['Value'].default_value=.42;m.node_tree.links.new(l,h.inputs['Color']);m.node_tree.links.new(h.outputs[0],p.inputs[0])
def ph(n,loc,rot=(0,0,0),s=1):
    k=n if n in PH else next(x for x in PH if x.startswith(n));o=bpy.data.objects.new(k,PH[k]);S.collection.objects.link(o);(fgO.append(o) if b is FG else 0);o.matrix_world=b.M@Tr(Vector(loc))@Rz(rot[2])@Ry(rot[1])@Rx(rot[0])@Matrix.Scale(s,4);b.tri+=sum(len(p.vertices)-2 for p in PH[k].polygons);return o
def duct(x0,x1,y,z,s=2.2):
    L=1.8*s;n=max(1,round((x1-x0)/L));
    for i in range(n): ph('modular_airduct_rectangular_01_tripple_01',(x0+(i)*L,y,z),(0,0,-90),s)
# ======================= BACK WALL (y=38)
Y=38
b.box('dark',(0,Y+.6,12),(66,.8,26),.02)
for s in(Matrix(),MX):
    with b.push(s):
        for x0,w in((13.6,5.2),(18.8,5.4),(24.2,5.4)):
            for z0,h in((.2,3.7),(7.6,4.6),(12.4,4.8),(17.4,5.2)): plate(x0,z0,w,h,Y)
        for z in(4.1,7.4,12.3,17.3): b.box('olive',(21.6,Y-.35,z),(16.4,.7,.36),.06)
        hazard(13.8,29,7.4,Y-.70,.3)
yb=Y-5
D0,D1,DW=7.2,19.6,8.2;yd=Y-.2
b.prism('dark',[(-DW-1.5,D0-1),(DW+1.5,D0-1),(DW+1.5,D1-1.6),(DW-.6,D1+1.1),(-DW+.6,D1+1.1),(-DW-1.5,D1-1.6)],yd-1.0,yd+.4,.1)
for s in(Matrix(),MX):
    with b.push(s):
        b.prism('olive',[(DW-.1,D0-.6),(DW+1.9,D0-1.2),(DW+1.9,D1-1.4),(DW-.4,D1+1.4),(DW-1.6,D1+1.4),(DW-1.6,D1+.4),(DW-.1,D1-1.8)],yd-1.7,yd-.6,.12)
        for z in(8.4,10.7,13,15.3): vent(DW+.95,z,1.0,1.25,yd-1.7,'dark',6);bolts([(DW+.45,z+.9),(DW+1.45,z+.9)],yd-1.7,.07)
        # leaf: stepped plates
        zz=[(D0,3.1),(D0+3.1,3.1),(D0+6.2,3.1),(D0+9.3,3.0)]
        for i,(z,h) in enumerate(zz):
            t=(.9,1.5)[i%2]
            b.prism('wall',[(t if i%2 else .06,z+.05),(DW-.2,z+.05),(DW-.2,z+h-.05),(.06 if i%2 else t,z+h-.05)] if 0 else [(.06+(.55 if i%2 else 0),z+.05),(DW-.2,z+.05),(DW-.2,z+h-.05),(.06+(.55 if i%2 else 0),z+h-.05)],yd-1.35-(.12 if i%2 else 0),yd-.7,.09)
            y=yd-1.35-(.12 if i%2 else 0)
            b.prism('panel',[(1.4,z+.45),(5.3,z+.45),(5.9,z+1.0),(5.9,z+h-.5),(2.0,z+h-.5),(1.4,z+h-1.0)],y-.16,y,.05);bolts([(1.75,z+.8),(5.5,z+h-.85)],y-.16,.06)
            b.box('steel',(6.85,y-.14,z+h/2),(.9,.28,h*.5),.06);b.cyl('steel',(6.85,y-.36,z+.35),(6.85,y-.36,z+h-.35),.13,12);b.box('dark',(6.85,y-.36,z+h/2),(.5,.42,.5),.05)
            hatch(3.65,z+h/2,1.9,1.15,y-.16,'dark') if i%2 else vent(3.65,z+h/2,2.3,1.0,y-.16)
        hazard(.12,DW-.3,D0+.12,yd-1.38,.34)
b.box('blk',(0,yd-.75,(D0+D1)/2),(.16,.1,D1-D0),.01)
b.prism('dark',[(-2.9,12.9),(2.9,12.9),(3.4,13.5),(3.4,17.3),(2.7,18.1),(-2.7,18.1),(-3.4,17.3),(-3.4,13.5)],yd-1.95,yd-1.4,.09);b.prism('panel',[(-2.7,13.15),(2.7,13.15),(3.1,13.65),(3.1,17.15),(2.5,17.85),(-2.5,17.85),(-3.1,17.15),(-3.1,13.65)],yd-2.02,yd-1.9,.04);bolts([(q*2.75,z) for q in(-1,1) for z in(13.75,17.05)],yd-2.02,.09)
text('ARENA',0,13.95,yd-2.05,1.42,'sign');icon('arena',0,16.35,yd-2.05,2.0);hazard(-2.4,2.4,13.48,yd-2.02,.22,.03)
for q in(-1,1): light('SPOT',(q*3.5,yb-1.5,6.6),(1,.80,.55),1500,.3,Vector((-q*1.6,3.6,9)).to_track_quat('-Z','Y').to_matrix(),62);b.box('dark',(q*3.5,yb-1.5,6.35),(.7,.5,.4),.05)
# below the door: bulkhead that comes forward, lit doorway, balcony

for s in(Matrix(),MX):
    with b.push(s):
        b.prism('wall',[(3.5,0),(10.4,0),(10.4,5.2),(9.6,6.0),(3.2,6.0),(3.2,4.7),(2.6,4.1),(3.5,3.4)],yb,yb+5,.08)
        for x,w in((4.15,2.1),(6.35,1.9),(8.35,1.9)):
            plate(x-.0,.35,w,2.2,yb,2,('olive','panel'));plate(x,2.6,w,1.5,yb,2,('dark','panel'))
        b.prism('olive',[(2.9,0),(3.9,0),(3.9,3.5),(3.1,4.4),(3.1,4.9),(1.2,4.9),(1.2,4.3),(2.5,4.3),(2.9,3.9)],yb-.55,yb+.2,.09);hazard(1.1,3.0,4.62,yb-.55,.26)
        for z in(.5,1.5,2.5): b.box('dark',(3.4,yb-.58,z),(.55,.1,.6),.03)
        b.cyl('warm',(3.4,yb-.74,3.3),(3.4,yb-.74,3.65),.08,10);light('POINT',(3.4,yb-1.1,3.2),(1,.52,.18),70,.15)
        for x in(5.6,8.6): b.box('dark',(x,yb-.12,4.45),(.9,.24,.2),.04);b.box('warm',(x,yb-.14,4.34),(.7,.16,.04),.01);light('AREA',(x,yb-.35,4.2),(1,.55,.20),75,(.8,.2),Matrix.Rotation(-.35,3,'X'))
        text('GATE 07',7.2,5.1,yb-.02,.55)
        # corridor behind the doorway
        b.box('panel',(3.0,yb+2.7,2.1),(.3,5.2,4.4),.04)
        for q in range(3): b.prism('olive',[(1.9,0),(2.9,0),(2.9,4.3),(1.0,4.3),(1.0,3.9),(1.9,3.1)],yb+.7+q*1.6,yb+1.0+q*1.6,.05);b.box('tube',(2.78,yb+1.6+q*1.6,3.35),(.05,.9,.09),.01)
hazard(-1.2,1.2,4.62,yb-.55,.26);b.box('olive',(0,yb-.15,4.6),(2.6,.7,.55),.06)
b.box('panel',(0,yb+2.7,4.35),(6,5.2,.2),.03);b.box('tread',(0,yb+2.4,.0),(6,5.4,.12),.02);b.box('dark',(0,yb+5.1,2.1),(6,.3,4.4),.03)
with b.push(Tr((0,yb+4.9,2.0))):
    b.prism('olive',[(-1.6,-1.9),(1.6,-1.9),(1.9,-1.5),(1.9,1.3),(1.4,1.8),(-1.4,1.8),(-1.9,1.3),(-1.9,-1.5)],-.25,0,.08);b.prism('panel',[(-1.2,-1.6),(1.2,-1.6),(1.45,-1.3),(1.45,1.1),(1.1,1.45),(-1.1,1.45),(-1.45,1.1),(-1.45,-1.3)],-.42,-.2,.06);b.cyl('steel',(0,-.42,0),(0,-.62,0),.42,24,.04);b.box('dark',(0,-.6,0),(2.2,.12,.2),.03);hazard(-1.3,1.3,-1.2,-.42,.22)
light('AREA',(0,yb+2.4,4.1),(.93,.97,1),330,(2.2,4),Matrix.Identity(3));light('AREA',(0,yb-.4,3.6),(1,.93,.82),140,(2.6,.4),Matrix.Rotation(-.5,3,'X'))
b.box('grate',(0,yb-.9,6.05),(21,2.4,.1),.02);b.box('olive',(0,yb-2.05,5.98),(21,.18,.34),.04);b.box('dark',(0,yb+2.0,6.05),(21,4.4,.14),.03);rail(-10.3,10.3,6.1,yb-2.0)
for i in range(-5,6):
    x=i*2.0;b.prism('olive',[(-.08,0),(.08,0),(.08,.6),(-.08,.6)],0,0,.01) if 0 else b.box('olive',(x,yb-.95,5.75),(.12,2.1,.42),.03);b.box('yell',(x,yb-2.16,5.98),(.5,.04,.1),.01)
hazard(-10.3,10.3,5.55,yb-.02,.24)
# ======================= PILLARS (x=11.6, y=30) with tubes, arms and cables
for s in(Matrix(),MX):
    with b.push(s@Tr((12.2,29.5,0))):
        b.prism('olive',[(-1.9,0),(1.9,0),(1.9,3.4),(1.45,4.4),(1.45,17),(2.3,19.4),(2.3,24),(-2.3,24),(-2.3,19.4),(-1.45,17),(-1.45,4.4),(-1.9,3.4)],0,2.6,.14)
        b.prism('dark',[(-1.0,5.1),(1.0,5.1),(1.0,16.3),(.6,16.9),(-.6,16.9),(-1.0,16.3)],-.24,.1,.08);tubes(0,6.0,15.6,-.26)
        b.box('steel',(0,-.3,10.8),(.16,.3,10.2),.03)
        for z in(5.3,10.8,16.2): b.box('olive',(0,-.36,z),(2.2,.42,.55),.08);bolts([(-.85,z),(.85,z)],-.57,.08)
        for q in(-1,1):
            b.box('dark',(q*1.68,1.2,11),(.42,1.5,11.6),.08)
            for i in range(9): b.box('steel',(q*1.72,.42,6.2+i*1.15),(.34,.14,.5),.03)
            b.cyl('steel',(q*2.1,.6,4.5),(q*2.1,.6,18.8),.11,12);b.cyl('rub',(q*2.35,.9,3.5),(q*2.35,.9,19.4),.08,10)
        hatch(0,2.0,2.2,2.4,0,'dark');hazard(-1.8,1.8,3.75,-.02,.3);b.box('dark',(0,-.25,.35),(4.3,1.0,.7),.1);hazard(-2.1,2.1,.36,-.75,.36)
        # crane-like arm down to the floor
        a,c=Vector((-1.6,-.4,6.9)),Vector((-4.6,-3.6,1.1))
        for e in(0,.55): b.cyl('dark',a+Vector((e,0,0)),a.lerp(c,.55)+Vector((e,0,0)),.26,14,.04);b.cyl('steel',a.lerp(c,.5)+Vector((e,0,0)),c+Vector((e,0,0)),.15,14,.03);cable([a+Vector((e,-.25,.3)),a.lerp(c,.35)+Vector((e+.2,-.8,.4)),c+Vector((e,0,.8))],.045)
        b.box('olive',(a.x+.28,a.y+.15,a.z),(1.3,1.2,1.1),.12);b.box('olive',(c.x+.28,c.y,c.z-.3),(1.7,1.4,1.5),.14);b.box('dark',(c.x+.28,c.y,.12),(2.3,2.0,.26),.05);hazard(c.x-.5,c.x+1.06,c.z-.55,c.y-.70,.24)
        for i in range(6): sag((-2.2+i*.12,.2,19+.5*i),(-6.4-i*.9,-1+i*.7,21.6),1.4+R()*1.6,.045+.02*R())
        for i in range(3): cable([(2.3,.6,18.5-i),(2.9+i*.2,.2,16-i*.8),(2.45,.4,12-i),(2.8,.3,8-i*.6),(2.3,.4,4.6)],.05)
        beacon(-1.68,17.6,-.02,60)
# ======================= SIDE WALLS (local: x = depth along the wall, faces the room)
for s in(Matrix(),MX):
    with b.push(s@Tr((-21,0,0))@Rz(90)@MX):# local -y -> room, local x -> +y (mirrored so text stays right)
        pass
    F=s@Matrix(((0,-1,0,-21),(1,0,0,0),(0,0,1,0),(0,0,0,1)))
    F=s@Tr((-21,0,0))@Rz(90);ST=(('CAMPAIGN','camp',(.25,.55,1)),('EXPEDITION','exped',(1,.45,.12)),('SKILLS','prof',(.2,.85,1)),('QUESTS','quest',(1,.72,.25))) if s==Matrix() else (('WORKSHOP','work',(1,.62,.25)),('SHOP','store',(.35,1,.5)),('UPGRADE','upg',(.25,.6,1)),('BATTLE PASS','star',(1,.6,.15)))
    with b.push(F):
        b.box('dark',(14,.5,12),(68,.7,26),.02)
        for i in range(-2,4):
            x=12+i*7.4
            b.prism('olive',[(x-.75,0),(x+.75,0),(x+.75,15),(x+1.2,17),(x+1.2,24),(x-1.2,24),(x-1.2,17),(x-.75,15)],-1.5,.2,.12)
            b.box('dark',(x,-1.56,8),(.8,.2,13),.05);b.cyl('steel',(x+1.0,-.8,.2),(x+1.0,-.8,15),.12,12);b.cyl('steel',(x+1.3,-.7,.2),(x+1.3,-.7,15),.08,10);hazard(x-.74,x+.74,2.6,-1.5,.3)
            for z in(5,11.4): b.box('steel',(x,-1.7,z),(1.0,.2,.34),.04)
            xa,w=x+1.5,4.4
            if i==3: break
            for z0,h in((8.8,4.1),(13.2,4.6),(18,4.8)): plate(xa,z0,w,h,0)
            b.box('tread',(xa+w/2,-1.1,7.6),(w+2.2,2.6,.26),.05);b.box('olive',(xa+w/2,-2.35,7.6),(w+3.0,.2,.5),.05);hazard(xa-1.4,xa+w+1.4,7.6,-2.45,.26);rail(xa-1.3,xa+w+1.3,7.75,-2.3)
            ph('modular_airduct_rectangular_01_tripple_01',(xa-1.3,-1.1,14.7),(0,0,-90),2.2);ph('modular_airduct_rectangular_01_tripple_01',(xa+2.66,-1.1,14.7),(0,0,-90),2.2)
            k=2-i
            if not 0<=k<4:
                plate(xa,.2,w,3.4,0);plate(xa,3.7,w,3.6,0);continue
            nm,ik,col=ST[k];mt='g'+ik;MT[mt]=mats.emit(mt,col,7);c=xa+w/2
            # gate: deep frame, glowing room behind it, its things
            b.prism('olive',[(xa-.1,0),(xa+.45,0),(xa+.45,5.0),(xa+1.0,5.6),(xa+w-1.0,5.6),(xa+w-.45,5.0),(xa+w-.45,0),(xa+w+.1,0),(xa+w+.1,6.3),(xa-.1,6.3)],-1.15,.1,.08) if 0 else None
            for q in(-1,1):
                b.box('olive',(c+q*(w/2-.15),-.6,2.9),(.5,1.2,5.8),.08);b.box(mt,(c+q*(w/2-.47),-.95,2.9),(.05,.10,4.6),.01);b.box('dark',(c+q*(w/2-.15),-1.25,.6),(.62,.2,1.2),.05)
            b.box('olive',(c,-.6,6.1),(w+.2,1.2,1.1),.1);hazard(c-w/2+.2,c+w/2-.2,5.8,-1.2,.3);b.box(mt,(c,-.95,5.5),(w-1.0,.12,.05),.01)
            b.box('panel',(c,.12,2.7),(w-.5,.1,5.4),.03);b.box('dark',(c,.04,2.9),(w-1.2,.1,4.4),.04)
            for zz in(1.0,2.3,3.6): b.box('steel',(c,-.22,zz),(w-1.2,.5,.08),.015)
            for q in range(7): R0=R();b.box(random.choice(('olive','panel','dark')),(c-1.35+q*.45,-.22,(1.04,2.34,3.64)[q%3]+.2+.2*R0),(.36,.36,.4+.4*R0),.04);b.box(mt,(c-1.35+q*.45,-.42,(1.04,2.34,3.64)[q%3]+.22),(.2,.03,.05),.005)
            b.box(mt,(c,-.05,4.55),(w-1.6,.05,.5),.01)
            light('AREA',(c,-.9,5.2),col,260,(3,.6),Matrix.Rotation(.25,3,'X'));light('AREA',(c,-1.7,3.0),col,170,(3,3),Matrix.Rotation(math.radians(-90),3,'X'))
            beacon(x,13.6,-1.52,55)
    # hanging signs, they look at you
    for k,(nm,ik,col) in enumerate(ST):
        y=(26.8,19.4,12.0,4.6)[k]-.4;sg=(1.42,1.2,1.0,.92)[k];w=3.9;xc=-(17.8,19.2,19.3,19.3)[k]+w*sg/2;z=(10.5,10.1,9.5,8.95)[k]
        b=FG
        with b.push(s@Tr((xc,y,z))@Matrix.Scale(sg,4)):
            tx=lambda X:X
            b.box('dark',(0,.12,0),(w,.3,1.95),.06);b.box('olive',(0,.12,1.02),(w+.2,.42,.16),.03);b.box('olive',(0,.12,-1.02),(w+.2,.42,.16),.03);b.box('panel',(0,-.03,0),(w-.2,.06,1.75),.02);b.box('g'+ik,(0,-.10,-.84),(w-.5,.03,.07),.008)
            for q in(-1,1): b.box('steel',(q*w*.36,.12,1.5),(.1,.1,.9),.02);b.box('olive',(q*(w/2+.02),.12,0),(.16,.42,2.1),.03)
            b.box('steel',(-1.2,.12,1.95),(w+(3.4 if k==0 else 2.2),.16,.16),.03)
            glyph(ik,0,.38,-.08,.86)
            t=text(nm,0,-.66,-.08,.66,'sign');bpy.context.view_layer.update();t.data.size*=min(1,3.5/max(.1,t.dimensions.x/sg))
            light('AREA',(0,-1.2,1.0),col,12,(3,.2),Matrix.Rotation(-.9,3,'X'))
        b=BG
# ======================= CEILING
b.box('dark',(0,15,24.6),(66,60,.6),.02)
for i in range(6):
    y=8+i*5.2;b.box('dark',(0,y,22.6),(44,.9,1.1),.1);b.box('olive',(0,y-.1,22.0),(44,1.1,.2),.05)
    for k in range(-10,11): b.box('dark',(k*2.1,y,23.5),(.18,.7,1.9),.03,rot=Matrix.Rotation(.75 if k%2 else -.75,3,'Y'))
for x in(-15.5,-5.4,5.4,15.5): b.box('dark',(x,18,21.6),(.8,40,.7),.08);b.cyl('steel',(x+.9,0,22.3),(x+.9,38,22.3),.22,14)
for x,s0 in((-9.2,2.6),(9.2,2.6)):
    for i in range(7): ph('modular_airduct_circular_triple',(x,8+i*3.6,20.6),(0,0,0),s0*1.35)
for i in range(9): sag((-14+i*3.4,17+R()*8,21.7),(-12+i*3.2,24+R()*6,21.7),1+R()*2,.05)
for x,y in((-6.6,16),(6.6,16),(-10.5,25),(10.5,25)): flood((x,y,20.6),0,0,3000)
flood((0,20,21),0,0,2200,False)
crane=[k for k in PH if 'crane' in k.lower()];print('crane parts',crane,[tuple(round(max(v.co[i] for v in PH[k].vertices)-min(v.co[i] for v in PH[k].vertices),1) for i in range(3)) for k in crane])
# ======================= FLOOR
for ix in range(-7,8):
    for iy in range(-5,11):
        x,y=ix*3.2,iy*3.6+1.8;m='floor' if (ix+iy)%5 else 'tread';b.box(m,(x,y,-.1),(3.14,3.54,.2),.035)
        if (ix*7+iy*3)%6==0: b.box('dark',(x,y,.0),(1.5,.9,.05),.02);[b.box('steel',(x-.5+q*.25,y,.03),(.08,.7,.03),.008) for q in range(5)]
b.box('blk',(0,16,-.3),(60,60,.2),.01)
for sx in(-1,1):
    for iy in range(14):
        y=-4+iy*2.6
        if y<31: b.box('dark',(sx*4.2,y,.02),(.42,1.5,.08),.02);b.box('yell',(sx*4.2,y,.06),(.2,1.15,.04),.01)
    b.box('yel',(sx*4.9,13,.008),(.14,37,.012),.002);b.box('yel',(sx*15.6,16,.008),(.18,44,.012),.002)
    with b.push(Tr((sx*4.9,0,0))): pass
def stage(cx,cy,r,h,col='white',main=False,turn=0):
    """fixed eight-sided base + dark gap with rollers + round disc on a gear ring that turns"""
    n=8;P=lambda q,o=22.5:[(q*math.cos(math.radians(o+i*45)),q*math.sin(math.radians(o+i*45))) for i in range(n)]
    def slab(m,r0,z0,z1,ch):
        a=P(r0-ch);c=P(r0);V=[(x,y,z0) for x,y in c]+[(x,y,z1-ch) for x,y in c]+[(x,y,z1) for x,y in a];F=[tuple(range(16,24))];E=[0]
        for i in range(8): j=(i+1)%8;F+=[(i,j,8+j,8+i),(8+i,8+j,16+j,16+i)];E+=[0,1]
        b.add(m,V,F,E,.5)
    bh=h*.46;R0=r*.90
    with b.push(Tr((cx,cy,0))):
        slab('dark',r+.75,0,bh*.55,.06);slab('olive',r+.35,bh*.55,bh,.07)
        for i in range(8):
            with b.push(Rz(i*45)):
                ap=(r+.35)*math.cos(math.radians(22.5));w=(r+.35)*math.sin(math.radians(22.5))*2
                hazard(-w*.32,w*.32,bh*.78,-ap-.01,bh*.3,.03)
                for q in(-1,1): b.box('dark',(q*w*.42,-ap+.16,bh+.05),(.3,.34,.2),.05);b.box('redl' if main else 'warm',(q*w*.42,-ap-.02,bh+.06),(.12,.03,.06),.008)
        # the gap: slim neck, light behind the rollers
        b.cyl('blk',(0,0,bh),(0,0,h*.72),R0-.62,72);b.cyl('yell' if main else 'warm',(0,0,bh+.03),(0,0,bh+.075),R0-.50,72)
        k=28 if main else 22
        for i in range(k):
            a=2*math.pi*i/k;c,s=math.cos(a),math.sin(a);b.cyl('steel',((R0-.42)*c,(R0-.42)*s,h*.60),((R0-.12)*c,(R0-.12)*s,h*.60),h*.115,12,.015)
        with b.push(Rz(turn)):
            b.cyl('steel',(0,0,h*.725),(0,0,h*.825),R0+.055,96,.01)
            b.cyl('dark',(0,0,h*.72),(0,0,h*.83),R0-.1,72,.02);b.cyl('olive',(0,0,h*.83),(0,0,h),R0+.05,96,.06)
            b.cyl('tread',(0,0,h),(0,0,h+.035),R0-.34,96,.02);b.cyl('dark',(0,0,h+.035),(0,0,h+.05),R0*.60,72,.01);b.cyl('panel',(0,0,h+.05),(0,0,h+.085),R0*.56,72,.025);b.cyl('steel',(0,0,h+.085),(0,0,h+.11),R0*.16,40,.02)
b=FG
stage(0,11,5.0,1.15,main=True,turn=12);stage(-10.4,19.5,3.7,.95,turn=-20);stage(10.4,19.5,3.7,.95,turn=20)
for q in(-1,1): b.box('olive',(q*1.65,5.0,.36),(.2,1.7,.72),.05)
for i in range(3): b.box('tread',(0,5.5-i*.5,(.78-i*.26)/2),(3.1,.52,.78-i*.26),.03);b.box('yel',(0,5.235-i*.5,.74-i*.26),(2.6,.02,.05),.006)
# props
def crate(x,y,z,w,d,h,r=0,m='olive'):
    with b.push(Tr((x,y,z))@Rz(r)):
        b.box('dark',(0,0,h/2),(w-.08,d-.08,h-.08),.03)
        for sx in(-1,1):
            for sy in(-1,1): b.box(m,(sx*(w/2-.08),sy*(d/2-.08),h/2),(.18,.18,h),.035)
            b.box(m,(0,sx*(d/2-.08),h-.09),(w,.18,.18),.035);b.box(m,(0,sx*(d/2-.08),.09),(w,.18,.18),.035);b.box(m,(sx*(w/2-.08),0,h-.09),(.18,d,.18),.035)
        b.box(m,(0,-d/2+.05,h/2),(w*.62,.08,h*.5),.03);b.box('yell',(w*.2,-d/2,h*.6),(.12,.02,.05),.005)
for x,y,z,w,d,h,r,m in((-17.6,23,0,2.4,1.8,1.6,8,'olive'),(-17.5,23.1,1.6,1.9,1.5,1.2,-6,'panel'),(-15.4,24.6,0,1.6,1.6,1.4,20,'panel'),(17.3,24.5,0,2.6,1.8,1.7,-9,'panel'),(15.4,26.2,0,1.5,1.5,1.3,14,'olive'),(17.6,21.6,0,1.7,1.5,1.3,-20,'olive'),(-6.4,31.2,0,1.8,1.2,1.1,3,'olive')): crate(x,y,z,w,d,h,r,m)
ph('portable_generator',(6.4,30.8,0),(0,0,160),2.0);ph('utility_box_01',(-8.8,yb-.6,0),(0,0,0),1.5);ph('utility_box_02',(9.2,yb-.6,0),(0,0,0),1.5)
for sx in(-1,1):# warning masts
    x,y=sx*7.6,24.5;b.prism('dark',[(x-.7,0),(x+.7,0),(x+.22,1.6),(x+.14,5.4),(x-.14,5.4),(x-.22,1.6)],y-.3,y+.3,.05);b.cyl('steel',(x,y,5.3),(x,y,7.3),.045,8)
    for i in range(6): b.box('redl',(x,y-.32,1.9+i*.55),(.07,.04,.14),.01)
    b.cyl('redl',(x,y,7.25),(x,y,7.5),.07,10);light('POINT',(x,y-.6,3.4),(1,.05,.02),26,.2)
b=BG
n0=set(bpy.data.objects);BG.build(MT);n1=set(bpy.data.objects);FG.build(MT);fgO+=list(set(bpy.data.objects)-n1)
# ======================= light and camera
light('AREA',(0,3,17),(.90,.95,1),1500,(7,5),Matrix.Rotation(-.42,3,'X').inverted());light('AREA',(0,17,14.5),(.86,.93,1),900,(9,2),Matrix.Rotation(-.55,3,'X'))
for x in(-10.4,10.4): light('SPOT',(x,17,17),(.92,.96,1),2600,.5,Matrix.Rotation(.05,3,'X'),46)
light('AREA',(-14,20,3.5),(1,.55,.22),110,(4,1),Matrix.Rotation(1.2,3,'Y'));light('AREA',(14,20,3.5),(1,.55,.22),110,(4,1),Matrix.Rotation(-1.2,3,'Y'))
light('AREA',(0,24,21),(.75,.86,1),2300,(24,3),Matrix.Rotation(.55,3,'X'))
for s in(-1,1): light('AREA',(s*9,20,19.5),(.72,.84,1),1100,(3,16),Matrix.Rotation(math.radians(-s*62)*-1,3,'Y'))
for q in(-1,1): light('AREA',(q*12,6,18),(.85,.92,1),900,(4,14),Matrix.Rotation(math.radians(q*50),3,'Y'));light('AREA',(q*11,-3,15),(.85,.92,1),350,(4,6),Matrix.Rotation(math.radians(q*50),3,'Y'))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.45,.6,1);w.node_tree.nodes['Background'].inputs[1].default_value=.018
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;PA=arg.get('cam','pano');CY=-13.5;o.location=(0,CY,4.15);o.rotation_euler=(math.pi/2,0,0);c.clip_end=200
if PA=='pano':
    c.type='PANO';c.panorama_type='EQUIRECTANGULAR';c.longitude_min=math.radians(-62);c.longitude_max=math.radians(62);c.latitude_min=math.radians(-30);c.latitude_max=math.radians(30)
else: c.angle=math.radians(60);o.rotation_euler[2]=math.radians(float(arg.get('yaw',0)))
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=5;C.diffuse_bounces=3;C.glossy_bounces=3;C.transparent_max_bounces=12;C.sample_clamp_indirect=4;C.caustics_reflective=False;C.caustics_refractive=False
S.render.resolution_x=W;S.render.resolution_y=W*60//124 if PA=='pano' else W*9//16;S.render.threads_mode='AUTO';S.render.use_persistent_data=False
vl=S.view_layers[0];vl.use_pass_z=True;LY=arg.get('layer','all')
if LY=='bg':
    for q in fgO: q.visible_camera=False
if LY=='fg':
    S.render.film_transparent=True;fs=set(fgO)
    for q in bpy.data.objects:
        if q.type in('MESH','CURVE','FONT') and q not in fs: q.is_holdout=True
print('fg objects',len(fgO))
I=S.render.image_settings
try: I.media_type='MULTI_LAYER_IMAGE'
except Exception as e: print(e)
I.file_format='OPEN_EXR_MULTILAYER';I.color_depth='16';S.render.filepath='/tmp/hg/'+arg.get('out','out')
if arg.get('save'): bpy.ops.wm.save_as_mainfile(filepath='/tmp/hg/hangar.blend')
bpy.ops.render.render(write_still=True);print('rendered')
