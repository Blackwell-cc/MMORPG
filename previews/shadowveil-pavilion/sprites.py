"""Extract the six approved prop designs, reuse cold-border details, and recolor woodland materials."""
from pathlib import Path
import json
from PIL import Image
import numpy as np
root=Path("art/final/shadowveil-pavilion")
cold=Path("art/final/frostglass-basin-v3/props")
sheet=Image.open(root/"prop-source.png").convert("RGBA")
keys=["pavilion","mirror","twisted-plum","ruins","shadow-ledge","waterfall"]
catalog={}
sources={}
def publish(key,img,source):
    a=np.asarray(img.getchannel("A")).copy()
    a[a<24]=0
    a[a>=248]=255
    img.putalpha(Image.fromarray(a))
    box=img.getbbox()
    if not box:
        raise ValueError(key)
    img=img.crop(box)
    file=f"props/{key}.webp"
    img.save(root/file,"WEBP",quality=94,method=6)
    catalog[key]={"file":file,"cell":list(img.size)}
    sources[file]=source
def grade(img,amount,tree=False):
    data=np.asarray(img.convert("RGBA")).copy()
    rgb=data[:,:,:3].astype(float)
    lum=.2126*rgb[:,:,0]+.7152*rgb[:,:,1]+.0722*rgb[:,:,2]
    target=np.stack([lum*.38+16,lum*.40+17,lum*.58+24],axis=-1)
    if tree:
        target=rgb*np.array([.72,.77,.91])+np.array([8,7,13])
    data[:,:,:3]=np.clip(rgb*(1-amount)+target*amount,0,255).astype("uint8")
    return Image.fromarray(data)
for i,key in enumerate(keys):
    x=(i%3)*512;y=(i//3)*512
    publish(key,sheet.crop((x,y,x+512,y+512)),"prop-source.png")
for key in ["fir","pine","mesa","ridge","rock","grass","flowers","crystal","stoneLamp"]:
    file=cold/(key+".webp")
    img=Image.open(file).convert("RGBA")
    publish(key,img.copy(),f"../frostglass-basin-v3/props/{key}.webp")
    if key not in ["stoneLamp"]:
        publish(key+"-shadow",grade(img,.74,key in ["fir","pine"]),f"../frostglass-basin-v3/props/{key}.webp")
plum=Path("art/final/plum-ridge/props/plum.webp")
publish("plum",grade(Image.open(plum),.74,True),"../plum-ridge/props/plum.webp")
# Reciprocal north track of Frostglass: preserve the existing transparent road shape.
track=Path("packages/client/public/art/v64/gates/path-south.webp")
img=Image.open(track).convert("RGBA")
a=np.asarray(img).copy();rgb=a[:,:,:3].astype(float)
lum=.2126*rgb[:,:,0]+.7152*rgb[:,:,1]+.0722*rgb[:,:,2]
a[:,:,:3]=np.clip(np.stack([lum*.81+23,lum*.86+25,lum*.94+36],axis=-1),0,255).astype("uint8")
# Keep source frame dimensions/anchor for the vertical approach.
file="props/frost-track.webp";Image.fromarray(a).save(root/file,"WEBP",quality=94,method=6)
catalog["frost-track"]={"file":file,"cell":list(img.size)};sources[file]="../../../packages/client/public/art/v64/gates/path-south.webp"
(root/"props.json").write_text(json.dumps(catalog,indent=2)+"\n",encoding="utf-8")
(root/"prop-sources.json").write_text(json.dumps(sources,indent=2)+"\n",encoding="utf-8")

