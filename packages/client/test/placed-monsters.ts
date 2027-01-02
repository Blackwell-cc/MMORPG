// (G7.214) Where the server really places every monster, with all maps open. Import this file first:
// it turns on the same switches as the server before any map data is read.
import { readFileSync } from "node:fs";

const access = readFileSync(new URL("../../shared/src/data/west-access.ts", import.meta.url), "utf8");
for (const [name] of access.matchAll(/UPCLASS_\w+/g)) process.env[name] = "1";
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts");
const { meadowCrowdPlans } = await import("@upclass/shared/data/meadow-crowd.ts");
const { FARM_CROWD, farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
const { AMBER_TYPES, CAMP_TYPES, FOREST_TYPES, MILL_TYPES, STAIRS_TYPES, TOWER_TYPES } = await import("@upclass/shared/data/forest-monsters.ts");

const BASE: Record<string, readonly { typeId: string }[]> = {
  "hollowwood-01": FOREST_TYPES, "forest-stairs-01": STAIRS_TYPES, "watchtower-01": TOWER_TYPES,
  "caravan-camp-01": CAMP_TYPES, "windmill-bluff-01": MILL_TYPES, "amber-root-01": AMBER_TYPES,
};
const maps = new Map<string, Set<string>>();
for (const id of Object.keys(MAP_LAYOUTS)) {
  const crowd = id === "meadow-01" ? meadowCrowdPlans() : Object.hasOwn(FARM_CROWD, id) ? farmCrowdPlans(id) : wildCrowdPlans(id);
  for (const { typeId } of [...crowd.map((m) => m.def), ...(BASE[id] ?? [])]) maps.set(typeId, (maps.get(typeId) ?? new Set()).add(id));
}
/** Every map this monster stands on. [] = placed nowhere. */
export const mapsOf = (typeId: string): string[] => [...(maps.get(typeId) ?? [])];
