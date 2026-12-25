"""The owner's emotes are 102 px small: exactly the same pictures, 3 times bigger. bigger.py INDIR OUTDIR   (do not sharpen them: their soft edges are in the transparency, eyes and mouths get bumpy)"""
from PIL import Image
import sys,glob,os
for f in glob.glob(sys.argv[1]+'/*.png'):a=Image.open(f).convert('RGBA');a.convert('RGBa').resize((a.width*3,a.height*3),Image.BICUBIC).convert('RGBA').save(sys.argv[2]+'/'+os.path.basename(f))
