// (G6.84 แชมป์ ทีม H 23 ธ.ค. 2026) จำลอง AUTO 3 นาทีในห้องจริง: ผู้เล่น Lv 20 ไหวไหมที่บันไดป่า (เทียบป่าโพรงไม้ Lv 15)
// ห้องจริงของเซิร์ฟเวอร์ (มอน ค่ามอน การชน จุดเกิด จุดเพิ่ม G6.78) เดินเวลาด้วยนาฬิกาทดสอบ เร็วกว่าเวลาจริง
// สวิตช์เหมือนลิงก์ออนไลน์: แมพตามชุด live ของ tools/farm-crowd-plan.mts · UPCLASS_COMBAT_STATS=0 CLASS_BALANCE=0 TRIAL_CLASSES=0
// ตัวละครทางจริงแบบออนไลน์ (Novice → เปลี่ยนอาชีพที่ Lv 10 ด้วยข้อความจริง) · ลงแต้ม เรียนสกิล สวมของ ใช้ยา ตีมอน ผ่านข้อความจริงทั้งหมด
// AUTO: ตัวเลือกเป้าและยาของเกม (client/src/logic/auto-hunt.ts huntOrder huntSupplies ค่าเริ่มต้น AUTO_DEFAULT) ทุก 150 ms
//   เดินอ้อมของด้วยตัวหาทางของเกม (client/src/logic/route.ts) · ความพร้อมของสกิลอ่านจากเซิร์ฟเวอร์ (ที่เครื่องผู้เล่นรู้อยู่แล้ว)
// ไม่หลบท่ามอน (AUTO ไม่หลบ) · ไม่ใช้ Dash · ไม่มีผู้เล่นอื่น
//
//   (G6.79) --only รับแมพว่างที่ยืมมอนด้วย (wild-crowd.ts เช่น wildwood-01 · เลเวลตั้งต้น = เลเวลบนสุดของป้าย) · แมพที่ปิดออนไลน์ใช้คู่ --switches all
//   node --import tsx tools/farm-fair-sim.mts [--minutes 3] [--only forest-stairs-01|hollowwood-01] [--job warrior] [--load naked|normal|shop] [--spot dense|normal|high] [--repeat 1] [--spread 1] [--at x,y] [--level 20] [--kite 160] [--retreat 50,2,4000,220] [--mp-line 30] [--stock 100] [--seed 1] [--json <file>]
//
// เซฟชั่วคราวอยู่ในโฟลเดอร์ระบบ (ลบเองตอนจบ) · ไม่แตะเซฟจริง ไม่เปิดพอร์ตที่เกมใช้ (พอร์ตว่างที่ระบบเลือกให้)
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), "..");
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};

if (process.env.FAIR_SIM_CHILD !== "1") {
  // ค่าคงที่ของแมพอ่าน process.env ตอนโหลด: เปิดตัวเองใหม่พร้อมสวิตช์ชุดออนไลน์
  const { SWITCH_SETS } = await import("./farm-crowd-plan.mts");
  const env = {
    ...process.env, ...SWITCH_SETS[opt("switches", "live")]!,
    UPCLASS_COMBAT_STATS: "0", UPCLASS_CLASS_BALANCE: "0", UPCLASS_TRIAL_CLASSES: "0",
    UPCLASS_ENV: "development", FAIR_SIM_CHILD: "1",
  };
  const r = spawnSync(process.execPath, ["--import", "tsx", SELF, ...args], { cwd: ROOT, env, stdio: "inherit" });
  process.exit(r.status ?? 1);
}

const P = (p: string) => new URL(`../packages/${p}`, import.meta.url).href;
const { C2S, S2C, ROOM_FIELD } = await import(P("shared/src/index.ts"));
const { ROOM_STAIRS, ROOM_HOLLOWWOOD, ROOM_CRYSTAL, ROOM_POLLEN, ROOM_WIND, ROOM_PINES, ROOM_MOON, ROOM_PLUM, ROOM_SUN, ROOM_WILDWOOD,
  ROOM_THUNDER, ROOM_EMBER, ROOM_IRON, ROOM_SPIRIT, ROOM_FROST, ROOM_SHADOW, ROOM_WATCHTOWER, ROOM_CAMP, ROOM_MILL, ROOM_AMBER } = await import(P("shared/src/data/world.ts"));
const { WILD_CROWD } = await import(P("shared/src/data/wild-crowd.ts"));
/** (G6.79) ห้องของแมพว่างที่ยืมมอน */
const WILD_ROOMS: Record<string, string> = {
  "crystal-cavern-01": ROOM_CRYSTAL, "pollen-bells-01": ROOM_POLLEN, "wind-rise-01": ROOM_WIND, "bell-pines-01": ROOM_PINES,
  "moon-mirror-01": ROOM_MOON, "plum-ridge-01": ROOM_PLUM, "sun-ruins-01": ROOM_SUN, "wildwood-01": ROOM_WILDWOOD,
  "thunder-plateau-01": ROOM_THUNDER, "embercliff-flats-01": ROOM_EMBER, "ironwhorl-quarry-01": ROOM_IRON,
  "spirit-wreck-01": ROOM_SPIRIT, "frostglass-basin-01": ROOM_FROST, "shadowveil-pavilion-01": ROOM_SHADOW,
};
const { expToNextLevel } = await import(P("shared/src/data/progression.ts"));
const { PACK_DEFAULT, packRuleFor } = await import(P("shared/src/data/monster-pack.ts"));
const { novicePointsEarned, noviceRaiseCost } = await import(P("shared/src/rules/novice.ts"));
const { applyJobExpGain, jobExpFromBaseExp } = await import(P("shared/src/rules/growth.ts"));
const { BAG_MAX_STACKS } = await import(P("shared/src/data/bag-cap.ts"));
const { ITEM } = await import(P("shared/src/data/items.ts"));
const { sellPriceOf, buyPriceOf } = await import(P("shared/src/data/shop.ts"));
const { equipmentOf } = await import(P("shared/src/data/equipment.ts"));
const { averageLoot } = await import("./farm-crowd-income.mts");
const { getMove } = await import(P("shared/src/data/moves.ts"));
const { skillReach } = await import(P("shared/src/rules/combat.ts"));
const { archerRange, ARCHER_SKILL_BOOK, ARCHER_VOLLEY } = await import(P("shared/src/data/archer.ts"));
const { MAGE_SKILL_BOOK } = await import(P("shared/src/data/mage-skills.ts"));
const { trialMageAttack, trialMageCooldownId } = await import(P("shared/src/data/mage-541.ts"));
const { skillMpCost } = await import(P("shared/src/rules/mana.ts"));
const { MANA_BY_RANK } = await import(P("shared/src/data/mana-ranks.ts"));
/** (G4.49) --mana flat|light|medium: มานาตามระดับสกิลแบบไหน แทนค่าของเกม */
if (opt("mana", "")) MANA_BY_RANK.plan = opt("mana", "") as "flat" | "light" | "medium";
const { lineOfSight } = await import(P("shared/src/rules/skill-area.ts"));
const { nearestFree } = await import(P("shared/src/rules/collision.ts"));
const { AUTO_DEFAULT, AUTO_DEFAULT_SKILLS, ARCHER_HUNT_SKILLS, huntOrder, huntSupplies, isHuntSkill, autoSkillOk } = await import(P("client/src/logic/auto-hunt.ts"));
const { RouteGrid, findRoute, RouteFollower } = await import(P("client/src/logic/route.ts"));
const { collisionFor } = await import(P("client/src/logic/map-collision.ts"));
const { waterBetween } = await import(P("client/src/logic/auto-water.ts"));
const { STEP_BACK, STEP_BACK_ID, stepBackDone, stepReachable } = await import(P("client/src/logic/auto-step-back.ts"));
const { PLAYER } = await import(P("shared/src/data/player.ts"));
/** (G2.29) --walk N: ความเร็วเดินพื้นฐาน (พิกเซลต่อวินาที) แทนค่าของเกม ไว้เทียบก่อนและหลัง */
if (opt("walk", "")) PLAYER.walkSpeed = Number(opt("walk", ""));
const { SKILL_BY_ID } = await import(P("shared/src/data/growth.ts"));
const { createServer } = await import(P("server/src/app.ts"));
const { createDurableServices } = await import(P("server/src/persistence/index.ts"));
const { configureFieldRoom, resetFieldRoomConfig } = await import(P("server/src/rooms/config.ts"));
const { setNoviceMode } = await import(P("server/src/growth/novice-mode.ts"));
const { setCombatStats, setGearEffects, setClassTrial } = await import(P("server/src/growth/combat-stats.ts"));
const { setTrialClasses } = await import(P("server/src/trial-classes.ts"));
const { bootFreePort } = await import(P("server/test/rooms/boot-free-port.ts"));
const { watch, until } = await import(P("server/test/rooms/helpers.ts"));

// สวิตช์ต่อสู้แบบออนไลน์ (applyServerSwitches: Novice เปิด · ค่าพลัง G4.20 ปิด · ผลอุปกรณ์ปิด · งบคลาสปิด) · คลาสทดลองปิด
setNoviceMode(true);
setCombatStats(false);
setGearEffects(false);
setClassTrial(false);
setTrialClasses(false);

type Job = "warrior" | "mage" | "archer" | "assassin" | "cleric" | "novice";
type Point = { x: number; y: number };
interface Loadout { tag: "naked" | "normal" | "shop" | "d" | "starter"; points: Record<string, number>; gear: string[]; potions: [string, number][] }
type Spot = "dense" | "normal" | "high" | "quiet" | "at" | "own";
interface Spec { map: string; room: string; level: number; job: Job; load: Loadout; spot: Spot; rep?: number }

const MINUTES = Number(opt("minutes", "3"));
const ONLY = opt("only", "");
const JOB = opt("job", "");
/** ค่าหลักที่ลงแต้ม · (G4.40) --stat str = ลองลงค่าอื่นแทนค่าหลักของอาชีพ */
const MAIN_STAT: Record<Job, string> = { warrior: "str", novice: "str", mage: "int", archer: "dex", assassin: "agi", cleric: "int" };
const STAT = opt("stat", "") || undefined;
const { classHatRole } = await import(P("shared/src/data/equipment.ts"));
const { ASSASSIN_SKILL_BOOK, KNIFE_HOLD, KNIFE_MOVES } = await import(P("shared/src/data/assassin.ts"));
// (G5.129) Cleric: แต้มสกิลตามแผนนี้จนแต้มจริงของเลเวลหมด (สายพิพากษาที่ล่าคนเดียว + ฮีลตัวเอง) · --cleric-plan ใช้แผนอื่น · ลำดับโจมตี = แถบลัดเรียงซ้ายไปขวา
const { byId: CLERIC, book: CLERIC_BOOK } = await import(P("shared/src/data/cleric-plan.ts"));
const CLERIC_PLAN: [string, number][] = opt("cleric-plan", "lance:5,verdict:5,faith:5,stream:5,blessing:5,seal:5,sun:3,lance:10,verdict:10,spring:5")
  .split(",").map((s) => s.split(":")).map(([id, n]) => ["cleric." + id, Number(n)]);
