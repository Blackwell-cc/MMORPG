import {keepInterior} from "./ink.mjs"
import {outfit} from '../necromancer-rig/rig.mjs'
import {sets} from './design.mjs'
import {hairClip} from './layers.mjs'
const tiles=new Map(),icons=new Map(),byId=new Map()
let img,actor,snap,wear={},role='binder',picture,bag,bar
const title=()=>({binder:'Soul Binder',keeper:'Necromancer',reaper:'Soul Reaper'})[role]
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const ctx=c=>c.getContext('2d',{willReadFrequently:true})
const bounds={
 a:[ [0,0,305,256],[0,254,307,242],[0,495,307,252],[0,746,304,278] ],
 b:[ [0,0,288,256],[0,249,311,245],[0,478,310,273],[0,729,309,295] ],
 c:[ [0,0,336,258],[0,252,309,247],[0,499,341,254] ]
}
// Read the independent inked components on each concept sheet. Discard
// neighbouring cells by connectivity and retain the original highlights.
function sprite(source,box,alpha=false,slot){
 const [x,y,w,h]=box,c=canvas(w,h),g=ctx(c)
 g.drawImage(source,x,y,w,h,0,0,w,h)
 if(alpha)return c
 const data=g.getImageData(0,0,w,h),p=data.data,n=w*h
 const mark=new Uint8Array(n),q=new Int32Array(n)
 for(let j=0;j<n;j++){
  const i=j*4,r=p[i],b=p[i+2],v=p[i+1]
  mark[j]=(r>222&&v>203&&b>171&&r>=v&&v>=b&&r-b<72)?0:1
 }
 let best=[],weight=-1
 for(let j=0;j<n;j++)if(mark[j]===1){
  let a=0,b=1;q[0]=j;mark[j]=2
  while(a<b){
   const k=q[a++]
   for(const m of [k-w,k+w,k-1,k+1])if(mark[m]===1&&Math.abs(m%w-k%w)<2){q[b++]=m;mark[m]=2}
  }
  if(b>weight){weight=b;best=q.slice(0,b)}
 }
 mark.fill(0)
 let l=w,r=0,t=h,d=0
 for(const k of best){
  const x=k%w,y=Math.floor(k/w)
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y);mark[k]=1
 }
 // Small internal specular highlights belong to the painted object.
 for(let j=0;j<n;j++)if(!mark[j]){
  let a=0,b=1;q[0]=j;mark[j]=2
  while(a<b){
   const k=q[a++]
   for(const m of [k-w,k+w,k-1,k+1])if(mark[m]===0&&Math.abs(m%w-k%w)<2){q[b++]=m;mark[m]=2}
  }
  if(keepInterior(p,w,h,q,b,slot))for(let i=0;i<b;i++)mark[q[i]]=1
 }
 for(let i=0;i<n;i++)if(mark[i]!==1)p[4*i+3]=0
 g.putImageData(data,0,0)
 const out=canvas(1+r-l,1+d-t)
 ctx(out).drawImage(c,-l,-t)
 return out
}
// The class board, field actor and inventory sample the same layered art.
function starterIcons(){
 const paint=(part,draw)=>{
  const id='sb-gear-requiem-'+part, c=canvas(112,112)
  draw(ctx(c))
  icons.set(id,c.toDataURL())
  byId.set(id,'requiem')
 }
 paint('scythe',g=>{
  g.translate(46,52);g.rotate(.8);g.scale(.074,.074);g.translate(-540,-675)
  g.drawImage(img.gear,26,12,968,398,26,12,968,398)
  g.drawImage(img.gear,745,410,134,1126,745,410,134,1126)
 })
 paint('lantern',g=>g.drawImage(img.gear,230,985,255,486,27,1,58,110))
 paint('head',g=>g.drawImage(img.gear,39,410,643,524,2,12,108,88))
 paint('body',g=>{
  g.drawImage(img.souls,843,49,402,361,1,13,110,96)
  for(const side of [-1,1]){
   g.save();g.translate(56+side*29,29);g.rotate(-side*.35)
   g.drawImage(img.souls,530,474,214,306,-14,-6,28,45);g.restore()
  }
  g.drawImage(img.souls,490,24,292,396,21,12,70,96)
  g.drawImage(img.souls,20,520,405,237,16,3,80,39)
 })
 paint('legs',g=>{
  for(const side of [-1,1]){
   g.save();g.translate(56,0);g.scale(side,1)
   g.drawImage(img.souls,480,848,275,372,-4,2,52,74)
   g.drawImage(img.souls,894,985,307,198,3,69,53,37)
   g.restore()
  }
 })
}
function extract(){
 starterIcons()
 for(const set of sets){
  const key=set.art[0],row=Number(set.art[1])-1
  const src=img[set.id==='plum'?'plum':key]
  const boxes=set.id==='plum'?[[35,0,529,447],[530,0,427,450],null,[0,475,481,545],[497,479,480,545]]:
    key==='d'?(row?[[452,512,342,482],null,[969,536,305,434],[1276,527,232,435]]:
     [[449,24,263,441],null,[965,49,313,404],[1280,65,234,390]]):
    [bounds[key][row],[309,256*row,289,256],null,[885,256*row,334,256],[1227,256*row,303,256]]
  set.pieces.forEach((it,i)=>{
   const pic=boxes[i]?sprite(src,boxes[i],false,it.slot):sprite(img.clips,set.clip,true)
   byId.set(it.id,set.id);tiles.set(set.id+it.slot,pic)
   const icon=canvas(112,112),g=ctx(icon),k=103/Math.max(pic.width,pic.height)
   g.drawImage(pic,56-pic.width*k/2,56-pic.height*k/2,pic.width*k,pic.height*k)
   icons.set(it.id,icon.toDataURL())
  })
 }
}

