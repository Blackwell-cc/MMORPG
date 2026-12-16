import './assets.mjs'
import {img,mod,createCanvas,save,src,out} from './io.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {frame,origin,release} from '../mage-prism/motion.mjs'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
const {actor,screen,sets,swap,state,panel,paper,banner,type,rect,green,russet,navy,slots,choices,defaults}=await mod('stage')
const old=await mod('../mage-prism/rig')
const write=(cv,f)=>save(cv,out+f+'.png')
{
 const cv=createCanvas(1552,720),c=cv.getContext('2d')
 paper(c,1552,720);banner(c,1552,'สลับชุดข้ามอาชีพ','ไอเทมเดียวกัน     /     ร่างฐานร่วม')
 rect(c,776,63,1,657,'#cdaa75');rect(c,37,580,1478,1,'#cdaa75')
 type(c,'ก่อนสลับชุด',388,113,26,green);type(c,'หลังสลับชุด',1164,113,26,green)
 const pair=sets()
 for(let i=0;i<4;i++){
   if(i===2)swap(pair)
   const id=i%2?'warrior':'mage',x=[221,571,994,1340][i]
   actor(c,img,id,pair[id],{},x,580,.914)
   type(c,i%2?'Warrior':'Mage',x,632,29,i%2?russet:navy)
   type(c,[0,3].includes(i)?'คทาและตำราเวท':'ดาบและโล่',x,674,21,'#734f35')
 }
 write(cv,'01-swap')
}
{
 const cv=createCanvas(1420,871),c=cv.getContext('2d')
 paper(c,1420,871);banner(c,1420,'ใบหน้า สี และท่ายืน','นักเวท   /   ชุดเริ่มต้น')
 const y=610,xs=[267,741,1165]
 rect(c,38,y,1344,1,'#c9a272')
 for(let i=0;i<3;i++){
   const x=xs[i],id=i===2?'warrior':'mage'
   if(!i)old.mage(c,img,frame(0),x,y,1)
   else actor(c,img,id,defaults[id],{},x,y,1)
   type(c,['Mage รุ่นก่อน','Mage ปรับใหม่','Warrior'][i],x,661,25,['#806246',navy,russet][i])
 }
 const {floor,front}=await scenery({origin:{y:1927}},1420,188,.805,3730,1927)
 c.drawImage(floor,0,683);c.drawImage(front,0,683)
 old.mage(c,img,frame(0),xs[0],828,screen)
 actor(c,img,'mage',defaults.mage,{},xs[1],828,screen)
 actor(c,img,'warrior',defaults.warrior,{},xs[2],828,screen)
 rect(c,0,683,1420,2,'#c8a074')
 c.shadowColor='#071d22';c.shadowBlur=5
 type(c,'กล้อง 100%',30,722,17,'#fff4d1','left')
 write(cv,'02-portrait')
}
{
 const cv=createCanvas(1280,576),c=cv.getContext('2d')
 const s=state();s.mode='cast';s.ms=680;panel(c,img,s)
 write(cv,'03-flight')
 const sheet=createCanvas(1500,810),a=sheet.getContext('2d')
 paper(a,1500,810);banner(a,1500,'สวมและถอดทีละชิ้น','ยืน   /   เดิน   /   โจมตี')
 const examples=[
 ['ถือเฉพาะตำรา',{...defaults.mage,'right-hand':'none'}],['สลับมือซ้าย',{...defaults.mage,'left-hand':'shield'}],
 ['ผสมชุด',{...defaults.mage,body:'armor',fashion:'glass'}],['ถอดอุปกรณ์',Object.fromEntries(slots.map(k=>[k,'none']))],
 ['เดินพร้อมตำรา',{...defaults.mage,head:'band'},{mode:'walk',ms:385,distance:34},-1],
 ['ปล่อยเวท',defaults.mage,{mode:'cast',ms:release}],
 ['ใส่เกราะตอนร่าย',{...defaults.mage,head:'none',body:'armor',legs:'linen'},{mode:'cast',ms:release}],
 ['แฟชั่นกับชุดหมาป่า',{...defaults.mage,head:'none',body:'wolf',legs:'wolf',fashion:'veil'}]]
 for(const [i,[label,kit,st={},side=1]] of examples.entries()){
   const x=i%4*375+188,y=i<4?373:748
   actor(a,img,'mage',kit,st,x+(st.mode==='cast'?-41:side*12),y,.586,side)
   type(a,label,x,y+39,20,green)
 }
 rect(a,41,436,1418,1,'#dab987')
 write(sheet,'04-gear')
}
const files=[]
for(const [name,ms] of [['idle',0],['cast',release]]){
 const cv=createCanvas(1280,1080)
 actor(cv.getContext('2d'),{},'mage',defaults.mage,{ms,mode:ms?'cast':'idle'},560,1024,2)
 save(cv,src+name+'.png')
 files.push({file:name+'.png',ms,sha256:createHash('sha256').update(fs.readFileSync(src+name+'.png')).digest('hex')})
}
fs.writeFileSync(src+'manifest.json',JSON.stringify({task:'G5.7 / G7.15',name:'Mage Folio',status:'Appearance and offhand proposal. Attack animation accepted in 8dac094.',
 scope:'Local visual study. No game item IDs or save changes.',art:'Original UPCLASS Mage vector parts and shared Warrior V99b equipment. See previews/mage-folio/README.md.',
 slots,choices,defaults,cell:[1280,1080],floor:[560,1024],pixelsPerRigUnit:2,worldHeight:1080/2*.28044,screenPerRigUnit:screen,faces:'right',release,tip:origin,files},null,2)+'\n')