"""3D pictures for the ending after The Sovereign (Blender: pip install bpy, Cycles on the CPU).
python planets.py OUTDIR name[,name] [scale] [samples]   names: globe (Ferrum from space, for the planet screen) ferrum cinder glacier nyx vanta"""
import bpy,sys,math
OUT=sys.argv[1];NAMES=sys.argv[2].split(',');SC=float(sys.argv[3]) if len(sys.argv)>3 else 1;SP=int(sys.argv[4]) if len(sys.argv)>4 else 96
class G:
    def __init__(s,m):s.t=m.node_tree;s.n=s.t.nodes;s.l=s.t.links;s.n.clear()
    def add(s,ty,inp={},**k):
        n=s.n.new(ty)
        for a,b in k.items():setattr(n,a,b)
        for a,b in inp.items():s.set(n.inputs[a],b)
        return n
    def set(s,i,v):
        if hasattr(v,'links') and hasattr(v,'node'):s.l.new(v,i)
        else:i.default_value=v
    def pos(s,scale=(1,1,1),off=(0,0,0)):
        c=s.add('ShaderNodeTexCoord');return s.add('ShaderNodeMapping',{'Vector':c.outputs['Object'],'Scale':scale,'Location':off}).outputs[0]
    def noise(s,v,sc,det=12,rough=.55,dist=0,col=False,lac=2.0):
        n=s.add('ShaderNodeTexNoise',{'Vector':v,'Scale':sc,'Detail':det,'Roughness':rough,'Distortion':dist,'Lacunarity':lac});return n.outputs['Color' if col else 0]
    def vor(s,v,sc,feat='F1',rnd=1.0):
        return s.add('ShaderNodeTexVoronoi',{'Vector':v,'Scale':sc,'Randomness':rnd},feature=feat).outputs['Distance']
    def m(s,op,a,b=0,c=0,cl=False):
        n=s.add('ShaderNodeMath',operation=op,use_clamp=cl);s.set(n.inputs[0],a);s.set(n.inputs[1],b);s.set(n.inputs[2],c);return n.outputs[0]
    def ramp(s,f,st,ip='LINEAR'):
        n=s.add('ShaderNodeValToRGB');e=n.color_ramp;e.interpolation=ip
        while len(e.elements)>1:e.elements.remove(e.elements[-1])
        for i,(p,c) in enumerate(st):
            x=e.elements[0] if i==0 else e.elements.new(p);x.position=p;x.color=(c if isinstance(c,tuple) else (c,c,c))+(1,)
        s.set(n.inputs[0],f);return n.outputs[0]
    def mix(s,f,a,b,bl='MIX'):
        n=s.add('ShaderNodeMixRGB',blend_type=bl);s.set(n.inputs[0],f)
        for i,v in((1,a),(2,b)):s.set(n.inputs[i],v+(1,) if isinstance(v,tuple) and len(v)==3 else v)
        return n.outputs[0]
    def warp(s,v,sc,amt,det=6):
        c=s.noise(v,sc,det,.55,col=True);a=s.add('ShaderNodeVectorMath',operation='SUBTRACT');s.set(a.inputs[0],c);a.inputs[1].default_value=(.5,.5,.5)
        b=s.add('ShaderNodeVectorMath',operation='SCALE');s.set(b.inputs[0],a.outputs[0]);b.inputs['Scale'].default_value=amt
        d=s.add('ShaderNodeVectorMath',operation='ADD');s.set(d.inputs[0],v);s.set(d.inputs[1],b.outputs[0]);return d.outputs[0]
    def bump(s,h,st,di=.02,n=None):
        x=s.add('ShaderNodeBump',{'Strength':st,'Distance':di,'Height':h});
        if n:s.set(x.inputs['Normal'],n)
        return x.outputs[0]
    def out(s,sh):s.l.new(sh,s.add('ShaderNodeOutputMaterial').inputs[0])
    def bsdf(s,col,rough=.9,normal=None,em=None,es=0,spec=.2):
        n=s.add('ShaderNodeBsdfPrincipled',{'Base Color':col,'Roughness':rough,'Specular IOR Level':spec})
        if normal:s.set(n.inputs['Normal'],normal)
        if em is not None:s.set(n.inputs['Emission Color'],em);s.set(n.inputs['Emission Strength'],es)
        return n.outputs[0]
