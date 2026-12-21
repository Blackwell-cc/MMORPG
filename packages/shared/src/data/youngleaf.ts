// (G6.3 / G7.21 แชมป์ 15 ธ.ค. 2026) มอนทุ่งใบอ่อน 5 ชนิดใหม่ ท่าโจมตี ตารางดรอป และจุดเกิด · เจ้าของไฟล์: แชมป์ (ลูกทีม ข)
// ที่มา: data/Monster/<key>.json ของ Codex ส่วน design (level combat shield moves drops) · data/Monster/loot/meadow-01.md
//        previews/youngleaf-hunt/room.mjs (จุดเกิด ระยะเริ่มท่า ไล่ กลับบ้าน เกิดใหม่) ใช้เป็นแบบอ้างอิงเท่านั้น
// **ทุกตัวเลขเป็นค่าทดลอง ยังไม่อนุมัติ** (เจ้าของขอรุ่นทดลองเล่น 15 ธ.ค. 2026) · ทดสอบเทียบไฟล์ JSON ของ Codex ทุกครั้ง
// สไลม์ใบไม้อยู่ใน slime.ts เหมือนเดิม (ภาพอนุมัติแล้ว วงท่า ชน ชน ทุบ คงเดิม) ใช้ตารางดรอปจากไฟล์นี้
//
// ระยะท่า: พื้นที่โดนวัดจากกลางตัวมอน = รัศมีตัว (22) + reach ใน JSON (ระยะยื่นพ้นตัว) · ชั่วคราว รอเจ้าของ
// ท่ากรวย: มุมเต็มตาม angleDeg · ท่าแนวตรง (rect): กว้างเต็มตาม width · ทุกท่าล็อกทิศตอนเริ่มง้าง โดนได้ครั้งเดียว
// BREAK ระหว่างง้าง = ยกเลิกฮิตนั้น (MonsterBrain.stun)

import { ITEM } from "./items.ts";
import type { MoveDef } from "./moves.ts";
import type { DropChance, MonsterAttackStep, MonsterTypeDef } from "./slime.ts";

/** รัศมีตัวมอนทุ่งใบอ่อนทุกชนิด (เท่าสไลม์) · หัวหน้ากำหนด 15 ธ.ค. */
export const YOUNGLEAF_BODY_RADIUS = 22;
/** ตายแล้วเกิดใหม่หลังเวลานี้ · หัวหน้ากำหนด 15 ธ.ค. (JSON ของ Codex ยังเป็น null ยกเว้นสไลม์ 8000) */
export const YOUNGLEAF_RESPAWN_MS = 8000;
/** เลิกไล่เมื่อเป้าไกลเกินนี้ · previews/youngleaf-hunt/room.mjs dist(m,p) > 540 */
export const YOUNGLEAF_LOSE_INTEREST = 540;
/** เลิกไล่และกลับบ้านเมื่อไกลบ้านเกินนี้ · room.mjs dist(home,m) > 590 */
export const YOUNGLEAF_LEASH = 590;
/** เดินเล่นรอบบ้าน · room.mjs สุ่มจุดห่างบ้านไม่เกิน 35 × 28 */
export const YOUNGLEAF_WANDER_RADIUS = 35;
/** ท่าจบหลังจังหวะโดนอีกเท่านี้ (ท่าทางฟื้นตัว ฝั่งภาพ) · Claude ใส่ชั่วคราว (JSON ไม่มีค่า) */
const RECOVER_MS = 300;
/**
 * บ้านมอนห่างจุดเกิดผู้เล่นอย่างน้อยเท่านี้ (ลานจุดเกิด 220 + เดินเล่นสไลม์ 160 + ตัว 22 = 402)
 * หัวหน้ากำหนด 15 ธ.ค.: จุดของ Codex ที่ใกล้กว่านี้ให้เลื่อนออกตามแนวจากจุดเกิด
 */
export const YOUNGLEAF_SPAWN_MIN_DISTANCE = 402;

const deg = (d: number) => (d * Math.PI) / 180;

type AreaSpec = { shape: "cone"; reach: number; angleDeg: number } | { shape: "rect"; reach: number; width: number };

