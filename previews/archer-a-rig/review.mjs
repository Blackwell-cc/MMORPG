import {mod,img,createCanvas,save,dir,requireTools,out,fabrics} from './io.mjs'
const {loadImage}=requireTools('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(4,4)}
const {initial,letter,prepare,actor,ids,names,swap,screen}=await mod('stage')
for(const k of fabrics)img[k]=await loadImage(dir+k+'.png')
img.bg=await loadImage(out+'field.webp')
img.tailor=prepare(img)
const pine='#123c36',gold='#f0c684',dust='#b4965a'
function board(file,title,cols,{col=464,k=1.12,withMap=false,detail=false,note='UPCLASS ONLINE   /   03'}={}){
 const width=col*cols.length,y=Math.ceil(k*(detail?241:545))+74,h=y+94+(withMap?172:0)
 const cv=createCanvas(width,h),c=cv.getContext('2d')
 c.imageSmoothingQuality='high'
 const g=c.createLinearGradient(0,0,0,y+94)
 g.addColorStop(0,'#f4e5c6');g.addColorStop(.64,'#fffaed');g.addColorStop(1,'#f0ddbb')
 c.fillStyle=g;c.fillRect(0,0,width,h)
 const box=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
 box(0,0,width,75,pine);box(0,72,width,3,gold)
 letter(c,title,36,47,26,'#fff6df','Prompt','left')
 letter(c,note,width-37,46,20,gold,'Prompt','right')
 if(withMap){
  c.drawImage(img.bg,0,188,1350,172,0,h-172,width,172)
  box(0,h-172,width,2,dust)
  c.shadowBlur=6;c.shadowColor='#0f3027'
  letter(c,'กล้อง 100%',26,h-139,18,'#fff4c7','Prompt','left')
  c.shadowBlur=0
 }
 for(const [i,[id,label,option='']] of cols.entries()){
  const x=(i+.5)*col+(!detail&&id==='mage'?22:0)
  const s=initial()
  if(option==='cloth'){Object.assign(s.kits[id],{head:'none',shoulders:'none',back:'none','right-hand':'none','left-hand':'none'})}
  if(option==='nohat')s.kits[id].head='none'
  if(option==='warrior'||option==='mage')swap(s.kits,'archer',option)
  if(i)box(i*col,110,1,y-50,'#be9b635e')
  const back=c.createRadialGradient(x,y-242*k,15,x,y-242*k,col*.59)
  back.addColorStop(0,'#fffdf9');back.addColorStop(1,'#fffdfa00')
  box(i*col+1,76,col-2,y-76,back)
  box(i*col+28,y,col-56,1,dust)
  c.save()
  c.beginPath();c.rect(i*col,76,col,y-42);c.clip()
  actor(c,img,id,s.kits[id],x,y,k,1,!detail)
  c.restore()
  letter(c,label,x,y+58,26,id==='mage'?'#35477c':id==='archer'?pine:'#834931')
  if(withMap)actor(c,img,id,s.kits[id],x,h-29,screen)
 }
 save(cv,file)
}
board('lineup','ชุดเริ่มต้นบนโครงเดียวกัน',ids.map(id=>[id,names[id]]),{col:510,k:1.23,withMap:true})
board('scholar','Mage   ·   ชุดดาวเหนือ',[['mage','เสื้อและกางเกง','cloth'],['mage','ผมและใบหน้า','nohat'],['mage','ชุดเต็ม']],{col:546,k:1.3})
board('tailoring','เทียบทรงชุด   ·   ถอดผ้าคลุมและอาวุธ',ids.map(id=>[id,names[id],'cloth']),{col:462,k:1.24})
board('details','กางเกง   ·   ถุงมือ   ·   รองเท้าบูต',ids.map(id=>[id,names[id],'cloth']),{col:573,k:2.3,detail:true})
board('exchange','สลับทั้งชุด   ·   รวมอาวุธและเครื่องสวมหลัง',[
 ['warrior','Warrior  /  ชุด Archer','warrior'],['archer','Archer  /  ชุด Warrior','warrior'],
 ['mage','Mage  /  ชุด Archer','mage'],['archer','Archer  /  ชุด Mage','mage']
],{col:425,k:1.045})
