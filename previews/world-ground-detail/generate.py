from __future__ import annotations
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw, ImageFont
import argparse, hashlib, json, math, re, shutil, subprocess, time, io
import numpy as np
from concurrent.futures import ProcessPoolExecutor

ROOT = Path.cwd()
ART = ROOT / "art/final"
PUBLIC = ROOT / "packages/client/public/art"
LIB = ART / "world-ground-detail"
PREVIEW = ROOT / "previews/world-ground-detail"
BASE = "c99199ae"
# id: source, material A, material B, worn-path material, color mask, blend strength
MAPS = {
 "meadow-01": ("meadow-v64","forest0","forest2","civil2","green",.94),
 "hollowwood-01": ("hollowwood/runtime","forest1","forest2","civil2","green",.94),
 "forest-stairs-01": ("six-fields/forest-stairs-01","forest2","civil3","civil2","green",.95),
 "windmill-bluff-01": ("six-fields/windmill-bluff-01","forest2","rock3","rock1","green",.92),
 "frostglass-basin-01": ("frostglass-basin-v3","cold0","cold1","cold1","cold",.93),
 "embercliff-flats-01": ("embercliff-flats","rock2","rock0","rock1","rock",.93),
 "spirit-wreck-01": ("spirit-wreck","cold1","cold3","rock1","cold",.94),
 "ironwhorl-quarry-01": ("ironwhorl-quarry","rock1","civil2","rock1","rock",.95),
 "thunder-plateau-01": ("thunder-plateau","rock0","rock1","civil2","rock",.95),
 "moon-mirror-01": ("moon-mirror","cold2","cold3","cold1","cold",.91),
 "wind-rise-01": ("wind-rise","civil2","forest0","rock1","green",.94),
 "pollen-bells-01": ("pollen-bells","fantasy0","forest0","civil2","green",.94),
 "wildwood-01": ("wildwood","forest1","fantasy2","civil2","green",.92),
 "sun-ruins-01": ("sun-ruins","fantasy3","forest2","civil3","green",.93),
 "plum-ridge-01": ("plum-ridge","fantasy1","forest1","civil2","green",.94),
 "bell-pines-01": ("bell-pines","fantasy2","forest1","civil2","green",.94),
 "crystal-cavern-01": ("six-fields/crystal-cavern-01","cold3","cold2","cold1","cold",.96),
 "amber-root-01": ("six-fields/amber-root-01","forest3","forest2","civil2","green",.96),
 "caravan-camp-01": ("six-fields/caravan-camp-01","civil2","civil1","rock1","green",.93),
 "watchtower-01": ("six-fields/watchtower-01","civil3","forest2","civil2","green",.92),
 "town-01": ("village-v69","civil1","forest0","civil0","town",.92),
}
RESAMPLE = Image.Resampling
def read_json(p): return json.loads(p.read_text(encoding="utf-8"))
def save_json(p,value): p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def folders():
 s=(ROOT/"packages/client/src/art/world/map-art.ts").read_text(encoding="utf-8")
 s=s[s.index("const MAP_ART_DIRS"):s.index("const IDLE_MANIFESTS")]
 return {i:d for i,d in re.findall(r'"([^"]+)": "art/([^"]+)"',s)}
def old_bytes(p):
 rel=p.relative_to(ROOT).as_posix()
 return subprocess.check_output(["git","show",BASE+":"+rel])
def original(p):
 return Image.open(io.BytesIO(old_bytes(p))).convert("RGB")
def smooth(x):
 t=np.clip(x,0,1);return t*t*(3-2*t)