function monsterMove(moveId: string, name: string, area: AreaSpec, damage: number, windupMs: number, periodMs: number): MoveDef {
  const reach = YOUNGLEAF_BODY_RADIUS + area.reach;
  return {
    moveId,
    name,
    actor: "monster",
    targeting: area.shape,
    telegraphed: false,
    durationMs: windupMs + RECOVER_MS,
    cooldownMs: periodMs,
    ...(area.shape === "cone" ? { spread: deg(area.angleDeg) } : { width: area.width }),
    beats: [{ atMs: windupMs, damage, reach, push: 0, hitStopMs: 40, lunge: 0 }],
  };
}

// ---------- ท่าโจมตี (design.moves ของ Codex) ----------

/** เห็ดปุ๊กปิ๊ก cap-bonk: โขกหมวกไปด้านหน้า กรวย 80° ยื่น 72 */
export const PUFFCAP_BONK = monsterMove("puffcap.bonk", "โขกหมวก", { shape: "cone", reach: 72, angleDeg: 80 }, 6, 530, 1850);
/** กระต่ายใบอ่อน bun-kick: ถอยหนึ่งครั้งแล้วกระโดดกลับมาเตะ แนวตรง 105 × 48 */
export const BUN_KICK = monsterMove("bun.kick", "ดีดขาหลัง", { shape: "rect", reach: 105, width: 48 }, 7, 360, 1300);
/** ปูหินลำธาร crab-pinch: หนีบใกล้ตัว กรวย 100° ยื่น 76 */
export const CRAB_PINCH = monsterMove("crab.pinch", "ก้ามหนีบ", { shape: "cone", reach: 76, angleDeg: 100 }, 8, 620, 1840);
/** ด้วงลูกโอ๊ก acorn-charge: พุ่งตรงสั้น ไม่เลี้ยวตาม แนวตรง 135 × 48 */
export const BEETLE_CHARGE = monsterMove("beetle.charge", "พุ่งชนลูกโอ๊ก", { shape: "rect", reach: 135, width: 48 }, 10, 440, 1810);
/** กอบลินฝึกหัด goblin-swing: ฟาดสั้นครั้งเดียว กรวย 85° ยื่น 76 */
export const GOBLIN_SWING = monsterMove("goblin.swing", "ฟาดกระบอง", { shape: "cone", reach: 76, angleDeg: 85 }, 14, 470, 1300);

export const YOUNGLEAF_MOVES: readonly MoveDef[] = [PUFFCAP_BONK, BUN_KICK, CRAB_PINCH, BEETLE_CHARGE, GOBLIN_SWING];

/** รหัสท่าของ Codex (design.moves[].key) → moveId ในเกม */
export const YOUNGLEAF_MOVE_KEYS: Readonly<Record<string, string>> = {
  "cap-bonk": PUFFCAP_BONK.moveId,
  "bun-kick": BUN_KICK.moveId,
  "crab-pinch": CRAB_PINCH.moveId,
  "acorn-charge": BEETLE_CHARGE.moveId,
  "goblin-swing": GOBLIN_SWING.moveId,
};

// ---------- ตารางดรอป (design.drops ของ Codex · สุ่มแยกทุกแถว แหวนอำพันอยู่แถว mapRare แถวเดียว ห้ามสุ่มรอบแมพเพิ่ม) ----------
// (G6.46 เจ้าของสั่ง 19 ธ.ค. 2026) ได้หลายแถวเก็บแถวที่หายากสุดแถวเดียว จำนวน 1 (rules/combat.ts rollDrops) · ตัวเลขในตารางไม่เปลี่ยน

const row = (itemTypeId: string, chance: number, min: number, max: number, pool: string): DropChance => ({ itemTypeId, chance, min, max, pool });
// G8.33 · เพิ่มแหล่งทดลองเฉพาะของที่ยังไม่มีแหล่งในเกม โดยคงแถวเดิมและกฎดรอปเดียว (แยกเป็นข้อเสนอ PROPOSED_GEAR_DROPS ด้านล่าง)
const gearDrop = (id: string, chance: number) => row(id, chance, 1, 1, "equipment");
const ring = row(ITEM.amberRing, 0.0005, 1, 1, "mapRare");

