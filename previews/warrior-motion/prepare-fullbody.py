from pathlib import Path
from PIL import Image
import numpy as np,json
r=Path('art/raw/warrior-v4'); out=Path('art/final/warrior-v4');out.mkdir(exist_ok=True)
im=Image.open(r/'walk-clean.png').convert('RGBA')
atlas=Image.new('RGBA',(2304,1536))
meta=[]
for i in range(9):
 if i<8:
  cw,ch=im.width/4,im.height/2
  left,top=round(i%4*cw),round(i//4*ch)
  tile=im.crop((left,top,round(left+cw),round(top+ch)))
  a=np.array(tile)
  y,x=np.where(a[:,:,3]>=96); bbox=(int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1))
  # Core hair above face and shoulders, excluding transparent RGB.
  upper=a[:round(ch*.39)]
  mask=(upper[:,:,3]>180)&(upper[:,:,0]>upper[:,:,1]*1.12)&(upper[:,:,1]>upper[:,:,2]*1.1)&(upper[:,:,0]>65)
  hy,hx=np.where(mask)
  center=(int(hx.min())+int(hx.max()))/2
  scale=.555
 else:
  tile=Image.open('art/raw/warrior-v2/combo.png').crop((915,817,1168,1241))
  bbox=(0,0,253,424);center=1040-915;scale=.555
 ground=bbox[3] if i<8 else 1233-817
 tile=tile.crop(bbox)
 resized=tile.resize((round(tile.width*scale*2),round(tile.height*scale*2)),Image.Resampling.LANCZOS)
 x=round((192+(bbox[0]-center)*scale)*2);y=round((240+(bbox[1]-ground)*scale)*2)
 atlas.alpha_composite(resized,(i%3*768+x,i//3*512+y))
 meta.append(dict(index=i,source='walk-clean.png' if i<8 else '../warrior-v2/combo.png',scale=scale,ground=ground,headCenter=center,bbox=bbox,pivot=[192,240]))
atlas.save(out/'locomotion.png')
(out/'frames.json').write_text(json.dumps(meta,indent=2))
