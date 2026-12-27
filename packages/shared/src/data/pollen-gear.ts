// G7.128 · Equipment only. Monster sources are pending G6.47.
export const POLLEN_ITEMS = [
  {"id":"pb-sunbell-helm","name":"หมวกเกราะระฆังอรุณ","maxStack":1,"sell":45,"grade":"common","description":"หมวกเกราะระฆังอรุณ · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-petal-longsword","name":"ดาบยาวกลีบอรุณ","maxStack":1,"sell":75,"grade":"common","description":"ดาบยาวกลีบอรุณ · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-sunbell-shield","name":"โล่ระฆังอรุณ","maxStack":1,"sell":60,"grade":"common","description":"โล่ระฆังอรุณ · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-pollen-witch-hat","name":"หมวกเวทบุปผา","maxStack":1,"sell":45,"grade":"common","description":"หมวกเวทบุปผา · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-bloom-staff","name":"คทาดวงเกสร","maxStack":1,"sell":75,"grade":"common","description":"คทาดวงเกสร · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-bloom-tome","name":"สมุดเวทระฆังบุปผา","maxStack":1,"sell":60,"grade":"common","description":"สมุดเวทระฆังบุปผา · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-pollen-hood","name":"ฮู้ดพรานเกสร","maxStack":1,"sell":45,"grade":"common","description":"ฮู้ดพรานเกสร · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-goldwind-bow","name":"ธนูปีกลมทอง","maxStack":1,"sell":75,"grade":"common","description":"ธนูปีกลมทอง · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-goldwind-quiver","name":"ซองลูกธนูปีกทอง","maxStack":1,"sell":60,"grade":"common","description":"ซองลูกธนูปีกทอง · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-meadow-coat","name":"เสื้อผู้เฝ้าทุ่งเกสร","maxStack":1,"sell":65,"grade":"common","description":"เสื้อผู้เฝ้าทุ่งเกสร · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]},
  {"id":"pb-meadow-trousers","name":"กางเกงผู้เฝ้าทุ่งเกสร","maxStack":1,"sell":55,"grade":"common","description":"กางเกงผู้เฝ้าทุ่งเกสร · ผู้เฝ้าทุ่งเกสร Lv.10","pool":"equipment","sources":[]}
] as const;
export const POLLEN_GEAR = [
  {"id":"pb-sunbell-helm","slot":"head","kind":null,"level":10,"stats":{"str":1,"agi":0,"vit":1,"int":0,"dex":0,"luk":0},"bonus":{"def":2}},
  {"id":"pb-petal-longsword","slot":"right-hand","kind":"sword","level":10,"stats":{"str":2,"agi":1,"vit":0,"int":0,"dex":0,"luk":0},"bonus":{"atk":8}},
  {"id":"pb-sunbell-shield","slot":"left-hand","kind":"shield","level":10,"stats":{"str":0,"agi":0,"vit":1,"int":0,"dex":1,"luk":0},"bonus":{"def":6}},
  {"id":"pb-pollen-witch-hat","slot":"head","kind":null,"level":10,"stats":{"str":0,"agi":0,"vit":0,"int":1,"dex":0,"luk":1},"bonus":{"mp":8}},
  {"id":"pb-bloom-staff","slot":"right-hand","kind":"staff","level":10,"stats":{"str":0,"agi":0,"vit":0,"int":2,"dex":0,"luk":1},"bonus":{"matk":7}},
  {"id":"pb-bloom-tome","slot":"left-hand","kind":"spellbook","level":10,"stats":{"str":0,"agi":1,"vit":0,"int":1,"dex":0,"luk":0},"bonus":{"mp":15}},
  {"id":"pb-pollen-hood","slot":"head","kind":null,"level":10,"stats":{"str":0,"agi":1,"vit":0,"int":0,"dex":1,"luk":0},"bonus":{"hp":6}},
  {"id":"pb-goldwind-bow","slot":"right-hand","kind":"bow","level":10,"stats":{"str":0,"agi":1,"vit":0,"int":0,"dex":2,"luk":0},"bonus":{"atk":8}},
  {"id":"pb-goldwind-quiver","slot":"left-hand","kind":"quiver","level":10,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":1,"luk":1},"bonus":{"hp":8}},
  {"id":"pb-meadow-coat","slot":"body","kind":null,"level":10,"stats":{"str":0,"agi":1,"vit":1,"int":0,"dex":0,"luk":0},"bonus":{"def":3,"hp":5}},
  {"id":"pb-meadow-trousers","slot":"legs","kind":null,"level":10,"stats":{"str":0,"agi":1,"vit":0,"int":0,"dex":1,"luk":0},"bonus":{"def":2}}
] as const;
export const POLLEN_SETS = { pollen: { name: "ผู้เฝ้าทุ่งเกสร", legacy: [], tiers: [{"count":2,"bonus":{"hp":8}},{"count":3,"bonus":{"crit":35,"guard":30}}] } } as const;
export const POLLEN_SET_BY_ID = Object.fromEntries(POLLEN_GEAR.map(g=>[g.id,"pollen" as const]));
