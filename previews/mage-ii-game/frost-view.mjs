import {fireFX,seal,flame} from '../mage-ii-field/phoenix-fx.mjs'
import {frostFX,iceSeal,flake} from '../mage-ii-field/frost-fx.mjs'
import {drawStorm} from './storm-art.mjs'
import {masteryFX,orbit} from './mastery-art.mjs'
import {skillBar} from './skill-bar.mjs'
let state,tip,player,received
const moves=[
 ['เพลิงวิหค','ไฟ · Lv.10','ปีกเพลิงทะลุ 7 ตัว เผาไหม้ 3 ครั้ง','18 MP · 1.5 วิ'],
 ['เขี้ยวเหมันต์','น้ำแข็ง · Lv.10','ผลึกแทง 3 ครั้ง ลดความเร็ว 40%','20 MP · 2 วิ'],
 ['เกลียวเพลิงเยือกแข็ง','ไฟ + น้ำแข็ง · Lv.5','ดูดศัตรู 8 ตัว สร้างความเสียหาย 110% × 4','32 MP · 5 วิ'],
 ['ผลึกสองขั้ว','บัฟ · Lv.5','เพิ่มพลังเวท 15% นาน 12 วิ ยิงกระสุนธาตุเสริม 60% เมื่อโจมตีปกติโดน','35 MP · 25 วิ'],
 ['มหาวิบัติเพลิงเหมันต์','ท่าใหญ่ · Lv.5','แช่แข็งก่อนถล่มด้วยเพลิงและผลึกแตก 900% MATK สูงสุด 12 ตัว','65 MP · 30 วิ']
]
const {bind:attach,announce,badge,row,buff}=skillBar('frostII',moves,0)
const twins=badge(3,moves[3].join(' · '))
const shield=badge(5,'หัวใจเหมันต์ · เมื่อประสานธาตุ ได้โล่ 8% ของ HP สูงสุด นาน 5 วิ · คูลดาวน์ 8 วิ')
const nova=badge(4,'แก่นเพลิงอมตะ · ศัตรูที่ตายขณะติดไฟระเบิด 100% MATK')
const mana=badge(6,'ประสานสองขั้ว · ระเบิด 140% MATK และฟื้น MP 2% ทุก 3 วิเมื่อประสานธาตุ')
row.append(buff)
function hud(){
 const n=state.wing.ice.stacks
 buff.hidden=!n
 buff.textContent='×'+n
 buff.title='ปฏิกิริยาเหมันต์ · พลังเวท +'+n*2+'%'
 const m=state.mastery
 if(m){
  const timer=(node,until)=>{
   node.hidden=until<=state.time
   node.textContent=Math.max(0,Math.ceil((until-state.time)/1000))
  }
  timer(twins,m.until);timer(shield,m.shield?m.shieldUntil:0)
  mana.hidden=!m.fx.some(e=>e.type==='mana')
  nova.hidden=!m.fx.some(e=>e.type==='nova')
 }
}
export function bind(r){
 state=player=tip=null
 attach(r,s=>{
  if(s.wing.notice&&state?.wing.serial!==s.wing.serial)announce(s.wing.notice)
  received=performance.now();state=s;hud()
 })
}
function clock(){return state.time+Math.min(85,performance.now()-received)}
export function animate(b,now){
 const a=state?.cast
 if(!a){if(b.cast?.trialSide)b.cast=undefined;return}
 b.cast={id:a.id,start:now-(clock()-a.start)/1000,duration:910,trialSide:a.side,element:'frostII'}
}
export function hero(p,point,c,unit,calm){
 player={x:p.wx,y:p.wy};tip=point
 if(!state?.mastery)return
 c.save();c.translate(p.x,p.y);c.scale(1/unit,1/unit)
 orbit(c,state.mastery,clock(),true,calm)
 c.restore()
}
export function pack(numbers){
 if(!state?.storm&&!state?.mastery?.ultimate)return numbers
 return numbers.map(e=>e.type==='hit'?{...e,frostPack:true}:e)
}
export function draw(c,calm,unit,monsters){
 if(!player||!state)return
 const s={...state,time:clock(),hero:player}
 c.save();c.scale(1/unit,1/unit)
 if(s.cast?.ice)iceSeal(c,s,calm)
 else if(s.cast)seal(c,s,calm)
 fireFX(c,s,tip,calm)
 frostFX(c,{...s,hero:{x:player.x,y:player.y-70}},tip,calm)
 drawStorm(c,s,tip,calm)
 if(s.mastery)masteryFX(c,s,tip,calm)
 for(const [keys,mark] of [[s.wing.ice.chilled,flake],[s.wing.burns,flame]]){
  for(const key of keys){
   const m=monsters.get(key.split('@')[0])
   if(m)mark(c,m.wx+(mark===flake?38:-38),m.wy-68,mark===flake?10:s.time)
  }
 }
 c.restore()
}
