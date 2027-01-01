// (G10.87 แชมป์ 1 ม.ค. 2027 เจ้าของสั่ง) จุดสำรวจของเควสมีของให้เดินไปหา · เลือกของและที่วาง ไม่มีการวาดในไฟล์นี้
// ใช้ภาพประจำแมพที่มีอยู่แล้วเท่านั้น (ชื่อไฟล์ใน manifest ของแมพ) ไม่มีขอบชน · ทุกคนเห็นของตลอด แสงและไอคอนเห็นเฉพาะคนที่เควสชี้มา
// ได้ภาพจุดสำรวจใหม่จาก Codex แล้ว: เปลี่ยนชื่อภาพของแมพนั้นใน SURVEY_ART
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { SURVEY_POINTS } from "@upclass/shared/data/survey.ts";

/** [ชื่อไฟล์ภาพไม่รวมนามสกุล, สูงกี่พิกเซลโลก] · ตัวคนสูงราว 130–150 · จุดในแมพไล่ตามลำดับ ครบแล้ววนใหม่ */
export const SURVEY_ART: Readonly<Record<string, readonly (readonly [art: string, height: number])[]>> = {
  "meadow-01": [["cart", 120]],
  "hollowwood-01": [["rings", 110], ["caps", 105], ["stump", 86], ["log", 95]],
  "forest-stairs-01": [["sundial", 112], ["columns", 130], ["arrow", 140], ["basket", 95], ["chop", 90], ["mushroom-stump", 90]],
  "watchtower-01": [["brazier", 130], ["flag", 150], ["trough", 105], ["hay", 105], ["straw", 130], ["logs", 95]],
  "caravan-camp-01": [["cairn", 120], ["banner", 155], ["supplies", 95], ["arrow", 140], ["broken", 95], ["flag", 150]],
  "windmill-bluff-01": [["cairn", 120], ["arrow", 140], ["sacks", 100], ["sheaf", 130], ["grain", 105], ["mushroom-stump", 90]],
  "amber-root-01": [["deer", 130], ["logcart", 110], ["barrel", 105], ["hollow", 90], ["logs", 95], ["chop", 90]],
  "crystal-cavern-01": [["lamp", 155], ["column", 150], ["crystal", 125]],
  "pollen-bells-01": [["lantern", 130], ["column", 150], ["bells", 130]],
  "wind-rise-01": [["post", 155], ["pillar", 140], ["banner", 155]],
  "bell-pines-01": [["stone", 140], ["cairn", 120], ["brazier", 130]],
  "moon-mirror-01": [["post", 140], ["lantern", 130], ["crystal", 125]],
  "plum-ridge-01": [["well", 130], ["brazier", 130], ["dryer", 125]],
  "sun-ruins-01": [["drum", 115], ["brazier", 130], ["pillar", 155]],
  "wildwood-01": [["column", 155], ["brazier", 130], ["log", 90]],
  "thunder-plateau-01": [["post", 145], ["orb", 140], ["vane", 145]],
  "embercliff-flats-01": [["ember-crystal", 120], ["brazier", 135], ["flag", 145]],
  "ironwhorl-quarry-01": [["anvil", 100], ["banner", 155], ["shell", 110]],
  "spirit-wreck-01": [["lamp", 155], ["stone", 150], ["urn", 100]],
  "frostglass-basin-01": [["stoneLamp", 140], ["crystal", 125], ["jars", 105]],
  "shadowveil-pavilion-01": [["stoneLamp", 140], ["crystal-shadow", 125], ["crystal", 125]],
  "winterstorm-pass-01": [["waystone", 145], ["conductor", 150]],
  "cloudwing-ridge-01": [["cairn", 120], ["pennant", 155]],
  "jadecrag-valley-01": [["jade", 115], ["cairn", 120]],
  "whitecrown-glacier-01": [["waystone", 145], ["crystal", 125]],
};

/** แมพหรือเควสที่เพิ่มทีหลังและยังไม่ได้เลือกของ: ชนิดแรกที่แมพนั้นมีภาพ */
const ANY_MAP = ["cairn", "waystone", "stone", "stoneLamp", "lantern", "lamp", "post", "arrow", "sign", "column", "pillar", "brazier", "crystal", "rock", "stump", "log"];
const ANY_HEIGHT = 120;

/** จุดที่ภาพแมพวาดของไว้แล้ว: ใช้ชิ้นนั้น ไม่วางเพิ่ม · ชื่อของในผัง */
const DRAWN: Readonly<Record<string, string>> = { "old-sign-front": "sign", "old-sign-back": "sign" };
/** ชิ้นที่วาดไว้แล้วห่างจุดได้ไม่เกินนี้ */
const DRAWN_NEAR = 60;

export interface SurveySprite {
  file: string;
  cell: readonly [number, number];
  worldWidth: number;
  worldHeight: number;
  layer: string;
  spin?: boolean;
}

export interface SurveySpot {
  pointId: string;
  /** โคนของ (พิกเซลโลก) */
  x: number;
  y: number;
  /** ความสูงของภาพ: ไอคอนลอยเหนือค่านี้ */
  height: number;
  /** ชื่อ sprite ใน manifest ที่ต้องวางเพิ่ม · undefined = ของที่แมพวาดไว้แล้ว */
  sprite?: string;
}

