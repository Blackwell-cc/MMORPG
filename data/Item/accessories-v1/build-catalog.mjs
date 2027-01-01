// Authoring tool (not imported by the game). Run with Node 24 from a complete checkout.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/') : new URL('../../../', import.meta.url);
const load = path => import(new URL(`packages/shared/src/${path}`, root));
const { SETS, KNIFE_SETS, FIELD_GEAR, FOREST_ITEMS } = await load('data/field-catalog.ts');
const { FIELD_BOSSES } = await load('data/field-bosses.ts');
const { MONSTER_TYPES, FIELD_MONSTER_TYPE_IDS } = await load('data/slime.ts');
const forest = await load('data/forest-monsters.ts');
const { fieldDrops } = await load('rules/assassin-drops.ts');
const { pickOdds } = await load('rules/combat.ts');

// All map keys are from MAP_LAYOUTS; the town is intentionally outside the hunting catalogue.
const maps = {
  'meadow-01': 'ทุ่งใบอ่อน', 'hollowwood-01': 'ป่าโพรงไม้', 'crystal-cavern-01': 'ถ้ำผลึก',
  'forest-stairs-01': 'บันไดป่า', 'watchtower-01': 'หอคอย', 'caravan-camp-01': 'ค่ายกระโจม',
  'windmill-bluff-01': 'กังหันกลางผา', 'amber-root-01': 'ป่ารากอำพัน', 'pollen-bells-01': 'ทุ่งกระดิ่งเกสร',
  'wind-rise-01': 'เนินรวงลม', 'bell-pines-01': 'หุบสนระฆังเก่า', 'plum-ridge-01': 'เนินเหมยชายสน',
  'moon-mirror-01': 'แอ่งจันทร์สะท้อน', 'thunder-plateau-01': 'ที่ราบอัสนีบาต', 'sun-ruins-01': 'ซากนครสุริยศิลา',
  'wildwood-01': 'ป่าพฤกษาบรรพกาล', 'embercliff-flats-01': 'ลานผาอัคนี', 'ironwhorl-quarry-01': 'เหมืองเกลียวเหล็ก',
  'spirit-wreck-01': 'สุสานเรือวิญญาณ', 'frostglass-basin-01': 'แอ่งเกลือเหมันต์', 'shadowveil-pavilion-01': 'ศาลาม่านเงา',
  'winterstorm-pass-01': 'ช่องผาพายุเหมันต์', 'whitecrown-glacier-01': 'ธารน้ำแข็งมงกุฎขาว', 'jadecrag-valley-01': 'หุบเขาศิลาหยก',
  'cloudwing-ridge-01': 'สันเขาวิหคเมฆา', 'dawnsteam-gorge-01': 'หุบผาธารอรุณ',
};
const grades = [
  { id:'common', label:'ขาว', weight:59, options:0 },
  { id:'uncommon', label:'เขียว', weight:25, options:1 },
  { id:'rare', label:'ฟ้า', weight:11, options:2 },
  { id:'epic', label:'ม่วง', weight:3, options:3 },
  { id:'legendary', label:'ส้ม', weight:2, options:3, unique:true },
];
// Option IDs use the existing shared six-option vocabulary, with percentages stored in basis points.
const optionWeights = {
  ring: { damage:25, crit:25, break:20, hp:15, mp:10, guard:5 },
  necklace: { hp:30, mp:25, guard:20, damage:10, break:10, crit:5 },
  earring: { crit:30, damage:20, mp:20, break:15, hp:10, guard:5 },
  bracelet: { break:30, guard:25, hp:20, damage:10, mp:10, crit:5 },
};

