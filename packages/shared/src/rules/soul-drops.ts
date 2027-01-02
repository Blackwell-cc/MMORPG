import { SOUL_GEAR, SOUL_HUNTS } from "../data/soul-gear.ts";
import type { DropChance, MonsterTypeDef } from "../data/slime.ts";
import { accessoryOf } from "../data/accessories.ts";
import { equipmentOf } from "../data/equipment.ts";
import { gearCapOf, dropRateOf } from "../data/drop-rate.ts";
import { pickOdds } from "./combat.ts";

const items = new Map<string,typeof SOUL_GEAR[number]>(SOUL_GEAR.map(g=>[g.id,g]));
export function soulDrops(map:string,m:Pick<MonsterTypeDef,"typeId"|"codexKey"> & {level?:number},base:readonly DropChance[]):readonly DropChance[]{
  const item=items.get(SOUL_HUNTS[map+'/'+(m.codexKey??m.typeId)]??"");
  if(!item)return base
  const odds=pickOdds(base)
  let gear=0,rare=0,total=0
  for(const [r,p] of odds){
    total+=p
    if(r.pool==='equipment')gear+=p
    else if(!accessoryOf(r.itemTypeId)&&equipmentOf(r.itemTypeId)) rare+=p
  }
  if(!gear)return base
  // Only use unassigned probability if BOTH the raw table and the post-roll
  // equipment cap have space. Otherwise redistribute at most one sixth.
  const rate=dropRateOf('equipment')
  const cap=Math.max(0,gearCapOf(m.level)-rare)
  const keep=Math.min(rate,cap/gear)
  if(!keep)return base
  const target=
    item.level===45 ? (item.slot==='head'||item.slot==='left-hand'?300:240) :
    item.level===40 ? 500 : 650
  const extra=Math.max(0,Math.min(1-total,cap/rate-gear,target/1e6/rate))
  const share=Math.min(gear/6, Math.max(0,target/1e6/keep-extra))
  const rows:DropChance[]=base.map(r=>{
    const chance=(odds.get(r)??0)*(r.pool==='equipment'?1-share/gear:1)
    return {...r,selection:'exclusive',chance,winnerChance:chance}
  })
  const chance=share+extra
  rows.push({itemTypeId:item.id,chance,winnerChance:chance,selection:'exclusive',min:1,max:1,pool:'equipment'})
  return rows
}
