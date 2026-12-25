"""The secret boss as a real 3D model (after torso88) for the black and white film (Blender: pip install bpy, Cycles on the CPU).
python boss3d.py OUTDIR shot[,shot] [scale] [samples]   shots: far mid low face eye jaw   (jaw = 16 pictures from the side, the mouth opens)
Colour = only the eyes; alpha = his outline."""
import bpy,sys,math,bmesh
from mathutils import Vector,Matrix,Euler
OUT=sys.argv[1];SH=sys.argv[2].split(',');SC=float(sys.argv[3]) if len(sys.argv)>3 else .4;SP=int(sys.argv[4]) if len(sys.argv)>4 else 24
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;V=Vector
def emit(n,col,s):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=col+(1,);e.inputs[1].default_value=s;t.links.new(e.outputs[0],o.inputs[0]);return m
import os
_e=open(os.path.dirname(os.path.abspath(__file__))+'/eye3d.py').read();exec(_e[_e.index('def nt(n)'):_e.index('bpy.ops.mesh.primitive_uv_sphere_add')].replace("_strength","_strength"));RED=m;b.inputs['Emission Strength'].default_value=1.5
BLK=PL=DK=HO=TO=FL=emit('blk',(0,0,0),0)  # only his outline counts

def obj(me,m,p=None,bev=0,sm=False):
    o=bpy.data.objects.new('o',me);sc.collection.objects.link(o);me.materials.append(m);o.parent=p
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE';q.angle_limit=.35
    for f in me.polygons:f.use_smooth=sm
    return o
def hull(P,m,p=None,mir=False,bev=.022):
    out=[]
    for s in((1,-1) if mir else (1,)):
        b=bmesh.new();[b.verts.new((x*s,y,z)) for x,y,z in P];r=bmesh.ops.convex_hull(b,input=b.verts);bmesh.ops.delete(b,geom=[g for g in r['geom_interior'] if isinstance(g,bmesh.types.BMVert)],context='VERTS');bmesh.ops.dissolve_limit(b,angle_limit=.03,verts=b.verts,edges=b.edges);me=bpy.data.meshes.new('h');b.to_mesh(me);b.free();out.append(obj(me,m,p,bev))
    return out
def both(P):return [(x,y,z) for x,y,z in P]+[(-x,y,z) for x,y,z in P]
def tube(path,rad,m,p=None,n=20,lip=0,cap=True,sq=(1,1)):
    "skin of circles along a path; lip = ridged like the horns"
    b=bmesh.new();R=[];up=V((0,0,1));L=len(path)
    ring=[]
    for i in range(L):
        a=V(path[max(0,i-1)]);c=V(path[min(L-1,i+1)]);ring.append((V(path[i]),(c-a).normalized(),rad[i]))
        if lip and i<L-1:ring.append((V(path[i]).lerp(V(path[i+1]),.86),(c-a).normalized(),rad[i+1]*(1+lip)))
    for q,d,r in ring:
        x=d.cross(up if abs(d.z)<.95 else V((0,1,0))).normalized();y=x.cross(d).normalized();R.append([b.verts.new(q+x*math.cos(k/n*math.tau)*r*sq[0]+y*math.sin(k/n*math.tau)*r*sq[1]) for k in range(n)])
    for u,v in zip(R,R[1:]):
        for k in range(n):b.faces.new((u[k],u[(k+1)%n],v[(k+1)%n],v[k]))
    if cap:b.faces.new(R[0][::-1]);b.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new('t');b.to_mesh(me);b.free();return obj(me,m,p,0,not lip)
def bez(P,n):
    P=[V(q) for q in P];o=[]
    for i in range(n+1):
        t=i/n;Q=P[:]
        while len(Q)>1:Q=[a.lerp(b_,t) for a,b_ in zip(Q,Q[1:])]
        o.append(Q[0])
    return o
def tooth(p,l,r,d=(0,0,-1),bend=(0,0,0),par=None):
    d=V(d).normalized();Q=[V(p)+d*l*t+V(bend)*l*t*t for t in(0,.25,.5,.75,.93,1)];tube(Q,[r,r*.9,r*.7,r*.44,r*.17,.002],TO,par,14)