/** ตารางดรอปต่อชนิด คีย์ = รหัสของ Codex (ชื่อไฟล์ data/Monster/<key>.json) · 7 แถว เรียง material herb trade collectible treasure equipment mapRare */
export const MEADOW_BASE_DROPS: Readonly<Record<string, readonly DropChance[]>> = {
  "leaf-slime": [
    row(ITEM.slimeJelly, 0.8, 1, 2, "material"), row(ITEM.hibiscus, 0.22, 1, 1, "herb"), row(ITEM.clearSeed, 0.15, 1, 1, "trade"),
    row(ITEM.dew, 0.03, 1, 1, "collectible"), row(ITEM.jellyPearl, 0.003, 1, 1, "treasure"), row(ITEM.leatherCap, 0.005, 1, 1, "equipment"), ring,
  ],
  puffcap: [
    row(ITEM.purpleMushroom, 0.8, 1, 2, "material"), row(ITEM.bluebell, 0.28, 1, 1, "herb"), row(ITEM.capChip, 0.15, 1, 1, "trade"),
    row(ITEM.spores, 0.03, 1, 1, "collectible"), row(ITEM.glassShroom, 0.003, 1, 1, "treasure"), row(ITEM.travelerPants, 0.006, 1, 1, "equipment"), ring,
  ],
  "sprout-bun": [
    row(ITEM.youngLeaf, 0.85, 1, 1, "material"), row(ITEM.hibiscus, 0.26, 1, 1, "herb"), row(ITEM.fluff, 0.15, 1, 1, "trade"),
    row(ITEM.grassBraid, 0.03, 1, 1, "collectible"), row(ITEM.clover, 0.003, 1, 1, "treasure"), row(ITEM.travelerOutfit, 0.006, 1, 1, "equipment"), ring,
  ],
  "pebble-crab": [
    row(ITEM.shellShard, 0.76, 1, 1, "material"), row(ITEM.hibiscus, 0.3, 1, 1, "herb"), row(ITEM.wavePebble, 0.15, 1, 1, "trade"),
    row(ITEM.rainbowShell, 0.03, 1, 1, "collectible"), row(ITEM.streamPearl, 0.003, 1, 1, "treasure"), row(ITEM.travelerShield, 0.008, 1, 1, "equipment"), ring,
  ],
  "acorn-beetle": [
    row(ITEM.acornHusk, 0.78, 1, 1, "material"), row(ITEM.bluebell, 0.32, 1, 1, "herb"), row(ITEM.resin, 0.15, 1, 1, "trade"),
    row(ITEM.jadeWing, 0.03, 1, 1, "collectible"), row(ITEM.goldAcorn, 0.003, 1, 1, "treasure"), row(ITEM.trackerShield, 0.005, 1, 1, "equipment"), ring,
  ],
  "rookie-goblin": [
    row(ITEM.oldCloth, 0.8, 1, 1, "material"), row(ITEM.bluebell, 0.36, 1, 1, "herb"), row(ITEM.copperButton, 0.15, 1, 1, "trade"),
    row(ITEM.campPin, 0.03, 1, 1, "collectible"), row(ITEM.silverBadge, 0.003, 1, 1, "treasure"), row(ITEM.trackerSword, 0.005, 1, 1, "equipment"), ring,
  ],
};


