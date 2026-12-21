// (แชมป์ G7.87 · 19 ธ.ค. 2026) ตรวจรวม G7.86: หน้าตัวละครคิดเลขจากรายการของที่สวม (ข้อความ S2C.inventory) ด้วยฟังก์ชันเดียวกับหน้าต่าง
// (activeGearTotals → gearCombat → progressionCombat) แล้วต้องได้ค่าเท่ากับที่เซิร์ฟเวอร์ใช้จริงทุกตัว
// ของหายาก 2 ออปชันหลายชิ้น ในสามโหมดสวิตช์: ไม่ตั้ง (เครื่องเจ้าของ) · =1 (เบต้า) · =0 (โหมดเก่า)
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, type EquipResult, type GrowthSnapshot, type InventorySnapshot, type RejectedEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { rollMeadowQuality, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { activeGearTotals, gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { progressionCombat } from "@upclass/shared/rules/derived-stats.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { setTrialClasses } from "../../src/trial-classes.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setCombatStats, setGearEffects } from "../../src/growth/combat-stats.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-window-parity-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => {
  setCombatStats(false);
  setGearEffects(false);
  setTrialClasses(false);
  resetFieldRoomConfig();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ผลสุ่มหายาก 2 ออปชันค่าสูงสุด (เหมือนเทสต์ของ Codex) */
function rare(itemTypeId: string, instanceId: string): Quality {
  const draws = [0.99, 0, 0.99, 0, 0.99];
  const q = rollMeadowQuality(itemTypeId, instanceId, () => draws.shift()!)!;
  assert.equal(q.grade, "rare");
  assert.equal(q.options.length, 2);
  return q;
}

type Role = "warrior" | "mage";
const KIT: Record<Role, string[]> = {
  warrior: [ITEM.trackerSword, ITEM.travelerShield, ITEM.leatherCap],
  mage: [ITEM.leafStaff, ITEM.puffcapBook, ITEM.leatherCap],
};

interface Seen {
  answers: (EquipResult | RejectedEvent)[];
  inventories: InventorySnapshot[];
  growths: GrowthSnapshot[];
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function settle(room: { advance(ms: number): void }) {
  for (let i = 0; i < 6; i++) {
    room.advance(50);
    await sleep(25);
  }
}

async function wearRareKit(key: string, role: Role) {
  const trial = { mageTrial: role === "mage" };
  const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(key, trial).playerKey, "User");
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  await services.save.applyKillReward({ playerId, rewardId: "lv10-" + key, expGained: 2460, newLevel: 10, newExp: 0 });
  const stacks: { stackId: string; quality: Quality }[] = [];
  for (const id of KIT[role]) {
    const quality = rare(id, key + ":" + id);
    const [g] = services.loot.spawnDrops({ monsterId: key + id, x: 12, y: 12, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId: id, qty: 1, x: 12, y: 12, quality }] });
    const got = await services.loot.pickup({ requestId: "pick-" + key + id, playerId, playerX: 12, playerY: 12, dropId: g!.dropId, now: 1 });
    assert.ok(got.ok && got.stack);
    stacks.push({ stackId: got.stack.stackId, quality });
  }
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } });
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "User", ...trial })) as SdkRoom;
  const c: Seen = { answers: [], inventories: [], growths: [] };
  for (const type of [S2C.equipResult, S2C.rejected]) sdk.onMessage(type, (m: EquipResult | RejectedEvent) => c.answers.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  sdk.onMessage(S2C.growth, (m: GrowthSnapshot) => c.growths.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.interaction, S2C.sellResult]) sdk.onMessage(type, () => {});
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0 && c.growths.length > 0, "first inventory and growth");
  const bare = c.growths.at(-1)!;
  for (const s of stacks) {
    const n = c.answers.length;
    sdk.send(C2S.equip, { requestId: "eq-" + s.stackId, stackId: s.stackId });
    await until(() => c.answers.length > n, "equip answer");
    assert.equal((c.answers[n] as EquipResult).ok, true, JSON.stringify(c.answers[n]));
  }
  await settle(room as unknown as FieldRoom);
  const worn = c.growths.at(-1)!;
  const inv = c.inventories.at(-1)!;
  const me = room.state.players.get(sdk.sessionId)!;
  const rt = [...(room as unknown as { runtimes: Map<string, { growth: { worn: GearTotals } }> }).runtimes.values()][0]!;
  return { room, sdk, bare, worn, inv, me, serverGear: rt.growth.worn, stacks };
}

