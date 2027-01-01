// --bron-forge uses the real smith and a disposable save with test materials.
import { npcsOnMap } from "../../packages/shared/src/data/npcs.ts";
import { TRAINING } from "../../packages/shared/src/data/training.ts";
import { setTrialClasses } from "../../packages/server/src/trial-classes.ts";
// เซิร์ฟเวอร์เกมสำหรับทดสอบ e2e เท่านั้น · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธันวาคม 2026)
// รันโค้ดเซิร์ฟเวอร์ตัวจริงของหัวหน้า/ทีม ข (packages/server/src/app.ts ไม่แก้) บนพอร์ตอื่น กับไฟล์บันทึกทิ้งได้
// ไม่ใช่เซิร์ฟเวอร์เกมจริง ไม่ deploy · ตัวเลือก --open-links เปิดจุดเชื่อมเฉพาะในโปรเซสนี้
// (ตั้งแต่ f75bfff ผังจริงเปิดประตูเมือง ↔ ลานกิลด์แล้ว ตัวเลือกนี้จึงไม่จำเป็นบนสาขานั้น เก็บไว้ใช้กับสาขาเก่า)
//
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้.sqlite> [--open-links] [--start-map town-01]
//
// --open-links: ประตูเมืองในทุ่ง (town-gate) → ลานกิลด์ และทางใต้ของลานกิลด์ (meadow) → ทุ่ง
//               ใช้ configureLinkLayouts แบบเดียวกับเทสต์ข้ามห้องของทีม ข (packages/server/test/world/cross-room.test.ts)
// --start-map <mapId>: ตัวละครที่ยังไม่เคยเข้าแมพไหน (แมพล่าสุด = ไม่มี) เริ่มที่แมพนี้แทนทุ่ง (12 ธ.ค. รอบ 2)
//               เฉพาะโปรเซสนี้ ใช้เทสต์ลานกิลด์: เปิดเกมแบบไม่มี ?map= แล้วเซิร์ฟเวอร์พาเข้าเมืองด้วย JOIN_REDIRECT_CODE
//               ตัวละครที่เคยเข้าแมพแล้วใช้แมพล่าสุดจริงตามกติกาของทีม ข (entry.ts ไม่แก้)
// --give <itemTypeId:qty,...> (r8 13 ธ.ค.): ตัวละครใหม่ (เลเวล 1 EXP 0 กระเป๋าว่าง) ได้ของเหล่านี้ครั้งเดียวตอนเข้าเกมครั้งแรก
//   ชนิดเดียวกันใส่ซ้ำได้ = แยกกอง (รอบ 11) เช่น mat.slime-jelly:40,mat.slime-jelly:25
//               เขียนลงไฟล์บันทึกทิ้งได้ของโปรเซสนี้โดยตรง ใช้เทสต์ขายของที่ร้านรับซื้อโดยไม่ต้องล่ามอนก่อน (ของจริงได้จากการล่าเท่านั้น)
//   (รอบ 12) จำนวนแบบช่วง itemTypeId:ต่ำ..สูง = หลายกอง จำนวน ต่ำ, ต่ำ+1, … , สูง เช่น mat.slime-jelly:1..28 = 28 กอง
// --give-for <ชื่อขึ้นต้น=รายการ> (รอบ 12): ตัวละครใหม่ที่ชื่อขึ้นต้นแบบนี้ได้รายการนี้แทน --give (ใช้ให้ผู้เล่น ข ของ town.mjs มีของเต็ม 6 แถว)
// --outfit-drops (แชมป์ G7.59 · 19 ธ.ค.): สไลม์ใบไม้ เห็ดปุ๊กปิ๊ก กระต่ายใบอ่อน ดรอปชุด 03 ประจำตัวทุกครั้ง (แบบ tools/oak-playtest.mts)
//               แก้ตารางในหน่วยความจำของโปรเซสนี้เท่านั้น ใช้ tools/e2e/outfit03.mjs · การเก็บ สวม บันทึกยังเป็นของเซิร์ฟเวอร์ตามปกติ
// --playtest (แชมป์ G6.23 · 16 ธ.ค.): โหมดเดียวกับ npm run playtest (setPlaytest(true) = เปิด monsterBreak ในห้องทุ่ง
//               + ของตั้งต้นของโหมดทดลอง withPlaytestStart) แต่ใช้พอร์ตและไฟล์บันทึกทิ้งได้ของโปรเซสนี้ ไม่แตะ playtest.sqlite
// --novice-lab (แชมป์ G15.32 · 23 ธ.ค.): ห้องทดลอง Novice แบบ tools/novice-playtest.mts (setNoviceMode + wrapNoviceLab: ปุ่ม EXP +1 ระดับ / ถึง Lv.10)
//               แต่ใช้พอร์ตและไฟล์บันทึกทิ้งได้ของโปรเซสนี้ ไม่แตะ novice-lab.sqlite · ปุ่มทดลองขึ้นเฉพาะหน้าเว็บในเครื่องที่ใส่ ?novicelab=1
// --main-quest (แชมป์ G12.16 · 23 ธ.ค.): ทุ่งใบอ่อนใช้ชุดมอนของเควสหลักเหมือนเซิร์ฟเวอร์จริง (G6.76: 107 ตัว เกิดใหม่ 4 วินาที)
//               ตั้ง questLevelBands: true ให้ห้องทุ่ง ไม่เปิดบทสอนและไม่ย้ายจุดเกิด (บทสอนยังใช้ UPCLASS_TUTORIAL=1 ตามเดิม)
// --meadow-spawn x,y (แชมป์ G12.16 · 23 ธ.ค.): จุดเกิดในทุ่งของโปรเซสนี้ (ไม่สุ่มเลื่อน) เช่น 4786,1450 = ฝั่งตะวันออกริมลำธาร
//               ใช้ลอง AUTO ยิงข้ามน้ำ (จุดเดียวกับเทสต์ห้อง stream-banks.test.ts ACROSS_PLAYER)
// --gate-short <px> (แชมป์ G9.98 · 25 ธ.ค.): ห้องเมืองหยุดผู้เล่นที่ยังเดินเข้าวงประตูห่างวงเท่านี้ ครั้งแรกต่อการเข้าห้อง ปล่อยเมื่อผู้เล่นหยุด
//               (บังคับเคส G9.96: เครื่องผู้เล่นคิดว่าถึงประตูแล้ว ตำแหน่งของห้องยังนอกวง) ใช้กับ tools/e2e/gate-short.mjs
import os from "node:os";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { FIRST_MAP, type WorldStore } from "@upclass/shared";
import { MEADOW_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { configureLinkLayouts } from "../../packages/server/src/world/layouts.ts";
import { setPlaytest, withPlaytestStart } from "../../packages/server/src/playtest.ts";
import { configureFieldRoom } from "../../packages/server/src/rooms/config.ts";
import { configureTownRoom } from "../../packages/server/src/town/config.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { wrapNoviceLab } from "../../packages/server/src/testing/novice-lab.ts";
import { applyServerSwitches, describeServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { accountSetup } from "../../packages/server/src/auth/setup.ts";
import { appendFileSync } from "node:fs";
import { AccountRecovery } from "../../packages/server/src/auth/recovery.ts";
import { PlayerSettings } from "../../packages/server/src/auth/player-settings.ts";
import { startRedeemCodes } from "../../packages/server/src/auth/redeem-start.ts";
import { CharacterEntry } from "../../packages/server/src/auth/character-entry.ts";
import { tutorialFromEnv, tutorialServices } from "../../packages/server/src/tutorial/tutorial-switch.ts";
import { configureEntry, GAME_NEW_CHARACTER_MAP } from "../../packages/server/src/world/entry.ts";
import { MEADOW_DROPS } from "../../packages/shared/src/data/youngleaf.ts";
import { ITEM, STARTER_ARMS, STARTER_POTIONS, STARTER_SCROLLS } from "../../packages/shared/src/data/items.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : fallback;
};
const forgeTest = args.includes("--bron-forge");
if (forgeTest) {
  if (args.includes("--save") || args.includes("--playtest")) throw new Error("ใช้เซฟชั่วคราวสำหรับทดสอบตีบวกเท่านั้น");
  setTrialClasses(true);
  const smith = npcsOnMap(TOWN_MAP_ID).find(n => n.id === "smith")!;
  Object.assign(TOWN_01.spawn, { x: smith.x, y: smith.y + 66 });
}
const port = Number(opt("port", "2667"));
const saveFile = path.resolve(opt("save", path.join(os.tmpdir(), `upclass-e2e-save-${process.pid}.sqlite`)));
// (G17.32) ความเห็นจากปุ่มในเกมเก็บข้างเซฟทดสอบ ไม่ปนกับของ npm run dev (อ่าน: npm run beta:feedback -- --file <ไฟล์>)
process.env.UPCLASS_FEEDBACK_FILE ??= saveFile.replace(/\.sqlite$/i, "") + ".feedback.jsonl";
if (port === 2567) {
  console.error("พอร์ต 2567 เป็นของเซิร์ฟเวอร์เกมปกติ ใช้พอร์ตอื่นสำหรับทดสอบ");
  process.exit(2);
}

function withLink(layout: MapLayout, id: string, to: string): MapLayout {
  if (!(layout.links ?? []).some((l) => l.id === id)) throw new Error(`ไม่มีจุดเชื่อม ${id} ในผัง ${layout.id}`);
  return { ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) };
}

