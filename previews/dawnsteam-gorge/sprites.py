from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from collections import deque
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
# V3 sheet has six disconnected alpha silhouettes, including diagonally overlapping bounding boxes.
# Extract components by their actual alpha rather than cutting off sides with a rectangular grid.
v3=Image.open(root/'props-v3-source.png').convert('RGBA')
alpha=np.array(v3.getchannel('A'));h,w=alpha.shape
unseen=bytearray((alpha>42).astype(np.uint8).ravel());components=[]
for i,visible in enumerate(unseen):
    if not visible:continue
    unseen[i]=0;queue=deque([i]);pixels=[]
    while queue:
        j=queue.popleft();pixels.append(j);x,y=j%w,j//w
        for k in (j-1 if x else -1,j+1 if x<w-1 else -1,j-w if y else -1,j+w if y<h-1 else -1):
            if k>=0 and unseen[k]:unseen[k]=0;queue.append(k)
    if len(pixels)>30000:
        points=np.array(pixels);components.append((points%w,points//w))
assert len(components)==6
components.sort(key=lambda p:p[1].mean())
top=sorted(components[:3],key=lambda p:p[0].mean())
bottom=sorted(components[3:],key=lambda p:p[0].mean())
for key,(xx,yy) in zip(['moss-ridge','ravine','snow-wall','brush-rock','grove','spring-shelf'],top+bottom):
    mask=np.zeros((h,w),dtype=np.uint8);mask[yy,xx]=255
    expanded=Image.fromarray(mask).filter(ImageFilter.MaxFilter(15))
    isolated=v3.copy();isolated.putalpha(ImageChops.multiply(v3.getchannel('A'),expanded))
    emit(key,isolated,'props-v3-source.png')
(root/'props.json').write_text(json.dumps(props,indent=2)+'\n');(root/'prop-sources.json').write_text(json.dumps(sources,indent=2)+'\n')
keys=['falls','pool','vent','shelter','cliff','spire','crag','moss-ridge','ravine','snow-wall','brush-rock','grove','spring-shelf']
board=Image.new('RGB',(1600,1360),'#303a38');d=ImageDraw.Draw(board)
for i,key in enumerate(keys):
    im=Image.open(root/props[key]['file']);im.thumbnail((378,300));x=i%4*400+(400-im.width)//2;y=i//4*340+12;board.paste(im,(x,y),im);d.text((i%4*400+15,i//4*340+319),key,fill='white')
board.save('previews/dawnsteam-gorge/pieces.jpg',quality=92)
