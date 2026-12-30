// G6.131 · Approved V3 tuning and G7.139 independent hand rewards.
export const QUEEN_ID = "queen-maple" as const;
export const QUEEN_NAME = "ราชินีเคียวเมเปิลชาด" as const;
export const QUEEN_HOME = {"x":1172,"y":2920,"clearRadius":296} as const;
export const QUEEN_SPAWN = {"initialChancePct":0.35,"firstRolls":180,"lateChancePct":1.05,"cooldownMinutes":60,"warningSeconds":60,"idleSeconds":420,"combatSeconds":480,"maxActivePerWorld":1} as const;
export const QUEEN_COMBAT = {"maxHp":280000,"defense":70,"bodyRadius":68,"moveSpeed":132,"leashRadius":800,"shield":{"max":42000,"refillAtHpPct":[70,40],"splitPct":65,"stunMs":4000,"bonusPct":40},"baseExp":6500,"jobExp":3250,"minContributionPct":3,"resetAloneSeconds":20} as const;
export const QUEEN_MOVES = [{"id":"hook","name":"เคียวเกี่ยว","kind":"basic","phase":1,"shape":"cone","reach":224,"angleDeg":114,"damage":152,"windupMs":1150,"recoveryMs":730,"cooldownMs":2050},
  {"id":"cross","name":"กากบาทเมเปิล","kind":"skill","phase":1,"shape":"cross","centerDistance":250,"length":610,"width":116,"anglesDeg":[-45,45],"damage":280,"windupMs":1450,"recoveryMs":1080,"cooldownMs":6900},
  {"id":"glide","name":"โฉบตัดเงา","kind":"skill","phase":1,"shape":"dash","reach":600,"width":152,"dashMs":520,"damage":224,"windupMs":1300,"recoveryMs":1200,"cooldownMs":8200},
  {"id":"leaves","name":"เมเปิลปะทุ","kind":"skill","phase":2,"shape":"circles","maxTargets":3,"radius":138,"minSpacing":314,"damage":262,"windupMs":1550,"recoveryMs":1050,"cooldownMs":9800},
  {"id":"noon","name":"ทัณฑ์ตะวันเที่ยง","kind":"skill","phase":3,"shape":"oppositeSectors","innerRadius":112,"outerRadius":365,"sectorDeg":118,"axesDeg":[0,180],"damage":350,"windupMs":2250,"recoveryMs":1800,"cooldownMs":15500}] as const;
export const QUEEN_LOOT = [{"id":"fsq-shard","chancePct":100,"qty":1},
  {"id":"fsq-seed","chancePct":55,"qty":2},
  {"id":"fsq-dew","chancePct":45,"qty":2},
  {"id":"fsq-dial","chancePct":18,"qty":1},
  {"id":"fsq-crown","chancePct":4,"qty":1},
  {"id":"fsq-cuirass","chancePct":6,"qty":1},
  {"id":"fsq-legs","chancePct":8,"qty":1},
  {"id":"fsq-ring","chancePct":0.05,"qty":1},
  {"id":"fsq-sword","chancePct":5,"qty":1},
  {"id":"fsq-staff","chancePct":5,"qty":1},
  {"id":"fsq-bow","chancePct":5,"qty":1},
  {"id":"fsq-dagger","chancePct":2.5,"qty":1},
  {"id":"fsq-dagger-off","chancePct":2.5,"qty":1}] as const;
