// North of the meadow. Both ends depend on the same switch, independent of the western chain.
export const PINES_OPEN = process.env.UPCLASS_BELL_PINES === "1";
export const JADECRAG_OPEN = PINES_OPEN && process.env.UPCLASS_JADECRAG_VALLEY === "1";
export const HOLLOWWOOD_OPEN = process.env.UPCLASS_HOLLOWWOOD === "1";
// Plum Ridge has a reciprocal entrance from Hollowwood. Bell Pines remains optional
// until that field receives its own native roster.
export const PLUM_OPEN = HOLLOWWOOD_OPEN && process.env.UPCLASS_PLUM_RIDGE === "1";

// The stone gate has exactly one reciprocal link into Plum Ridge.
export const SUN_OPEN = PLUM_OPEN && process.env.UPCLASS_SUN_RUINS === "1";
export const WILDWOOD_OPEN = SUN_OPEN && process.env.UPCLASS_WILDWOOD === "1";

// G9.35 requires both ends of the woodland pass. Build client and server together.
export const WEST_OPEN = HOLLOWWOOD_OPEN && process.env.UPCLASS_WEST_FIELDS === "1";
// (G6.153) ราชินีเคียวเมเปิลชาดในบันไดป่า ปิดไว้จนกว่าเจ้าของเลือกเลเวล (G6.142)
// ปิด = ไม่เกิด ไม่ดรอป ไม่มีสูตรแลก และไม่ขึ้นในที่มาของไอเทม
export const QUEEN_OPEN = WEST_OPEN && process.env.UPCLASS_FOREST_QUEEN === "1";
export const THUNDER_OPEN = WEST_OPEN && process.env.UPCLASS_THUNDER_PLATEAU === "1";
export const EMBER_OPEN = THUNDER_OPEN && process.env.UPCLASS_EMBERCLIFF_FLATS === "1";
export const POLLEN_OPEN = WEST_OPEN && process.env.UPCLASS_POLLEN_BELLS === "1";
// Pollen Bells already requires the western fields, including Watchtower.
export const MOON_OPEN = POLLEN_OPEN && process.env.UPCLASS_MOON_MIRROR === "1";
// Wind Rise has routes from Hollowwood and Pollen Bells. Sun Ruins is optional so
// an unfinished northern field cannot lock this finished hunting map.
export const WIND_OPEN = POLLEN_OPEN && process.env.UPCLASS_WIND_RISE === "1";
export const CAMP_OPEN = WEST_OPEN && process.env.UPCLASS_CARAVAN_CAMP === "1";
export const IRON_OPEN = CAMP_OPEN && THUNDER_OPEN && process.env.UPCLASS_IRONWHORL_QUARRY === "1";
export const MILL_OPEN = CAMP_OPEN && process.env.UPCLASS_WINDMILL === "1";
export const SPIRIT_OPEN = MILL_OPEN && IRON_OPEN && process.env.UPCLASS_SPIRIT_WRECK === "1";
export const FROST_OPEN = SPIRIT_OPEN && process.env.UPCLASS_FROSTGLASS_BASIN === "1";
export const SHADOW_OPEN = FROST_OPEN && process.env.UPCLASS_SHADOWVEIL_PAVILION === "1";
export const WINTERSTORM_OPEN = SHADOW_OPEN && process.env.UPCLASS_WINTERSTORM_PASS === "1";
export const WHITE_CROWN_OPEN = WINTERSTORM_OPEN && process.env.UPCLASS_WHITECROWN_GLACIER === "1";
// Both authored entrances must be reachable before Cloudwing opens.
export const CLOUDWING_OPEN = PINES_OPEN && WHITE_CROWN_OPEN && process.env.UPCLASS_CLOUDWING_RIDGE === "1";
export const DAWNSTEAM_OPEN = CLOUDWING_OPEN && WILDWOOD_OPEN && process.env.UPCLASS_DAWNSTEAM_GORGE === "1";
export const AMBER_OPEN = MILL_OPEN && process.env.UPCLASS_AMBER_BRIDGE === "1";
export const CRYSTAL_OPEN = AMBER_OPEN && process.env.UPCLASS_CRYSTAL_CAVERN === "1";
