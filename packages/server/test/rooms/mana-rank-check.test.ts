import {tick as tickSoul,order as soulState} from "../../src/rooms/soul/index.mjs";
// (G4.50 แชมป์ ทีม H 31 ธ.ค. 2026) ตรวจมานาตามระดับสกิลกับตัวละครจริงในเซฟ ครบทุกอาชีพและทุกสกิลที่ใช้มานา
// - สามแบบ (flat light medium) ที่ระดับ 1 กลาง และสูงสุด: มานาที่เซิร์ฟเวอร์หัก = เลขที่หน้าสกิล แถบลัด และ AUTO ใช้
// - อัปสกิลในทุ่ง หลุดแล้วต่อใหม่ และรีเซ็ตในเมือง: ใช้มานาของระดับใหม่ทันที
// ห้องทุ่งและเมืองจริง นาฬิกาเดินเอง · ไม่มีเสียง ไม่มีเบราว์เซอร์ · แบบที่เปลี่ยนในเทสต์คืนค่าเดิมทุกครั้ง
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP } from "@upclass/shared";
import { castableSkills, CLASS_SKILLS, SKILL_CLASSES, skillOf, SUPPORT_SKILLS } from "@upclass/shared/data/class-books.ts";
import { CLASS_TRAINER_ID } from "@upclass/shared/data/class-path-quest.ts";
import { MANA_BY_RANK, type ManaPlan } from "@upclass/shared/data/mana-ranks.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { skillMoveOf, skillMpOf } from "../../../client/src/logic/novice-tree.ts";
import { skillManaText } from "../../../client/src/logic/skill-mana.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { giveSkills, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

const usual = MANA_BY_RANK.plan;
const HOME = { x: 1000, y: 800 }, FOE = { x: 1060, y: 800 };
let server: ColyseusTestServer;
let services: DurableServices;
before(async () => {
  setNoviceMode(true);
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(":memory:");
  server = await bootFreePort(createServer(services));
});
afterEach(() => { MANA_BY_RANK.plan = usual; resetFieldRoomConfig(); });
after(async () => {
  resetTransferDesk();
  await server.shutdown();
  await services.save.close();
  setNoviceMode(false);
});

/** ตัวละครในเซฟ: เปลี่ยนอาชีพที่ Lv 10 ด้วยรายการจริง แล้วล่าต่อถึง Lv 30 (รีเซ็ตฟรี) */
async function saved(job: NoviceClass) {
  const key = newRequestId(`mana-${job}`);
  const { playerId } = await services.save.loadOrCreatePlayer(key, "ตรวจมานา");
  const old = (await services.growth.loadGrowth(playerId)).jobId;
  await services.save.applyKillReward({ rewardId: `${key}-to10`, playerId, expGained: 1, newLevel: 10, newExp: 0, newJobLevel: 10, newJobExp: 0, rewardJobId: old });
  if (job !== "novice") {
    assert.equal((await services.save.changeFirstClass!({ playerId, jobId: job, level: 10 })).ok, true);
    await services.save.applyKillReward({ rewardId: `${key}-on`, playerId, expGained: 1, newLevel: 30, newExp: 0, newJobLevel: 30, newJobExp: 0, rewardJobId: job });
  }
  return { key, playerId };
}

async function field(key: string, playerId: string) {
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  const { room } = await makeRoom(server, { spawn: HOME, slimes: [FOE], monsterBreak: true });
  const p = watch(await server.sdk.joinById(room.roomId, { playerKey: key, name: "ตรวจมานา" }));
  p.sdk.onMessage("*", () => {});
  await (p.sdk as any).waitForInitialState();
  await until(() => p.growths.length > 0, "growth ตอนเข้า");
  const foe = room.monster("slime-1")!;
  foe.stun(room.now + 1e9);
  return { room, p };
}
type Seat = Awaited<ReturnType<typeof field>>;
const runtime = ({ room, p }: Seat) => (room as any).runtimes.get(p.sessionId);

