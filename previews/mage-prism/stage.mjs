import {mage} from './rig.mjs'
import {frame,destination,arrive,interval,screen,release,cancel,duration} from './motion.mjs'
import {lights} from './fx.mjs'
import {pose,person} from '../mage-b-fit/rig.mjs'
import {type,spark,rect} from '../mage-b-fit/stage.mjs'
export {type,spark,rect,pose,person,mage,screen,frame,release,cancel,duration}
export const base={ms:0,count:1,side:1,fx:true,result:'hit',armor:0,calm:false,dark:false,turn:false,guide:false}
export function beat(s){
 const n=Math.min(s.count-1,Math.max(0,Math.floor((s.ms-248)/interval)))
 const t=s.ms-n*interval
 if(s.result==='cancel'&&t>=cancel)return 'ยกเลิก'
 if(t<80)return 'ตั้งท่า'
 if(t<262)return 'ส่งคทาไปข้างหน้า'
 if(t<release)return s.fx?'รวมแสง':'ยกคทา'
 if(t<574)return 'ปล่อยเวท'
 if(t<arrive)return s.fx?'ลูกพลังเดินทาง':'ตามแรง'
 if(t<1050&&s.fx)return s.result==='hit'?'โดนเป้า':'พลาดเป้า'
 return t>=duration(1)?'ตั้งท่า':'คืนท่า'
}
export function world(c,img,s,x,y,k){
 const r=frame(s.ms,s.result==='cancel',s.count),face=s.turn&&s.result!=='cancel'&&s.ms>=release+(s.count-1)*interval+110?-1:1
 c.save();c.translate(x,y);c.scale(k*s.side,k)
 const drop=s.result==='miss'?156:0
 const t=s.ms-arrive-Math.max(0,Math.floor((s.ms-arrive)/interval))*interval
 const reacts=s.fx&&s.result==='hit'&&!s.calm&&s.ms<arrive+(s.count-1)*interval+256&&t>=0&&t<256
 const pulse=reacts?Math.sin(t/256*Math.PI)*Math.exp(-t/140):0
 c.save();c.translate(destination.x,destination.y+drop+77)
 const shade=c.createRadialGradient(0,0,16,0,0,125)
 shade.addColorStop(0,'#08192c94');shade.addColorStop(1,'#07182b00')
 c.save();c.scale(1,.24);rect(c,-125,-125,250,250,shade);c.restore()
 c.translate(21*pulse,0)
 c.scale(1+.12*pulse,1-.14*pulse)
 const h=.44*125/.28044,sl=h/349
 c.drawImage(img.leaf,-184*sl,-363*sl,370*sl,380*sl)
 c.restore()
 mage(c,img,r,0,0,1,face,s.armor,s.guide)
 lights(c,r,s)
 c.restore()
}
export function range(c,img,s,labels=false){
 c.save()
 c.drawImage(img.range,0,0)
 const g=c.createRadialGradient(600,280,180,600,280,769)
 g.addColorStop(0,'#080c2d05');g.addColorStop(1,'#081130aa')
 rect(c,0,0,1280,576,g)
 if(s.dark)rect(c,0,0,1280,576,'#0a103e94')
 world(c,img,s,s.side===1?211:1069,510,.86)
 if(labels){
   const a=s.side===1?'right':'left',x=s.side===1?1232:48
   c.shadowColor='#0a1426';c.shadowBlur=8;c.shadowOffsetY=1
   type(c,'UPCLASS    /    MAGE',x,430,23,'#ffe5a6',a,'Georgia',700)
   type(c,beat(s),x,478,35,'#fffaf0',a)
   type(c,(s.fx?'เปิดแสง':'ปิดแสง')+'    ·    '+(s.speed===.25?'¼×':'1×'),x,516,22,'#befff1',a)
 }
 c.restore()
}
export function scaleRow(c,img,s,top=0){
 c.save();c.translate(0,top)
 c.drawImage(img.field,0,0)
 if(s.dark)rect(c,0,0,1280,188,'#07103faa')
 const war=pose('warrior',0,false,0,0),y=147
 person(c,img,war,154,y,screen)
 mage(c,img,frame(0),312,y,screen)
 world(c,img,s,s.side===1?646:1036,149,screen)
 c.shadowColor='#06191e';c.shadowBlur=5;c.shadowOffsetY=1
 type(c,'Warrior',154,174,16,'#fff7da')
 type(c,'Mage',312,174,16,'#fff7da')
 type(c,'กล้อง 100%',1218,172,16,'#fff7da')
 c.restore()
}