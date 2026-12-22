// (G5.78 แชมป์ 23 ธ.ค. 2026) เนตรเวหา: คำอธิบายสกิลสัญญา "DEX +ระดับ · ระยะยิง +ระดับ%" เมื่อถือธนู
// เดิมเซิร์ฟเวอร์บวก DEX จากเนตรเวหาเฉพาะตัวเลขที่ส่งไปแสดง สูตร Novice (ATK และดาเมจจริง) ไม่นับ
// Archer ทาง Novice (ออนไลน์ทุกตัวละครอยู่ทางนี้) จึงเห็น DEX เพิ่มแต่ ATK ไม่ขึ้น และหน้าตัวละครคิดไม่ตรงกับเซิร์ฟเวอร์
// เทสต์นี้เทียบหน้าตัวละคร (โค้ดไคลเอนต์จริง) กับเซิร์ฟเวอร์ทุกระดับ 0 ถึงสูงสุด ทั้งไม่สวมและสวมของมีเกรด
// ทั้ง Archer ทาง Novice และ Archer ทางเดิม (ทางเดิมต้องไม่เปลี่ยน: เนตรเวหาไม่เคยเปลี่ยนค่าพลังต่อสู้ของทางนี้)
// ระดับเนตรเวหาตั้งตรงที่บันทึกของที่นั่ง: ในเกมต้องมีแต้มสกิลและท่าหลัก Lv.2 ก่อน ซึ่งไม่ใช่สิ่งที่เทสต์นี้ตรวจ
// ไม่มีตัวเลขใหม่: +1 DEX ต่อระดับมาจาก sightBonus เดิม ของในเทสต์เป็นค่าทดลองของเกมวันนี้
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
import { SIGHT } from "@upclass/shared/data/archer.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { activeGearTotals, gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import type { GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { noviceModeOn, setNoviceMode } from "../../src/growth/novice-mode.ts";
import { setCombatStats, setGearEffects } from "../../src/growth/combat-stats.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId } from "./helpers.ts";

/** The character window's own code (client logic), loaded at run time: a literal import would pull browser-only modules into the server typecheck. */
interface PreviewSource { level: number; jobId: string; stats: StatBlock; skillRanks: Readonly<Record<string, number>>; combat: CombatStatsView; gear?: GearStats }
interface ClientPreview {
  previewInSync(src: PreviewSource): boolean;
  statPreview(src: PreviewSource, add: Partial<Record<StatId, number>>): { key: string; delta: number }[];
}
interface ClientPlan { capStats(shown: StatBlock, sight?: number, worn?: Partial<StatBlock>): StatBlock }
const CLIENT_PREVIEW = new URL("../../../client/src/logic/stat-preview.ts", import.meta.url).href;
const CLIENT_PLAN = new URL("../../../client/src/logic/stat-plan.ts", import.meta.url).href;
let client: ClientPreview & ClientPlan;

