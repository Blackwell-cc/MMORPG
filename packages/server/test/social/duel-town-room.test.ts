// (G11.97 แชมป์ 31 ธ.ค. 2026) ห้องเมืองจริง สองคนต่อเข้ามาจริง: เอฟเฟกต์และผลของ Cleric ในประลองถึงทั้งคู่ คนไกลไม่ได้รับ
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C } from "@upclass/shared";
import { LIGHT_EVENT, type LightFx } from "@upclass/shared/data/cleric.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { DuelSeat, createSpar } from "../../src/social/sparring.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { metTrainer, newRequestId, until } from "../rooms/helpers.ts";

let server: ColyseusTestServer, services: DurableServices;
before(async () => {
  setNoviceMode(true);
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  services = createDurableServices(":memory:");
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
after(async () => { await server.cleanup(); await server.shutdown(); await services.save.close(); setNoviceMode(false); resetEntry(); });

test("in the town room both fighters get every Cleric effect", async () => {
  const room = (await server.createRoom(ROOM_TOWN, {})) as any;
  room.rng = () => 0.5; // ไม่หลบ ไม่คริติคอล
  const enter = async (job: string, name: string) => {
    const sdk = await server.sdk.joinById(room.roomId, { playerKey: `duel-${job}-${newRequestId()}`, name });
    const fx: LightFx[] = [], rejected: string[] = [], answers: any[] = [], hits: any[] = [];
    sdk.onMessage(LIGHT_EVENT, (e: LightFx) => fx.push(e));
    sdk.onMessage(S2C.rejected, (m: any) => rejected.push(m.reason));
    sdk.onMessage(S2C.hit, (m: any) => hits.push(m));
    for (const type of [S2C.changeJobResult, S2C.learnSkillsResult]) sdk.onMessage(type, (m: any) => answers.push(m));
    sdk.onMessage("*", () => {});
    await until(() => room.runtimes.has(sdk.sessionId), name);
    return { sdk, fx, rejected, answers, hits, rt: () => room.runtimes.get(sdk.sessionId) };
  };
  const cleric = await enter("cleric", "นักบวช"), rival = await enter("rival", "คู่ประลอง"), far = await enter("far", "คนไกล");
  const ask = async (type: string, payload: object) => {
    const n = cleric.answers.length;
    cleric.sdk.send(type, { requestId: newRequestId(), ...payload });
    await until(() => cleric.answers.length > n, type);
    assert.equal(cleric.answers.at(-1).ok, true, JSON.stringify(cleric.answers.at(-1)));
  };
  cleric.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
  await until(() => cleric.rt().state.level === 10, "Lv 10");
  await metTrainer(room, cleric.sdk);
  await ask(C2S.changeJob, { jobId: "cleric" });
  await ask(C2S.learnSkills, { ranks: { "cleric.lance": 1 } });
  cleric.rt().growth.record.skillsLearned = { "cleric.lance": 1, "cleric.shield": 5, "cleric.blessing": 5 };

  const at = cleric.rt().state;
  Object.assign(rival.rt().state, { x: at.x + 150, y: at.y });
  Object.assign(far.rt().state, { x: at.x > 3000 ? 100 : at.x + 6000, y: at.y });
  const view = (p: typeof cleric) => ({ sessionId: p.sdk.sessionId, maxHp: p.rt().state.maxHp, x: p.rt().state.x, y: p.rt().state.y }) as any;
  const spar = createSpar(room.now - SPAR.countdown, view(cleric), view(rival));
  spar.end = Infinity;
  const seats = new Map([[cleric.sdk.sessionId, new DuelSeat(spar, 0)], [rival.sdk.sessionId, new DuelSeat(spar, 1)]]);
  room.party.duelOf = (sid: string) => seats.get(sid);
  await until(() => cleric.rt().bout && rival.rt().bout, "สนามของทั้งคู่ (เกมจริงสร้างระหว่างนับถอยหลัง)");
  spar.fighters[0].hp = Math.round(spar.fighters[0].maxHp / 2);

  const kinds = (p: typeof cleric, id: string) => new Set(p.fx.filter((e: any) => e.id === id).map((e) => e.kind));
  const cast = async (id: string, done: () => boolean, targetId?: string) => {
    cleric.rt().growth.mp = cleric.rt().growth.maxMp;
    await until(() => (cleric.rt().bout?.rt.actionEndsAt ?? 0) <= room.now, "ท่าก่อนจบ");
    cleric.sdk.send(C2S.attack, { kind: "skill", skillId: id, requestId: newRequestId(), aimX: at.x + 150, aimY: at.y, ...(targetId ? { targetId } : {}) });
    await until(done, `${id} ${cleric.rejected}`);
  };
  const aids = (p: typeof cleric, id: string) => p.fx.filter((e: any) => e.kind === "aid" && e.id === id) as any[];

  await cast("cleric.lance", () => rival.hits.length > 0 && cleric.hits.length > 0, rival.sdk.sessionId);
  assert.ok(spar.fighters[1].hp < spar.fighters[1].maxHp);
  for (const p of [cleric, rival]) assert.ok(kinds(p, "cleric.lance").has("cast") && kinds(p, "cleric.lance").has("strike"), [...kinds(p, "cleric.lance")].join());

  const hp = spar.fighters[0].hp;
  await cast("cleric.blessing", () => aids(rival, "cleric.blessing").length > 0 && aids(cleric, "cleric.blessing").length > 0);
  for (const p of [cleric, rival]) {
    assert.equal(aids(p, "cleric.blessing")[0].target, cleric.sdk.sessionId);
    assert.equal(aids(p, "cleric.blessing")[0].value, spar.fighters[0].hp - hp);
  }
  await cast("cleric.shield", () => aids(rival, "cleric.shield").length > 0 && aids(cleric, "cleric.shield").length > 0);
  // ค่าโล่ส่งเป็นค่าดิบ หน้าเกมคูณ pvpMultiplier เอง (client/src/logic/spar-ward.ts)
  const ward = [...cleric.rt().bout.wards.values()][0].hp;
  for (const p of [cleric, rival]) assert.equal(aids(p, "cleric.shield")[0].value, ward);
  assert.deepEqual(cleric.rejected, []);
  assert.equal(far.fx.length, 0, "คนไกลไม่ได้รับ");
});
