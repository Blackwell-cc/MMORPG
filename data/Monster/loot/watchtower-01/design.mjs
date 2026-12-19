// Rates are final probabilities. One draw per eligible kill, no extra roll for a relic.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,v)=>writeFileSync(new URL(f,import.meta.url),JSON.stringify(v,null,2)+'\n');
const {species,proposedExpToNext}=read('../../watchtower-v1/levels.json');
const prior=read('../forest-stairs-01/catalog.json');
const route=species.map(()=>0), stages=[];
let carry=0;
for(const [level,need] of Object.entries(proposedExpToNext)){
 const pool=species.map(s=>s.levels.find(l=>l.level===+level)?.exp??0);
 const ids=pool.flatMap((n,i)=>n?[i]:[]);
 assert.ok(ids.length);
 let n=0;
 while(carry<need){
  const i=ids[n++%ids.length];carry+=pool[i];route[i]++;
 }
 carry-=need;stages.push({from:+level,need,kills:n,carry});
}
const grades=prior.grades,caps=prior.caps;
const sets={pennant:{name:'ยามปีกชาด',legacy:[],tiers:[
 {count:2,bonus:{break:200}},{count:3,bonus:{damage:125,guard:75}}]}};
const items={},recipes=[];
const add=i=>{assert.ok(!items[i.id]);items[i.id]=i};
const resources=[
 ['คมเคียวดอกขาว','กลีบดอกขาว','ดอกลวงตา','อำพันดอกขาว',11,9,28,155],
 ['เกล็ดหินชุ่มน้ำ','ตะไคร่ชุ่มบ่อ','หยดน้ำกลั่นใส','ไข่มุกก้นบ่อ',12,9,30,165],
 ['เยื่อปีกธงชาด','เศษธงชายรุ่ย','เขี้ยวค้างคาวคู่','ทับทิมปีกคู่',12,10,30,170],
 ['กระเบื้องเกราะโค้ง','เศษดินเผา','เชิงชายลายเมฆ','ตราทองแดงหอคอย',13,10,32,180],
 ['เชือกฟางถักแน่น','มัดฟางแห้ง','รวงข้าวแฝด','ดาวฟางนำโชค',13,11,34,190],
 ['เขี้ยวหมูเพลิง','ขนแผงแดง','ใบเมเปิลคุไฟ','หัวใจถ่านเพลิง',14,12,36,210]
];
const pools=['material','trade','collectible','treasure'];
const rid=(i,j)=>'wt-'+species[i].key+'-'+pools[j];
for(const [i,v] of resources.entries())for(const [j,pool] of pools.entries()){
 add({id:rid(i,j),name:v[j],pool,sellPrice:v[4+j],maxStack:99,icon:j*6+i,sheet:'mat'});
}
for(const id of ['hw-starbloom','hw-falls-orchid'])add({...prior.items[id],sheet:'herb'});
const gear=[
 ['crest','หมวกปีกธงชาด','head','all',{agi:2,vit:2,luk:1,def:4},450,[[2,8],[3,3]],345,'ปีกคู่บนสันหมวกเลียนแบบค้างคาวที่เกาะชายธง'],
 ['coat','เกราะกระเบื้องยาม','body','all',{vit:4,agi:1,luk:1,def:7},580,[[3,11],[4,4]],445,'กระเบื้องจากหลังตัวตุ่นซ้อนกันเป็นเกราะบ่า'],
 ['legs','กางเกงลาดตระเวนรวงทอง','legs','all',{agi:3,vit:2,dex:1,def:4},475,[[4,8],[3,3]],360,'เชือกฟางถักเป็นแถบรวงข้าวและยึดแผ่นกันเข่า'],
 ['saber','ดาบเขี้ยวเคียวขาว','sword','warrior',{str:6,dex:2,vit:1,atk:20},690,[[0,4],[5,11]],580,'ช่างยามแต่งเขี้ยวหมูป่าให้โค้งคมตามเคียวตั๊กแตน'],
 ['staff','คทาโคมเฝ้าบ่อ','staff','mage',{int:7,dex:2,matk:21},690,[[1,6],[5,11]],580,'เกล็ดชุ่มน้ำกรุโคมให้เย็น เขี้ยวหมูเพลิงค้ำไส้ไฟ'],
 ['bow','ธนูปีกเขี้ยวเพลิง','bow','archer',{dex:8,agi:4,vit:3,atk:20},690,[[2,6],[5,11]],580,'ปีกธงขึงระหว่างปลายเขี้ยว ด้ามพันผ้าประจำหน่วย'],
 ['wall','โล่กระเบื้องหอคอย','shield','warrior',{vit:4,dex:1,str:1,def:15},575,[[3,8],[1,3]],465,'ผิวโล่รับแรงด้วยแผ่นดินเผา มีช่องไฟรูปหอคอย'],
 ['book','ตำราตาน้ำพิทักษ์','spellbook','mage',{vit:3,dex:2,luk:1,mp:30,def:3,matk:4},575,[[1,8],[3,3]],465,'ตำราของยามเฝ้ารางน้ำ ปกฝังผลึกสีน้ำจากบ่อ'],
 ['diadem','รัดเกล้าผู้ส่งสัญญาณ','head','all',{vit:2,agi:1,luk:2,hp:16,mp:12},850,null,0,'รางวัลผู้จุดโคมเตือนภัย ใช้แทนหมวกในเซ็ต แลก DEF กับ HP และ MP']
];
for(const [icon,[key,name,kind,cls,stats,sellPrice,parts,fee,description]] of gear.entries()){
 const id='wt-'+key,role=cls==='all'?'armor':['shield','spellbook'].includes(kind)?'secondary':'primary';
 const slot=cls==='all'?kind:kind==='sword'||kind==='staff'?'right-hand':'left-hand';
 add({id,name,family:'pennant',slot,kind,classes:cls==='all'?'all':[cls],minLevel:25,stats,sellPrice,maxStack:1,pool:parts?'equipment':'mapRare',icon,sheet:'gear',role,description});
 if(parts)recipes.push({output:id,quantity:1,grade:'common',options:[],ingredients:parts.map(([i,qty])=>({id:rid(i,0),qty})),fee});
}
add({id:'wt-bell',name:'ระฆังยามสุดท้าย',pool:'mapRare',sellPrice:1650,maxStack:99,icon:9,sheet:'gear',description:'ระฆังที่เคยดังเมื่อเปลี่ยนเวรบนหอคอย เป็นของสะสมสำหรับขาย ไม่มีค่าสู้'});
// unit = 0.001 percentage point. Common paths and gear are one mutually exclusive table.
const equipment=[
 {saber:560},
 {staff:380,book:350},
 {bow:406,crest:650},
 {wall:350,coat:625},
 {legs:630},
 {saber:300,staff:300,bow:300}
];
const tables=species.map((s,i)=>{
 const rows=[];
 function put(itemTypeId,units){
  const {pool}=items[itemTypeId];rows.push({itemTypeId,pool,units,winnerChance:units/100000,min:1,max:1});
 }
 put('wt-bell',10);put('wt-diadem',50);
 for(const [k,n] of Object.entries(equipment[i]))put('wt-'+k,n);
 for(const [j,n] of [38000,14000,3000,300].entries())put(rid(i,j),n);
 put([1,2,3].includes(i)?'hw-falls-orchid':'hw-starbloom',30000);
 const remaining=100000-rows.reduce((a,b)=>a+b.units,0);
 return {key:s.key,name:s.name,kills:route[i],levels:s.levels.map(l=>l.level),rows,none:remaining/100000};
});
const affixes={
 weights:{primary:{damage:35,crit:30,break:25,mp:10},secondary:{hp:35,guard:35,break:20,mp:10},head:{mp:30,hp:30,crit:25,damage:15},body:{hp:40,guard:30,mp:20,damage:10},legs:{hp:30,crit:30,guard:20,mp:20}},
 tiers:[65,30,5],values:{hp:[4,6,8],mp:[3,4,5],damage:[35,55,75],crit:[25,40,55],break:[60,90,120],guard:[20,30,40]},
 levelMultiplier:1.5,unique:true
};
save('catalog.json',{affixes,mapId:'watchtower-01',status:'approved',betaEnabled:true,policy:prior.policy,unitDenominator:100000,grades,caps,items,legacy:{},sets,tables,recipes,stages});
