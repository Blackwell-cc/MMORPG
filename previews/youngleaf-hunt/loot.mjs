import {records} from '../youngleaf-break/rules.mjs';
import {ITEM,ITEM_TYPES} from '@upclass/shared/data/items.ts';
import {sellPriceAt,buyPriceOf} from '@upclass/shared/data/shop.ts';
import {readFileSync} from 'node:fs';
import {consumableOf} from '@upclass/shared/data/consumables.ts';
import {rollDrops} from '@upclass/shared/rules/combat.ts';

// Names stand in only within this throwaway room while material IDs are pending.
export const keyOf=d=>d.itemTypeId??d.name;
export const catalog=new Map();
export const tables=records.map(r=>{
  const rows=r.design.drops;
  const pools=['material','herb','trade','collectible','treasure','equipment','mapRare'];
  if(rows.length!==pools.length||new Set(rows.map(keyOf)).size!==rows.length)throw Error(r.key);
  return rows.map((d,index)=>{
    const id=keyOf(d),known=ITEM_TYPES[id];
    if(!id||id===ITEM.coin||consumableOf(id)||d.pool!==pools[index]||!(d.chance>0&&d.chance<=1)||
       ![d.min,d.max,d.sellPrice].every(n=>Number.isSafeInteger(n)&&n>=1)||d.min>d.max)
      throw Error('Invalid drop: '+r.key);
    if(d.itemTypeId!==null&&(!known||known.name!==d.name||sellPriceAt('town-buyer',id)!==d.sellPrice))
      throw Error('Check shop and item table: '+id);
    if(d.pool==='mapRare'&&(d.chance!==.0005||d.name!=='แหวนอำพัน'||d.max!==1))
      throw Error('One shared map roll per kill');
    const item={name:d.name,price:d.sellPrice,pool:d.pool,limit:known?.maxStack??(d.pool==='mapRare'?1:99)};
    if(d.max>item.limit||catalog.has(id)&&JSON.stringify(catalog.get(id))!==JSON.stringify(item))
      throw Error('Inconsistent item: '+id);
    catalog.set(id,item);
    // mapRare is already included. Never roll a second map table.
    return {...d,itemTypeId:id};
  });
});
export function rollLoot(i,rng=Math.random){return rollDrops(tables[i],rng)}
export const expected=d=>d.chance*(d.min+d.max)/2*d.sellPrice;
export const summary=tables.map((rows,i)=>({
  monster:records[i].name,
  per100:rows.reduce((s,d)=>s+expected(d)*100,0),
  material100:expected(rows[0])*100,
  empty:rows.reduce((p,d)=>p*(1-d.chance),1)
}));
export const atLeastOne=n=>-Math.expm1(n*Math.log1p(-tables[0].find(d=>d.pool==='mapRare').chance));
const source=JSON.parse(readFileSync(new URL('../../data/Monster/loot/recipes.json',import.meta.url)));
export const recipes=source.recipes.map(({output,quantity,ingredients})=>{
  const def=consumableOf(output),sell=sellPriceAt('town-buyer',output),buy=buyPriceOf('potion-seller',output);
  if(!def||quantity!==1||!sell||!buy||!ingredients.length||catalog.has(output)
    ||new Set(ingredients.map(d=>d.key)).size!==ingredients.length)throw Error('Invalid recipe '+output);
  const cost=ingredients.reduce((total,{key,qty})=>{
    const item=catalog.get(key);
    if(!Number.isSafeInteger(qty)||qty<1||!['material','herb'].includes(item?.pool))throw Error('Invalid ingredient '+key);
    return total+qty*item.price;
  },0);
  if(cost<sell||cost>=buy)throw Error('Check potion economy '+output);
  const item=ITEM_TYPES[output];
  catalog.set(output,{name:item.name,price:sell,pool:'crafted',limit:item.maxStack});
  return {output,quantity,name:item.name,ingredients:ingredients.map(d=>({...d,name:catalog.get(d.key).name})),
    effect:def.heal?'HP +'+def.heal:'MP +'+def.mp,cost,sell,buy};
});
