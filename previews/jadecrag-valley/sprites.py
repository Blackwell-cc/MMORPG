from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json

root=Path('art/final/jadecrag-valley'); (root/'props').mkdir(exist_ok=True)
sheet=Image.open(root/'prop-source.png').convert('RGBA')
props={};sources={}
def emit(key,img,source):
    img=img.convert('RGBA'); a=np.asarray(img.getchannel('A')).copy();a[a<42]=0;a[a>=246]=255;img.putalpha(Image.fromarray(a));box=img.getbbox();assert box,key
    img=img.crop(box);p='props/'+key+'.webp';img.save(root/p,'WEBP',quality=94,method=4);props[key]={'file':p,'cell':list(img.size)};sources[p]=source
for key,box in [('hamlet',(545,0,1050,545)),('spring',(1050,0,1536,545)),('ridge',(0,545,615,1024)),('jade',(615,545,925,1024)),('arena',(925,545,1536,1024))]:
    emit(key,sheet.crop(box),'prop-source.png')
emit('jadecrag',Image.open(root/'jade-source.png'),'jade-source.png')
for key,file in {'fir':'fir.webp','pine':'spruce.png','mesa':'crag.webp','rock':'rock.png','grass':'bracken.png','flowers':'daisy.png','crystal':'crystal.webp'}.items():
    p=Path('art/final/six-fields/props')/file;emit(key,Image.open(p),str(p.relative_to(Path('art/final'))))
p=Path('art/final/winterstorm-pass/props/snow-ridge.webp');emit('snow-ridge',Image.open(p),str(p.relative_to(Path('art/final'))))
p=Path('art/final/six-fields/props/cairn.webp');emit('cairn',Image.open(p),str(p.relative_to(Path('art/final'))))
(root/'props.json').write_text(json.dumps(props,indent=2)+'\n');(root/'prop-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
board=Image.new('RGB',(1536,1024),'#263c34');d=ImageDraw.Draw(board)
for i,key in enumerate(['jadecrag','hamlet','spring','ridge','jade','arena']):
    im=Image.open(root/props[key]['file']);im.thumbnail((480,460));x=i%3*512+(512-im.width)//2;y=i//3*512+18;board.paste(im,(x,y),im);d.text((i%3*512+16,i//3*512+477),key,fill='white')
board.save('previews/jadecrag-valley/pieces.jpg',quality=92)