def mat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;return m,G(m)
def sphere(r,m,seg=384):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r);o=bpy.context.object
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);return o
SUN=None
def sunfac(g,lo=-.25,hi=.35):
    "how lit this spot is (soft edge at the night side)"
    n=g.add('ShaderNodeNewGeometry');d=g.add('ShaderNodeVectorMath',operation='DOT_PRODUCT');g.l.new(n.outputs['Normal'],d.inputs[0]);d.inputs[1].default_value=SUN
    r=g.add('ShaderNodeMapRange',{'Value':d.outputs['Value'],'From Min':lo,'From Max':hi},interpolation_type='SMOOTHSTEP');return r.outputs[0]
def air(r,col,th=.035,power=1.6,haze=.16):
    m,g=mat('air');R=1+th;e=math.sqrt(1-1/R**2)
    geo=g.add('ShaderNodeNewGeometry');d=g.add('ShaderNodeVectorMath',operation='DOT_PRODUCT');g.l.new(geo.outputs['Normal'],d.inputs[0]);g.l.new(geo.outputs['Incoming'],d.inputs[1])
    a=g.ramp(d.outputs['Value'],[(0,0.),(e*.35,.06),(e*.75,.38),(e,.95),(e*1.35,.6),(.55,haze),(1,haze*.25)],'EASE')
    a=g.m('MULTIPLY',a,sunfac(g,-.32,.3),cl=True)
    em=g.add('ShaderNodeEmission',{'Color':col+(1,),'Strength':power});tr=g.add('ShaderNodeBsdfTransparent');mx=g.add('ShaderNodeMixShader')
    g.set(mx.inputs[0],a);g.l.new(tr.outputs[0],mx.inputs[1]);g.l.new(em.outputs[0],mx.inputs[2]);
    # only the front side of the shell
    m2=g.add('ShaderNodeMixShader');g.l.new(geo.outputs['Backfacing'],m2.inputs[0]);g.l.new(mx.outputs[0],m2.inputs[1]);g.l.new(tr.outputs[0],m2.inputs[2])
    g.out(m2.outputs[0]);o=sphere(r*R,m);o.visible_shadow=False;return o
def clouds(r,col,sc,lo,hi,stretch=(1,1,2.2),wa=.5,off=(3,1,7)):
    m,g=mat('cl');v=g.pos(stretch,off);w=g.warp(v,sc*.6,wa,8)
    a=g.noise(w,sc,14,.6);b=g.noise(w,sc*.45,4,.5);f=g.ramp(g.m('MULTIPLY',a,g.m('ADD',b,.5)),[(lo,0.),(hi,1.)],'EASE')
    tr=g.add('ShaderNodeBsdfTransparent');mx=g.add('ShaderNodeMixShader');g.set(mx.inputs[0],g.m('MULTIPLY',f,.93))
    g.l.new(tr.outputs[0],mx.inputs[1]);g.l.new(g.bsdf(col+(1,),1,g.bump(a,.6,.03),spec=0),mx.inputs[2]);g.out(mx.outputs[0]);return sphere(r*1.006,m)
