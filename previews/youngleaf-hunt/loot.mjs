import {records} from '../youngleaf-break/rules.mjs';
import {ITEM,ITEM_TYPES} from '@upclass/shared/data/items.ts';
import {sellPriceAt} from '@upclass/shared/data/shop.ts';
import {rollDrops} from '@upclass/shared/rules/combat.ts';

// Names stand in only within this throwaway room while material IDs are pending.
export const keyOf=d=>d.itemTypeId??d.name;
export const catalog=new Map();
export const tables=records.map(r=>{
  const rows=r.design.drops;
  const pools=['material','supply','equipment','mapRare'];
  if(rows.length!==pools.length||new Set(rows.map(keyOf)).size!==rows.length)throw Error(r.key);
  return rows.map((d,index)=>{
    const id=keyOf(d),known=ITEM_TYPES[id];
    if(!id||id===ITEM.coin||d.pool!==pools[index]||!(d.chance>0&&d.chance<=1)||
       ![d.min,d.max,d.sellPrice].every(n=>Number.isSafeInteger(n)&&n>=1)||d.min>d.max)
      throw Error('Invalid drop: '+r.key);
    if(d.itemTypeId!==null&&(!known||known.name!==d.name||sellPriceAt('town-buyer',id)!==d.sellPrice))
      throw Error('Check shop and item table: '+id);
    if(d.pool==='mapRare'&&(d.chance!==.0005||d.name!=='แหวนอำพัน'||d.max!==1))
      throw Error('One shared map roll per kill');
    const item={name:d.name,price:d.sellPrice,limit:known?.maxStack??(d.pool==='mapRare'?1:99)};
    if(d.max>item.limit||catalog.has(id)&&JSON.stringify(catalog.get(id))!==JSON.stringify(item))
      throw Error('Inconsistent item: '+id);
    catalog.set(id,item);
    // mapRare is already the fourth row. Never roll a second map table.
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
export const atLeastOne=n=>-Math.expm1(n*Math.log1p(-tables[0][3].chance));
