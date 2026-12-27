from pathlib import Path
import hashlib,json,urllib.request,concurrent.futures
base='https://approved-incomplete-platforms-resistance.trycloudflare.com'
root=Path('packages/client/public/art')
rows=json.load(open('art/final/world-ground-detail/manifest.json',encoding='utf-8'))['maps']
def check(row):
    folder=root/row['runtime'];m=json.load(open(folder/'manifest.json',encoding='utf-8'));t=m['tiles'][len(m['tiles'])//2]['file'];p=folder/t
    url=base+'/art/'+row['runtime']+t+'?ground=443158f8'
    with urllib.request.urlopen(url,timeout=30) as response:
        assert response.status==200
        data=response.read()
    assert hashlib.sha256(data).digest()==hashlib.sha256(p.read_bytes()).digest(),row['id']
    return {'id':row['id'],'bytes':len(data),'matched':True}
with urllib.request.urlopen(base+'/health',timeout=20) as response:
    health=json.load(response)
assert health['version']=='443158f8' and len(health['maps'])==22
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor: result=list(executor.map(check,rows))
Path('previews/world-ground-detail/online-verification.json').write_text(json.dumps({'version':health['version'],'maps':result},indent=2)+'\n',encoding='utf-8')
print('Online health:', health['version'], len(result), 'map samples matched byte-for-byte')