// id, Thai name, map, type, equip Lv, set, six-stat budget, HP, MP, orange bonus, lore, art sheet/cell
const designs = [
  ['acc-maple-fang','สร้อยเขี้ยวเมเปิลชาด','hollowwood-01','necklace',15,'maple',{str:2,int:2,dex:1},35,20,{name:'เขี้ยวใบชาด',damage:45},'เชือกหนังชาดถักรอบเขี้ยวแก้วที่มีใบเมเปิลสีทองอยู่ข้างใน','maple',0],
  ['acc-crystal-prism','ต่างหูปริซึมธาร','crystal-cavern-01','earring',10,'crystal',{agi:1,int:1,luk:2},30,20,{name:'แสงปริซึม',mp:6},'ผลึกน้ำสีฟ้าเจียระไนเป็นสามเหลี่ยมและหยดน้ำใต้ขอบเงินทอง','atlas-01',0],
  ['acc-warden-core','แหวนแกนผลึกม่วง','crystal-cavern-01','ring',15,'warden',{vit:3,luk:2},38,22,{name:'แกนจีโอด',guard:35},'อเมทิสต์แกนถ้ำโอบด้วยโลหะสีเงินสลักแท่นผลึก','atlas-01',1],
  ['acc-stairs-tree-ring','กำไลวงปีสนไฟ','forest-stairs-01','bracelet',20,null,{vit:3,agi:2,dex:1},45,25,{name:'วงปีสนไฟ',break:80},'รากสนไฟบิดเป็นวงประดับแก่นไม้สีอำพันลายวงปี','atlas-01',2],
  ['acc-tower-wing','ต่างหูตราปีกชาด','watchtower-01','earring',25,null,{agi:3,dex:2,luk:2},50,30,{name:'ตรายามปีกชาด',crit:50},'ตราหอคอยสีทองบนแผงขนนกเคลือบชาด','atlas-01',3],
  ['acc-caravan-wheel','สร้อยตราล้อทอง','caravan-camp-01','necklace',30,'caravan',{vit:3,int:2,luk:3},60,35,{name:'ล้อทองคุ้มภัย',hp:12},'เหรียญล้อเกวียนทองแดงของขบวนล้อทองห้อยด้วยหนังและข้อต่อโลหะ','atlas-01',4],
  ['acc-mill-wheat','ต่างหูรวงทอง','windmill-bluff-01','earring',35,null,{agi:4,dex:3,luk:2},65,40,{name:'รวงทองรับลม',crit:55},'ใบกังหันกลีบทองกับรวงข้าวเล็กที่แกว่งตามลม','atlas-02',0],
  ['acc-amber-root','กำไลรากแก้วอำพัน','amber-root-01','bracelet',40,'amber',{vit:5,agi:3,int:2},75,45,{name:'รากแก้วคุ้มชีพ',hp:16},'รากแก้วบิดรอบเปลือกเบิร์ชขาวและแกนอำพัน','atlas-02',1],
  ['acc-pollen-bell','สร้อยเกสรระฆัง','pollen-bells-01','necklace',40,null,{vit:3,int:4,luk:3},72,48,{name:'เกสรฟื้นมานา',mp:12},'ดอกระฆังทองและใบลานสีเขียวรวมเป็นจี้เกสร','atlas-02',2],
  ['acc-wind-compass','กำไลเข็มทิศวายุ','wind-rise-01','bracelet',40,'windward',{agi:5,dex:3,luk:2},70,42,{name:'เข็มทิศลม',crit:65},'เข็มทิศทองเขียวโอบด้วยลายคลื่นลมและแนวเขาแกะ','atlas-02',3],
  ['acc-pine-bell','ต่างหูระฆังสน','bell-pines-01','earring',40,null,{vit:4,agi:2,luk:4},72,43,{name:'เสียงสนพิทักษ์',guard:45},'กระเปาะระฆังสำริดเก่าคู่กับเกล็ดสนสีเขียวเข้ม','atlas-02',4],
  ['acc-plum-stone','ต่างหูเหมยศิลา','plum-ridge-01','earring',45,'plum',{str:3,dex:4,luk:4},80,48,{name:'กลีบเหมยศิลา',crit:70},'กลีบดอกเหมยชมพูบนขอบเงินห้อยผลึกสีชมพูอ่อน','atlas-03',0],
  ['acc-eclipse-moon','สร้อยจันทร์คราส','moon-mirror-01','necklace',45,'eclipse',{int:4,vit:4,luk:3},85,50,{name:'จันทร์คราสสงบ',guard:50},'เสี้ยวจันทร์เงินล้อมแก้วคราสสีน้ำเงินม่วงและตราดาว','atlas-03',1],
  ['acc-storm-seal','แหวนตราผนึกอัสนี','thunder-plateau-01','ring',45,'stormseal',{str:4,int:4,dex:3},80,50,{name:'อัสนีผนึก',break:120},'ตราสายฟ้าทองบนอัญมณีสีครามเชื่อมเส้นทองและม่วง','atlas-03',2],
  ['acc-sun-stone','แหวนสุริยศิลา','sun-ruins-01','ring',45,null,{str:4,int:4,luk:3},80,48,{name:'สุริยศิลาร้อนแรง',damage:75},'แผ่นอาทิตย์ทองเก่าล้อมแกนสุริยศิลาส้ม','atlas-03',3],
  ['acc-wildwood-heart','สร้อยชีพพฤกษา','wildwood-01','necklace',55,null,{vit:6,int:4,luk:4},95,60,{name:'ชีพแห่งพฤกษา',hp:22},'เถาไม้โบราณกอดเมล็ดอัญมณีเขียวรูปหัวใจ','atlas-03',4],
  ['acc-ember-core','กำไลแก่นอัคนี','embercliff-flats-01','bracelet',50,null,{str:5,int:4,vit:3},88,52,{name:'แก่นอัคนี',damage:85},'หินภูเขาไฟแตกแนวแมกมากับโครงทองและแกนไฟ','atlas-04',0],
  ['acc-iron-spiral','กำไลเกลียวเหล็ก','ironwhorl-quarry-01','bracelet',40,'coilguard',{vit:5,str:3,dex:2},75,42,{name:'เหล็กกลึง',break:110},'ข้อต่อเหล็กเกลียวชุบแข็ง หมุดทองแดงและเฟืองทรงกลม','atlas-04',1],
  ['acc-spirit-anchor','สร้อยสมอวิญญาณ','spirit-wreck-01','necklace',45,'spiritguide',{int:5,vit:3,luk:3},82,52,{name:'สมอวิญญาณ',mp:15},'สมอเรือจมผูกเชือกและไข่มุกวิญญาณสีฟ้าเขียว','atlas-04',2],
  ['acc-frost-salt','ต่างหูผลึกเกลือหนาว','frostglass-basin-01','earring',45,null,{vit:4,agi:3,dex:4},82,48,{name:'ผลึกเกลือคุ้มกาย',guard:55},'ผลึกเกลือน้ำแข็งสีฟ้าขาวกับเกล็ดหิมะขอบเงิน','atlas-04',3],
  ['acc-shadow-veil','กำไลม่านเงา','shadowveil-pavilion-01','bracelet',50,null,{agi:5,dex:3,luk:4},85,52,{name:'ม่านเงา',crit:80},'ผ้าสีม่วงดำซ้อนชั้นกับโลหะลายม่านและอัญมณีเงา','atlas-04',4],
  ['acc-winter-vortex','แหวนวังวนเหมันต์','winterstorm-pass-01','ring',60,null,{str:5,int:5,luk:5},100,65,{name:'วังวนเหมันต์',break:145},'เกลียวเงินฟ้าและผลึกน้ำแข็งบิดรอบแกนพายุ','atlas-05',0],
  ['acc-whitecrown','สร้อยมงกุฎหิมะ','whitecrown-glacier-01','necklace',65,null,{vit:7,int:5,luk:4},110,68,{name:'มงกุฎแห่งหิมะ',guard:65},'มงกุฎน้ำแข็งสีเงินขาวล้อมไพลินเย็น','atlas-05',1],
  ['acc-jade-sky','แหวนหยกเวหา','jadecrag-valley-01','ring',45,null,{vit:4,dex:3,luk:4},85,50,{name:'หยกเวหา',guard:50},'หยกเข้มสลักขอบเมฆทองจากหุบเขาศิลาหยก','atlas-05',2],
  ['acc-cloudwing','ต่างหูขนเมฆา','cloudwing-ridge-01','earring',75,null,{agi:7,dex:6,luk:5},120,75,{name:'วิหคเหนือเมฆ',crit:95},'ขนนกเมฆาสีเงินฟ้าขลิบทองประดับมุกเล็ก','atlas-05',3],
  ['acc-dawnstream','กำไลธารอรุณ','dawnsteam-gorge-01','bracelet',70,null,{vit:6,int:6,agi:5},115,75,{name:'ธารอรุณ',mp:18},'แถบโลหะสีโรสโกลด์และเกลียวธารน้ำฟ้าล้อมแกนแสงอรุณ','atlas-05',4],
];

