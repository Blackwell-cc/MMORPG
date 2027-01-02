import {skillMpCost} from '../rules/mana.ts'
export const paths = [
 {label:'ศาสตร์มรณะ',tone:'#753e99',ids:['grasp','keeper','curse','ward']},
 {label:'ศาสตร์โลหิต',tone:'#b4321e',ids:['crescent','hook','scent','edge']},
 {label:'พันธนาวิญญาณ',tone:'#126b8e',ids:['seeker','rend','vessel','recall']},
]
export const shared=['sight','will','cycle']
const ids=[...paths.flatMap(p=>p.ids),...shared]
const elements=['dark','fire','ghost','shared']
const scale=(r,a,b,cap=10)=>Math.round((a+(b-a)*(r-1)/(cap-1))*10)/10
const five=(r,a,b)=>scale(r,a,b,5)
export const vesselCapacity=(rank=0)=>5+rank
export const vesselBonus=(rank,n)=>Math.round(2*rank*Math.min(n,vesselCapacity(rank)))/10
// (G5.252 เจ้าของสั่ง 2 ม.ค. 2027) ดาเมจของทุกท่าอยู่ที่เดียว หน้าสกิลกับเซิร์ฟเวอร์อ่านจากตารางนี้ · เหตุผลและผลวัดอยู่ใน coord/soul-binder-balance.md
export const power={
 grasp:r=>scale(r,125,195),
 keeper:r=>scale(r,55,90),
 crescent:r=>scale(r,130,200),
 hook:r=>scale(r,170,265),
 seeker:r=>scale(r,60,95),
 rend:r=>scale(r,55,85),
 recall:r=>five(r,110,170),
 back:r=>five(r,130,200),
 break:r=>five(r,80,140),
}
/** ดาเมจของ 100% MATK (เท่า Cleric · เดิม 30) */
export const SPELL_BASE=42
/** ตีปกติด้วยเคียว: ช้ากว่า Warrior แต่หนักกว่า (ยังใช้ ATK ไม่ใช้ INT) */
export const SCYTHE_BASIC=1.5
/** ตีปกติครบชุดโดนเป้า ได้วิญญาณ 1 ดวง ไม่ถี่กว่านี้ */
export const COMBO_SOUL_MS=4000
export const recallDamage=rank=>power.recall(rank)+power.back(rank)
function skill(id,name,kind,max,mp,cd,cost,effect,value,hint){
 const index=ids.indexOf(id)
 return {id,name,kind,max,mp,cd,cost,souls:cost?cost+' ดวง':'ไม่ใช้',effect,value,hint,index,element:elements[Math.floor(index/4)]}
}
// (G4.64) หน้าสกิลอ่านมานาจากที่เดียวกับเซิร์ฟเวอร์ (data/mana-ranks.ts) · s.mp คือค่าเดิมที่ใช้ออกแบบ
export const manaCost=(s,r)=>skillMpCost('soul.'+s.id,r)
export const skills=[
 skill('grasp','มือจากสุสาน','active',10,[8,14],2,0,
 'เรียกมือกระดูกใต้เท้าศัตรูสูงสุด 4 ตัว ลดความเร็วเดิน 25% นาน 1.5 วิ',
 r=>'ดาเมจ '+power.grasp(r)+'%','ต่อเป้าหมาย'),
 skill('keeper','ผู้เฝ้าสุสาน','summon',10,[18,27],18,1,
 'เรียกทหารกระดูก 1 ตัว โจมตีเป้าเดียวกับผู้เล่นทุก 1.3 วิ เรียกซ้ำแทนตัวเดิม',
 r=>'โจมตี '+power.keeper(r)+'% · HP '+scale(r,60,100)+'% · '+scale(r,20,35)+' วิ','อิงค่าของผู้เล่น'),
 skill('curse','กระดูกต้องสาป','passive',5,null,0,0,
 'ทหารกระดูกโจมตีแล้วสาปเป้าหมายให้รับดาเมจจากผู้เล่นเพิ่ม 4 วิ ไม่ซ้อนทับ',
 r=>'รับดาเมจ +'+r*2+'%','เฉพาะดาเมจจากเจ้าของ'),
 skill('ward','ปราการกระดูก','guard',5,[20,28],14,2,
 'สร้างโล่กระดูกนาน 5 วิ เมื่อโล่แตก เศษกระดูกโจมตีศัตรูรอบตัวสูงสุด 5 ตัว',
 r=>'โล่ '+five(r,8,16)+'% · แตก '+power.break(r)+'%','โล่อิง HP สูงสุด'),
 skill('crescent','เสี้ยวจันทร์โลหิต','active',10,[8,14],1.5,0,
 'กวาดเคียวเป็นเสี้ยวจันทร์สีแดงด้านหน้า โจมตีศัตรูพร้อมกันสูงสุด 5 ตัว',
 r=>'ดาเมจ '+power.crescent(r)+'%','ต่อเป้าหมาย'),
 skill('hook','คมเกี่ยววิญญาณ','active',10,[14,22],4,1,
 'เหวี่ยงเคียวเกี่ยวศัตรูสูงสุด 3 ตัวเข้าหาผู้เล่น บอสรับดาเมจแต่ไม่ถูกดึง',
 r=>'ดาเมจ '+power.hook(r)+'%','ต่อเป้าหมาย'),
 skill('scent','กลิ่นคาวเลือด','passive',5,null,2,0,
 'เคียวตีแรงขึ้นเมื่อเป้าหมายมี HP ต่ำกว่า 50% สังหารด้วยเคียวฟื้น HP ได้ทุก 2 วิ',
 r=>'เคียว +'+3*r+'% · ฟื้น '+r/2+'%','ฟื้นจาก HP สูงสุด'),
 skill('edge','คมเคียวทมิฬ','buff',5,[22,30],18,2,
 'เคลือบใบเคียวด้วยวิญญาณ เร่งโจมตีปกติและเสริมดาเมจคอมโบจังหวะที่ 3',
 r=>'เร็ว +'+five(r,8,16)+'% · ฟัน +'+five(r,40,80)+'% · '+(7+r)+' วิ','ดาเมจเสริมเฉพาะฮิตที่ 3'),
 skill('seeker','วิญญาณไล่ล่า','active',10,[9,18],2.5,0,
 'ปล่อยภูต 3 ดวง ไล่ล่าสูงสุด 3 เป้า โดนเป้าแล้วนำวิญญาณกลับมาเก็บในตะเกียง 1 ดวง',
 r=>'ดวงละ '+power.seeker(r)+'% × 3','เมื่อกระจาย 3 เป้าหมาย'),
 skill('rend','โคมคร่าวิญญาณ','active',10,[15,24],4.5,1,
 'ดูดพลังศัตรูรอบตัวสูงสุด 5 ตัว 3 ครั้ง ลดความเร็วเดิน 25% นาน 2 วิ',
 r=>power.rend(r)+'% × 3 · รวม '+Math.round(power.rend(r)*30)/10+'%','ต่อเป้าหมาย'),
 skill('vessel','ภาชนะอนันต์','passive',5,null,0,0,
 'ขยายตะเกียงและเพิ่มดาเมจธาตุวิญญาณตามจำนวนดวงที่เก็บไว้ก่อนจ่าย',
 r=>'จุ '+vesselCapacity(r)+' ดวง · +'+r/5+'% ต่อดวง','สูงสุด +10% เมื่อมี 10 ดวง'),
 skill('recall','วิญญาณหวนคืน','ultimate',5,[28,36],9,2,
 'ปล่อยวิญญาณเป็นรูปพัดแล้วย้อนกลับเข้าตะเกียง โดนได้ทั้งสองทาง สูงสุด 6 ตัว',
 r=>power.recall(r)+'% + '+power.back(r)+'% = '+recallDamage(r)+'%','ขาไป + ขากลับ'),
 skill('sight','เนตรปรโลก','passive',10,null,0,0,
 'เพิ่มพลังโจมตีและความแม่นยำให้ผู้เล่น มีผลกับการโจมตีทั้งสามสาย',
 r=>'โจมตี +'+Math.round(r*8)/10+'% · แม่น +'+r+'%','มีผลตลอดเวลา'),
 skill('will','เจตจำนงมรณะ','passive',5,null,3,0,
 'เมื่อสังหารด้วยตนเอง มีโอกาสเก็บวิญญาณเพิ่มอีก 1 ดวง เกิดได้ทุก 3 วิ',
 r=>'โอกาส '+5*r+'%','ไม่นับบริวารสังหาร'),
 skill('cycle','วัฏจักรแห่งความตาย','passive',5,null,10,0,
 'ทุกครั้งที่ใช้วิญญาณสะสมครบ 5 ดวง ฟื้น MP และเดินเร็วขึ้น 4 วิ',
 r=>'MP +'+r*8/10+'% · เดิน +'+r*2+'%','ฟื้นจาก MP สูงสุด'),
]
export const byId=Object.fromEntries(skills.map(s=>[s.id,s]))
export const budgetAt=lv=>9+lv-1
export const empty=()=>Object.fromEntries(ids.map(k=>[k,0]))
export const sum=p=>ids.reduce((a,k)=>a+p[k],0)
export function gates(id,p){
 const group=(ids,label,text,count=1,min=5)=>({ids,label,text,met:ids.filter(k=>p[k]>=min).length>=count})
 const need=(k,min=5)=>group([k],'Lv. '+min,byId[k].name+' Lv.'+min,1,min)
 if(id==='curse')return [need('keeper',3)]
 for(const {ids:[base,a,b,end]} of paths){
   if(id===base)return []
   if(id===a||id===b)return [need(base)]
   if(id===end)return [need(a),need(b)]
 }
 const starters=paths.map(t=>t.ids[0])
 if(id==='sight')return [group(starters,'ท่าแรก Lv.5','ท่าแรกสายใดก็ได้ Lv.5')]
 if(id==='will')return [group(starters,'ท่าแรก 2 สาย','ท่าแรก Lv.5 สองสาย',2)]
 if(id==='cycle')return [group(['sight'],'เนตรฯ Lv.5','เนตรปรโลก Lv.5'),group(paths.map(t=>t.ids[2]),'ติดตัว 2 สาย','ติดตัวประจำสาย Lv.5 สองสาย',2)]
 throw new RangeError(id)
}
export const allowed=(id,p)=>gates(id,p).every(g=>g.met)
export const valid=(p,budget)=>skills.every(({id,max})=>Number.isInteger(p[id])&&p[id]>=0&&p[id]<=max&&(!p[id]||allowed(id,p)))&&sum(p)<=budget