// The grip remains on the original rig. Each socket is measured on the
// individual icon. Paint a full-length round shaft under the foreshortened blade.
const sockets={maple:[.75,.31],prism:[.76,.31],solar:[.75,.27],bat:[.76,.29],censer:[.74,.29],kite:[.77,.29],hart:[.73,.33],gear:[.75,.31],ferry:[.76,.33],storm:[.75,.3],plum:[.77,.32],caldera:[.72,.23]}
const tones={maple:353,prism:266,solar:214,bat:297,censer:14,kite:199,hart:38,gear:24,ferry:174,storm:244,plum:258,pagoda:271,caldera:353}
const rad=Math.PI/180
function custom(c,r,item){
 if(item==='vessel'){
  const pic=tiles.get(wear.lantern+'left-hand')
  if(!pic||wear.lantern==='bud')return false
  const w=pic.width*100/pic.height
  c.save();c.rotate(((r.swing?.sway??r.fold*.75)-r.right.hand.a)*rad)
  c.drawImage(pic,-w/2,2,w,100)
  c.restore();return true
 }
 const pic=tiles.get(wear.scythe+'right-hand')
 if(!pic||wear.scythe==='bud')return false
 const a=(r.swing?.angle??0)*rad,s=r.swing
 const len=s?Math.hypot(s.sx,s.sy):1
 const width=s?-(Math.cos(a)*s.bx+Math.sin(a)*s.by):1
 const shear=s?Math.sin(a)*s.bx-Math.cos(a)*s.by:0
 const hue=tones[wear.scythe],grad=c.createLinearGradient(-9,0,9,0)
 grad.addColorStop(0,'#271927');grad.addColorStop(.44,'hsl('+hue+' 47% 53%)');grad.addColorStop(1,'#301e26')
 c.save();c.scale(1,len);c.fillStyle=grad;c.strokeStyle='#261b23';c.lineWidth=3
 c.beginPath();c.roundRect(-8,-242,16,438,6);c.fill();c.stroke()
 for(const y of [-195,-182,-60,56,148,178,188]){
  const gold=c.createLinearGradient(-10,0,11,0)
  gold.addColorStop(0,'#71341a');gold.addColorStop(.4,'#ffe896');gold.addColorStop(1,'#9f4d23')
  c.fillStyle=gold;c.beginPath();c.roundRect(-11,y,22,8,3);c.fill();c.stroke()
 }
 c.fillStyle='hsl('+hue+' 80% 60%)';c.beginPath();c.moveTo(-10,192);c.lineTo(0,201);c.lineTo(10,192);c.closePath();c.fill();c.stroke()
 c.restore()
 const [u,v]=sockets[wear.scythe]
 c.save()
 c.transform(Math.sign(width||1)*Math.max(.07,Math.abs(width)),shear,0,len,0,0)
 c.translate(0,-235)
 c.scale(357,335);c.translate(-u,-v)
 c.clip(new Path2D('M0 0H1V1H.81L.71 .43L.595 .36L.46 .36L0 .7Z'))
 c.drawImage(pic,0,0,1,1);c.restore()
 return true
}
const variants=new Map()
function variant(id){
 if(variants.has(id))return variants.get(id)
 if(!tones[id])return img.green
 const c=canvas(img.green.width,img.green.height),g=ctx(c)
 g.drawImage(img.green,0,0)
 const p=g.getImageData(0,0,c.width,c.height),buf=p.data
 const paint=canvas(1,1).getContext('2d')
 paint.fillStyle='hsl('+tones[id]+' '+(id==='plum'?21:54)+'% 46%)'
 paint.fillRect(0,0,1,1)
 const rgb=paint.getImageData(0,0,1,1).data
 for(let j=0;j<buf.length;j+=4){
  if(!buf[j+3])continue
  const r=buf[j],g=buf[j+1],b=buf[j+2]
  if(g>=r*.9 && b<g*.92 || (j/4/c.width>824 && r<180)){
   const l=(r+g+b)/3
   for(let k=0;k<3;k++)buf[j+k]=l*(.32+rgb[k]/135)
  }
 }
 g.putImageData(p,0,0);variants.set(id,c)
 return c
}
function sync(list){
 const worn=Object.fromEntries(list.map(it=>[it.slot,it.itemTypeId==="fashion.soul-crown"?"crown":byId.get(it.itemTypeId)]))
 // Requiem uses the original hood and clothing layers. Its hands must stay equipped.
 for(const slot of ['head','body','legs'])if(worn[slot]==='requiem')delete worn[slot]
 const main=worn['right-hand']
 role="binder"
 wear={head:worn.head||'base',body:worn.body||'base',legs:worn.legs||'base',scythe:main||'off',lantern:worn['left-hand']||'off'}
 const body=variant(worn.body),leg=worn.legs===worn.body?body:variant(worn.legs)
 const cloth={...wear,body:worn.body?'bud':'base',legs:worn.legs?'bud':'base'}
 let theme=body
 if(body!==leg){theme=canvas(body.width,body.height);const g=ctx(theme);g.drawImage(body,0,0);g.clearRect(0,812,theme.width,theme.height-812);g.drawImage(leg,0,812,leg.width,leg.height-812,0,812,leg.width,leg.height-812)}
 picture={...img,green:theme,wear:cloth,custom,paintClip:c=>hairClip(c,img,wear.head,role),
  coat:worn.body!=='bud'?tiles.get(worn.body+'body'):null,boots:worn.legs!=='bud'?tiles.get(worn.legs+'legs'):null}

}
export function drawBinder(c,r,x,y,size,face,state={}){
 if(role==='binder'){
  const kit=outfit('necro')
  if(wear.scythe==='off')kit.left='none'
  if(wear.lantern==='off')kit.right='none'
  if(wear.head!=='base')kit.head='none'
  actor(c,picture,'necro',kit,r,x,y,size,face)
 }
}
const outfits=new WeakMap()
// (G7.219) `own` brings the player's own head and the layers of shared gear. Only the
// Soul Binder hood covers the hair; an empty head slot shows the bare head.
export function select(gear,own){
 if(!outfits.has(gear)){
  sync(Object.entries(gear).map(([slot,itemTypeId])=>({slot,itemTypeId})))
  outfits.set(gear,{picture,wear})
 }
 ;({picture,wear}=outfits.get(gear))
 if(!own)return
 const set=byId.get(gear.head)
 const head=set==='requiem'?'base':set??'own'
 wear={...wear,head}
 picture={...picture,own,wear:{...picture.wear,head}}
}
export function prepareArt(images,draw){img=images;actor=draw;extract()}
export const icon=id=>icons.get(id)