// G7.68 paired. The original G7.62 rows define the baseline odds for non-hand
// items. Keep them available to reproduce the historical comparison.
const mainHands = [ITEM.trackerSword, ITEM.acornBow, ITEM.leafStaff];
const offHands = [ITEM.travelerShield, ITEM.trackerShield, ITEM.puffcapBook];
const initialHands: Record<string, DropChance> = {
  "leaf-slime": row(ITEM.leafStaff, .008, 1, 1, "equipment"),
  puffcap: row(ITEM.puffcapBook, .008, 1, 1, "equipment"),
  "acorn-beetle": row(ITEM.acornBow, .012, 1, 1, "equipment"),
};
// G7.68 frozen drop weights, not the EXP reward. Do not retune with level profiles.
export const MEADOW_DROP_WEIGHTS: Readonly<Record<string, number>> = {
  "leaf-slime": 12, puffcap: 15, "sprout-bun": 17, "pebble-crab": 21, "acorn-beetle": 23, "rookie-goblin": 28,
};
function pairedDrops(key: string, original: readonly DropChance[]): DropChance[] {
  const extra = initialHands[key];
  const ordered = extra ? [...original, extra] : [...original];
  // Independent checks in rollDrops. The lowest successful chance wins, ties go to the first.
  let available = 1, offhand = 0;
  const winners: DropChance[] = [];
  for (const item of ordered.sort((a,b) => a.chance - b.chance)) {
    const chance = available * item.chance;
    available *= 1 - item.chance;
    if (offHands.some(id => id === item.itemTypeId)) offhand += chance;
    else if (!mainHands.some(id => id === item.itemTypeId)) winners.push({ ...item, chance });
  }
  const each = -Math.expm1(Math.log1p(-.18) * MEADOW_DROP_WEIGHTS[key]! / 2460);
  for (const id of mainHands) winners.push(row(id, each, 1, 1, "equipment"));
  if (offhand) {
    winners.push(row(ITEM.travelerShield, offhand * 4/13, 1, 1, "equipment"));
    winners.push(row(ITEM.trackerShield, offhand * 2.5/13, 1, 1, "equipment"));
    winners.push(row(ITEM.puffcapBook, offhand / 2, 1, 1, "equipment"));
    // Spend only the no-drop share. Do not dilute existing gear or ring winners.
    winners.push(row(ITEM.oakQuiver, offhand / 2, 1, 1, "equipment"));
  }
  if (key === "rookie-goblin") {
    for (const id of [ITEM.oakGuard, ITEM.sporeSage, ITEM.rangerLeaf])
      winners.push(row(id, .003, 1, 1, "equipment"));
  }
  // Convert desired final shares back to rolls, rarest first. Each successive
  // chance is larger so the existing winner rule keeps exactly this priority.
  available = 1;
  for (const item of winners.sort((a,b) => a.chance - b.chance)) {
    const chance = item.chance / available;
    if (!(chance > 0 && chance <= 1)) throw Error("Invalid meadow rate: " + key);
    available -= item.chance;
    item.winnerChance = item.chance;
    item.chance = chance;
  }
  // Preserve the original presentation order, including the single rare ring at the end.
  const order = [...original.map(d => d.itemTypeId), ...mainHands, ...offHands, ITEM.oakQuiver, ITEM.oakGuard, ITEM.sporeSage, ITEM.rangerLeaf].filter(id => id !== ITEM.amberRing);
  order.push(ITEM.amberRing);
  return winners.sort((a,b) => order.indexOf(a.itemTypeId) - order.indexOf(b.itemTypeId));
}
export const MEADOW_DROPS: Readonly<Record<string, readonly DropChance[]>> =
  Object.fromEntries(Object.entries(MEADOW_BASE_DROPS).map(([key, table]) => [key, pairedDrops(key, table)]));

/**
 * (แชมป์ G7.80 · 19 ธ.ค. ตามหัวหน้า) ตัดแถวธนูลูกโอ๊กและคทาใบอ่อนออกจากข้อเสนอนี้: ทั้งสองชิ้นดรอปจริงตาม G7.68 paired ใน MEADOW_DROPS ด้านบนแล้ว
 * (G8.33 Codex · แยกโดยแชมป์ ทีม H 19 ธ.ค. 2026 ตามหัวหน้า) **ข้อเสนอ ยังไม่เปิดในเกมจริง** แหล่งดรอปของเดิมที่ร้านบรอนเลิกขาย
 * 13 แถว (ของเดิม 11 ชิ้น + ธนูลูกโอ๊ก + คทาใบอ่อน) · ทุกแถวที่เพิ่มลดโอกาสของแถวที่พบบ่อยกว่าในมอนตัวนั้นเล็กน้อย (ได้หลายแถวเก็บแถวที่หายากสุด)
 * รอเจ้าของตัดสิน (หัวหน้าถาม) · เปิด = ต่อท้ายแถวของแต่ละชนิดใน MEADOW_DROPS (เช่น [...แถวเดิม, ...PROPOSED_GEAR_DROPS[key]])
 */
