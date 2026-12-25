import bpy
T='/tmp/hg/tex/'
def N(nt,t,x=0,y=0,**k):
    n=nt.nodes.new(t);n.location=(x,y)
    for a,b in k.items(): setattr(n,a,b)
    return n
def img(nt,f,vec,scale,box=True):
    mp=N(nt,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/scale,)*3;nt.links.new(vec,mp.inputs[0]);i=N(nt,'ShaderNodeTexImage');i.image=bpy.data.images.load(T+f,check_existing=True);i.image.colorspace_settings.name='Non-Color';i.projection='BOX' if box else 'FLAT';i.projection_blend=.1;nt.links.new(mp.outputs[0],i.inputs[0]);return i.outputs[0]
def math_(nt,op,a,b=None,c=None,cl=False):
    m=N(nt,'ShaderNodeMath',operation=op,use_clamp=cl)
    for k,v in enumerate((a,b,c)):
        if v is None: continue
        if isinstance(v,(int,float)): m.inputs[k].default_value=v
        else: nt.links.new(v,m.inputs[k])
    return m.outputs[0]
def mix(nt,f,a,b):
    m=N(nt,'ShaderNodeMix',data_type='RGBA')
    for s,v in((0,f),(6,a),(7,b)):
        if isinstance(v,(int,float)): m.inputs[s].default_value=v
        elif isinstance(v,tuple): m.inputs[s].default_value=(*v,1)
        else: nt.links.new(v,m.inputs[s])
    return m.outputs[2]
