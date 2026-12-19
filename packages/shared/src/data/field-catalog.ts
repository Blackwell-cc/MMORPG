import * as hollow from "./forest-loot.generated.ts";
import {STAIRS_GEAR, STAIRS_ITEMS} from "./stairs.generated.ts";
export const FOREST_GEAR = [...hollow.FOREST_GEAR,...STAIRS_GEAR] as const;
export const FOREST_ITEMS = [...hollow.FOREST_ITEMS,...STAIRS_ITEMS] as const;
