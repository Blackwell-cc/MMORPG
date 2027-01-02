
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url),'utf8'));
const write=(name,text)=>fs.writeFileSync(new URL(name,import.meta.url),text);
const json=x=>JSON.stringify(x,null,2);
const profiles=read('profiles.json'),plan=read('drops/plan.json'),scale=read('scale-checks.json');
const keys=['cw-mist','cw-stone','cw-wing','cw-serpent','cw-bell','cw-griffin'];
const shapes=['rect','cone','cone','rect','circle','rect'];
const widths=[56,90,90,56,115,95],spreads=[0,100,90,0,0,0],recovery=[500,750,650,600,900,950],echo=[0,0,480,0,700,600];
const speed=[130,72,110,94,65,115],elements={ลม:'wind',ดิน:'earth',น้ำ:'water'};
const idOf=id=>id.replace(/^draft-/,'');
const items=[...new Map(plan.groups.flatMap(g=>g.variants.flatMap(v=>v.rows)).filter(r=>r.itemTypeId!==plan.earring.itemTypeId).map(r=>[r.itemTypeId,r])).values()];
assert.equal(items.length,26);
const gear=plan.gear.map(g=>({id:idOf(g.itemTypeId),slot:g.slot,kind:g.kind,level:g.level,stats:{str:0,agi:0,vit:0,int:0,dex:0,luk:0,...g.stats},bonus:g.bonus}));
const roles=Object.fromEntries(plan.gear.map(g=>[idOf(g.itemTypeId),g.allowedClasses[0]==='Gale Dancer'?'gale-dancer':'thunderstone']));
const rows=items.map(g=>({id:idOf(g.itemTypeId),name:g.name,pool:g.pool,sell:g.sell,grade:'common',maxStack:g.pool==='equipment'?1:99,description:g.name+' · สันเขาวิหคเมฆา'+(g.use?' · '+g.use:'')}));
write('../../packages/shared/src/data/cloudwing-gear.ts',`// G6.192 · Owner-accepted N-02 loot, exact two Class II roles.\nexport const CLOUDWING_ITEMS = ${json(rows)} as const;\nexport const CLOUDWING_GEAR = ${json(gear)} as const;\nexport const CLOUDWING_ROLES = ${json(roles)} as const;\n`);
const species=profiles.models.map((m,i)=>{
 const measure=scale.monsters[i],xy=measure.worldPosition;
 const img=fs.readFileSync(new URL('motion/assets/mob-'+(i+1)+'.png',import.meta.url));
 return {key:keys[i],name:m.name,element:elements[m.element],ratio:measure.ratio,xy,xywh:[0,0,img.readUInt32BE(16),img.readUInt32BE(20)],shape:shapes[i],width:widths[i],spread:spreads[i],windup:m.windup,period:m.period,reach:m.reach,move:m.move,recovery:recovery[i],echo:echo[i],speed:speed[i],profiles:m.profiles.map(p=>{
  const v=plan.groups[i].variants.find(v=>p.level>=v.lo&&p.level<=v.hi);assert.ok(v);
  return {level:p.level,hp:p.hp,shield:p.shield,split:p.split,exp:p.exp,stunMs:p.stunMs,bonusPct:p.bonusPct,drops:v.table.filter(d=>d.itemTypeId!==plan.earring.itemTypeId).map(d=>({...d,itemTypeId:idOf(d.itemTypeId)}))};
 })};
});
assert.equal(species.flatMap(s=>s.profiles).length,20);
write('../../packages/shared/src/data/cloudwing-monsters.ts',`// G6.192 · Generated from accepted N-02 profiles and drop plan.\nimport type { MonsterTypeDef } from './slime.ts';\nimport type { MoveDef } from './moves.ts';\nexport const CLOUDWING_SPECIES = ${json(species)} as const;\nexport const CLOUDWING_TYPES:MonsterTypeDef[]=[];\nexport const CLOUDWING_MOVES:MoveDef[]=[];\nexport const CLOUDWING_ART=CLOUDWING_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{\n const typeId='hollow.'+m.key+'.'+p.level;\n const move:MoveDef={moveId:typeId+'.attack1',name:m.move,actor:'monster',targeting:m.shape,spread:m.spread*Math.PI/180,telegraphed:true,width:m.width,radius:m.reach,durationMs:m.windup+m.echo+m.recovery,cooldownMs:m.period,beats:p.split.map((damage,j)=>({atMs:m.windup+j*m.echo,damage,reach:m.reach,push:0,hitStopMs:40,lunge:0}))};\n CLOUDWING_MOVES.push(move);\n CLOUDWING_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,chaseSpeed:m.speed,aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,shield:{max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct},drops:p.drops.map(d=>({...d}))});\n return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:m.shape==='rect'?'rect':'circle',lift:i===0?20:i===3?18:0,right:i!==0} as const;\n}));\nexport const CLOUDWING_ACCESSORY_GROUP={mapId:'cloudwing-ridge-01',typeIds:CLOUDWING_TYPES.map(t=>t.typeId),rows:[['acc-cloudwing',100]] as const};\n`);
const catalogUrl=new URL('../../data/Item/accessories-v1/catalog.json',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(catalogUrl,'utf8')),acc=catalog.items.find(i=>i.id==='acc-cloudwing');
Object.assign(acc,{level:plan.earring.level,stats:plan.earring.stats,baseBonus:plan.earring.bonus,orangeEffect:plan.earring.orange,stage:'new',source:{kind:'field-map-local',typeIds:species.flatMap(m=>m.profiles.map(p=>'hollow.'+m.key+'.'+p.level)),monsterNames:species.map(m=>m.name),ready:true}});
delete acc.releaseGate;delete acc.futureSetDecision;
catalog.allocations=catalog.allocations.filter(a=>a.mapId!=='cloudwing-ridge-01');
for(const m of species)for(const p of m.profiles){const raw=Math.round((1-p.drops.reduce((sum,d)=>sum+d.chance,0))*1e6);catalog.allocations.push({mapId:acc.mapId,typeId:'hollow.'+m.key+'.'+p.level,retireAmberPpm:0,add:[{id:acc.id,ppm:100}],rawNoDropBeforePpm:raw,rawNoDropAfterPpm:raw-100});}
fs.writeFileSync(catalogUrl,json(catalog)+'\n');
console.log('Generated',species.length,'species,',items.length,'new items,',acc.source.typeIds.length,'accessory sources.');
