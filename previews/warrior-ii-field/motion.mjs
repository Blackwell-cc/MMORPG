// Trial-only hit times at 60 art frames per second. End at return to guard.
export const styles={
 wolf:{id:1,name:'Berserker',frames:[15,37,84],end:128,range:85,power:[42,47,76],moves:['สับซ้าย','สับขวา','สับคู่']},
 lion:{id:2,name:'Lion Knight',frames:[29,68,120],end:168,range:94,power:[49,56,94],moves:['ฟันลง','กวาดขึ้น','ผ่าลง']}
}
for(const v of Object.values(styles)){
 v.beats=v.frames.map(n=>n*1000/60)
 v.period=v.end*1000/60
}
export const slots={
 body:['เสื้อเกราะ',{wolf:'นักรบคลั่ง',lion:'อัศวินราชสีห์'}],
 legs:['ช่วงขา',{wolf:'รองเท้าหนัง',lion:'รองเท้าเกราะ'}],
 main:['มือหลัก',{wolf:'ขวานขวา',lion:'ดาบใหญ่'}],
 off:['มือรอง',{wolf:'ขวานซ้าย',lion:'โล่ราชสีห์'}]
}
export const outfit=style=>Object.fromEntries(Object.keys(slots).map(k=>[k,style]))
export const requirement=(kit,style)=>kit.main!==style||kit.off!==style?
 (style==='wolf'?'ใช้ขวานคู่เพื่อโจมตี':'ใช้ดาบใหญ่กับโล่เพื่อโจมตี'):''
export const lockRange=1100
export const ground=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const aimY={'leaf-slime':24,puffcap:31,'sprout-bun':32,'pebble-crab':28,'acorn-beetle':31,'rookie-goblin':44}
