"""A real 3D eye, only the ball, no lids (owner): python eye3d.py OUTDIR [size] [samples]  -> ball.png. The game cuts the shape and lets it open and close."""
import bpy,sys,math,bmesh
from mathutils import Vector as V
OUT=sys.argv[1];SZ=int(sys.argv[2]) if len(sys.argv)>2 else 256;SP=int(sys.argv[3]) if len(sys.argv)>3 else 24
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def nt(n):m=bpy.data.materials.new(n);m.use_nodes=True;m.node_tree.nodes.clear();return m,m.node_tree
class G:
    def __init__(s,t):s.t=t
    def n(s,k,**i):
        q=s.t.nodes.new('ShaderNode'+k)
        for a,b in i.items():
            if a.startswith('_'):setattr(q,a[1:],b)
        return q
    def l(s,a,b):s.t.links.new(a,b)
    def m(s,op,a,b=0.,c=None):
        q=s.t.nodes.new('ShaderNodeMath');q.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if hasattr(v,'links'):s.l(v,q.inputs[i])
            else:q.inputs[i].default_value=v
        return q.outputs[0]
    def ramp(s,f,st):
        q=s.t.nodes.new('ShaderNodeValToRGB');e=q.color_ramp.elements
        while len(e)<len(st):e.new(.5)
        for a,(p,c) in zip(e,st):a.position=p;a.color=tuple(c)+(1,)
        s.l(f,q.inputs[0]);return q.outputs[0]
# ball: looks along -Y
m,t=nt('ball');g=G(t);tc=g.n('TexCoord');xyz=g.n('SeparateXYZ');g.l(tc.outputs['Object'],xyz.inputs[0]);x,y,z=xyz.outputs
r=g.m('SQRT',g.m('ADD',g.m('MULTIPLY',x,x),g.m('MULTIPLY',z,z)));ang=g.m('ARCTAN2',z,x)
cs=g.n('CombineXYZ');g.l(g.m('MULTIPLY',g.m('COSINE',ang),7.),cs.inputs[0]);g.l(g.m('MULTIPLY',g.m('SINE',ang),7.),cs.inputs[1]);g.l(g.m('MULTIPLY',r,1.6),cs.inputs[2])
f1=g.n('TexNoise');f1.inputs['Scale'].default_value=2.6;f1.inputs['Detail'].default_value=7;f1.inputs['Roughness'].default_value=.68;g.l(cs.outputs[0],f1.inputs['Vector'])
fib=g.m('POWER',f1.outputs[0],1.6)
q=g.m('DIVIDE',r,.60) # 0..1 inside the iris
col=g.ramp(g.m('ADD',q,g.m('MULTIPLY',g.m('SUBTRACT',f1.outputs[0],.5),.55)),[(0,(1,.55,.12)),(.22,(1,.16,.02)),(.5,(.62,.012,.004)),(.8,(.2,.001,.001)),(1,(.012,0,0))])
mx=g.n('Mix',_data_type='RGBA',_blend_type='MULTIPLY');mx.inputs['Factor'].default_value=1;g.l(col,mx.inputs[6]);g.l(g.ramp(fib,[(.12,(.03,.03,.03)),(.5,(1.25,1.25,1.25))]),mx.inputs[7]);iris=mx.outputs[2]
# white of the eye: nearly black with red veins
vo=g.n('TexVoronoi',_feature='DISTANCE_TO_EDGE');vo.inputs['Scale'].default_value=5.5;nz=g.n('TexNoise');nz.inputs['Scale'].default_value=4;nz.inputs['Detail'].default_value=6;g.l(tc.outputs['Object'],nz.inputs['Vector']);va=g.n('VectorMath',_operation='MULTIPLY_ADD');g.l(nz.outputs[1],va.inputs[0]);va.inputs[1].default_value=(.5,.5,.5);g.l(tc.outputs['Object'],va.inputs[2]);g.l(va.outputs[0],vo.inputs['Vector'])
scl=g.ramp(vo.outputs[0],[(0,(.42,.004,.004)),(.05,(.10,.003,.003)),(.2,(.035,.006,.006))])
mi=g.n('Mix',_data_type='RGBA');lim=g.ramp(r,[(.585,(0,0,0)),(.63,(1,1,1))]);g.l(lim,mi.inputs['Factor']);g.l(iris,mi.inputs[6]);g.l(scl,mi.inputs[7])
# slit pupil: |x| < w*sqrt(1-(z/h)^2), a little ragged
w=.085;hh=.50;sl=g.m('SUBTRACT',g.m('DIVIDE',g.m('ABSOLUTE',g.m('ADD',x,g.m('MULTIPLY',g.m('SUBTRACT',nz.outputs[0],.5),.05))),w),g.m('SQRT',g.m('MAXIMUM',g.m('SUBTRACT',1.,g.m('POWER',g.m('DIVIDE',g.m('ABSOLUTE',z),hh),2.)),0.)))
pu=g.ramp(sl,[(0,(0,0,0)),(.35,(1,1,1))]);m2=g.n('Mix',_data_type='RGBA',_blend_type='MULTIPLY');m2.inputs['Factor'].default_value=1;g.l(mi.outputs[2],m2.inputs[6]);g.l(pu,m2.inputs[7])
b=g.n('BsdfPrincipled');g.l(m2.outputs[2],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.28;b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.03
mk=g.n('Mix',_data_type='RGBA',_blend_type='MULTIPLY');mk.inputs['Factor'].default_value=1;g.l(m2.outputs[2],mk.inputs[6]);g.l(g.ramp(r,[(.55,(1,1,1)),(.64,(.10,.10,.10))]),mk.inputs[7]);g.l(mk.outputs[2],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1.15
bu=g.n('Bump');bu.inputs['Strength'].default_value=.35;bu.inputs['Distance'].default_value=.03;g.l(f1.outputs[0],bu.inputs['Height']);g.l(bu.outputs[0],b.inputs['Normal']);o=g.n('OutputMaterial');g.l(b.outputs[0],o.inputs[0])
bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=64,radius=1);ball=bpy.context.object;ball.data.materials.append(m)
for f in ball.data.polygons:f.use_smooth=True
# no lids (owner: just the eye)
def L(loc,tgt,e,s,c=(1,1,1)):bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=e;l.data.size=s;l.data.color=c;l.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler()
L((-2.2,-3.6,3.4),(0,0,0),70,.5,(1,.93,.9));L((3.4,.6,1.6),(0,0,0),120,.5,(1,.25,.2));L((-3.4,.8,-.6),(0,0,0),60,.6,(1,.3,.25))
c=bpy.data.cameras.new('c');c.lens=85;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=(0,-7.4,0);o.rotation_euler=(math.pi/2,0,0);sc.camera=o
sc.render.engine='CYCLES';q=sc.cycles;q.device='CPU';q.samples=SP;q.use_denoising=True;q.max_bounces=4;q.use_adaptive_sampling=True;q.adaptive_threshold=.02
r_=sc.render;r_.film_transparent=True;r_.resolution_x=r_.resolution_y=SZ;r_.image_settings.file_format='PNG';r_.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard'
w_=bpy.data.worlds.new('w');sc.world=w_;w_.use_nodes=True
for n in w_.node_tree.nodes:
    if n.type=='BACKGROUND':n.inputs[1].default_value=0
r_.filepath=f'{OUT}/ball.png';bpy.ops.render.render(write_still=True);print('DONE',flush=True)
