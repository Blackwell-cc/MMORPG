import './assets.mjs'
import {img,save,createCanvas,mod,src,out} from './io.mjs'
import {fraction,origin,release,arrive,interval} from './motion.mjs'
import fs from 'node:fs'
const {base,mage,frame,person,pose,screen,type,spark,rect,range,scaleRow}=await mod('stage')
const night='#151d32',paper='#fff2d9',gold='#f5cd83',mint='#72ecdb'
function banner(c,w,name,right){
 rect(c,0,0,w,75,night);rect(c,0,73,w,2,'#ba945e')
 spark(c,41,37,16,gold);type(c,'MAGE',72,49,34,gold,'left','Georgia',700)
 rect(c,204,23,1,30,'#747186')
 type(c,name,232,46,24,paper,'left');type(c,right,w-38,46,19,mint,'right')
}
{
 const cv=createCanvas(1280,875),c=cv.getContext('2d')
 const g=c.createLinearGradient(0,75,0,682)
 g.addColorStop(0,'#e5d5bb');g.addColorStop(.49,'#fff5df');g.addColorStop(1,'#f0debd')
 rect(c,0,0,cv.width,cv.height,g)
 banner(c,cv.width,'เทียบสัดส่วนกับ Warrior','UPCLASS ONLINE    /    01')
 const y=606,x1=285,x2=988,k=.999,ratio=k/screen
 const war=pose('warrior',0,false,0,0),r=frame(0)
 for(const [h,n] of [[307,'ดวงตา'],[270,'คอ'],[236,'ไหล่'],[151,'สะโพก'],[0,'พื้น']]){
  const z=Math.round(y-h*k)
  c.save();c.setLineDash([6,7]);c.strokeStyle='#8a604a66';c.lineWidth=1;c.beginPath();c.moveTo(65,z+.5);c.lineTo(549,z+.5);c.moveTo(731,z+.5);c.lineTo(1215,z+.5);c.stroke();c.restore()
  type(c,n,640,z+5,17,'#78523f')
 }
 person(c,img,war,x1,y,k)
 mage(c,img,r,x2,y,k)
 for(const [x,name] of [[x1,'Warrior'],[x2,'Mage']])type(c,name,x,657,30,night,'center','Georgia',700)
 type(c,'ภาพขยาย '+ratio.toFixed(2)+'×',640,657,17,'#78523f')
 scaleRow(c,img,{...base,ms:680},687);rect(c,0,686,1280,2,'#b99058')
 save(cv,out+'01-scale.png')
}
{
 const cv=createCanvas(1280,576),c=cv.getContext('2d')
 range(c,img,{...base,ms:680})
 save(cv,out+'02-flight.png')
 const sheet=createCanvas(1440,995),a=sheet.getContext('2d')
 rect(a,0,0,1440,995,night)
 banner(a,1440,'จังหวะปล่อยจากปลายคทา','UPCLASS ONLINE    /    02')
 for(const [i,ms] of [0,425,500,600,700,938].entries()){
   range(c,img,{...base,ms})
   const x=i%3*480,y=75+Math.floor(i/3)*460
   const sx=[0,0,0,90,466,680][i]
   a.drawImage(cv,sx,0,600,530,x,y,479,423)
   const desc=['ท่าพัก','รวมแสง','ปล่อยเวท','แยกจากคทา','ระยะไกล','กระทบเป้า'][i]
   type(a,desc,x+24,y+449,18,paper,'left')
   type(a,(ms/1000).toFixed(3)+' วินาที',x+453,y+449,16,mint,'right')
 }
 save(sheet,out+'03-release.png')
 const check=createCanvas(1280,890),b=check.getContext('2d')
 rect(b,0,0,1280,890,night)
 banner(b,1280,'ตรวจท่าและผลจำลอง','UPCLASS ONLINE    /    03')
 for(const [i,s] of [{ms:450,armor:7,fx:false},{ms:450,guide:true,fx:false},{ms:925,turn:true},{ms:925,result:'miss',dark:true},{ms:542,result:'cancel'},{ms:695,count:3,side:-1}].entries()){
   const x=i%2*640,y=75+Math.floor(i/2)*271
   range(c,img,{...base,...s})
   b.drawImage(cv,0,51,1280,478,x,y,639,239)
   type(b,['ชุด Warrior','โครงและจุดจับ','หันกลับหลังยิง','พลาดเป้า','ยกเลิกก่อนยิง','หันซ้าย'][i],x+320,y+262,17,paper)
 }
 save(check,out+'04-tests.png')
}
for(const [name,ms] of [['idle',0],['cast',release]]){
 const cv=createCanvas(1280,1080)
 mage(cv.getContext('2d'),{},frame(ms),560,1024,2)
 save(cv,src+name+'.png')
}
const spec={task:'G5.7',status:'proposal',name:'Mage Prism',revision:1,source:'Original UPCLASS vector character and light study. No reference image embedded. Source in previews/mage-prism/.',scope:'Visual demo only. Timing, reach, gear and results are not game data.',
 cell:[1280,1080],files:['idle.png','cast.png'],faces:'right',floor:[560,1024],pixelsPerRigUnit:2,worldHeight:1080/2*.28044,camera100:.805,screenPerRigUnit:screen,eyeHeight100:307*screen,staffGripFromTop:fraction,release,arrive,interval,tip:origin}
fs.writeFileSync(src+'manifest.json',JSON.stringify(spec,null,2)+'\n')