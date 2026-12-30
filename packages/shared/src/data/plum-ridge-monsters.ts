import type { MonsterTypeDef } from "./slime.ts";
import type { MoveDef } from "./moves.ts";
import type { CrowdSite } from "./field-crowd.ts";

type Element = NonNullable<MonsterTypeDef["element"]>;
type Targeting = "cone" | "rect" | "circle";
type Species = {
  key: string; name: string; element: Element; ratio: number; right: boolean;
  lift: number; anchor: readonly [number, number]; population: number;
  firstLevel: number; hp: number; shield: number; damage: number; exp: number;
  speed: number; aggro: number; skill: string; targeting: Targeting;
  reach: number; trigger: number; width: number; windup: number; cooldown: number;
  materials: readonly [string, string, string, string]; equipment: readonly string[];
};

/** G6.104: Lv.40–49, six species of the approved N-04 field. */
export const PLUM_SPECIES: readonly Species[] = [
  {key:"pr-seed", name:"เมล็ดเหมยจอมงับ", element:"plant", ratio:.96, right:false, lift:0,
    anchor:[5520,3340], population:37, firstLevel:40, hp:2280, shield:550, damage:91, exp:163,
    speed:156, aggro:180, skill:"งับเปลือกหนาม", targeting:"cone", reach:112, trigger:88, width:110, windup:510, cooldown:2400,
    materials:["เกราะเมล็ดเหมย","เขี้ยวเปลือกไม้","ช่อเมล็ดดอกเหมย","หัวใจเมล็ดทอง"],
    equipment:["wr-oat-hat","wr-oat-quiver","wr-bell-scepter"]},
  {key:"pr-marten", name:"เพียงพอนหางสน", element:"normal", ratio:1.04, right:true, lift:0,
    anchor:[5630,1100], population:37, firstLevel:41, hp:2300, shield:500, damage:94, exp:168,
    speed:205, aggro:210, skill:"กรงเล็บสนฉีก", targeting:"rect", reach:142, trigger:112, width:84, windup:420, cooldown:2300,
    materials:["กรงเล็บเพียงพอน","ขนหางสน","เกล็ดลูกสน","อำพันลูกสน"],
    equipment:["wr-kite-hood","wr-wind-mask","wr-trousers-warrior","wr-trousers-mage","wr-trousers-archer","wr-trousers-assassin","wr-trousers-cleric"]},
  {key:"pr-moth", name:"ผีเสื้อไหมเหมย", element:"wind", ratio:1.05, right:false, lift:16,
    anchor:[6750,1350], population:36, firstLevel:43, hp:2400, shield:540, damage:100, exp:179,
    speed:170, aggro:200, skill:"พายุปีกเหมย", targeting:"rect", reach:345, trigger:275, width:120, windup:600, cooldown:2950,
    materials:["เศษปีกไหมเหมย","หนวดเกลียวเหมย","รังไหมกลีบชมพู","แกนไหมพายุ"],
    equipment:["wr-fin-staff","wr-atlas","wr-hymnal"]},
  {key:"pr-snail", name:"หอยทากเปลือกสน", element:"water", ratio:1.06, right:true, lift:0,
    anchor:[3500,1680], population:36, firstLevel:44, hp:2570, shield:720, damage:105, exp:184,
    speed:104, aggro:170, skill:"คลื่นกระดองน้ำวน", targeting:"rect", reach:310, trigger:250, width:120, windup:690, cooldown:3250,
    materials:["เศษกระดองธารสน","ไข่มุกหยาดน้ำ","วงเปลือกกระดองสน","แกนเกลียวธาร"],
    equipment:["wr-needle-sword","wr-compass-shield","wind-compass-dagger","wind-compass-dagger-off"]},
  {key:"pr-jackal", name:"จิ้งจอกรากเหมย", element:"plant", ratio:1.13, right:false, lift:0,
    anchor:[1670,3160], population:37, firstLevel:46, hp:2690, shield:620, damage:114, exp:196,
    speed:216, aggro:230, skill:"ตะปบรากหนาม", targeting:"cone", reach:156, trigger:126, width:120, windup:520, cooldown:2700,
    materials:["กรงเล็บรากแดง","ขนแผงชาด","กิ่งรากเหมยบุปผา","แกนรากเหมยเพลิงทอง"],
    equipment:["wr-ram-helm","wr-horn-bow","wr-choral-cap"]},
  {key:"pr-stump", name:"ตอเหมยศิลา", element:"earth", ratio:1.24, right:false, lift:0,
    anchor:[1680,1230], population:37, firstLevel:47, hp:2880, shield:790, damage:125, exp:204,
    speed:105, aggro:180, skill:"ศิลากระแทกราก", targeting:"circle", reach:150, trigger:118, width:150, windup:820, cooldown:3500,
    materials:["แผ่นศิลาเปลือกเหมย","ปมรากมอส","แก้วกลีบฝังหิน","แก่นศิลาอำพัน"],
    equipment:["wr-needle-sword","wr-fin-staff","wr-horn-bow","wind-compass-dagger","wr-bell-scepter","wr-jacket-warrior","wr-jacket-mage","wr-jacket-archer","wr-jacket-assassin","wr-jacket-cleric"]},
];

