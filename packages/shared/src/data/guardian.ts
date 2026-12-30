// G6.4 Guardian of the Rings · V2. Single weapon roll for both casters.
export const GUARDIAN_ID = "guardian-hollowwood" as const;
export const GUARDIAN_NAME = "อสูรโพรงไม้บรรพกาล" as const;
export const GUARDIAN_HOME={x:2940,y:2140} as const;
export const GUARDIAN_COMBAT={
  maxHp:210000,maxShield:32000,defense:58,chaseSpeed:116,
  openingMs:12000,extraPct:12,maxFighters:10,
} as const;
export function guardianBudget(fighters:number){
  const c=GUARDIAN_COMBAT;
  const scale=1+(Math.max(1,Math.min(c.maxFighters,Math.floor(fighters)))-1)*c.extraPct/100;
  return {maxHp:Math.round(c.maxHp*scale),shieldMax:Math.round(c.maxShield*scale)};
}
export const GUARDIAN_MOVES = [{"id":"fist","name":"หมัดแก่นไม้","kind":"basic","phase":1,"shape":"cone","reach":184,"angleDeg":104,"damage":108,"windupMs":1100,"recoveryMs":800,"cooldownMs":2200},
  {"id":"fault","name":"รากแยกปฐพี","kind":"skill","phase":1,"shape":"rect","reach":584,"width":144,"damage":176,"windupMs":1350,"recoveryMs":1100,"cooldownMs":7600},
  {"id":"rings","name":"วงปีพิฆาต","kind":"skill","phase":1,"shape":"annulus","innerRadius":144,"outerRadius":312,"damage":202,"windupMs":1600,"recoveryMs":1250,"cooldownMs":9400},
  {"id":"spores","name":"เห็ดระเบิดโพรงไม้","kind":"skill","phase":2,"shape":"circles","maxTargets":2,"radius":124,"damage":185,"windupMs":1500,"recoveryMs":1100,"cooldownMs":10800},
  {"id":"uproot","name":"ถอนรากล้างป่า","kind":"skill","phase":3,"shape":"circle","radius":268,"damage":274,"windupMs":2100,"recoveryMs":1800,"cooldownMs":15000}] as const;
export const GUARDIAN_LOOT = [{"id":"guardian-core","qty":1,"chancePct":100},
  {"id":"guardian-fungus","qty":2,"chancePct":55},
  {"id":"guardian-dew","qty":2,"chancePct":45},
  {"id":"guardian-amber","qty":1,"chancePct":18},
  {"id":"guardian-crown","qty":1,"chancePct":4},
  {"id":"guardian-cuirass","qty":1,"chancePct":6},
  {"id":"guardian-legs","qty":1,"chancePct":8},
  {"id":"guardian-pendant","qty":1,"chancePct":0.05},
  {"id":"guardian-sword","qty":1,"chancePct":5},
  {"id":"guardian-staff","qty":1,"chancePct":5},
  {"id":"guardian-bow","qty":1,"chancePct":5},
  {"id":"guardian-dagger","qty":1,"chancePct":5}] as const;
