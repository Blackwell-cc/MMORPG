import {bundle,moduleFor,dir} from './bridge.mjs'
import {img,project,out,source,loadImage,createCanvas,save,rig} from './io.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
import {paths} from '../warrior-rig-v99/io.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const st=await moduleFor('stage.mjs')
const zoom=cameraScale(100)
if(Math.abs(zoom*.228*1.23-rig.screen)>1e-9)throw Error('Update preview scale to camera')
const {stage,director,header,ivory,rect,type,deep,cream,gold}=st
const cast=['mage','warrior']
const {floor,front}=await scenery({origin:{y:1970}},1280,158,zoom,3770,1970-(133-79)/zoom)
floor.getContext('2d').drawImage(front,0,0)
img.map=floor
const b64=(p,kind='image/png')=>'data:'+kind+';base64,'+fs.readFileSync(project+p).toString('base64')
const data={map:'data:image/png;base64,'+floor.toBuffer('image/png').toString('base64'),
 source:b64('art/proposals/mage-stills-r3/B.png'),face:b64(paths.face),parts:b64(paths.parts),shadow:b64(paths.shadow)}
if(process.argv.includes('--html')){
 const app=await bundle('controls.mjs','iife')
 const html=fs.readFileSync(dir+'viewer.html','utf8')
   .replace('/*APP*/',()=>app).replace('/*DATA*/',()=>JSON.stringify(data))
   .replace('FONT_URL',b64('previews/field-hud/prompt/Prompt-SemiBold.ttf','font/ttf'))
   .replace('FONT_LICENSE',()=>fs.readFileSync(project+'previews/field-hud/prompt/OFL.txt','utf8'))
 fs.writeFileSync(out+'Mage-B.html',html)
 console.log('Standalone viewer ready',html.length)
}
if(process.argv.includes('--stills')){
 const cv=createCanvas(1552,706),c=cv.getContext('2d')
 ivory(c,1552,706);header(c,1552,'สลับชุดข้ามอาชีพ','ชุดเดียวกัน    /    ร่างฐานร่วม')
 for(let k=0;k<2;k++){
   const x=k*776+388
   type(c,k?'หลังสลับชุด':'ก่อนสลับชุด',x,112,26,deep)
   for(let i=0;i<2;i++){
     let px=x+(i-.5)*366
     rig.person(c,img,rig.pose(cast[i],k?7:0,false,0,0),px,580,.94,1)
     type(c,i?'Warrior':'Mage',px,632,27,i?'#814833':'#314c8d')
     type(c,(i^k)?'เกราะเริ่มต้น':'ชุดนักปราชญ์',px,670,20,'#705640')
   }
 }
 rect(c,776,91,1,580,'#c8af80');rect(c,36,580,1480,1,'#c8af80')
 save(cv,out+'01-swap.png')
 const sheet=createCanvas(1552,698),g=sheet.getContext('2d')
 ivory(g,1552,698);header(g,1552,'จากภาพที่เลือกสู่โครงเคลื่อนไหว','B    /    นักปราชญ์')
 rect(g,40,594,1472,1,'#c8af80')
 const titles=['ภาพที่เลือก','ยืนพัก','ก้าวขวา','หันซ้าย']
 for(const [j,xx]of [194,581,970,1354].entries()){
   if(j===0){
     const k=.339
     g.drawImage(img.source,xx-556*k,594-1397*k,1102*k,1427*k)
   }else{
     const r=rig.pose('mage',0,j>1,rig.stride*(j===2?.005:.53),0)
     rig.person(g,img,r,xx,594,.99,j===3?-1:1)
   }
   type(g,titles[j],xx,652,26,j?'#284974':'#644c3a')
 }
 save(sheet,out+'02-motion.png')
 const page=createCanvas(1280,720)
 for(const [file,t,b] of [['03-bones',1.69,true],['04-field',1.42,false],['05-return',12.26,false]]){
   stage(page.getContext('2d'),img,director(t),b);save(page,out+file+'.png')
 }
 save(floor,source+'meadow.png')
}
if(process.argv.includes('--layers')){
 const dims=[480,520],anchor=[240,492],r=rig.pose('mage',0,false,0,0)
 const items=[]
 for(const k of [...rig.layers,'idle']){
   const cv=createCanvas(...dims),c=cv.getContext('2d')
   c.translate(...anchor);rig.paint(c,img,r,k==='idle'?null:k)
   const file=k+'.png';save(cv,source+file)
   items.push({file,sha256:createHash('sha256').update(fs.readFileSync(source+file)).digest('hex')})
 }
 const ref=JSON.parse(fs.readFileSync(project+'art/proposals/mage-stills-r3/manifest.json')).files[1]
 const {kit,actor,cloth,sway,...joints}=r
 const meta={name:'UPCLASS Online / Mage 01 / scholar B movement & fitting',status:'proposal',
   ownerDecision:{still:'R3 B',status:'approved',date:'2026-12-16',source:'../mage-stills-r3/B.png',sha256:ref.sha256,scope:'Still only. Rig, motion and fitting await review.'},
   source:'Original UPCLASS R3 B. Hand-authored coat, sleeves, leg panels and hat-off hair. Warrior V99g dimensions, gait, boots and equipment painters. No external art.',
   rights:'Project use. Original art selected by owner for Blackwell-cc/MMORPG.',
   cell:dims,anchor,worldHeight:dims[1]*.228*1.23,frames:1,keys:{idle:0},frameMs:[0],faces:'right',camera100:zoom,
   layout:'Stack idle layers in listed order. idle.png is a separate composite check. No shadows in the parts. meadow.png is the offline map strip.',
   layers:items.slice(0,-1),composite:items.at(-1),
   rig:{version:'mage-b-fit / 1',entry:'../../../previews/mage-b-fit/rig.mjs',build:'../../../previews/mage-b-fit/build.mjs',
    dimensions:'V99g / warrior-rig-v99/skeleton.mjs',gait:'warrior-gait-v99c/gait.mjs',coordinateSystem:'Local art pixels from ground anchor, +y down. Clockwise degrees. Mirror only at draw for left.',
    walk:{strideWorld:rig.stride,cycleSeconds:rig.period,drive:'distance',stop:'idle immediately'},idleSeconds:3.7,
    artToWorld:.228*1.23,joints,kit,slots:rig.slots,mask:'1 beret, 2 body, 4 trousers, 8 right, 16 left. Preview flags only.',
    attachments:{head:'neck',body:'chest + shoulders + elbows',legs:'hips + knees + ankles',right:'right.hand',left:'left.hand',
      staff:{grip:[0,0],orb:[-3.2,-84.5],base:[6.6,201.8]}},shadow:{texture:'art/final/warrior-v8/shadow.png',rect:[-171,-34,355,69]}}}
 fs.writeFileSync(source+'manifest.json',JSON.stringify(meta,(k,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n')
}
