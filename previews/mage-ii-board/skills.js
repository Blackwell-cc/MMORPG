// Only maximum ranks are approved. Intermediate effects are preview estimates.
export function mageTree(gfx,element={}){
const kinds={active:'กดใช้',passive:'ติดตัว',buff:'บัฟ',ultimate:'ท่าใหญ่'}
Object.assign(element,{
 ice:{label:'ธาตุน้ำแข็ง',path:'<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M12 1V23M2 6L22 18M2 18L22 6M8 4L12 7L16 4M8 20L12 17L16 20M3 10L7 9L6 5M18 19L17 15L21 14M3 14L7 15L6 19M18 5L17 9L21 10"/>'},
 bolt:{label:'ธาตุสายฟ้า',path:'<path fill="currentColor" d="M11 1h10l-8 9h7L4 24l5-11H3z"/>'},
 earth:{label:'ธาตุดิน',path:'<path fill="currentColor" d="M0 20 9 4l4 7-2 4-2-4-5 9zm10 0 7-13 7 13z"/>'}
})
const first=gfx.first,sum=a=>a.reduce((x,y)=>x+y,0),blank=()=>Array(8).fill(0)
const byId=id=>first.findIndex(f=>f.id===id)
function validFirst(a,i){
 const {needs,pointGate:g}=first[i]
 if(g)return sum(g.ids.map(id=>a[byId(id)]))>=g.points
 return !needs||a[byId(needs.skillId)]>=needs.rank
}
function skill(name,kind,elements,max,mp,cd,from,needs,desc,low,high,format){
 const any=kind==='ultimate',rank=any?1:5
 const base=from.split(' ').map(s=>{
  const i=byId('mage541.'+s)
  if(i<0||first[i].max<rank)throw Error(s)
  return i
 })
 const values=r=>high.map((n,i)=>Math.round(low[i]+(n-low[i])*(r-1)/(max-1)))
 return {name,kind,values,elements:elements.split(' '),max,mp,cd,base,any,rank,needs,desc,
  value:r=>format(...values(r))}
}
const paths=[
 {name:'Frostfire Mage',key:'frostfire',system:'ปฏิกิริยาเหมันต์',weapon:'คทา',tone:'#b34421',
  gain:'เวทไฟทำให้ติดเผาไหม้ เวทน้ำแข็งทำให้ติดเยือกแข็ง โจมตีด้วยธาตุตรงข้ามเพื่อระเบิดรอบเป้าหมาย 80% MATK และสะสมพลังประสานธาตุ',
  tiers:['1 ขั้น +2%','2 ขั้น +4%','3 ขั้น +6%','4 ขั้น +8%','5 ขั้น +10%'],
  use:'แต่ละขั้นเพิ่มความเสียหายเวท 2% สูงสุด 5 ขั้น ดูจำนวนขั้นที่ไอคอนบัฟ เวทคลาส 1 ทำให้เกิดปฏิกิริยาได้เช่นกัน',
  skills:[
   skill('เพลิงวิหค','active','fire',10,18,1.5,'fire.1',[],'ยิงปีกเพลิงทะลุศัตรู 7 ตัว พร้อมเผาไหม้',[160],[280],x=>x+'% MATK|ทะลุ 7 ตัว'),
   skill('เขี้ยวเหมันต์','active','ice',10,20,2,'ice.1',[],'ผลึกน้ำแข็งแทงจากพื้น 3 ครั้ง ลดความเร็ว 40%',[60],[105],x=>x+'% × 3 ครั้ง|รวม '+x*3+'% MATK'),
   skill('เกลียวเพลิงเยือกแข็ง','active','fire ice',5,32,5,'fire.2 ice.2',[[0,3],[1,3]],'พายุสองธาตุดูดศัตรู 8 ตัวเข้ากลาง โจมตี 4 ครั้ง',[65],[110],x=>x+'% × 4 ครั้ง|รวม '+x*4+'% MATK'),
   skill('ผลึกสองขั้ว','buff','fire ice',5,35,25,'fire.passive',[],'เพิ่มพลังเวท 12 วิ ยิงกระสุนธาตุเสริมเมื่อโจมตีปกติ',[7,30],[15,60],(x,y)=>'MATK +'+x+'%|กระสุน '+y+'% MATK'),
   skill('แก่นเพลิงอมตะ','passive','fire',5,0,0,'fire.2',[[0,3]],'ศัตรูที่ตายขณะติดเผาไหม้ ระเบิดใส่ศัตรูรอบข้าง',[40],[100],x=>'ระเบิด '+x+'% MATK'),
   skill('หัวใจเหมันต์','passive','ice',5,0,8,'ice.passive',[[1,3]],'เมื่อเกิดปฏิกิริยาสองธาตุ ได้รับโล่เป็นเวลา 5 วิ',[4],[8],x=>'โล่ '+x+'% HP สูงสุด'),
   skill('ประสานสองขั้ว','passive','fire ice',5,0,3,'fire.passive ice.passive',[[3,3]],'เสริมระเบิดเพลิงเหมันต์ ฟื้น MP ได้ทุก 3 วิ',[92,10],[140,20],(x,y)=>'ระเบิด '+x+'% MATK|ฟื้น MP '+y/10+'%'),
   skill('มหาวิบัติเพลิงเหมันต์','ultimate','fire ice',5,65,30,'fire.advanced ice.advanced',[[2,5],[3,3]],'แช่แข็งพื้นที่แล้วถล่มด้วยเพลิง ผลึกแตกใส่ศัตรู 12 ตัว',[540],[900],x=>x+'% MATK|สูงสุด 12 ตัว')
  ]},
 {name:'Thunderstone Mage',key:'thunderstone',system:'ตราอัสนี',weapon:'หมัดอัสนี',tone:'#704795',
  gain:'โจมตีปกติหรือใช้เวทสายฟ้าโดนเป้าหมาย สะสมตราอัสนีบนศัตรูตัวนั้นครั้งละ 1 ขั้น หมัดอัสนีทะลวงสะสม 2 ขั้น',
  tiers:['1 ขั้น · เริ่มสะสม','2 ขั้น · ใกล้ครบ','3 ขั้น · พร้อมทุบศิลา'],
  use:'ใช้เวทดินใส่ศัตรูที่มีตราครบ 3 ขั้นเพื่อระเบิดศิลา 150% MATK และเปิดจุดอ่อน 5 วิ เป้าหมายรับความเสียหายจากเวทของเราเพิ่ม 15%',
  skills:[
   skill('หมัดอัสนีทะลวง','active','bolt',10,16,1.2,'lightning.1',[],'ชกสายฟ้าทะลุศัตรูด้านหน้า 6 ตัว สะสมตรา 2 ขั้น',[140],[250],x=>x+'% MATK|ตราอัสนี +2'),
   skill('ศิลาพันธนาการ','active','earth',10,22,2.5,'earth.1',[],'เสาหินบีบเข้าหาเป้าหมาย ตรึงศัตรู 1.5 วิ',[185],[320],x=>x+'% MATK|ตรึง 1.5 วิ'),
   skill('ย่างก้าวสายฟ้า','active','bolt',5,25,5,'lightning.2',[[0,3]],'วาร์ปทันที ทิ้งสายฟ้าตามทางแล้วระเบิดปลายทาง',[180,260],[300,420],(x,d)=>'รวม '+x+'% MATK|ระยะ '+d+' หน่วย'),
   skill('เกราะศิลาอัสนี','buff','earth bolt',5,35,25,'earth.passive',[],'สร้างโล่ 12 วิ ปล่อยสายฟ้าสวนเมื่อถูกโจมตี',[10],[20],x=>'โล่ '+x+'% HP สูงสุด|สวนด้วยสายฟ้า'),
   skill('ชีพจรอัสนี','passive','bolt',5,0,0,'lightning.passive',[[0,3]],'โจมตีปกติครั้งที่ 3 ปล่อยสายฟ้าชิ่งใส่อีก 3 ตัว',[40],[100],x=>x+'% MATK ต่อตัว'),
   skill('รอยร้าวมรณะ','passive','earth',5,0,0,'earth.2',[[1,3]],'เสริมคริติคอลเวทเมื่อโจมตีศัตรูที่ถูกเปิดจุดอ่อน',[8,10],[20,25],(x,y)=>'โอกาสคริ +'+x+'%|ดาเมจคริ +'+y+'%'),
   skill('แก่นศิลานิรันดร์','passive','earth',5,0,40,'earth.passive',[[3,3]],'เมื่อ HP ต่ำกว่า 30% ได้รับโล่และลดดาเมจนาน 5 วิ',[10,10],[20,20],(x,y)=>'โล่ '+x+'% HP สูงสุด|ลดดาเมจ '+y+'%'),
   skill('พิพากษาฟ้าสะท้าน','ultimate','bolt earth',5,65,30,'lightning.advanced earth.advanced',[[1,5],[2,3]],'ผ่า 5 ครั้งแล้วระเบิดศิลา เพิ่มดาเมจเป้าหมายหลักที่เปิดจุดอ่อน',[510,150],[850,250],(x,y)=>x+'% MATK|เปิดจุดอ่อน +'+y+'%')
  ]}
]
function template(skills,alternative=0){
 const a=first.map(()=>0)
 for(const s of skills)if(!s.any)for(const i of s.base)a[i]=Math.max(s.rank,a[i])
 const end=skills[7].base[alternative]
 for(const id of first[end].pointGate.ids)a[byId(id)]=first[byId(id)].max
 a[end]=1
 return a
}
function baseOK(s,a){
 const has=i=>a[i]>=s.rank
 return s.any?s.base.some(has):s.base.every(has)
}
function eligible(job,a,b,i){
 const s=job.skills[i]
 return baseOK(s,a)&&s.needs.every(([n,r])=>b[n]>=r)&&(i!==7||sum(b.slice(0,7))>=15)
}
function refund(job,a,b){
 for(let i=0;i<b.length;i++)if(!eligible(job,a,b,i))b[i]=0
 return b
}
return {paths,kinds,sum,first,blank,template,byId,validFirst,eligible,baseOK,refund}
}
