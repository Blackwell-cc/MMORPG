// ผังแมพและขอบชนของของประกอบ · เจ้าของไฟล์: หัวหน้า (เพิ่ม 12 ธันวาคม 2026)
// หน่วยเป็นพิกเซลในโลก วัดจากจุดยึดที่โคนของแต่ละชิ้น (ตามสัญญา coord/codex-request-v63.md ข้อ P1)
//
// ทุ่งใบอ่อน 1 ใช้ผังเต็มพื้นที่ v64 ของ Codex (7680 × 4320 = 4 × 4 จอ Full HD) ตั้งแต่ 12 ธันวาคม 2026
// ข้อมูลผังและขอบชนคัดตรงตัวจาก art/final/meadow-v64/ ด้วย tools/sync-meadow-v64.mjs (ไฟล์ meadow-v64.generated.ts)
// ผังชั่วคราวที่ลากตามภาพพื้น V34 ถูกยกเลิกแล้ว
import {
  MEADOW_V64_DEFS,
  MEADOW_V64_LANDMARKS,
  MEADOW_V64_MAP,
  MEADOW_V64_PLACEMENTS,
} from "./meadow-v64.generated.ts";
import { HOLLOWWOOD_01 as forestBase } from "./hollowwood.generated.ts";
import { MILL_BASE, AMBER_BASE } from "./windmill-bluff.generated.ts";
import { CAMP_BASE } from "./caravan-camp.generated.ts";
import { ironRoad } from "./iron-gates.ts";
import { spiritRoad } from "./spirit-gates.ts";
import { frostRoad } from "./frost-gates.ts";
import { shadowRoad } from "./shadow-gates.ts";
import { DAWNSTEAM_BASE } from "./dawnsteam-gorge.generated.ts";
import { CLOUDWING_BASE } from "./cloudwing-ridge.generated.ts";
import { JADECRAG_BASE } from "./jadecrag-valley.generated.ts";
import { WHITE_CROWN_BASE } from "./whitecrown-glacier.generated.ts";
import { whitecrownRoad } from "./whitecrown-gates.ts";
import { WINTERSTORM_BASE } from "./winterstorm-pass.generated.ts";
import { winterstormRoad } from "./winterstorm-gates.ts";
import { SHADOW_BASE } from "./shadowveil-pavilion.generated.ts";
import { emberRoad } from "./ember-gates.ts";
import { EMBER_BASE } from "./embercliff-flats.generated.ts";
import { FROST_BASE } from "./frostglass-basin.generated.ts";
import { SPIRIT_BASE } from "./spirit-wreck.generated.ts";
import { IRON_BASE } from "./ironwhorl-quarry.generated.ts";
import { THUNDER_BASE } from "./thunder-plateau.generated.ts";
import { MOON_BASE } from "./moon-mirror.generated.ts";
import { WIND_BASE } from "./wind-rise.generated.ts";
import { POLLEN_BASE } from "./pollen-bells.generated.ts";
import { southThunderRoad } from "./thunder-gates.ts";
import { westMoonRoad } from "./moon-gates.ts";
import { westLamps } from "./wind-gates.ts";
import { westStairs } from "./pollen-gates.ts";
import { FOREST_STAIRS as stairsBase, WATCHTOWER as towerBase } from "./west-fields.generated.ts";
import { WILDWOOD_BASE } from "./wildwood.generated.ts";
import { SUN_BASE } from "./sun-ruins.generated.ts";
import { PLUM_BASE } from "./plum-ridge.generated.ts";
import { openPlumArch } from "./plum-gates.ts";
import { PINES_BASE } from "./bell-pines.generated.ts";
import { CRYSTAL_BASE } from "./crystal-cavern.generated.ts";
import { DAWNSTEAM_OPEN, CLOUDWING_OPEN, JADECRAG_OPEN, WHITE_CROWN_OPEN, WINTERSTORM_OPEN, SHADOW_OPEN, EMBER_OPEN, FROST_OPEN, SPIRIT_OPEN, IRON_OPEN, THUNDER_OPEN, MOON_OPEN, WIND_OPEN, POLLEN_OPEN, WILDWOOD_OPEN, SUN_OPEN, PLUM_OPEN, PINES_OPEN, CRYSTAL_OPEN, AMBER_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN, HOLLOWWOOD_OPEN } from "./west-access.ts";
export const FOREST_STAIRS = /* @__PURE__ */ (() => POLLEN_OPEN ? westStairs(stairsBase) : stairsBase)();
export const EMBERCLIFF_FLATS: MapLayout = /* @__PURE__ */ (() => EMBER_OPEN ? EMBER_BASE : {
  ...EMBER_BASE, links: EMBER_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const DAWNSTEAM_GORGE: MapLayout = /* @__PURE__ */ (() => DAWNSTEAM_OPEN ? DAWNSTEAM_BASE : {
  ...DAWNSTEAM_BASE, links: DAWNSTEAM_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const CLOUDWING_RIDGE: MapLayout = /* @__PURE__ */ (() => ({
  ...CLOUDWING_BASE, links: CLOUDWING_BASE.links!.map(g => {
    if (!CLOUDWING_OPEN) return { ...g, to: null };
    if (DAWNSTEAM_OPEN && g.id === "west-trail") return { ...g, to: DAWNSTEAM_BASE.id, label: "หุบผาธารอรุณ" };
    return g;
  }),
}))();
export const JADECRAG_VALLEY: MapLayout = /* @__PURE__ */ (() => JADECRAG_OPEN ? JADECRAG_BASE : {
  ...JADECRAG_BASE, links: JADECRAG_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const WHITE_CROWN_GLACIER: MapLayout = /* @__PURE__ */ (() => ({
  ...WHITE_CROWN_BASE, links: WHITE_CROWN_BASE.links!.map(g => {
    if (!WHITE_CROWN_OPEN) return { ...g, to: null };
    if (CLOUDWING_OPEN && g.id === "west-trail") return { ...g, to: CLOUDWING_BASE.id, label: "สันเขาวิหคเมฆา" };
    return g;
  }),
}))();
export const WINTERSTORM_PASS: MapLayout = /* @__PURE__ */ (() => WHITE_CROWN_OPEN ? whitecrownRoad(WINTERSTORM_BASE) : WINTERSTORM_OPEN ? WINTERSTORM_BASE : {
  ...WINTERSTORM_BASE, links: WINTERSTORM_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const SHADOWVEIL_PAVILION: MapLayout = /* @__PURE__ */ (() => WINTERSTORM_OPEN ? winterstormRoad(SHADOW_BASE) : SHADOW_OPEN ? SHADOW_BASE : {
  ...SHADOW_BASE, links: SHADOW_BASE.links!.map(g => ({ ...g, to: null })),
})();
const frostBase: MapLayout = /* @__PURE__ */ (() => FROST_OPEN ? FROST_BASE : {
  ...FROST_BASE, links: FROST_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const FROSTGLASS_BASIN: MapLayout = /* @__PURE__ */ (() => SHADOW_OPEN ? shadowRoad(frostBase) : frostBase)();
const wreckBase: MapLayout = /* @__PURE__ */ (() => SPIRIT_OPEN ? SPIRIT_BASE : {
  ...SPIRIT_BASE, links: SPIRIT_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const SPIRIT_WRECK: MapLayout = /* @__PURE__ */ (() => FROST_OPEN ? frostRoad(wreckBase) : wreckBase)();
const ironBase: MapLayout = /* @__PURE__ */ (() => IRON_OPEN ? IRON_BASE : {
  ...IRON_BASE, links: IRON_BASE.links!.map(g => ({ ...g, to: null })),
})();
const plateauBase: MapLayout = /* @__PURE__ */ (() => THUNDER_OPEN ? THUNDER_BASE : {
  ...THUNDER_BASE, links: THUNDER_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const MOON_MIRROR: MapLayout = /* @__PURE__ */ (() => MOON_OPEN ? MOON_BASE : {
  ...MOON_BASE, links: MOON_BASE.links!.map(g => ({ ...g, to: null })),
})();
export const WIND_RISE: MapLayout = /* @__PURE__ */ (() => ({
  ...WIND_BASE, links: WIND_BASE.links!.map(g => {
    if (!WIND_OPEN || (g.id === "sun-banners" && !SUN_OPEN)) return { ...g, to: null };
    return g;
  }),
}))();
export const POLLEN: MapLayout = /* @__PURE__ */ (() => ({
  ...POLLEN_BASE, links: POLLEN_BASE.links!.map(g => {
    if (!POLLEN_OPEN) return {...g,to:null};
    if (WIND_OPEN && g.id === "wind-pennants") return {...g,to:"wind-rise-01"};
    if (g.id === "mill-lights") return {...g,label:"แอ่งจันทร์สะท้อน",to:MOON_OPEN?"moon-mirror-01":null};
    return g;
  }),
}))();
export const WILDWOOD: MapLayout = /* @__PURE__ */ (() => ({
  ...WILDWOOD_BASE, links: WILDWOOD_BASE.links!.map(g => {
    if (!WILDWOOD_OPEN) return { ...g, to: null };
    if (DAWNSTEAM_OPEN && g.id === "high-pass") return { ...g, to: DAWNSTEAM_BASE.id, label: "หุบผาธารอรุณ" };
    return g;
  }),
}))();
export const SUN_RUINS: MapLayout = /* @__PURE__ */ (() => ({
  ...SUN_BASE, links: SUN_BASE.links!.map(g => {
    if (!SUN_OPEN) return {...g,to:null};
    if (WIND_OPEN && g.id === "caravan") return {...g,id:"wind-descent",to:"wind-rise-01",label:"เนินรวงลม"};
    if (WILDWOOD_OPEN && g.id === "wildwood") return {...g,to:"wildwood-01",label:"ป่าพฤกษาบรรพกาล"};
    return g;
  }),
}))();
export const PLUM_RIDGE: MapLayout = /* @__PURE__ */ (() => ({
  ...PLUM_BASE, links:PLUM_BASE.links!.map(g=>{
    if(!PLUM_OPEN) return {...g,to:null};
    if(g.id==="pine-trail"&&!PINES_OPEN) return {...g,to:null};
    if(g.id==="ruins"&&SUN_OPEN) return {...g,to:SUN_BASE.id,label:"ซากนครสุริยศิลา"};
    return g;
  }),
}))();
export const BELL_PINES: MapLayout = /* @__PURE__ */ (() => ({
  ...PINES_BASE, links: PINES_BASE.links!.map(g => {
    if (!PINES_OPEN) return { ...g, to: null };
    if (PLUM_OPEN && g.id === "trail") return { ...g, to: PLUM_BASE.id, label: "เนินเหมยชายสน" };
    if (CLOUDWING_OPEN && g.id === "ridge") return { ...g, to: CLOUDWING_BASE.id, label: "สันเขาวิหคเมฆา" };
    if (JADECRAG_OPEN && g.id === "beacons") return { ...g, to: JADECRAG_BASE.id, label: "หุบเขาศิลาหยก" };
    return g;
  }),
}))();
// The crystal pass opens only when both neighbouring fields are reachable.
export const CRYSTAL_CAVERN: MapLayout = /* @__PURE__ */ (() => (CRYSTAL_OPEN ? CRYSTAL_BASE : {
  ...CRYSTAL_BASE, links: CRYSTAL_BASE.links!.map(g => ({ ...g, to: null })),
}))();
export const AMBER_ROOT: MapLayout = /* @__PURE__ */ (() => ({
  ...AMBER_BASE, links: AMBER_BASE.links!.map(g => ({
    ...g, to: g.id === "crystal-cave" && CRYSTAL_OPEN ? CRYSTAL_CAVERN.id : AMBER_OPEN ? g.to : null,
  })),
}))();
const bluffBase: MapLayout = /* @__PURE__ */ (() => ({
  ...MILL_BASE, links: MILL_BASE.links!.map(g => ({
    ...g, to: (g.id === "amber-bridge" ? AMBER_OPEN : MILL_OPEN) ? g.to : null,
  })),
}))();
export const WINDMILL_BLUFF: MapLayout = /* @__PURE__ */ (() => SPIRIT_OPEN ? spiritRoad(bluffBase, "south") : bluffBase)();
export const IRONWHORL_QUARRY: MapLayout = /* @__PURE__ */ (() => SPIRIT_OPEN ? spiritRoad(ironBase, "east") : ironBase)();
const campWithMill: MapLayout = /* @__PURE__ */ (() => ({
  ...CAMP_BASE, links: CAMP_BASE.links!.map(g => ({
    ...g, to: g.id === "cliff-pass" && MILL_OPEN ? WINDMILL_BLUFF.id : CAMP_OPEN ? g.to : null,
  })),
}))();
export const CARAVAN_CAMP: MapLayout = /* @__PURE__ */ (() => IRON_OPEN ? ironRoad(campWithMill, "south") : campWithMill)();
const plateauWithIron: MapLayout = /* @__PURE__ */ (() => IRON_OPEN ? ironRoad(plateauBase, "east") : plateauBase)();
export const THUNDER_PLATEAU: MapLayout = /* @__PURE__ */ (() => EMBER_OPEN ? emberRoad(plateauWithIron) : plateauWithIron)();
const towerWithCamp: MapLayout = /* @__PURE__ */ (() => (CAMP_OPEN ? {
  ...towerBase, links: towerBase.links!.map(g => g.id === "caravan" ? { ...g, to: CARAVAN_CAMP.id } : g),
} : towerBase))();
const towerWithMoon: MapLayout = /* @__PURE__ */ (() => MOON_OPEN ? westMoonRoad(towerWithCamp) : towerWithCamp)();
export const WATCHTOWER: MapLayout = /* @__PURE__ */ (() => THUNDER_OPEN ? southThunderRoad(towerWithMoon) : towerWithMoon)();
const forestWithStairs: MapLayout = /* @__PURE__ */ (() => (WEST_OPEN ? {
  ...forestBase,
  links: forestBase.links!.map(g => g.id === "moss-pass" ? { ...g, to: FOREST_STAIRS.id } : g),
} : forestBase))();
export const HOLLOWWOOD_01: MapLayout = /* @__PURE__ */ (() => {
  const forest = PLUM_OPEN ? openPlumArch(forestWithStairs) : forestWithStairs;
  return WIND_OPEN ? westLamps(forest) : forest;
})();
import { FIELD_DEFS, FIELD_LINKS, fieldProps } from "./meadow-gates.ts";
import { TOWN_01 } from "./town-01.ts";

/** ขอบชน 1 ชิ้น วัดจากจุดยึด · กล่องเป็นแนวตรงตามแกน (ไม่หมุน) จุด (dx, dy) คือกลางกล่อง */
export type ColliderShape =
  | { shape: "circle"; dx: number; dy: number; r: number }
  | { shape: "rect"; dx: number; dy: number; w: number; h: number };

export interface PropDef {
  id: string;
  /** ชื่อไทยไว้ดูในเครื่องมือ */
  label: string;
  colliders: readonly ColliderShape[];
  /** ความสูงที่แสดง ใช้วาดภาพชั่วคราวและกะส่วนที่บังตัวละคร */
  height: number;
}

/** 1 ชิ้นบนแมพ รูปแบบเดียวกับ meadow-01.layout.json ที่ขอ Codex */
export interface PropPlacement {
  id: string;
  x: number;
  y: number;
  /** กลับซ้ายขวา ขอบชนกลับตามด้วย */
  flip?: boolean;
}

export interface MapLayout {
  id: string;
  width: number;
  height: number;
  /** จุดเกิดผู้เล่น ห้ามมีขอบชนในรัศมี clearRadius */
  spawn: { x: number; y: number; clearRadius: number };
  /**
   * true = ภาพของประกอบวาดติดอยู่ในพื้นแล้ว (ผังชั่วคราว) ตัววาดภาพจริงไม่ต้องวาดซ้ำ
   * ตัววาดชั่วคราว (?art=0) และโหมดดูขอบชนยังวาดรูปทรงให้เห็นได้
   */
  paintedInGround: boolean;
  props: readonly PropPlacement[];
  /** จุดสำคัญไว้แสดงบนแผนที่ใหญ่และใช้ทดสอบว่าเดินถึงได้ */
  landmarks?: readonly MapLandmark[];
  /** จุดเชื่อมไปแมพอื่น */
  links?: readonly MapLink[];
  /**
   * ขอบชนของของประกอบในแมพนี้ (ไม่ใส่ = PROP_DEFS ของทุ่งใบอ่อน)
   * แต่ละแมพมีชุดของตัวเองเพราะชื่อซ้ำกันได้ (เมือง v69 มี oak, tent, well ขนาดต่างจากทุ่ง)
   */
  defs?: Readonly<Record<string, PropDef>>;
}

export interface MapLandmark {
  id: string;
  name: string;
  x: number;
  y: number;
}

/**
 * จุดเชื่อมแมพ: ผู้เล่นเดินเข้าวง (x, y, radius) แล้วเซิร์ฟเวอร์จะย้ายไปแมพ to
 * to เป็น null เมื่อยังไม่เปิดให้เดินทาง
 * arrive คือจุดยืนเมื่อเดินกลับมาจากแมพปลายทาง (ต้องเป็นที่ว่าง ห่างวงจุดเชื่อมพอไม่ให้เด้งไปมา)
 */
export interface MapLink {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  arrive: { x: number; y: number };
  to: string | null;
}

/** ชนิดของประกอบของทุ่งใบอ่อน v64 (ค่าเริ่มต้นของแมพที่ไม่ได้ใส่ defs) · แมพอื่นใช้ propDefsOf(layout) */
export const PROP_DEFS: Readonly<Record<string, PropDef>> = { ...MEADOW_V64_DEFS, ...FIELD_DEFS };

/** ขอบชนของของประกอบที่ใช้กับแมพนี้ (ใช้ทุกที่ที่ต้องหา def ของ placement ห้ามหาจาก PROP_DEFS ตรง ๆ) */
export function propDefsOf(layout: Pick<MapLayout, "defs">): Readonly<Record<string, PropDef>> {
  return layout.defs ?? PROP_DEFS;
}

/** G9.29 · Keep the v64 terrain and its eleven original landmark IDs. */
const villageExit = FIELD_LINKS.find(link => link.id === "town-gate")!;
export const MEADOW_01: MapLayout = {
  ...MEADOW_V64_MAP,
  spawn: { ...MEADOW_V64_MAP.spawn },
  props: fieldProps(MEADOW_V64_PLACEMENTS),
  landmarks: MEADOW_V64_LANDMARKS.map(mark => mark.id === "city"
    ? { ...mark, x: villageExit.x, y: villageExit.y, name: villageExit.label } : mark),
  links: FIELD_LINKS,
};

export { TOWN_01, TOWN_01_SPOTS } from "./town-01.ts";

export const MAP_LAYOUTS: Readonly<Record<string, MapLayout>> = { [MEADOW_01.id]: MEADOW_01, [TOWN_01.id]: TOWN_01,
  ...(HOLLOWWOOD_OPEN ? { [HOLLOWWOOD_01.id]: HOLLOWWOOD_01 } : {}),
  ...(WEST_OPEN ? { [FOREST_STAIRS.id]: FOREST_STAIRS, [WATCHTOWER.id]: WATCHTOWER } : {}),
  ...(CAMP_OPEN ? { [CARAVAN_CAMP.id]: CARAVAN_CAMP } : {}),
  ...(MILL_OPEN ? { [WINDMILL_BLUFF.id]: WINDMILL_BLUFF } : {}),
  ...(AMBER_OPEN ? { [AMBER_ROOT.id]: AMBER_ROOT } : {}),
  ...(FROST_OPEN ? { [FROSTGLASS_BASIN.id]: FROSTGLASS_BASIN } : {}),
  ...(EMBER_OPEN ? { [EMBERCLIFF_FLATS.id]: EMBERCLIFF_FLATS } : {}),
  ...(SHADOW_OPEN ? { [SHADOWVEIL_PAVILION.id]: SHADOWVEIL_PAVILION } : {}),
  ...(WINTERSTORM_OPEN ? { [WINTERSTORM_PASS.id]: WINTERSTORM_PASS } : {}),
  ...(DAWNSTEAM_OPEN ? { [DAWNSTEAM_GORGE.id]: DAWNSTEAM_GORGE } : {}),
  ...(CLOUDWING_OPEN ? { [CLOUDWING_RIDGE.id]: CLOUDWING_RIDGE } : {}),
  ...(JADECRAG_OPEN ? { [JADECRAG_VALLEY.id]: JADECRAG_VALLEY } : {}),
  ...(WHITE_CROWN_OPEN ? { [WHITE_CROWN_GLACIER.id]: WHITE_CROWN_GLACIER } : {}),
  ...(SPIRIT_OPEN ? { [SPIRIT_WRECK.id]: SPIRIT_WRECK } : {}),
  ...(IRON_OPEN ? { [IRONWHORL_QUARRY.id]: IRONWHORL_QUARRY } : {}),
  ...(THUNDER_OPEN ? { [THUNDER_PLATEAU.id]: THUNDER_PLATEAU } : {}),
  ...(MOON_OPEN ? { [MOON_MIRROR.id]: MOON_MIRROR } : {}),
  ...(WIND_OPEN ? { [WIND_RISE.id]: WIND_RISE } : {}),
  ...(POLLEN_OPEN ? { [POLLEN.id]: POLLEN } : {}),
  ...(WILDWOOD_OPEN ? { [WILDWOOD.id]: WILDWOOD } : {}),
  ...(SUN_OPEN ? { [SUN_RUINS.id]: SUN_RUINS } : {}),
  ...(PLUM_OPEN ? { [PLUM_RIDGE.id]: PLUM_RIDGE } : {}),
  ...(PINES_OPEN ? { [BELL_PINES.id]: BELL_PINES } : {}),
  ...(CRYSTAL_OPEN ? { [CRYSTAL_CAVERN.id]: CRYSTAL_CAVERN } : {}),
};
