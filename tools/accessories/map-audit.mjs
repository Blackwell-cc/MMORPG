// G7.225: read-only inventory of real map rosters and the accessory register.
// Run at the repository root: node --import tsx tools/accessories/map-audit.mjs
// Optional: --live-maps path/to/health.json (the public /health JSON, maps only is sufficient).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const rootArg = process.argv.indexOf('--root');
const root = rootArg < 0 ? new URL('../../', import.meta.url) : pathToFileURL(resolve(process.argv[rootArg + 1]) + '/');
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const load = path => import(new URL(`packages/shared/src/${path}`, root));
const catalogue = read('data/Item/accessories-v1/catalog.json');
const liveArg = process.argv.indexOf('--live-maps');
const live = liveArg < 0 ? null : JSON.parse(readFileSync(process.argv[liveArg + 1], 'utf8')).maps;
if (live !== null && (!Array.isArray(live) || live.some(id => typeof id !== 'string'))) throw Error('Invalid health maps');

// Discover all authored rooms without starting the game or treating feature flags as live.
const switches = readFileSync(new URL('packages/shared/src/data/west-access.ts', root), 'utf8');
for (const [, name] of switches.matchAll(/process\.env\.(UPCLASS_[A-Z0-9_]+)/g)) process.env[name] = '1';
const { MAP_ROOMS } = await load('data/world.ts');
const { MONSTER_TYPES } = await load('data/slime.ts');
const { meadowCrowdPlans } = await load('data/meadow-crowd.ts');
const { FARM_CROWD, farmCrowdPlans } = await load('data/farm-crowd.ts');
const { NATIVE_CROWD, wildCrowdPlans } = await load('data/wild-crowd.ts');
const forest = await load('data/forest-monsters.ts');
const { fieldDrops } = await load('rules/assassin-drops.ts');
const { dropOdds } = await load('rules/combat.ts');
const { SETS, ASSASSIN_SET_BY_ID } = await load('data/field-catalog.ts');
const { equipmentOf, activeEquipment } = await load('data/equipment.ts');
const { handsApart } = await load('rules/gear-sets.ts');
const { ACCESSORIES } = await load('data/accessories.ts');