if (args.includes("open-links") || args.includes("--open-links")) {
  configureLinkLayouts({
    [FIRST_MAP.id]: withLink(MEADOW_01, "town-gate", TOWN_MAP_ID),
    [TOWN_MAP_ID]: withLink(TOWN_01, "meadow", FIRST_MAP.id),
  });
  console.log("ทดสอบ: เปิดจุดเชื่อม ทุ่ง town-gate ↔ ลานกิลด์ meadow (เฉพาะโปรเซสนี้)");
}

if (args.includes("--outfit-drops")) {
  // ตารางเดิมที่มอนแต่ละตัวอ้างถึงอยู่ (รวมตัวแปรเลเวล) จึงแก้ในอาร์เรย์เดิม
  // (G7.77) ทุกชนิดในทุ่งดรอปชุด 03 หนึ่งชิ้นทุกครั้ง แบ่งเป็นคู่ (บางรอบมีแค่บางชนิดเกิดใกล้จุดเริ่ม)
  const pieces = [ITEM.leatherCap, ITEM.travelerPants, ITEM.travelerOutfit];
  const rowOf = Object.fromEntries(pieces.map((id) => [id, Object.values(MEADOW_DROPS).flat().find((row) => row.itemTypeId === id)]));
  const plan: Record<string, string> = { "leaf-slime": ITEM.leatherCap, puffcap: ITEM.travelerPants, "sprout-bun": ITEM.travelerOutfit, "pebble-crab": ITEM.leatherCap, "acorn-beetle": ITEM.travelerPants, "rookie-goblin": ITEM.travelerOutfit };
  for (const [species, rows] of Object.entries(MEADOW_DROPS)) {
    const id = plan[species] ?? pieces[0]!;
    const gear = rowOf[id];
    if (!gear) throw new Error("ไม่มีแถวดรอป " + id);
    Array.prototype.splice.call(rows, 0, rows.length, { ...gear, chance: 1 });
  }
  console.log("ทดสอบ: ชุด 03 ดรอปทุกครั้งจากสไลม์ใบไม้ เห็ดปุ๊กปิ๊ก กระต่ายใบอ่อน (ปู ด้วง ก็อบลินดรอปผ้าคาดหัว กางเกง เสื้อ) เฉพาะโปรเซสนี้");
}