const CLERIC_HUNT = ["cleric.sun", "cleric.verdict", "cleric.lance", "cleric.rupture", "cleric.stream"];
/** --cleric-power 42: ดาเมจของ 100% MATK (CLERIC_STATS.spellPower) แทนค่าจริง ไว้เทียบก่อนและหลัง */
if (opt("cleric-power", "")) (await import(P("shared/src/rules/cleric-stats.ts"))).CLERIC_STATS.spellPower = Number(opt("cleric-power", ""));
/** ฮีลตัวเองเมื่อ HP ต่ำกว่านี้ (%) · 0 = ไม่ฮีล */
const HEAL_AT = Number(opt("heal-at", "60"));
const LOAD = opt("load", "");
const SPOT = opt("spot", "");
const REPEAT = Math.max(1, Number(opt("repeat", "1")));
/** (ทดลองในตัวจำลองเท่านั้น) ขยายกลุ่มรอบจุดที่เลือก: บ้านของมอนในรัศมี 500 px ห่างจากจุดกลางกลุ่มเป็น F เท่า (ช่องว่างที่ใกล้ที่สุด) */
const SPREAD = Number(opt("spread", "1"));
/** จุดยืนที่กำหนดเอง "x,y" (เช่นจุดที่ทีม D วัด) · ใช้แทน --spot */
const AT = opt("at", "") ? opt("at", "").split(",").map(Number) as [number, number] : undefined;
/** เลเวลแทนค่าของแมพ (เช่น Lv 20 ในป่าโพรงไม้) · ใช้คู่ --only */
const LEVEL = Number(opt("level", "0"));
/**
 * (ข้อเสนอให้ทีม D ทดลองในตัวจำลองเท่านั้น) AUTO ของ Archer/Mage ถอยเมื่อมีมอนที่ไล่หรือง้างท่าเข้ามาใกล้กว่า KITE px:
 * เดินออกจากจุดกลางของมอนที่ใกล้ 220 px (ลองทิศหลบ ±45° ±90° ถ้าทิศตรงติดของหรือออกนอกวง AUTO) แล้วค่อยยิงต่อ
 * มอนทุกตัวในสองแมพนี้ไล่ช้ากว่าเดิน (ไล่สูงสุด 152 · เดิน 242)
 */
const KITE = Number(opt("kite", "0"));
/**
 * (ข้อเสนอให้ทีม D ทดลองในตัวจำลองเท่านั้น) ถอยนาน ๆ ครั้ง: "hp,count,pauseMs,dist" เช่น 50,2,4000,220
 * Archer/Mage ถอยครั้งเดียวเมื่อ HP ต่ำกว่า hp% และมีมอนที่ไล่หรือง้างท่า (เครื่องผู้เล่นเห็น mode) ใน 400 px อย่างน้อย count ตัว
 * เดินออกจากจุดกลางของพวกมัน dist px แล้วยิงต่อ · เว้น pauseMs ก่อนถอยครั้งต่อไป · Warrior ไม่ใช้
 */
/**
 * (G12.19 แชมป์ D ตัวจำลองเท่านั้น ค่าเริ่มเดิมไม่เปลี่ยน) เทียบเส้นยามานา: --mp-line N แทนเส้น MP ของ AUTO_DEFAULT
 * --stock N = ยาทุกขนาดที่ใช้ได้ N ขวด (HP เล็ก กลาง · Archer/Mage เพิ่ม MP เล็ก กลาง) แทนชุดยาปกติ ให้ไม่หมดกลางรอบ
 * --seed N = Math.random แบบกำหนดได้ เริ่มใหม่ทุกรอบด้วย N+ลำดับรอบ (สองฝั่งได้มอนเกิดเหมือนกันตอนเริ่ม แล้วแยกตามการตัดสินใจ)
 */
