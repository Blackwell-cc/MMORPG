import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url),'utf8'));
const write=(n,s)=>fs.writeFileSync(new URL(n,import.meta.url),s);
const json=v=>JSON.stringify(v,null,2);
const balance=read('balance.json'),drops=read('drops.json'),assets=read('runtime-assets.json');
const idOf=id=>id.replace(/^draft-/,'');
const habitats=[[6280,5300],[3649,4113],[10712,2547],[8407,4083],[7100,1700],[9441,2363]];
const ratios=[.76,.92,1.02,1.22,1.29,1.52];
const species=balance.models.map((m,i)=>({
 key:'wc-'+m.key,name:m.name,element:m.element,period:m.period,windup:m.windup,recovery:m.recovery,
 speed:m.speed,shape:m.shape,reach:m.reach,width:m.width??86,spread:m.spread??110,move:m.move,
 xy:habitats[i],ratio:ratios[i],xywh:[0,0,assets.sprites[i].width,assets.sprites[i].height],
 profiles:balance.rows.filter(r=>r.key===m.key).map(r=>{
   const d=drops.profiles.find(p=>p.source===i&&p.level===r.level);assert.ok(d);
   return {level:r.level,hp:r.hp,shield:r.shield,exp:r.exp,hit:r.hit,parts:r.parts,stunMs:r.stunMs,bonusPct:r.bonusPct,
     drops:d.table.filter(x=>x.itemTypeId!==drops.acc.id).map(x=>({...x,itemTypeId:idOf(x.itemTypeId)}))};
 })
}));
const items=[...drops.common.flat(),...drops.gear].map(r=>({id:idOf(r.id),name:r.name,pool:r.pool,sell:r.basePrice??r.price,grade:'common',maxStack:r.pool==='equipment'?1:99,description:r.name+' · ธารน้ำแข็งมงกุฎขาว'+(r.use?' · '+r.use:'')}));
assert.equal(items.length,34);
const gear=drops.gear.map(g=>{
 const {str=0,agi=0,vit=0,int=0,dex=0,luk=0,...bonus}=g.stats;
 const kind=g.slot==='right-hand'?(g.branch==='Lion Knight'?'sword':'bow'):g.slot==='left-hand'?(g.branch==='Lion Knight'?'shield':'quiver'):null;
 return {id:idOf(g.id),slot:g.slot,kind,level:g.level,stats:{str,agi,vit,int,dex,luk},bonus};
});
const roles=Object.fromEntries(drops.gear.map(g=>[idOf(g.id),g.branch==='Lion Knight'?'lion-knight':'drake-ranger']));
const families=Object.fromEntries(drops.gear.map(g=>[idOf(g.id),g.branch==='Lion Knight'?'whitecrownlion':'whitecrowndrake']));
const sets=Object.fromEntries(drops.sets.map((s,i)=>[i===0?'whitecrownlion':'whitecrowndrake',{name:s.set,legacy:[],tiers:s.tiers}]));
write('../../packages/shared/src/data/whitecrown-gear.ts',`// G6.228 · Owner-approved two class-II sets, with class unlock handled separately.
export const WHITECROWN_ITEMS = ${json(items)} as const;
export const WHITECROWN_GEAR = ${json(gear)} as const;
export const WHITECROWN_ROLES = ${json(roles)} as const;
export const WHITECROWN_SETS = ${json(sets)} as const;
export const WHITECROWN_FAMILIES = ${json(families)} as const;
`);
write('../../packages/shared/src/data/whitecrown-monsters.ts',`// G6.228 · Generated from 23 owner-approved level profiles and drops.
import type {MonsterTypeDef} from './slime.ts';
import type {MoveDef} from './moves.ts';
export const WHITECROWN_SPECIES = ${json(species)} as const;
export const WHITECROWN_TYPES:MonsterTypeDef[]=[];
export const WHITECROWN_MOVES:MoveDef[]=[];
export const WHITECROWN_ART=WHITECROWN_SPECIES.flatMap((m,i)=>m.profiles.map(p=>{
 const typeId='hollow.'+m.key+'.'+p.level;
 const echo=m.key==='wc-cascade'?540:0;
 const move:MoveDef={moveId:typeId+'.attack1',name:m.move,actor:'monster',targeting:m.shape,spread:m.spread*Math.PI/180,telegraphed:true,
  durationMs:m.windup+echo+m.recovery,cooldownMs:m.period,width:m.width,
  beats:p.parts.map((damage,j)=>({atMs:m.windup+j*echo,damage,reach:m.reach,push:0,hitStopMs:40,lunge:0}))};
 WHITECROWN_MOVES.push(move);
 WHITECROWN_TYPES.push({typeId,codexKey:m.key,element:m.element,name:m.name,level:p.level,maxHp:p.hp,exp:p.exp,
  bodyRadius:Math.round(30*m.ratio),wanderSpeed:42,wanderRadius:40,idleMinMs:3000,idleMaxMs:5000,chaseSpeed:m.speed,
  aggroRadius:Math.max(200,m.reach+40),loseInterestDistance:620,leashRadius:780,
  attackCycle:[{move,triggerRange:m.reach}],respawnMs:20000,shield:{max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct},drops:p.drops.map(d=>({...d}))});
 return {typeId,key:m.key,xywh:m.xywh,ratio:m.ratio,area:m.shape==='rect'?'rect':'circle',lift:i===2?14:0,right:false} as const;
}));
export const WHITECROWN_ACCESSORY_GROUP={mapId:'whitecrown-glacier-01',typeIds:WHITECROWN_TYPES.filter(t=>(t.level??0)>=65).map(t=>t.typeId),rows:[['acc-whitecrown',100]] as const};
`);
console.log('6 species, 23 profiles, 34 new items (existing accessory separate)');
