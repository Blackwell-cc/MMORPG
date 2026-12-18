import {mod,createCanvas,save} from './io.mjs'
import {W,cv,c,letter,img,header,movie} from './review-film.mjs'
const {scene,player,phase}=await mod('archery')
const {end,ranges,free}=await mod('shot')
function paint(s){
 const mode=s.field?'กล้อง 100%':s.near?'เป้าใกล้':'เป้าไกล'
 const time=Math.max(0,Math.min(end,s.time))
 header(c,W,'ยิงปกติ   /   '+(s.white?'แสงขาวเฉพาะลูกศร':'ปิดเอฟเฟกต์'),mode+'     ·     '+(s.rate===.25?'¼×':'1×'))
 c.save();c.translate(0,64)
 scene(c,img,{...s,time})
 c.restore()
 if(s.rate===.25){
  const range=s.field?ranges.field:s.near?ranges.near:ranges.far
  c.fillStyle='#112f2bea';c.beginPath();c.roundRect(562,85,226,45,9);c.fill()
  letter(c,phase(time,range)+'   ·   '+(time/1000).toFixed(3)+' s',675,115,19,'#ffeac3')
  c.fillStyle='#ad8d5c';c.fillRect(466,147,418,3)
  c.fillStyle='#de9c34';c.fillRect(466,147,418*time/end,3)
  c.fillStyle='#fff1c2';c.fillRect(466+418*free/end-1,142,3,13)
 }
}
const grid=createCanvas(1880,638),g=grid.getContext('2d')
const bg=g.createLinearGradient(0,64,0,638)
bg.addColorStop(0,'#f1dfbb');bg.addColorStop(.6,'#fffbf0');bg.addColorStop(1,'#efddb8')
g.fillStyle=bg;g.fillRect(0,64,1880,574)
header(g,1880,'ง้างธนู   ·   เล็ง   ·   ปล่อย','ขั้น 4   /   ปิดเอฟเฟกต์')
for(const [i,time] of [190,289,380,free].entries()){
 const x=i*470
 if(i){g.fillStyle='#b4996666';g.fillRect(x,93,1,518)}
 g.fillStyle='#b7945d';g.fillRect(x+22,551,426,1.3)
 player(g,img,{x:x+[184,196,211,156][i],y:551,time,k:.87})
 letter(g,['ขึ้นสาย','ง้าง','เล็ง','ลูกศรหลุดจากสาย'][i]+'   ·   '+time+' ms',x+235,604,22)
}
save(grid,'shot-04')
for(const [name,options] of Object.entries({
 'no-light-04':{time:494},'white-04':{time:494,white:true,dark:true},
 'aim-04':{time:380},'field-shot-04':{time:541,field:true,side:-1}
})){paint(options);save(cv,name)}
if(process.argv.includes('--clip')){
 await movie(paint,'Archer-Shot-04',[
  {seconds:1.3},{seconds:1.3},{seconds:3.8,rate:.25,delay:300},
  {seconds:1.3,side:-1,near:true,dark:true},{seconds:1.3,field:true},
  {seconds:1.3,field:true,side:-1},{seconds:1.3}
 ])
 await movie(paint,'Archer-White-04',[
  {seconds:1.3,white:true,dark:true},{seconds:3.8,rate:.25,delay:300,white:true,dark:true},
  {seconds:1.3,white:true,field:true},{seconds:1.3,white:true,side:-1,dark:true}
 ])
}
