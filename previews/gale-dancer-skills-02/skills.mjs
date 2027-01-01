const first=[[0,"วายุสะบั้น",10],[1,"คมวายุวน",10,0],[2,"ก้าววายุ",5,0],[3,"พายุมีด",5,1,2],[5,"คมพิษคราม",10],[6,"ละอองพิษ",10,4],[7,"พิษฝังลึก",5,4],[8,"วงกตพิษ",5,5,6],[10,"เงาลอบเชือด",10],[11,"คมเงาไขว้",10,8],[12,"รอยสังหาร",5,8],[13,"ราตรีไร้เสียง",5,9,10],[4,"สัญชาตญาณนักฆ่า",5,[0,4,8]],[9,"คมสังหาร",5,12,[0,4,8]],[14,"ลมหายใจนักฆ่า",5,[1,5,9],[2,6,10]]]
const ids=["assassin.gust","assassin.spin","assassin.step","assassin.storm","assassin.venom","assassin.mist","assassin.deep","assassin.maze","assassin.lunge","assassin.cross","assassin.mark","assassin.night","assassin.instinct","assassin.critical","assassin.breath"]
const firstPreset=[8,5,5,5, 0,0,0,0, 5,5,5,5, 5,5,5]
const kinds={active:'กดใช้',passive:'ติดตัว',ultimate:'ท่าใหญ่',buff:'บัฟ'}
const skills=[
 ['นางแอ่นพลิกฟ้า','active','wind',[0],[],[12,18],1.4,
 'โฉบโค้ง 0.24 วิ เลือกซ้ายหรือขวา ปาดผ่าน 6 ตัว',
 v=>'ฟัน '+v(150,255)+'% · 6 ตัว|จบข้างเป้าหมาย','หักโค้งอีกครั้งฟรีใน 1 วิ · +105%'],
 ['ก้าวทิ้งเงา','active','dark',[8],[],[14,19],2,
 'ทิ้งเงา 4 วิ ฟันหลัง 0.3 วิ แล้วดักฟันศัตรูใกล้ ๆ ได้อีก 3 ครั้ง',
 v=>'เงาฟัน '+v(160,280)+'% · 5 ตัว|ดักฟัน '+v(60,100)+'% ทุก 0.9 วิ','เงาฟันซ้ำ +110% หลังจังหวะแรก'],
 ['ด้ายเฉือนเงา','active','wind dark',[1,9],[[0,3],[1,3]],[23,30],4,
 'ปามีด 0.42 วิ ไปที่เงาหรือด้านหน้า ลากด้ายกวาด 8 ตัวใน 2 วิ',
 v=>'ต่อครั้ง '+v(110,180)+'%|ไม่เกิน 2 ครั้งต่อเป้า','ด้ายดีดกลับ +140% ตอนจบ'],
 ['ชีพจรเหนือเสียง','buff','wind dark',[2],[],[25,35],25,
 'ร่าย 2 วิ วิ่งฟันได้ 12 วิ เปลี่ยนเป้าได้ต่อเนื่อง ใช้ความเร็วสูงสุดเมื่อซ้อนก้าววายุ',
 v=>'ตีไว +'+v(10,25)+'%|เคลื่อนที่ +'+v(8,20)+'%'],
 ['เหยียบลม','passive','wind',[1],[[0,3]],null,0,
 'โฉบโดนศัตรูแล้วต่อคอมโบปกติได้ทันที ลดเวลารอก่อนมีดจังหวะถัดไปออก',
 v=>'ลดช่วงเตรียมฟัน '+v(20,50)+'%|มีผล 1 จังหวะ'],
 ['หน้ากากลวง','passive','dark',[10],[[1,3]],null,4,
 'ถ้าหลบจนศัตรูตีพลาดตรงเงา หน้ากากจะแตก คมมีดถัดไปใน 3 วิ คริติคอลแน่นอน',
 v=>'คริ 100% · 1 ฮิต|แรงคริ +'+v(10,30)+'%'],
 ['ปีกผลัดเงา','passive','wind dark',[14],[[3,3]],null,3,
 'สลับท่าโฉบและก้าวทิ้งเงาให้โดนใน 2 วิ ได้ขนนกเพิ่ม 1 ใบและฟื้นมานา',
 v=>'ขนนก +1 ใบ|ฟื้น '+v(2,6)+' MP'],
 ['กรงนภาทมิฬ','ultimate','wind dark',[3,11],[[2,5],[3,3]],[45,60],20,
 'ร่าย 0.72 วิ ปักมีด 3 มุม ลากปลายกรงแล้วบีบปิดใน 0.8 วิ',
 v=>'บีบ '+v(380,620)+'% + ตัด '+v(120,200)+'%|รวม '+(v(380,620)+v(120,200))+'% · 10 ตัว','กรงแตกเป็นขนมีด +180%']
].map(([name,kind,types,base,needs,mp,cd,desc,format,wing],id)=>{
 const max=id<2?10:5
 const at=r=>(lo,hi)=>Math.round(lo+(hi-lo)*(r-1)/(max-1))
 return {id,name,kind,types:types.split(' '),base,needs,max,mp,cd,desc,wing,
   cost:r=>mp?at(r)(...mp):0,mana:r=>mp?at(r)(...mp)+' MP':'ไม่ใช้',value:r=>format(at(r))}
})
const sum=a=>a.reduce((x,y)=>x+y,0)
const any=(levels,need)=>[need].flat().some(i=>levels[i]>=5)
const validFirst=(a,i)=>first[i].slice(3).every(n=>any(a,n))
const baseOK=(a,i)=>i===7?skills[i].base.some(j=>a[j]>=1):skills[i].base.every(j=>a[j]>=5)
const valid=(a,b,i)=>baseOK(a,i)&&skills[i].needs.every(([j,r])=>b[j]>=r)&&(i!==7||sum(b.slice(0,7))>=15)
const empty=()=>Array(8).fill(0)

const preset=[3,3,5,3,3,3,3,4]
const key=i=>'gale.'+i
const playable=[0,1,2,3,7]
function allowed(a,b){
 const list=(v,n,total,cap)=>Array.isArray(v)&&v.length===n&&v.every((r,i)=>Number.isInteger(r)&&r>=0&&r<=cap(i))&&sum(v)<=total
 return list(a,15,58,i=>first[i][2])&&list(b,8,30,i=>skills[i].max)
   &&a.every((r,i)=>!r||validFirst(a,i))&&b.every((r,i)=>!r||valid(a,b,i))
}
export {allowed,first,firstPreset,skills,kinds,baseOK,validFirst,valid,any,empty,sum,ids,preset,key,playable}