const profiles = {
  'meadow-01': FIELD_MONSTER_TYPE_IDS.map(id => MONSTER_TYPES[id]),
  'hollowwood-01': forest.FOREST_TYPES, 'forest-stairs-01': forest.STAIRS_TYPES,
  'watchtower-01': forest.TOWER_TYPES, 'caravan-camp-01': forest.CAMP_TYPES,
  'windmill-bluff-01': forest.MILL_TYPES, 'amber-root-01': forest.AMBER_TYPES,
  'crystal-cavern-01': (await load('data/crystal-monsters.generated.ts')).CRYSTAL_TYPES,
  'pollen-bells-01': (await load('data/pollen-monsters.generated.ts')).POLLEN_TYPES,
  'wind-rise-01': (await load('data/windward-monsters.ts')).WIND_TYPES,
  'bell-pines-01': (await load('data/pine-monsters.ts')).PINE_TYPES,
  'plum-ridge-01': (await load('data/plum-ridge-monsters.ts')).PLUM_TYPES,
};
const ringTypes = (await load('data/moon-storm.ts')).RING_TYPES;
profiles['moon-mirror-01'] = ringTypes.filter(t => t.codexKey.startsWith('mm-'));
profiles['thunder-plateau-01'] = ringTypes.filter(t => t.codexKey.startsWith('tp-'));
profiles['ironwhorl-quarry-01'] = ringTypes.filter(t => t.codexKey.startsWith('iq-'));
profiles['spirit-wreck-01'] = ringTypes.filter(t => t.codexKey.startsWith('sw-'));