const sites = {
  'hollowwood-01': forest.FOREST_SITES, 'forest-stairs-01': forest.STAIRS_SITES,
  'watchtower-01': forest.TOWER_SITES, 'caravan-camp-01': forest.CAMP_SITES,
  'windmill-bluff-01': forest.MILL_SITES, 'amber-root-01': forest.AMBER_SITES,
};
const mapIds = [...new Set([...Object.keys(MAP_ROOMS), ...Object.keys(catalogue.maps), ...(live ?? [])])].filter(id => id !== 'town-01').sort();
const species = id => id.replace(/\.\d+$/, '');
const registeredOwners = new Map();
for (const { mapId, typeId } of catalogue.allocations) {
  const key = species(typeId);
  const owners = registeredOwners.get(key) ?? new Set();
  owners.add(mapId);
  registeredOwners.set(key, owners);
}
const rosters = new Map(mapIds.map(mapId => {
  const plans = mapId === 'meadow-01' ? meadowCrowdPlans() : Object.hasOwn(FARM_CROWD, mapId) ? farmCrowdPlans(mapId) : wildCrowdPlans(mapId);
  const defs = [...(sites[mapId] ?? []).map(site => MONSTER_TYPES[site.typeId]), ...plans.map(plan => plan.def)].filter(Boolean);
  return [mapId, [...new Map(defs.map(def => [def.typeId, def])).values()]];
}));
const actualOwners = new Map();
for (const [mapId, defs] of rosters) for (const def of defs) {
  const key = species(def.typeId);
  const owners = actualOwners.get(key) ?? new Set();
  owners.add(mapId);
  actualOwners.set(key, owners);
}
const knownIds = new Set(catalogue.items.map(item => item.id));
const runtimeIds = new Set(ACCESSORIES.map(item => item.id));
if (knownIds.size !== catalogue.items.length) throw Error('Duplicate accessory ID in catalogue');
const roles = ['warrior','mage','archer','assassin','cleric','shadow-fang','gale-dancer','venom-sovereign','berserker','lion-knight','drake-ranger'];
const maps = mapIds.map(mapId => {
  const defs = rosters.get(mapId);
  const local = defs.filter(def => {
    const key = species(def.typeId);
    const registered = registeredOwners.get(key);
    // Registered native ownership wins; otherwise a native roster or unique species is evidence for manual source validation.
    return registered ? registered.has(mapId) : Object.hasOwn(NATIVE_CROWD, mapId) || actualOwners.get(key).size === 1;
  });
  const items = catalogue.items.filter(item => item.mapId === mapId);
  const existing = items.filter(item => item.stage !== 'future-map');
  const families = new Set();
  const field = [];
  const discovered = new Set();
  for (const def of local) {
    const odds = dropOdds(fieldDrops(mapId, def), def.level);
    for (const [id, chance] of odds) {
      if (!chance) continue;
      const gear = equipmentOf(id);
      const family = ASSASSIN_SET_BY_ID[id];
      if (family && gear && !gear.slot.startsWith('accessory-')) families.add(family);
      if (gear?.slot.startsWith('accessory-')) discovered.add(id);
    }
    for (const item of existing.filter(item => item.source.kind === 'field-map-local')) {
      const expected = item.source.typeIds.includes(def.typeId) ? item.dropPpm : 0;
      const actual = Math.round((odds.get(item.id) ?? 0) * 1e6);
      if (actual !== expected) field.push({ id:item.id, typeId:def.typeId, expectedPpm:expected, actualPpm:actual });
    }
  }
  const setCandidates = [...families].sort().flatMap(id => {
    const set = SETS[id];
    if (!set || catalogue.setPlan.some(plan => plan.id === id && plan.accessoryId)) return [];
    const pieceCounts = roles.map(role => new Set(Object.entries(ASSASSIN_SET_BY_ID).flatMap(([itemId, family]) => {
      if (id !== family) return [];
      const gear = equipmentOf(itemId);
      if (!gear || gear.slot.startsWith('accessory-') || !activeEquipment(gear.slot, itemId, role)) return [];
      return [!handsApart(id) && gear.slot.endsWith('-hand') ? 'hand' : gear.slot];
    })).size);
    const pieces = Math.max(...pieceCounts);
    const top = set.tiers.at(-1)?.count ?? 0;
    return pieces >= 4 ? [{ id, name:set.name, pieces, top, eligibleForFifth:pieces === 4 && top === 4 }] : [];
  });
  const status = local.length === 0 ? 'await-native-roster' : !items.length ? (discovered.size ? 'review-existing-drop' : 'create-accessory') : !existing.length ? 'activate-existing-design' : 'covered';
  return { mapId, name:catalogue.maps[mapId] ?? mapId, online:live === null ? null : live.includes(mapId), status,
    nativeProfiles:local.length, rosterProfiles:defs.length, nativeTypeIds:local.map(def=>def.typeId).sort(),
    items:items.map(item=>({id:item.id, stage:item.stage, level:item.level, setId:item.setId, runtime:runtimeIds.has(item.id)})),
    unregisteredDrops:[...discovered].filter(id=>!knownIds.has(id)).sort(),
    dropMismatches:field, setCandidates };
});
const problems = maps.filter(map=>map.items.length>2 || map.dropMismatches.length || map.unregisteredDrops.length || map.items.some(item=>!item.runtime));
const work = maps.filter(map=>['create-accessory','activate-existing-design','review-existing-drop'].includes(map.status));
console.log(JSON.stringify({ catalogueVersion:catalogue.version, maps:maps.length, liveMaps:live?.length ?? null,
  liveHuntingMaps:live?.filter(id=>id!=='town-01').length ?? null,
  work:work.map(map=>map.mapId), problems:problems.map(map=>map.mapId), report:maps }, null, 2));
