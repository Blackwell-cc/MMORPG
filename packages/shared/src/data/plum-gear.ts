import { PINE_GEAR } from "./pine-gear.ts";

/** G6.104 · the five approved class looks, five individually equipped slots each. */
const looks = {
  warrior:["หมวกเกราะศิลากลีบเหมย","เกราะผู้พิทักษ์ชายสน","สนับขาศิลาสน","ดาบศิลาเหมย","โล่รากเหมย"],
  mage:["หมวกมนตราดอกเหมย","เสื้อคลุมคาถาชายสน","กางเกงเวทเหมย","คทาอำพันเหมย","ตำรากลีบเหมย"],
  archer:["ฮู้ดใบสน","เสื้อพรานเหมย","กางเกงพรานชายสน","ธนูโค้งกิ่งเหมย","ซองลูกศรสนทอง"],
  assassin:["ผ้าปิดหน้ารากชาด","ชุดเงากลีบเหมย","กางเกงเงาชายสน","มีดรากเหมยขวา","มีดรากเหมยซ้าย"],
  cleric:["หมวกสักการะเหมย","จีวรผู้พิทักษ์ชายสน","กางเกงสักการะเหมย","คทาระฆังเหมย","ตำราเก้าฤดู"]
} as const;
export type PlumRole=keyof typeof looks;
const roles=Object.keys(looks) as PlumRole[];

// The confirmed Lv.40 pine set is the budget baseline. Add one point to the
// relevant primary stat, and modestly increase each item's existing combat bonuses.
const primary = {warrior:"str",mage:"int",archer:"dex",assassin:"agi",cleric:"int"} as const;
export const PLUM_GEAR=PINE_GEAR.map(item=>{
  const role=item.id.split("-")[1] as PlumRole;
  const stats:Record<keyof typeof item.stats,number>={...item.stats};
  if(item.kind==="quiver"){
    // Keeps the off-hand support role rather than turning it into a second weapon.
    stats.dex+=1;
  }else if(item.kind==="offDagger") stats.luk+=1;
  else if(item.slot==="body") stats.vit+=1;
  else stats[primary[role]]+=1;
  const bonus=Object.fromEntries(Object.entries(item.bonus).map(([key,value])=>[key,Math.ceil(value*1.10)])) as typeof item.bonus;
  return {id:item.id.replace("bp-","pr-"),slot:item.slot,kind:item.kind,level:45,stats,bonus};
});

/** All 25 pieces have an obtainable source. A second main weapon source lies in
 * the deepest habitat. All six monsters keep the same total equipment rate. */
export const PLUM_DROP_GEAR:Readonly<Record<string,readonly string[]>>={
  "pr-seed":["pr-mage-0","pr-cleric-0","pr-archer-4","pr-warrior-2","pr-mage-2"],
  "pr-marten":["pr-archer-0","pr-assassin-0","pr-assassin-2","pr-archer-2","pr-cleric-2"],
  "pr-moth":["pr-mage-3","pr-mage-4","pr-cleric-4","pr-mage-1","pr-archer-3"],
  "pr-snail":["pr-warrior-4","pr-warrior-0","pr-cleric-3","pr-assassin-4","pr-cleric-1"],
  "pr-jackal":["pr-warrior-3","pr-assassin-3","pr-archer-1","pr-assassin-1","pr-warrior-1"],
  "pr-stump":["pr-warrior-3","pr-mage-3","pr-archer-3","pr-assassin-3","pr-cleric-3"],
};
const prices=[850,1070,890,1300,1070] as const;
const speciesNames:Readonly<Record<string,string>>={
  "pr-seed":"เมล็ดเหมยจอมงับ","pr-marten":"เพียงพอนหางสน","pr-moth":"ผีเสื้อไหมเหมย",
  "pr-snail":"หอยทากเปลือกสน","pr-jackal":"จิ้งจอกรากเหมย","pr-stump":"ตอเหมยศิลา"
};
export const PLUM_GEAR_ITEMS=roles.flatMap(role=>looks[role].map((name,index)=>{
  const id=`pr-${role}-${index}`;
  return {id,name,pool:"equipment",sell:prices[index]!,grade:"common" as const,maxStack:1,
    description:`${name} · ผู้พิทักษ์ชายสน Lv.45 · ${role}`,
    sources:Object.entries(PLUM_DROP_GEAR).filter(([,items])=>items.includes(id)).map(([key])=>speciesNames[key]!),
  };
}));
export const PLUM_ROLES:Readonly<Record<string,readonly string[]>>=Object.fromEntries(
  PLUM_GEAR.map(item=>{
    const role=item.id.split("-")[1] as PlumRole;
    return [item.id,item.kind==="staff"||item.kind==="spellbook"?["mage","cleric"]:[role]];
  })
);
export const PLUM_SETS={plum:{name:"ผู้พิทักษ์ชายสน",legacy:[],tiers:[
  {count:2,bonus:{hp:36,mp:18}},{count:3,bonus:{break:225,guard:110}}
]}} as const;
export const PLUM_SET_BY_ID=Object.fromEntries(PLUM_GEAR.map(item=>[item.id,"plum" as const]));