def material(key,scale=1):
 """Crop a material quadrant and blend overlapping edge pixels into a periodic tile."""
 im=Image.open(LIB/(key[:-1]+".png")).convert("RGB")
 q=int(key[-1]);w,h=im.width//2,im.height//2
 margin=8;src=np.asarray(im.crop((q%2*w+margin,q//2*h+margin,q%2*w+w-margin,q//2*h+h-margin)),dtype=np.float32)
 h,w=src.shape[:2];ox=min(56,w//10);oy=min(52,h//10);pw=w-ox;ph=h-oy
 xs=np.arange(pw);ys=np.arange(ph)
 tx=smooth(xs/ox)[None,:,None];ty=smooth(ys/oy)[:,None,None]
 x2=np.where(xs<ox,xs+pw,xs);y2=np.where(ys<oy,ys+ph,ys)
 a=src[:ph,:pw];b=src[:ph,x2];c=src[y2,:pw];d=src[np.ix_(y2,x2)]
 result=(a*tx+b*(1-tx))*ty+(c*tx+d*(1-tx))*(1-ty)
 pic=Image.fromarray(np.clip(result,0,255).astype("uint8"))
 # Keep petals and stones at character scale. The source tile covers hundreds of world units.
 pic=pic.resize((max(1,round(pw*scale)),max(1,round(ph*scale))),RESAMPLE.LANCZOS)
 arr=np.asarray(pic,dtype=np.float32);mean=arr.mean(axis=(0,1))
 return arr,mean
def periodic(mat,t,shift):
 a,_=mat;h,w=a.shape[:2]
 xs=(np.arange(t["worldWidth"])+t["x"]+shift[0])%w
 ys=(np.arange(t["worldHeight"])+t["y"]+shift[1])%h
 return a[np.ix_(ys,xs)]
def blend(old,t,cfg,materials):
 _,_,_,_,mode,strength=cfg
 W,H=t["worldWidth"],t["worldHeight"]
 base=np.asarray(old.resize((W,H),RESAMPLE.BILINEAR),dtype=np.float32)
 r,g,b=base[:,:,0],base[:,:,1],base[:,:,2]
 # Road shape is carried by the original terrain. Color masks select a worn texture
 # on paths and intentional paved zones without drawing a new route or covering water.
 if mode in ("green","town"):
  road=smooth((r-g+16)/25)*smooth((r-b+13)/28)
 elif mode=="cold":
  road=smooth((r-b+30)/31)
 else:
  road=smooth((r-g-12)/46)*.80
 wx=np.arange(W,dtype=np.float32)[None,:]+t["x"]
 wy=np.arange(H,dtype=np.float32)[:,None]+t["y"]
 wave=(np.sin(wx*.0053+wy*.0039)+.5*np.sin(wx*.0111-wy*.0087+1.7)+.35*np.sin(wx*.0019+wy*.0182+4.1))/1.85
 mix=smooth((wave+.29)/1.24)*.55
 # Keep the pattern anchored in world coordinates, and select differently scaled
 # and displaced materials across organic patches so repetition stays unobtrusive.
 a,am=materials[0];b2,bm=materials[1];c,cm=materials[2]
 pa=periodic(materials[0],t,(91,243));pb=periodic(materials[1],t,(317,129));pc=periodic(materials[2],t,(437,571))
 m=mix[:,:,None];p=road[:,:,None]
 land=pa*(1-m)+pb*m
 mean=am*(1-m)+bm*m
 detail=(land-mean)*(1-p)+(pc-cm)*p*.54
 color=(mean*(1-p)+cm*p-base)
 # Detail is transferred into the original lighting and color fields, so existing
 # snow gradients, worn paths, village paving, and painted low ground forms remain.
 delta=detail*strength+color*(.17 if mode!="town" else .23)*(1-p*.68)
 # A small low-frequency variation already exists in the authored base; preserve it.
 delta=np.clip(np.rint(delta)+128,0,255).astype("uint8")
 hi=np.asarray(Image.fromarray(delta).resize(old.size,RESAMPLE.BICUBIC),dtype=np.int16)-128
 result=np.clip(np.asarray(old,dtype=np.int16)+hi,0,255).astype("uint8")
 return Image.fromarray(result)
def encode(im,old_size):
 # Keep streaming tiles capped near the previous approved detailed Shadowveil tiles.
 # Do not reduce pixel dimensions.
 limit=max(225000,min(335000,round(old_size*1.65)))
 quality=84
 for q in [84,80,76,72,68]:
  buf=io.BytesIO();im.save(buf,"WEBP",quality=q,method=2)
  quality=q
  if buf.tell()<=limit or q==68:return buf.getvalue(),quality
def composite(original_map,old_floor,new_floor):
 im=original_map.convert("RGB");sz=im.size
 old=np.asarray(old_floor.resize(sz,RESAMPLE.LANCZOS),dtype=np.float32)
 new=np.asarray(new_floor.resize(sz,RESAMPLE.LANCZOS),dtype=np.float32)
 image=np.asarray(im,dtype=np.float32)
 dif=np.mean(np.abs(image-old),axis=2)
 # Pixels differing from the ground belong to props, shadows or painted water.
 # Feather the update only into visible terrain, keeping existing icon/landmark art.
 paint=smooth((34-dif)/26)[:,:,None]
 return Image.fromarray(np.clip(image+(new-old)*paint,0,255).astype("uint8"))
def write_image(im,p):
 p.parent.mkdir(parents=True,exist_ok=True)
 if p.suffix==".png":im.save(p,"PNG",compress_level=5)
 else:im.save(p,"WEBP",quality=93,method=3)
def map_job(id,folder,only_sample=False):
 cfg=MAPS[id]; canonical=ART/cfg[0];runtime=PUBLIC/folder
 manifest=read_json(runtime/"manifest.json")
 if id=="town-01": assert canonical.exists()
 materials=[material(cfg[1],.69),material(cfg[2],.85),material(cfg[3],.67 if cfg[4]!="town" else .56)]
 mw,mh=manifest["width"],manifest["height"]
 old_floor=Image.new("RGB",(1920,1080));new_floor=Image.new("RGB",(1920,1080))
 old_bytes_total=0;new_bytes_total=0;max_bytes=0;quality_min=100
 min_tile=manifest["tiles"][len(manifest["tiles"])//2]
 # Use the middle row and column for a representative sample, not a rim.
 min_tile=min(manifest["tiles"],key=lambda t:abs(t["x"]+t["worldWidth"]/2-mw*.53)+abs(t["y"]+t["worldHeight"]/2-mh*.55))
 for t in ([min_tile] if only_sample else manifest["tiles"]):
  rp=runtime/t["file"];sp=canonical/t["file"]
  raw=old_bytes(rp) if only_sample else rp.read_bytes()
  # Source file and runtime file correspond to the same base. Protect historical versions.
  if not only_sample:
   assert sp.exists() and sp.read_bytes()==raw,(id,t["file"])
  old=Image.open(io.BytesIO(raw)).convert("RGB")
  new=blend(old,t,cfg,materials)
  encoded,quality=encode(new,len(raw))
  decoded=Image.open(io.BytesIO(encoded)).convert("RGB")
  if t is min_tile:
   # At 100% game scale the user can assess actual native terrain detail.
   sample=Image.new("RGB",(960,720*2));a=old.resize((960,720),RESAMPLE.LANCZOS);b=decoded.resize((960,720),RESAMPLE.LANCZOS)
   sample.paste(a,(0,0));sample.paste(b,(0,720));target=PREVIEW/"samples";target.mkdir(exist_ok=True);sample.save(target/(id+".jpg"),quality=91)
  if only_sample: continue
  rp.write_bytes(encoded);sp.write_bytes(encoded)
  x=round(t["x"]*1920/mw);y=round(t["y"]*1080/mh)
  w=round((t["x"]+t["worldWidth"])*1920/mw)-x;h=round((t["y"]+t["worldHeight"])*1080/mh)-y
  old_floor.paste(old.resize((w,h),RESAMPLE.LANCZOS),(x,y));new_floor.paste(decoded.resize((w,h),RESAMPLE.LANCZOS),(x,y))
  old_bytes_total+=len(raw);new_bytes_total+=len(encoded);max_bytes=max(max_bytes,len(encoded));quality_min=min(quality_min,quality)
 if only_sample:return {"id":id,"sample":True}
 # Keep terrain fallback separate from map artwork; all maps now have the same
 # terrain-only fallback convention, including v64/v69 and Hollowwood.
 if manifest.get("groundPreview"):
  floor_name=manifest["groundPreview"]
 else:
  floor_name="floor.webp";manifest["groundPreview"]=floor_name
  save_json(runtime/"manifest.json",manifest)
  source_manifest=canonical/"manifest.json"
  sm=read_json(source_manifest);sm["groundPreview"]=floor_name;save_json(source_manifest,sm)
 floor_path=runtime/floor_name
 write_image(new_floor,floor_path);shutil.copyfile(floor_path,canonical/floor_name)
 # Preserve all landmark artwork when updating existing whole-map composites.
 # Old map pixels are retained where the original composite diverges from its floor.
 pictures=[PUBLIC/"v71/map"/(id+".webp")]
 mf=manifest.get("minimap",{}).get("file","")
 if mf and not mf.startswith("../"): pictures.append(runtime/mf)
 for f in [canonical/"map.webp",canonical/"minimap.png"]:
  if f.exists():pictures.append(f)
 seen=set()
 for p in pictures:
  p=p.resolve()
  if p in seen or not p.exists():continue
  seen.add(p)
  old=Image.open(p).convert("RGB")
  write_image(composite(old,old_floor,new_floor),p)
 return {"id":id,"runtime":folder,"source":cfg[0],"materials":list(cfg[1:4]),"tiles":len(manifest["tiles"]),"oldBytes":old_bytes_total,"newBytes":new_bytes_total,"maxTileBytes":max_bytes,"minimumQuality":quality_min}

def contact(results):
 font=ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf",19)
 ids=list(MAPS)
 # Same area before and after, 2 samples per map.
 for offset in range(0,len(ids),6):
  group=ids[offset:offset+6];sheet=Image.new("RGB",(1440,380*len(group)),(16,30,34));d=ImageDraw.Draw(sheet)
  for i,id in enumerate(group):
   p=PREVIEW/"samples"/(id+".jpg")
   if not p.exists():continue
   im=Image.open(p);a=im.crop((0,0,960,720));b=im.crop((0,720,960,1440))
   y=i*380;d.text((15,y+5),id+"   Before",fill="#e5e2d5",font=font);d.text((736,y+5),"After",fill="#a8e4ca",font=font)
   sheet.paste(a.resize((700,340),RESAMPLE.LANCZOS),(12,y+34));sheet.paste(b.resize((700,340),RESAMPLE.LANCZOS),(728,y+34))
  sheet.save(PREVIEW/f"comparison-{offset//6+1}.jpg",quality=91)
def main():
 p=argparse.ArgumentParser();p.add_argument("--sample",nargs="*");p.add_argument("--workers",type=int,default=5);p.add_argument("--maps",nargs="*");args=p.parse_args()
 fs=folders();assert set(fs)==set(MAPS)|{"shadowveil-pavilion-01"}
 ids=args.sample if args.sample else args.maps or list(MAPS)
 results=[]
 for id in ids:assert id in MAPS,id
 start=time.monotonic()
 with ProcessPoolExecutor(max_workers=min(args.workers,len(ids))) as executor:
  jobs={id:executor.submit(map_job,id,fs[id],args.sample is not None) for id in ids}
  for id,job in jobs.items():
   r=job.result();results.append(r);print(json.dumps(r,ensure_ascii=False),flush=True)
 if args.sample is not None:return
 registry=PUBLIC/"v71/map/manifest.json";data=read_json(registry)
 for r in results:
  entry=data["maps"].get(r["id"])
  if entry:
   entry["bytes"]=(PUBLIC/"v71/map"/(r["id"]+".webp")).stat().st_size
   entry["source"]="G9.109 · themed ground texture materials; existing map geography and props"
 save_json(registry,data)
 shadow=read_json(PUBLIC/fs["shadowveil-pavilion-01"]/"manifest.json")
 results.append({"id":"shadowveil-pavilion-01","runtime":fs["shadowveil-pavilion-01"],"source":"shadowveil-pavilion","materials":["shadowveil-pavilion/floor-detail.png"],"tiles":len(shadow["tiles"]),"status":"approved G9.108"})
 save_json(LIB/"manifest.json",{"base":BASE,"license":"UPCLASS Online original project artwork","materialSources":["forest.png","civil.png","rock.png","cold.png","fantasy.png"],"method":"world-aligned periodic Image Gen material detail blend with original terrain; original map layouts and objects unchanged","maps":results})
 contact(results);print("Elapsed",round(time.monotonic()-start),"s",flush=True)
if __name__=="__main__":main()
