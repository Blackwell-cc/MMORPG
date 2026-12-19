// G6.53 • rates in percent are final outcomes (not independent rolls).
export const route=[35,31,26,23,19,21];
export const projectedXp=[1740,1930,2130,2340,2560];
export const resources=[
 // crafting supply, resale, collector, treasure, herb (reused from Hollowwood)
 [['เส้นใยเปลือกแพร์',10,38],['เมล็ดแพร์ลายเขี้ยว',7,14],['ลูกแพร์แฝดสีทอง',22,3],['เขี้ยวแก้วน้ำผึ้ง',125,.3],'hw-starbloom'],
 [['หนังหางปล้อง',10,37],['ถุงหอมผลแพร์',7,14],['หนวดชะมดเงิน',23,3],['ลูกปัดอำพันในรัง',130,.3],'hw-starbloom'],
 [['เกล็ดครีบคลื่น',11,37],['คราบงูลายคลื่น',8,14],['ไข่มุกตาน้ำ',25,3],['เขี้ยวนิลใต้น้ำ',145,.3],'hw-falls-orchid'],
 [['ขนปีกวายุ',11,36],['ปลายเล็บเหยี่ยว',8,14],['ขนหางขลิบเงิน',27,3],['หินลมจากรังผา',155,.3],'hw-falls-orchid'],
 [['ยางสนเพลิง',12,36],['เปลือกลูกสนไหม้',9,14],['เมล็ดสนสีชาด',29,3],['อำพันกักประกายไฟ',170,.3],'hw-starbloom'],
 [['แผ่นเขาสุริยัน',13,35],['ขนแกะสีน้ำผึ้ง',10,14],['เศษเขาวงปีทอง',32,3],['ศิลารับแสงเที่ยง',190,.3],'hw-falls-orchid']
];
export const sets={
 maple:{name:'เมเปิลชาด',legacy:['hw-maple-saber','hw-maple-staff','hw-maple-bow','hw-scarlet-mantle'],
   tiers:[{count:2,bonus:{damage:100}},{count:3,bonus:{crit:75,break:150}}]},
 slate:{name:'เกล็ดศิลา',legacy:['hw-shale-wall','hw-slate-book'],
   tiers:[{count:2,bonus:{hp:18}},{count:3,bonus:{guard:125,break:150}}]}
};
export const shared=['head','body','legs'];
export const roles=['warrior','mage','archer'];
// Source indices refer to the six approved species in levels.json, in order.
const maple=[[1,.187],[4,.275]], slate=[[3,.187],[5,.275]];
const strike={str:4,dex:2,agi:1,atk:16}, magic={int:5,dex:2,matk:15}, bow={dex:6,agi:4,vit:2,atk:16};
export const gear=[
 // key, name, family, slot or kind, level, sell price, stats, sources, recipe material and count
 ['maple-band','ผ้าคาดเมเปิลหยดแพร์','maple','head',15,250,{agi:1,vit:1,luk:1,mp:8},[[0,.68]],[[0,8],[4,2]]],
 ['maple-legs','กางเกงเมเปิลหางปล้อง','maple','legs',15,275,{agi:2,dex:1,hp:8},[[1,.55]],[[1,8],[0,2]]],
 ['ember-blade','ดาบเมเปิลสนไฟ','maple','sword',20,540,strike,maple,[[4,7],[1,3]]],
 ['ember-staff','คทาเมเปิลสนไฟ','maple','staff',20,540,magic,maple,[[4,7],[1,3]]],
 ['ember-bow','ธนูเมเปิลสนไฟ','maple','bow',20,540,bow,maple,[[4,7],[1,3]]],
 ['slate-helm','หมวกเกล็ดศิลาเขาทอง','slate','head',20,350,{vit:2,luk:2,def:3},[[5,.35]],[[5,6],[2,2]]],
 ['slate-vest','เกราะเกล็ดศิลาครีบคลื่น','slate','body',20,465,{vit:3,agi:1,luk:1,def:5},[[2,.42]],[[2,6],[5,2]]],
 ['slate-legs','กางเกงเกล็ดศิลาปีกวายุ','slate','legs',20,375,{vit:2,agi:2,def:3},[[3,.43]],[[3,6],[5,2]]],
 ['tide-wall','โล่เกล็ดศิลาคลื่นคราม','slate','shield',20,455,{str:1,vit:4,def:12},[[2,.42]],[[2,8],[5,3]]],
 ['tide-book','ตำราเกล็ดศิลาคลื่นคราม','slate','spellbook',20,455,{vit:2,dex:2,luk:1,mp:28,def:3},[[2,.42]],[[2,8],[5,3]]],
 ['solar-blade','ดาบเกล็ดศิลาเขาสุริยัน','slate','sword',20,540,{str:4,vit:1,dex:2,atk:16},slate,[[5,8],[3,3]]],
 ['solar-staff','คทาเกล็ดศิลาเขาสุริยัน','slate','staff',20,540,{int:5,vit:1,dex:1,matk:15},slate,[[5,8],[3,3]]],
 ['solar-bow','ธนูเกล็ดศิลาเขาสุริยัน','slate','bow',20,540,{dex:6,agi:3,vit:3,atk:16},slate,[[5,8],[3,3]]],
 ['sun-band','รัดเกล้าเงาตะวัน',null,'head',20,580,{vit:2,luk:2,agi:1,hp:12,mp:10},route.map((_,i)=>[i,.05])]
];
export const rules={
 head:'head',body:'body',legs:'legs',sword:'right-hand',shield:'left-hand',spellbook:'left-hand',staff:'right-hand',bow:'left-hand'
};
export const classes={sword:'warrior',shield:'warrior',staff:'mage',spellbook:'mage',bow:'archer'};
export const grades={common:{probability:.60,options:0},uncommon:{probability:.25,options:1},rare:{probability:.15,options:2}};
export const caps={hp:100,mp:65,crit:400,damage:500,break:650,guard:300};
