const first=[[0,"วายุสะบั้น",10],[1,"คมวายุวน",10,0],[2,"ก้าววายุ",5,0],[3,"พายุมีด",5,1,2],[5,"คมพิษคราม",10],[6,"ละอองพิษ",10,4],[7,"พิษฝังลึก",5,4],[8,"วงกตพิษ",5,5,6],[10,"เงาลอบเชือด",10],[11,"คมเงาไขว้",10,8],[12,"รอยสังหาร",5,8],[13,"ราตรีไร้เสียง",5,9,10],[4,"สัญชาตญาณนักฆ่า",5,[0,4,8]],[9,"คมสังหาร",5,12,[0,4,8]],[14,"ลมหายใจนักฆ่า",5,[1,5,9],[2,6,10]]]
const ids=["assassin.gust","assassin.spin","assassin.step","assassin.storm","assassin.venom","assassin.mist","assassin.deep","assassin.maze","assassin.lunge","assassin.cross","assassin.mark","assassin.night","assassin.instinct","assassin.critical","assassin.breath"]
// Eight draft skills. All values stay inside the preview.
const firstPreset=[0,0,0,0, 8,5,5,5, 5,5,5,5, 5,5,5]
const kinds={active:'กดใช้',passive:'ติดตัว',ultimate:'ท่าใหญ่',buff:'บัฟ'}
const skills=[
 ['เขี้ยวแฝดอสรพิษ','active','poison',[4],[],[12,18],1.4,
 'ฉกมีดคู่เข้าหากันเป็นรูปกรวย โดนสูงสุด 6 ตัว',
 v=>'ดาเมจ '+v(145,240)+'%|เพิ่ม 1 รอยต่อเป้า','สองคมโดนตัวเดียวกันนับ 1 รอย'],
 ['เงาขบจันทร์','active','dark',[8],[],[14,19],2,
 'เงางับศัตรูพร้อมกัน 6 ตัว ใช้รอยของแต่ละตัวจนหมด',
 v=>'ดาเมจ '+v(115,190)+'%|+'+v(30,50)+'% ต่อรอย','ครบ 3 รอย สูงสุด 340% ที่ Lv.10'],
 ['พันธะงูดำ','active','poison dark',[5,9],[[0,3],[1,3]],[22,30],5,
 'โซ่เงาเชื่อมศัตรู 8 ตัว ชะลอ 2 วิ ยกเว้นบอส',
 v=>'ดาเมจ '+v(120,195)+'%|ชะลอ '+v(25,40)+'%','เพิ่ม 1 รอยทุกตัว รวมถึงบอส'],
 ['โลหิตอสรพิษ','buff','poison',[6],[[0,3]],[22,30],22,
 'เคลือบพิษบนมีดคู่ เสริมดาเมจฟันปกติครั้งที่ 3',
 v=>'พิษเสริม '+v(45,85)+'%|บัฟ '+v(8,12)+' วิ','จังหวะที่ 3 เพิ่มเป็น 2 รอย'],
 ['เชื้อมรณะ','passive','poison',[6],[[0,3]],null,1,
 'เมื่อเราฆ่ามอนที่มีรอย ส่ง 1 รอยให้ศัตรูใกล้สุด',
 v=>'แพร่ '+v(2,6)+' ตัว|ตัวละ 1 รอย','นับรอยก่อนท่าปิดฉาก ไม่มีดาเมจซ้ำ'],
 ['คมกลืนเงา','passive','dark',[10],[[1,3]],null,0,
 'เงาขบจันทร์ใช้ครบ 3 รอยจากเป้าเดียว คืน MP',
 v=>'คืน '+v(2,6)+' MP|ลดคูลดาวน์ '+v(20,50)/100+' วิ','ลดเวลารอเงาขบจันทร์ ครั้งเดียวต่อการกด'],
 ['ลอกคราบ','passive','poison dark',[14],[[3,3]],null,8,
 'ใช้รอยรวม 3 รอยขึ้นไปในท่าเดียว ได้โล่เกล็ดงู',
 v=>'โล่ '+v(4,8)+'% HP สูงสุด|นาน 3 วิ','นับรวมทุกเป้าหมาย โล่ไม่ทับซ้อน'],
 ['อสรพิษกลืนตะวัน','ultimate','poison dark',[7,11],[[2,5],[3,3]],[45,60],20,
 'ร่าย 0.65 วิ เขี้ยวยักษ์ขบ 10 ตัว ใช้รอยทั้งหมด',
 v=>'ดาเมจ '+v(390,640)+'%|+'+v(60,120)+'% ต่อรอย','ครบ 3 รอย สูงสุด 1,000% ที่ Lv.5']
].map(([name,kind,types,base,needs,mp,cd,desc,format,note],id)=>{
 const max=id<2?10:5
 const at=r=>(lo,hi)=>Math.round(lo+(hi-lo)*(r-1)/(max-1))
 return {id,name,kind,types:types.split(' '),base,needs,max,mp,cd,desc,note,
   cost:r=>mp?at(r)(...mp):0,mana:r=>mp?at(r)(...mp)+' MP':'ไม่ใช้',value:r=>format(at(r))}
})
const sum=a=>a.reduce((x,y)=>x+y,0)
const any=(levels,need)=>[need].flat().some(i=>levels[i]>=5)
const validFirst=(a,i)=>first[i].slice(3).every(n=>any(a,n))
const baseOK=(a,i)=>i===7?skills[i].base.some(j=>a[j]>=1):skills[i].base.every(j=>a[j]>=5)
const valid=(a,b,i)=>baseOK(a,i)&&skills[i].needs.every(([j,r])=>b[j]>=r)&&(i!==7||sum(b.slice(0,7))>=15)
const empty=()=>Array(8).fill(0)

const preset=[1,0,0,0,0,0,0,0],playable=[0],key=i=>'fang.'+i
function allowed(a,b){
 const list=(v,n,total,cap)=>Array.isArray(v)&&v.length===n&&v.every((r,i)=>Number.isInteger(r)&&r>=0&&r<=cap(i))&&sum(v)<=total
 return list(a,15,58,i=>first[i][2])&&list(b,8,30,i=>skills[i].max)
   &&b.slice(1).every(x=>!x)&&a.every((r,i)=>!r||validFirst(a,i))&&b.every((r,i)=>!r||valid(a,b,i))
}
export {allowed,first,firstPreset,skills,kinds,baseOK,validFirst,valid,any,empty,sum,ids,preset,key,playable}
