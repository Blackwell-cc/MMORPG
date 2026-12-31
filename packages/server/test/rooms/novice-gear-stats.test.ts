// (G7.108 แชมป์ 22 ธ.ค. 2026 · เจ้าของรับ) ทาง Novice นับสเตตัสและ MDEF จากของที่สวม เหมือนทาง Warrior
// ห้องจริงบนเซฟ SQLite: Novice, Warrior และ Archer ที่เปลี่ยนอาชีพในโหมด Novice (ออนไลน์ทุกตัวละครอยู่ทางนี้)
// สวมของมีเกรด 3 ชิ้นที่ให้สเตตัส (FIELD_ATTRIBUTES) แล้วตรวจ:
//   1. สเตตัสที่แสดงรวมส่วนจากอุปกรณ์ และค่าพลังต่อสู้คิดสเตตัสนั้นตามสูตร Novice จริง
//   2. หน้าตัวละคร (activeGearTotals + stat-preview ฝั่งไคลเอนต์) คิดได้เท่าเซิร์ฟเวอร์ทุกตัว
//   3. ดูผลก่อนลงแต้มเท่ากับผลที่เซิร์ฟเวอร์ให้จริงหลังลงแต้ม
//   4. ถอดของทั้งหมดได้ค่าเดิมทุกตัว สวมกลับได้ค่าเดียวกับครั้งแรก
// ตัวเลขของในเทสต์เป็นค่าทดลองของเกมวันนี้ (G7.66 G8.33 G7.86) ไม่ใช่ค่าที่เทสต์นี้ตั้ง
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S, S2C, FIRST_MAP,
  type AllocateStatsResult, type ChangeJobResult, type CombatStatsView, type EquipResult, type GrowthSnapshot, type InventorySnapshot,
  type StatBlock, type StatId,
} from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { rollMeadowQuality, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { activeGearTotals, emptyGearTotals, gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import type { GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { noviceClassOf, noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { setCombatStats, setGearEffects } from "../../src/growth/combat-stats.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId,metTrainer } from "./helpers.ts";

/**
 * The character window's own preview code (client logic/stat-preview.ts), loaded at run time so the test checks the real thing.
 * A literal import would pull the client's browser-only modules into the server typecheck, hence the path in a variable.
 */
interface PreviewSource { level: number; jobId: string; stats: StatBlock; skillRanks: Readonly<Record<string, number>>; combat: CombatStatsView; gear?: GearStats }
interface ClientPreview {
  previewInSync(src: PreviewSource): boolean;
  statPreview(src: PreviewSource, add: Partial<Record<StatId, number>>): { key: string; delta: number }[];
}
const CLIENT_PREVIEW = new URL("../../../client/src/logic/stat-preview.ts", import.meta.url).href;
let previewInSync: ClientPreview["previewInSync"];
let statPreview: ClientPreview["statPreview"];

const dir = mkdtempSync(join(tmpdir(), "upclass-novice-gear-stats-"));
let server: ColyseusTestServer;
let services: DurableServices;
let restore: () => void = () => {};
before(async () => {
  ({ previewInSync, statPreview } = (await import(CLIENT_PREVIEW)) as ClientPreview);
  setNoviceMode(true);
  services = createDurableServices(join(dir, "save.sqlite"), { sqlite: { checkpointWorker: false } });
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { restore(); resetFieldRoomConfig(); await server.cleanup(); });
after(async () => {
  await server.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const sight = emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height);
const room0 = () => makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight });

function switches(combat: boolean, effects: boolean) {
  const priorCombat = setCombatStats(combat), priorEffects = setGearEffects(effects);
  restore = () => { setCombatStats(priorCombat); setGearEffects(priorEffects); restore = () => {}; };
}

type Role = "novice" | "warrior" | "archer";
/** ของที่อาชีพนั้นสวมได้และให้สเตตัสเมื่อมีเกรด (MEADOW_ATTRIBUTES) */
const KIT: Record<Role, { slot: "right-hand" | "left-hand" | "head"; item: string }[]> = {
  novice: [{ slot: "right-hand", item: ITEM.trackerSword }, { slot: "left-hand", item: ITEM.travelerShield }, { slot: "head", item: ITEM.leatherCap }],
  warrior: [{ slot: "right-hand", item: ITEM.trackerSword }, { slot: "left-hand", item: ITEM.travelerShield }, { slot: "head", item: ITEM.oakGuard }],
  archer: [{ slot: "right-hand", item: ITEM.acornBow }, { slot: "left-hand", item: ITEM.oakQuiver }, { slot: "head", item: ITEM.rangerLeaf }],
};

/** ผลสุ่มหายาก 2 ออปชัน (แบบเทสต์ G7.87) */
function rare(itemTypeId: string, instanceId: string): Quality {
  const draws = [0.99, 0, 0.99, 0, 0.99];
  const q = rollMeadowQuality(itemTypeId, instanceId, () => draws.shift()!);
  assert.ok(q, `${itemTypeId} rolls a quality`);
  return q;
}

async function enter(room: FieldRoom, key: string) {
  const sdk: SdkRoom = await server.sdk.joinById(room.roomId, { playerKey: key, name: "สเตตัส" });
  const p = watch(sdk), answers: EquipResult[] = [], jobs: ChangeJobResult[] = [], allocations: AllocateStatsResult[] = [];
  sdk.onMessage(S2C.equipResult, (m: EquipResult) => answers.push(m));
  sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => jobs.push(m));
  sdk.onMessage(S2C.allocateStatsResult, (m: AllocateStatsResult) => allocations.push(m));
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { room, answers, jobs, allocations, rt: () => room["runtimes"].get(p.sessionId)! });
}
type Seen = Awaited<ReturnType<typeof enter>>;

/** Put one item (rare, or plain without a grade) in the saved bag through the real drop and pickup path. */
async function giveItem(playerId: string, itemTypeId: string, tag: string, grade: "rare" | "plain" = "rare"): Promise<string> {
  const quality = grade === "rare" ? rare(itemTypeId, `${tag}:${itemTypeId}`) : undefined;
  const [drop] = services.loot.spawnDrops({ monsterId: tag + itemTypeId, x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1, ...(quality && { quality }) }] });
  const got = await services.loot.pickup({ requestId: newRequestId(), playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.ok(got.ok && got.stack, JSON.stringify(got));
  return got.stack.stackId;
}

async function ask(p: Seen, type: string, body: Record<string, unknown>) {
  const n = p.answers.length;
  p.sdk.send(type, { requestId: newRequestId(), ...body });
  await until(() => p.answers.length > n, type);
  const answer = p.answers.at(-1)!;
  assert.equal(answer.ok, true, JSON.stringify(answer));
}

/** One more growth message (snapshot) after the room settles: the manual clock only ticks when advanced. */
async function resend(p: Seen): Promise<GrowthSnapshot> {
  const n = p.growths.length;
  p.rt().growth.markDirty();
  p.room.advance(50);
  await until(() => p.growths.length > n, "growth อีกรอบ");
  return p.growths.at(-1)!;
}

/** Everything the character window shows from S2C.growth. */
const shown = (g: GrowthSnapshot) => ({ jobId: g.jobId, stats: g.stats, statPoints: g.statPoints, combat: g.combat, maxMp: g.maxMp });

/** The client window's inputs, built only from messages the player's machine received (like bag-v88 previewSource). */
function windowSource(p: Seen, g: GrowthSnapshot): { src: PreviewSource; gear: GearTotals } {
  const inv = p.inventories.at(-1) as InventorySnapshot;
  const me = p.room.state.players.get(p.sessionId)!;
  const gear = activeGearTotals(inv.equipped ?? [], equipmentClassOf(me));
  return { gear, src: { level: me.level, jobId: g.jobId!, stats: g.stats!, skillRanks: g.skillRanks ?? {}, combat: g.combat!, gear: gearCombat(gear) } };
}

const sum = (s: Partial<Record<StatId, number>>) => STAT_IDS.reduce((n, id) => n + (s[id] ?? 0), 0);

for (const mode of [
  { name: "ออนไลน์ UPCLASS_COMBAT_STATS=0 (ผลอุปกรณ์ปิด)", combat: false, effects: false },
  { name: "ผลอุปกรณ์เปิด (เครื่องเจ้าของ)", combat: false, effects: true },
]) {
  for (const role of ["novice", "warrior", "archer"] as const) {
    test(`G7.108 ${role} ทาง Novice · ${mode.name}: สเตตัสและ MDEF จากอุปกรณ์นับจริง หน้าตัวละครเท่าเซิร์ฟเวอร์ ถอดแล้วกลับค่าเดิม`, async () => {
      switches(mode.combat, mode.effects);
      const key = `g7108-${role}-${mode.effects ? 1 : 0}-${newRequestId()}`;
      const { room } = await room0();
      const p = await enter(room, key);
      p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
      await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
      if (role !== "novice") {
        await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: role });
        await until(() => p.jobs.length === 1, "เปลี่ยนอาชีพ");
        assert.equal(p.jobs[0]!.ok, true, JSON.stringify(p.jobs[0]));
      }
      const seat = () => p.rt().growth;
      const me = () => room.state.players.get(p.sessionId)!;
      assert.equal(seat().noviceProfile, true);
      assert.equal(noviceClassOf(seat().jobId), role);

      // The Novice game never empties the weapon hand (G7.105). Novice and Warrior hold the starter sword and
      // the Archer its free acorn bow (G7.106), so the Archer first holds a plain training bow (no stats).
      if (role === "archer") await ask(p, C2S.equip, { stackId: await giveItem(p.rt().playerId, "weapon.training-bow", key, "plain") });
      const stacks: string[] = [];
      for (const k of KIT[role]) stacks.push(await giveItem(p.rt().playerId, k.item, key));
      const bare = await resend(p);
      const bareHp = me().maxHp;
      /** What the character wore before (e.g. the starter sword): the weapon hand cannot be left empty. */
      const bareWorn = [...(p.inventories.at(-1)?.equipped ?? [])];
      assert.ok(bareWorn.some((e) => e.slot === "right-hand"), "a weapon is held before the kit");
      assert.equal(sum(seat().worn.stats), 0, "the weapon held before gives no stats");
      /** Gear worn before the kit (the Archer's training bow gives ATK 4): numbers below compare kit minus this. */
      const g0 = windowSource(p, bare).gear;
      assert.equal(bare.jobId, role);
      assert.deepEqual(bare.stats, noviceStats(seat().record.statsAdded, role), "no gear yet: shown stats are base + job + points");

      for (const stackId of stacks) await ask(p, C2S.equip, { stackId });
      await until(() => KIT[role].every((k) => p.inventories.at(-1)?.equipped?.some((e) => e.slot === k.slot && e.itemTypeId === k.item)), "สวมครบ");
      const worn = await resend(p);
      const { src, gear } = windowSource(p, worn);
      // The window and the server read the same worn items.
      assert.deepEqual(JSON.parse(JSON.stringify(seat().worn)), JSON.parse(JSON.stringify(gear)), "client gear = server gear");
      const gs = gear.stats;
      assert.ok(sum(gs) > 0, `the kit gives stats: ${JSON.stringify(gs)}`);

      // 1. Shown stats include gear; combat numbers use those stats in the Novice formula.
      for (const id of STAT_IDS) assert.equal(worn.stats![id], bare.stats![id] + gs[id], `shown ${id}`);
      const power = role === "archer" ? "dex" : "str";
      const c0 = bare.combat!, c1 = worn.combat!;
      const d = (k: "atk" | "matk" | "def" | "mdef" | "hp" | "mp") => gear[k] - g0[k];
      assert.equal(c1.atk, c0.atk + d("atk") + gs[power], "ATK = gear ATK + main stat from gear");
      assert.equal(c1.matk, c0.matk + d("matk") + gs.int, "MATK");
      assert.equal(c1.def, c0.def + d("def") + gs.vit, "DEF = gear DEF + VIT from gear");
      assert.equal(c1.mdef, c0.mdef + d("mdef") + gs.int, "MDEF = gear MDEF + INT from gear");
      assert.equal(c1.maxHp, c0.maxHp + d("hp") + gs.vit * NOVICE.hpPerVit, "HP = gear HP + VIT from gear");
      assert.equal(worn.maxMp, bare.maxMp + d("mp") + gs.int * NOVICE.mpPerInt, "MP = gear MP + INT from gear");
      assert.equal(me().maxHp, c1.maxHp, "room HP max uses the same number");
      assert.equal(worn.statPoints, bare.statPoints, "gear never changes points left");
      assert.deepEqual(
        { ...c1 },
        { ...noviceCombat(10, role, seat().record.statsAdded, { atk: gear.atk, matk: gear.matk, def: gear.def, mdef: gear.mdef, hp: gear.hp, mp: gear.mp, stats: gs, bonus: gear.bonus }) },
        "server combat = Novice formula with every gear part",
      );

      // 2. The character window computes the same numbers.
      assert.equal(previewInSync(src), true, "window = server");

      // 4. Off (back to what was worn before): exact old numbers. On again: the same numbers as the first time.
      for (const k of KIT[role]) {
        const old = bareWorn.find((e) => e.slot === k.slot);
        if (old) await ask(p, C2S.equip, { stackId: old.stackId });
        else await ask(p, C2S.unequip, { slot: k.slot });
      }
      const sameAsBefore = () => JSON.stringify((p.inventories.at(-1)?.equipped ?? []).map((e) => [e.slot, e.itemTypeId]).sort()) === JSON.stringify(bareWorn.map((e) => [e.slot, e.itemTypeId]).sort());
      await until(sameAsBefore, "ถอดกลับเป็นชุดเดิม");
      const off = await resend(p);
      assert.deepEqual(shown(off), shown(bare), "off = before");
      assert.equal(me().maxHp, bareHp, "room HP max = before");
      assert.equal(sum(seat().worn.stats), 0, "no stats from gear left");
      const bag = p.inventories.at(-1)!.stacks;
      for (const [i, k] of KIT[role].entries()) {
        // By id: the free acorn bow (G7.106) is the same type as the kit bow.
        const stack = bag.find((s) => s.itemTypeId === k.item && s.stackId === stacks[i]);
        assert.ok(stack, `${k.item} back in the bag`);
        await ask(p, C2S.equip, { stackId: stack.stackId });
      }
      await until(() => KIT[role].every((k) => p.inventories.at(-1)?.equipped?.some((e) => e.slot === k.slot && e.itemTypeId === k.item)), "สวมกลับครบ");
      const again = await resend(p);
      assert.deepEqual(shown(again), shown(worn), "on again = first time on");

      // 3. Preview before spending = the server's result after spending.
      for (const stat of [power, "vit", "int"] as const) {
        const before = p.growths.at(-1)!;
        const view = windowSource(p, before).src;
        const lines = statPreview(view, { [stat]: 1 });
        assert.ok(lines.length > 0, `${stat} +1 changes something`);
        const n = p.allocations.length;
        p.sdk.send(C2S.allocateStats, { requestId: newRequestId(), add: { [stat]: 1 } });
        await until(() => p.allocations.length > n, "ลงแต้ม");
        assert.equal(p.allocations.at(-1)!.ok, true, JSON.stringify(p.allocations.at(-1)));
        const after = await resend(p);
        assert.equal(after.stats![stat], before.stats![stat] + 1);
        for (const k of ["atk", "def", "matk", "mdef", "maxHp", "critPct", "maxMp"] as const) {
          const delta = lines.find((l) => l.key === k)?.delta ?? 0;
          assert.equal((after.combat![k] ?? 0) - (before.combat![k] ?? 0), delta, `${stat} +1 → ${k}: preview ${delta}`);
        }
        assert.equal(previewInSync(windowSource(p, after).src), true, "still in sync after spending");
      }
      await p.sdk.leave();
    });
  }
}