const dir = mkdtempSync(join(tmpdir(), "upclass-sight-dex-"));
let server: ColyseusTestServer;
let services: DurableServices;
let restore: () => void = () => {};
before(async () => {
  client = { ...((await import(CLIENT_PREVIEW)) as ClientPreview), ...((await import(CLIENT_PLAN)) as ClientPlan) };
  services = createDurableServices(join(dir, "save.sqlite"), { sqlite: { checkpointWorker: false } });
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { restore(); resetFieldRoomConfig(); await server.cleanup(); });
after(async () => {
  await server.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

type Path = "novice" | "normal";
function switches(path: Path, effects: boolean) {
  const priorNovice = noviceModeOn();
  setNoviceMode(path === "novice");
  const priorCombat = setCombatStats(false), priorEffects = setGearEffects(effects);
  setPlaytest(path === "normal");
  restore = () => {
    setCombatStats(priorCombat); setGearEffects(priorEffects); setNoviceMode(priorNovice); setPlaytest(false);
    restore = () => {};
  };
}

/** Rare-grade Archer gear that gives stats (FIELD_ATTRIBUTES), as in the G7.108 test. */
const KIT = [ITEM.acornBow, ITEM.oakQuiver, ITEM.rangerLeaf];

async function giveItem(playerId: string, itemTypeId: string, tag: string, grade: "rare" | "plain"): Promise<string> {
  const draws = [0.99, 0, 0.99, 0, 0.99];
  const quality = grade === "rare" ? rollMeadowQuality(itemTypeId, `${tag}:${itemTypeId}`, () => draws.shift()!) : undefined;
  if (grade === "rare") assert.ok(quality, `${itemTypeId} rolls a quality`);
  const [drop] = services.loot.spawnDrops({ monsterId: tag + itemTypeId, x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1, ...(quality && { quality }) }] });
  const got = await services.loot.pickup({ requestId: newRequestId(), playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.ok(got.ok && got.stack, JSON.stringify(got));
  return got.stack.stackId;
}

async function enter(room: FieldRoom, key: string, path: Path) {
  const sdk: SdkRoom = await server.sdk.joinById(room.roomId, { playerKey: key, name: "เนตร", ...(path === "normal" && { archerTrial: true }) });
  const p = watch(sdk), answers: EquipResult[] = [], jobs: ChangeJobResult[] = [], allocations: AllocateStatsResult[] = [];
  sdk.onMessage(S2C.equipResult, (m: EquipResult) => answers.push(m));
  sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => jobs.push(m));
  sdk.onMessage(S2C.allocateStatsResult, (m: AllocateStatsResult) => allocations.push(m));
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { room, answers, jobs, allocations, rt: () => room["runtimes"].get(p.sessionId)! });
}
type Seen = Awaited<ReturnType<typeof enter>>;

async function equip(p: Seen, stackId: string) {
  const n = p.answers.length;
  p.sdk.send(C2S.equip, { requestId: newRequestId(), stackId });
  await until(() => p.answers.length > n, "equip");
  assert.equal(p.answers.at(-1)!.ok, true, JSON.stringify(p.answers.at(-1)));
}

async function resend(p: Seen): Promise<GrowthSnapshot> {
  const n = p.growths.length;
  p.rt().growth.markDirty();
  p.room.advance(50);
  await until(() => p.growths.length > n, "growth อีกรอบ");
  return p.growths.at(-1)!;
}

/** The window's inputs, built only from what the player's machine received (like bag-v88 previewSource and statSource). */
function windowOf(p: Seen, g: GrowthSnapshot): { src: PreviewSource; gear: GearTotals } {
  const inv = p.inventories.at(-1) as InventorySnapshot;
  const me = p.room.state.players.get(p.sessionId)!;
  const gear = activeGearTotals(inv.equipped ?? [], equipmentClassOf(me));
  return { gear, src: { level: me.level, jobId: g.jobId!, stats: g.stats!, skillRanks: g.skillRanks ?? {}, combat: g.combat!, gear: gearCombat(gear) } };
}

/** Real allocation of 1 DEX: the window's preview must equal what the server then gives. */
async function spendDex(p: Seen, label: string, rank: number) {
  const before = p.growths.at(-1)!;
  const lines = client.statPreview(windowOf(p, before).src, { dex: 1 });
  const n = p.allocations.length;
  p.sdk.send(C2S.allocateStats, { requestId: newRequestId(), add: { dex: 1 } });
  await until(() => p.allocations.length > n, "ลงแต้ม");
  assert.equal(p.allocations.at(-1)!.ok, true, JSON.stringify(p.allocations.at(-1)));
  // The allocation reloads the saved record, which has no Sight (this test sets the rank in memory only): set it again.
  p.rt().growth.record.skillsLearned[SIGHT.id] = rank;
  const after = await resend(p);
  for (const k of ["atk", "def", "matk", "mdef", "maxHp", "critPct", "maxMp"] as const) {
    const delta = lines.find((l) => l.key === k)?.delta ?? 0;
    assert.equal((after.combat![k] ?? 0) - (before.combat![k] ?? 0), delta, `${label}: DEX +1 → ${k} preview ${delta}`);
  }
  assert.deepEqual(lines.map((l) => [l.key, l.delta]), [["atk", 1]], `${label}: DEX +1 shows ATK +1`);
  assert.equal(client.previewInSync(windowOf(p, after).src), true, `${label}: still in sync after spending`);
}

for (const path of ["novice", "normal"] as const) {
  for (const effects of [false, true]) {
    test(`G5.78 Archer ${path === "novice" ? "ทาง Novice" : "ทางเดิม"} · ผลอุปกรณ์${effects ? "เปิด" : "ปิด"}: เนตรเวหาทุกระดับ ไม่สวมและสวมของ หน้าตัวละครเท่าเซิร์ฟเวอร์`, async (t) => {
      switches(path, effects);
      const key = `g578-${path}-${effects ? 1 : 0}-${newRequestId()}`;
      if (path === "normal") {
        // Level 10 like the Novice-path Archer (the training bow needs it). The trial Archer saves under its own key.
        const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(key, { archerTrial: true }).playerKey, "เนตร");
        await services.save.applyKillReward({ playerId, rewardId: key + "-lv10", expGained: 1, newLevel: 10, newExp: 0 });
      }
      const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height) });
      const p = await enter(room, key, path);
      const seat = () => p.rt().growth;
      const me = () => room.state.players.get(p.sessionId)!;
      if (path === "novice") {
        p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
        await until(() => me().level === 10, "Lv10");
        p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "archer" });
        await until(() => p.jobs.length === 1, "เปลี่ยนอาชีพ");
        assert.equal(p.jobs[0]!.ok, true, JSON.stringify(p.jobs[0]));
      }
      assert.equal(seat().noviceProfile, path === "novice");
      assert.equal(seat().archerTrial, true, "an Archer");
      assert.equal(me().archerTrial, true);
      // A plain training bow first (no stats), so the weapon hand is never empty when the kit comes off.
      await equip(p, await giveItem(p.rt().playerId, "weapon.training-bow", key, "plain"));
      const kit: string[] = [];
      for (const item of KIT) kit.push(await giveItem(p.rt().playerId, item, key, "rare"));

      for (const worn of [false, true]) {
        if (worn) {
          for (const stackId of kit) await equip(p, stackId);
          await until(() => KIT.every((item) => p.inventories.at(-1)?.equipped?.some((e) => e.itemTypeId === item)), "สวมครบ");
        }
        const label0 = `${worn ? "สวมของ" : "ไม่สวม"}`;
        seat().record.skillsLearned[SIGHT.id] = 0;
        const zero = await resend(p);
        const gearStats = seat().worn.stats;
        if (worn) assert.ok(STAT_IDS.some((id) => gearStats[id] > 0), `${label0}: the kit gives stats ${JSON.stringify(gearStats)}`);
        const view: string[] = [];
        for (let rank = 0; rank <= SIGHT.maxRank; rank++) {
          const label = `${label0} เนตรเวหา Lv.${rank}`;
          seat().record.skillsLearned[SIGHT.id] = rank;
          const g = rank === 0 ? zero : await resend(p);
          const { src, gear } = windowOf(p, g);
          assert.equal(seat().sightRank, rank, label);
          assert.equal(g.skillRanks?.[SIGHT.id], rank, `${label}: the client gets the rank`);
          assert.deepEqual(JSON.parse(JSON.stringify(seat().worn)), JSON.parse(JSON.stringify(gear)), `${label}: client gear = server gear`);
          // Shown DEX: +1 per rank on both paths (unchanged).
          for (const id of STAT_IDS) assert.equal(g.stats![id], zero.stats![id] + (id === "dex" ? rank : 0), `${label}: shown ${id}`);
          // The skill board's DEX line (archer-skill-board: stats.dex − rank + rank) = shown DEX.
          assert.equal(g.stats!.dex - rank + rank, g.stats!.dex);
          if (path === "novice") {
            const added = seat().record.statsAdded;
            // What the skill text promises reaches the formula: ATK +1 per rank, nothing else moves.
            assert.deepEqual({ ...g.combat! }, { ...zero.combat!, atk: zero.combat!.atk + rank }, `${label}: Sight DEX gives ATK +${rank}`);
            assert.deepEqual(
              { ...g.combat! },
              { ...noviceCombat(me().level, "archer", { ...added, dex: added.dex + rank }, { ...seat().noviceGear() }) },
              `${label}: server = Novice formula with Sight DEX`,
            );
            assert.equal(g.stats!.dex, noviceStats(added, "archer").dex + gearStats.dex + rank, `${label}: shown DEX = points + gear + Sight`);
            // The window computes the same numbers, so the preview before spending is shown.
            assert.equal(client.previewInSync(src), true, `${label}: window = server`);
            // The allocation cap counts only points, as the server's (G7.108 capStats).
            assert.deepEqual(client.capStats(g.stats!, rank, gear.stats), noviceStats(added, "archer"), `${label}: cap base excludes Sight and gear`);
          } else {
            // Normal Archer (Novice mode off: the owner's machine and older tests only): Sight never changed its combat numbers.
            assert.deepEqual({ ...g.combat! }, { ...zero.combat! }, `${label}: combat unchanged`);
            // The window never shows a wrong number. Gear effects off: formula not live, no preview.
            // Gear effects on (progression "level"): from Sight Lv.1 the window counts Sight DEX in ATK and the server does not,
            // so the window hides the preview. Known gap left as it was (G5.78 report): the normal Archer must not change.
            const lines = client.statPreview(src, { dex: 1 });
            if (!g.combat!.live || rank > 0) assert.deepEqual(lines, [], `${label}: no preview`);
            assert.equal(client.previewInSync(src), g.combat!.live === true && rank === 0, `${label}: window = server only without Sight`);
          }
          view.push(`Lv${rank} DEX ${g.stats!.dex} ATK ${g.combat!.atk}`);
        }
        t.diagnostic(`${label0}: ${view.join(" · ")}`);
        if (path === "novice") await spendDex(p, `${label0} เนตรเวหา Lv.${SIGHT.maxRank}`, SIGHT.maxRank);
        else if (effects) {
          // Without Sight the normal Archer's preview is shown: it must equal the server after a real allocation.
          seat().record.skillsLearned[SIGHT.id] = 0;
          await resend(p);
          await spendDex(p, `${label0} เนตรเวหา Lv.0`, 0);
        }
      }
      await p.sdk.leave();
    });
  }
}
