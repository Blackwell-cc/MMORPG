from pathlib import Path
import json, subprocess, numpy as np
from PIL import Image
root=Path("art/final/shadowveil-pavilion")
m=json.loads((root/"manifest.json").read_text(encoding="utf-8"))
imgs={}
for t in m["tiles"]:
    p=root/t["file"]
    im=Image.open(p).convert("RGB");assert list(im.size)==t["cell"],t["file"]
    # Downsample to world pixel resolution exactly as the game camera usually sees.
    imgs[(t["x"],t["y"])]=np.asarray(im.resize((t["worldWidth"],t["worldHeight"]),Image.Resampling.BILINEAR),dtype=np.int16)
    assert p.read_bytes()==(Path("packages/client/public/art/shadowveil-pavilion-01")/t["file"]).read_bytes(),t["file"]
seams=[]
for (x,y),a in imgs.items():
    for step,axis in [((960,0),1),((0,720),0)]:
        b=imgs.get((x+step[0],y+step[1]))
        if b is None:continue
        if axis==1:
            seam=np.abs(a[:,-1]-b[:,0]).mean()
            local=(np.abs(a[:,-2]-a[:,-1]).mean()+np.abs(b[:,1]-b[:,0]).mean())/2
        else:
            seam=np.abs(a[-1]-b[0]).mean()
            local=(np.abs(a[-2]-a[-1]).mean()+np.abs(b[1]-b[0]).mean())/2
        seams.append((seam,local))
seams=np.array(seams)
ratio=float(seams[:,0].mean()/seams[:,1].mean())
print(f"{len(imgs)} ground files, {len(seams)} joins checked, seam contrast ratio {ratio:.2f}")
assert ratio<1.7,"Seams are too visible"
base=subprocess.check_output(["git","show","7bb2f959:art/final/shadowveil-pavilion/layout.json"])
assert base==(root/"layout.json").read_bytes()
print("Layout, props, and colliders exactly preserved.")
