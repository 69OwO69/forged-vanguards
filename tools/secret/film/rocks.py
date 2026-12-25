"""8 broken rocks for his entrance: python rocks.py OUTDIR"""
import bpy,sys,math,random
from mathutils import Vector as V,noise
OUT=sys.argv[1];bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
m=bpy.data.materials.new('r');m.use_nodes=True;t=m.node_tree;b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED');a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=3;a.inputs['Detail'].default_value=10;a.inputs['Roughness'].default_value=.75
r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[0].color=(.03,.028,.03,1);r.color_ramp.elements[1].position=.7;r.color_ramp.elements[1].color=(.26,.23,.22,1);t.links.new(a.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color']);u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.8;u.inputs['Distance'].default_value=.12;t.links.new(a.outputs[0],u.inputs['Height']);t.links.new(u.outputs[0],b.inputs['Normal']);b.inputs['Roughness'].default_value=.8
def L(p,e,s,c):bpy.ops.object.light_add(type='AREA',location=p);l=bpy.context.object;l.data.energy=e;l.data.size=s;l.data.color=c;l.rotation_euler=(-V(p)).to_track_quat('-Z','Y').to_euler()
L((-3,-3,4),260,.8,(1,.96,.94));L((3,1,-3),420,.8,(1,.08,.04));L((3,2,2),120,.6,(1,.3,.2))
c=bpy.data.cameras.new('c');c.lens=80;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=(0,-6.4,0);o.rotation_euler=(math.pi/2,0,0);sc.camera=o
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24;sc.cycles.use_denoising=True;q=sc.render;q.film_transparent=True;q.resolution_x=q.resolution_y=256;q.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard'
for k in range(8):
    random.seed(k*7+3);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1);ob=bpy.context.object;ob.data.materials.append(m)
    cut=[(V([random.gauss(0,1) for _ in range(3)]).normalized(),random.uniform(.45,.8)) for _ in range(11)];S=V((random.uniform(.8,1.25),random.uniform(.7,1.1),random.uniform(.6,1.0)))
    for v in ob.data.vertices:
        p=v.co.copy()
        for n,d in cut:
            e=p.dot(n)-d
            if e>0:p-=n*e*.94
        p+=p.normalized()*(noise.noise(p*3+V((k,0,0)))*.07+noise.noise(p*9)*.025);v.co=V((p.x*S.x,p.y*S.y,p.z*S.z))
    q.filepath=f'{OUT}/rock{k}.png';bpy.ops.render.render(write_still=True);print('DONE',k,flush=True);bpy.data.objects.remove(ob)
