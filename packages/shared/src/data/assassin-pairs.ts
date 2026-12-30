// G7.138. Both IDs belong to the same family and use one small, registered silhouette.
// One image per pair. Each hand has its own item type, drop and instance.
export const PAIRS = [
  {art: "young", id: "yl-oak-dagger", family: "traveler", level: 10, name: "มีดหน่อโอ๊ก", description: "ใบโอ๊กอ่อนหุ้มโคนคมสีงาช้าง ด้ามหนังพันเชือกสำหรับลุยทุ่ง", sell: 175, offSell: 150},
  {art: "wasp", id: "hw-wasp-dagger", family: "wasp", level: 10, name: "มีดเหล็กในปีกใส", description: "เหล็กในเรียวสีทองและการ์ดปีกโปร่งของต่อป่า", sell: 175, offSell: 150},
  {art: "crystal", id: "cv-explorer-dagger", family: "crystal", level: 10, name: "มีดเหลี่ยมธารผลึก", description: "เส้นผลึกฟ้ากลางคมเงินสะท้อนแสงตะเกียงในอุโมงค์", sell: 75, offSell: 60},
  {art: "pollen", id: "pb-dagger", family: "pollen", level: 10, name: "มีดกระดิ่งกล้า", description: "ดอกระฆังทองฝังระหว่างใบลานคู่บนด้ามพันผ้าสีมะกอก", sell: 75, offSell: 60},
  {art: "maple", id: "hw-maple-dagger", family: "maple", level: 15, name: "มีดเขี้ยวเมเปิลชาด", description: "คมเงินเรียวแทรกเส้นทอง ด้ามพันหนังสีน้ำตาลเข้ม การ์ดใบเมเปิลประดับหยดอำพัน", sell: 400, offSell: 340},
  {art: "slate", id: "hw-slate-dagger", family: "slate", level: 15, name: "มีดเกล็ดผาคราม", description: "เกล็ดหินครามซ้อนเป็นชั้นรับใบมีดสันเหลี่ยมขลิบทอง", sell: 400, offSell: 340},
  {art: "warden", id: "cv-warden-dagger", family: "warden", level: 15, name: "มีดแกนม่วง", description: "แกนอเมทิสต์ประกบด้วยเงินสองซีก สัญลักษณ์ของผู้เฝ้าถ้ำ", sell: 400, offSell: 340},
  {art: "oak", id: "oakheart-dagger", family: "oakheart", level: 20, name: "มีดหัวใจพฤกษา", description: "ก้านโอ๊กทองโอบอัญมณีสีธารน้ำ สันมีดมีแร่สีเขียวไหลเป็นสาย", sell: 620, offSell: 510},
  {art: "ember", id: "fs-ember-dagger", family: "maple", level: 20, name: "มีดสนไฟปลายเสี้ยว", description: "คมโค้งสีงาช้างโอบรอยไฟ มีใบเมเปิลเพลิงคุ้มนิ้ว", sell: 540, offSell: 455},
  {art: "solar", id: "fs-solar-dagger", family: "slate", level: 20, name: "มีดเขาสุริยัน", description: "เขาทองขดรับคมศิลาสีหมึก ร่องบนสันสะท้อนแสงตะวัน", sell: 540, offSell: 455},
  {art: "tower", id: "wt-dagger", family: "pennant", level: 25, name: "มีดเขี้ยวธงชาด", description: "คมงาช้างบากเขี้ยว การ์ดทองซ้อนปีกชาดตามตรายามหอคอย", sell: 690, offSell: 575},
  {art: "camp", id: "cc-dagger", family: "caravan", level: 30, name: "มีดวงล้อเตาถ่าน", description: "เหล็กโค้งมีรอยแดงจากเตาถ่าน ดุมล้อทองฝังพลอยสีทะเล", sell: 860, offSell: 710},
  {art: "mill", id: "wb-dagger", family: "windmill", level: 35, name: "มีดตัดช่องผา", description: "คมเหล็กหน้ากว้างปลายสกัด การ์ดทองแดงทรงใบกังหัน", sell: 1020, offSell: 840},
  {art: "amber", id: "ag-dagger", family: "amber", level: 40, name: "มีดกิ่งอำพัน", description: "โคนเขากวางโอบหยดอำพัน คมสีงาช้างคดตามลายรากแก้ว", sell: 1140, offSell: 940},
  {"art":"ring","id":"hw-ring-dagger","family":"oakheart","level":25,"name":"มีดเขี้ยวโพรงดำ","description":"คมเหล็กดำผ่าแนววงปีและลูกโอ๊กชาด","sell":690,"offSell":575},
  {"art":"wind","id":"wind-compass-dagger","family":"windmill","level":40,"name":"มีดเข็มทิศชาด","description":"เข็มชาดกลางคมเงิน ดุมเข็มทิศทองประดับพลอยทะเล","sell":1140,"offSell":940},
  {"art":"traveler","id":"traveler-dagger","family":"traveler","level":1,"name":"มีดทางไกล","description":"คมตรงขนาดสั้น ด้ามหนังกับการ์ดทองของนักเดินทาง","sell":18,"offSell":14},
  {"art":"tracker","id":"tracker-dagger","family":"tracker","level":5,"name":"มีดรอยใบไม้","description":"สันเหล็กบากฟันเลื่อย ประดับใบไม้และอัญมณีเขียว","sell":45,"offSell":35},
  {"art":"training","id":"training-dagger","family":"training","level":5,"name":"มีดเหล็กฝึกหัด","description":"ใบมีดเหล็กสั้น ด้ามหนังพันแน่น ฝึกกลับคม","sell":30,"offSell":25},
  {"art":"wolf","id":"wolf-dagger","family":"wolf","level":10,"name":"มีดเขี้ยวคราม","description":"คมหยักสีน้ำแข็งในกรอบเงินรูปเขี้ยวหมาป่า","sell":175,"offSell":150},
  {"art":"moon","id":"moon-dagger","family":"moon","level":15,"name":"มีดเสี้ยวจันทรา","description":"ใบมีดโค้งม่วงฝังแก้วจันทร์สีทอง","sell":400,"offSell":340}
] as const;

