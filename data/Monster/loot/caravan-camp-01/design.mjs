// Rates are final probabilities. One draw per eligible kill, no extra roll for a relic.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,v)=>writeFileSync(new URL(f,import.meta.url),JSON.stringify(v,null,2)+'\n');
const {species,proposedExpToNext}=read('../../caravan-camp-v1/levels.json');
const prior=read('../watchtower-01/catalog.json');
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
const sets={caravan:{name:'ขบวนล้อทอง',legacy:[],tiers:[
 {count:2,bonus:{hp:15,mp:10}},{count:3,bonus:{damage:150,break:150}}]}};
const items={},recipes=[];
const add=i=>{assert.ok(!items[i.id]);items[i.id]=i};
const resources=[
 ['ด้ายป่านถุงข้าว','ถุงข้าวก้นรั่ว','ผ้าผูกคอหนูฉก','รวงข้าวทองคำ',13,11,34,190],
 ['หยดน้ำวน','กระบวยเคลือบแตก','ไข่มุกฟองคลื่น','ไพลินก้นราง',14,11,36,200],
 ['กลีบเลื่อยชาด','ผงเกสรเหลือง','เขี้ยวบุปผา','บุปผาน้ำผึ้งอำพัน',14,12,38,205],
 ['ถ่านตีเหล็ก','หูหม้อเขม่า','ฝาหม้อทองแดง','แก่นถ่านคุ',15,12,40,215],
 ['ซี่ล้อไม้ลม','ตะปูเกวียนสนิม','ริ้วผ้ากระโจม','ดุมล้อมรกต',16,13,42,230],
 ['เขาหินผาแดง','ปอยขนกระทิง','แอกไม้หัก','แจสเปอร์สายทอง',17,14,45,250]
];
const pools=['material','trade','collectible','treasure'];
const rid=(i,j)=>'cc-'+species[i].key+'-'+pools[j];
for(const [i,v] of resources.entries())for(const [j,pool] of pools.entries()){
 add({id:rid(i,j),name:v[j],pool,sellPrice:v[4+j],maxStack:99,icon:j*6+i,sheet:'mat'});
}
for(const id of ['hw-starbloom','hw-falls-orchid'])add({...prior.items[id],sheet:'herb'});
const gear=[
 ['crest','ผ้าคาดหัวล้อทอง','head','all',{agi:3,vit:2,luk:1,def:5},560,[[0,7],[4,4]],425,'ชาวค่ายทอด้ายจากถุงเสบียงแล้วกลัดตราล้อทองไว้เหนือคิ้ว'],
 ['coat','เกราะบ่าผาแดง','body','all',{vit:5,agi:1,luk:1,def:9},710,[[5,15],[3,10],[0,5]],550,'ช่างค่ายเผาเขาหินด้วยถ่านจนโค้งรับบ่าแล้วเย็บยึดด้วยด้ายป่าน'],
 ['legs','กางเกงฝีเท้าวายุ','legs','all',{agi:4,vit:2,dex:1,def:5},590,[[4,10],[2,5]],450,'สนับเข่าเสริมซี่ล้อเนื้อเบา เย็บกลีบเลื่อยซ้อนใต้ขอบกันเสียดสี'],
 ['saber','ดาบคมเตาถ่าน','sword','warrior',{str:7,dex:3,vit:1,atk:24},860,[[3,7],[5,13]],710,'ยามค่ายใช้ถ่านคุหลอมคมดาบ ด้ามฝังเขากระทิงและโกร่งทรงฝาหม้อ'],
 ['staff','คทาเกลียวคลื่น','staff','mage',{int:9,dex:2,matk:25},860,[[1,7],[5,13]],710,'พรายน้ำจากรางหมุนวนอยู่ในห่วงทองบนคทาแกนเขาผาแดง'],
 ['bow','ธนูวงล้อวายุ','bow','archer',{dex:10,agi:5,vit:3,atk:24},860,[[4,11],[5,13]],710,'ช่างดัดซี่ล้อเป็นคันธนู ประกับปลายด้วยเขาหินให้คืนตัวไว'],
 ['wall','โล่ดุมเขาคู่','shield','warrior',{vit:5,dex:1,str:1,def:18},710,[[5,10],[4,5]],565,'โล่ทรงล้อเกวียนเสริมเขาผาแดงขนาบดุมทอง'],
 ['book','ตำราบุปผางับเวท','spellbook','mage',{vit:3,dex:3,luk:1,mp:36,def:4,matk:5},710,[[2,10],[1,5]],565,'กลีบเลื่อยที่ชุบน้ำวนหุบปิดหน้าคาถาเมื่อมีมือแปลกปลอม'],
 ['diadem','รัดเกล้าจ้าวขบวน','head','all',{vit:2,agi:2,luk:2,hp:20,mp:15},1040,null,0,'เครื่องหมายผู้นำขบวนที่สูญหายระหว่างลมพายุ ใช้แทนผ้าคาดหัวโดยแลก DEF กับ HP และ MP']
];
for(const [icon,[key,name,kind,cls,stats,sellPrice,parts,fee,description]] of gear.entries()){
 const id='cc-'+key,role=cls==='all'?'armor':['shield','spellbook'].includes(kind)?'secondary':'primary';
 const slot=cls==='all'?kind:kind==='sword'||kind==='staff'?'right-hand':'left-hand';
 add({id,name,family:'caravan',slot,kind,classes:cls==='all'?'all':[cls],minLevel:30,stats,sellPrice,maxStack:1,pool:parts?'equipment':'mapRare',icon,sheet:'gear',role,description});
 if(parts)recipes.push({output:id,quantity:1,grade:'common',options:[],ingredients:parts.map(([i,qty])=>({id:rid(i,0),qty})),fee});
}
add({id:'cc-wagon',name:'เกวียนทองจำลอง',pool:'mapRare',sellPrice:2000,maxStack:99,icon:9,sheet:'gear',description:'แบบจำลองเกวียนคันแรกที่ผ่านผาแดง มีตราช่างใต้ท้องรถ ของสะสมสำหรับขาย ไม่มีค่าสู้'});
// unit = 0.001 percentage point. Common paths and gear are one mutually exclusive table.
const equipment=[
 {crest:760},
 {staff:335},
 {book:302},
 {saber:335,coat:520},
 {bow:246,legs:380},
 {saber:250,staff:250,bow:250,wall:302}
];
const tables=species.map((s,i)=>{
 const rows=[];
 function put(itemTypeId,units){
  const {pool}=items[itemTypeId];rows.push({itemTypeId,pool,units,winnerChance:units/100000,min:1,max:1});
 }
 put('cc-wagon',10);put('cc-diadem',50);
 for(const [k,n] of Object.entries(equipment[i]))put('cc-'+k,n);
 for(const [j,n] of [38000,14000,3000,300].entries())put(rid(i,j),n);
 put([1,2,4].includes(i)?'hw-falls-orchid':'hw-starbloom',30000);
 const remaining=100000-rows.reduce((a,b)=>a+b.units,0);
 return {key:s.key,name:s.name,kills:route[i],levels:s.levels.map(l=>l.level),rows,none:remaining/100000};
});
const affixes={
 weights:{primary:{damage:35,crit:30,break:25,mp:10},secondary:{hp:35,guard:35,break:20,mp:10},head:{mp:30,hp:30,crit:25,damage:15},body:{hp:40,guard:30,mp:20,damage:10},legs:{hp:30,crit:30,guard:20,mp:20}},
 tiers:[65,30,5],values:{hp:[4,6,8],mp:[3,4,5],damage:[35,55,75],crit:[25,40,55],break:[60,90,120],guard:[20,30,40]},
 levelMultiplier:1.5,unique:true
};
save('catalog.json',{affixes,mapId:'caravan-camp-01',status:'proposed',betaEnabled:false,policy:prior.policy,unitDenominator:100000,grades,caps,items,legacy:{},sets,tables,recipes,stages});