function dropRates(ppm) {
  return Object.fromEntries(grades.map(g => [g.id, ppm * g.weight / 100]));
}
function source(map, boss) {
  if (boss) return { kind:'boss-reward', typeIds:[boss.type.typeId], monsterNames:[boss.type.name], openAtBuild:boss.open };
  const types = profiles[map];
  return { kind:'field-map-local', typeIds:types?.map(t=>t.typeId) ?? [], monsterNames:[...new Set(types?.map(t=>t.name) ?? [])], ready:!!types };
}
function cleanStats(stats) {
  return Object.fromEntries(Object.entries(stats).filter(([,n]) => n !== 0));
}
const items = designs.map(([id,name,mapId,category,level,setId,stats,hp,mp,orangeEffect,description,sheet,cell]) => ({
  id,name,mapId,category,level,setId,slot:'accessory-1',allClasses:true,stats,baseBonus:{hp,mp},orangeEffect,description,
  icon:`${id}.png`,sourceArt:{sheet,cell},dropPpm:100,gradeDropPpm:dropRates(100),source:source(mapId),pool:'mapRare',
  stage:profiles[mapId] ? 'new' : 'future-map',
  ...(mapId==='pollen-bells-01' ? {releaseGate:'G6.168: level 40 is for approved future 35–44 progression; current local monsters are 8–12'} : {}),
  ...(!profiles[mapId] ? {releaseGate:'Wait for the actual local monster roster; target equip level is provisional.',futureSetDecision:true} : {}),
}));

const old = [
  ['oakheart-sovereign-ring','meadow-01','ring','oakheart',{name:'หยาดราชัน',hp:10},'packages/client/public/art/oakheart/oakheart-sovereign-ring.png',{break:300}],
  ['guardian-pendant','hollowwood-01','necklace','guardian',{name:'เนตรพิทักษ์',guard:40},'packages/client/public/art/guardian/guardian-pendant.png',{crit:150}],
  ['fsq-ring','forest-stairs-01','ring','sunscythe',{name:'สุริยคราส',damage:50},'packages/client/public/art/queen-loot/fsq-ring.png',{breakWindowPct:5}],
  ['wtfb-ring','watchtower-01','ring','furnace',{name:'แก่นเพลิงราชัน',break:100},'previews/watchtower-loot/icons/ring.png',{breakWindowPct:6}],
];
for (const [id,mapId,category,setId,orangeEffect,existingArt,existingEffect] of old) {
  const gear = FIELD_GEAR.find(g=>g.id===id), def = FOREST_ITEMS.find(i=>i.id===id);
  const boss = FIELD_BOSSES.find(b=>b.loot.some(r=>r.id===id));
  const dropPpm = Math.round(boss.loot.find(r=>r.id===id).chancePct * 10000);
  items.push({id,name:def.name,mapId,category,level:gear.level,setId,slot:'accessory-1',allClasses:true,stats:cleanStats(gear.stats),baseBonus:gear.bonus,
    orangeEffect,existingEffect,description:def.description,icon:`${id}.png`,existingArt,dropPpm,gradeDropPpm:dropRates(dropPpm),source:source(mapId,boss),pool:'boss-reward',stage:'existing',sell:def.sell});
}
items.push({id:'ring.amber',name:'แหวนอำพัน',mapId:'meadow-01',category:'ring',level:5,setId:null,slot:'accessory-1',allClasses:true,
  stats:{vit:2,luk:2},baseBonus:{hp:25,mp:15},orangeEffect:{name:'อำพันชีพจร',hp:8},description:'วงแหวนอำพันของทุ่งใบอ่อน',icon:'ring.amber.png',
  existingArt:'art/final/items-v93/png/amber.png',dropPpm:500,gradeDropPpm:dropRates(500),source:source('meadow-01'),pool:'mapRare',stage:'existing',sell:150});
