// (G5.129 เจ้าของสั่ง 30 ธ.ค. 2026) ทุกสเตตัสของ Cleric เห็นผลจริงในห้อง: INT = แสงและฮีล · VIT = โล่ · DEX = ร่ายไวและคูลดาวน์สั้น
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type ChangeJobResult, type StatBlock } from "@upclass/shared";
import { LIGHT_EVENT, type LightFx } from "@upclass/shared/data/cleric.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { between, byId, castMs, cooldownMs, spellId, type Id } from "@upclass/shared/data/cleric-plan.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";
import { noviceStats } from "@upclass/shared/rules/novice.ts";
import { CLERIC_STATS, wardCapPct } from "@upclass/shared/rules/cleric-stats.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, metTrainer, newRequestId, sendAndWait, until } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => {
  setNoviceMode(true);
  server = await bootFreePort(createServer(createMemoryServices(), { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { await server.shutdown(); setNoviceMode(false); });

/** Cleric Lv 10 จริงผ่านการเปลี่ยนอาชีพ แล้วใส่แต้มและสกิลที่อยากวัด */
async function cleric(added: Partial<StatBlock>, skills: Partial<Record<Id, number>>) {
  const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 }, random: () => 0.98 });
  const p = await join(server, room, "g5129-" + newRequestId(), "แสง");
  await until(() => p.growths.length > 0, "growth แรก");
  const jobs: ChangeJobResult[] = [], fx: LightFx[] = [];
  p.sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => jobs.push(m));
  p.sdk.onMessage(LIGHT_EVENT, (e: LightFx) => fx.push(e));
  p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
  await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
  await metTrainer(room, p);
  p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "cleric" });
  await until(() => jobs.length === 1, "เปลี่ยนอาชีพ");
  assert.equal(jobs[0]!.ok, true, JSON.stringify(jobs[0]));
  const rt = room["runtimes"].get(p.sessionId)!;
  Object.assign(rt.growth.record.statsAdded, added);
  for (const [k, n] of Object.entries(skills)) rt.growth.record.skillsLearned[spellId(k as Id)] = n;
  rt.growth.mp = rt.growth.maxMp;
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 1_000_000;
  m.stun(room.now + 1e9);
  const cast = async (k: Id, target = false) => {
    const from = fx.length;
    await sendAndWait(room, p, C2S.attack, { kind: "skill", skillId: spellId(k), requestId: newRequestId(), aimX: 1100, aimY: 800, ...(target ? { targetId: "slime-1" } : {}) });
    room.advance(1600);
    await until(() => fx.slice(from).some((e) => e.id === spellId(k) && e.kind !== "cast"), k);
    return fx.slice(from);
  };
  const matk = () => seatCombatStats(rt.growth, 10).matk;
  return { room, p, rt, m, cast, matk };
}

test("โบนัสอาชีพต่างจาก Mage: INT + VIT ผลรวมเท่ากัน ค่าหลักยังเป็น INT", () => {
  const sum = (b: Partial<StatBlock>) => Object.values(b).reduce((a, n) => a + n, 0);
  assert.deepEqual(CLASS_PROFILES.cleric.bonus, { int: 5, vit: 3 });
  assert.equal(sum(CLASS_PROFILES.cleric.bonus), sum(CLASS_PROFILES.mage.bonus));
  assert.equal(CLASS_PROFILES.cleric.main, "int");
});

