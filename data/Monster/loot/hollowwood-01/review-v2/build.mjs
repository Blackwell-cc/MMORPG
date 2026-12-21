import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import '../../../../Item/gear-quality-v1/route.js';
import '../../../../Item/gear-quality-v1/pacing.js';
import '../../../../Item/gear-quality-v1/field-grades.js';
import {render} from './render.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read = file => JSON.parse(readFileSync(file,'utf8'));
const levels='../../../hollowwood-levels/';
const original=read('../catalog.json').items;
const path=globalThis.Pacing.derive(globalThis.LevelRoute).filter(x=>x.map==='hollowwood-01');
const monsters=read(levels+'index.json').files.map((file,index)=>{
  const {key,name,design:d}=read(levels+file);
  assert.equal(path[index].name,name);
  return {key,name,kills:path[index].count,habitat:d.habitat,element:d.element,lore:d.lore,
    move:d.moves[0].name,ability:d.ability?.description,profiles:d.levelProfiles};
});
const counts=monsters.map(m=>m.kills);
const total=counts.reduce((a,b)=>a+b);
const priorRates=Object.fromEntries(path.flatMap(m=>m.gear.map(g=>[g.key,g.base])));
const classOf={sword:'warrior',shield:'warrior',staff:'mage',spellbook:'mage',bow:'archer'};
const primary=['sword','staff','bow'];
const empty={str:0,agi:0,vit:0,int:0,dex:0,luk:0};
const items=structuredClone(original);
for (const i of Object.values(items)) i.icon='../'+i.icon;
function add(id,name,source,description) {
  const catalogKey='hw-'+id;
  items[catalogKey]={catalogKey,name,icon:'art/'+id+'.png',itemTypeId:null,pool:'equipment',maxStack:1,
    display:'visible',appearance:'pending-fit',description,sources:[{monster:monsters[source].key}],added:true};
}
add('amberwing-bow','ธนูปีกอำพัน',1,'เส้นใยปีกแตนถักเป็นสายธนู ปีกบางคู่เล็กตรงด้ามสั่นตามลม ช่วยให้นักธนูอ่านทิศลมใต้ดงเบิร์ช');
add('mossring-book','ตำราวงปีมอส',3,'ช่างเย็บปกขอนไม้ด้วยไหมที่หนอนพันรอบตัว ร่องวงปีเก็บหยดน้ำค้างไว้หล่อเลี้ยงหมึกเวท');
add('fin-staff','คทาหยดครีบธาร',2,'เอ็นครีบที่ปลาครีบค้ำใช้ยันตัวต้านน้ำตก รั้งผลึกหยดน้ำไว้ตรงปลายคทา');
add('maple-bow','ธนูรากเมเปิล',5,'รากคู่ที่งอกจากหลังเขี้ยวเมเปิลยังคืนตัวได้แม้แห้งสนิท ช่างจึงดัดตามแนวรากเป็นคันธนู');
add('slate-book','ตำราเกล็ดศิลา',4,'เกล็ดที่ตัวนิ่มผลัดทิ้งเรียงซ้อนเหมือนตอนมันม้วนตัว ปกตำราจึงรับแรงกระแทกแทนผู้ร่ายได้');
add('maple-staff','คทาแก่นเมเปิล',5,'แก่นรากที่แตกแขนงเหมือนเขี้ยวโอบหยดอำพันไว้ ใบชาดตรงยอดสั่นทุกครั้งที่รวบรวมเวท');
function hand(id,kind,level,stats,bonus) {
  const i=items['hw-'+id],main=primary.includes(kind);
  Object.assign(i,{kind,classes:[classOf[kind]],slot:['staff','sword'].includes(kind)?'right-hand':'left-hand',
    minLevel:level,stats:{...empty,...stats},bonus,role:main?'primary':'secondary'});
  i.sellPrice??=level===10?(main?175:150):(main?400:340);
}
hand('wasp-foil','sword',10,{str:2,dex:1},{atk:8});
hand('log-buckler','shield',10,{vit:2,dex:1},{def:6});
hand('fin-staff','staff',10,{int:2,dex:1},{matk:7});
hand('mossring-book','spellbook',10,{vit:1,dex:1,luk:1},{mp:15});
hand('amberwing-bow','bow',10,{dex:3,agi:2,vit:1},{atk:8});
hand('maple-saber','sword',15,{str:3,agi:1,dex:1},{atk:12});
hand('shale-wall','shield',15,{str:1,vit:3},{def:9});
hand('maple-staff','staff',15,{int:4,dex:1},{matk:11});
hand('slate-book','spellbook',15,{dex:1,vit:2,luk:1},{mp:21,def:2});
hand('maple-bow','bow',15,{dex:4,agi:3,vit:2},{atk:12});
hand('gate-lantern','staff',15,{int:3,dex:1,luk:1},{matk:11,mp:8});
// Neutral body gear avoids favoring an attacking attribute on a shared slot.
items['hw-fin-collar'].stats={...empty,vit:2,luk:1};
items['hw-scarlet-mantle'].stats={...empty,vit:2,agi:1,luk:1};
const rare=items['hw-gate-lantern'].sources[0].chance;
const early=.00385,late=.00275;
const fish=-Math.expm1(Math.log1p(-early)*counts[1]/counts[2]);
// The lantern can win on every species, including the two normal staff sources.
// Solve the route-wide miss product rather than adding cumulative percentages.
const logMiss=counts[1]*Math.log1p(-early)+counts[5]*Math.log1p(-late);
const maple=-Math.expm1((logMiss-counts[2]*Math.log1p(-fish-rare)
  -(total-counts[2]-counts[5])*Math.log1p(-rare))/counts[5])-rare;
