import {packTowerKit} from "./tower-class-kit.mjs";
// Add approved pieces only to the former no-drop interval.
export const campKit = [
 ["cc-guard-helm","หมวกเกราะเขาล้อทอง","warrior",{str:4,vit:1,dex:1,def:5},"ดุมทองรับเกราะผาแดง เขาคู่สั้นคุ้มขมับของยามขบวน"],
 ["cc-guard-hat","หมวกเวทเกลียวคลื่น","mage",{int:4,dex:1,luk:1,def:5},"ผลึกเกลียวคลื่นเหนือปีกหมวกช่วยนำสายตาผ่านหมอกในค่าย"],
 ["cc-guard-hood","ฮู้ดพรานขบวนล้อทอง","archer",{dex:4,agi:1,vit:1,def:5},"ฮู้ดหนังซับผ้าป่านย้อมเขียว ตราล้อทองของผู้สอดแนมขบวน"],
 ["cc-guard-quiver","ซองลูกธนูซี่ล้อวายุ","archer",{vit:3,dex:3,agi:1,hp:22,def:5},"ซี่ล้อค้ำปากซองให้หยิบลูกธนูง่าย แม้ขบวนเคลื่อนผ่านลานลม"],
];
export function addCampKit(c) {
 const table=key=>c.tables.find(t=>t.key===key);
 const shield=table("red-bluff-bison"),wheel=table("gale-wheel");
 const q=1-(1-shield.rows.find(r=>r.itemTypeId==="cc-wall").winnerChance)**(shield.kills/wheel.kills);
 for(const [id,name,role,stats,description] of campKit) {
  const quiver=id.endsWith("-quiver");
  const t=table(quiver?"gale-wheel":role==="warrior"?"red-bluff-bison":role==="mage"?"undertow":"provision-rat");
  const winnerChance=quiver?q:1-.93**(1/t.kills);
  const remaining=1-t.rows.reduce((n,r)=>n+r.winnerChance,0);
  if(c.items[id] || !(winnerChance>0 && winnerChance<remaining))throw Error(id);
  c.items[id]={id,name,description,family:"caravan",slot:quiver?"left-hand":"head",kind:quiver?"quiver":"head",classes:[role],minLevel:30,stats,sellPrice:quiver?710:550,maxStack:1,pool:"equipment",role:quiver?"secondary":"armor"};
  t.rows.push({itemTypeId:id,pool:"equipment",winnerChance,chance:winnerChance/remaining,min:1,max:1});
 }
}
export const packCampKit=(PNG,src)=>packTowerKit(PNG,src,campKit);