def metal(name,col,rough=.5,met=.35,plates=None,psc=4,pst=.03,wear=.5,dirt=.6,fine='blue_metal_plate',alpha=None,asc=1,var=.35):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];g=N(nt,'ShaderNodeNewGeometry');P=g.outputs['Position'];L=nt.links.new
    e=N(nt,'ShaderNodeAttribute',attribute_name='edge').outputs['Fac'];r=N(nt,'ShaderNodeAttribute',attribute_name='rnd').outputs['Fac']
    g1=img(nt,'metal_plate_02_diff.jpg',P,5.3);g2=img(nt,fine+'_rough.jpg',P,3.1);g3=img(nt,'rusty_metal_04_diff.jpg',P,2.3)
    ns=N(nt,'ShaderNodeTexNoise');mp=N(nt,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(.8,.8,.34);L(P,mp.inputs[0]);L(mp.outputs[0],ns.inputs[0]);ns.inputs['Detail'].default_value=6;streak=ns.outputs[0]
    shade=math_(nt,'ADD',math_(nt,'MULTIPLY',r,var),1-var/2)
    base=N(nt,'ShaderNodeVectorMath',operation='SCALE');base.inputs[0].default_value=col;L(math_(nt,'MULTIPLY',shade,math_(nt,'ADD',math_(nt,'MULTIPLY',g1,1.3),.72)),base.inputs['Scale'])
    dk=math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',streak,.42,cl=True),dirt*4.5,cl=True)
    c1=mix(nt,dk,base.outputs[0],tuple(q*.28 for q in col))
    chip=math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',g3,.30,cl=True),5,cl=True)
    ew=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',e,wear),math_(nt,'ADD',chip,.25),cl=True)
    sc=math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',g3,.52,cl=True),4,cl=True),wear*.35)
    w=math_(nt,'MAXIMUM',ew,sc);c2=mix(nt,w,c1,(.36,.34,.31));L(c2,b.inputs['Base Color'])
    L(math_(nt,'ADD',math_(nt,'MULTIPLY',w,.55),met,cl=True),b.inputs['Metallic'])
    L(math_(nt,'ADD',math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',g2,.5),.55),math_(nt,'SUBTRACT',rough,math_(nt,'MULTIPLY',w,.12)),cl=True),b.inputs['Roughness'])
    bp=N(nt,'ShaderNodeBump');bp.inputs['Strength'].default_value=.5;bp.inputs['Distance'].default_value=.008;L(math_(nt,'ADD',g1,g3),bp.inputs['Height']);last=bp
    if plates:
        b2=N(nt,'ShaderNodeBump');b2.inputs['Strength'].default_value=1;b2.inputs['Distance'].default_value=pst;L(img(nt,plates+'.jpg',P,psc),b2.inputs['Height']);L(bp.outputs[0],b2.inputs['Normal']);last=b2
    L(last.outputs[0],b.inputs['Normal'])
    if alpha: L(img(nt,alpha,P,asc),b.inputs['Alpha'])
    return m
def emit(name,col,s):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();e=N(nt,'ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=s;o=N(nt,'ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o.inputs[0]);return m
def cone(name,col,s):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();tc=N(nt,'ShaderNodeTexCoord');sp=N(nt,'ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);z=math_(nt,'POWER',sp.outputs[2],2.2);lw=N(nt,'ShaderNodeLayerWeight');lw.inputs[0].default_value=.35;f=math_(nt,'POWER',math_(nt,'SUBTRACT',1,lw.outputs['Facing']),2.6)
    e=N(nt,'ShaderNodeEmission');e.inputs[0].default_value=(*col,1);nt.links.new(math_(nt,'MULTIPLY',math_(nt,'MULTIPLY',z,f),s),e.inputs[1]);t=N(nt,'ShaderNodeBsdfTransparent');a=N(nt,'ShaderNodeAddShader');nt.links.new(e.outputs[0],a.inputs[0]);nt.links.new(t.outputs[0],a.inputs[1]);o=N(nt,'ShaderNodeOutputMaterial');nt.links.new(a.outputs[0],o.inputs[0]);return m
def make():
    G=(.040,.042,.042);O=(.098,.099,.098);K=(.018,.0185,.020)
    return dict(sign=emit('sign',(1,.88,.68),2.2),
     wall=metal('wall',(.052,.055,.058),.52,.3,'P001_Displacement',7,.03),dark=metal('dark',K,.5,.4,'P005_Displacement',5,.02,wear=.45),olive=metal('olive',O,.5,.35,'P003_Displacement',8,.012,wear=.7,dirt=.45,fine='metal_plate_02'),panel=metal('panel',(.062,.062,.058),.5,.3,'P009_Displacement',6,.02),
     steel=metal('steel',(.21,.21,.20),.36,.85,None,wear=.3,dirt=.8),floor=metal('floor',(.052,.053,.055),.36,.45,'P002_Displacement',4.5,.012,wear=.6,dirt=.9),tread=metal('tread',(.06,.06,.058),.42,.55,'metal_plate_disp',1.6,.02,wear=.6),
     shut=metal('shut',(.055,.056,.055),.5,.35,'worn_shutter_disp',2.4,.05),yel=metal('yel',(.62,.27,.018),.5,.1,None,wear=.85,dirt=.8,var=.2),blk=metal('blk',(.012,.012,.012),.6,.05,None,wear=.3,var=.1),white=metal('white',(.46,.44,.38),.6,.05,None,wear=0,dirt=1,var=.05),red=metal('red',(.30,.022,.012),.5,.1,None,wear=.6),
     grate=metal('grate',(.11,.11,.105),.45,.8,None,alpha='W010_Opacity.jpg',asc=1.1),rub=metal('rub',(.011,.011,.012),.42,0,None,wear=0),
     tube=emit('tube',(1,.95,.86),26),warm=emit('warm',(1,.50,.13),22),redl=emit('redl',(1,.045,.015),34),yell=emit('yell',(1,.56,.08),11),flood=emit('flood',(.93,.96,1),34),blue=emit('blue',(.20,.62,1),2.4),room=emit('room',(.75,.86,1),1.5),cone=cone('cone',(.72,.82,1),.42),conew=cone('conew',(1,.62,.28),.35))
