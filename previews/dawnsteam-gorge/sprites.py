from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json
root=Path('art/final/dawnsteam-gorge');(root/'props').mkdir(exist_ok=True);sheet=Image.open(root/'prop-source.png').convert('RGBA');props={};sources={}
def emit(key,img,source):
    img=img.convert('RGBA');a=np.asarray(img.getchannel('A')).copy();a[a<42]=0;a[a>=246]=255;img.putalpha(Image.fromarray(a));box=img.getbbox();assert box,key
    img=img.crop(box);p='props/'+key+'.webp';img.save(root/p,'WEBP',quality=94,method=4);props[key]={'file':p,'cell':list(img.size)};sources[p]=source
for key,box in [('pool',(0,0,550,500)),('vent',(575,0,1010,500)),('shelter',(1035,0,1536,500)),('cliff',(0,510,620,1024)),('spire',(620,510,1048,1024)),('crag',(1048,510,1536,1024))]:emit(key,sheet.crop(box),'prop-source.png')
emit('falls',Image.open(root/'falls-source.png'),'falls-source.png')
for key,file in {'fir':'fir.webp','pine':'spruce.png','rock':'slate.png','grass':'bracken.png','flowers':'daisy.png','brazier':'brazier.webp','bush':'bush.png'}.items():
    p=Path('art/final/six-fields/props')/file;emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
for key in ['snow-ridge','crystal']:
    p=Path('art/final/winterstorm-pass/props')/(key+'.webp');emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
p=Path('art/final/wind-rise/props/oats.webp');emit('oats',Image.open(p),str(p.relative_to(Path('art/final'))))
(root/'props.json').write_text(json.dumps(props,indent=2)+'\n');(root/'prop-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
board=Image.new('RGB',(1600,1024),'#303a38');d=ImageDraw.Draw(board)
for i,key in enumerate(['falls','pool','vent','shelter','cliff','spire','crag']):
    im=Image.open(root/props[key]['file']);im.thumbnail((480,460));x=i%4*400+(400-im.width)//2;y=i//4*512+12;board.paste(im,(x,y),im);d.text((i%4*400+15,i//4*512+477),key,fill='white')
board.save('previews/dawnsteam-gorge/pieces.jpg',quality=92)
