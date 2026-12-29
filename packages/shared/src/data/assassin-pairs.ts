// G7.138. Both IDs belong to the same family and use one small, registered silhouette.
// No live reward sources here. A separate balance review covers G4.40 mastery.
export const PAIRS = [
  {art: "young", id: "yl-oak-dagger", family: null, level: 10, name: "มีดหน่อโอ๊ก", description: "ใบโอ๊กอ่อนหุ้มโคนคมสีงาช้าง ด้ามหนังพันเชือกสำหรับลุยทุ่ง", sell: 175, offSell: 150},
  {art: "wasp", id: "hw-wasp-dagger", family: null, level: 10, name: "มีดเหล็กในปีกใส", description: "เหล็กในเรียวสีทองและการ์ดปีกโปร่งของต่อป่า", sell: 175, offSell: 150},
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
  {art: "amber", id: "ag-dagger", family: "amber", level: 40, name: "มีดกิ่งอำพัน", description: "โคนเขากวางโอบหยดอำพัน คมสีงาช้างคดตามลายรากแก้ว", sell: 1140, offSell: 940}
] as const;

const budgets = {
  // Main ATK, AGI, secondary DEF, LUK. Levels 10 and 20 interpolate the trial budget.
  10:[6,1,1,1], 15:[9,2,2,1], 20:[12,3,5,2], 25:[15,4,7,2],
  30:[18,5,10,3], 35:[21,6,12,3], 40:[24,7,15,4]
} as const;
const zero = {str:0,agi:0,vit:0,int:0,dex:0,luk:0};

export const KNIVES = PAIRS.flatMap(({id,level})=>{
  const [atk,agi,def,luk] = budgets[level];
  return [
    {id,slot:"right-hand",kind:"dagger",level,stats:{...zero,agi},bonus:{atk}},
    {id:id+"-off",slot:"left-hand",kind:"offDagger",level,stats:{...zero,luk},bonus:{def}}
  ] as const;
});
export const KNIFE_ITEMS = PAIRS.flatMap(({id,name,description,sell,offSell})=>{
  const base={maxStack:1,grade:"common",pool:"equipment",sources:[]} as const;
  return [
    {...base,id,name,sell,description:description+" · มือขวา"},
    {...base,id:id+"-off", name:id==="hw-maple-dagger"?"มีดเกี่ยวเงาเมเปิล":name+" (รอง)",sell:offSell,description:description+" · มือซ้าย"}
  ];
});
