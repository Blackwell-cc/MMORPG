from pathlib import Path
from PIL import Image
import io, json, subprocess
import numpy as np
from generate import ART, PUBLIC, LIB, ROOT, PREVIEW, BASE, folders, read_json

registry=read_json(LIB/'manifest.json')
rows=[]
proc=subprocess.Popen(['git','cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def baseline(path):
    proc.stdin.write((BASE+':'+path.relative_to(ROOT).as_posix()+'\n').encode());proc.stdin.flush()
    header=proc.stdout.readline().split()
    assert header[1]==b'blob',header
    data=proc.stdout.read(int(header[2]));assert proc.stdout.read(1)==b'\n'
    return data
try:
    for entry in registry['maps']:
        name=entry['id'];runtime=PUBLIC/entry['runtime'];source=ART/entry['source']
        manifest=read_json(runtime/'manifest.json')
        original=json.loads(baseline(runtime/'manifest.json'))
        assert manifest['tiles']==original['tiles'] and (manifest['width'],manifest['height'])==(original['width'],original['height']),name
        for key in original:
            if key!='groundPreview': assert manifest[key]==original[key],(name,key)
        edges={};old_total=0;new_total=0
        for tile in manifest['tiles']:
            p=runtime/tile['file'];data=p.read_bytes();old=baseline(p)
            assert data==(source/tile['file']).read_bytes(),p
            before=Image.open(io.BytesIO(old));after=Image.open(io.BytesIO(data));after.load()
            assert before.size==after.size,(p,before.size,after.size)
            old_total+=len(old);new_total+=len(data)
            for kind,im in [('old',before),('new',after)]:
                a=np.asarray(im.convert('RGB').resize((tile['worldWidth'],tile['worldHeight']),Image.Resampling.BILINEAR),dtype=np.float32)
                edges[(tile['x'],tile['y'],kind)]=(a[:,0],a[:,-1],a[0,:],a[-1,:],tile['worldWidth'],tile['worldHeight'])
            if name!='shadowveil-pavilion-01':assert old!=data,p
        totals={'old':[],'new':[]}
        for (x,y,kind),(left,right,top,bottom,w,h) in edges.items():
            if (x+w,y,kind) in edges:
                v=edges[(x+w,y,kind)][0];totals[kind].append(float(np.mean(np.abs(right-v))))
            if (x,y+h,kind) in edges:
                v=edges[(x,y+h,kind)][2];totals[kind].append(float(np.mean(np.abs(bottom-v))))
        preview=runtime/manifest['groundPreview'];assert preview.read_bytes()==(source/manifest['groundPreview']).read_bytes()
        with Image.open(preview) as im:im.load()
        row=dict(id=name,tiles=len(manifest['tiles']),oldBytes=old_total,newBytes=new_total,meanSeamBefore=round(float(np.mean(totals['old'])),2),meanSeamAfter=round(float(np.mean(totals['new'])),2))
        rows.append(row);print(json.dumps(row),flush=True)
    assert len(rows)==22 and set(folders())=={r['id'] for r in rows}
    print('All 22 maps verified,',sum(r['tiles'] for r in rows),'decoded tiles')
    (PREVIEW/'verification.json').write_text(json.dumps(rows,indent=2)+'\n',encoding='utf-8')
finally:
    proc.stdin.close();proc.wait()