E_=lambda n:(lambda o:(sc.collection.objects.link(o),o)[1])(bpy.data.objects.new(n,None))
root=E_('root');head=E_('head');head.parent=root;jaw=E_('jaw');jaw.parent=head;jaw.location=(0,.02,-.42)
# ---- skull
hull(both([(.62,.75,.72),(.74,.35,.42),(.52,-.12,.80),(.0,-.18,1.0),(.0,.95,.95),(.72,.95,-.1),(.66,.2,-.35)]),DK,head,bev=.03)
hull([(.10,-.50,.92),(.56,-.18,1.02),(.80,.28,.80),(.70,.62,.98),(.12,.42,1.13),(.14,-.42,1.02),(.60,-.10,.86)],PL,head,True)          # crown plates
hull([(.17,-.93,.30),(.21,-.90,.44),(.62,-.52,.82),(.96,-.10,.92),(.98,-.06,.70),(.60,-.60,.55),(.20,-.86,.24),(.72,-.05,.92),(.30,-.55,.62)],PL,head,True) # angry brows
hull([(.98,-.12,.88),(1.06,.25,.80),(1.02,.30,.12),(.86,-.26,-.05),(.80,-.34,.46),(.78,.3,.3)],PL,head,True)        # temples
hull([(.36,-.86,.10),(.60,-.60,.17),(.86,-.27,-.02),(.92,-.05,-.42),(.70,-.38,-.46),(.42,-.80,-.18),(.55,-.2,-.1)],PL,head,True) # cheeks
hull([(1.02,.28,.10),(1.08,.5,-.1),(.98,.45,-.85),(.84,.02,-.72),(.88,-.04,-.42),(.7,.5,-.3)],DK,head,True)           # jaw joints
for s in(1,-1):
    for z,y in((-.05,.42),(-.45,.36)):
        c=[(s*(1.0+d),y,z) for d in(0,.09,.12)];tube(c,[.17,.17,.13],PL,head,28);tube([(s*1.10,y,z),(s*1.135,y,z)],[.095,.095],BLK,head,24)
# eyes: slanted almonds deep under the brows
def eyes(par):
    for s in(1,-1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1);o=bpy.context.object;o.scale=(.165,.09,.062);o.rotation_euler=(.1,-s*.62,s*.42);o.location=(s*.50,-.615,.345);o.parent=par;o.data.materials.append(RED);o['eye']=1
        for f in o.data.polygons:f.use_smooth=True
        hull([(s*x,y,z) for x,y,z in[(.30,-.70,.16),(.72,-.40,.30),(.74,-.36,.58),(.34,-.66,.42),(.5,-.2,.3)]],BLK,par,bev=0)
eyes(head)
# ridged snout
path=bez([(0,-.05,1.02),(0,-.62,.98),(0,-1.05,.52),(0,-1.38,.12)],9)
tube(path,[.27,.275,.27,.262,.25,.238,.226,.215,.205,.2],HO,head,36,.10,True,(1.0,.72))
for i in range(1,9):
    q=path[i]
    for s in(1,-1):hull([(s*.17,q.y+.02,q.z-.02),(s*.33,q.y+.12,q.z-.12),(s*.31,q.y-.04,q.z-.2),(s*.15,q.y-.09,q.z-.12),(s*.2,q.y+.05,q.z-.25)],PL,head,bev=.012)
hx=lambda r,y,z0:[(math.cos(k/6*math.tau+math.pi/6)*r,y,math.sin(k/6*math.tau+math.pi/6)*r*.86+z0) for k in range(6)]
hull(hx(.235,-1.42,-.03)+hx(.27,-1.24,-.0),PL,head);hull(hx(.165,-1.445,-.03)+hx(.165,-1.40,-.03),BLK,head,bev=0)
for r in(.13,.085,.04):
    for k in range(6):
        a=hx(r,-1.452,-.03);tube([a[k],a[(k+1)%6]],[.0075]*2,DK,head,6)
# upper jaw + teeth
hull(both([(.24,-1.36,-.10),(.26,-1.30,-.30),(.62,-.45,-.52),(.72,-.35,-.25),(.40,-.80,.06),(.60,-.1,-.5),(.0,-1.40,-.28)]),PL,head)
hull(both([(.20,-1.22,-.30),(.52,-.42,-.56),(.5,.2,-.5),(.0,-1.2,-.33)]),BLK,head,bev=0)
for s in(1,-1):
    tooth((s*.215,-1.315,-.27),.62,.075,(s*.05,-.12,-1),(0,.24,0),head)
    tooth((s*.085,-1.36,-.28),.24,.045,(0,-.05,-1),(0,.1,0),head)
    for k in range(8):
        t=(k+.7)/8;tooth((s*(.265+.36*t),-1.22+.80*t,-.31-.22*t),(.27,.34,.24,.30,.22,.27,.2,.16)[k],.046,(s*.05,-.08,-1),(0,.1,0),head)
