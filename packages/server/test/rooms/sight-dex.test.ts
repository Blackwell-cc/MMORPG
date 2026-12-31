// (G5.78 แชมป์ 23 ธ.ค. 2026) เนตรเวหา: คำอธิบายสกิลสัญญา "DEX +ระดับ · ระยะยิง +ระดับ%" เมื่อถือธนู
// เดิมเซิร์ฟเวอร์บวก DEX จากเนตรเวหาเฉพาะตัวเลขที่ส่งไปแสดง สูตร Novice (ATK และดาเมจจริง) ไม่นับ
// ตอนนี้ Archer ทาง Novice (ออนไลน์ทุกตัวละครอยู่ทางนี้) ได้ DEX เมื่อถือธนูเท่านั้น และทุกทางอ่านค่าเดียว (GrowthSeat.sightDex)
// ตัวเลขที่แสดง สูตร หน้าตัวละคร (S2C.growth.sightDex: เพดานลงแต้ม ดูผลก่อนกด หน้าสกิล) จึงนับครั้งเดียว
// เทสต์ 1-4: ทุกระดับ 0 ถึงสูงสุด ไม่ถือธนู ถือธนู สวมของมีเกรด ผลอุปกรณ์ปิดและเปิด ทั้ง Archer ทาง Novice และทางเดิม
//   (ทางเดิมต้องไม่เปลี่ยน: ข้อความ growth ทุกฉบับมีลายนิ้วมือไว้เทียบกับโค้ดก่อน G5.78) ระดับตั้งตรงที่บันทึกของที่นั่ง
// เทสต์ 5: เรียนเนตรเวหาจริงผ่าน C2S.learnSkills ไม่ถือและถือธนู ถอดแล้วสวมกลับ และระยะยิงที่เซิร์ฟเวอร์ตรวจ (canCast)
// ไม่มีตัวเลขใหม่: +1 DEX ต่อระดับมาจาก sightBonus เดิม ของในเทสต์เป็นค่าทดลองของเกมวันนี้
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S, S2C, FIRST_MAP,
  type AllocateStatsResult, type ChangeJobResult, type CombatStatsView, type EquipResult, type GrowthSnapshot, type InventorySnapshot, type LearnSkillsResult,
  type StatBlock, type StatId,
} from "@upclass/shared";
import { CLASS_ARMS, ITEM } from "@upclass/shared/data/items.ts";
import { ARCHER_RANGE, SIGHT, VOLLEY, archerRange } from "@upclass/shared/data/archer.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { activeGearTotals, gearCombat, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import type { GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { noviceModeOn, setNoviceMode } from "../../src/growth/novice-mode.ts";
import { setCombatStats, setGearEffects } from "../../src/growth/combat-stats.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { canCast, playtestIdentity } from "../../src/rooms/mage.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId,metTrainer } from "./helpers.ts";

/** The character window's own code (client logic), loaded at run time: a literal import would pull browser-only modules into the server typecheck. */
interface PreviewSource { level: number; jobId: string; stats: StatBlock; skillRanks: Readonly<Record<string, number>>; combat: CombatStatsView; gear?: GearStats }
interface ClientPreview {
  previewInSync(src: PreviewSource): boolean;
  statPreview(src: PreviewSource, add: Partial<Record<StatId, number>>): { key: string; delta: number; unused?: string }[];
}
interface ClientPlan {
  capStats(shown: StatBlock, sight?: number, worn?: Partial<StatBlock>): StatBlock;
  sightDexOf(g: { sightDex?: number; skillRanks?: Readonly<Record<string, number>> } | undefined): number;
}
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
  for (const k of ["atk", "def", "matk", "mdef", "maxHp", "critPct", "maxMp", "attackSpeedPct", "dodgePct", "critDamagePct", "penetrationPct", "magicPenetrationPct", "castSpeedPct"] as const) {
    const delta = lines.find((l) => l.key === k)?.delta ?? 0;
    assert.equal(Math.round(((after.combat![k] ?? 0) - (before.combat![k] ?? 0)) * 10) / 10, delta, `${label}: DEX +1 → ${k} preview ${delta}`);
  }
  assert.deepEqual(lines.filter((l) => !l.unused).map((l) => [l.key, l.delta]), after.combat!.profile === "novice" ? [["atk", 1], ["penetrationPct", 0.5]] : [["atk", 1]], `${label}: DEX +1 shows ATK +1 (Novice line: and penetration +0.5%)`);
  assert.equal(client.previewInSync(windowOf(p, after).src), true, `${label}: still in sync after spending`);
}

