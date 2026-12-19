// Preview only. A server must read ownership, slots, level and class from trusted state.
export function pickDrop(table,random=Math.random){
  let p=random();
  for(const row of table.rows){
    if(p<row.winnerChance)return row.itemTypeId;
    p-=row.winnerChance;
  }
  return null;
}
export function equipSets(catalog,worn,role,level,preference='maple',affixes={}){
  const valid=new Map(), skipped=[];
  for(const id of worn){
    const item=catalog.items[id]??catalog.legacy[id];
    if(!item?.slot || level<item.minLevel || (item.classes!=='all'&&!item.classes.includes(role))){
      skipped.push(id);continue;
    }
    if(valid.has(item.slot))throw Error('duplicate slot '+item.slot);
    valid.set(item.slot,item);
  }
  const counts={},candidates=[];
  for(const [key,s] of Object.entries(catalog.sets)){
    const distinct=new Set([...valid.values()].filter(i=>i.family===key).map(i=>i.slot.endsWith('-hand')?'hand':i.slot));
    counts[key]=distinct.size;
    const steps=s.tiers.filter(t=>t.count<=distinct.size);
    if(steps.length)candidates.push({key,steps});
  }
  candidates.sort((a,b)=>b.steps.length-a.steps.length||Number(b.key===preference)-Number(a.key===preference));
  const winner=candidates[0], bonus={};
  for(const tier of winner?.steps??[])for(const [key,n] of Object.entries(tier.bonus)){
    bonus[key]=Math.min(n+(bonus[key]??0),Math.max(0,catalog.caps[key]-(affixes[key]??0)));
  }
  return {active:winner?.key??null,counts,bonus,skipped};
}
