// Pure loot calculations for the review board. Pass a server RNG and a unique
// encounter/account/award id per grant when adapting these to the game.
export function createLoot(reward, options, rng, caps) {
  const items = [reward.guaranteed, ...reward.bonusRoll];
  const byKey = Object.fromEntries(items.map(d=>[d.key,d]));
  const pools = {
    "right-hand": {damage:35,crit:30,break:25,mp:10},
    accessory:{hp:25,mp:25,guard:25,crit:25},
    body:{hp:40,guard:30,break:20,damage:10},
    legs:{hp:30,crit:30,guard:20,mp:20},
    head:{mp:30,hp:30,crit:25,damage:15}
  };
  function choose(entries) {
    let roll = rng()*entries.reduce((n,[,w])=>n+w,0);
    for (const [value,w] of entries) if ((roll-=w)<0) return value;
    throw Error("RNG outside [0,1)");
  }
  function award(item, eventId) {
    const line={key:item.key,itemTypeId:item.id,qty:item.qty};
    if(!item.slot)return line;
    const grade=choose(reward.grades.map(g=>[g,g.pct]));
    const pool={...pools[item.slot]}, affixes=[];
    for(let i=0;i<grade.count;i++){
      const id=choose(Object.entries(pool));
      delete pool[id];
      const tier=choose([[0,65],[1,30],[2,5]]);
      affixes.push({id,value:Math.round(options[id].values[tier]*(item.itemLevel>=15?1.5:1.25))});
    }
    return {...line,quality:{version:1,instanceId:eventId+"/"+item.key,grade:grade.id,options:affixes}};
  }
  function roll(eventId) {
    return [reward.guaranteed,...reward.bonusRoll.filter(x=>rng()*100<x.chancePct)].map(x=>award(x,eventId));
  }
  function exchange(key,fragments,eventId) {
    const item=byKey[key];
    if(!item?.slot||item.dropOnly||!item.exchangeCost||!Number.isSafeInteger(fragments)||fragments<item.exchangeCost)return null;
    return {remaining:fragments-item.exchangeCost,line:award(item,eventId)};
  }
  function brew(key,available) {
    const r=reward.recipes.find(x=>x.material===key);
    return r&&Number.isSafeInteger(available)&&available>=r.qty?{remaining:available-r.qty,output:r.output}:null;
  }
  function canEquip(key,job,level) {
    const d=byKey[key];
    return !!d?.slot&&level>=d.itemLevel&&(d.role==="all"||d.role===job);
  }
  function setCount(worn) {
    return new Set(Object.entries(worn)
      .filter(([slot,line])=>byKey[line.key]?.slot===slot && reward.set.members.includes(line.key))
      .map(([,line])=>line.key)).size;
  }
  function totals(worn) {
    const gear={stats:{},bonus:{}};
    const add=(obj,k,v)=>obj[k]=(obj[k]||0)+v;
    for (const [slot,line] of Object.entries(worn)) {
      const d=byKey[line.key];
      if(d.slot!==slot)continue;
      for(const [k,v] of Object.entries(d.passive?.bonus||{}))add(gear.bonus,k,v);
      for(const [k,v] of Object.entries(d.stats))add(gear.stats,k,v);
      for(const [k,v] of Object.entries(d.bonus))add(gear,k,v);
      for (const {id,value} of line.quality.options)add(id==="hp"||id==="mp"?gear:gear.bonus,id,value);
    }
    const count=setCount(worn);
    for(const tier of reward.set.tiers)if(count>=tier.count){
      for(const [id,value] of Object.entries(tier.bonus))add(gear.bonus,id,value);
    }
    for(const id of Object.keys(gear.bonus))gear.bonus[id]=Math.min(caps[id],gear.bonus[id]);
    return gear;
  }
  return {items,byKey,roll,exchange,brew,canEquip,totals,setCount,sample:key=>award(byKey[key],"sample")};
}