items.sort((a,b)=>Object.keys(maps).indexOf(a.mapId)-Object.keys(maps).indexOf(b.mapId) || Number(a.pool==='boss-reward')-Number(b.pool==='boss-reward'));

const fifth = {
  maple:{damage:50}, caravan:{hp:12,mp:5}, amber:{mp:8,guard:50}, crystal:{mp:5},
  windward:{crit:50}, eclipse:{mp:8,guard:40}, stormseal:{break:50}, plum:{hp:15}, warden:{guard:50}, coilguard:{break:50}, spiritguide:{mp:8},
};
const setPlan = Object.entries(SETS).map(([id,set]) => {
  const accessory = items.find(i=>i.setId===id);
  const tiers = set.tiers.map(t=>({count:t.count+1,bonus:t.bonus}));
  if (fifth[id]) tiers.push({count:5,bonus:fifth[id]});
  return {id,name:set.name,accessoryId:accessory?.id ?? null,tiers, ...(id in KNIFE_SETS ? {releaseGate:'Needs a matching head before migrating from existing 2/3 rules.'}: {})};
});

// Reserve raw winner probability from the existing no-drop space and, outside meadow, retired amber drops.
// Do not edit the source tables: the runtime team will make map-local exclusive rows and retain all other winner odds.
const allocations = [];
for (const [mapId,types] of Object.entries(profiles)) {
  const newRows = items.filter(i=>i.mapId===mapId && i.stage==='new');
  for (const type of types) {
    const rows = [...pickOdds(fieldDrops(mapId,type))];
    const retired = rows.filter(([r])=>mapId!=='meadow-01' && r.itemTypeId==='ring.amber').reduce((s,[,v])=>s+v,0);
    const before = 1-rows.reduce((s,[,v])=>s+v,0);
    const added = newRows.reduce((s,i)=>s+i.dropPpm/1e6,0);
    if(before+retired-added < -1e-9) throw Error(`Insufficient drop budget ${mapId}/${type.typeId}`);
    allocations.push({mapId,typeId:type.typeId,retireAmberPpm:Math.round(retired*1e6),add:newRows.map(i=>({id:i.id,ppm:i.dropPpm})),
      rawNoDropBeforePpm:Math.round(before*1e6),rawNoDropAfterPpm:Math.round((before+retired-added)*1e6)});
  }
}
const catalog = {version:3, basis:'42c169976 + Spirit Wreck 78a63a59a', unit:'drop probabilities are in integer parts per million per eligible kill/reward; option percentages are basis points',
  maps,grades,optionWeights,optionValueRollWeights:[65,30,5],optionValues:{hp:[4,6,8],mp:[3,4,5],damage:[35,55,75],crit:[25,40,55],break:[60,90,120],guard:[20,30,40]},
  optionLevelFactors:[{min:1,max:9,factor:1},{min:10,max:14,factor:1.25},{min:15,max:39,factor:1.5},{min:40,max:100,factor:2}],
  items,setPlan,allocations,
};
if(Object.keys(maps).length!==26 || items.length!==31 || setPlan.length!==26) throw Error('Catalogue sizes changed');
if(new Set(items.map(i=>i.id)).size!==items.length) throw Error('Duplicate accessory IDs');
for(const id of Object.keys(maps)) if(![1,2].includes(items.filter(i=>i.mapId===id).length)) throw Error(`Map count: ${id}`);
for(const i of items) if(Object.values(i.gradeDropPpm).reduce((a,b)=>a+b,0)!==i.dropPpm) throw Error(`Rate sum: ${i.id}`);
for(const i of items.filter(i=>i.stage!=='existing')) if(FIELD_GEAR.some(d=>d.id===i.id)||FOREST_ITEMS.some(d=>d.id===i.id)) throw Error(`Existing ID collision: ${i.id}`);
writeFileSync(new URL('catalog.json',import.meta.url),JSON.stringify(catalog,null,2)+'\n');
console.log(`${items.length} items; ${Object.keys(maps).length} maps; ${setPlan.length} set families; ${allocations.length} verified monster profiles`);
