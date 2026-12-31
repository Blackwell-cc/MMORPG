// G6.147 · Approved G6.142 rewards. One independent roll per row and eligible account.
export const FURNACE_LOOT = [
  {"id":"wtfb-shard","qty":1,"chancePct":100},
  {"id":"wtfb-leaf","qty":2,"chancePct":55},
  {"id":"wtfb-dew","qty":2,"chancePct":45},
  {"id":"wtfb-tusk","qty":1,"chancePct":18},
  {"id":"wtfb-crown","qty":1,"chancePct":4},
  {"id":"wtfb-cuirass","qty":1,"chancePct":6},
  {"id":"wtfb-legs","qty":1,"chancePct":8},
  {"id":"wtfb-ring","qty":1,"chancePct":0.05},
  {"id":"wtfb-sword","qty":1,"chancePct":4.5},
  {"id":"wtfb-shield","qty":1,"chancePct":2.5},
  {"id":"wtfb-staff","qty":1,"chancePct":4.5},
  {"id":"wtfb-book","qty":1,"chancePct":2.5},
  {"id":"wtfb-bow","qty":1,"chancePct":4.5},
  {"id":"wtfb-quiver","qty":1,"chancePct":2.5},
  {"id":"wtfb-dagger","qty":1,"chancePct":4.5},
  {"id":"wtfb-dagger-off","qty":1,"chancePct":2.5}
] as const;
export const FURNACE_RECIPES = [
  {"output":"wtfb-crown","fee":0,"ingredients":[{"id":"wtfb-shard","qty":10}]},
  {"output":"wtfb-cuirass","fee":0,"ingredients":[{"id":"wtfb-shard","qty":8}]},
  {"output":"wtfb-legs","fee":0,"ingredients":[{"id":"wtfb-shard","qty":6}]},
  {"output":"wtfb-sword","fee":0,"ingredients":[{"id":"wtfb-shard","qty":10}]},
  {"output":"wtfb-shield","fee":0,"ingredients":[{"id":"wtfb-shard","qty":6}]},
  {"output":"wtfb-staff","fee":0,"ingredients":[{"id":"wtfb-shard","qty":10}]},
  {"output":"wtfb-book","fee":0,"ingredients":[{"id":"wtfb-shard","qty":6}]},
  {"output":"wtfb-bow","fee":0,"ingredients":[{"id":"wtfb-shard","qty":10}]},
  {"output":"wtfb-quiver","fee":0,"ingredients":[{"id":"wtfb-shard","qty":6}]},
  {"output":"wtfb-dagger","fee":0,"ingredients":[{"id":"wtfb-shard","qty":10}]},
  {"output":"wtfb-dagger-off","fee":0,"ingredients":[{"id":"wtfb-shard","qty":6}]}
] as const;
export const FURNACE_ITEMS = [
  {"id":"wtfb-shard","name":"เศษตราเตาหลอม","maxStack":9999,"sell":24,"grade":"common","description":"ผูกบัญชี ใช้แลกอุปกรณ์ที่เลือก","pool":"boss","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-leaf","name":"ใบเพลิงแผงคอ","maxStack":9999,"sell":10,"grade":"common","description":"ใช้ 1 ใบปรุงยา HP กลาง 1 ขวด","pool":"boss","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-dew","name":"น้ำค้างดับเตา","maxStack":9999,"sell":10,"grade":"common","description":"ใช้ 1 หยดปรุงยา MP กลาง 1 ขวด","pool":"boss","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-tusk","name":"เขี้ยวประดับพู่ชาด","maxStack":9999,"sell":160,"grade":"common","description":"ของขายจากเขี้ยวที่พันด้วยสายรัดเกราะ","pool":"boss","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-crown","name":"รัดเกล้าเขี้ยวคู่","maxStack":1,"sell":860,"grade":"common","description":"งาคู่ล้อมตราใบเพลิง","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-cuirass","name":"เกราะเตาหลอม","maxStack":1,"sell":1100,"grade":"common","description":"ช่องระบายไฟอยู่บนเกราะบ่าทั้งสอง","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-legs","name":"กางเกงสนับกีบเหล็ก","maxStack":1,"sell":880,"grade":"common","description":"สนับเข่าหล่อเป็นทรงกีบคู่","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-ring","name":"แหวนแก่นเพลิงสี่เขี้ยว","maxStack":1,"sell":5200,"grade":"common","description":"เฉพาะช่วง BREAK บวกตัวคูณอีก 6 จุดเปอร์เซ็นต์ • แลกไม่ได้","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-sword","name":"ดาบผ่าเตาเพลิง","maxStack":1,"sell":1200,"grade":"common","description":"คมเหล็กผ่าร่องให้ไฟไหลกลางใบดาบ","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-shield","name":"โล่ประตูเตา","maxStack":1,"sell":940,"grade":"common","description":"ตะแกรงหน้าช่วยรับแรงกระแทก","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-staff","name":"คทาดวงใจเตา","maxStack":1,"sell":1200,"grade":"common","description":"เขี้ยวคู่ประคองแก่นไฟเหนือด้ามคทา","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-book","name":"ตำราผนึกเพลิง","maxStack":1,"sell":940,"grade":"common","description":"หน้าปกผนึกด้วยตราใบเพลิง","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-bow","name":"ธนูงาโค้งเพลิง","maxStack":1,"sell":1200,"grade":"common","description":"ปลายคันธนูทำจากงาทั้งสองข้าง","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-quiver","name":"ซองศรขนชาด","maxStack":1,"sell":940,"grade":"common","description":"ขนแผงคอช่วยประคองหางลูกศร","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-dagger","name":"มีดเขี้ยวขาว","maxStack":1,"sell":1200,"grade":"common","description":"มือหลัก • เนื้องาขาวเก็บไอร้อน","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]},
  {"id":"wtfb-dagger-off","name":"มีดเขี้ยวถ่าน","maxStack":1,"sell":940,"grade":"common","description":"มือรอง • คมงารมดำใช้ปัดป้อง","pool":"equipment","sources":["ราชันสี่เขี้ยวเตาเพลิง"]}
] as const;
export const FURNACE_GEAR = [
  {"id":"wtfb-crown","slot":"head","kind":null,"level":35,"stats":{"str":0,"agi":0,"vit":5,"int":0,"dex":0,"luk":4},"bonus":{"def":7,"mp":25}},
  {"id":"wtfb-cuirass","slot":"body","kind":null,"level":35,"stats":{"str":0,"agi":2,"vit":7,"int":0,"dex":0,"luk":2},"bonus":{"def":13,"hp":45}},
  {"id":"wtfb-legs","slot":"legs","kind":null,"level":35,"stats":{"str":0,"agi":4,"vit":5,"int":0,"dex":2,"luk":0},"bonus":{"def":7}},
  {"id":"wtfb-ring","slot":"accessory-1","kind":null,"level":35,"stats":{"str":0,"agi":0,"vit":7,"int":0,"dex":0,"luk":6},"bonus":{"hp":100,"mp":60}},
  {"id":"wtfb-sword","slot":"right-hand","kind":"sword","level":35,"stats":{"str":11,"agi":0,"vit":1,"int":0,"dex":3,"luk":0},"bonus":{"atk":33}},
  {"id":"wtfb-shield","slot":"left-hand","kind":"shield","level":35,"stats":{"str":0,"agi":0,"vit":7,"int":0,"dex":1,"luk":1},"bonus":{"def":23,"hp":18}},
  {"id":"wtfb-staff","slot":"right-hand","kind":"staff","level":35,"stats":{"str":0,"agi":0,"vit":0,"int":12,"dex":3,"luk":0},"bonus":{"matk":42,"mp":20}},
  {"id":"wtfb-book","slot":"left-hand","kind":"spellbook","level":35,"stats":{"str":0,"agi":0,"vit":4,"int":0,"dex":4,"luk":1},"bonus":{"matk":11,"def":6,"mp":48}},
  {"id":"wtfb-bow","slot":"right-hand","kind":"bow","level":35,"stats":{"str":0,"agi":6,"vit":4,"int":0,"dex":12,"luk":0},"bonus":{"atk":32}},
  {"id":"wtfb-quiver","slot":"left-hand","kind":"quiver","level":35,"stats":{"str":0,"agi":2,"vit":4,"int":0,"dex":3,"luk":2},"bonus":{"def":10,"hp":26}},
  {"id":"wtfb-dagger","slot":"right-hand","kind":"dagger","level":35,"stats":{"str":0,"agi":11,"vit":0,"int":0,"dex":3,"luk":1},"bonus":{"atk":33}},
  {"id":"wtfb-dagger-off","slot":"left-hand","kind":"offDagger","level":35,"stats":{"str":0,"agi":0,"vit":5,"int":0,"dex":0,"luk":4},"bonus":{"def":14,"hp":16}}
] as const;
export const FURNACE_SET = {"name":"เขี้ยวเตาหลอม","legacy":[],"tiers":[{"count":2,"bonus":{"guard":100}},{"count":3,"bonus":{"break":300}},{"count":4,"bonus":{"damage":200}}]} as const;