export const GUARDIAN_ITEMS = [{"id":"guardian-core","name":"เศษแก่นวงปี","maxStack":9999,"sell":15,"grade":"common","description":"สะสมแลกชิ้นเซ็ตที่เลือกได้","pool":"boss","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-fungus","name":"เห็ดชั้นตะวัน","maxStack":9999,"sell":6,"grade":"common","description":"เห็ดจากบ่าบอส • 1 ชิ้นปรุงยา HP กลาง 1 ขวด","pool":"boss","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-dew","name":"ยอดเฟิร์นหยาดฟ้า","maxStack":9999,"sell":6,"grade":"common","description":"น้ำค้างใต้โพรง • 1 ชิ้นปรุงยา MP กลาง 1 ขวด","pool":"boss","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-amber","name":"อำพันผนึกเฟิร์น","maxStack":9999,"sell":90,"grade":"common","description":"ใบเฟิร์นยุคแรกในยางไม้ • ของขาย","pool":"boss","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-crown","name":"รัดเกล้าเฟิร์นคู่","maxStack":1,"sell":540,"grade":"common","description":"ยอดเฟิร์นโอบตราวงปี","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-cuirass","name":"เกราะบ่าเห็ดพันปี","maxStack":1,"sell":700,"grade":"common","description":"บ่าเห็ดแข็งรับแรงทุบ • เข็มขัดอยู่กับเสื้อ","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-legs","name":"กางเกงสนับวงปี","maxStack":1,"sell":560,"grade":"common","description":"แผ่นวงปีรับแรงที่เข่า • แยกรองเท้า","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-pendant","name":"จี้เนตรโพรงลึก","maxStack":1,"sell":3200,"grade":"common","description":"เนตรเฝ้าป่า • โอกาสคริติคอล +1.5 จุดเปอร์เซ็นต์","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-sword","name":"ดาบผ่าแก่นตะวัน","maxStack":1,"sell":790,"grade":"common","description":"คมยาวหล่อรอบรอยแยกของแก่นไม้","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-staff","name":"คทาสุริยันในโพรง","maxStack":1,"sell":790,"grade":"common","description":"เก็บแสงแรกที่ส่องถึงก้นโพรง","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-bow","name":"ธนูรากสะบัด","maxStack":1,"sell":790,"grade":"common","description":"กิ่งคู่ดีดตัวเหมือนรากแยกปฐพี","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]},
  {"id":"guardian-dagger","name":"มีดเขี้ยวโพรงดำ","maxStack":1,"sell":790,"grade":"common","description":"ขอเกี่ยวจากรากที่ไม่เคยต้องแสง","pool":"equipment","sources":["อสูรโพรงไม้บรรพกาล"]}] as const;
export const GUARDIAN_GEAR = [{"id":"guardian-crown","slot":"head","kind":null,"level":25,"stats":{"str":0,"agi":0,"vit":3,"int":0,"dex":0,"luk":3},"bonus":{"def":5,"mp":15}},
  {"id":"guardian-cuirass","slot":"body","kind":null,"level":25,"stats":{"str":0,"agi":1,"vit":5,"int":0,"dex":0,"luk":1},"bonus":{"def":8,"hp":25}},
  {"id":"guardian-legs","slot":"legs","kind":null,"level":25,"stats":{"str":0,"agi":2,"vit":3,"int":0,"dex":1,"luk":1},"bonus":{"def":5}},
  {"id":"guardian-pendant","slot":"accessory-1","kind":null,"level":25,"stats":{"str":0,"agi":0,"vit":5,"int":0,"dex":0,"luk":4},"bonus":{"hp":70,"mp":40}},
  {"id":"guardian-sword","slot":"right-hand","kind":"sword","level":25,"stats":{"str":7,"agi":1,"vit":0,"int":0,"dex":2,"luk":0},"bonus":{"atk":23}},
  {"id":"guardian-staff","slot":"right-hand","kind":"staff","level":25,"stats":{"str":0,"agi":0,"vit":0,"int":8,"dex":2,"luk":0},"bonus":{"matk":22,"mp":12}},
  {"id":"guardian-bow","slot":"right-hand","kind":"bow","level":25,"stats":{"str":0,"agi":4,"vit":3,"int":0,"dex":8,"luk":0},"bonus":{"atk":21}},
  {"id":"guardian-dagger","slot":"right-hand","kind":"dagger","level":25,"stats":{"str":0,"agi":7,"vit":0,"int":0,"dex":2,"luk":1},"bonus":{"atk":23}}] as const;
export const GUARDIAN_SET = {"name":"ผู้พิทักษ์วงปี","legacy":[],"tiers":[{"count":2,"bonus":{"guard":125}},
  {"count":3,"bonus":{"damage":125}},
  {"count":4,"bonus":{"break":200}}]} as const;
export const GUARDIAN_RECIPES = [{"output":"guardian-crown","fee":0,"ingredients":[{"id":"guardian-core","qty":10}]},
  {"output":"guardian-cuirass","fee":0,"ingredients":[{"id":"guardian-core","qty":8}]},
  {"output":"guardian-legs","fee":0,"ingredients":[{"id":"guardian-core","qty":6}]},
  {"output":"guardian-sword","fee":0,"ingredients":[{"id":"guardian-core","qty":10}]},
  {"output":"guardian-staff","fee":0,"ingredients":[{"id":"guardian-core","qty":10}]},
  {"output":"guardian-bow","fee":0,"ingredients":[{"id":"guardian-core","qty":10}]},
  {"output":"guardian-dagger","fee":0,"ingredients":[{"id":"guardian-core","qty":10}]}] as const;