export const PROPOSED_GEAR_DROPS: Readonly<Record<string, readonly DropChance[]>> = {
  "leaf-slime": [gearDrop(ITEM.travelerSword, 0.005)],
  puffcap: [gearDrop(ITEM.trackerPants, 0.003)],
  "sprout-bun": [gearDrop(ITEM.trackerOutfit, 0.003)],
  "pebble-crab": [
    gearDrop(ITEM.azureWolfShield, 0.001), gearDrop(ITEM.azureWolfPants, 0.001),
    gearDrop(ITEM.moonAlphaShield, 0.0002), gearDrop(ITEM.moonAlphaPants, 0.0002),
  ],
  "acorn-beetle": [gearDrop(ITEM.azureWolfOutfit, 0.001), gearDrop(ITEM.moonAlphaOutfit, 0.0002)],
  "rookie-goblin": [gearDrop(ITEM.azureWolfSword, 0.001), gearDrop(ITEM.moonAlphaSword, 0.0002)],
};

// ---------- ชนิดมอน ----------

interface YoungleafSpec {
  typeId: string;
  codexKey: string;
  element: NonNullable<MonsterTypeDef["element"]>;
  name: string;
  level: number;
  maxHp: number;
  exp: number;
  chaseSpeed: number;
  shield: { max: number; stunMs: number; bonusPct: number };
  attack: MonsterAttackStep;
}

function youngleaf(s: YoungleafSpec): MonsterTypeDef {
  return {
    typeId: s.typeId,
    codexKey: s.codexKey,
    element: s.element,
    name: s.name,
    level: s.level,
    maxHp: s.maxHp,
    bodyRadius: YOUNGLEAF_BODY_RADIUS,
    exp: s.exp,
    // room.mjs เดินเล่นที่ 40% ของความเร็วไล่ พัก 3.2–5 วินาที
    wanderSpeed: Math.round(s.chaseSpeed * 0.4),
    wanderRadius: YOUNGLEAF_WANDER_RADIUS,
    idleMinMs: 3200,
    idleMaxMs: 5000,
    chaseSpeed: s.chaseSpeed,
    aggroRadius: 0,
    loseInterestDistance: YOUNGLEAF_LOSE_INTEREST,
    leashRadius: YOUNGLEAF_LEASH,
    attackCycle: [s.attack],
    respawnMs: YOUNGLEAF_RESPAWN_MS,
    drops: MEADOW_DROPS[s.codexKey]!,
    shield: s.shield,
  };
}

// ระยะเริ่มท่า (triggerRange) = reach ใน room.mjs [73, 86, 98, 88, 115, 103] (สไลม์ใช้ค่าเดิมใน slime.ts)

export const PUFFCAP: MonsterTypeDef = youngleaf({
  typeId: "puffcap.sleepy", codexKey: "puffcap", element: "plant", name: "เห็ดปุ๊กปิ๊ก", level: 2, maxHp: 145, exp: 15, chaseSpeed: 57,
  shield: { max: 60, stunMs: 1250, bonusPct: 35 },
  attack: { move: PUFFCAP_BONK, triggerRange: 86 },
});

export const SPROUT_BUN: MonsterTypeDef = youngleaf({
  typeId: "bun.sprout", codexKey: "sprout-bun", element: "wind", name: "กระต่ายใบอ่อน", level: 3, maxHp: 144, exp: 16, chaseSpeed: 118,
  shield: { max: 54, stunMs: 950, bonusPct: 30 },
  // ง้าง: ถอยหนึ่งครั้ง แล้วกระโดดกลับมาเตะ (ถึงจุดเดิมตอนโดน) · ระยะถอย 24 = Claude ใส่ชั่วคราว
  attack: { move: BUN_KICK, triggerRange: 98, motion: { kind: "hop-back", distance: 24 } },
});