test("G7.108 MDEF จากอุปกรณ์ (วันนี้ยังไม่มีของชิ้นไหนให้): ทาง Novice นับ หน้าตัวละครเท่ากัน ถอดแล้วกลับค่าเดิม", async () => {
  // ตัวเลข mdef 4 และ INT 3 เป็นค่าทดสอบเท่านั้น
  const seat = new GrowthSeat(await createMemoryGrowthLedger().loadGrowth("g7108-mdef"), 10);
  assert.equal(seat.noviceProfile, true);
  const bare = seat.snapshot(10);
  const gear: GearTotals = { ...emptyGearTotals(), mdef: 4, stats: { str: 0, agi: 0, vit: 0, int: 3, dex: 0, luk: 0 } };
  seat.setGear(gear);
  const worn = seat.snapshot(10);
  assert.equal(worn.combat!.mdef, bare.combat!.mdef + 4 + 3);
  assert.equal(worn.combat!.matk, bare.combat!.matk + 3);
  assert.equal(worn.maxMp, bare.maxMp + 3 * NOVICE.mpPerInt);
  assert.equal(worn.stats!.int, bare.stats!.int + 3);
  const src: PreviewSource = { level: 10, jobId: worn.jobId!, stats: worn.stats!, skillRanks: {}, combat: worn.combat!, gear: gearCombat(gear) };
  assert.equal(previewInSync(src), true, "window = server with gear MDEF");
  assert.deepEqual(statPreview(src, { int: 1 }).map((l) => [l.key, l.delta]), [["matk", 1], ["mdef", 1], ["maxMp", NOVICE.mpPerInt], ["magicPenetrationPct", NOVICE.magicPenetrationPerInt]]);
  seat.setGear(emptyGearTotals());
  assert.deepEqual(shown(seat.snapshot(10)), shown(bare), "off = before");
});
