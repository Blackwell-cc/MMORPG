// Cleric II. Ranks in the middle are interpolated for the preview.
export function clericTree(gfx,element={}){
const kinds={active:'กดใช้',passive:'ติดตัว',buff:'บัฟ',ultimate:'ท่าใหญ่'}
Object.assign(element,{
 light:{label:'ธาตุแสง',path:'<path fill="currentColor" d="M12 0l3 8 9 4-9 4-3 8-3-8-9-4 9-4zM4 1l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>'},
 water:{label:'ธาตุน้ำ',path:'<path fill="currentColor" fill-rule="evenodd" d="M12 0C10 5 3 11 3 15a9 9 0 0018 0C21 11 14 5 12 0ZM6 15Q6 20 12 21L12 19Q9 18 8 15Z"/>'},
 dark:{label:'ธาตุความมืด',path:'<path fill="currentColor" d="M16 1a11 11 0 1 0 7 14A10 10 0 0 1 16 1M18 3l1.5 4L23 8l-3.5 1L18 13l-1.5-4L13 8l3.5-1Z"/>'},
 earth:{label:'ธาตุดิน',path:'<path fill="currentColor" d="M0 20 9 4l4 7-2 4-2-4-5 9zm10 0 7-13 7 13z"/>'}
})
const first=gfx.first,sum=a=>a.reduce((x,y)=>x+y,0),blank=()=>Array(8).fill(0)
const byId=id=>first.findIndex(f=>f.id===id)
const validFirst=(a,i)=>first[i].groups.every(g=>g.ids.some(id=>a[byId(id)]>=g.rank))
const matk=v=>v+'% MATK'
function skill(name,kind,el,max,mp,cd,from,needs,desc,low,high,format=matk){
 const base=from.split(' ').map(byId),any=base.length>1,rank=kind==='ultimate'?1:5
 if(base.some(i=>i<0||first[i].max<rank))throw Error(name)
 const values=r=>high.map((n,i)=>Math.round(low[i]+(n-low[i])*(r-1)/(max-1)))
 return {name,kind,elements:[el],max,mp,cd,base,any,rank,needs,desc,values,value:r=>format(...values(r))}
}
const paths=[
 {name:'Dawn Bishop',key:'dawn',system:'ประกายศรัทธา',weapon:'คทาปีกขาว',tone:'#ab6013',
 gain:'โจมตีปกติโดน 3 ครั้ง ได้ 1 แต้ม สกิลที่โจมตีโดนหรือฟื้น HP ที่เสียไปจริงได้ 1 แต้มต่อการร่ายแต่ละแบบ เก็บได้สูงสุด 5 แต้ม',
 tiers:['ปีกสุริยัน\nยิงซ้ำอีก 50%','ธาราสวรรค์\nฮีล +50% ล้าง 1 สถานะ','ระฆังพิพากษา\nตีเพิ่ม 1 ครั้ง'],
 use:'เมื่อขนนกทองหมุนรอบตัว ใช้หนึ่งในสามท่าเพื่อใช้ทั้ง 5 แต้ม บัฟและท่าใหญ่ไม่ใช้แต้ม',
 skills:[
 skill('ปีกสุริยัน','active','light',10,18,1.3,'lance',[],'ปีกแสงกวาดทะลุ 7 ตัว ติดตราแสง 4 วิ เดินยิงได้ เมื่อศรัทธาเต็มจะยิงซ้ำอีก 50%',[155],[260]),
 skill('ธาราสวรรค์','active','water',10,20,2,'stream',[],'โจมตี 5 ตัว ฮีล 3 คนที่ HP ต่ำสุดรวมตนเอง เมื่อศรัทธาเต็ม ฮีลแรงขึ้น 50% และล้าง 1 สถานะ',[140,65],[225,115],(d,h)=>'โจมตี '+d+'% MATK|ฮีล '+h+'% MATK'),
 skill('ระฆังพิพากษา','active','light',5,32,5,'verdict blessing',[[0,3],[1,3]],'โจมตี 8 ตัว ฮีลทีมทุกครั้ง ครั้งสุดท้ายระเบิดตราแสง +100% MATK ศรัทธาเต็มตีเพิ่ม 1 ครั้ง',[90],[150],d=>d+'% MATK × 3|ศรัทธาเต็ม × 4'),
 skill('พรแห่งรุ่งอรุณ','buff','light',5,35,25,'blessing',[[1,3]],'เสริมพลังโจมตีและฮีลให้ทั้งทีม ได้ศรัทธา 2 แต้มเมื่อใช้ บัฟชนิดเดียวกันไม่ซ้อนกัน',[5,10,12],[10,20,16],(d,h,t)=>'ATK/MATK +'+d+'%|ฮีล +'+h+'% · '+t+' วิ'),
 skill('แสงสะท้อน','passive','light',5,0,0,'seal',[[0,3]],'เมื่อระเบิดตราแสง ปล่อยคลื่นแสงโจมตีศัตรูรอบเป้าหมายเพิ่ม 1 ครั้งต่อการร่าย',[40],[100]),
 skill('น้ำทิพย์นิรันดร์','passive','water',5,0,0,'spring',[[1,3]],'เปลี่ยนฮีลส่วนเกินเป็นโล่สีเทา 6 วิ รับได้สูงสุด 15% ของ HP สูงสุดของผู้รับ',[15],[35],v=>'โล่ '+v+'% ของฮีลส่วนเกิน'),
 skill('อารักขาสุดท้าย','passive','light',5,0,40,'shield',[[3,3]],'เมื่อเราหรือเพื่อนใกล้ตัวมี HP ต่ำกว่า 30% สร้างโล่ให้ 5 วิ คูลดาวน์แยกต่อคน',[10],[20],v=>'โล่ '+v+'% HP สูงสุด'),
 skill('มหาวิหารแสงแรก','ultimate','light',5,65,30,'sun tide',[[2,5],[3,3]],'โจมตี 12 ตัว 5 ระลอกแล้วระเบิด ฮีลทีมและลดดาเมจในพื้นที่ 6 วิ ไม่ซ้อนกับวิหารอารักษ์',[90,150,10],[140,250,20],(d,e,r)=>d+'% × 5 + '+e+'%|รวม '+(5*d+e)+'% · ลด '+r+'%')
 ]},
 {name:'Apostate',key:'apostate',system:'ตราบาป',weapon:'คทาตะเกียง',tone:'#983355',
 gain:'วิญญาณคร่ำครวญและสุสานพันธนาการเพิ่มตราบาปครั้งละ 1 ขั้น นาน 6 วิ ตราแยกตามผู้ร่ายและเป้าหมาย เพิ่มตราแล้วเริ่มนับเวลาใหม่',
 tiers:['ขั้น 1\n20% MATK/วิ','ขั้น 2\n40% MATK/วิ','ขั้น 3\n60% MATK/วิ'],
 use:'เมื่อสะสมครบ 3 ขั้น ดวงตาบนตราจะลืมขึ้น ใช้กระชากวิญญาณหรือจบพิธีกรรมจันทร์โลหิตเพื่อระเบิดตราทั้งหมดของตน',
 skills:[
 skill('วิญญาณคร่ำครวญ','active','dark',10,17,1.2,'lance',[],'เดินยิงวิญญาณกวาด 6 ตัว เพิ่มตราบาป 1 ขั้น หากโดนศัตรูที่มีตราอยู่แล้ว ฟื้น HP หนึ่งครั้งต่อการร่าย',[135,10],[225,20],(d,h)=>d+'% MATK|ฟื้น '+h/10+'% HP สูงสุด'),
 skill('สุสานพันธนาการ','active','earth',10,23,3,'rupture',[],'โซ่ศิลาดึงและตรึง 7 ตัว เพิ่มตราบาป 1 ขั้น บอสที่ต้านการควบคุมยังรับดาเมจและตรา',[160,10],[270,18],(d,t)=>d+'% MATK|ตรึง '+t/10+' วิ'),
 skill('กระชากวิญญาณ','active','dark',5,32,5,'verdict',[[0,3],[1,3]],'ดึงวิญญาณ 8 ตัวเข้าตะเกียง ใช้ตราทั้งหมดเพิ่มดาเมจตามจำนวนตรา ฟื้นสูงสุด 8% HP ต่อการร่าย',[180,50],[280,100],(d,e)=>d+'% + '+e+'% ต่อตรา|ครบ 3 ขั้น '+(d+3*e)+'%'),
 skill('พันธสัญญาโลหิต','buff','dark',5,30,25,'seal',[[0,3]],'จ่าย 5% HP สูงสุดโดยไม่ถึงตาย เพิ่มพลังเวทและดูดชีวิต ตีปกติทุก 2 ครั้งเพิ่มตรา 1 ขั้น',[10,20,12],[18,40,16],(v,h,t)=>'MATK +'+v+'%|ดูด HP +'+h+'% · '+t+' วิ'),
 skill('บาปฝังลึก','passive','dark',5,0,0,'faith',[[0,3]],'ศัตรูที่ติดตราบาปครบ 3 ขั้น รับความเสียหายเวทเพิ่มขึ้น ผลจากหลายคนไม่ซ้อนกัน',[4],[10],v=>'รับดาเมจเวท +'+v+'%'),
 skill('ตะเกียงกลืนชีพ','passive','dark',5,0,2,'stream',[[2,3]],'ศัตรูที่ติดตราบาปตาย ฟื้น HP และ MP ตามค่าสูงสุดของตนเอง ทำงานได้ครั้งเดียวทุก 2 วิ',[10,5],[25,15],(h,m)=>'ฟื้น HP '+h/10+'%|ฟื้น MP '+m/10+'%'),
 skill('ศรัทธาวิปลาส','passive','dark',5,0,35,'heart',[[3,3]],'เมื่อ HP ต่ำกว่า 35% สร้างโล่ตาม HP สูงสุดและเพิ่มประสิทธิภาพดูดชีวิต 50% นาน 5 วิ',[12],[20],v=>'โล่ '+v+'% HP สูงสุด'),
 skill('พิธีกรรมจันทร์โลหิต','ultimate','dark',5,65,30,'sun temple',[[2,5],[3,3]],'โจมตี 12 ตัว 4 ระลอกใน 4 วิ เพิ่มตราทุกรอบ ระเบิด +50% ต่อตรา ฟื้นสูงสุด 10% HP เดินต่อได้',[80,200],[130,350],(d,e)=>d+'% × 4 + '+e+'%|ครบ 3 ขั้น '+(4*d+e+150)+'%')
 ]}
]
function template(skills,alternative=0,minimum=false){
 const a=first.map(()=>0)
 function raise(i,lv){
  if(a[i]>=lv)return
  for(const g of first[i].groups){
   if(!g.ids.some(id=>a[byId(id)]>=g.rank))raise(byId(g.ids[0]),g.rank)
  }
  a[i]=lv
 }
 raise(skills[7].base[alternative],1)
 const wanted=minimum?skills.slice(0,4):skills
 for(const s of wanted)if(!s.any)raise(s.base[0],s.rank)
 for(const s of wanted)if(!baseOK(s,a))raise(s.base[0],s.rank)
 return a
}
function baseOK(s,a){return s.base.some(i=>a[i]>=s.rank)}
function eligible(job,a,b,i){
 const s=job.skills[i]
 return baseOK(s,a)&&s.needs.every(([n,r])=>b[n]>=r)
}
function refund(job,a,b){
 for(let i=0;i<b.length;i++)if(!eligible(job,a,b,i))b[i]=0
 return b
}
return {paths,kinds,sum,first,blank,template,byId,validFirst,eligible,baseOK,refund}
}