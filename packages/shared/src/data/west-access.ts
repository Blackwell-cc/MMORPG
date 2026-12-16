import { HOLLOWWOOD_OPEN } from "./meadow-gates.ts";

// G9.35 requires both ends of the woodland pass. Build client and server together.
export const WEST_OPEN = HOLLOWWOOD_OPEN && process.env.UPCLASS_WEST_FIELDS === "1";
export const CAMP_OPEN = WEST_OPEN && process.env.UPCLASS_CARAVAN_CAMP === "1";
