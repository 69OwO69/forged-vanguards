"""Makes a paint from a picture: the texture (JPEG, 512 px) and the shop icon (the APK's hexagon cube). python3 tools/fx/paint-kit.py in.png outbase"""
import sys
from PIL import Image,ImageDraw,ImageChops
def cube(im):
    S=4;W,H=112*S,128*S;t=im.convert('RGB').resize((600,600),Image.LANCZOS);o=Image.new('RGBA',(W,H))
    m=5*S;cx=W/2;q=(H-2*m)/4;A=(cx,m);B=(W-m,m+q);C=(W-m,m+3*q);D=(cx,H-m);E=(m,m+3*q);F=(m,m+q);O=(cx,m+2*q)
    def face(P,X,Y,box,sh):
        # square crop of the texture -> parallelogram P, P+X, P+X+Y, P+Y
        x0,y0,n=box;a,b,c,d=X[0]-P[0],Y[0]-P[0],X[1]-P[1],Y[1]-P[1];k=a*d-b*c
        M=(d/k*n,-b/k*n,x0+(-P[0]*d+P[1]*b)/k*n,-c/k*n,a/k*n,y0+(P[0]*c-P[1]*a)/k*n)
        f=t.transform((W,H),Image.AFFINE,M,Image.BICUBIC);f=ImageChops.multiply(f,Image.new('RGB',(W,H),(sh[0],)*3)) if sh[0]<255 else f
        if sh[1]:f=Image.blend(f,Image.new('RGB',(W,H),(255,255,255)),sh[1])
        k=Image.new('L',(W,H));ImageDraw.Draw(k).polygon([P,X,(X[0]+Y[0]-P[0],X[1]+Y[1]-P[1]),Y],fill=255);o.paste(f,(0,0),k)
    face(F,O,E,(0,100,360),(255,.1));face(O,B,D,(240,100,360),(170,0));face(F,A,O,(100,0,360),(255,.3))
    ImageDraw.Draw(o).line([A,B,C,D,E,F,A,B],fill=(0,0,0,255),width=5*S,joint='curve')
    return o.resize((112,128),Image.LANCZOS)
if __name__=='__main__':
    i=Image.open(sys.argv[1]).convert('RGB');n=min(512,min(i.size));i.resize((n,n),Image.LANCZOS).save(sys.argv[2]+'.jpg',quality=84);cube(i).save(sys.argv[2]+'.webp',quality=88,method=6)