/** กดสกิลหนึ่งครั้งด้วยมานา mp แล้วคืนมานาที่เหลือ · ล้างท่าและคูลดาวน์ก่อนกด เทสต์นี้ดูแค่มานา */
async function press(seat: Seat, id: string, mp: number, requestId = newRequestId()): Promise<number> {
  const rt = runtime(seat), foe = seat.room.monster("slime-1")!.state;
  (seat.room as any).pendingHits.length = 0;
  rt.skillReadyAt.clear();
  rt.actionEndsAt = 0;
  rt.buffered = rt.thrust = null;
  Object.assign(rt.state, { ...HOME, hp: rt.state.maxHp - 1, wingReadyAt: 0, burstReadyAt: 0, rootsReadyAt: 0 });
  Object.assign(foe, { ...FOE, maxHp: 1e7, hp: 1e7 });
  if(id.startsWith("soul.")){
    // This fixture isolates MP from the class-specific soul and cooldown requirements.
    Object.assign(soulState(rt),{souls:5,ready:{},events:[],units:[]});
  }
  rt.growth.mp = mp;
  await sendAndWait(seat.room, seat.p, C2S.attack, { kind: "skill", skillId: id, requestId, aimX: FOE.x, aimY: FOE.y, ...(SUPPORT_SKILLS.has(id) ? {} : { targetId: "slime-1" }) });
  if(id==="soul.edge"||id==="soul.ward"){
    // Resolve just the channel, not an extra 1.2 seconds of world MP regeneration.
    const event=soulState(rt).events[0] as {at:number}|undefined;
    if(event){event.at-=1200;tickSoul.call(seat.room);}
  }
  return rt.growth.mp;
}
/** เลขแรกในหน้าสกิล "16 → 17 MP" ที่ระดับซึ่งเซิร์ฟเวอร์บอกเครื่องผู้เล่นล่าสุด */
const shown = (p: TestPlayer, id: string) => Number.parseInt(skillManaText(id, p.growths.at(-1)!.skillRanks[id] ?? 0), 10);
const spenders = (job: NoviceClass) => castableSkills(job).filter((s) => s.mpCost > 0);

for (const job of SKILL_CLASSES) test(`G4.50 ${job}: ทุกสกิลหักมานาเท่าเลขในหน้าสกิล ทั้งสามแบบ ที่ระดับ 1 กลาง และสูงสุด`, async () => {
  const { key, playerId } = await saved(job);
  const seat = await field(key, playerId), { p, room } = seat;
  const all = spenders(job), gated = all.filter((s) => s.pointGate);
  assert.ok(all.length >= 3, `${job}: ${all.length} สกิล`);
  let casts = 0;
  // ท่าใหญ่ของ Mage นับระดับเมื่อสายนั้นลงครบ จึงตรวจทีหลังโดยเรียนท่าอื่นเต็มไว้
  for (const skills of [all.filter((s) => !s.pointGate), gated]) for (const step of [() => 1, (max: number) => Math.ceil(max / 2), (max: number) => max]) {
    if (!skills.length) continue;
    const ranks = Object.fromEntries(skills.map((s) => [s.id, step(s.maxRank)]));
    const rest = skills === gated ? [...CLASS_SKILLS[job].book.values()].filter((s) => !s.pointGate).map((s) => [s.id, s.maxRank - s.startRank]) : [];
    // ในเซฟเก็บเฉพาะระดับที่ลงแต้มเอง (ฟันฉับเริ่มที่ระดับ 1)
    const learned = [...rest, ...skills.map((s) => [s.id, ranks[s.id]! - s.startRank])].filter(([, n]) => n);
    await giveSkills(room, p, Object.fromEntries(learned));
    await until(() => skills.every((s) => p.growths.at(-1)!.skillRanks[s.id] === ranks[s.id]), "ระดับถึงเครื่องผู้เล่น");
    for (const plan of ["flat", "light", "medium"] as ManaPlan[]) {
      MANA_BY_RANK.plan = plan;
      for (const s of skills) {
        const at = `${plan} ${s.id} Lv. ${ranks[s.id]}`, cost = shown(p, s.id);
        if (plan === "flat") assert.equal(cost, s.mpCost, `${at}: เท่าเดิม`);
        assert.equal(skillMpOf(skillMoveOf(s.id), p.growths.at(-1)!.skillRanks, job === "novice"), cost, `${at}: แถบลัด`);
        assert.equal(skillMpOf(s.id, p.growths.at(-1)!.skillRanks), cost, `${at}: AUTO`);
        const refused = p.rejected.length;
        assert.equal(await press(seat, s.id, cost - 1), cost - 1, `${at}: ขาด 1 ต้องไม่หัก`);
        await until(() => p.rejected.length > refused, `${at}: คำตอบ`);
        assert.equal(p.rejected.at(-1)!.reason, "no-mp", at);
        assert.equal(await press(seat, s.id, cost + 3), 3, `${at}: หักจริง`);
        casts++;
      }
    }
  }
  assert.equal(casts, all.length * 9);
  assert.ok(p.rejected.every((r) => r.reason === "no-mp"), JSON.stringify(p.rejected.filter((r) => r.reason !== "no-mp")));
});