# lower jaw (turns around its joint)
J=lambda P:[(x,y-.02,z+.42) for x,y,z in P]
hull(J(both([(.20,-1.17,-.98),(.24,-1.12,-.80),(.60,-.36,-.72),(.70,.05,-.62),(.72,.1,-.95),(.56,-.30,-1.12),(.18,-1.05,-1.20),(.0,-1.22,-.92),(0,-1.08,-1.24)])),PL,jaw)
hull(J(both([(.18,-1.08,-.79),(.52,-.34,-.69),(.5,.1,-.62),(0,-1.1,-.80)])),BLK,jaw,bev=0)
hull(J([(.16,-1.20,-1.03),(.30,-.98,-1.0),(.62,-.32,-.98),(.60,-.28,-1.16),(.26,-.95,-1.2)]),PL,jaw,True)
for s in(1,-1):
    x,y,z=J([(s*.17,-1.12,-.82)])[0];tooth((x,y,z),.44,.062,(s*.05,-.16,1),(0,.2,0),jaw)
    for k in range(8):
        t=(k+.6)/8;x,y,z=J([(s*(.235+.34*t),-1.02+.70*t,-.80+.10*t)])[0];tooth((x,y,z),(.2,.27,.2,.25,.17,.22,.16,.13)[k],.041,(s*.04,-.05,1),(0,.08,0),jaw)
# horns
for s in(1,-1):
    P=bez([(s*.55,.10,.98),(s*.95,.25,1.45),(s*1.15,.65,2.15),(s*.95,1.35,2.95)],22);tube(P,[.235*(1-i/22)**.8+.004 for i in range(23)],HO,head,28,.07)
    P=bez([(s*.86,.32,.75),(s*1.28,.45,.9),(s*1.55,.75,1.25),(s*1.62,1.2,1.75)],16);tube(P,[.13*(1-i/16)**.8+.003 for i in range(17)],HO,head,22,.07)
    tube(bez([(s*.45,.15,.95),(s*.55,.1,1.0),(s*.62,.13,1.08)],2),[.30,.29,.25],PL,head,28)
# neck, body
hull(both([(.75,.6,-.2),(.95,1.5,.6),(1.25,1.6,-1.2),(1.0,.35,-1.45),(.6,.2,-1.1)]),DK,root,bev=.05)
for s in(1,-1):
    for x,y in((.42,.05),(.62,.2)):tube([(s*x,y,-.7),(s*x*1.1,y+.25,-1.9)],[.085,.085],PL,root,18)
hull(both([(.62,-.05,-1.35),(1.0,.2,-1.25),(1.05,.4,-1.9),(.5,-.2,-1.95),(.55,.6,-1.4)]),PL,root,bev=.03)
# only the torso (owner, 25 Dec): no guns, no legs
def cam(loc,tgt,lens,roll=0):
    c=bpy.data.cameras.new('c');c.lens=lens;c.clip_start=.02;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=((V(tgt)-V(loc)).to_track_quat('-Z','Y')).to_euler();o.rotation_euler.rotate_axis('Z',roll);sc.camera=o
sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=SP;c.use_denoising=True;c.max_bounces=1;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
r=sc.render;r.film_transparent=True;r.resolution_x=int(1920*1.12*SC);r.resolution_y=int(1080*1.12*SC);r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND':n.inputs[0].default_value=(0,0,0,1);n.inputs[1].default_value=0
def go(n):r.filepath=f'{OUT}/{n}.png';bpy.ops.render.render(write_still=True);print('DONE',n,flush=True)
def setj(a):jaw.rotation_euler=(a,0,0)
def clean():
    for o in list(bpy.data.objects):
        if o.type in('LIGHT','CAMERA'):bpy.data.objects.remove(o)
# no light at all (owner: only his shape, pitch black, grain, red eyes). The pictures hold his outline (alpha) and the burning eyes
for s in SH:
    clean();setj(.18);head.rotation_euler=(0,0,0);root.rotation_euler=(0,0,0)
    if s=='far':cam((0,-13.5,-1.6),(0,0,.35),46);go(s)
    if s=='mid':cam((-2.6,-8.6,-1.7),(0.05,0,.05),44,.07);root.rotation_euler=(0,0,-.12);go(s)
    if s=='low':cam((.5,-6.4,-2.5),(0,.2,.55),24,-.05);go(s)
    if s=='face':cam((0,-7.4,.05),(0,0,.42),52);go(s)
    if s=='eye':cam((.78,-3.1,.52),(.49,-.6,.36),110,.06);go(s)
    if s=='jaw':
        for i in range(16):
            t=i/15;e=t*t*(3-2*t);setj(.0+.66*e);head.rotation_euler=(-.05-.16*e,0,0);cam((7.6,-2.3,-.5),(0,-.15,.42),52);go(f'jaw{i:02d}')