const artName = (file: string): string => file.slice(file.lastIndexOf("/") + 1).replace(/\.\w+$/, "");

type Sprites = Readonly<Record<string, SurveySprite>>;

function spriteOf(sprites: Sprites, art: string): string | undefined {
  return Object.keys(sprites).find((id) => {
    const s = sprites[id]!;
    return id !== "quest-survey-fallback" && s.layer === "depth" && !s.spin && artName(s.file) === art;
  });
}

/** ของของจุดที่ n ในแมพนี้ · undefined = แมพไม่มีภาพที่ใช้ได้ (ยังมีแสงกับไอคอนบอกที่) */
export function surveyArt(mapId: string, n: number, sprites: Sprites): { sprite: string; height: number } | undefined {
  const list = SURVEY_ART[mapId] ?? [];
  const picks = [...list.slice(n % (list.length || 1)), ...list, ...ANY_MAP.map((art) => [art, ANY_HEIGHT] as const)];
  for (const [art, height] of picks) {
    const sprite = spriteOf(sprites, art);
    if (sprite) return { sprite, height };
  }
  return sprites["quest-survey-fallback"] ? {sprite:"quest-survey-fallback",height:ANY_HEIGHT} : undefined;
}

/** ที่วางเทียบกับจุดยืน: หลังจุดก่อน คนที่เดินมาถึงจะยืนหน้าของ ไม่บังและไม่ซ้อน */
const OFFSETS: readonly (readonly [number, number])[] = [
  [0, -46], [-46, -38], [46, -38], [0, -74], [-74, -24], [74, -24], [-70, -64], [70, -64], [0, -100], [-100, -30], [100, -30], [-90, -90], [90, -90], [-100, 30], [100, 30], [0, 70],
];
/** รัศมีโคนของที่ต้องอยู่บนพื้นเดินได้ */
const FOOT = 14;

interface Box { left: number; right: number; top: number; bottom: number; y: number }

const boxOf = (x: number, y: number, w: number, h: number, trim: number): Box => ({ left: x - w * trim, right: x + w * trim, top: y - h * 0.95, bottom: y, y });
const shared = (a: Box, b: Box): number => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** ส่วนของภาพที่ชนกับของเดิม 0–1: ของเดิมที่อยู่ข้างหน้าบังเรา · ของเดิมที่อยู่หลัง นับเฉพาะโคน */
function clash(me: Box, others: readonly Box[]): number {
  const area = (me.right - me.left) * (me.bottom - me.top);
  let worst = 0;
  for (const o of others) {
    const base = o.y > me.y ? o : { ...o, top: o.bottom - (o.bottom - o.top) * 0.35 };
    worst = Math.max(worst, shared(me, base) / area);
  }
  return worst;
}

/** ของที่จุดสำรวจทุกจุดของแมพนี้ · ผลเท่าเดิมทุกครั้งทุกเครื่อง */
export function surveySpots(layout: MapLayout, sprites: Sprites, points = SURVEY_POINTS): SurveySpot[] {
  const mine = points.filter((p) => p.mapId === layout.id);
  if (!mine.length) return [];
  const world = compileCollision(layout);
  const out: SurveySpot[] = [];
  let n = 0;
  for (const point of mine) {
    const drawn = DRAWN[point.id] && layout.props.find((p) => p.id === DRAWN[point.id] && Math.hypot(p.x - point.x, p.y - point.y) <= DRAWN_NEAR);
    if (drawn) {
      out.push({ pointId: point.id, x: drawn.x, y: drawn.y, height: sprites[drawn.id]?.worldHeight ?? ANY_HEIGHT });
      continue;
    }
    const art = surveyArt(layout.id, n++, sprites);
    if (!art) {
      out.push({ pointId: point.id, x: point.x, y: point.y, height: 0 });
      continue;
    }
    const s = sprites[art.sprite]!;
    const width = (art.height * s.cell[0]) / s.cell[1];
    const near: Box[] = [];
    for (const p of layout.props) {
      const o = sprites[p.id];
      if (o?.layer === "depth" && Math.abs(p.x - point.x) < 1200 && Math.abs(p.y - point.y) < 1400) near.push(boxOf(p.x, p.y, o.worldWidth, o.worldHeight, 0.4));
    }
    for (const o of out) near.push(boxOf(o.x, o.y, width, o.height, 0.5));
    let best = { x: point.x, y: point.y, cost: Number.POSITIVE_INFINITY };
    for (const [dx, dy] of OFFSETS) {
      const x = point.x + dx;
      const y = point.y + dy;
      const cost = (isBlocked(world, x, y, FOOT) ? 1000 : 0) + clash(boxOf(x, y, width, art.height, 0.42), near) * 400 + Math.hypot(dx, dy) * 0.2;
      if (cost < best.cost) best = { x, y, cost };
    }
    out.push({ pointId: point.id, x: best.x, y: best.y, height: art.height, sprite: art.sprite });
  }
  return out;
}