const FIRST: Record<NoviceClass, string> = { novice: "novice.slash", warrior: "warrior.thrust", mage: "mage541.fire.1", archer: "archer.volley", assassin: "assassin.gust", "soul-binder":"soul.grasp", cleric: "cleric.lance" };
for (const job of SKILL_CLASSES) test(`G4.50 ${job}: อัปในทุ่ง ต่อใหม่ และรีเซ็ตในเมือง ใช้มานาของระดับใหม่ทันที`, async () => {
  MANA_BY_RANK.plan = "medium";
  const id = FIRST[job], max = skillOf(id)!.maxRank, { key, playerId } = await saved(job);
  const low = shownAt(id, 1), high = shownAt(id, max);
  assert.ok(high > low, `${id}: ${low} → ${high}`);
  const a = await field(key, playerId);
  const learn = async (seat: Seat, rank: number) => {
    seat.p.sdk.send(C2S.learnSkills, { requestId: newRequestId(), ranks: { [id]: rank } });
    await until(() => seat.p.growths.at(-1)!.skillRanks[id] === rank, `${id} Lv. ${rank}`);
  };
  if (job !== "novice") await learn(a, 1);
  assert.equal(await press(a, id, 60), 60 - low);
  await learn(a, max);
  assert.equal(shown(a.p, id), high);
  const once = newRequestId();
  assert.equal(await press(a, id, 60, once), 60 - high, "ครั้งแรกหลังอัป");
  assert.equal(await press(a, id, 60, once), 60, "คำขอเดิมไม่หักซ้ำ");

  // หลุดแล้วต่อที่นั่งเดิม
  const token = a.p.sdk.reconnectionToken;
  (a.p.sdk as any).reconnection.enabled = false;
  (a.p.sdk as any).connection.close();
  await until(() => runtime(a).state.disconnected, "หลุด");
  const back = { room: a.room, p: watch(await server.sdk.reconnect(token)) };
  back.p.sdk.onMessage("*", () => {});
  await until(() => back.p.growths.length > 0 && !runtime(back).state.disconnected, "ต่อใหม่");
  assert.equal(shown(back.p, id), high);
  assert.equal(await press(back, id, 60), 60 - high, "หลังต่อใหม่");
  await leave(back);

  // รีเซ็ตข้างครูนาเดีย แล้วกลับเข้าทุ่ง
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const town = await server.createRoom(ROOM_TOWN, {});
  const t = { room: town as never, p: watch(await server.sdk.joinById(town.roomId, { playerKey: key, name: "ตรวจมานา" })) } as Seat;
  const resets: { ok: boolean; reason?: string }[] = [];
  t.p.sdk.onMessage(S2C.resetSkillsResult, (r: { ok: boolean }) => resets.push(r));
  t.p.sdk.onMessage("*", () => {});
  await until(() => t.p.growths.length > 0, "เข้าเมือง");
  const nadia = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  Object.assign(runtime(t).state, { x: nadia.x, y: nadia.y });
  t.p.sdk.send(C2S.resetSkills, { requestId: newRequestId() });
  await until(() => resets.length > 0, "รีเซ็ต");
  assert.equal(resets[0]!.ok, true, JSON.stringify(resets[0]));
  await until(() => t.p.growths.at(-1)!.skillRanks[id] === skillOf(id)!.startRank, "ระดับหลังรีเซ็ต");
  assert.equal(shown(t.p, id), low, "หน้าสกิลหลังรีเซ็ต");
  if (job !== "novice") await learn(t, 1);
  await leave(t);
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  const c = await field(key, playerId);
  assert.equal(shown(c.p, id), low);
  assert.equal(await press(c, id, 60), 60 - low, "หลังรีเซ็ต");
  await leave(c);
});

test("G4.50 อัประดับระหว่างท่ารอคิว: มานาไม่พอที่ระดับใหม่ = ไม่ออกท่า มานาไม่ติดลบ", async () => {
  MANA_BY_RANK.plan = "medium";
  const id = FIRST.warrior, { key, playerId } = await saved("warrior");
  const seat = await field(key, playerId);
  await giveSkills(seat.room, seat.p, { [id]: 1 });
  const rt = runtime(seat), low = shownAt(id, 1);
  rt.growth.mp = low;
  rt.actionEndsAt = seat.room.now + 100;
  await sendAndWait(seat.room, seat.p, C2S.attack, { kind: "skill", skillId: id, requestId: newRequestId(), aimX: FOE.x, aimY: FOE.y });
  assert.ok(rt.buffered, "เข้าคิวด้วยมานาของระดับ 1");
  await giveSkills(seat.room, seat.p, { [id]: 10 });
  rt.growth.mp = low;
  seat.room.advance(150);
  await until(() => seat.p.rejected.length > 0, "ปฏิเสธ");
  assert.equal(seat.p.rejected[0]!.reason, "no-mp");
  assert.ok(rt.growth.mp >= low && !seat.p.actions.some((a) => a.moveId === id));
});

function shownAt(id: string, rank: number): number {
  return Number.parseInt(skillManaText(id, rank), 10);
}
async function leave({ room, p }: Seat) {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(true);
  await until(() => (room as any).runtimes.size === 0, "ออกจากห้อง");
}