/** เลขบนหน้าตัวละคร: ทำแบบ bag-v88 previewSource + stat-preview calc จากข้อความที่เครื่องผู้เล่นได้รับเท่านั้น */
function windowNumbers(g: GrowthSnapshot, inv: InventorySnapshot, level: number, role: Role) {
  const gear = activeGearTotals(inv.equipped ?? [], role);
  const combat = g.combat?.progression
    ? progressionCombat({ level, jobId: g.jobId!, stats: g.stats!, skillRanks: g.skillRanks ?? {}, gear: gearCombat(gear) }, g.combat.progression)
    : undefined;
  return { gear, combat };
}

for (const [mode, env] of [
  ["ไม่ตั้งสวิตช์ (เครื่องเจ้าของ)", { combat: false, gear: true }],
  ["UPCLASS_COMBAT_STATS=1 (เบต้า)", { combat: true, gear: true }],
  ["UPCLASS_COMBAT_STATS=0", { combat: false, gear: false }],
] as const) {
  for (const role of ["warrior", "mage"] as const) {
    test(`G7.87 หน้าตัวละครเท่ากับเซิร์ฟเวอร์ · ${mode} · ${role} สวมของหายาก 2 ออปชัน 3 ชิ้น`, async () => {
      setCombatStats(env.combat);
      setGearEffects(env.gear);
      setTrialClasses(true);
      const key = `parity-${role}-${env.combat ? 1 : 0}${env.gear ? 1 : 0}`;
      const r = await wearRareKit(key, role);
      try {
        assert.equal(r.me.level, 10);
        // ของที่สวมในข้อความของเจ้าของมีเกรดและออปชันครบทุกชิ้น
        for (const s of r.stacks) assert.deepEqual(r.inv.equipped!.find((e) => e.stackId === s.stackId)?.quality, s.quality);
        const win = windowNumbers(r.worn, r.inv, r.me.level, role);
        // ค่าจากของ: หน้าต่างเท่ากับเซิร์ฟเวอร์ทุกช่อง รวมออปชัน 6 ตัวและค่าสเตตัส
        assert.deepEqual(win.gear, r.serverGear);
        assert.equal(Object.keys(win.gear.bonus ?? {}).length > 0, true, "มีออปชันเข้าผลรวม");
        // MP สูงสุด: ฐาน + ของ (ตำรา MP 12 + ออปชัน MP)
        assert.equal(r.worn.maxMp, r.bare.maxMp + win.gear.mp, "MP สูงสุด");
        // HP สูงสุดในห้อง = ค่าต่อสู้ที่ส่งให้หน้าต่าง
        assert.equal(r.me.maxHp, r.worn.combat!.maxHp);
        if (env.gear) {
          // ค่าพลังทั้งก้อน: หน้าต่างคิดเองแล้วเท่ากับเซิร์ฟเวอร์ (atk def matk mdef maxHp crit)
          assert.ok(r.worn.combat!.progression, "โหมดใหม่ส่ง progression");
          assert.deepEqual(win.combat, r.worn.combat);
          // สเตตัสที่แสดง = แต้มเดิม + ค่าสเตตัสจากของ
          for (const id of STAT_IDS) assert.equal(r.worn.stats![id] - r.bare.stats![id], win.gear.stats[id], id);
        } else {
          // โหมดเก่า: ไม่มีตัวอย่าง เซิร์ฟเวอร์ไม่บวกค่าสเตตัสจากของ
          assert.equal(r.worn.combat!.progression, undefined);
          assert.deepEqual(r.worn.stats, r.bare.stats);
        }
        const pick = (g: GrowthSnapshot) => ({ atk: g.combat!.atk, def: g.combat!.def, matk: g.combat!.matk, maxHp: g.combat!.maxHp, crit: g.combat!.critPct, maxMp: g.maxMp });
        console.log("G7.87", mode, role, JSON.stringify({ bare: pick(r.bare), worn: pick(r.worn) }));
      } finally {
        await r.sdk.leave();
      }
    });
  }
}