const rates={...priorRates,'hw-wasp-foil':early,'hw-amberwing-bow':early,'hw-fin-staff':fish,
  'hw-maple-saber':late,'hw-maple-bow':late,'hw-maple-staff':maple,
  'hw-log-buckler':.0033,'hw-mossring-book':.0033,'hw-shale-wall':.005,'hw-slate-book':.005};
// Shared relic draw first. Each remaining row rolls independently. The rarest
// successful row wins. Invert that priority for gear, leave material rolls intact.
function table(catalog,targets) {
  return monsters.map(m=>{
    const candidates=Object.values(catalog).filter(i=>i.sources.some(s=>s.monster===m.key));
    const rows=[];
    let free=1;
    const rate=i=>i.sources.find(s=>s.monster===m.key).chance;
    const emit=(i,roll,win)=>{
      assert.ok(win>0 && win<=free && roll<=1);
      rows.push({key:i.catalogKey,roll,win});
      free-=win;
    };
    for(const i of candidates.filter(i=>i.pool==='mapRare')) emit(i,rate(i),rate(i));
    const rest=candidates.filter(i=>i.pool!=='mapRare');
    const roll=i=>i.slot?targets[i.catalogKey]/free:rate(i);
    while(rest.length){
      rest.sort((a,b)=>roll(a)-roll(b));
      const i=rest.shift(), r=roll(i);
      emit(i,r,r*free);
    }
    return {monster:m.key,kills:m.kills,none:free,rows};
  });
}
const before=table(original,priorRates),after=table(items,rates);
for(const i of Object.values(items)){
  if(i.slot) i.grades=globalThis.FieldGrades.probabilities('hollowwood-01',i);
  for(const s of i.sources) {
    const {roll,win}=after.find(t=>t.monster===s.monster).rows.find(r=>r.key===i.catalogKey);
    Object.assign(s,{chance:roll,winnerChance:win});
  }
}
function summarize(tables,weights=counts) {
  const blueRate=i=>tables===before && i.pool==='mapRare' ? 0.10 : (i.grades?.rare??0);
  const sum=f=>tables.reduce((n,t,j)=>n+weights[j]*t.rows.reduce((a,r)=>a+r.win*f(items[r.key]),0),0);
  const probability=f=>1-tables.reduce((v,t,j)=>v*Math.pow(1-t.rows.reduce((s,r)=>s+r.win*f(items[r.key]),0),weights[j]),1);
  const result={units:sum(()=>1),equipment:sum(i=>Number(!!i.slot)),coins:sum(i=>i.sellPrice),
    blue:probability(blueRate),roles:{}};
  for(const c of new Set(Object.values(classOf))){
    const is=(i,slot)=>Number(i.classes?.[0]===c&&i.role===slot);
    result.roles[c]={primary:probability(i=>is(i,'primary')),secondary:probability(i=>is(i,'secondary')),
      bluePrimary:probability(i=>is(i,'primary')*blueRate(i)),
      anyClassGear:probability(i=>Number(i.classes?.[0]===c))};
  }
  return result;
}
const report={route:{minutes:globalThis.LevelRoute.minutes[1],total,counts},before:summarize(before),after:summarize(after),
  equalMix:summarize(after,counts.map(()=>32)),zones:after.map((t,j)=>{
    const value=x=>x.rows.reduce((a,r)=>a+items[r.key].sellPrice*r.win,0);
    return {key:t.monster,before:value(before[j]),after:value(t)};
  })};
const data={mapId:'hollowwood-01',status:'proposal-G6.50',policy:'shared-relic-first-then-rarest-success-one-or-none',
  monsters,items,report};
writeFileSync('catalog.json',JSON.stringify(data,null,2)+'\n');
writeFileSync('index.html',render(data));
const comparison={items:Object.fromEntries(Object.entries(items).filter(([,i])=>i.slot)),
  monsters:monsters.map(({key,name})=>({key,name}))};
const html=readFileSync('grades.template.html','utf8').replace('__FIELD_ITEMS__',
  ()=>JSON.stringify(comparison).replaceAll('<','\\u003c'));
writeFileSync('grades.html',html);
console.log(JSON.stringify(report));
