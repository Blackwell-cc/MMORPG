import {animation,project,createCanvas,save,source,out,img,loadImage} from './io.mjs'
import {moduleFor} from '../mage-b-fit/bridge.mjs'


import fs from 'node:fs'
const {timing,draw,screen,strike,releaseBetween}=animation
const stage=await moduleFor('../mage-b-strike/stage.mjs')
const flat=createCanvas(380,135)
flat.getContext('2d').drawImage(await loadImage(project+'art/proposals/mage-b-fit/meadow.png'),-545,-7)
img.field=flat
const {view}=stage
const {header,ivory,rect,type,deep}=await moduleFor('stage.mjs')
const full=createCanvas(1280,720)
view(full.getContext('2d'),img,{ms:timing.release,rate:0})
save(full,out+'01-release.png')
const board=createCanvas(1800,616),g=board.getContext('2d')
ivory(g,1800,616);header(g,1800,'สับคทาไปข้างหน้า','การโจมตีปกติ     /     ปิดเอฟเฟกต์')
const stamps=[0,200,1000*19/60,350,450,900],labels=['ยืนพัก','ยกคทา','สับไปข้างหน้า','จังหวะปล่อย','ส่งแรงต่อ','คืนท่า']
const cx=[152,473,691,979,1287,1656]
for(const [j,t]of stamps.entries()){
 const mid=150+300*j
 if(j===3)rect(g,900,63,300,553,'#f3dfb7')
 if(j)rect(g,j*300,88,1,500,'#d7c69d')
 const r=strike(t)
 draw(g,img,r,cx[j],455,.541)
 rect(g,mid-129,455,258,1,'#bfaa7c')
 type(g,labels[j],mid,519,26,j===3?'#913e23':deep)
 type(g,(t/1000).toFixed(3)+'  วิ',mid,563,20,'#745a45')
}
save(board,out+'02-poses.png')
const tri=createCanvas(1560,668),p=tri.getContext('2d')
ivory(p,1560,668);header(p,1560,'ปลายคทาในช่วงสับ','ก่อนปล่อย     /     ปล่อย     /     หลังปล่อย')
for(let i=0;i<3;i++){
 const x=520*i,ms=[1000*19/60,350,1000*25/60][i]
 if(i===1)rect(p,x,62,520,606,'#f4e3c1')
 const r=strike(ms)
 draw(p,img,r,x+151,541,.865)
 rect(p,x+18,541,484,1,'#bcab84')
 type(p,['ก่อนปล่อย','ปล่อยจากปลายคทา','หลังปล่อย'][i],x+260,592,26,i===1?'#97442b':deep)
 type(p,(ms/1000).toFixed(3)+'  วินาที',x+260,633,19,'#685444')
}
save(tri,out+'03-beat.png')
const cell=[860,600],anchor=[356,565],timeline=[],digits=n=>+n.toFixed(4)
for(let f=0;f<=54;f++){
 const ms=1000*f/60,r=strike(ms)
 const pair=({x,y})=>[digits(x),digits(y)]
 const item={frame:f,ms:digits(ms),hand:pair(r.right.hand),orb:pair(r.orb),tip:pair(r.tip),axis:pair(r.unit)}
 if([0,12,19,21,25,27,36,45,54].includes(f)){
   const canvas=createCanvas(...cell)
   draw(canvas.getContext('2d'),img,r,...anchor,1,1,false)
   item.png='pose-'+String(f).padStart(2,'0')+'.png'
   save(canvas,source+item.png)
 }
 timeline.push(item)
}
const manifest={name:'UPCLASS Online / Mage B / forward cast 01',status:'proposal',stage:4,effects:false,
 source:'R3 B still and step 3 movement rig 5db1feb, Warrior V99g shared equipment, purpose-authored visual timing.',
 rights:'UPCLASS Online project only. All art from Blackwell-cc/MMORPG. No external artwork.',
 rig:'../../../previews/mage-b-strike/action.mjs',review:'../../../coord/screens-mage-b-strike/',
 cell,anchor,worldHeight:cell[1]*.228*1.23,faces:'right',camera100:.805,frames:timeline.length,
 frameMs:timeline.map(f=>f.ms),keys:{start:0,drive:12,release:21,follow:27,end:54},timingMs:timing,
 layout:'Parametric pose track at 60 Hz including endpoint. Nine representative transparent PNGs. Origin at floor. +Y down, local art px. Left view mirrors x. Shadow is separate.',
 hand:'right',item:animation.staffB,release:releaseBetween(0,350),timeline}
fs.writeFileSync(source+'manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log('release',manifest.release)
