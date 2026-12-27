from pathlib import Path
from PIL import Image
import json
root=Path('art/final/whitecrown-glacier');public=Path('packages/client/public/art/whitecrown-glacier-01')
m=json.loads((root/'manifest.json').read_text()); sources=json.loads((root/'sources.json').read_text())
for t in m['tiles']:
    p=root/t['file'];im=Image.open(p);im.load();assert im.size==tuple(t['cell']),p
    assert p.read_bytes()==(public/t['file']).read_bytes(),p
for key,s in m['sprites'].items():
    p=root/s['file'];im=Image.open(p);im.load();assert im.size==tuple(s['cell']),p
    assert im.mode=='RGBA' and im.getextrema()[-1][0]==0 and im.getextrema()[-1][1]>0,p
    assert p.read_bytes()==(public/s['file']).read_bytes(),p
for entry in sources['files']:
    p=root/entry['file']; im=Image.open(p);im.load();entry['technical_checks_passed']=True
assert Image.open(root/'floor.webp').size==(1920,1080)
assert Image.open(root/'map.webp').size==(1920,1080)
assert Image.open(root/'world.webp').size==(1672,941)
(root/'sources.json').write_text(json.dumps(sources,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
qa={'tiles':len(m['tiles']),'props':len({s['file'] for s in m['sprites'].values()}),'runtimeCopiesMatch':True,'sizeAndAlphaVerified':True,'groundBytes':sum((root/t['file']).stat().st_size for t in m['tiles'])}
Path('previews/whitecrown-glacier/asset-check.json').write_text(json.dumps(qa,indent=2)+'\n');print(json.dumps(qa))