for (const path of ["novice", "normal"] as const) {
  for (const effects of [false, true]) {
    test(`G5.78 Archer ${path === "novice" ? "ทาง Novice" : "ทางเดิม"} · ผลอุปกรณ์${effects ? "เปิด" : "ปิด"}: เนตรเวหาทุกระดับ ${path === "novice" ? "ไม่ถือธนู " : ""}ถือธนู สวมของ หน้าตัวละครเท่าเซิร์ฟเวอร์`, async (t) => {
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
      if (path === "novice") await becomeArcher(p);
      assert.equal(seat().noviceProfile, path === "novice");
      assert.equal(seat().archerTrial, true, "an Archer");
      assert.equal(me().archerTrial, true);
      const bowStack = await giveItem(p.rt().playerId, "weapon.training-bow", key, "plain");
      const kit: string[] = [];
      for (const item of KIT) kit.push(await giveItem(p.rt().playerId, item, key, "rare"));

      // Novice path: with an empty hand (becomeArcher takes the free bow off) Sight gives no DEX until a bow is held.
      const phases = path === "novice" ? (["no bow", "bow", "bow + kit"] as const) : (["bow", "bow + kit"] as const);
      for (const phase of phases) {
        if (phase === "bow") await equip(p, bowStack);
        if (phase === "bow + kit") {
          for (const stackId of kit) await equip(p, stackId);
          await until(() => KIT.every((item) => p.inventories.at(-1)?.equipped?.some((e) => e.itemTypeId === item)), "สวมครบ");
        }
        const hand = p.inventories.at(-1)?.equipped?.find((e) => e.slot === "right-hand")?.itemTypeId;
        // (The normal Archer never reads bowWorn: Sight DEX there is the rank, as before.)
        if (path === "novice") assert.equal(seat().bowWorn, phase !== "no bow", `${phase}: bow in hand ${hand}`);
        seat().record.skillsLearned[SIGHT.id] = 0;
        const zero = await resend(p);
        const gearStats = seat().worn.stats;
        if (phase === "bow + kit") assert.ok(STAT_IDS.some((id) => gearStats[id] > 0), `${phase}: the kit gives stats ${JSON.stringify(gearStats)}`);
        const view: string[] = [];
        for (let rank = 0; rank <= SIGHT.maxRank; rank++) {
          const label = `${phase} เนตรเวหา Lv.${rank}`;
          /** DEX Sight should give: the rank while a bow is held (the normal Archer always had the rank). */
          const sight = phase === "no bow" ? 0 : rank;
          seat().record.skillsLearned[SIGHT.id] = rank;
          const g = rank === 0 ? zero : await resend(p);
          const { src, gear } = windowOf(p, g);
          assert.equal(seat().sightRank, rank, label);
          assert.equal(g.skillRanks?.[SIGHT.id], rank, `${label}: the client gets the rank`);
          assert.deepEqual(JSON.parse(JSON.stringify(seat().worn)), JSON.parse(JSON.stringify(gear)), `${label}: client gear = server gear`);
          for (const id of STAT_IDS) assert.equal(g.stats![id], zero.stats![id] + (id === "dex" ? sight : 0), `${label}: shown ${id}`);
          // Counted once: the window takes off exactly what the server put in (skill board line and cap).
          assert.equal(client.sightDexOf(g), sight, `${label}: the window reads the same Sight DEX`);
          assert.equal(g.stats!.dex - client.sightDexOf(g), zero.stats!.dex, `${label}: skill board base DEX`);
          if (path === "novice") {
            const added = seat().record.statsAdded;
            assert.equal(g.sightDex, sight, `${label}: S2C.growth.sightDex`);
            assert.equal(seat().sightDex, sight);
            // What the skill text promises reaches the formula: ATK +1 per rank while a bow is held, and (G4.28) the armor penetration every point of DEX gives. Nothing else moves.
            assert.deepEqual({ ...g.combat! }, { ...zero.combat!, atk: zero.combat!.atk + sight, penetrationPct: Math.round((zero.combat!.penetrationPct! + sight * NOVICE.penetrationPerDex) * 10) / 10, magicPenetrationPct: Math.round((zero.combat!.magicPenetrationPct! + sight * NOVICE.penetrationPerDex) * 10) / 10 }, `${label}: Sight DEX gives ATK +${sight}`);
            assert.deepEqual(
              { ...g.combat! },
              { ...noviceCombat(me().level, "archer", { ...added, dex: added.dex + sight }, { ...seat().noviceGear() }) },
              `${label}: server = Novice formula with Sight DEX once`,
            );
            assert.equal(g.stats!.dex, noviceStats(added, "archer").dex + gearStats.dex + sight, `${label}: shown DEX = points + gear + Sight`);
            assert.equal(client.previewInSync(src), true, `${label}: window = server`);
            // The allocation cap counts only points, as the server's (G7.108 capStats), with the value bag-v88 passes.
            assert.deepEqual(client.capStats(g.stats!, client.sightDexOf(g), gear.stats), noviceStats(added, "archer"), `${label}: cap base excludes Sight and gear`);
          } else {
            // Normal Archer (Novice mode off: the owner's machine and older tests only): the message has no new field
            // and Sight never changed its combat numbers.
            assert.equal("sightDex" in g, false, `${label}: no new field for the normal Archer`);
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
        t.diagnostic(`${phase}: ${view.join(" · ")}`);
        if (path === "novice") await spendDex(p, `${phase} เนตรเวหา Lv.${SIGHT.maxRank}`, SIGHT.maxRank);
        else if (effects) {
          // Without Sight the normal Archer's preview is shown: it must equal the server after a real allocation.
          seat().record.skillsLearned[SIGHT.id] = 0;
          await resend(p);
          await spendDex(p, `${phase} เนตรเวหา Lv.0`, 0);
        }
      }
      if (path === "normal") {
        // Fingerprint of every growth message the normal Archer received: compared with the code before G5.78 (report).
        t.diagnostic(`normal Archer growth fingerprint ${createHash("sha256").update(JSON.stringify(p.growths)).digest("hex").slice(0, 16)} (${p.growths.length} messages)`);
      }
      await p.sdk.leave();
    });
  }
}

async function becomeArcher(p: Seen) {
  const me = () => p.room.state.players.get(p.sessionId)!;
  p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
  await until(() => me().level === 10, "Lv10");
  await metTrainer(p.room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "archer" });
  await until(() => p.jobs.length === 1, "เปลี่ยนอาชีพ");
  assert.equal(p.jobs[0]!.ok, true, JSON.stringify(p.jobs[0]));
  const hand = () => p.inventories.at(-1)?.equipped?.find((e) => e.slot === "right-hand")?.itemTypeId;
  assert.equal(hand(), CLASS_ARMS.archer, "G7.106: the free bow is in the hand right after the class change");
  // These tests also measure an empty hand. The Novice game never empties it (G7.105), so lift that rule for one step.
  setNoviceMode(false);
  const n = p.answers.length;
  p.sdk.send(C2S.unequip, { requestId: newRequestId(), slot: "right-hand" });
  await until(() => p.answers.length > n && hand() === undefined, "ถอดธนูฟรี");
  setNoviceMode(true);
}

test("G5.78 Archer ทาง Novice เรียนเนตรเวหาจริง: ไม่ถือธนูไม่ได้ DEX ถือแล้วได้ทันที อัประดับแล้วขึ้นทันที ถอดแล้วหาย สวมกลับเท่าเดิม ระยะยิง +ระดับ%", async (t) => {
  switches("novice", false);
  const key = `g578-learn-${newRequestId()}`;
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height) });
  const p = await enter(room, key, "novice");
  const answers: LearnSkillsResult[] = [];
  p.sdk.onMessage(S2C.learnSkillsResult, (m: LearnSkillsResult) => answers.push(m));
  const seat = () => p.rt().growth;
  const me = () => room.state.players.get(p.sessionId)!;
  await becomeArcher(p);
  // Job Level 10 stands in for the Job EXP an Archer earns by hunting (skill points come from Job Level).
  seat().jobLevel = 10;
  const learn = async (ranks: Record<string, number>) => {
    const n = answers.length;
    p.sdk.send(C2S.learnSkills, { requestId: newRequestId(), ranks });
    await until(() => answers.length > n, "เรียนสกิล");
    const a = answers.at(-1)!;
    assert.equal(a.ok, true, JSON.stringify(a));
    return a.growth!;
  };
  const formula = (g: GrowthSnapshot, sight: number) => {
    const added = seat().record.statsAdded;
    assert.deepEqual({ ...g.combat! }, { ...noviceCombat(me().level, "archer", { ...added, dex: added.dex + sight }, { ...seat().noviceGear() }) }, `Sight DEX ${sight} in the formula`);
    assert.equal(g.sightDex, sight);
    assert.equal(g.stats!.dex, noviceStats(added, "archer").dex + seat().worn.stats.dex + sight);
    assert.equal(client.previewInSync(windowOf(p, g).src), true, "window = server");
  };
  /** The server's own shot-range check (canCast) at a distance. */
  const reaches = (d: number) => canCast(me(), { alive: true, shielded: false, state: { x: me().x + d, y: me().y } } as unknown as MonsterBrain, emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height), room["now"]);

  const start = await resend(p);
  formula(start, 0);
  assert.equal(archerRange(me(), room["now"]), ARCHER_RANGE);

  // Rank up without a bow: the rank and the range count, the DEX does not.
  const noBow = await learn({ [VOLLEY.id]: 5, [SIGHT.id]: 2 });
  assert.equal(noBow.skillRanks[SIGHT.id], 2);
  formula(noBow, 0);
  assert.deepEqual(noBow.stats, start.stats, "no bow: shown stats unchanged");
  assert.equal(me().sightRank, 2, "the room has the rank");
  assert.equal(archerRange(me(), room["now"]), Math.round(ARCHER_RANGE * 1.02), "range +2%");

  // Hold a bow: Sight DEX at once.
  await equip(p, await giveItem(p.rt().playerId, "weapon.training-bow", key, "plain"));
  const bow = await resend(p);
  formula(bow, 2);
  assert.equal(bow.stats!.dex, start.stats!.dex + 2);

  // Rank up with the bow: the learn answer already carries the new numbers.
  const up = await learn({ [SIGHT.id]: 3 });
  formula(up, 3);
  assert.equal(up.combat!.atk, bow.combat!.atk + 1, "one more rank, ATK +1 at once");
  assert.equal(me().sightRank, 3);
  const range3 = archerRange(me(), room["now"]);
  assert.equal(range3, Math.round(ARCHER_RANGE * 1.03), "range +3%");
  assert.equal(reaches(range3), true, "the server's shot check reaches +3%");
  assert.equal(reaches(range3 + 1), false);

  // Today's Novice game never empties the weapon hand (G7.105): taking the bow off is refused and nothing changes.
  const n = p.answers.length;
  p.sdk.send(C2S.unequip, { requestId: newRequestId(), slot: "right-hand" });
  await until(() => p.answers.length > n, "ถอด");
  assert.equal(p.answers.at(-1)!.ok, false);
  assert.equal((p.answers.at(-1) as { reason?: string }).reason, "weapon-required");
  formula(await resend(p), 3);

  // Lift that rule for one step to prove ATK follows the bow: off = no Sight DEX at once, back on = exactly the same numbers.
  setNoviceMode(false);
  const off = p.answers.length;
  p.sdk.send(C2S.unequip, { requestId: newRequestId(), slot: "right-hand" });
  await until(() => p.answers.length > off, "ถอด");
  setNoviceMode(true);
  assert.equal(p.answers.at(-1)!.ok, true, JSON.stringify(p.answers.at(-1)));
  const bare = await resend(p);
  assert.equal(seat().bowWorn, false);
  formula(bare, 0);
  assert.deepEqual(bare.stats, start.stats, "bow off: shown stats back to no Sight DEX");
  const stack = p.inventories.at(-1)!.stacks.find((s) => s.itemTypeId === "weapon.training-bow")!;
  await equip(p, stack.stackId);
  const back = await resend(p);
  formula(back, 3);
  assert.deepEqual({ stats: back.stats, combat: back.combat, sightDex: back.sightDex }, { stats: up.stats, combat: up.combat, sightDex: up.sightDex }, "bow back on = before");
  t.diagnostic(`DEX/ATK: start ${start.stats!.dex}/${start.combat!.atk} · Sight 2 no bow ${noBow.stats!.dex}/${noBow.combat!.atk} · bow ${bow.stats!.dex}/${bow.combat!.atk} · Sight 3 ${up.stats!.dex}/${up.combat!.atk} · off ${bare.stats!.dex}/${bare.combat!.atk} · back ${back.stats!.dex}/${back.combat!.atk} · range ${range3}`);
  await p.sdk.leave();
});
