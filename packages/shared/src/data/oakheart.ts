// G6.112 • approved meadow-01 V4
export const OAK_ID = "oakheart-slime";
export const OAK_NAME = "สไลม์ราชันรากโอ๊ก";
// Lock opening contributors per encounter. A spectator never raises the budget.
export const OAK_COMBAT = {
  maxHp:165000, maxShield:27000, chaseSpeed:102, defense:45, openingMs:12000,
  skillStunResistancePct:90, controlImmunityMs:8000,
  extraPct:10, maxFighters:10, dashMs:460, dashOverrun:112
} as const;
export function oakBudget(fighters:number) {
  const scale=1+(Math.min(OAK_COMBAT.maxFighters,Math.max(1,Math.floor(fighters)))-1)*OAK_COMBAT.extraPct/100;
  return {maxHp:Math.round(OAK_COMBAT.maxHp*scale),shieldMax:Math.round(OAK_COMBAT.maxShield*scale)};
}
export const OAK_MOVES = [
  {"id":"gel-bash","name":"หมัดวุ้นกระแทก","phase":1,"shape":"cone","reach":148,"angleDeg":105,"windupMs":960,"activeMs":1,"recoveryMs":800,"cooldownMs":2400,"damage":68,"kind":"basic"},
  {"id":"root-slam","name":"ทุบรากสะเทือน","phase":1,"shape":"circle","radius":168,"windupMs":1450,"activeMs":1,"recoveryMs":1200,"cooldownMs":7500,"damage":129,"kind":"skill"},
  {"id":"tidal-roll","name":"คลื่นวุ้นพุ่งชน","phase":1,"shape":"rect","reach":560,"width":132,"windupMs":1250,"activeMs":1,"recoveryMs":1100,"cooldownMs":8500,"damage":107,"kind":"skill"},
  {"id":"heart-wave","name":"คลื่นหัวใจโอ๊ก","phase":2,"shape":"circle","radius":215,"windupMs":1900,"activeMs":1,"recoveryMs":1500,"cooldownMs":12000,"damage":184,"kind":"skill"},
] as const;
export const OAK_LOOT = [
  {"id":"oakheart-fragment","qty":1,"chancePct":100},
  {"id":"oakheart-berry","qty":2,"chancePct":55},
  {"id":"oakheart-bell","qty":2,"chancePct":45},
  {"id":"oakheart-crown","qty":1,"chancePct":4},
  {"id":"oakheart-cuirass","qty":1,"chancePct":6},
  {"id":"oakheart-breeches","qty":1,"chancePct":8},
  {"id":"oakheart-dagger","qty":1,"chancePct":2.5},
  {"id":"oakheart-dagger-off","qty":1,"chancePct":2.5},
  {"id":"oakheart-sword","qty":1,"chancePct":5},
  {"id":"oakheart-staff","qty":1,"chancePct":5},
  {"id":"oakheart-bow","qty":1,"chancePct":5},
  {"id":"meadow.resin","qty":2,"chancePct":35},
  {"id":"meadow.jelly-pearl","qty":1,"chancePct":18},
  {"id":"oakheart-sovereign-ring","qty":1,"chancePct":0.05},
] as const;
export const OAK_ITEMS = [
  {"id":"oakheart-fragment","name":"เศษแกนรากโอ๊ก","maxStack":9999,"sell":12,"grade":"common","description":"เศษเปลือกที่ยังมีวุ้นไหลอยู่ในรอยแตก สะสมแลกอุปกรณ์ที่เลือกได้","pool":"boss","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-berry","name":"ผลวุ้นทับทิม","maxStack":9999,"sell":5,"grade":"common","description":"ผลโอ๊กที่อุ้มน้ำเลี้ยงสีแดง ใช้ปรุงยาฟื้น HP ขวดกลาง","pool":"boss","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-bell","name":"กระดิ่งหยาดคราม","maxStack":9999,"sell":5,"grade":"common","description":"ดอกไม้ที่เก็บหยดมานาใต้รากโอ๊ก ใช้ปรุงยาฟื้น MP ขวดกลาง","pool":"boss","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-crown","name":"รัดเกล้ายอดโอ๊ก","maxStack":1,"sell":420,"grade":"common","description":"แตกยอดอ่อนจากเกราะบนศีรษะของราชัน","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-cuirass","name":"เกราะหัวใจรากโอ๊ก","maxStack":1,"sell":550,"grade":"common","description":"เกล็ดไม้ซ้อนชั้น ตัวกลัดแกนวุ้นรักษาความชุ่มชื้น","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-breeches","name":"กางเกงสนับรากไม้","maxStack":1,"sell":440,"grade":"common","description":"สนับเข่าจากรากโค้ง ช่วยรับแรงตอนกระโดดลงพื้น","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-sword","name":"ดาบผ่าวารี","maxStack":1,"sell":620,"grade":"common","description":"สันวุ้นไหลไปตามคมดาบเมื่อเหวี่ยง","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-staff","name":"คทาธารแก้ว","maxStack":1,"sell":620,"grade":"common","description":"รากไม้โอบวุ้นที่กักพลังของคลื่นหัวใจโอ๊ก","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-bow","name":"ธนูรากคลื่น","maxStack":1,"sell":620,"grade":"common","description":"กิ่งคู่ดีดกลับเหมือนจังหวะพุ่งชนของราชัน","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
  {"id":"oakheart-sovereign-ring","name":"แหวนหยาดราชัน","maxStack":1,"sell":2500,"grade":"common","description":"หยดน้ำที่ยังเต้นตามจังหวะหัวใจราชัน กิ่งโอ๊กโอบอัญมณีไว้ไม่ให้แตกตัว · แรงสะท้อนวารี เพิ่มความเสียหายต่อโล่ 3%","pool":"equipment","sources":["สไลม์ราชันรากโอ๊ก"]},
] as const;
export const OAK_GEAR = [
  {"id":"oakheart-crown","slot":"head","kind":null,"level":20,"stats":{"str":0,"agi":0,"vit":3,"int":0,"dex":0,"luk":2},"bonus":{"def":4,"mp":12}},
  {"id":"oakheart-cuirass","slot":"body","kind":null,"level":20,"stats":{"str":0,"agi":1,"vit":4,"int":0,"dex":0,"luk":1},"bonus":{"def":6,"hp":20}},
  {"id":"oakheart-breeches","slot":"legs","kind":null,"level":20,"stats":{"str":0,"agi":3,"vit":2,"int":0,"dex":0,"luk":0},"bonus":{"def":4}},
  {"id":"oakheart-sword","slot":"right-hand","kind":"sword","level":20,"stats":{"str":5,"agi":1,"vit":0,"int":0,"dex":2,"luk":0},"bonus":{"atk":18}},
  {"id":"oakheart-staff","slot":"right-hand","kind":"staff","level":20,"stats":{"str":0,"agi":0,"vit":0,"int":6,"dex":2,"luk":0},"bonus":{"matk":17,"mp":10}},
  {"id":"oakheart-bow","slot":"right-hand","kind":"bow","level":20,"stats":{"str":0,"agi":4,"vit":2,"int":0,"dex":7,"luk":0},"bonus":{"atk":18}},
  {"id":"oakheart-sovereign-ring","slot":"accessory-1","kind":null,"level":20,"stats":{"str":0,"agi":0,"vit":4,"int":0,"dex":0,"luk":3},"bonus":{"hp":60,"mp":35}},
] as const;
export const OAK_SET = {"name":"ราชันรากโอ๊ก","legacy":[],"tiers":[{"count":2,"bonus":{"guard":100}},{"count":3,"bonus":{"damage":100}},{"count":4,"bonus":{"break":150}}]} as const;
export const OAK_RECIPES = [
  {"output":"oakheart-crown","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":10}]},
  {"output":"oakheart-cuirass","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":8}]},
  {"output":"oakheart-breeches","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":6}]},
  {"output":"oakheart-sword","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":10}]},
  {"output":"oakheart-staff","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":10}]},
  {"output":"oakheart-bow","fee":0,"ingredients":[{"id":"oakheart-fragment","qty":10}]},
] as const;
