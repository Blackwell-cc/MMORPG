import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const read=file=>JSON.parse(fs.readFileSync(path.join(here,file),'utf8'));
const write=(file,body)=>fs.writeFileSync(path.join(root,'packages/shared/src/data',file),body);
const {models}=read('profiles.json'),{groups,sets}=read('drops.json');
const {monsters:measurements}=read('scale-checks.json');
const unique=new Map();
for(const group of groups)for(const variant of group.variants)for(const row of variant.rows)
 if(!unique.has(row.itemTypeId))unique.set(row.itemTypeId,row);
const idOf=id=>id.replace(/^draft-/,'');
const owned=[...unique.values()].filter(row=>row.itemTypeId.startsWith('draft-jc-')&&row.status!=='reserved-budget');
const ready=owned.filter(row=>row.level!==50),armor=owned.filter(row=>row.level===50);
const stats=row=>Object.fromEntries(['str','agi','vit','int','dex','luk'].map(key=>[key,row.stats?.[key]??0]));
const item=row=>({id:idOf(row.itemTypeId),name:row.name,pool:row.pool,sell:row.sell,
 grade:row.pool==='collectible'?'uncommon':row.pool==='mapRare'?'rare':'common',
 maxStack:row.pool==='equipment'?1:99,
 description:row.use?row.name+' · '+row.use:row.name+' · หุบเขาศิลาหยก'+(row.set?' · '+row.set+' Lv.'+row.level:'')});
const gear=row=>({id:idOf(row.itemTypeId),slot:row.slot,kind:row.kind,level:row.level,stats:stats(row),bonus:row.bonus});
const fmt=value=>JSON.stringify(value,null,2);
const rows=ready.filter(row=>row.pool==='equipment');
write('jadecrag-gear.ts',
 '// G6.191 · Generated from accepted coord/jadecrag-monsters/drops.json.\n'+
 'export const JADECRAG_ITEMS = '+fmt(ready.map(item))+' as const;\n'+
 'export const JADECRAG_GEAR = '+fmt(rows.map(gear))+' as const;\n'+
 'export const JADECRAG_ROLES = '+fmt(Object.fromEntries(rows.map(r=>[idOf(r.itemTypeId),r.kind?['cleric','mage']:['cleric']])))+' as const;\n'+
 'export const JADECRAG_SETS = '+fmt({jadeseal:{name:sets[0].name,legacy:[],tiers:sets[0].tiers}})+' as const;\n'+
 'export const JADECRAG_FAMILIES = '+fmt(Object.fromEntries(rows.map(r=>[idOf(r.itemTypeId),'jadeseal'])))+' as const;\n'+
 '// Keep the accepted Lv.50 armor registered separately until class-2 eligibility is wired.\n'+
 'export const JADECRAG_CLASS2_ITEMS = '+fmt(armor.map(item))+' as const;\n'+
 'export const JADECRAG_CLASS2_ARMOR = '+fmt(armor.map(gear))+' as const;\n'+
 'export const JADECRAG_CLASS2_SET = '+fmt({name:sets[1].name,legacy:[],tiers:sets[1].tiers})+' as const;\n'+
 'export const JADECRAG_CLASS2_ROLES = ["dawn-bishop","apostate"] as const;\n');
const keys=['jc-fang','jc-root','jc-eye','jc-current','jc-executioner','jc-rift'];
const xy=[[1120,2490],[2950,2770],[4630,2250],[1940,3650],[6900,2180],[6660,1120]];
const speed=[128,88,90,98,78,92],rec=[500,750,750,700,800,900],echo=[0,0,0,650,0,700];
const skill=['เขี้ยวลอยวาบ','รากไขว้ฉีกศิลา','เนตรผนึกส่องคำสาป','กระแสย้อนผนึก','คมผาศิลา','รอยแยกกรงเล็บคู่'];
const prepared=models.map((m,i)=>({
 key:keys[i],name:m.name,element:({ดิน:'earth',พืช:'plant',น้ำ:'water',ปกติ:'normal'})[m.element]??m.element,
 ratio:measurements[i].ratio,xy:xy[i],xywh:(()=>{const png=fs.readFileSync(path.join(here,'motion/assets','mob-'+(i+1)+'.png'));return [0,0,png.readUInt32BE(16),png.readUInt32BE(20)];})(),skill:skill[i],passive:m.passive,details:m.details,
 delay:m.windup,period:m.period,reach:m.reach,recovery:rec[i],echo:echo[i],speed:speed[i],
 profiles:m.profiles.map(p=>{
  const variant=groups[i].variants.find(v=>p.level>=v.lo&&p.level<=v.hi);assert.ok(variant);
  const table=variant.table.filter(d=>!d.itemTypeId.includes('-budget-')).map(d=>({
   ...d,itemTypeId:idOf(d.itemTypeId),
  }));
  return {level:p.level,hp:p.hp,shield:p.shield,hit:p.hit,exp:p.exp,stun:p.stunMs,bonus:p.bonusPct,split:p.split,
   drops:table.filter(d=>!d.itemTypeId.startsWith('jc-rift50-')&&d.itemTypeId!=='acc-jade-sky'),
   pendingArmor:table.filter(d=>d.itemTypeId.startsWith('jc-rift50-')),
  };
 })
}));
assert.equal(prepared.length,6);assert.equal(prepared.reduce((n,x)=>n+x.profiles.length,0),19);
write('jadecrag-monsters.ts',
 '// G6.191 · Accepted profiles; Lv.50 armor rows wait for class-2 eligibility.\n'+
 'import type {MonsterTypeDef} from "./slime.ts";\nimport type {MoveDef} from "./moves.ts";\n'+
 'export const JADECRAG_SPECIES = '+fmt(prepared)+' as const;\n'+
 `export const JADECRAG_MOVES:MoveDef[]=[];
export const JADECRAG_TYPES:MonsterTypeDef[]=[];
export const JADECRAG_ART=JADECRAG_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
  const typeId="hollow."+m.key+"."+p.level;
  const straight=[0,2,3,5].includes(i);
  const move:MoveDef={
    moveId:typeId+".attack1",name:m.skill,actor:"monster",targeting:straight?"rect":"cone",
    spread:(i===4?120:110)*Math.PI/180,telegraphed:true,
    durationMs:m.delay+m.echo+m.recovery,cooldownMs:m.period,width:[58,80,54,66,105,68][i],
    beats:p.split.map((damage,j)=>({atMs:m.delay+j*m.echo,damage,reach:m.reach,push:0,hitStopMs:40,lunge:0})),
  };
  JADECRAG_MOVES.push(move);
  JADECRAG_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,
    bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,
    chaseSpeed:m.speed,aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,
    attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,
    shield:{max:p.shield,stunMs:p.stun,bonusPct:p.bonus},drops:p.drops.map(d=>({...d}))});
  return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:straight?"rect":"circle",lift:[15,0,20,0,0,8][i],right:false} as const;
}));
export const JADECRAG_ACCESSORY_GROUP={mapId:"jadecrag-valley-01",typeIds:JADECRAG_TYPES.map(t=>t.typeId),rows:[["acc-jade-sky",100]] as const};
`);
console.log('Generated',ready.length,'ready items;',armor.length,'class-2 armor;',prepared.flatMap(m=>m.profiles).length,'monster profiles');