test("INT: ฮีลและดาเมจแสงขึ้นตามพลังโจมตีเวทเต็มแต้ม · แต้มอื่นไม่เพิ่ม", async () => {
  const read = async (added: Partial<StatBlock>) => {
    const c = await cleric(added, { stream: 5, blessing: 5, lance: 5 });
    c.rt.state.maxHp = 5000; c.rt.state.hp = 2500; // ใต้ 35% มีโบนัสอื่น จึงวัดที่ครึ่งหลอด
    const heal = (await c.cast("blessing")).find((e) => e.kind === "aid" && e.id === spellId("blessing")) as { value: number };
    const hp = c.m.state.hp;
    await c.cast("lance", true);
    return { heal: heal.value, light: hp - c.m.state.hp, matk: c.matk() };
  };
  const base = await read({}), int = await read({ int: 20 }), vit = await read({ vit: 20 });
  assert.equal(int.matk, base.matk + 20);
  assert.equal(vit.matk, base.matk);
  assert.equal(base.heal, Math.round((base.matk * between(5, 120, 250)) / 100));
  assert.equal(int.heal, Math.round((int.matk * between(5, 120, 250)) / 100));
  assert.ok(Math.abs(int.light / base.light - int.matk / base.matk) < 0.03, `${base.light} → ${int.light}`);
  assert.equal(vit.heal, base.heal);
});

test("VIT ของผู้ร่ายยกเพดานโล่ ไม่เกินที่กำหนด · INT และระดับสกิลมีผลเมื่อยังไม่ชนเพดาน", async () => {
  assert.deepEqual([0, 5, 8, 15, 25, 90].map(wardCapPct), [20, 20, 23, 30, 40, 40]);
  const ward = async (added: Partial<StatBlock>, rank: number) => {
    const c = await cleric(added, { rupture: 5, shield: rank });
    c.rt.state.maxHp = 188;
    const e = (await c.cast("shield")).find((x) => x.kind === "aid" && x.id === spellId("shield")) as { value: number };
    return { value: e.value, matk: c.matk(), vit: noviceStats(added, "cleric").vit + c.rt.growth.worn.stats.vit };
  };
  const want = (w: { matk: number; vit: number }, rank: number) => Math.min(Math.floor((188 * wardCapPct(w.vit)) / 100), Math.round((w.matk * between(rank, 100, 220)) / 100));
  const low = await ward({}, 1), ranked = await ward({}, 10), tough = await ward({ vit: 17 }, 10), wise = await ward({ int: 15 }, 1);
  for (const [w, rank] of [[low, 1], [ranked, 10], [tough, 10], [wise, 1]] as const) assert.equal(w.value, want(w, rank));
  assert.ok(ranked.value > low.value && tough.value > ranked.value && wise.value > low.value, JSON.stringify({ low, ranked, tough, wise }));
});

test("DEX: ร่ายและคูลดาวน์สั้นลงตามร่ายเวทไว ทั้งฮีลและแสง · มานาเท่าเดิม", async () => {
  for (const dex of [0, 20]) {
    const c = await cleric({ dex }, { lance: 5, verdict: 5, blessing: 5, stream: 5 });
    const pct = seatCombatStats(c.rt.growth, 10).castSpeedPct!;
    assert.equal(pct, 100 + (noviceStats({ dex }, "cleric").dex + c.rt.growth.worn.stats.dex - 5) * 0.5);
    for (const [k, target] of [["blessing", false], ["verdict", true]] as const) {
      c.rt.growth.mp = c.rt.growth.maxMp;
      const mp = c.rt.growth.mp, e = (await c.cast(k, target)).find((x) => x.kind === "cast") as { ms: number; cd: number };
      assert.equal(e.ms, Math.round((castMs(k, 0) * 100) / pct), `${k} DEX +${dex}`);
      assert.equal(e.cd, Math.round((cooldownMs(k, 0) * 100) / pct), `${k} DEX +${dex}`);
      assert.ok(mp - c.rt.growth.mp <= skillMpCost(`cleric.${k}`, 5) && mp - c.rt.growth.mp > skillMpCost(`cleric.${k}`, 5) - 8, "จ่ายมานาเต็ม (ฟื้นเองระหว่างรอเล็กน้อย)");
    }
  }
});

test("ค่าที่ใช้คุมสมดุลอยู่ในช่วงที่วัดไว้ (coord/cleric-stats.md)", () => {
  assert.ok(CLERIC_STATS.spellPower >= 42, "ไม่อ่อนกว่ารุ่นแรก");
  assert.ok(CLERIC_STATS.wardCapMax <= 40);
});
