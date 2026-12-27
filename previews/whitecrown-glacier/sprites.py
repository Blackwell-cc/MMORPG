from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json

root=Path('art/final/whitecrown-glacier'); (root/'props').mkdir(exist_ok=True)
sheet=Image.open(root/'prop-source.png').convert('RGBA')
keys=['crown','frozen-falls','expedition','crescent-tarn','ice-slab','ice-boulders']
props={};sources={}
def emit(key,img,source,size=None):
    img=img.convert('RGBA'); a=np.asarray(img.getchannel('A')).copy();a[a<32]=0;a[a>=246]=255;img.putalpha(Image.fromarray(a));box=img.getbbox();assert box,key
    img=img.crop(box);img=img.resize(size,Image.Resampling.LANCZOS) if size else img;p='props/'+key+'.webp';img.save(root/p,'WEBP',quality=94,method=4);props[key]={'file':p,'cell':list(img.size)};sources[p]=source
for i,key in enumerate(keys):
    x0,x1=[(0,560),(560,1000),(1000,1536)][i%3];y=i//3*512;emit(key,sheet.crop((x0,y,x1,y+512)),'prop-source.png')
# Preserve the V1 sprite aspect and physical footprint at triple source resolution.
emit('crown',Image.open(root/'crown-source.png'),'crown-source.png',(1566,1035))
emit('frozen-falls',Image.open(root/'falls-source.png'),'falls-source.png',(1032,924))
for key in ['fir','pine','mesa','ridge','rock','grass','flowers','crystal','waystone','snow-ridge']:
    p=Path('art/final/winterstorm-pass/props')/(key+'.webp');emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
(root/'props.json').write_text(json.dumps(props,indent=2)+'\n');(root/'prop-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
board=Image.new('RGB',(1536,1024),'#25343d');d=ImageDraw.Draw(board)
for i,key in enumerate(keys):
    im=Image.open(root/props[key]['file']);im.thumbnail((460,455));x=i%3*512+(512-im.width)//2;y=i//3*512+18;board.paste(im,(x,y),im);d.text((i%3*512+16,i//3*512+477),key,fill='white')
board.save('previews/whitecrown-glacier/pieces.jpg',quality=92)