// G7.139. A main blade matches the physical weapon of its tier on its own.
// ATK + AGI = sword ATK + STR. Offhands add guard, health and crit, never another main hit.
type BladeBudget = readonly [atk:number,agi:number,dex:number,def:number,vit:number,luk:number];
const budgets:Record<typeof PAIRS[number]["level"],BladeBudget> = {
   1: [ 2,0,0, 1,0,0],
   5: [ 7,2,0, 3,0,1],
  10: [ 8,2,1, 3,1,1],
  15: [12,3,1, 5,1,2],
  20: [16,4,2, 7,2,2],
  25: [20,6,2, 9,2,2],
  30: [24,7,3,10,3,3],
  35: [29,8,4,12,4,3],
  40: [37,9,4,15,4,4],
};
// Meadow has its own starter tier. Oakheart is a boss drop, not a field weapon.
const special:Partial<Record<typeof PAIRS[number]["art"],BladeBudget>> = {
  young: [7,2,1, 3,1,1],
  oak: [18,5,2, 8,2,3],
};
const zero = {str:0,agi:0,vit:0,int:0,dex:0,luk:0};

export const KNIVES = PAIRS.flatMap(({id,level,art})=>{
  const [atk,agi,dex,def,vit,luk] = special[art] ?? budgets[level];
  return [
    {id,slot:"right-hand",kind:"dagger",level,stats:{...zero,agi,dex},bonus:{atk}},
    {id:id+"-off",slot:"left-hand",kind:"offDagger",level,stats:{...zero,vit,luk},bonus:{def}}
  ] as const;
});
const bladeIds = new Set<string>(KNIVES.map(g=>g.id));
export const isPairedBlade = (id:string)=>bladeIds.has(id);
export const KNIFE_ITEMS = PAIRS.flatMap(({id,name,description,sell,offSell})=>{
  const base={maxStack:1,grade:"common",pool:"equipment",sources:[]} as const;
  return [
    {...base,id,name,sell,description:description+" · มือขวา"},
    {...base,id:id+"-off", name:id==="hw-maple-dagger"?"มีดเกี่ยวเงาเมเปิล":name+" (รอง)",sell:offSell,description:description+" · มือซ้าย"}
  ];
});