export const QUEEN_ITEMS = [{"id":"fsq-shard","name":"เศษปีกสุริยัน","maxStack":9999,"sell":20,"grade":"common","description":"สะสมแลกชิ้นเซ็ตที่เลือกได้ • ผูกบัญชี","pool":"boss","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-seed","name":"เมล็ดเมเปิลเพลิง","maxStack":9999,"sell":8,"grade":"common","description":"เมล็ดปีกคู่ • 1 ชิ้นปรุงยา HP กลาง 1 ขวด","pool":"boss","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-dew","name":"น้ำค้างใต้ปีกชาด","maxStack":9999,"sell":8,"grade":"common","description":"หยดน้ำบนปีกยามเช้า • 1 ชิ้นปรุงยา MP กลาง 1 ขวด","pool":"boss","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-dial","name":"นาฬิกาแดดโบราณ","maxStack":9999,"sell":120,"grade":"common","description":"ของขาย • เข็มยังชี้เที่ยงแม้อยู่ในเงาไม้","pool":"boss","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-crown","name":"รัดเกล้าหน้ากากชาด","maxStack":1,"sell":720,"grade":"common","description":"หน้ากากจากเปลือกขาวของราชินี","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-cuirass","name":"เกราะปีกสุริยัน","maxStack":1,"sell":920,"grade":"common","description":"เกล็ดปีกซ้อนที่บ่า • เข็มขัดอยู่กับเสื้อ","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-legs","name":"กางเกงสนับใบเพลิง","maxStack":1,"sell":740,"grade":"common","description":"แผ่นปีกพับป้องกันเข่า • แยกรองเท้า","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-ring","name":"แหวนสุริยคราส","maxStack":1,"sell":4200,"grade":"common","description":"วงแสงที่ขอบเงาเที่ยงวัน • เมื่อเป้าหมายสตันจากโล่แตก ความเสียหายเพิ่มอีก 5 จุดเปอร์เซ็นต์","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-sword","name":"ดาบเคียวอรุณ","maxStack":1,"sell":1050,"grade":"common","description":"คมเคียวหลอมจากขาหน้าของราชินี","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-staff","name":"คทาตะวันกลางปีก","maxStack":1,"sell":1050,"grade":"common","description":"กักแสงอาทิตย์ไว้ระหว่างปีกคู่","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-bow","name":"ธนูปีกโฉบ","maxStack":1,"sell":1050,"grade":"common","description":"โค้งปีกคู่จากจังหวะโฉบตัดเงา","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-dagger","name":"มีดเงาเที่ยง (มือหลัก)","maxStack":1,"sell":580,"grade":"common","description":"คมขวาตามเงาเข็มนาฬิกาแดด นับเป็นอาวุธหลักของเซ็ต","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]},
  {"id":"fsq-dagger-off","name":"มีดเงาเที่ยง (มือรอง)","maxStack":1,"sell":470,"grade":"common","description":"คมซ้ายเกี่ยวเงาของเหยื่อ เสริมพลังแยกจากมือหลัก ไม่นับแต้มเซ็ตซ้ำ","pool":"equipment","sources":["ราชินีเคียวเมเปิลชาด"]}] as const;
export const QUEEN_GEAR = [{"id":"fsq-crown","slot":"head","kind":null,"level":30,"stats":{"str":0,"agi":0,"vit":4,"int":0,"dex":0,"luk":4},"bonus":{"def":6,"mp":20}},
  {"id":"fsq-cuirass","slot":"body","kind":null,"level":30,"stats":{"str":0,"agi":1,"vit":6,"int":0,"dex":0,"luk":2},"bonus":{"def":10,"hp":35}},
  {"id":"fsq-legs","slot":"legs","kind":null,"level":30,"stats":{"str":0,"agi":3,"vit":4,"int":0,"dex":1,"luk":1},"bonus":{"def":6}},
  {"id":"fsq-ring","slot":"accessory-1","kind":null,"level":30,"stats":{"str":0,"agi":0,"vit":6,"int":0,"dex":0,"luk":5},"bonus":{"hp":85,"mp":50}},
  {"id":"fsq-sword","slot":"right-hand","kind":"sword","level":30,"stats":{"str":9,"agi":1,"vit":0,"int":0,"dex":2,"luk":0},"bonus":{"atk":27}},
  {"id":"fsq-staff","slot":"right-hand","kind":"staff","level":30,"stats":{"str":0,"agi":0,"vit":0,"int":10,"dex":2,"luk":0},"bonus":{"matk":26,"mp":16}},
  {"id":"fsq-bow","slot":"right-hand","kind":"bow","level":30,"stats":{"str":0,"agi":5,"vit":4,"int":0,"dex":9,"luk":0},"bonus":{"atk":26}},
  {"id":"fsq-dagger","slot":"right-hand","kind":"dagger","level":30,"stats":{"str":0,"agi":9,"vit":0,"int":0,"dex":2,"luk":1},"bonus":{"atk":27}},
  {"id":"fsq-dagger-off","slot":"left-hand","kind":"offDagger","level":30,"stats":{"str":0,"agi":0,"vit":3,"int":0,"dex":0,"luk":3},"bonus":{"def":10}}] as const;
export const QUEEN_SET = {"name":"เคียวสุริยันชาด","legacy":[],"tiers":[{"count":2,"bonus":{"crit":100}},
  {"count":3,"bonus":{"break":250}},
  {"count":4,"bonus":{"damage":175}}]} as const;
export const QUEEN_RECIPES = [{"output":"fsq-crown","fee":0,"ingredients":[{"id":"fsq-shard","qty":10}]},
  {"output":"fsq-cuirass","fee":0,"ingredients":[{"id":"fsq-shard","qty":8}]},
  {"output":"fsq-legs","fee":0,"ingredients":[{"id":"fsq-shard","qty":6}]},
  {"output":"fsq-sword","fee":0,"ingredients":[{"id":"fsq-shard","qty":10}]},
  {"output":"fsq-staff","fee":0,"ingredients":[{"id":"fsq-shard","qty":10}]},
  {"output":"fsq-bow","fee":0,"ingredients":[{"id":"fsq-shard","qty":10}]},
  {"output":"fsq-dagger","fee":0,"ingredients":[{"id":"fsq-shard","qty":5}]},
  {"output":"fsq-dagger-off","fee":0,"ingredients":[{"id":"fsq-shard","qty":5}]}] as const;
