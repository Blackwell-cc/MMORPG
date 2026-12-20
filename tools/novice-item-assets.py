"""Normalize the generated garment atlas; crops and alpha padding only, no repaint."""
from pathlib import Path
from PIL import Image
import json, hashlib
root=Path(__file__).resolve().parents[1]
source=root/'art/raw/novice-b-equipment-v1/atlas.png'
out=root/'packages/client/public/art/novice-b-items'
out.mkdir(parents=True,exist_ok=True)
im=Image.open(source).convert('RGBA')
w,h=im.size
cols=[0,round(w*.344),round(w*.660),w]
rows=[0,round(h*.365),round(h*.704),h]
names=['torso','upperNear','upperFar','forearm','thighNear','thighFar','bootNear','bootFar','pelvis']
parts=[]
for n,name in enumerate(names):
    x,y=n%3,n//3
    rect=(cols[x],rows[y],cols[x+1],rows[y+1])
    cell=im.crop(rect)
    box=cell.getchannel('A').point(lambda p:255 if p>8 else 0).getbbox()
    if not box:raise ValueError(name+' empty')
    cell=cell.crop(box)
    # Upper pieces overlap at the elbow; remove the wrist cuff from the upper-arm texture.
    if name.startswith('upper'):cell=cell.crop((0,0,cell.width,round(cell.height*.79)))
    if name=='forearm':cell=cell.crop((0,round(cell.height*.13),cell.width,cell.height))
    target=out/(name+'.png')
    cell.save(target)
    valid=cell.mode=='RGBA' and cell.getchannel('A').getextrema()==(0,255)
    if not valid:raise ValueError(name+' alpha validation failed')
    parts.append(dict(name=name,cell=list(rect),alpha_box=list(box),size=list(cell.size),sha256=hashlib.sha256(target.read_bytes()).hexdigest(),source='image_gen atlas.png',technical_checks_passed=valid))
(out/'parts.json').write_text(json.dumps(parts,indent=2)+'\n',encoding='utf-8')
print(json.dumps(dict(source=list(im.size),parts=[dict(name=p['name'],size=p['size'])for p in parts])))
