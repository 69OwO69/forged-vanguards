"""Battle emotes: 3D robot heads with a screen face. python heads.py OUTDIR [size] [samples]"""
import bpy,sys,math
from mathutils import Vector
OUT=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 320;SP=int(sys.argv[3]) if len(sys.argv)>3 else 48
def M(n,c,met=0,ro=.4,em=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=ro
    if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
    return m
def box(sz,loc,mat,bev=.1,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    d=o.modifiers.new('b','BEVEL');d.width=bev;d.segments=6;o.data.materials.append(mat);bpy.ops.object.shade_smooth();return o
def cyl(r,h,loc,mat,rot=(0,0,0),bev=.03):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=loc,rotation=rot,vertices=64);o=bpy.context.object;d=o.modifiers.new('b','BEVEL');d.width=bev;d.segments=4;o.data.materials.append(mat);bpy.ops.object.shade_smooth();return o
def ball(r,loc,mat,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=48,ring_count=24);o=bpy.context.object;o.scale=sc;o.data.materials.append(mat);bpy.ops.object.shade_smooth();return o
Y=-.93
def line(pts,mat,w=.055,cyc=False):
    c=bpy.data.curves.new('l','CURVE');c.dimensions='3D';c.bevel_depth=w;c.bevel_resolution=6;s=c.splines.new('NURBS' if len(pts)>2 else 'POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(q[0],Y,q[1],1)
    if len(pts)>2:s.order_u=3;s.use_endpoint_u=not cyc
    s.use_cyclic_u=cyc;c.use_fill_caps=True;o=bpy.data.objects.new('l',c);o.data.materials.append(mat);bpy.context.collection.objects.link(o)
    for q in (pts[0],pts[-1]) if not cyc else ():ball(w,(q[0],Y,q[1]),mat)
def arc(x,z,r,a,b,mat,w=.055,sx=1):line([(x+sx*r*math.cos(math.radians(a+(b-a)*k/14)),z+r*math.sin(math.radians(a+(b-a)*k/14))) for k in range(15)],mat,w)
def shape(pts,mat,y=Y,d=.05):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=d;c.bevel_depth=0 if len(pts)>40 else .02;s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for p,q in zip(s.points,pts):p.co=(q[0],q[1],0,1)
    o=bpy.data.objects.new('s',c);o.rotation_euler=(math.pi/2,0,0);o.location=(0,y,0);o.data.materials.append(mat);bpy.context.collection.objects.link(o);return o
heart=lambda x,z,s:[(x+s*16*math.sin(t)**3/16,z+s*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16) for t in [i*math.pi*2/48 for i in range(48)]]
# name: body colour, screen colour, face
def f_laugh(g,x):
    for s in(-1,1):line([(s*.62,.42),(s*.34,.26),(s*.62,.1)],g,.06)
    shape([(-.42,-.12),(.42,-.12)]+[(.42*math.cos(math.radians(-a)),-.12+.44*math.sin(math.radians(-a))) for a in range(12,180,12)],g)
def f_cry(g,x):
    for s in(-1,1):arc(s*.42,.12,.2,20,160,g);line([(s*.42,.02),(s*.44,-.2),(s*.42,-.46)],x['blue'],.08)
    arc(0,-.52,.28,25,155,g)
def f_angry(g,x):
    for s in(-1,1):line([(s*.68,.42),(s*.2,.2)],g,.075);ball(.12,(s*.42,Y,.08),g,(1,.4,1))
    line([(-.4,-.36),(-.2,-.24),(0,-.36),(.2,-.24),(.4,-.36)],g)
def f_cool(g,x):
    shape([(-1.12,.46),(1.12,.46),(1.02,.02),(.8,-.14),(.3,-.14),(.12,.18),(-.12,.18),(-.3,-.14),(-.8,-.14),(-1.02,.02)],x['black'],Y-.13,.09);
    for a in(-.8,-.62,.36,.54):
        c=bpy.data.curves.new('h','CURVE');c.dimensions='3D';c.bevel_depth=.026;q=c.splines.new('POLY');q.points.add(1);q.points[0].co=(a,Y-.24,.34,1);q.points[1].co=(a+.2,Y-.24,.02,1);o=bpy.data.objects.new('h',c);o.data.materials.append(x['white']);bpy.context.collection.objects.link(o)
    line([(-.22,-.36),(.1,-.4),(.36,-.24)],g)
def f_wow(g,x):
    for s in(-1,1):arc(s*.4,.2,.17,0,359,g)
    ball(.2,(0,Y,-.32),g,(1,.35,1.25))
def f_sleep(g,x):
    for s in(-1,1):arc(s*.42,.2,.2,200,340,g)
    ball(.1,(.05,Y,-.28),g,(1,.4,1))
    for a,b,q in((1.16,1.24,.19),):line([(a-q,b+q),(a+q,b+q)],x['white'],.05);line([(a+q,b+q),(a-q,b-q)],x['white'],.05);line([(a-q,b-q),(a+q,b-q)],x['white'],.05)
def f_love(g,x):
    for s in(-1,1):shape(heart(s*.42,.16,.27),x['red'])
    arc(0,-.12,.34,205,335,g)
def f_gg(g,x):
    for s in(-.42,.42):line([(s+.27,.24),(s+.05,.36),(s-.27,.2),(s-.3,-.02),(s-.24,-.27),(s+.05,-.36),(s+.27,-.26)],g,.085);line([(s+.27,-.27),(s+.27,-.02)],g,.085);line([(s+.27,-.02),(s+.03,-.02)],g,.085)
E=[('laugh',(.95,.55,.03),(1,.85,.2),f_laugh),('cool',(.05,.3,.85),(.35,.9,1),f_cool),('wow',(.5,.14,.8),(.95,.75,1),f_wow),('love',(.95,.2,.42),(1,.75,.85),f_love),('gg',(.08,.6,.16),(.5,1,.5),f_gg),('cry',(.12,.42,.8),(.6,.9,1),f_cry),('angry',(.8,.05,.03),(1,.4,.12),f_angry),('sleep',(.2,.24,.36),(.7,.8,1),f_sleep)]
for n,bc,gc,fn in[e for e in E if len(sys.argv)<5 or e[0] in sys.argv[4]]:
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    B=M('b',bc,.25,.28);D=M('d',(.02,.025,.035),.3,.25);G=M('g',tuple(v**1.6 for v in gc),0,.4,1.5);S=M('s',(.45,.48,.52),.95,.25);x={'blue':M('bl',(.15,.6,1),0,.3,1.4),'black':M('bk',(.02,.05,.16),.5,.1),'white':M('w',(1,1,1),0,.3,1.6),'red':M('r',(1,.03,.1),0,.3,1.6)}
    box((2.3,1.7,1.85),(0,0,0),B,.34);box((1.98,.3,1.42),(0,-.78,.02),D,.13)
    for s in(-1,1):cyl(.34,.34,(s*1.24,0,0),S,(0,math.pi/2,0),.07);cyl(.2,.46,(s*1.26,0,0),B,(0,math.pi/2,0),.05)
    cyl(.07,.55,(0,0,1.12),S);ball(.17,(0,0,1.45),G)
    fn(G,x)
    for nm,e,sz,loc,c in(('k',320,3,(-3.5,-5,5),(1,.97,.92)),('f',110,5,(5,-4,1),(.7,.82,1)),('r',330,3,(2.5,5,4),(1,1,1))):
        l=bpy.data.lights.new(nm,'AREA');l.energy=e;l.size=sz;l.color=c;o=bpy.data.objects.new(nm,l);o.location=loc;o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.6,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.35
    cd=bpy.data.cameras.new('c');cd.lens=66;co=bpy.data.objects.new('c',cd);co.location=(-1.5,-6.6,1.1);co.rotation_euler=(Vector((.03,0,.2))-co.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(co);sc.camera=co
    sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=SP;c.use_denoising=True;c.use_adaptive_sampling=True;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=N;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
    sc.render.filepath=f'{OUT}/{n}.png';bpy.ops.render.render(write_still=True)
