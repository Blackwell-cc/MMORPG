// G7.92. Rates below are final wins per 10,000 solo kills. Existing rows keep their wins.
// Each bow already carries nine attributes (5 main + 4 offhand), so quivers grant combat bonuses only.
const M = "maple-fang", S = "slate-pangolin", L = "log-grub";
const hat = "head", main = "right-hand", sub = "left-hand";
const empty = {str:0,agi:0,vit:0,int:0,dex:0,luk:0};
const fees = {head:300,body:375,legs:275,[main]:400,[sub]:340};
const maple = [
  ["helm","หมวกเกราะยอดเมเปิล",hat,null,{str:2,vit:1},{def:2},M,30,"ช่างป่าดัดสันหมวกตามรูปเขี้ยว ขอบทองแตกกิ่งรับพู่ใบชาด"],
  ["hat","หมวกเวทหยดเมเปิล",hat,null,{int:2,dex:1},{mp:10},M,30,"หยดยางที่แข็งบนใบชาดกลายเป็นอำพัน ช่วยรวมสมาธิระหว่างร่ายเวท"],
  ["hood","ฮู้ดพรานเขี้ยวเมเปิล",hat,null,{dex:2,agi:1},{hp:8},M,30,"เขี้ยวเมเปิลยึดชายฮู้ดให้พ้นแนวสายธนู"],
  ["legs","กางเกงปักใบเมเปิล","legs",null,{agi:2,dex:1},{},L,42,"ไหมจากโพรงขอนไม้ปักเป็นใบชาดบนผ้าสีงาช้าง"],
  ["wall","โล่รากเมเปิล",sub,"shield",{str:2,vit:2},{def:8},M,36,"รากเมเปิลอัดไขว้รอบหมุดอำพัน กระจายแรงกระแทกไปตามเสี้ยนไม้"],
  ["book","ตำราใบเมเปิล",sub,"spellbook",{int:2,dex:1,luk:1},{mp:21},M,36,"แผ่นใบเมเปิลอัดแห้งเก็บรอยอักขระไว้ระหว่างหน้าตำรา"],
  ["quiver","ซองลูกธนูไหมขอน",sub,"quiver",{},{hp:14,def:1},L,36,"ขอนไม้กลวงพันไหมเนื้อแน่นช่วยลดเสียงลูกธนูกระทบกัน"],
];
const slate = [
  ["helm","หมวกเกราะเกล็ดผา",hat,null,{vit:2,str:1},{def:3},S,30,"เกล็ดเหลื่อมแนบกระหม่อมตามท่าม้วนตัวของตัวนิ่มเกล็ดหิน"],
  ["hat","หมวกเวทเกล็ดศิลา",hat,null,{int:2,vit:1},{mp:8,def:1},S,30,"เกล็ดบางสามแผ่นถ่วงปีกหมวกให้มั่นคงในลมป่า"],
  ["hood","ฮู้ดพรานเกล็ดศิลา",hat,null,{dex:2,vit:1},{hp:6,def:1},S,30,"ช่างพรานเลือกเกล็ดเล็กที่สุดเย็บข้างขมับให้พลิกศีรษะได้คล่อง"],
  ["body","เกราะอกเกล็ดผา","body",null,{vit:3,luk:1},{def:2},S,50,"เกล็ดผาเรียงเป็นรูปตัววี เย็บไหล่แยกชั้นเพื่อให้ยกแขนได้"],
  ["legs","กางเกงสนับศิลา","legs",null,{vit:2,agi:1},{def:1},L,42,"สายไหมจากขอนไม้ยึดแผ่นหินบนเข่าทั้งคู่ให้ขยับตามขา"],
  ["saber","ดาบยาวสันศิลา",main,"sword",{str:3,vit:1,dex:1},{atk:12},S,27.5,"ช่างตีดาบตามแนวสันเกล็ดหิน ร่องกลางช่วยลดน้ำหนักใบดาบ"],
  ["staff","คทาแกนอำพัน",main,"staff",{int:4,vit:1},{matk:11},S,27.5,"เกล็ดผาคู่โอบแกนอำพันไว้ที่ปลายคทา"],
  ["bow","ธนูขอบศิลา",main,"bow",{dex:4,agi:2,vit:3},{atk:12},S,27.5,"แผ่นเกล็ดเสริมเฉพาะปลายคันธนูเพื่อรักษาความยืดหยุ่นของเนื้อไม้"],
  ["quiver","ซองลูกธนูเกล็ดผา",sub,"quiver",{},{hp:12,def:2},S,50,"เกล็ดเรียงเหลื่อมบนซองหนังป้องกันก้านลูกธนูเมื่อล้มกลิ้ง"],
];
const icon = id => "../sets/"+id+".png";
export function extend(items) {
  items["hw-scarlet-mantle"].icon=icon("hw-scarlet-mantle");
  items["hw-shale-wall"].icon=icon("hw-shale-wall");
  for(const [family,rows] of Object.entries({maple,slate})) {
    for(const [suffix,name,slot,kind,stats,bonus,monster,bp,description] of rows) {
      const id="hw-"+family+"-"+suffix;
      if(items[id]) throw Error("Duplicate Hollowwood id "+id);
      items[id]={catalogKey:id,name,slot,kind,stats:{...empty,...stats},bonus,description,
        icon:icon(id),minLevel:15,maxStack:1,pool:"equipment",sellPrice:fees[slot],
        sources:[{monster,winnerChance:bp/10000}],grades:{common:.60,uncommon:.25,rare:.15}};
    }
  }
  return Object.keys(items).filter(id=>items[id].icon.startsWith("../sets/") && !["hw-shale-wall","hw-scarlet-mantle"].includes(id));
}

// rollDrops draws relics first then keeps the rarest successful ordinary row.
// Invert the survival product so new gear uses only part of the empty tail.
export function calibrate(drops) {
  let free=1-drops.filter(d=>d.pool==="mapRare").reduce((s,d)=>s+d.chance,0);
  for(const d of drops.filter(d=>d.pool!=="mapRare").sort((a,b)=>a.winnerChance-b.winnerChance)) {
    if(!(d.winnerChance>0 && d.winnerChance<=free)) throw Error("Invalid probability "+d.itemTypeId);
    d.chance=d.winnerChance/free;
    free-=d.winnerChance;
  }
}
