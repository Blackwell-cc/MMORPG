import {kit,stepRank,stepRange} from './stone-kit.mjs'
import {skillBar} from './skill-bar.mjs'
import {paint,ward,ground} from './stone-art.mjs'
import {magePaths} from '@upclass/shared/data/mage-ii.ts'

const moves=kit.map(k=>[k.name,'Lv.'+k.rank,k.desc,k.cost+' MP · '+k.cd/1000+' วิ'])
const previewStep=stepRank(Number(new URLSearchParams(location.search).get('stepLv')))
const {bind:attach,announce,badge}=skillBar('stoneII',moves,8)
const armor=badge(3,moves[3].join(' · '))
const chain=badge(4,'ชีพจรอัสนี · ยิงปกติครั้งที่ 3 ชิ่งเพิ่ม 3 ตัว')
const fracture=badge(5,'รอยร้าวมรณะ · เป้าหมายที่เปิดจุดอ่อนรับเวทแรงขึ้น 15% · โอกาสคริ +20% ดาเมจคริ +25%')
const core=badge(6,'แก่นศิลานิรันดร์ · HP ต่ำกว่า 30% ได้โล่ 20% ลดดาเมจ 20% นาน 5 วิ · พัก 40 วิ')
let state,received,player,tip
const clock=()=>state.time+Math.min(85,performance.now()-received)
export function bind(room){
 state=player=tip=null
 attach(room,s=>{
  if(!s.plan&&!state&&previewStep!==s.stepLevel)room.send('stoneII',{previewStep})
  if(!s.plan&&s.stepLevel!==state?.stepLevel){
   moves[2][1]='Lv.'+s.stepLevel+' · ระยะ '+stepRange(s.stepLevel)+' หน่วย'
   const button=document.querySelector('.ahud-hotbar .ff-slot[data-key="3"]')
   if(button)button.title=moves[2].join(' · ')
  }
  if(s.notice&&s.seq!==state?.seq)announce(s.notice)
  received=performance.now();state=s
  for(const [icon,shield] of [[armor,s.armor],[core,s.core]]){
   icon.hidden=shield.until<=s.time
   icon.textContent=Math.max(0,Math.ceil((shield.until-s.time)/1000))
   if(!icon.dataset.desc)icon.dataset.desc=icon.title
   icon.title=icon.dataset.desc+' · โล่เหลือ '+shield.hp
  }
  const flash=s.fx.some(e=>e.kind==='chain'&&s.time-e.at<600)
  chain.hidden=!s.charge&&!flash
  chain.textContent=flash?'⚡':s.charge+'/3'
  fracture.hidden=s.plan?.b[5]===0||!s.marks.some(([,v])=>v.weak>s.time)
 })
}
export function animate(b,now){
 const a=state?.cast
 if(!a){if(b.cast?.trialSide)b.cast=undefined;return}
 // The gauntlet skills use the accepted right punch. Stone spells keep the levitating rune hand.
 b.cast={id:a.id,start:now-(clock()-a.start)/1000,duration:magePaths.thunderstone.period,
  trialSide:a.side,element:a.i===0?undefined:'stoneII'}
}
export function hero(p,point,c,unit,calm){
 player={x:p.wx,y:p.wy};tip=point
 if(!state)return
 c.save();c.translate(p.x,p.y);c.scale(1/unit,1/unit)
 const now=clock()
 c.save();c.translate(-p.wx,-p.wy);ground(c,state,now,calm);c.restore()
 ward(c,state,now,true,calm)
 c.restore()
}
export function pack(numbers){
 if(!state?.fx.some(e=>e.kind==='strike'||e.kind==='quake'))return numbers
 return numbers.map(e=>e.type==='hit'?{...e,frostPack:true}:e)
}
export function draw(c,calm,unit,monsters){
 if(!player||!state)return
 c.save();c.scale(1/unit,1/unit)
 paint(c,state,player,tip,clock(),monsters,calm)
 c.restore()
}
