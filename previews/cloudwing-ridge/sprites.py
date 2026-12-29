from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json
root=Path('art/final/cloudwing-ridge');(root/'props').mkdir(exist_ok=True)
sheet=Image.open(root/'prop-source.png').convert('RGBA');props={};sources={}
def emit(key,img,source):
    img=img.convert('RGBA');a=np.asarray(img.getchannel('A')).copy();a[a<42]=0;a[a>=246]=255;img.putalpha(Image.fromarray(a));box=img.getbbox();assert box,key
    img=img.crop(box);p='props/'+key+'.webp';img.save(root/p,'WEBP',quality=94,method=4);props[key]={'file':p,'cell':list(img.size)};sources[p]=source
for key,box in [('signal',(525,0,1015,530)),('feathers',(1015,0,1536,530)),('crag',(0,540,550,1024)),('pennant',(610,540,970,1024)),('tablets',(1035,540,1536,1024))]:emit(key,sheet.crop(box),'prop-source.png')
emit('bird',Image.open(root/'bird-source.png'),'bird-source.png')
for key,file in {'fir':'fir.webp','pine':'spruce.png','rock':'slate.png','grass':'bracken.png','flowers':'daisy.png','cairn':'cairn.webp'}.items():
    p=Path('art/final/six-fields/props')/file;emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
for key in ['snow-ridge','ice-boulders','crystal']:
    folder='whitecrown-glacier' if key=='ice-boulders' else 'winterstorm-pass';p=Path('art/final')/folder/'props'/(key+'.webp');emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
p=Path('art/final/wind-rise/props/oats.webp');emit('oats',Image.open(p),str(p.relative_to(Path('art/final'))))
(root/'props.json').write_text(json.dumps(props,indent=2)+'\n');(root/'prop-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
board=Image.new('RGB',(1536,1024),'#38404a');d=ImageDraw.Draw(board)
for i,key in enumerate(['bird','signal','feathers','crag','pennant','tablets']):
    im=Image.open(root/props[key]['file']);im.thumbnail((480,460));x=i%3*512+(512-im.width)//2;y=i//3*512+18;board.paste(im,(x,y),im);d.text((i%3*512+16,i//3*512+477),key,fill='white')
board.save('previews/cloudwing-ridge/pieces.jpg',quality=92)