const playtest = args.includes("--playtest");
// ต้องตั้งก่อนสร้างห้อง: ค่าตั้งห้องทุ่ง (monsterBreak) อ่าน playtestOn() ตอนสร้างห้อง
if (playtest) setPlaytest(true);
const noviceLab = args.includes("--novice-lab");
// (G12.16) ต้องตั้งก่อนสร้างห้อง: ห้องทุ่งอ่านค่าตั้งตอน onCreate
const mainQuestCrowd = args.includes("--main-quest");
const meadowSpawn = /^(\d+),(\d+)$/.exec(opt("meadow-spawn", ""));
if (mainQuestCrowd || meadowSpawn) {
  // configureFieldRoom แทนค่าที่ตั้งไว้ทั้งชุด: รวมทุกตัวเลือกไว้ในครั้งเดียว
  configureFieldRoom({
    ...(mainQuestCrowd ? { questLevelBands: true } : {}),
    ...(meadowSpawn ? { playerSpawn: { x: Number(meadowSpawn[1]), y: Number(meadowSpawn[2]) }, playerSpawnJitter: 0 } : {}),
  });
  if (mainQuestCrowd) console.log("ทดสอบ: ทุ่งใบอ่อนใช้มอนชุดเควสหลัก (107 ตัว เกิดใหม่ 4 วินาที) เฉพาะโปรเซสนี้");
  if (meadowSpawn) console.log(`ทดสอบ: จุดเกิดในทุ่ง ${meadowSpawn[1]},${meadowSpawn[2]} เฉพาะโปรเซสนี้`);
}
// (G1 · แชมป์ ทีม G 22 ธ.ค. 2026) ทางเข้าบัญชีและ Novice แบบเซิร์ฟเวอร์จริง (index.ts) บนพอร์ตและเซฟทดสอบ ใช้ tools/e2e/new-player.mjs:
//   UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_ACCOUNT_ORIGIN=http://localhost:<พอร์ต vite> = สมัครบัญชี สร้าง Novice เริ่มในเมือง บทสอนเปิด ของตั้งต้น Novice
//   ไม่ตั้งสามตัวนี้ = ไม่มีบัญชีและ Novice (ผลอุปกรณ์ดู UPCLASS_COMBAT_STATS ด้านล่าง) · ไม่ใช้กับ UPCLASS_ENV=production
// (G7.104 แชมป์ 22 ธ.ค.) สวิตช์ทั้งหมดอ่านและตั้งด้วยไฟล์เดียวกับ index.ts (packages/server/src/server-switches.ts)
//   ไม่ตั้ง UPCLASS_COMBAT_STATS = ผลอุปกรณ์เปิด (เหมือน npm run dev) · =0 = ปิด (เหมือนออนไลน์) · =1 = ค่าพลัง G4.20 ด้วย
//   ออนไลน์วันนี้: UPCLASS_COMBAT_STATS=0 UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_ACCOUNT_ORIGIN=…
const switches = serverSwitchesFromEnv();
const noviceEntry = switches.noviceEntry;
const accountOrigin = switches.accountOrigin;
if (process.env.UPCLASS_ENV === "production" && accountOrigin) throw new Error("test-server ไม่ใช้กับโหมดจริง");
applyServerSwitches(switches);
console.log(`ทดสอบ: สวิตช์เกม ${describeServerSwitches(switches)}`);
if (noviceEntry) {
  // ตั้งเหมือน index.ts ตอนเปิด Novice: ไม่มีคลาสทดลอง
  setTrialClasses(false);
}
// (G7.104) ไม่ส่ง noviceStarterKit แล้ว: Codex G7.98 (7b474ae7) เอาตัวเลือกนี้ออกจากเซิร์ฟเวอร์จริง (ชุด Novice เป็นภาพสำรองฝั่งเกม)
const durable = createDurableServices(saveFile);
const closeOnShutdown: Array<() => void> = [];
const gateShort = Number(opt("gate-short", "0"));
if (!(gateShort >= 0 && gateShort <= 200)) {
  console.error("--gate-short ต้องเป็น 0–200 px");
  process.exit(2);
}
if (gateShort > 0) {
  configureTownRoom({ gateShortPx: gateShort });
  console.log(`ทดสอบ: ห้องเมืองหยุดผู้เล่นห่างวงประตู ${gateShort} px ครั้งแรก (G9.98 · เฉพาะโปรเซสนี้)`);
}
const startMap = forgeTest ? TOWN_MAP_ID : opt("start-map", "");
if (startMap && !roomForMap(startMap)) {
  console.error(`ไม่มีห้องของแมพ ${startMap}`);
  process.exit(2);
}
/** ตัวละครใหม่เริ่มที่ startMap: อ่านแมพล่าสุดว่างเป็น startMap ที่เหลือส่งต่อของจริง */
function startingIn(base: WorldStore, mapId: string): WorldStore {
  return {
    setLastMap: (playerId, m, spot) => base.setLastMap(playerId, m, spot),
    saveSpots: (m, spots) => base.saveSpots(m, spots),
    getLastSpot: (playerId) => base.getLastSpot(playerId),
    visitedMaps: (playerId) => base.visitedMaps(playerId),
    getLastVitals: (playerId) => base.getLastVitals(playerId),
    getLastMap: async (playerId) => (await base.getLastMap(playerId)) ?? mapId,
    getQuests: (playerId) => base.getQuests(playerId),
    advanceQuest: (input) => base.advanceQuest(input),
  };
}
const services = startMap ? { ...durable, world: startingIn(durable.world, startMap) } : durable;
if (startMap) console.log(`ทดสอบ: ตัวละครใหม่เริ่มที่ ${startMap} (เฉพาะโปรเซสนี้)`);
type Give = { itemTypeId: string; qty: number };
function parseGive(list: string): Give[] {
  return list
    .split(",")
    .filter(Boolean)
    .flatMap((part) => {
      const [itemTypeId, qty = ""] = part.split(":");
      const range = /^(\d+)\.\.(\d+)$/.exec(qty);
      const [lo, hi] = range ? [Number(range[1]), Number(range[2])] : [Number(qty), Number(qty)];
      if (!itemTypeId || !Number.isInteger(lo) || !Number.isInteger(hi) || lo < 1 || hi < lo) throw new Error(`--give ผิดรูปแบบ: ${part} (ใช้ itemTypeId:จำนวน หรือ itemTypeId:ต่ำ..สูง)`);
      return Array.from({ length: hi - lo + 1 }, (_, i) => ({ itemTypeId, qty: lo + i }));
    });
}
const give = forgeTest ? [
  { itemTypeId: ITEM.coin, qty: 500000 },
  ...TRAINING.map(t => ({ itemTypeId: t.id, qty: 1 })),
  ...Array.from({ length: 18 }, () => ({ itemTypeId: ITEM.shellShard, qty: 99 })),
  ...Array.from({ length: 6 }, () => ({ itemTypeId: ITEM.spores, qty: 99 })),
] : parseGive(opt("give", ""));
const giveFor = (() => {
  const raw = opt("give-for", "");
  if (!raw) return undefined;
  const at = raw.indexOf("=");
  if (at < 1) throw new Error(`--give-for ผิดรูปแบบ: ${raw} (ใช้ ชื่อขึ้นต้น=รายการ)`);
  return { prefix: raw.slice(0, at), give: parseGive(raw.slice(at + 1)) };
})();
/** (G4.6 · แชมป์ 15 ธ.ค.) --job-level-for "ชื่อขึ้นต้น=N": ตัวละครใหม่ชื่อนี้เริ่ม Job Lv N (มีแต้มสกิล N − 1 แต้ม) · ทดสอบผังสกิล */
const jobLevelFor = (() => {
  const raw = opt("job-level-for", "");
  if (!raw) return undefined;
  const at = raw.indexOf("=");
  const level = Number(raw.slice(at + 1));
  if (at < 1 || !Number.isInteger(level) || level < 1) throw new Error(`--job-level-for ผิดรูปแบบ: ${raw} (ใช้ ชื่อขึ้นต้น=เลเวลอาชีพ)`);
  return { prefix: raw.slice(0, at), level };
})();
// G8.33 optional fixture for the level-10 shopping/equip scenario. Test DB only.
const trainingPrefix = opt("bron-level-10-for", "");
// (แชมป์ 23 ธ.ค. ดูแมพฟาร์ม) --level-for ชื่อขึ้นต้น=เลเวล: ตัวละครใหม่ที่ชื่อขึ้นต้นแบบนี้เริ่มที่เลเวลนั้น (เซฟทดสอบเท่านั้น) ไว้ยืนในแมพมอน Lv.30–40 ได้
const levelFor = (() => {
  const raw = opt("level-for", "");
  if (!raw) return undefined;
  const at = raw.indexOf("=");
  const level = Number(raw.slice(at + 1));
  if (at < 1 || !Number.isInteger(level) || level < 1) throw new Error(`--level-for ผิดรูปแบบ: ${raw} (ใช้ ชื่อขึ้นต้น=เลเวล)`);
  return { prefix: raw.slice(0, at), level };
})();
if (give.length > 0 || giveFor || jobLevelFor || trainingPrefix || levelFor) {
  const db = new DatabaseSync(saveFile, { timeout: 5000 });
  const insert = db.prepare("INSERT OR IGNORE INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)");
  // (รอบ 12) เหรียญอยู่ในกระเป๋าเงิน players.coins (รุ่น 3) ไม่ใช่กองของ · currency.coin:N = เพิ่มเงิน N
  const addCoins = db.prepare("UPDATE players SET coins = coins + ? WHERE player_id = ?");
  const setJobLevel = db.prepare("UPDATE players SET job_level = ?, job_exp = 0 WHERE player_id = ? AND job_level = 1 AND job_exp = 0");
  const save = durable.save;
  const loadOrCreate = save.loadOrCreatePlayer.bind(save);
  // (G7.116) ตัว Novice ใหม่มีดาบ โล่ และยาเริ่มเกมติดตัวแล้ว: ของชุดนั้นยังนับว่าเป็นตัวใหม่ · จัดของให้ครั้งเดียวต่อโปรเซส
  const starterKit = new Set<string>([...STARTER_ARMS.map(([, id]) => id), ...[...STARTER_POTIONS, ...STARTER_SCROLLS].map(([id]) => id)]);
  const prepared = new Set<string>();
  save.loadOrCreatePlayer = async (playerKey, name) => {
    const p = await loadOrCreate(playerKey, name);
    if (p.level === 1 && p.exp === 0 && !prepared.has(p.playerId) && (await save.getInventory(p.playerId)).every((i) => starterKit.has(i.itemTypeId))) {
      prepared.add(p.playerId);
      // ชนิดเดียวกันซ้ำ = คนละกอง (รอบ 11: ทดสอบขายหลายกองในตะกร้าเดียว) · กองแรกใช้รหัสเดิม
      if (forgeTest || (trainingPrefix && name.startsWith(trainingPrefix))) {
        db.prepare("UPDATE players SET level = 10 WHERE player_id = ?").run(p.playerId);
        p.level = 10;
      }
      if (levelFor && name.startsWith(levelFor.prefix)) {
        db.prepare("UPDATE players SET level = ? WHERE player_id = ?").run(levelFor.level, p.playerId);
        p.level = levelFor.level;
        console.log(`ทดสอบ: ตัวละครใหม่ ${p.name} เริ่ม Lv ${levelFor.level}`);
      }
      const seen = new Map<string, number>();
      const list = giveFor && name.startsWith(giveFor.prefix) ? giveFor.give : give;
      for (const g of list) {
        if (g.itemTypeId === "currency.coin") {
          addCoins.run(g.qty, p.playerId);
          continue;
        }
        const n = (seen.get(g.itemTypeId) ?? 0) + 1;
        seen.set(g.itemTypeId, n);
        insert.run(`e2e-give-${p.playerId}-${g.itemTypeId}${n > 1 ? `-${n}` : ""}`, p.playerId, g.itemTypeId, g.qty, Date.now());
      }
      if (args.includes("--trade-gear")) {
        const forge = db.prepare("INSERT INTO forge_levels(stack_id,level) VALUES(?,?)");
        for (const [item,rank] of [["pb-petal-longsword",7],["pb-meadow-coat",4]] as const) {
          const stack = "test-trade-"+p.playerId+"-"+rank;
          insert.run(stack,p.playerId,item,1,Date.now());
          forge.run(stack,rank);
        }
      }
      // Disposable smith test only. Exercise late tiers without modifying live rolls.
      if (forgeTest) {
        const seedLevel = db.prepare("INSERT INTO forge_levels(stack_id, level) VALUES(?, ?)");
        for (const level of [5, 6, 9, 10]) {
          const stack = "e2e-smith-" + p.playerId + "-" + level;
          insert.run(stack, p.playerId, "weapon.training-sword", 1, Date.now());
          seedLevel.run(stack, level);
        }
      }
      if (list.length > 0) console.log(`ทดสอบ: ให้ของตัวละครใหม่ ${p.name} ${list.map((g) => `${g.itemTypeId}×${g.qty}`).join(", ")}`);
      if (jobLevelFor && name.startsWith(jobLevelFor.prefix) && setJobLevel.run(jobLevelFor.level, p.playerId).changes > 0)
        console.log(`ทดสอบ: ตัวละครใหม่ ${p.name} เริ่ม Job Lv ${jobLevelFor.level}`);
    }
    return p;
  };
  closeOnShutdown.push(() => db.close());
  console.log(`ทดสอบ: ตัวละครใหม่ได้ของ ${give.map((g) => `${g.itemTypeId}×${g.qty}`).join(", ")} (เฉพาะโปรเซสนี้)`);
  if (giveFor) console.log(`ทดสอบ: ชื่อขึ้นต้น ${giveFor.prefix} ได้ ${giveFor.give.length} กองแทน`);
  if (jobLevelFor) console.log(`ทดสอบ: ชื่อขึ้นต้น ${jobLevelFor.prefix} เริ่ม Job Lv ${jobLevelFor.level}`);
}
if (playtest) console.log("ทดสอบ: โหมดทดลองเล่น (monsterBreak เปิด ตัวละครใหม่ได้ของตั้งต้น) เฉพาะโปรเซสนี้");
// (G4.20) UPCLASS_COMBAT_STATS=1 = ค่าพลัง Warrior เหมือนเซิร์ฟเวอร์จริง (ตั้งแล้วใน applyServerSwitches ด้านบน)
if (switches.combatStats) console.log("ค่าพลัง G4.20 เปิด (UPCLASS_COMBAT_STATS)");
// (G10.44) UPCLASS_TUTORIAL=1 ตอนเปิดเทสต์ = บทสอนล่าครั้งแรกเหมือนเซิร์ฟเวอร์จริง (index.ts): ตัวละครใหม่เริ่มในเมือง (เว้นตั้ง --start-map) · ไม่ตั้ง = ปิด
const tutorial = noviceEntry || tutorialFromEnv();
if (tutorial && !startMap) configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });
if (tutorial) console.log("บทสอนล่าครั้งแรก G10.2 เปิด (UPCLASS_TUTORIAL)");
const accounts = accountOrigin ? new Accounts(saveFile) : undefined;
const characterEntry = noviceEntry && accounts ? new CharacterEntry(accounts, durable.save) : undefined;
// (G1.42) UPCLASS_TEST_OUTBOX=<ไฟล์> = เมลทดสอบเขียนลงไฟล์นี้ ไม่ส่งออกเน็ต · ไม่ตั้ง = ระบบเมลปิดเหมือนเซิร์ฟเวอร์ที่ยังไม่ตั้งผู้ส่ง
const outbox = process.env.UPCLASS_TEST_OUTBOX;
const recovery = accounts
  ? new AccountRecovery(accounts, { ready: !!outbox, dailyCap: 1000, send: async (mail) => appendFileSync(outbox!, JSON.stringify(mail) + "\n") })
  : undefined;