const pools = ["material","trade","collectible","treasure"] as const;
const weights = [.38,.14,.03,.003] as const;
const rarityId = "pr-nine-season-pendant";

export const PLUM_ITEMS = [
  ...PLUM_SPECIES.flatMap((s,i)=>s.materials.map((name,j)=>({
    id:s.key+"-"+pools[j]!, name, pool:pools[j]!, maxStack:99,
    grade:j===3?"uncommon" as const:"common" as const,
    sell:[22+i,19+i,54+3*i,300+20*i][j]!,
    description:name+" · เนินเหมยชายสน", sources:[s.name]
  }))),
  {id:rarityId,name:"จี้กลีบเหมยเก้าฤดู",pool:"mapRare",sell:3400,grade:"rare" as const,maxStack:99,
    description:"อำพันกลางกลีบเหมยโบราณ · สมบัติประจำเนินเหมยชายสน",sources:PLUM_SPECIES.map(s=>s.name)}
] as const;

export const PLUM_MOVES: MoveDef[] = [];
export const PLUM_TYPES: MonsterTypeDef[] = [];
export const PLUM_ART = PLUM_SPECIES.flatMap((s,i)=>[0,1,2].map(tier=>{
  const level=s.firstLevel+tier;
  const typeId=`hollow.${s.key}.${level}`;
  const move: MoveDef = {
    moveId:typeId+".attack1", name:s.skill, actor:"monster", targeting:s.targeting, telegraphed:true,
    durationMs:s.windup+430, cooldownMs:s.cooldown,
    ...(s.targeting==="circle"?{radius:s.reach}:s.targeting==="cone"?{spread:1.55}:{width:s.width}),
    beats:[{atMs:s.windup,damage:s.damage+tier*3,reach:s.reach,push:0,hitStopMs:40,lunge:0}]
  };
  PLUM_MOVES.push(move);
  // One exclusive draw, retaining the game's global rate and equipment cap.
  // Equipment from the existing Lv.40 family is available until the new Lv.45 set is reviewed.
  const row=(itemTypeId:string,pool:string,chance:number)=>({itemTypeId,pool,chance,winnerChance:chance,selection:"exclusive" as const,min:1,max:1});
  const drops=[
    row(rarityId,"mapRare",.0001),
    ...pools.map((pool,j)=>row(s.key+"-"+pool,pool,weights[j]!)),
    row(i%2?"hw-falls-orchid":"hw-starbloom","herb",.30),
    ...s.equipment.map(id=>row(id,"equipment",.0048/s.equipment.length))
  ];
  PLUM_TYPES.push({
    typeId,codexKey:s.key,name:s.name,level,element:s.element,maxHp:s.hp+tier*80,
    bodyRadius:Math.round(s.ratio*30),exp:s.exp+tier*3,wanderSpeed:42,wanderRadius:50,idleMinMs:2600,idleMaxMs:4400,
    chaseSpeed:s.speed,aggroRadius:s.aggro,loseInterestDistance:660,leashRadius:720,respawnMs:7000,
    attackCycle:[{move,triggerRange:s.trigger}],
    shield:{max:s.shield+tier*16,stunMs:1400,bonusPct:45},drops
  });
  return {typeId,key:s.key,xywh:[0,0,512,512] as const,ratio:s.ratio,lift:s.lift,right:s.right,area:s.targeting};
}));

/** Retain all collision-tested homes. Capacity keeps the six habitats populated; levels
 * increase away from the two lower-level incoming paths rather than shuffling at random. */
export function plumPopulation(sites:readonly CrowdSite[]) {
  if(sites.length!==PLUM_SPECIES.reduce((sum,s)=>sum+s.population,0)) throw new Error("Plum Ridge site count changed");
  const remaining=new Set(sites);
  const capacity=PLUM_SPECIES.map(s=>s.population);
  const habitats: CrowdSite[][]=PLUM_SPECIES.map(()=>[]);
  while(remaining.size){
    let chosen:CrowdSite|undefined, habitat=-1, best=-Infinity;
    for(const site of remaining){
      const options=PLUM_SPECIES.map((s,i)=>({i,d:Math.hypot(site.x-s.anchor[0],site.y-s.anchor[1])}))
        .filter(o=>capacity[o.i]!>0).sort((a,b)=>a.d-b.d);
      const first=options[0];
      if(!first)throw new Error("Missing Plum Ridge habitat");
      const margin=(options[1]?.d??10000)-first.d;
      if(margin>best){best=margin;chosen=site;habitat=first.i;}
    }
    if(!chosen)throw new Error("Missing Plum Ridge site");
    remaining.delete(chosen);
    capacity[habitat]!--;
    habitats[habitat]!.push(chosen);
  }
  const result=new Map<CrowdSite,MonsterTypeDef>();
  const entryDistance=(p:CrowdSite)=>Math.min(Math.hypot(p.x-6930,p.y-2098),Math.hypot(p.x-5082,p.y-3586));
  habitats.forEach((sites,i)=>{
    sites.sort((a,b)=>entryDistance(a)-entryDistance(b));
    sites.forEach((site,j)=>result.set(site,PLUM_TYPES[i*3+Math.min(2,Math.floor(j*3/sites.length))]!));
  });
  return result;
}
