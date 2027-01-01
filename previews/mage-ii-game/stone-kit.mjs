// Approved G5.206 maximum ranks, combat and tooltips share costs and cooldowns.
const stepDistances=[520,600,680,760,840]
export const stepRank=n=>Number.isInteger(n)&&n>=1&&n<=stepDistances.length?n:stepDistances.length
export const stepRange=n=>stepDistances[stepRank(n)-1]
export const kit=[
 {name:'หมัดอัสนีทะลวง',rank:10,cost:16,cd:1200,desc:'สายฟ้าทะลุ 6 ตัว 250% MATK · ตรา +2'},
 {name:'ศิลาพันธนาการ',rank:10,cost:22,cd:2500,desc:'เสาหินบีบ 320% MATK · ตรึง 1.5 วิ · ทุบตราครบ 3 เพื่อเปิดจุดอ่อน'},
 {name:'ย่างก้าวสายฟ้า',rank:stepDistances.length,cost:25,cd:5000,desc:'วาร์ปทันทีตามเมาส์ สายฟ้าตามทาง 120% และระเบิดปลายทาง 180% MATK'},
 {name:'เกราะศิลาอัสนี',rank:5,cost:35,cd:25000,desc:'โล่ 20% HP สูงสุด · สายฟ้าสวนกลับเมื่อถูกโจมตี นาน 12 วิ'},
 {name:'พิพากษาฟ้าสะท้าน',rank:5,cost:65,cd:30000,desc:'ฟ้าผ่า 5 ครั้งแล้วระเบิดศิลา 850% MATK · เป้าหมายหลักที่เปิดจุดอ่อน +250% MATK'}
]
export const reach=640,prison=152,finalRadius=222,interval=210
export const key=m=>m.id+'@'+m.spawnSeq
export const xy=p=>({x:p.x,y:p.y})