if (accounts) console.log(`ทดสอบ: บัญชีเปิด (ส่งคำขอได้จาก ${accountOrigin})${characterEntry ? " · สร้าง Novice เข้าเมือง" : ""}`);
// (G15.32) --novice-lab ตั้งหลังสวิตช์ (applyServerSwitches ไม่ปิดโหมด Novice ที่ตั้งไว้)
if (noviceLab) {
  setNoviceMode(true);
  console.log("ทดสอบ: ห้องทดลอง Novice เปิด (ปุ่มทดลองต้องใส่ ?novicelab=1 ในหน้าเว็บ)");
}
const server = createServer(
  tutorialServices(playtest ? withPlaytestStart(services) : services, tutorial),
  { ...(accounts ? accountSetup({}, accounts, accountOrigin!, false, characterEntry, recovery, startRedeemCodes(accounts), new PlayerSettings(accounts)) : {}), ...(noviceLab ? { wrapRoom: wrapNoviceLab } : {}) },
);
server.onShutdown(() => {
  for (const close of closeOnShutdown) close();
  accounts?.close();
  return durable.save.close();
});
await server.listen(port);
console.log(`เซิร์ฟเวอร์ทดสอบ ws://localhost:${port} · ไฟล์บันทึกทิ้งได้ ${saveFile}`);
