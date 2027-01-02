// (G5.249 แชมป์ 2 ม.ค. 2027) ผู้เล่นสองคนต่อห้องจริงผ่านเครือข่ายในเครื่อง: คนข้าง ๆ ได้ภาพทหารและบัฟของ Soul Binder เจ้าของไม่ได้ซ้ำ
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { order } from "../../src/rooms/soul/index.mjs";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, sleep, until } from "../rooms/helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const dir = mkdtempSync(joinPath(tmpdir(), "upclass-soul-"));
let server: ColyseusTestServer, services: DurableServices;
before(async () => { services = createDurableServices(joinPath(dir, "save.sqlite")); server = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); resetTownRoomConfig(); await server.cleanup(); });
after(async () => { await server.shutdown(); await services.save.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });

const soldier = (at: { x: number; y: number }, now: number) => ({ id: 1, x: at.x + 40, y: at.y, face: 1, born: now, until: now + 60_000, hp: 30, max: 30, walk: false });
async function check(a: any, b: any, rt: any, now: () => number, step: () => void) {
  const got = { a: [] as any[], b: [] as any[] };
  a.onMessage("soul:view", (m: any) => got.a.push(m));
  b.onMessage("soul:view", (m: any) => got.b.push(m));
  rt.state.soulBinder = true;
  const o = order(rt) as any;
  o.units = [soldier(rt.state, now())];
  o.edge = { at: now(), until: now() + 60_000, rank: 3 };
  step();
  await until(() => got.b.length > 0, "คนข้าง ๆ ได้ภาพ");
  assert.equal(got.b[0].sid, a.sessionId);
  assert.equal(got.b[0].units.length, 1);
  assert.equal(got.b[0].units[0].max, 30);
  assert.ok(got.b[0].edge.until > now());
  await sleep(60);
  assert.equal(got.a.length, 0, "เจ้าของไม่ได้ภาพซ้ำ");
}

test("field room over the network", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(server, room, "key-soul-a", "A"), b = await join(server, room, "key-soul-b", "B");
  await check(a.sdk, b.sdk, room["runtimes"].get(a.sessionId), () => room["now"], () => room.advance(100));
});

test("town room over the network", async () => {
  const clock = { t: 2_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await server.createRoom(ROOM_TOWN, {})) as any, people: any[] = [];
  for (const key of ["key-town-a", "key-town-b"]) {
    const { playerId } = await services.save.loadOrCreatePlayer(key, "Town");
    await services.world.setLastMap(playerId, TOWN_MAP_ID);
    const sdk: any = await server.sdk.joinById(room.roomId, { playerKey: key, name: "Town" });
    await sdk.waitForInitialState();
    people.push(sdk);
  }
  const bout = room.combatOf(room.runtimes.get(people[0].sessionId));
  await check(people[0], people[1], bout.runtimes.get(people[0].sessionId), () => clock.t, () => { for (let i = 0; i < 4; i++) { clock.t += 50; room.step(50); } });
});
