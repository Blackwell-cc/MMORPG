// G5.223 · Locked skill definitions, outside the learnable books and save schema.
// Do not enable without G5.11 progression and room integration.
export const assassinIIPlayable = false;
export type AssassinPath = "gale" | "fang";
type Kind = "active" | "passive" | "buff" | "ultimate";
type Definition = [
  name:string, type:Kind, element:string, base:number[], needs:[number, number][],
  mp:[number, number] | null, cd:number, desc:string,
  format:(scale:(low:number, high:number)=>number)=>string, extra?:string,
];
const first = ["วายุสะบั้น","คมวายุวน","ก้าววายุ","พายุมีด","คมพิษคราม","ละอองพิษ","พิษฝังลึก","วงกตพิษ","เงาลอบเชือด","คมเงาไขว้","รอยสังหาร","ราตรีไร้เสียง","สัญชาตญาณนักฆ่า","คมสังหาร","ลมหายใจนักฆ่า"];
const definitions:Record<AssassinPath, Definition[]> = {
  gale:[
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
  ],
  fang:[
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
  ],
};

export function rankedSkill(path:AssassinPath,index:number,rank:number){
  const tree = definitions[path], entry = tree[index];
  const max = index < 2 ? 10 : 5;
  if (!entry || !Number.isInteger(rank) || rank<1 || rank>max) throw new RangeError("Invalid skill or rank");
  const [name,type,element,base,needs,mp,cd,desc,format,extra=""] = entry;
  const scale=(low:number,high:number)=>Math.round(low+(high-low)*(rank-1)/(max-1));
  const ultimate=type==="ultimate";
  const requirement=[
    base.map(i=>first[i]+" Lv."+(ultimate?1:5)).join(ultimate?" หรือ ":" และ "),
    ...needs.map(([i,r])=>tree[i]![0]+" Lv."+r),
    ...(ultimate?["ลงท่าอื่นของสายนี้รวม 15 แต้ม"]:[]),
  ].join("\n");
  return {id:"assassin."+path+"."+index,index,name,type,element,rank,max,
    cost:mp?scale(...mp):0,cd,desc,value:format(scale).replaceAll("|"," · "),extra,requirement};
}
export type AdvancedDagger=ReturnType<typeof rankedSkill>;
const overview=(path:AssassinPath)=>definitions[path].map((_,i)=>rankedSkill(path,i,i<2?10:5));
export const paths:Record<AssassinPath,readonly AdvancedDagger[]> = {
  gale:overview("gale"), fang:overview("fang"),
};

// Reserve both the production namespace and the local trial aliases.
export function advancedDagger(id:unknown):boolean {
  return typeof id==='string' && /^(?:assassin\.)?(?:gale|fang)\./.test(id);
}
