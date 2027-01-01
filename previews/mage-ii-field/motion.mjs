import {casts} from '../mage-ii-motion/attack.mjs'

// Trial values for this non-persistent room. Keep the accepted cast timing.
function style(id,name,power,speed){
 const {keys,release}=casts[id]
 return {id,name,release,period:keys.at(-1)[0],range:500,power,speed}
}
export const styles={
 fire:style(1,'Frostfire Mage',18,650),
 stone:style(2,'Thunderstone Mage',21,1700)
}
export const slots={
 body:['เสื้อคลุม',{fire:'เพลิงเหมันต์',stone:'อัสนีพิภพ'}],
 legs:['ช่วงขา',{fire:'รองเท้าเพลิงเหมันต์',stone:'รองเท้าอัสนีพิภพ'}],
 main:['มือขวา',{fire:'คทา',stone:'ถุงมือศิลา'}],
 off:['มือซ้าย',{fire:'ตำรา',stone:'ศิลารูน'}]
}
export const outfit=style=>Object.fromEntries(Object.keys(slots).map(k=>[k,style]))
export const requirement=(kit,style)=>kit.main!==style||kit.off!==style?
 (style==='fire'?'ใช้คทาและตำราเพื่อยิง':'ใช้ถุงมือและศิลารูนเพื่อยิง'):''
export const lockRange=1100
export const ground=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const aimY={'leaf-slime':24,puffcap:31,'sprout-bun':32,'pebble-crab':28,'acorn-beetle':31,'rookie-goblin':44}
