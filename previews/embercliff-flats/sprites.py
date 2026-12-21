"""Normalize the generated transparent sheet and reuse neighbouring terrain props."""
from pathlib import Path
import json
from PIL import Image
import numpy as np
root=Path("art/final/embercliff-flats")
neighbor=Path("art/final/thunder-plateau")
sheet=Image.open(root/"prop-source.png").convert("RGBA")
keys=["brazier","temple","cliff","spring","lava","ember-crystal"]
catalog={}
sources={}
def publish(key,img,source):
    alpha=np.asarray(img.getchannel("A")).copy()
    alpha[alpha<12]=0
    alpha[alpha>=248]=255
    img.putalpha(Image.fromarray(alpha))
    box=img.getbbox()
    if not box:
        raise ValueError(key)
    img=img.crop(box)
    file=f"props/{key}.webp"
    img.save(root/file,"WEBP",quality=94,method=6)
    catalog[key]={"file":file,"cell":list(img.size)}
    sources[file]=source
for i,key in enumerate(keys):
    x=(i%3)*512;y=(i//3)*512
    publish(key,sheet.crop((x,y,x+512,y+512)),"prop-source.png")
for key in ["flag","rock","ridge","shelf","grass","flowers","coil","tree"]:
    img=Image.open(neighbor/"props"/(key+".webp")).convert("RGBA")
    publish(key,img.copy(),f"../thunder-plateau/props/{key}.webp")
    if key in ["rock","ridge","shelf","flowers","grass","tree"]:
        data=np.asarray(img).copy()
        rgb=data[:,:,:3].astype(float)
        rgb[:,:,0]=rgb[:,:,0]*1.03+9
        rgb[:,:,1]=rgb[:,:,1]*.87
        rgb[:,:,2]=rgb[:,:,2]*.81
        data[:,:,:3]=np.clip(rgb,0,255).astype("uint8")
        publish(key+"-warm",Image.fromarray(data),f"../thunder-plateau/props/{key}.webp")
(root/"props.json").write_text(json.dumps(catalog,indent=2)+"\n",encoding="utf-8")
(root/"prop-sources.json").write_text(json.dumps(sources,indent=2)+"\n",encoding="utf-8")

