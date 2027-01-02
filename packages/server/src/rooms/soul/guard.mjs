// (G6.231 เจ้าของสั่ง 2 ม.ค. 2027) มอนตีทหารกระดูกก่อนตีเรา เมื่ออยู่ใกล้ทหารกว่า หรือทหารเพิ่งทำดาเมจมัน
// เป้าของมอนยังเป็นผู้เล่นคนเดิม (ฝูง ดาเมจสะสม และของดรอปไม่เปลี่ยน) ระหว่างนี้แค่หันไปสู้ทหารแทน
// บอสใหญ่และบอสรายชั่วโมงเลือกเป้าเอง ไม่ใช้กติกานี้
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
/** มอนสนใจทหารที่ใกล้กว่าเราในระยะนี้ · ทหารที่เพิ่งตีมัน · เลิกสนใจเมื่อเราเข้าใกล้กว่าเท่านี้ */
export const GUARD={near:260,angry:330,angryMs:4000,closer:12,keep:60,radius:12}
const posts=new WeakMap(),blows=new WeakMap(),struck=new WeakMap()
/** ทหารทุกตัวที่ยังสู้อยู่ในห้อง · ตั้งใหม่ทุกรอบคำนวณ */
export function post(room,list){posts.set(room,list)}
/** ทหาร u ฟันมอน id */
export function provoke(u,id,t){
 if(!blows.has(u))blows.set(u,new Map())
 blows.get(u).set(id,t)
}
/** ทหารที่มอน m ควรตีแทนผู้เล่น p (เป้าของมัน) · undefined = ตีคน */
export function soldierFor(room,m,p){
 const list=posts.get(room)
 if(!list?.length)return
 const t=room.now,held=m.soldier,ours=dist(m.state,p)
 let best,score=Infinity
 for(const {u,rt} of list){
  if(u.hp<=0||t>=u.until||t<u.born+360)continue
  const d=dist(m.state,u),angry=t-(blows.get(u)?.get(m.id)??-Infinity)<GUARD.angryMs
  if(angry?d>GUARD.angry:rt.state!==p||d>GUARD.near||d>ours+(u===held?GUARD.keep:-GUARD.closer))continue
  const cost=d-(angry?1000:0)-(u===held?GUARD.keep:0)
  if(cost<score){score=cost;best=u}
 }
 return best
}
/** ท่าของมอนถึงเวลาโดน: ทหารที่ถูกเล็งหรือยืนอยู่ในวงเสียเลือด ท่าละครั้ง · hurt = ดาเมจหลังหักป้องกันของเจ้าของ */
export function strike(room,m,attack,beat,inside,hurt){
 const t=room.now
 for(const {u,rt} of posts.get(room)??[]){
  if(u.hp<=0||t>=u.until)continue
  const near=attack.soldier===u&&dist(m.state,u)<=beat.reach+GUARD.radius
  if(!near&&!(attack.area&&inside(attack.area,u)))continue
  const key=attack.actionId+':'+(attack.ringPass??attack.sweep?.pass??0)
  if(!struck.has(u))struck.set(u,new Set())
  const seen=struck.get(u)
  if(seen.has(key))continue
  if(seen.size>60)seen.clear()
  seen.add(key)
  u.hp=Math.max(0,u.hp-hurt(rt,beat.damage));u.hurt=t
  room.soldierHurt(rt)
 }
}