const MP_LINE = opt("mp-line", "") === "" ? undefined : Number(opt("mp-line", ""));
const STOCK = Number(opt("stock", "0"));
const SEED = opt("seed", "") === "" ? undefined : Number(opt("seed", ""));
function seedRandom(seed: number) {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const RETREAT = opt("retreat", "") ? opt("retreat", "").split(",").map(Number) as [number, number, number, number] : undefined;
/**
 * (G6.85 แชมป์ D) --step-back: ถอยของ AUTO จริง (client/src/logic/auto-step-back.ts ผ่าน huntOrder) แทน --retreat ของตัวจำลอง
 * ค่าเดียวกับ --retreat 50,2,4000,220 · เพิ่มตรวจขอบแมพ ประตู ตัวผู้เล่นชนของ เลี่ยงทางที่มอนเยอะ · ไม่รู้ว่าสกิลค้างอยู่ (busy=false)
 */
const STEP = args.includes("--step-back");
/**
 * (G6.96 แชมป์ ทีม H 25 ธ.ค.) ผู้เล่นใหม่ในทุ่งใบอ่อน
 * --load starter: Novice เลเวล --level (1–9) ของตั้งต้นจากเซฟจริง (ดาบ โล่ ยา HP MP เริ่มต้น) ไม่ลงแต้ม ไม่เรียนสกิลเพิ่ม (ฟันฉับ 1 ฟรี) · --learn เรียนด้วย
 * --fight basic|slash: สู้ฝูงที่ --at x,y (กลางฝูง) เองแบบคนกด: ตัวที่ไล่เราก่อน ไม่มีก็ตัวในฝูงที่ใกล้สุด · ตีปกติ หรือฟันฉับเมื่อพร้อม · auto = AUTO ของเกม (ค่าเดิม)
 * --potions none: ไม่กดยาเลย · ค่าเดิมกดตามเส้นของ AUTO (HP 55% MP 30%)
 * --revive: ล้มแล้วนอนรอ --down-ms (20 วินาที แทนกลับเมืองแล้วเดินมาใหม่) แล้วลุกที่จุดเริ่ม นับจำนวนครั้งที่ล้ม
 */
/** (G5.109) --skills archer.volley,archer.pierce: เรียนและใช้เฉพาะท่าเหล่านี้ (สายที่เน้นท่าเดียว) · ไม่ใส่ = ทุกท่า */
const SKILLS = opt("skills", "").split(",").filter(Boolean);
/** (G5.109) --volley-cooldown 0: คูลดาวน์สามศรไล่เงา (ms) แทนค่าจริง ไว้เทียบก่อนและหลัง */
if (opt("volley-cooldown", "") !== "") ARCHER_VOLLEY.cooldownMs = Number(opt("volley-cooldown", ""));
const FIGHT = opt("fight", "auto");
const POTIONS = opt("potions", "bag");
const LEARN = args.includes("--learn");
/**
 * (G4.38 แชมป์ ทีม H 28 ธ.ค. 2026) --skill-plan แผน.json: ลงแต้มสกิลตามแผนแทนการไล่ทีละระดับ {"warrior":[["warrior.thrust",5],["warrior.skill1",5]],…}
 * ลงตามลำดับจนแต้มจริงของเลเวลนั้นหมด (เซิร์ฟเวอร์ตรวจเงื่อนไข แผนผิดเงื่อนไข = หยุดด้วยข้อความ) และร่ายบัฟที่เรียนแบบ AUTO ของเกม (auto-buff.ts)
 * ไม่ใส่ = แบบเดิมทุกอย่าง (ไล่ทีละระดับตามท่าโจมตีของ AUTO ไม่ร่ายบัฟ)
 */
const PLAN_FILE = opt("skill-plan", "");
const SKILL_BUILD = PLAN_FILE ? JSON.parse((await import("node:fs")).readFileSync(PLAN_FILE, "utf8")) as Record<string, [string, number][]> : undefined;
/** (G6.96) --spend: ของตั้งต้นแต่ลงแต้มสเตตัสแบบ --build (ค่าเริ่ม main:2,vit:1) */
const SPEND = args.includes("--spend");
const REVIVE = args.includes("--revive");
const DOWN_MS = Number(opt("down-ms", "20000"));
/** ระยะจากกลางฝูงถึงจุดเริ่มของ --fight */
const START_DX = Number(opt("start-dx", "260"));
/** (G6.96) --turns 3:2,6:3 = ผลัดกันตี (เลเวลไม่เกิน:ตา) แทนค่าของแมพ · off = ปิด */
const TURNS_OPT = opt("turns", "");
const TURNS = TURNS_OPT === "" ? undefined : TURNS_OPT === "off" ? null : TURNS_OPT.split(",").map((s) => { const [l, t] = s.split(":").map(Number); return { upToLevel: l!, turns: t! }; });
/**
 * (G3.9 G6.93 แชมป์ ทีม H 25 ธ.ค.) --pack N,gap: ฝูงเลเวลเดียวกับผู้เล่น N ตัว (ตัวที่ใกล้จุดที่สุด) ล้อมวงรอบจุด ห่างกันข้างละ gap
 * บ้านใหม่ของฝูงอยู่ในวง (เกิดใหม่ในฝูง) · ผู้เล่นเริ่มนอกวง 300 px จากกลางฝูง · ใช้คู่ --spot quiet (บ้านที่เพื่อนบ้านน้อยสุด) ให้ฝูงไม่ปนตัวอื่น
 */
const PACK_OPT = opt("pack", "") ? opt("pack", "").split(",").map(Number) as [number, number] : undefined;
/** (G6.92) --max-aggro N: เพดานมอนที่เข้าตีก่อนต่อคน แทนค่าของแมพ (0 = ไม่จำกัด) */
const MAX_AGGRO = opt("max-aggro", "") === "" ? undefined : Number(opt("max-aggro", ""));
/**
 * (G3.10 G6.94 แชมป์ ทีม H 25 ธ.ค.) --duel: เหลือมอนเลเวลเท่าผู้เล่น (หรือใกล้สุด) ตัวเดียว ตัวอื่นตายไม่เกิดใหม่ · บ้านมอนห่างผู้เล่นราว 150 px
 * วัดต่อการฆ่าหนึ่งตัว: วินาทีจากฮิตแรกถึงตาย โล่แตก โล่ฟื้น มอนตีโดน · ชนิดสลับตามรอบ (--repeat) หรือเลือกด้วย --duel-type คำในรหัส
 * --before-g310: โล่แบบก่อน G3.10 (ฮิตลงโล่ก่อนทั้งหมด splitPct 100 ไม่ฟื้นหลังแตก) ไว้เทียบ · --job novice ใช้ Novice Lv 10 (ไม่เปลี่ยนอาชีพ)
 */
const DUEL = args.includes("--duel");
/** (G6.100) --no-loose: ตัวเดี่ยวและคู่ระหว่างฝูงตายตั้งแต่เริ่ม ไม่เกิดใหม่ (= ก่อน G6.100) · จุดยืนเลือกจากตัวในฝูงเท่านั้น สองแบบจึงยืนจุดเดียวกัน */
const NO_LOOSE = args.includes("--no-loose");
/** (G6.162) --help N = ตัวที่มาช่วยพร้อมกันไม่เกิน N แทนค่าของแมพ (0 = ไม่ช่วยกัน) */
const HELP = opt("help", "") === "" ? undefined : Number(opt("help", ""));
/** (G6.162) --help-before = กติกาช่วยกันก่อน 31 ธ.ค. (ระยะ 260 มา 3 ตัว ตัวเดี่ยวและคู่ไม่เรียกและไม่ช่วย) ไว้เทียบ */
const HELP_BEFORE = args.includes("--help-before");
const DUEL_TYPE = opt("duel-type", "");
/**
 * (G6.102 G4.31 แชมป์ ทีม H 26 ธ.ค. 2026) --roam: เดินล่าไปเรื่อย ๆ แบบคนเล่นเอง: วง AUTO เลื่อนตามตัว เลือกตัวใกล้สุดที่เลเวลห่างไม่เกิน --roam-up (2) ข้างบน
 * และ --roam-down (4) ข้างล่าง (ตัวที่ไล่เราอยู่ตีเสมอ) · --react N = ช้ากว่าเครื่อง N มิลลิวินาทีก่อนเลือกตัวใหม่ทุกครั้ง (คนเล่นราว 500)
 * --spot own = เริ่มกลางมอนเลเวลเดียวกับผู้เล่น · --aggro N = ระยะเข้าตีก่อนแทนค่าของแมพ (0 = ไม่ตีก่อน)
 * ผล strike: มอนที่เราฆ่า ได้ออกท่าอย่างน้อย 1 ครั้งก่อนตายกี่ % (made) โดนเรากี่ % (landed) เห็นเราก่อนโดนตีกี่ % (first)
 */
const ROAM = args.includes("--roam");
const ROAM_UP = Number(opt("roam-up", "2")), ROAM_DOWN = Number(opt("roam-down", "4"));
const REACT = Number(opt("react", "0"));
/** (G6.102) --kit = ของตั้งต้น + ยาที่ได้ตอนจบบทเรียน (HP 10 MP 10) · ใช้คู่ --load starter */
const KIT = args.includes("--kit");
const AGGRO = opt("aggro", "") === "" ? undefined : Number(opt("aggro", ""));
/** (G6.102) --rush N = ตัวที่เห็นก่อนวิ่งเข้าหาเร็วกี่เท่า แทนค่าของแมพ */
const RUSH = opt("rush", "") === "" ? undefined : Number(opt("rush", ""));
/** (G6.156) --respawn N = มอนทั้งแมพเกิดใหม่หลังตาย N มิลลิวินาที แทนค่าของแมพ · ผล back: มอนเกิดใหม่ใกล้ตัวเรา (450 px) กี่ตัวต่อนาที และกี่ตัวเกิดระหว่างที่ยังสู้อยู่ · idlePct: เวลาที่ไม่มีมอนสู้ด้วย */
const RESPAWN = opt("respawn", "") === "" ? undefined : Number(opt("respawn", ""));
/** (G6.157) --sight N,M = เห็นไกลขึ้น N และไล่ไกลขึ้น M พิกเซลต่อเลเวลมอน แทนค่าของแมพ */
const SIGHT = opt("sight", "") ? opt("sight", "").split(",").map(Number) : undefined;
/** (G4.31) --grow = เลเวลขึ้นระหว่างล่าแล้วลงแต้มสเตตัส (ค่าหลัก) และเรียนสกิลต่อทันที · ผล reached = วินาทีที่ถึงแต่ละเลเวล (base และ job) */
const GROW = args.includes("--grow");
const BEFORE_G310 = args.includes("--before-g310");
/** (G6.94) --shield-split N: ส่วนที่ลงโล่ระหว่างมีโล่ แทน SHIELD_FLOW.splitPct (ลองค่า) */
const SHIELD_SPLIT = opt("shield-split", "") === "" ? undefined : Number(opt("shield-split", ""));
const { SHIELD_FLOW } = await import(P("shared/src/data/group-combat.ts"));
if (BEFORE_G310) (SHIELD_FLOW as any).refillAfterStunMs = 1e12;
/**
 * (G12.36 แชมป์ 31 ธ.ค. 2026) --all-skills N: ทุกสกิลของอาชีพ (รวมติดตัว) ระดับ N (ไม่เกินสูงสุด) ใส่ในห้องตรง ๆ ไม่ผ่านแต้ม · ร่ายบัฟและฮีลด้วยกติกา AUTO จริง
 * --order slot = ลำดับสกิลก่อน G12.36 (ท่าแรกที่พร้อมตามช่อง · Archer ตามรายการเดิม) ไว้เทียบ · ค่าเริ่ม turns = ผลัดกันตามท่าที่ไม่ได้ใช้นานสุดและเก็บมานา
 * ผล castBySkill = จำนวนครั้งที่เซิร์ฟเวอร์ยืนยันต่อสกิล
 */
const ALL_SKILLS = Number(opt("all-skills", "0"));
/**
 * (G6.103 G6.104 แชมป์ ทีม A 1 ม.ค. 2027) --learn-all: ลงแต้มสกิลจริงของเลเวลนั้นไล่ทีละระดับ ทุกท่าโจมตี บัฟ ฮีล แล้วติดตัว จนแต้มหมด
 * (เซิร์ฟเวอร์ตรวจเงื่อนไขเอง) และ AUTO ร่ายทุกท่าที่เรียนรวมบัฟกับฮีลด้วยกติกาของเกม
 */
const LEARN_ALL = args.includes("--learn-all");
const ORDER = opt("order", "turns");
const { SkillTurns, skillsInTurn, buffsInTurn, saveForAid } = await import(P("client/src/logic/skill-turns.ts"));
const { dueHeal } = await import(P("client/src/logic/auto-buff.ts"));
const { CLASS_SKILLS, castableSkills, skillOf } = await import(P("shared/src/data/class-books.ts"));
const { BuffClock, dueBuff, instantBuff } = await import(P("client/src/logic/auto-buff.ts"));
const { isAutoBuff } = await import(P("client/src/logic/auto-hunt.ts"));
const { NOVICE_SKILL_BOOK } = await import(P("shared/src/data/novice-skills.ts"));
const { recordClassPathTalk } = await import(P("server/src/world/world-services.ts"));
const STEP_MS = 50;
const AUTO_EVERY = 3; // 150 ms (เกม 140 ms)
// (G4.29) แต้มและราคาต่อแต้มตามกฎจริงของเกม · --build main:2,vit:1 = แบ่งแต้มที่มีเป็นส่วน (main = ค่าหลักของอาชีพ)
const BUILD = opt("build", "main:2,vit:1").split(",").map((s) => s.split(":") as [string, string]);
function spend(stat: string, level: number): Record<string, number> {
  const total = novicePointsEarned(level), weights = BUILD.reduce((n, [, w]) => n + Number(w), 0);
  const out: Record<string, number> = {};
  let left = total;
  for (const [i, [name, w]] of BUILD.entries()) {
    const id = name === "main" ? stat : name;
    let budget = i === BUILD.length - 1 ? left : Math.min(left, Math.round(total * Number(w) / weights));
    let added = out[id] ?? 0;
    for (let cost = noviceRaiseCost(id, added, 1); cost <= budget; cost = noviceRaiseCost(id, added, 1)) { added++; budget -= cost; left -= cost; }
    if (added) out[id] = added;
  }
  return out;
}

/**
 * ของที่ผู้เล่นปกติมี (สมมติ บอกหัวหน้า):
 * Lv 20 ที่บันไดป่า: ชุดดรอปป่าโพรงไม้ Lv 15 ของอาชีพตัวเองครบทุกช่อง (มือหลัก มือรอง หัว ตัว ขา) · ลงแต้มหลัก 2 ส่วน VIT 1 ส่วน
 * Lv 15 ที่ป่าโพรงไม้: ชุดดรอปป่าโพรงไม้ Lv 10 + ซองธนูปีกโอ๊ก (ทุ่งใบอ่อน) · ลงแต้มแบบเดียวกัน
 * ยา: HP ขวดเล็ก 20 + ขวดกลาง 20 และยามานาขวดกลาง 20 (ทุกอาชีพ) · AUTO ใช้ขวดเล็กก่อนตามเกม
 * ของร้าน: ของฝึกหัดจากช่างตีเหล็กเท่านั้น (คนที่ดวงดรอปไม่ดี) · เปล่า: แบบทีม D ไม่มีของ ไม่ลงแต้ม ไม่มียา
 * ผลต่อรอบสุ่มต่างกัน (ห้องใช้ Math.random): กรณีก้ำกึ่งให้ใช้ --repeat
 */
function normalGear(job: Job, level: number): string[] {
  if (job === "cleric") job = "mage"; // คทา ตำรา และหมวกชุดเดียวกัน (allowsEquipment)
  // (G4.40) Assassin: เกมมีมีดคู่ชุดเดียว (มีดเงาจันทร์ Lv 10) จึงถือชุดนั้นทุกเลเวล · หมวก เสื้อ กางเกงแบบเดียวกับอาชีพอื่น
  // หมวกประจำอาชีพอื่นสวมไม่ได้ ใช้หมวกกลาง
  // (G6.103) Lv 30 ขึ้นไปมีมีดคู่ดรอปทุกขั้นแล้ว (cc wb ag)
  if (job === "assassin" && level >= 35) {
    const p = level >= 45 ? "ag" : level >= 40 ? "wb" : "cc";
    return [`${p}-dagger`, `${p}-dagger-off`, `${p}-crest`, `${p}-coat`, `${p}-legs`];
  }
  if (job === "assassin") return ["weapon.shade-dagger", "offhand.shade-dagger-red", ...normalGear("warrior", level).slice(2).map((id) => classHatRole(id) ? "hw-moss-crown" : id)];
  // (G6.94) Novice Lv 10: ของดรอปทุ่งใบอ่อนสายดาบ (ดาบและโล่นักตามรอย หมวกหนัง ชุดนักเดินทาง · หมวกโอ๊ก Lv 10 เป็นของ Warrior)
  if (job === "novice") return ["weapon.tracker-sword", "offhand.tracker-shield", "hat.leather-cap", "top.traveler-outfit", "bottom.traveler-pants"];
  // (G4.33) Lv 25 ขึ้นไป: ชุดดรอปของขั้นก่อนหน้า (ขั้นละ 5 เลเวล 20 25 30 35) เหมือน Lv 20 ที่ใส่ชุด Lv 15 · สูงสุดคือชุด Lv 40
  if (level >= 25) {
    const tier = Math.min(40, Math.floor(level / 5) * 5 - 5);
    if (tier === 20) return job === "warrior" ? ["fs-ember-blade", "fs-tide-wall", "fs-slate-helm", "fs-slate-vest", "fs-slate-legs"]
      : job === "mage" ? ["fs-ember-staff", "fs-tide-book", "fs-ember-hat", "fs-slate-vest", "fs-slate-legs"] : ["fs-ember-bow", "fs-ember-quiver", "fs-ember-hood", "fs-slate-vest", "fs-slate-legs"];
    const p = tier === 25 ? "wt" : tier === 30 ? "cc" : tier === 35 ? "wb" : "ag";
    // ซองธนูมีถึงขั้น 30 เท่านั้น ขั้นสูงกว่านั้น Archer ใช้ของขั้น 30 ต่อ
    const off = job === "warrior" ? `${p}-wall` : job === "mage" ? `${p}-book` : tier === 25 ? "wt-guard-quiver" : "cc-guard-quiver";
    return [`${p}-${job === "warrior" ? "saber" : job === "mage" ? "staff" : "bow"}`, off, `${p}-crest`, `${p}-coat`, `${p}-legs`];
  }
  if (level >= 15) {
    const body = "hw-slate-body", legs = "hw-slate-legs";
    if (job === "warrior") return ["hw-slate-saber", "hw-shale-wall", "hw-slate-helm", body, legs];
    if (job === "mage") return ["hw-slate-staff", "hw-slate-book", "hw-slate-hat", body, legs];
    return ["hw-slate-bow", "hw-slate-quiver", "hw-slate-hood", body, legs];
  }
  const body = "hw-fin-collar", legs = "hw-burr-knees", head = "hw-moss-crown";
  if (job === "warrior") return ["hw-wasp-foil", "hw-log-buckler", head, body, legs];
  if (job === "mage") return ["hw-fin-staff", "hw-mossring-book", head, body, legs];
  return ["hw-amberwing-bow", ITEM.oakQuiver, head, body, legs];
}
function loadouts(job: Job, level: number): Loadout[] {
  const stat = STAT ?? MAIN_STAT[job];
  const potions: [string, number][] = STOCK > 0
    ? [[ITEM.hpPotionS, STOCK], [ITEM.hpPotionM, STOCK], [ITEM.mpPotionS, STOCK], [ITEM.mpPotionM, STOCK]]
    : [[ITEM.hpPotionS, 20], [ITEM.hpPotionM, 20], [ITEM.mpPotionM, 20]];
  return [
    // แบบทีม D: ไม่มีอุปกรณ์ ไม่ลงแต้ม ไม่มียา (สกิลเรียนเหมือนกัน)
    { tag: "naked", points: {}, gear: [], potions: [] },
    { tag: "normal", points: spend(stat, level), gear: normalGear(job, level), potions },
    // แบบที่ทีม D วัด: ไม่มีของ ไม่ลงแต้ม แต่มียา HP 60 ขวด (ขวดเล็ก 30 ขวดกลาง 30)
    { tag: "d", points: {}, gear: [], potions: [[ITEM.hpPotionS, 30], [ITEM.hpPotionM, 30]] },
    // ขั้นต่ำของคนไม่มีดวงดรอป: ของฝึกหัดจากช่างตีเหล็ก (อาวุธ หมวก เสื้อ กางเกง) · แต้มและยาแบบเดียวกัน
    { tag: "shop", points: spend(stat, level), gear: [job === "assassin" ? "weapon.shade-dagger" : `weapon.training-${job === "mage" || job === "cleric" ? "staff" : job === "archer" ? "bow" : "sword"}`, "hat.training-cap", "top.training-shirt", "bottom.training-pants"], potions },
    // (G6.96) ของตั้งต้นที่เซฟให้เอง (ดาบ โล่ ยา) · ใช้เมื่อสั่ง --load starter เท่านั้น
    ...(LOAD === "starter" ? [{ tag: "starter" as const, points: SPEND ? spend(stat, level) : {}, gear: [], potions: KIT ? [[ITEM.hpPotionS, 10], [ITEM.mpPotionS, 10]] as [string, number][] : [] }] : []),
  ];
}

const tmp = mkdtempSync(path.join(tmpdir(), "upclass-fair-"));
const services = createDurableServices(path.join(tmp, "fair.sqlite"));
const app = createServer(services);
const server = await bootFreePort(app);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let seq = 0;
const rid = (p = "fair") => `${p}-${++seq}`;

/**
 * มอนในห้อง: บ้านและจำนวนเพื่อนบ้านในรัศมี 500 px · หนาแน่นสุด = มากสุด · ปกติ = มัธยฐาน
 * กลุ่มบนสุด = มอนเลเวลสูงสุดของแมพลบ 2 ขึ้นไป (จุดที่ตัวเลเวลตันฟาร์ม) ที่มีเพื่อนบ้านมากสุด
 */
function spotsOf(room: any, level = 0): Record<Exclude<Spot, "at">, Point & { n: number }> {
  const homes = [...room.state.monsters.keys()].filter((id: string) => !room.monster(id).def.loose).map((id: string) => { const b = room.monster(id); return { ...b.site as Point, level: b.def.level ?? 0 }; });
  const scored = homes.map((h) => ({ ...h, n: homes.filter((o) => Math.hypot(o.x - h.x, o.y - h.y) <= 500).length - 1 }));
  const sorted = [...scored].sort((a, b) => a.n - b.n || a.x - b.x || a.y - b.y);
  const top = Math.max(...homes.map((h) => h.level));
  const high = sorted.filter((h) => h.level >= top - 2);
  // (G4.31) own: มอนเลเวลใกล้ผู้เล่นที่มีพวกเลเวลใกล้กันรอบ ๆ มากสุด
  const near = Math.min(...homes.map((h) => Math.abs(h.level - level)));
  const own = sorted.filter((h) => Math.abs(h.level - level) <= Math.max(1, near))
    .map((h) => ({ ...h, peers: homes.filter((o) => Math.abs(o.level - level) <= 2 && Math.hypot(o.x - h.x, o.y - h.y) <= 900).length })).sort((a, b) => b.peers - a.peers)[0]!;
  return { dense: sorted[sorted.length - 1]!, normal: sorted[Math.floor(sorted.length / 2)]!, high: high[high.length - 1]!, quiet: sorted[0]!, own };
}

async function makeCharacter(spec: Spec, key: string): Promise<string> {
  const save = services.save as any;
  const prog = await save.loadOrCreatePlayer(key, "นักล่า");
  const grant = async (tag: string, toLevel: number, fromLevel: number, jobId: string, job: { jobLevel: number; jobExp: number }) => {
    let gained = 0;
    for (let L = fromLevel; L < toLevel; L++) gained += expToNextLevel(L);
    const next = applyJobExpGain(job.jobLevel, job.jobExp, jobExpFromBaseExp(gained), jobId);
    await save.applyKillReward({ rewardId: `fair:${key}:${tag}`, playerId: prog.playerId, expGained: gained, newLevel: toLevel, newExp: 0,
      jobExpGained: jobExpFromBaseExp(gained), newJobLevel: next.jobLevel, newJobExp: next.jobExp, rewardJobId: jobId });
  };
  // Novice ถึง Lv 10 แล้วเปลี่ยนอาชีพด้วยข้อความจริงในห้องทุ่ง · แมพล่าสุด = แมพที่จะล่า (ห้องรับเฉพาะตัวละครของแมพนั้น)
  // (G6.94) Job EXP ของ Novice ลงงานตั้งต้นของตัวละครจริง (hunter-trainee) · ชื่ออื่นเซฟไม่รับ Job EXP (Novice ค้าง Job 1)
  const start = await save.loadGrowth(prog.playerId);
  // (G6.96) Novice ต่ำกว่า Lv 10 หยุดที่เลเวลนั้น · Lv 1 ไม่ได้ EXP
  const to = spec.job === "novice" ? Math.min(10, spec.level) : 10;
  if (to > 1) await grant("to10", to, 1, start.jobId ?? "novice", start);
  await (services.world as any).setLastMap(prog.playerId, spec.map);
  if (spec.job !== "novice") {
  configureFieldRoom({ manualClock: { t: 1_000_000 }, arrivalGuardMs: 0 });
  const lobby = await server.createRoom(spec.room, {}) as any;
  const sdk = await server.sdk.joinById(lobby.roomId, { playerKey: key, name: "นักล่า" });
  const jobs: any[] = [];
  sdk.onMessage(S2C.changeJobResult, (m: any) => jobs.push(m));
  for (const t of Object.values(S2C)) if (t !== S2C.changeJobResult) sdk.onMessage(t as string, () => {});
  sdk.onMessage("*", () => {});
  await until(() => lobby.state.players.get(sdk.sessionId)?.level === 10, "Lv 10", 5000);
  // (G10.65) ต้องคุยกับครูนาเดียก่อน: บันทึกแถวเดียวกับที่ห้องเมืองบันทึกตอนคุยจริง
  await recordClassPathTalk(prog.playerId);
  sdk.send(C2S.changeJob, { requestId: rid("job"), jobId: spec.job });
  await until(() => jobs.length > 0, "เปลี่ยนอาชีพ", 5000);
  if (!jobs[0].ok) throw new Error(`เปลี่ยนอาชีพไม่ได้ ${JSON.stringify(jobs[0])}`);
  await sdk.leave(true);
  await sleep(50);
  }
  // เลเวลต่อถึงเป้าเป็นอาชีพนั้น (Job EXP จาก EXP ฐานแบบเดียวกับฆ่ามอน)
  if (spec.level > 10) await grant("toN", spec.level, 10, spec.job, await save.loadGrowth(prog.playerId));
  // ของในกระเป๋า: อุปกรณ์และยา (สวมทีหลังด้วยข้อความจริง)
  const items: [string, number][] = [...spec.load.gear.map((g) => [g, 1] as [string, number]), ...spec.load.potions];
  for (const [itemTypeId, qty] of items) {
    const id = `fair:${key}:${itemTypeId}`;
    const r = await save.commitPickup({ requestId: id, playerId: prog.playerId, dropId: id, itemTypeId, qty },
      { maxBagStacks: BAG_MAX_STACKS, maxStackQty: qty, stackable: !equipmentOf(itemTypeId), maxWeight: Infinity });
    if (!r.ok) throw new Error(`ให้ของ ${itemTypeId} ไม่ได้ ${r.reason}`);
  }
  return prog.playerId;
}

/** สกิลโจมตีที่ AUTO ใช้ของอาชีพนี้ ตามลำดับ (แถบลัดมีทุกท่าที่เรียน) */
function huntList(job: Job): string[] {
  // (G6.94) Novice: ท่าที่ AUTO ใช้ (ฟันฉับ โล่ผลัก) และติดตัวที่ช่วยตี · เรียนไล่ทีละระดับตามลำดับนี้
  if (job === "novice") return ["novice.slash", "novice.push", "novice.vigor", "novice.calm", "novice.body"];
  if (job === "archer") return [...ARCHER_HUNT_SKILLS];
  if (job === "assassin") return AUTO_DEFAULT_SKILLS.filter((id: string) => KNIFE_MOVES.has(id) && ASSASSIN_SKILL_BOOK.get(id)?.kind === "active");
  if (job === "cleric") return CLERIC_HUNT;
  if (job === "mage") return [...MAGE_SKILL_BOOK.keys()].filter((id: string) => isHuntSkill(id));
  return AUTO_DEFAULT_SKILLS.filter((id: string) => SKILL_BY_ID.has(id) && autoSkillOk(id));
}

async function runOne(spec: Spec, index: number) {
  // รหัสผู้เล่นมีความยาวจำกัด: ใช้ตัวย่อ (ลำดับรอบทำให้ไม่ซ้ำ)
  const key = `f${index}-${spec.map.slice(0, 6)}-${spec.job.slice(0, 2)}${spec.level}-${spec.load.tag}-${spec.spot}-k${KITE}r${RETREAT ? 1 : 0}${STEP ? "s" : ""}`;
  if (SEED !== undefined) seedRandom(SEED + index);
  const playerId = await makeCharacter(spec, key);
  const clock = { t: 2_000_000 };
  const packRule = packRuleFor(spec.map);
  configureFieldRoom({ manualClock: clock, arrivalGuardMs: 0, ...(spec.map === "meadow-01" ? { questLevelBands: true } : {}), ...(TURNS !== undefined ? { attackTurns: TURNS } : {}), ...(BEFORE_G310 ? { shieldSplitPct: 100 } : SHIELD_SPLIT !== undefined ? { shieldSplitPct: SHIELD_SPLIT } : {}), ...(MAX_AGGRO !== undefined || HELP_BEFORE || HELP !== undefined || AGGRO !== undefined || RUSH !== undefined || SIGHT !== undefined ? { monsterPack: { ...(packRule ?? PACK_DEFAULT), ...(MAX_AGGRO !== undefined ? { maxAggro: MAX_AGGRO } : {}), ...(HELP_BEFORE ? { helpRadius: 260, maxHelpers: spec.map === "meadow-01" ? 0 : 3 } : {}), ...(HELP !== undefined ? { maxHelpers: HELP } : {}), ...(AGGRO !== undefined ? { aggroRadius: AGGRO } : {}), ...(RUSH !== undefined ? { rush: RUSH } : {}), ...(SIGHT !== undefined ? { sightPerLevel: SIGHT[0]!, chasePerLevel: SIGHT[1]! } : {}) } } : {}) });
  const room = await server.createRoom(spec.room, {}) as any;
  if (HELP_BEFORE) for (const id of room.state.monsters.keys()) {
    const b = room.monster(id);
    if (!b.def.loose) continue;
    b.joinFight = () => false;
    if (b.pack) b.pack = { ...b.pack, callHelp: () => {} };
  }
  if (RESPAWN !== undefined) for (const id of room.state.monsters.keys()) { const b = room.monster(id); b.def = { ...b.def, respawnMs: RESPAWN }; }
  const sdk = await server.sdk.joinById(room.roomId, { playerKey: key, name: "นักล่า" });
  const p = watch(sdk) as any;
  const results: Record<string, any[]> = { equip: [], alloc: [], learn: [], use: [] };
  sdk.onMessage(S2C.equipResult, (m: any) => results.equip!.push(m));
  sdk.onMessage(S2C.allocateStatsResult, (m: any) => results.alloc!.push(m));
  sdk.onMessage(S2C.learnSkillsResult, (m: any) => results.learn!.push(m));
  sdk.onMessage(S2C.useItemResult, (m: any) => results.use!.push(m));
  const quiet = new Set<string>([S2C.equipResult, S2C.allocateStatsResult, S2C.learnSkillsResult, S2C.useItemResult, S2C.action, S2C.hit, S2C.reward, S2C.inventory, S2C.rejected, S2C.growth, S2C.pickupResult]);
  for (const t of Object.values(S2C)) if (!quiet.has(t as string)) sdk.onMessage(t as string, () => {});
  sdk.onMessage("*", () => {});
  await until(() => p.growths.length > 0 && p.inventories.length > 0, "growth และกระเป๋า", 5000);
  const sid = sdk.sessionId;
  const rt = room.runtimes.get(sid);
  const me = room.state.players.get(sid);
  if (me.level !== spec.level || (spec.job !== "novice" && rt.growth.jobId !== spec.job)) throw new Error(`ตัวละครไม่ตรง Lv${me.level} ${rt.growth.jobId}`);
  const tick = async (n = 1) => { for (let i = 0; i < n; i++) { room.advance(STEP_MS); await sleep(1); } };
  // ลงแต้มสเตตัส
  if (Object.keys(spec.load.points).length) {
    sdk.send(C2S.allocateStats, { requestId: rid("stat"), add: spec.load.points });
    await until(() => results.alloc!.length > 0, "ลงแต้ม", 5000);
    if (!results.alloc![0].ok) throw new Error(`ลงแต้มไม่ได้ ${JSON.stringify(results.alloc![0])}`);
  }
  // เรียนสกิล: ไล่ทีละ 1 ระดับตามลำดับท่าโจมตีของ AUTO วนจนแต้มหมด (เซิร์ฟเวอร์ตรวจเงื่อนไขเอง)
  const list = SKILLS.length ? huntList(spec.job).filter((id) => SKILLS.includes(id)) : huntList(spec.job);
  let ranks: Record<string, number> = { ...(p.growths.at(-1)!.skillRanks ?? {}) };
  if (LEARN_ALL) {
    const book = [...CLASS_SKILLS[spec.job].book.values()] as any[];
    const cast = castableSkills(spec.job).map((s: any) => s.id).filter((id: string) => autoSkillOk(id));
    const hunt = cast.filter((id: string) => !isAutoBuff(id)), rest = cast.filter((id: string) => isAutoBuff(id));
    const order = [...hunt, ...rest, ...book.map((s) => s.id).filter((id: string) => !cast.includes(id))];
    for (let any = true; any && (p.growths.at(-1)!.skillPoints ?? 0) > 0;) {
      any = false;
      for (const id of order) {
        if ((p.growths.at(-1)!.skillPoints ?? 0) <= 0) break;
        if ((ranks[id] ?? 0) >= (book.find((s) => s.id === id)?.maxRank ?? 99)) continue;
        const before = results.learn!.length;
        sdk.send(C2S.learnSkills, { requestId: rid("learn"), ranks: { [id]: (ranks[id] ?? 0) + 1 } });
        await until(() => results.learn!.length > before, "เรียนสกิล", 5000);
        const r = results.learn!.at(-1);
        if (!r.ok) continue;
        ranks = { ...r.growth.skillRanks }; any = true;
        await until(() => (p.growths.at(-1)!.skillRanks?.[id] ?? 0) === ranks[id], "growth หลังเรียน", 5000).catch(() => {});
      }
    }
    list.length = 0;
    list.push(...hunt);
  }
  for (const [id, to] of LEARN_ALL ? [] : SKILL_BUILD?.[spec.job] ?? (spec.job === "cleric" && !SKILLS.length && spec.load.tag !== "naked" ? CLERIC_PLAN : [])) {
    const left = p.growths.at(-1)!.skillPoints ?? 0, now = ranks[id] ?? 0, want = Math.min(to, now + left);
    if (left <= 0) break;
    if (want <= now) continue;
    const before = results.learn!.length;
    sdk.send(C2S.learnSkills, { requestId: rid("learn"), ranks: { [id]: want } });
    await until(() => results.learn!.length > before, "เรียนสกิลตามแผน", 5000);
    const r = results.learn!.at(-1);
    if (!r.ok) throw new Error(`แผนสกิลผิด ${id} ${want}: ${r.reason}`);
    ranks = { ...r.growth.skillRanks };
    await until(() => (p.growths.at(-1)!.skillRanks?.[id] ?? 0) === ranks[id], "growth หลังเรียน", 5000);
  }
  for (let round = 0; !SKILL_BUILD && !LEARN_ALL && spec.job !== "cleric" && round < 12 && (spec.load.tag !== "starter" || LEARN) && (p.growths.at(-1)!.skillPoints ?? 0) > 0; round++) {
    let any = false;
    for (const id of list) {
      if ((p.growths.at(-1)!.skillPoints ?? 0) <= 0) break;
      const before = results.learn!.length;
      sdk.send(C2S.learnSkills, { requestId: rid("learn"), ranks: { [id]: (ranks[id] ?? 0) + 1 } });
      await until(() => results.learn!.length > before, "เรียนสกิล", 5000);
      const r = results.learn!.at(-1);
      if (r.ok) { ranks = { ...r.growth.skillRanks }; any = true; await until(() => (p.growths.at(-1)!.skillRanks?.[id] ?? 0) === ranks[id], "growth หลังเรียน", 5000).catch(() => {}); }
    }
    if (!any) break;
  }
  if (process.env.FAIR_DEBUG) console.error("learn", JSON.stringify({ points: p.growths.at(-1)!.skillPoints, jobLevel: p.growths.at(-1)!.jobLevel, jobId: rt.growth.jobId, first: results.learn!.slice(0, 3) }).slice(0, 600));
  // สวมอุปกรณ์ (Novice: ชิ้นที่สวมไม่ได้ข้ามไปและบอกในผล)
  const skippedGear: string[] = [];
  for (const g of spec.load.gear) {
    const stack = p.inventories.at(-1)!.stacks.find((s: any) => s.itemTypeId === g);
    if (!stack) throw new Error(`ไม่มี ${g} ในกระเป๋า`);
    const before = results.equip!.length;
    sdk.send(C2S.equip, { requestId: rid("equip"), stackId: stack.stackId });
    await until(() => results.equip!.length > before, "สวมของ", 5000);
    if (!results.equip!.at(-1).ok && spec.job === "novice") { skippedGear.push(g); continue; }
    if (!results.equip!.at(-1).ok) throw new Error(`สวม ${g} ไม่ได้ ${JSON.stringify(results.equip!.at(-1))}`);
    await until(() => !p.inventories.at(-1)!.stacks.some((s: any) => s.stackId === stack.stackId), "กระเป๋าหลังสวม", 5000).catch(() => {});
  }
  if (ALL_SKILLS > 0) {
    const all = [...CLASS_SKILLS[spec.job].book.values()].map((s: any) => [s.id, Math.min(ALL_SKILLS, s.maxRank)]);
    Object.assign(rt.growth.record.skillsLearned, Object.fromEntries(all));
    ranks = { ...ranks, ...Object.fromEntries(all) };
    list.length = 0;
    list.push(...castableSkills(spec.job).map((s: any) => s.id).filter((id: string) => autoSkillOk(id) && !isAutoBuff(id)));
  }
  await tick(4);
  if (NO_LOOSE) for (const id of room.state.monsters.keys()) { const b = room.monster(id); if (b.def.loose) b.die(1e15); }
  // เริ่มที่จุด (เลือดและมานาเต็มเหมือนเดินมาถึง)
  const spot = spec.spot === "at" ? { x: AT![0], y: AT![1], n: 0 } : spotsOf(room, spec.level)[spec.spot];
  spot.n = [...room.state.monsters.keys()].filter((id: string) => { const s = room.monster(id).site; return Math.hypot(s.x - spot.x, s.y - spot.y) <= 500; }).length - (spec.spot === "at" ? 0 : 1);
  const world = room.cfg.collision;
  const group = [...room.state.monsters.keys()].map((id: string) => room.monster(id)).filter((b: any) => Math.hypot(b.site.x - spot.x, b.site.y - spot.y) <= 500);
  const before500 = group.length - 1;
  if (SPREAD !== 1) {
    const cx = group.reduce((s: number, b: any) => s + b.site.x, 0) / group.length, cy = group.reduce((s: number, b: any) => s + b.site.y, 0) / group.length;
    for (const b of group as any[]) {
      const p = nearestFree(world, cx + (b.site.x - cx) * SPREAD, cy + (b.site.y - cy) * SPREAD, b.def.bodyRadius);
      b.site = p; b.home = p; b.state.x = p.x; b.state.y = p.y;
    }
    spot.x = cx + (spot.x - cx) * SPREAD; spot.y = cy + (spot.y - cy) * SPREAD;
  }
  let packIds: string[] = [];
  if (PACK_OPT) {
    const [n, gap] = PACK_OPT;
    const all = [...room.state.monsters.keys()].map((id: string) => room.monster(id));
    const gapOf = (b: any) => Math.abs((b.def.level ?? 0) - spec.level);
    const pick = all.sort((a: any, b: any) => gapOf(a) - gapOf(b) || Math.hypot(a.site.x - spot.x, a.site.y - spot.y) - Math.hypot(b.site.x - spot.x, b.site.y - spot.y)).slice(0, n);
    const ring = n > 1 ? gap / (2 * Math.sin(Math.PI / n)) : 0;
    pick.forEach((b: any, j: number) => {
      const q = nearestFree(world, spot.x + ring * Math.cos((2 * Math.PI * j) / n), spot.y + ring * Math.sin((2 * Math.PI * j) / n), b.def.bodyRadius);
      b.site = q; b.home = q; b.state.x = q.x; b.state.y = q.y;
    });
    packIds = pick.map((b: any) => b.id);
  }
  let duel: { id: string; type: string; level: number; hp: number; shield: number; types: number } | undefined;
  if (DUEL) {
    const all = [...room.state.monsters.keys()].map((id: string) => room.monster(id));
    const gap = (b: any) => Math.abs((b.def.level ?? 0) - spec.level);
    const pool = all.filter((b: any) => !DUEL_TYPE || String(b.def.typeId).includes(DUEL_TYPE));
    const least = Math.min(...pool.map(gap));
    const types = [...new Set(pool.filter((b: any) => gap(b) === least).map((b: any) => String(b.def.typeId)))].sort();
    const type = types[(spec.rep ?? 0) % types.length]!;
    const pick = pool.filter((b: any) => gap(b) === least && b.def.typeId === type)
      .sort((a: any, b: any) => Math.hypot(a.site.x - spot.x, a.site.y - spot.y) - Math.hypot(b.site.x - spot.x, b.site.y - spot.y))[0];
    for (const b of all) if (b !== pick) b.die(1e15);
    const q = nearestFree(world, spot.x + 220, spot.y, pick.def.bodyRadius);
    pick.site = q; pick.home = q; pick.state.x = q.x; pick.state.y = q.y;
    duel = { id: pick.id, type, level: pick.def.level ?? 0, hp: pick.state.maxHp, shield: pick.state.shieldMax ?? 0, types: types.length };
  }
  const homesNow = [...room.state.monsters.keys()].map((id: string) => room.monster(id).site);
  const after500 = homesNow.filter((h: Point) => Math.hypot(h.x - spot.x, h.y - spot.y) <= 500).length - 1;
  if (spec.spot === "at") { me.x = spot.x; me.y = spot.y; } else { me.x = spot.x + 70; me.y = spot.y + 40; }
  // (G6.96) สู้ฝูงเอง: ตัวในฝูง = บ้านห่างกลางฝูงไม่เกิน 320 px · เริ่มนอกฝูง
  const packOf = FIGHT !== "auto" ? [...room.state.monsters.keys()].filter((id: string) => { const s = room.monster(id).site; return Math.hypot(s.x - spot.x, s.y - spot.y) <= 320; }) : [];
  if (FIGHT !== "auto") { const q = nearestFree(world, spot.x + START_DX, spot.y, PLAYER.bodyRadius); me.x = q.x; me.y = q.y; }
  if (process.env.FAIR_DEBUG) for (const id of packOf) { const b = room.monster(id); console.error("pack", id, b.def.typeId, "Lv", b.def.level, "hp", b.state.maxHp, "sh", b.state.shieldMax, "atk", JSON.stringify(b.def.attackCycle?.map((s: any) => [s.move.moveId, s.triggerRange, s.move.cooldownMs, s.move.beats?.[0]?.atMs, s.move.beats?.[0]?.damage ?? s.move.damage])).slice(0, 300), "chase", b.def.chaseSpeed, "aggro", b.def.aggroRadius); }
  if (PACK_OPT) { const q = nearestFree(world, spot.x + 300, spot.y, PLAYER.bodyRadius); me.x = q.x; me.y = q.y; }
  me.hp = me.maxHp; rt.growth.mp = rt.growth.maxMp;
  // (G4.49) มานาที่จ่ายและได้คืนจริง (ฟื้น คืนจากสกิล และยา) อ่านจากค่าของเซิร์ฟเวอร์ทุกครั้งที่เปลี่ยน
  const mana = { spent: 0, gained: 0, now: rt.growth.mp as number };
  Object.defineProperty(rt.growth, "mp", { configurable: true, enumerable: true, get: () => mana.now, set: (v: number) => { if (v < mana.now) mana.spent += mana.now - v; else mana.gained += v - mana.now; mana.now = v; } });
  const stats = { atk: 0, def: 0, maxHp: me.maxHp, maxMp: rt.growth.maxMp };
  {
    const { seatCombatStats } = await import(P("server/src/growth/combat-stats.ts"));
    const c = seatCombatStats(rt.growth, me.level);
    stats.atk = spec.job === "mage" || spec.job === "cleric" ? c.matk : c.atk; stats.def = c.def;
  }
  await tick(2);
  const grid = new RouteGrid(world, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
  const sight = collisionFor(room.fieldLayout.id, world);
  const water = waterBetween(room.fieldLayout.id);
  const anchor = { x: me.x, y: me.y };
  // หน้าต่าง AUTO ติ๊กมอนทุกชนิดของแมพไว้ให้ (autoLiveChoice กับชนิดในแมพ) = ตีทุกตัว
  const types = new Set<string>();
  room.state.monsters.forEach((m: any) => types.add(m.typeId));
  const config = { ...AUTO_DEFAULT, ...(MP_LINE !== undefined ? { mp: MP_LINE } : {}), targets: [...types] };
  const job = spec.job;
  const buffClock = new BuffClock(), buffsCast: Record<string, number> = {};
  const allBuffs = SKILL_BUILD || ALL_SKILLS > 0 || LEARN_ALL ? Object.keys(ranks).filter((id) => ranks[id]! > 0 && isAutoBuff(id)) : [];
  const backoff = new Map<string, number>();
  let focus: string | undefined;
  let follower: InstanceType<typeof RouteFollower> | undefined;
  let goal: Point | undefined;
  let goalGap = 0;
  let input = { x: 0, y: 0 };
  let inputSeq = 0;
  const turns = new SkillTurns(), asked = new Map<string, string>(), castBySkill: Record<string, number> = {};
  let actionsSeen = p.actions.length; let rejectsSeen = p.rejected.length;
  const refusals: Record<string, number> = {};
  const sendInput = (x: number, y: number) => {
    if (x === input.x && y === input.y) return;
    input = { x, y };
    sdk.send(C2S.input, { seq: ++inputSeq, moveX: x, moveY: y });
  };
  const rewardsAt = p.rewards.length;
  // ของในกระเป๋าก่อนล่า (เงิน = บรรทัด wallet) · หลังจบ: ส่วนที่เพิ่มคิดราคารับซื้อ ยาที่ใช้คิดราคาร้านยา
  const counts = () => { const m = new Map<string, number>(); for (const s of p.inventories.at(-1)!.stacks) m.set(s.itemTypeId, (m.get(s.itemTypeId) ?? 0) + s.qty); return m; };
  const bag0 = counts();
  const usedBy = new Map<string, number>();
  const hitsAt = p.hits.length;
  const actionsAt = p.actions.length;
  const used = { hp: 0, mp: 0 };
  let usedSeen = 0;
  // ช่วงมานาไม่พอ: รอบ AUTO ที่เรียนท่าโจมตีไว้แต่ไม่มีท่าไหนจ่ายมานาไหวเลย (ไม่นับคูลดาวน์)
  let autoTicks = 0, mpOutTicks = 0;
  let lowest = me.hp, lowestAt = 0, diedAt: number | undefined;
  let engagedMax = 0, engagedSum = 0, engagedTicks = 0, kites = 0, retreats = 0, retreatUntil = 0, retreatGoal: Point | undefined;
  // ระยะถึงมอนที่สู้กับเราอยู่ตัวที่ใกล้สุด (เฉพาะช่วงที่มีมอนเล็งเรา)
  let nearSum = 0, nearTicks = 0, nearInside = 0;
  let stepGoal: Point | undefined, stepAt = 0, stepUntil = 0;
  const gates = (room.fieldLayout.links ?? []).filter((l: any) => l.to);
  const T = MINUTES * 60_000;
  const t0 = clock.t;
  // (G6.94) การสู้กับมอนตัวเดียว: เริ่มที่ฮิตแรกของเรา จบที่มอนตาย
  type Fight = { t0: number; refills: number; breaks: number; landed: number; taken: number; secs?: number };
  const fights: Fight[] = [];
  let fight: Fight | undefined, duelSeen = p.hits.length, duelShield = duel?.shield ?? 0;
  const deaths: number[] = [];
  let downUntil: number | undefined, packClearAt: number | undefined;
  // (G6.102) ท่าที่มอนออกจบก่อนตาย · อ่านจากสมองมอนตรง ๆ ทุกก้าวเวลา
  type Life = { seq: number; made: number; landed: number; first: boolean; alive: boolean; attack: any };
  const lives = new Map<string, Life>();
  const killed: (Life & { loose: boolean; typeId: string })[] = [];
  const watchLives = (before: boolean) => {
    for (const id of room.state.monsters.keys()) {
      const b = room.monster(id);
      let l = lives.get(id);
      if (!l || l.seq !== b.spawnSeq) { l = { seq: b.spawnSeq, made: 0, landed: 0, first: false, alive: b.alive, attack: null }; lives.set(id, l); }
      if (before) { l.attack = b.attack; l.alive = b.alive; continue; }
      if (l.attack && b.attack !== l.attack && clock.t >= l.attack.resolvesAt && (b.alive || l.attack.landed !== undefined)) { l.made++; if (l.attack.landed) l.landed++; }
      if (b.alive && b.targetSession === sid && b.damageBy.size === 0) l.first = true;
      if (l.alive && !b.alive) killed.push({ ...l, loose: !!b.def.loose, typeId: String(b.def.typeId) });
    }
  };
  let reactUntil = 0;
  const aids: Record<string, number> = {}, healed: Record<string, number> = {}, lightCasts: Record<string, number> = {};
  sdk.onMessage("cleric.light", (e: any) => { if (e.kind === "cast" && e.actor === sid) lightCasts[e.id] = (lightCasts[e.id] ?? 0) + 1; if (e.kind === "aid" && e.actor === sid && e.value > 0) healed[e.id.slice(7)] = (healed[e.id.slice(7)] ?? 0) + e.value; });
  const reached: Record<string, number> = {}, reachedJob: Record<string, number> = {};
  let growWait = 0, lastLv = me.level, lastJob = rt.growth.jobLevel, growId = 0;
  const mainStat = STAT ?? MAIN_STAT[spec.job];
  const grow = (now: number) => {
    if (me.level > lastLv) { lastLv = me.level; reached[lastLv] = Math.round((now - t0) / 1000); }
    if (rt.growth.jobLevel > lastJob) { lastJob = rt.growth.jobLevel; reachedJob[lastJob] = Math.round((now - t0) / 1000); }
    if (!GROW || now < growWait) return;
    growWait = now + 500;
    const g = p.growths.at(-1)!;
    ranks = { ...ranks, ...(g.skillRanks ?? {}) };
    if ((g.statPoints ?? 0) >= noviceRaiseCost(mainStat, g.statsAdded?.[mainStat] ?? 0, 1)) sdk.send(C2S.allocateStats, { requestId: rid("grow"), add: { [mainStat]: 1 } });
    if ((g.skillPoints ?? 0) > 0) { const id = list[growId++ % list.length]!; sdk.send(C2S.learnSkills, { requestId: rid("grow"), ranks: { [id]: (ranks[id] ?? 0) + 1 } }); }
  };
  const packDown = new Set<string>();
  const seqs = new Map<string, number>();
  let backNear = 0, backInFight = 0;
  for (let step = 0; clock.t - t0 < T; step++) {
    const now = clock.t;
    if (me.hp <= 0) {
      if (!REVIVE) { diedAt = now - t0; break; }
      // (G6.96) ล้ม: นอนรอแทนกลับเมืองและเดินมาใหม่ แล้วลุกที่จุดเริ่ม HP มานาเต็ม
      if (downUntil === undefined) { deaths.push(now - t0); downUntil = now + DOWN_MS; sendInput(0, 0); goal = undefined; follower = undefined; focus = undefined; }
      if (now < downUntil) { await tick(1); continue; }
      downUntil = undefined;
      room.standUp(rt);
      me.x = anchor.x; me.y = anchor.y;
      await tick(1);
      continue;
    }
    if (packOf.length && packClearAt === undefined && !deaths.length) {
      for (const id of packOf) if (!room.monster(id).alive) packDown.add(id);
      if (packDown.size === packOf.length) packClearAt = now - t0;
    }
    if (me.hp < lowest) { lowest = me.hp; lowestAt = now - t0; }
    let engaged = 0;
    for (const id of room.state.monsters.keys()) {
      const b = room.monster(id);
      if (b.alive && b.targetSession === sid) engaged++;
    }
    engagedMax = Math.max(engagedMax, engaged);
    for (const id of room.state.monsters.keys()) {
      const b = room.monster(id), was = seqs.get(id);
      if (was === b.spawnSeq) continue;
      seqs.set(id, b.spawnSeq);
      if (was !== undefined && Math.hypot(b.state.x - me.x, b.state.y - me.y) <= 450) { backNear++; if (engaged > 0) backInFight++; }
    }
    if (engaged > 0) {
      let best = Infinity;
      for (const id of room.state.monsters.keys()) { const b = room.monster(id); if (b.alive && b.targetSession === sid) best = Math.min(best, Math.hypot(b.state.x - me.x, b.state.y - me.y)); }
      nearSum += best; nearTicks++;
      if (best <= 200) nearInside++;
    }
    engagedSum += engaged; engagedTicks++;
    for (; usedSeen < results.use!.length; usedSeen++) {
      const r = results.use![usedSeen];
      if (r.ok) { if (String(r.itemTypeId).includes("mp")) used.mp++; else used.hp++; usedBy.set(r.itemTypeId, (usedBy.get(r.itemTypeId) ?? 0) + 1); }
    }
    if (step % AUTO_EVERY === 0 && now >= reactUntil) {
      if (ROAM) { anchor.x = me.x; anchor.y = me.y; }
      const bag = p.inventories.at(-1)!.stacks;
      const mp = rt.growth.mp, maxMp = rt.growth.maxMp;
      const supplies = huntSupplies(config, { hp: me.hp, maxHp: me.maxHp }, mp, maxMp, bag);
      if (POTIONS !== "none" && supplies.use && now >= (backoff.get("potion:" + supplies.use) ?? 0)) {
        sdk.send(C2S.useItem, { requestId: rid("use"), itemTypeId: supplies.use });
        backoff.set("potion:" + supplies.use, now + 300);
      }
      const learned = (id: string) => (ranks[id] ?? 0) > 0;
      const costOf = (id: string) => skillMpCost(id, ranks[id] ?? 1);
      let skills = list.filter(learned);
      const payable = (id: string) => {
        if (job === "archer") return ARCHER_SKILL_BOOK.has(id) && mp >= costOf(id);
        if (job === "mage") { const s = trialMageAttack(id, ranks[id] ?? MAGE_SKILL_BOOK.get(id)?.startRank ?? 0); return !!s && !s.support && mp >= costOf(id); }
        if (job === "novice") { const s = NOVICE_SKILL_BOOK.get(id); return !!s && s.kind === "active" && mp >= costOf(id); }
        if (job === "assassin") return ASSASSIN_SKILL_BOOK.has(id) && mp >= costOf(id);
        return mp >= costOf(id);
      };
      autoTicks++;
      if (skills.length > 0 && !skills.some(payable)) mpOutTicks++;
      for (; actionsSeen < p.actions.length; actionsSeen++) {
        const a = p.actions[actionsSeen], id = asked.get(a.requestId);
        if (id) { turns.acted(id); buffClock.acted({ moveId: id, resolvesAt: now }, ranks[id]); castBySkill[id] = (castBySkill[id] ?? 0) + 1; }
      }
      // ท่าที่ห้องปฏิเสธ: พักเหมือนเกมจริง (onRejected → AutoControl.refused)
      for (; rejectsSeen < p.rejected.length; rejectsSeen++) {
        const r = p.rejected[rejectsSeen], id = asked.get(r.requestId);
        if (id) { turns.refused(id, now, r.reason); const why = `${id} ${r.reason}`; refusals[why] = (refusals[why] ?? 0) + 1; }
      }
      const turnScene = { turns, now, mp, maxMp, basic: config.basic, cost: (id: string) => skillOf(id)?.mpCost ?? 0,
        cooled: (id: string) => now >= (backoff.get(id) ?? 0) && now >= (rt.skillReadyAt.get(job === "novice" ? (NOVICE_SKILL_BOOK.get(id)?.move ?? id) : trialMageCooldownId(id)) ?? 0) - 100 };
      const buffIds = ORDER === "turns" ? buffsInTurn(allBuffs, skills, turnScene) : allBuffs;
      if (ORDER === "turns") skills = skillsInTurn(skills, turnScene);
      else if (job === "archer") skills = [...skills].sort((a, b) => ARCHER_HUNT_SKILLS.indexOf(a) - ARCHER_HUNT_SKILLS.indexOf(b));
      let ready = skills.flatMap((id) => {
        if (now < (backoff.get(id) ?? 0)) return [];
        const cd = rt.skillReadyAt.get(job === "novice" ? (NOVICE_SKILL_BOOK.get(id)?.move ?? id) : trialMageCooldownId(id)) ?? 0;
        if (now < cd - 100) return [];
        if (job === "archer") { const s = ARCHER_SKILL_BOOK.get(id); return s && mp >= costOf(id) ? [{ id, reach: Infinity }] : []; }
        if (job === "mage") { const s = trialMageAttack(id, ranks[id] ?? MAGE_SKILL_BOOK.get(id)?.startRank ?? 0); return s && !s.support && mp >= costOf(id) ? [{ id, reach: Infinity }] : []; }
        if (job === "assassin") { const s = ASSASSIN_SKILL_BOOK.get(id), mv = getMove(id); return s && mv && mp >= costOf(id) ? [{ id, reach: skillReach(mv) }] : []; }
        if (job === "cleric") return mp >= costOf(id) ? [{ id, reach: Infinity }] : [];
        if (job === "novice") {
          const s = NOVICE_SKILL_BOOK.get(id), mv = s?.move ? getMove(s.move) : undefined;
          return s && s.kind === "active" && mv && mp >= costOf(id) ? [{ id, reach: skillReach(mv) }] : [];
        }
        const move = getMove(id);
        return move && mp >= costOf(id) ? [{ id, reach: skillReach(move) }] : [];
      });
      const mobs: any[] = [];
      room.state.monsters.forEach((m: any) => {
        if (m.mode === "dead" || m.hp <= 0) return;
        if (ROAM && (m.level > me.level + ROAM_UP || m.level < me.level - ROAM_DOWN) && room.monster(m.id)?.targetSession !== sid) return;
        mobs.push(m);
      });
      if (REACT > 0 && focus && !mobs.some((m) => m.id === focus)) { focus = undefined; reactUntil = now + REACT; sendInput(0, 0); goal = undefined; follower = undefined; continue; }
      const drops: any[] = [];
      room.state.drops.forEach((d: any, id: string) => {
        if (d.priorityOwnerId && d.priorityOwnerId !== playerId && now < d.priorityUntil) return;
        drops.push({ id, x: d.x, y: d.y, gear: !!equipmentOf(d.itemTypeId) });
      });
      if (stepGoal && stepBackDone(stepGoal, stepAt, me, now)) stepGoal = undefined;
      const stepBack = STEP && job !== "warrior" ? { ranged: true, hp: me.hp, maxHp: me.maxHp, now, until: stepUntil, busy: false, goal: stepGoal,
        reachable: (a: Point, b: Point) => stepReachable(sight, water, gates, a, b) } : undefined;
      const plan = (): any => FIGHT !== "auto" ? (() => {
        // (G6.96) คนกดเอง: ตัวที่ไล่เราก่อน ไม่มีก็ตัวในฝูงที่ใกล้สุด · ฟันฉับเมื่อพร้อม (--fight slash) ไม่งั้นตีปกติ (ระยะ 132 เท่า AUTO)
        const near = (m: any) => Math.hypot(m.x - me.x, m.y - me.y);
        const onMe = mobs.filter((m) => room.monster(m.id)?.targetSession === sid);
        const pool = (onMe.length ? onMe : mobs.filter((m) => packOf.includes(m.id))).sort((a, b) => near(a) - near(b));
        const t = pool[0];
        if (!t) return { kind: "wait" };
        const slash = FIGHT === "slash" ? ready.find((r: any) => r.id === "novice.slash") : undefined;
        if (slash && near(t) <= slash.reach - 10) return { kind: "attack", target: t, skill: "novice.slash" };
        if (near(t) <= 132) return { kind: "attack", target: t };
        return { kind: "approach", id: t.id, point: { x: t.x, y: t.y }, gap: 100 };
      })() : huntOrder({
        me, anchor, config, contested: () => false, ...(job === "assassin" ? { melee: KNIFE_HOLD.auto } : {}), mage: job === "mage" || job === "cleric", archer: job === "archer", archerReach: job === "archer" ? archerRange(me, now) : undefined,
        mobs, drops, ready, focus, avoid: (id: string) => now < (backoff.get("avoid:" + id) ?? 0),
        clear: (q: Point) => lineOfSight(sight, me, q), water, stepBack,
      });
      let order: any = plan();
      const care = { now, serverNow: now, me, mp, rank: (id: string) => ranks[id] ?? 0, foe: undefined as number | undefined, clock: buffClock,
        ready: (id: string) => now >= (rt.skillReadyAt.get(id) ?? 0) && now >= (id === "archer.burst" ? me.burstReadyAt : id === "archer.roots" ? me.rootsReadyAt : id === "archer.wing" ? me.wingReadyAt : 0) };
      if (ORDER === "turns" && order.kind === "attack" && order.skill && buffIds.length) {
        const rich = { ...care, mp: Infinity, foe: Math.hypot(order.target.x - me.x, order.target.y - me.y) };
        const heal = dueHeal(buffIds, rich, config.hp)?.skill;
        if (saveForAid(heal ?? dueBuff(buffIds, rich), order.skill, !!heal, turnScene)) { ready = []; order = plan(); }
      }
      if (ALL_SKILLS > 0 || LEARN_ALL) {
        const heal = dueHeal(buffIds, care, config.hp)?.skill;
        if (heal) {
          const requestId = rid("heal");
          asked.set(requestId, heal);
          sdk.send(C2S.attack, { requestId, kind: "skill", skillId: heal, targetId: sid, aimX: me.x + 50, aimY: me.y });
          buffClock.asked(heal, now);
          sendInput(0, 0); goal = undefined; follower = undefined; await tick(1); continue;
        }
      }
      if (order.kind === "approach" && order.id === STEP_BACK_ID && !stepGoal) { stepGoal = order.point; stepAt = now; stepUntil = now + STEP_BACK.pauseMs; retreats++; }
      if (KITE > 0 && job !== "warrior" && order.kind !== "pickup") {
        // มอนที่กำลังไล่หรือง้างท่า (เครื่องผู้เล่นเห็น mode) และอยู่ใกล้กว่า KITE · ตัวที่ยืนเฉยไม่นับ
        const close = mobs.filter((m) => (m.mode === "chase" || m.mode === "windup") && Math.hypot(m.x - me.x, m.y - me.y) < KITE);
        if (close.length) {
          const cx = close.reduce((s, m) => s + m.x, 0) / close.length, cy = close.reduce((s, m) => s + m.y, 0) / close.length;
          const base = Math.atan2(me.y - cy, me.x - cx);
          const radius = config.radius * 64;
          for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
            const q = { x: me.x + Math.cos(base + turn) * 220, y: me.y + Math.sin(base + turn) * 220 };
            if (Math.hypot(q.x - anchor.x, q.y - anchor.y) > radius || !lineOfSight(sight, me, q) || water?.(me, q)) continue;
            order = { kind: "approach", id: "kite", point: q, gap: 24 };
            kites++;
            break;
          }
        }
      }
      if (RETREAT && job !== "warrior") {
        const [hpPct, count, pauseMs, dist] = RETREAT;
        if (retreatGoal && Math.hypot(retreatGoal.x - me.x, retreatGoal.y - me.y) <= 30) retreatGoal = undefined;
        if (!retreatGoal && now >= retreatUntil && me.hp * 100 < me.maxHp * hpPct) {
          const close = mobs.filter((m) => (m.mode === "chase" || m.mode === "windup") && Math.hypot(m.x - me.x, m.y - me.y) < 400);
          if (close.length >= count) {
            const cx = close.reduce((s, m) => s + m.x, 0) / close.length, cy = close.reduce((s, m) => s + m.y, 0) / close.length;
            const base = Math.atan2(me.y - cy, me.x - cx), radius = config.radius * 64;
            for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
              const q = { x: me.x + Math.cos(base + turn) * dist, y: me.y + Math.sin(base + turn) * dist };
              if (Math.hypot(q.x - anchor.x, q.y - anchor.y) > radius || !lineOfSight(sight, me, q) || water?.(me, q)) continue;
              retreatGoal = q; retreatUntil = now + pauseMs; retreats++;
              break;
            }
          }
        }
        if (retreatGoal) order = { kind: "approach", id: "retreat", point: retreatGoal, gap: 24 };
      }
      if (buffIds.length) {
        const foe = order.kind === "attack" ? order.target : order.kind === "approach" ? mobs.find((m: any) => m.id === order.id) : undefined;
        const buff = dueBuff(buffIds, { ...care, foe: foe && Math.hypot(foe.x - me.x, foe.y - me.y) });
        if (buff) {
          const requestId = rid("buff");
          asked.set(requestId, buff);
          sdk.send(C2S.attack, { requestId, kind: "skill", skillId: buff, aimX: foe?.x ?? me.x + 50, aimY: foe?.y ?? me.y });
          buffClock.asked(buff, now);
          buffsCast[buff] = (buffsCast[buff] ?? 0) + 1;
          if (!instantBuff(buff)) { sendInput(0, 0); goal = undefined; follower = undefined; await tick(1); continue; }
        }
      }
      // (G5.129) Cleric ดูแลตัวเองก่อนตี: ฮีลเมื่อเลือดต่ำกว่า --heal-at · โล่เมื่อมีมอนตีอยู่ · ท่ากำลังร่ายไม่แทรก
      if (job === "cleric" && !ALL_SKILLS && !LEARN_ALL && now >= rt.actionEndsAt) {
        const can = (key: string) => (ranks["cleric." + key] ?? 0) > 0 && mp >= costOf("cleric." + key) && now >= (rt.skillReadyAt.get("cleric." + key) ?? 0) && now >= (backoff.get("cleric." + key) ?? 0);
        const aid = me.hp * 100 < me.maxHp * HEAL_AT && can("blessing") ? "blessing" : engaged > 0 && can("shield") ? "shield" : engaged > 1 && can("temple") ? "temple" : undefined;
        if (aid) {
          sdk.send(C2S.attack, { requestId: rid("aid"), kind: "skill", skillId: "cleric." + aid, targetId: sid, aimX: me.x + 50, aimY: me.y });
          backoff.set("cleric." + aid, now + 250);
          aids[aid] = (aids[aid] ?? 0) + 1;
          sendInput(0, 0); goal = undefined; follower = undefined; await tick(1); continue;
        }
      }
      if (order.kind === "attack") {
        focus = order.target.id;
        goal = undefined; follower = undefined; sendInput(0, 0);
        const skillId = order.skill;
        const requestId = rid("atk");
        if (skillId) asked.set(requestId, skillId);
        sdk.send(C2S.attack, { requestId, kind: skillId ? "skill" : "basic", ...(skillId ? { skillId } : {}), aimX: order.target.x, aimY: order.target.y, targetId: order.target.id });
        if (skillId) { backoff.set(skillId, now + 250); }
      } else {
        if (focus && !mobs.some((m) => m.id === focus)) focus = undefined;
        if (order.kind === "pickup") {
          sdk.send(C2S.pickup, { requestId: rid("pick"), dropId: order.id });
          backoff.set("avoid:" + order.id, now + 1500);
          sendInput(0, 0); goal = undefined; follower = undefined;
        } else if (order.kind === "approach") {
          const moved = !goal || Math.hypot(goal.x - order.point.x, goal.y - order.point.y) > 40;
          goalGap = order.gap;
          if (moved || !follower) {
            goal = { x: order.point.x, y: order.point.y };
            const route = findRoute(grid, me, goal);
            if (!route) { backoff.set("avoid:" + order.id, now + 3500); follower = undefined; goal = undefined; sendInput(0, 0); }
            else follower = new RouteFollower(route, 10);
          }
        } else { goal = undefined; follower = undefined; sendInput(0, 0); }
      }
    }
    if (follower && goal) {
      if (Math.hypot(goal.x - me.x, goal.y - me.y) <= goalGap) { sendInput(0, 0); follower = undefined; }
      else { const d = follower.steer(me, PLAYER.walkSpeed * STEP_MS / 1000); sendInput(d.x, d.y); if (follower.done) follower = undefined; }
    }
    watchLives(true);
    await tick(1);
    watchLives(false);
    grow(clock.t);
    if (duel) {
      const b = room.monster(duel.id);
      for (; duelSeen < p.hits.length; duelSeen++) {
        const h = p.hits[duelSeen];
        if (h.targetKind === "monster" && h.targetId === duel.id) {
          if (!fight && (h.damage > 0 || (h.absorbed ?? 0) > 0)) fight = { t0: clock.t - STEP_MS, refills: 0, breaks: 0, landed: 0, taken: 0 };
          if (fight && h.broke) fight.breaks++;
          if (fight && h.killed) { fight.secs = (clock.t - fight.t0) / 1000; fights.push(fight); fight = undefined; }
        } else if (fight && h.targetKind === "player" && h.targetId === sid && h.damage > 0) { fight.landed++; fight.taken += h.damage; }
      }
      const s = b.state.shield ?? 0, max = b.state.shieldMax ?? 0;
      if (fight && b.alive && max > 0 && s >= max && duelShield < max) fight.refills++;
      duelShield = s;
    }
  }
  const rewards = p.rewards.slice(rewardsAt).filter((r: any) => r.playerId === playerId);
  const hits = p.hits.slice(hitsAt);
  const taken = hits.filter((h: any) => h.targetKind === "player" && h.targetId === sid);
  const dealt = hits.filter((h: any) => h.targetKind === "monster");
  if (process.env.FAIR_DEBUG) console.error(JSON.stringify({ taken: taken.slice(0, 5), dealt: dealt.slice(0, 8).map((h: any) => [h.actionId, h.damage, h.absorbed, h.hpAfter, h.shieldAfter]) }));
  const minutes = (diedAt ?? T) / 60_000;
  // (G5.109) จำนวนครั้งต่อท่า และมานาที่ Archer จ่ายต่อนาที
  const casts: Record<string, number> = {};
  for (const a of p.actions.slice(actionsAt) as any[]) if (a.actorId === sid) casts[a.moveId] = (casts[a.moveId] ?? 0) + 1;
  const exp = rewards.reduce((s: number, r: any) => s + r.expGained, 0);
  await tick(4);
  const bag1 = counts();
  let lootValue = 0;
  for (const [id, q] of bag1) {
    const gain = q - (bag0.get(id) ?? 0);
    if (gain > 0) lootValue += gain * (id === ITEM.coin ? 1 : sellPriceOf(id) ?? 0);
  }
  let potionCost = 0;
  for (const [id, n] of usedBy) potionCost += n * (buyPriceOf("potion-seller", id) ?? 0);
  // (G6.100) avg… = มูลค่าของเฉลี่ยตามตารางของมอนที่ฆ่าจริง ใช้เทียบก่อนและหลัง · loot… net… = ของที่เก็บได้จริงรอบนี้ ขึ้นกับดวง
  const killedDefs = rewards.map((r: any) => room.monster(r.monsterId).def);
  const avgLoot = averageLoot(killedDefs);
  // (G6.109) ฆ่าชนิดไหนกี่ตัว: ใช้คิดรายได้ซ้ำด้วยอัตราดรอปหรือราคาชุดอื่นโดยไม่ต้องจำลองใหม่
  const killedTypes: Record<string, number> = {};
  for (const d of killedDefs) killedTypes[d.typeId] = (killedTypes[d.typeId] ?? 0) + 1;
  const potionsLeft = Object.fromEntries([...bag0].filter(([id]) => id.startsWith("potion.")).map(([id]) => [id.slice(7), bag1.get(id) ?? 0]));
  const out = {
    map: spec.map, job: spec.job, level: spec.level, load: spec.load.tag, spot: spec.spot, maxAggro: (MAX_AGGRO !== undefined ? MAX_AGGRO : packRule?.maxAggro) ?? 0, pack: PACK_OPT ? packIds.map((id) => room.monster(id).def.typeId).join(" ") : undefined, near: spot.n, spread: SPREAD, near500: [before500, after500], at: [Math.round(spot.x), Math.round(spot.y)],
    survived: diedAt === undefined, diedAtS: diedAt === undefined ? undefined : Math.round(diedAt / 100) / 10,
    lowestHp: lowest, lowestPct: Math.round(100 * lowest / stats.maxHp), lowestAtS: Math.round(lowestAt / 1000),
    back: { nearPerMin: Math.round(10 * backNear / minutes) / 10, inFightPerMin: Math.round(10 * backInFight / minutes) / 10 }, idlePct: Math.round(100 - 100 * nearTicks / Math.max(1, engagedTicks)),
    kills: rewards.length, killsPerMin: Math.round(10 * rewards.length / minutes) / 10, expPerMin: Math.round(exp / minutes),
    dmgPerMin: Math.round(dealt.reduce((s: number, h: any) => s + h.damage + (h.absorbed ?? 0), 0) / minutes),
    hitsTaken: taken.filter((h: any) => h.damage > 0).length, dmgTaken: taken.reduce((s: number, h: any) => s + h.damage, 0), hitsDealt: dealt.length,
    lootCoinsPerMin: Math.round(lootValue / minutes), potionCoinsPerMin: Math.round(potionCost / minutes), netCoinsPerMin: Math.round((lootValue - potionCost) / minutes),
    killedTypes, avgLootPerKill: rewards.length ? Math.round(100 * avgLoot / rewards.length) / 100 : null, avgLootCoinsPerMin: Math.round(avgLoot / minutes), avgNetCoinsPerMin: Math.round((avgLoot - potionCost) / minutes),
    mpLine: config.mp, seed: SEED === undefined ? undefined : SEED + index, mpOutPct: autoTicks ? Math.round(1000 * mpOutTicks / autoTicks) / 10 : null,
    ...(SKILL_BUILD ? { build: Object.fromEntries(Object.entries(ranks).filter(([, n]) => n > 0)), buffsCast, pointsLeft: p.growths.at(-1)!.skillPoints, jobLevel: rt.growth.jobLevel } : {}),
    aids: job === "cleric" ? aids : undefined, healed: job === "cleric" ? healed : undefined, lightCasts: job === "cleric" ? lightCasts : undefined,
    castBySkill, refusals, order: ORDER, allSkills: ALL_SKILLS || undefined,
    archerMpPerMin: spec.job === "archer" ? Math.round(mana.spent / minutes) : undefined,
    casts, mpSpentPerMin: Math.round(mana.spent / minutes), mpGainPerMin: Math.round(mana.gained / minutes), mana: MANA_BY_RANK.plan,
    potionsUsed: Object.fromEntries([...usedBy].map(([id, n]) => [id.slice(7), n])), potionsLeft,
    kite: KITE, kiteSteps: kites, retreat: STEP ? "auto" : RETREAT?.join(",") ?? "", retreats,
    nearAttackerPx: nearTicks ? Math.round(nearSum / nearTicks) : null, attackerWithin200Pct: nearTicks ? Math.round(100 * nearInside / nearTicks) : null, hpPotions: used.hp, mpPotions: used.mp, engagedMax, engagedAvg: Math.round(10 * engagedSum / Math.max(1, engagedTicks)) / 10,
    shieldRule: BEFORE_G310 ? "before-g310" : SHIELD_SPLIT !== undefined ? `split ${SHIELD_SPLIT}` : "now", skippedGear: skippedGear.length ? skippedGear : undefined,
    duel: duel && (() => {
      const secs = fights.map((f) => f.secs!).sort((a, b) => a - b);
      const mean = (k: (f: Fight) => number) => fights.length ? Math.round(100 * fights.reduce((n, f) => n + k(f), 0) / fights.length) / 100 : null;
      return { ...duel, kills: fights.length, killS: secs.length ? secs[Math.floor(secs.length / 2)] : null, killMeanS: mean((f) => f.secs!), killMaxS: secs.at(-1) ?? null,
        refillsPerKill: mean((f) => f.refills), refillsMax: Math.max(0, ...fights.map((f) => f.refills)), killsWithRefill: fights.filter((f) => f.refills > 0).length,
        breaksPerKill: mean((f) => f.breaks), landedPerKill: mean((f) => f.landed), takenPctPerKill: mean((f) => Math.round(100 * f.taken / stats.maxHp)) };
    })(),
    levelEnd: me.level, expEnd: me.exp, reached, reachedJob, roam: ROAM || undefined, react: REACT || undefined, sight: AGGRO,
    strike: (() => {
      const pct = (list: typeof killed, ok: (l: (typeof killed)[number]) => boolean) => list.length ? Math.round(100 * list.filter(ok).length / list.length) : null;
      const cut = (list: typeof killed) => ({ n: list.length, made: pct(list, (l) => l.made > 0), landed: pct(list, (l) => l.landed > 0), first: pct(list, (l) => l.first), perKill: list.length ? Math.round(10 * list.reduce((n, l) => n + l.made, 0) / list.length) / 10 : null });
      return { ...cut(killed), pack: cut(killed.filter((l) => !l.loose)), loose: cut(killed.filter((l) => l.loose)) };
    })(),
    loose: !NO_LOOSE, fight: FIGHT, potions: POTIONS, startDx: START_DX, turns: TURNS_OPT || "map", spent: SPEND, learned: LEARN, deaths: deaths.length, deathsPer5Min: Math.round(10 * deaths.length * 5 / MINUTES) / 10,
    firstDeathS: deaths.length ? Math.round(deaths[0]! / 100) / 10 : undefined, packSize: packOf.length || undefined,
    packClearS: packClearAt === undefined ? undefined : Math.round(packClearAt / 100) / 10,
    atk: stats.atk, def: stats.def, maxHp: stats.maxHp, maxMp: stats.maxMp, skills: Object.entries(ranks).filter(([, r]) => r > 0).map(([id, r]) => `${id.split(".").slice(-2).join(".")}:${r}`).join(" "),
  };
  await sdk.leave(true);
  await sleep(30);
  resetFieldRoomConfig();
  return out;
}