export const PEBBLE_CRAB: MonsterTypeDef = youngleaf({
  typeId: "crab.pebble", codexKey: "pebble-crab", element: "earth", name: "ปูหินลำธาร", level: 4, maxHp: 179, exp: 21, chaseSpeed: 62,
  shield: { max: 96, stunMs: 1400, bonusPct: 50 },
  attack: { move: CRAB_PINCH, triggerRange: 88 },
});

export const ACORN_BEETLE: MonsterTypeDef = youngleaf({
  typeId: "beetle.acorn", codexKey: "acorn-beetle", element: "plant", name: "ด้วงลูกโอ๊ก", level: 6, maxHp: 215, exp: 24, chaseSpeed: 92,
  shield: { max: 99, stunMs: 1150, bonusPct: 40 },
  // พุ่งตรงตามทิศที่ล็อกตอนง้าง ไม่เลี้ยวตาม หยุดที่ของกีดขวาง · ระยะ 96 ใน 160 ms = Claude ใส่ชั่วคราว
  attack: { move: BEETLE_CHARGE, triggerRange: 115, motion: { kind: "charge", distance: 96, ms: 160 } },
});

export const ROOKIE_GOBLIN: MonsterTypeDef = youngleaf({
  typeId: "goblin.rookie", codexKey: "rookie-goblin", element: "normal", name: "กอบลินฝึกหัด", level: 8, maxHp: 281, exp: 31, chaseSpeed: 101,
  shield: { max: 106, stunMs: 1050, bonusPct: 40 },
  attack: { move: GOBLIN_SWING, triggerRange: 103 },
});

/** มอนใหม่ 5 ชนิดเรียงตามสมุดของ Codex (ไม่รวมสไลม์) */
export const YOUNGLEAF_TYPES: readonly MonsterTypeDef[] = [PUFFCAP, SPROUT_BUN, PEBBLE_CRAB, ACORN_BEETLE, ROOKIE_GOBLIN];

// ---------- จุดเกิด ----------

/** จุดเกิด 1 ตัว: ชนิด และระยะจากจุดเกิดผู้เล่น (พิกเซล) */
export interface YoungleafSite {
  typeId: string;
  dx: number;
  dy: number;
}

/**
 * จุดเกิดของ Codex (room.mjs sites ช่องที่ไม่ใช่สไลม์ 15 จุด ชนิดละ 3) · สไลม์ 9 ตัวยังใช้ layoutSpawns เดิม
 * ห้องเลื่อนจุดที่ใกล้จุดเกิดผู้เล่นกว่า YOUNGLEAF_SPAWN_MIN_DISTANCE ออกตามแนว แล้ววางที่ว่าง (ไม่ทับต้นไม้ หิน น้ำ)
 */
export const YOUNGLEAF_SITES: readonly YoungleafSite[] = [
  { typeId: PUFFCAP.typeId, dx: -255, dy: -78 },
  { typeId: SPROUT_BUN.typeId, dx: -274, dy: 212 },
  { typeId: PEBBLE_CRAB.typeId, dx: 485, dy: 170 },
  { typeId: ACORN_BEETLE.typeId, dx: 199, dy: -90 },
  { typeId: ROOKIE_GOBLIN.typeId, dx: -486, dy: 62 },
  { typeId: PUFFCAP.typeId, dx: 2440, dy: 1320 },
  { typeId: SPROUT_BUN.typeId, dx: -2470, dy: 100 },
  { typeId: PEBBLE_CRAB.typeId, dx: 976, dy: 125 },
  { typeId: ACORN_BEETLE.typeId, dx: 2230, dy: 44 },
  { typeId: ROOKIE_GOBLIN.typeId, dx: -2670, dy: -1230 },
  { typeId: PUFFCAP.typeId, dx: -1130, dy: -558 },
  { typeId: SPROUT_BUN.typeId, dx: -1070, dy: 265 },
  { typeId: PEBBLE_CRAB.typeId, dx: 455, dy: 1390 },
  { typeId: ACORN_BEETLE.typeId, dx: 1100, dy: -245 },
  { typeId: ROOKIE_GOBLIN.typeId, dx: -1790, dy: -1050 },
];
