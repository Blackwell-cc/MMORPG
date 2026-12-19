import {TOWER_ITEMS,TOWER_GEAR,TOWER_SETS,TOWER_SET_BY_ID} from "./tower.generated.ts";
import * as stairs from "./stairs.generated.ts";
export const SETS={...stairs.SETS,...TOWER_SETS};
export const SET_BY_ID:Readonly<Record<string,keyof typeof SETS>>={...stairs.SET_BY_ID,...TOWER_SET_BY_ID};
import * as hollow from "./forest-loot.generated.ts";
import {STAIRS_GEAR, STAIRS_ITEMS} from "./stairs.generated.ts";
export const FOREST_GEAR = [...hollow.FOREST_GEAR,...STAIRS_GEAR,...TOWER_GEAR] as const;
export const FOREST_ITEMS = [...hollow.FOREST_ITEMS,...STAIRS_ITEMS,...TOWER_ITEMS] as const;
