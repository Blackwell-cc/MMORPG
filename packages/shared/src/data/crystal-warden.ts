// G6.103 · approved coord/crystal-15-art/catalog.json. Probabilities precede the global G6.109 cap.
export const WARDEN_ITEMS = [
  {"id":"cv-warden-helm","name":"หมวกเกราะสันผลึก","maxStack":1,"sell":300,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · หมวกเกราะสันผลึก","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-sword","name":"ดาบยาวผ่าแกนแร่","maxStack":1,"sell":400,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · ดาบยาวผ่าแกนแร่","pool":"equipment","sources":["เมล็ดอำพันตื่น"]},
  {"id":"cv-warden-shield","name":"โล่ผนึกจีโอด","maxStack":1,"sell":340,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · โล่ผนึกจีโอด","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-hat","name":"หมวกเวทพวงปริซึม","maxStack":1,"sell":300,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · หมวกเวทพวงปริซึม","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-staff","name":"คทาจันทร์โอบแกน","maxStack":1,"sell":400,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · คทาจันทร์โอบแกน","pool":"equipment","sources":["เมล็ดอำพันตื่น"]},
  {"id":"cv-warden-book","name":"ตำรารอยแยก","maxStack":1,"sell":340,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · ตำรารอยแยก","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-hood","name":"ฮู้ดพรานเงาแร่","maxStack":1,"sell":300,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · ฮู้ดพรานเงาแร่","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-bow","name":"ธนูเขี้ยวอเมทิสต์","maxStack":1,"sell":400,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · ธนูเขี้ยวอเมทิสต์","pool":"equipment","sources":["เมล็ดอำพันตื่น"]},
  {"id":"cv-warden-quiver","name":"ซองลูกธนูขนผลึก","maxStack":1,"sell":340,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · ซองลูกธนูขนผลึก","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]},
  {"id":"cv-warden-coat","name":"เกราะอกผู้พิทักษ์แกนผลึก","maxStack":1,"sell":375,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · เกราะอกผู้พิทักษ์แกนผลึก","pool":"equipment","sources":["เมล็ดอำพันตื่น"]},
  {"id":"cv-warden-legs","name":"กางเกงสนับแกนผลึก","maxStack":1,"sell":275,"grade":"common","description":"ผู้พิทักษ์แกนผลึก Lv.15 · กางเกงสนับแกนผลึก","pool":"equipment","sources":["ภูตโคมเหมือง","ตุ่นหน้าผลึก"]}
] as const;
export const WARDEN_GEAR = [
  {"id":"cv-warden-helm","slot":"head","kind":null,"level":15,"stats":{"str":1,"agi":0,"vit":2,"int":0,"dex":0,"luk":0},"bonus":{"def":2}},
  {"id":"cv-warden-sword","slot":"right-hand","kind":"sword","level":15,"stats":{"str":3,"agi":0,"vit":1,"int":0,"dex":1,"luk":0},"bonus":{"atk":12}},
  {"id":"cv-warden-shield","slot":"left-hand","kind":"shield","level":15,"stats":{"str":1,"agi":0,"vit":2,"int":0,"dex":1,"luk":0},"bonus":{"def":8}},
  {"id":"cv-warden-hat","slot":"head","kind":null,"level":15,"stats":{"str":0,"agi":0,"vit":0,"int":2,"dex":1,"luk":0},"bonus":{"mp":10}},
  {"id":"cv-warden-staff","slot":"right-hand","kind":"staff","level":15,"stats":{"str":0,"agi":0,"vit":0,"int":4,"dex":1,"luk":0},"bonus":{"matk":11}},
  {"id":"cv-warden-book","slot":"left-hand","kind":"spellbook","level":15,"stats":{"str":0,"agi":0,"vit":2,"int":1,"dex":1,"luk":0},"bonus":{"mp":21,"def":1}},
  {"id":"cv-warden-hood","slot":"head","kind":null,"level":15,"stats":{"str":0,"agi":1,"vit":0,"int":0,"dex":2,"luk":0},"bonus":{"hp":8}},
  {"id":"cv-warden-bow","slot":"right-hand","kind":"bow","level":15,"stats":{"str":0,"agi":3,"vit":2,"int":0,"dex":4,"luk":0},"bonus":{"atk":12}},
  {"id":"cv-warden-quiver","slot":"left-hand","kind":"quiver","level":15,"stats":{"str":0,"agi":0,"vit":0,"int":0,"dex":0,"luk":0},"bonus":{"hp":14,"def":1}},
  {"id":"cv-warden-coat","slot":"body","kind":null,"level":15,"stats":{"str":0,"agi":0,"vit":2,"int":0,"dex":1,"luk":1},"bonus":{"def":1}},
  {"id":"cv-warden-legs","slot":"legs","kind":null,"level":15,"stats":{"str":0,"agi":1,"vit":1,"int":0,"dex":1,"luk":0},"bonus":{"def":1}}
] as const;
export const WARDEN_SET = {name:"ผู้พิทักษ์แกนผลึก",legacy:[],tiers:[{"count":2,"bonus":{"hp":10,"mp":8}},{"count":3,"bonus":{"break":225}}]} as const;
export const WARDEN_DROPS: Readonly<Record<string, readonly (readonly [string,number])[]>> = {
  "ภูตโคมเหมือง": [
    ["cv-warden-helm", 0.0035],
    ["cv-warden-shield", 0.005],
    ["cv-warden-hat", 0.0035],
    ["cv-warden-book", 0.005],
    ["cv-warden-hood", 0.0035],
    ["cv-warden-quiver", 0.005],
    ["cv-warden-legs", 0.0048],
  ],
  "ตุ่นหน้าผลึก": [
    ["cv-warden-helm", 0.0035],
    ["cv-warden-shield", 0.005],
    ["cv-warden-hat", 0.0035],
    ["cv-warden-book", 0.005],
    ["cv-warden-hood", 0.0035],
    ["cv-warden-quiver", 0.005],
    ["cv-warden-legs", 0.0048],
  ],
  "เมล็ดอำพันตื่น": [
    ["cv-warden-sword", 0.0016],
    ["cv-warden-staff", 0.0016],
    ["cv-warden-bow", 0.0016],
    ["cv-warden-coat", 0.003],
  ],
};