const specs: Spec[] = [];
const HUNT_MAPS: [string, string, number][] = [
  ["forest-stairs-01", ROOM_STAIRS, 20], ["hollowwood-01", ROOM_HOLLOWWOOD, 15], ["meadow-01", ROOM_FIELD, 10],
  // (G6.79 ชุด 2) แมพฟาร์มเลเวลสูงไว้เทียบ: เลเวลตั้งต้น = เลเวลบนสุดของชนิดในแมพ · ใช้คู่ --only
  ["watchtower-01", ROOM_WATCHTOWER, 27], ["caravan-camp-01", ROOM_CAMP, 32], ["windmill-bluff-01", ROOM_MILL, 37], ["amber-root-01", ROOM_AMBER, 42],
  ...Object.entries(WILD_ROOMS).map(([id, room]) => [id, room, (WILD_CROWD as Record<string, { band: readonly [number, number] }>)[id]!.band[1]] as [string, string, number]),
];
for (const [map, room, mapLevel] of HUNT_MAPS) {
  if (!ONLY && (WILD_ROOMS[map] || !["forest-stairs-01", "hollowwood-01"].includes(map))) continue;
  if (ONLY && ONLY !== map) continue;
  const level = LEVEL > 0 ? LEVEL : mapLevel;
  for (const job of (JOB === "novice" ? ["novice"] : ["warrior", "mage", "archer", "assassin", "cleric"]) as Job[]) {
    if (JOB && JOB !== job) continue;
    for (const load of loadouts(job, level)) for (const spot of (AT ? ["at" as Spot] : SPOT ? [SPOT as Spot] : ["dense", "normal"] as const)) {
      if (LOAD && LOAD !== load.tag) continue;
      for (let i = 0; i < REPEAT; i++) specs.push({ map, room, level, job, load, spot, rep: i });
    }
  }
}
const rows: any[] = [];
try {
  for (const [i, spec] of specs.entries()) {
    const r = await runOne(spec, i);
    rows.push(r);
    console.log(JSON.stringify(r));
  }
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await Promise.race([server.shutdown().catch(() => {}), sleep(5000)]);
  await (services.save as any).close?.().catch?.(() => {});
  for (let i = 0; i < 20; i++) {
    try { rmSync(tmp, { recursive: true, force: true }); break; } catch { await sleep(250); }
  }
}
const json = opt("json", "");
if (json) writeFileSync(json, JSON.stringify(rows, null, 2));
process.exit(process.exitCode ?? 0);