# ---- the five planets (the same features as in the game's planet view) ----
def ferrum():
    m,g=mat('f');v=g.pos((1,1,1),(2.1,.4,1.3));w=g.warp(v,1.3,.55);h=g.noise(w,1.25,15,.56);fine=g.noise(w,7,12,.62)
    land=g.ramp(h,[(.515,0.),(.53,1.)]);e=g.m('ADD',h,g.m('MULTIPLY',g.m('SUBTRACT',fine,.5),.16))
    lc=g.ramp(e,[(.5,(.09,.075,.05)),(.56,(.17,.105,.055)),(.62,(.26,.13,.06)),(.68,(.2,.17,.15)),(.76,(.55,.54,.53))])
    sea=g.ramp(h,[(.36,(.004,.016,.045)),(.48,(.008,.045,.1)),(.52,(.02,.11,.17))])
    col=g.mix(land,sea,lc);ro=g.ramp(land,[(0,.5),(1,.95)])
    city=g.m('MULTIPLY',g.m('MULTIPLY',land,g.ramp(g.noise(w,170,4,.65),[(.58,0.),(.7,1.)])),g.ramp(g.noise(w,3.2,4,.5),[(.5,0.),(.62,1.)]))
    night=g.m('SUBTRACT',1,sunfac(g,-.12,.08));g.out(g.bsdf(col,ro,g.bump(g.m('MULTIPLY',g.m('ADD',e,g.m('MULTIPLY',fine,.5)),land),.9,.06),(1,.55,.2,1),g.m('MULTIPLY',g.m('MULTIPLY',city,night),5.),.5))
    sphere(1,m,768);clouds(1,(.9,.92,.95),2.6,.5,.72);air(1,(.16,.42,1.),.024,1.25,.07)
def cinder():
    m,g=mat('c');v=g.pos((1,1,1),(.7,3.1,.2));w=g.warp(v,2.0,.5,10);w2=g.warp(v,6,.12,8)
    h=g.noise(w,2.2,15,.6);fine=g.noise(w2,13,12,.62);e1=g.vor(w,2.3,'DISTANCE_TO_EDGE');e2=g.vor(g.warp(w,5,.18,6),6.5,'DISTANCE_TO_EDGE')
    base=g.ramp(g.m('ADD',h,g.m('MULTIPLY',g.m('SUBTRACT',fine,.5),.35)),[(.34,(.018,.013,.012)),(.5,(.05,.03,.024)),(.6,(.13,.06,.035)),(.7,(.22,.12,.075))])
    c1=g.ramp(e1,[(0,1.),(.02,.55),(.07,0.)],'EASE');c2=g.ramp(e2,[(0,.8),(.022,.25),(.05,0.)],'EASE');lo=g.ramp(h,[(.4,1.),(.55,.25),(.62,0.)]);sea=g.ramp(h,[(.34,1.),(.415,0.)],'EASE')
    q=g.m('ADD',g.m('MULTIPLY',g.m('ADD',c1,g.m('MULTIPLY',c2,.6)),lo),g.m('MULTIPLY',sea,g.ramp(fine,[(.35,.15),(.6,1.)])),cl=True)
    em=g.ramp(q,[(0,(0,0,0)),(.25,(.35,.02,0)),(.6,(1.,.16,.01)),(1,(1.,.62,.16))])
    ht=g.m('SUBTRACT',g.m('ADD',h,g.m('MULTIPLY',fine,.35)),g.m('MULTIPLY',c1,.12))
    g.out(g.bsdf(base,.92,g.bump(ht,1.,.09),em,g.m('MULTIPLY',q,4.2),.15));sphere(1,m,768);clouds(1,(.3,.2,.15),2.1,.58,.86,(1,1,2.6),.7);air(1,(1.,.3,.07),.035,1.05,.06)
    # ring: one flat disc, thousands of thin bands
    m,g=mat('r');c=g.add('ShaderNodeTexCoord');l=g.add('ShaderNodeVectorMath',operation='LENGTH');g.l.new(c.outputs['Object'],l.inputs[0]);r=l.outputs['Value']
    t=g.m('DIVIDE',g.m('SUBTRACT',r,1.38),1.02);cv=g.add('ShaderNodeCombineXYZ',{'X':t}).outputs[0]
    b1=g.noise(cv,11,10,.7);b2=g.noise(cv,75,6,.75);den=g.m('MULTIPLY',g.ramp(b1,[(.33,.02),(.47,.6),(.62,1.)]),g.ramp(b2,[(.28,.3),(.62,1.)]))
    edge=g.ramp(t,[(0,0.),(.03,.45),(.3,.75),(.6,1.),(.625,.95),(.64,.06),(.665,.06),(.68,.85),(.93,.6),(1,0.)]);a=g.m('MULTIPLY',den,edge,cl=True)
    gr=g.noise(g.pos((1,1,1)),160,3,.7);col=g.mix(b1,(.5,.3,.2),(.95,.78,.6));col=g.mix(g.m('MULTIPLY',gr,.6),col,(.2,.12,.09))
    tr=g.add('ShaderNodeBsdfTransparent');df=g.add('ShaderNodeBsdfDiffuse',{'Color':col});tl=g.add('ShaderNodeBsdfTranslucent',{'Color':col});ad=g.add('ShaderNodeAddShader');g.l.new(df.outputs[0],ad.inputs[0]);g.l.new(tl.outputs[0],ad.inputs[1])
    mx=g.add('ShaderNodeMixShader');g.set(mx.inputs[0],a);g.l.new(tr.outputs[0],mx.inputs[1]);g.l.new(ad.outputs[0],mx.inputs[2]);g.out(mx.outputs[0])
    bpy.ops.mesh.primitive_circle_add(vertices=512,radius=2.42,fill_type='NGON');o=bpy.context.object;o.data.materials.append(m);o.rotation_euler=(math.radians(17),math.radians(-24),0)
