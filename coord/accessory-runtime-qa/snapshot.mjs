// Capture the pre-accessory drop baseline. Run only against the named baseline checkout.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../../',import.meta.url);
const load=p=>import(new URL(`packages/shared/src/${p}`,root));
const {MONSTER_TYPES}=await load('data/slime.ts');
const {fieldDrops}=await load('rules/assassin-drops.ts');
const {dropOdds}=await load('rules/combat.ts');
const catalogue=JSON.parse(readFileSync(new URL('../../data/Item/accessories-v1/catalog.json',import.meta.url),'utf8'));
const profiles=catalogue.allocations.map(a=>{
  const monster=MONSTER_TYPES[a.typeId];
  if(!monster)throw Error(`Missing ${a.typeId}`);
  return {mapId:a.mapId,typeId:a.typeId,odds:Object.fromEntries(dropOdds(fieldDrops(a.mapId,monster),monster.level))};
});
writeFileSync(new URL('baseline.json',import.meta.url),JSON.stringify({base:'86ad2f796',profiles},null,2)+'\n');
console.log(`Saved ${profiles.length} actual pre-accessory winner probabilities after gear caps.`);
