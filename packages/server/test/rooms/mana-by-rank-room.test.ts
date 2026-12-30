// (G4.50 เจ้าของสั่ง 31 ธ.ค. 2026) เซิร์ฟเวอร์คิดมานาตามระดับสกิลจริงของตัวละคร: ขาด 1 = ถูกปฏิเสธไม่หัก · พอดี = ใช้ได้เหลือ 0
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { MANA_BY_RANK } from "@upclass/shared/data/mana-ranks.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, sendAndWait, until, watch } from "./helpers.ts";

let server: ColyseusTestServer;
const plan = MANA_BY_RANK.plan;
before(async () => { server = await bootFreePort(createServer()); });
afterEach(async () => { MANA_BY_RANK.plan = plan; setPlaytest(false); resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { await server.shutdown(); });

const CASES = [
  { job: "warrior", id: "warrior.cleave", rank: 10, costs: [22, 25] },
  { job: "mage", id: "mage541.fire.2", rank: 5, costs: [22, 22] },
  { job: "archer", id: "archer.pierce", rank: 10, costs: [10, 14] },
  { job: "assassin", id: "assassin.spin", rank: 10, costs: [10, 13] },
] as const;
for (const c of CASES) for (const [i, name] of (["light", "medium"] as const).entries()) test(`G4.50 ${c.job} ${c.id} Lv. ${c.rank} (${name}): ขาด 1 มานา = no-mp ไม่หัก · พอดี = ใช้ได้`, async () => {
  MANA_BY_RANK.plan = name;
  setPlaytest(true);
  const { room } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1048, y: 800 }], monsterBreak: true });
  const sdk = await server.sdk.joinById(room.roomId, { playerKey: newRequestId("mana-rank"), name: "Test", ...(c.job === "warrior" ? {} : { [`${c.job}Trial`]: true }) });
  const p = watch(sdk);
  await (sdk as any).waitForInitialState();
  const rt = (room as any).runtimes.get(p.sessionId);
  rt.growth.record.skillsLearned[c.id] = c.rank;
  const cost = skillMpCost(c.id, c.rank);
  assert.equal(cost, c.costs[i]);
  const cast = () => sendAndWait(room, p, C2S.attack, { kind: "skill", skillId: c.id, requestId: newRequestId(), aimX: 1048, aimY: 800, targetId: "slime-1" });
  rt.growth.mp = cost - 1;
  await cast();
  await until(() => p.rejected.length === 1, "ถูกปฏิเสธ");
  assert.equal(p.rejected[0]!.reason, "no-mp");
  assert.equal(rt.growth.mp, cost - 1);
  rt.growth.mp = cost;
  await cast();
  await until(() => p.actions.some((a) => a.moveId === c.id), "ออกท่า");
  assert.equal(rt.growth.mp, 0);
});

test("G4.50 Novice: ท่าดาบกวาดที่ยืมมาจ่ายตามระดับของฟันฉับ", async () => {
  MANA_BY_RANK.plan = "medium";
  const { room } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [] });
  const seat = (rank: number) => ({ growth: { noviceTree: true, record: { skillsLearned: { "novice.slash": rank - 1 } } }, state: {} });
  assert.deepEqual([1, 5].map((r) => (room as any).skillCost(seat(r), "warrior.skill1")), [6, 7]);
});