def glacier():
    m,g=mat('g');v=g.pos((1,1,1),(5,2,0));w=g.warp(v,2.2,.16,8);s=g.add('ShaderNodeSeparateXYZ',{'Vector':w}).outputs[2];cv=g.add('ShaderNodeCombineXYZ',{'Z':s}).outputs[0]
    b=g.noise(cv,3.4,6,.62);sw=g.noise(g.warp(g.pos((1,1,5),(5,2,0)),3,.7,8),2.6,12,.6);f=g.m('ADD',b,g.m('MULTIPLY',g.m('SUBTRACT',sw,.5),.3))
    col=g.ramp(f,[(.34,(.012,.07,.2)),(.43,(.03,.2,.4)),(.49,(.16,.46,.64)),(.54,(.05,.27,.5)),(.6,(.4,.7,.82)),(.68,(.75,.9,.96))])
    cr=g.ramp(g.vor(g.warp(v,3,.3,8),3.2,'DISTANCE_TO_EDGE'),[(0,1.),(.02,0.)]);col=g.mix(g.m('MULTIPLY',cr,.35),col,(.02,.12,.28))
    g.out(g.bsdf(col,.5,g.bump(sw,.25,.03),spec=.4));sphere(1,m,512);air(1,(.3,.7,1.),.035,1.1,.09)
def nyx():
    m,g=mat('n');v=g.pos((1,1,1),(1,6,2));w=g.warp(v,4,.07,6);h=g.noise(w,2.4,14,.6);ht=g.m('MULTIPLY',h,.55);rays=0
    for sc,am in((1.5,.55),(3.1,.34),(6.5,.2),(14,.11),(30,.06)):
        d=g.vor(w,sc);ht=g.m('ADD',ht,g.m('MULTIPLY',g.ramp(d,[(0,.25),(.1,.18),(.2,.35),(.27,1.),(.33,.72),(.46,.55),(.6,.5)],'EASE'),am))
        if sc<4:rays=g.m('ADD',rays,g.m('MULTIPLY',g.ramp(d,[(0,.6),(.2,.35),(.27,.8),(.5,0.)]),.4))
    col=g.ramp(h,[(.36,(.05,.035,.1)),(.5,(.14,.1,.23)),(.62,(.3,.23,.42))]);col=g.mix(g.m('MULTIPLY',rays,.45,cl=True),col,(.62,.5,.85))
    g.out(g.bsdf(col,.95,g.bump(ht,1.,.13)));sphere(1,m,768);air(1,(.55,.3,1.),.018,1.,.05)
def vanta():
    m,g=mat('v');v=g.pos();s=g.add('ShaderNodeSeparateXYZ',{'Vector':v}).outputs;lon=g.m('MULTIPLY',g.m('ARCTAN2',s[1],s[0]),12/math.pi);lat=g.m('MULTIPLY',g.m('ARCSINE',s[2]),14/math.pi)
    def line(x,wd):return g.ramp(g.m('ABSOLUTE',g.m('SUBTRACT',g.m('FRACT',x),.5)),[(.5-wd*2,0.),(.5-wd,.25),(.5-wd*.3,1.)])
    ln=g.m('MAXIMUM',line(lon,.009),line(lat,.009));cell=g.add('ShaderNodeTexWhiteNoise',{'Vector':g.add('ShaderNodeCombineXYZ',{'X':g.m('FLOOR',lon),'Y':g.m('FLOOR',lat)}).outputs[0]}).outputs[0]
    pw=g.ramp(g.noise(v,1.7,3,.5),[(.4,.12),(.6,1.)]);win=g.m('MULTIPLY',g.ramp(g.noise(v,70,2,.5),[(.62,0.),(.7,1.)]),g.ramp(cell,[(.5,0.),(.62,1.)]))
    em=g.m('MULTIPLY',g.m('ADD',ln,g.m('MULTIPLY',win,.7)),pw);pan=g.vor(v,26,'F1');col=g.mix(cell,(.006,.006,.01),(.028,.028,.04));big=g.m('MULTIPLY',ln,-1)
    g.out(g.bsdf(col,g.ramp(cell,[(0,.28),(1,.6)]),g.bump(g.m('ADD',big,g.m('MULTIPLY',cell,.5)),.8,.02),(1.,.06,.1,1),g.m('MULTIPLY',em,1.7),.5));sphere(1,m,512);air(1,(1.,.06,.1),.02,.6,.02)
# picture size, how much of the planet's radius the picture spans, sun direction, tilt
V={'globe':(900,900,2.12,(-.8,-.5,.36),ferrum),'ferrum':(2560,1100,None,(-.93,.12,.34),ferrum),'cinder':(2000,1700,5.1,(-.8,-.52,.36),cinder),'glacier':(900,900,2.16,(-.8,-.5,.36),glacier),'nyx':(700,700,2.12,(-.8,-.5,.36),nyx),'vanta':(700,700,2.12,(-.86,-.28,.42),vanta)}
for n in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True);W,H,span,sd,fn=V[n];L=math.sqrt(sum(x*x for x in sd));SUN=tuple(x/L for x in sd);fn()
    sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=SP;c.use_denoising=True;c.transparent_max_bounces=16;c.max_bounces=4;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
    sc.render.film_transparent=True;sc.render.resolution_x=int(W*SC);sc.render.resolution_y=int(H*SC);sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard'
    wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[1].default_value=0 if 'Background' in wo.node_tree.nodes else 0
    from mathutils import Vector
    bpy.ops.object.light_add(type='SUN');s=bpy.context.object;s.data.energy=3.6;s.data.angle=.01;s.rotation_euler=Vector(SUN).to_track_quat('Z','Y').to_euler();s.data.color=(1,.95,.88)
    cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);sc.collection.objects.link(co);sc.camera=co
    if span:cd.type='ORTHO';cd.ortho_scale=span;co.location=(0,-8,0);co.rotation_euler=(math.pi/2,0,0)
    else: # close to the ground of Ferrum: the horizon bends
        cd.lens=24;co.location=(0,-1.42,.62);co.rotation_euler=(math.radians(98),0,0);cd.clip_start=.001
    if n in('glacier','vanta'):
        for o in bpy.data.objects:
            if o.type=='MESH':o.rotation_euler=(math.radians(14),math.radians(-20 if n=='glacier' else 24),.6)
    sc.render.filepath=f'{OUT}/{n}.png';bpy.ops.render.render(write_still=True);print('DONE',n,flush=True)
