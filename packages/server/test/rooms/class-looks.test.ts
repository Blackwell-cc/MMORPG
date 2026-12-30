// (G1.40 แชมป์ 30 ธ.ค. 2026) หน้าที่ผู้เล่นเลือก (ทรง สีผม สีผิว) ต้องอยู่กับตัวละครทุกอาชีพในทุกห้อง
// เดิมห้องเขียนรหัสอาชีพ Cleric ทับช่องหน้า คนทั้งห้องจึงไม่เคยเห็นหน้าที่เลือก · วนทุกอาชีพใน FIRST_CLASSES
// อาชีพที่เพิ่มทีหลังถูกตรวจเองทันที · อ่านจากสถานะที่เครื่องของ "คนอื่น" ได้รับจริง ไม่ใช่จากตัวแปรของเซิร์ฟเวอร์
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, type ChangeJobResult, type PlayerView } from "@upclass/shared";
import { avatarOfPlayer, readAvatar } from "@upclass/shared/avatar.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { FIRST_CLASSES } from "@upclass/shared/data/novice.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, metTrainer, newRequestId, until } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-class-looks-"));
let server: ColyseusTestServer;
let services: DurableServices;
before(async () => {
  setNoviceMode(true);
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  services = createDurableServices(join(dir, "save.sqlite"), { sqlite: { checkpointWorker: false } });
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => {
  await server.shutdown();
  await services.save.close();
  setNoviceMode(false);
  resetEntry();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

type Place = { roomId: string; state: { mapId: string } };
const field = async (): Promise<Place> => (await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } })).room;
const town = async (): Promise<Place> => (await server.createRoom(ROOM_TOWN, {})) as unknown as Place;

async function enter(room: Place, playerKey: string): Promise<SdkRoom> {
  // The save remembers the last map (a gate ticket does this in the game); a room only admits its own map.
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "หน้าเดิม");
  await services.world.setLastMap(playerId, room.state.mapId);
  const sdk: SdkRoom = await server.sdk.joinById(room.roomId, { playerKey, name: "หน้าเดิม" });
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  return sdk;
}
/** What another player's client received about this session. */
const seen = (watcher: SdkRoom, sessionId: string) => (watcher.state as any)?.players?.get(sessionId) as PlayerView | undefined;

async function looksLike(watcher: SdkRoom, sessionId: string, job: string, face: string, where: string) {
  await until(() => {
    const p = seen(watcher, sessionId);
    return !!p && equipmentClassOf(p) === job;
  }, `${where}: ${job}`);
  const p = seen(watcher, sessionId)!;
  assert.equal(p.appearance, face, `${where}: ${job} keeps the saved face`);
  const avatar = readAvatar(avatarOfPlayer(p))!;
  assert.deepEqual([avatar.job, avatar.look], [job, face], `${where}: ${job} portrait`);
}

const FACES = ["M04:0:4", "F02:6:1", "M08:9:2", "F05:3:3", "F07:1:0", "M01:7:1", "F09:8:2", "M07:2:3"];
let nth = 0;
for (const job of ["novice", ...FIRST_CLASSES]) {
  const face = FACES[nth % FACES.length]!, name = `Looks${String.fromCharCode(65 + nth++)}`;
  test(`G1.40 ${job}: หน้าในเซฟ = หน้าที่คนอื่นเห็น · เปลี่ยนอาชีพ เปิดหน้าใหม่ เข้าทุ่ง เข้าเมือง`, async () => {
    const key = `looks-${job}-` + newRequestId();
    const saved = await services.save.loadOrCreatePlayer(key, "x");
    assert.equal((await services.save.chooseName!({ playerId: saved.playerId, requestId: newRequestId(), name, appearance: face })).ok, true);

    const inTown = await town(), friend = await enter(inTown, `friend-${job}-` + newRequestId());
    let me = await enter(inTown, key);
    await looksLike(friend, me.sessionId, "novice", face, "town, before the class change");
    if (job !== "novice") {
      const answers: ChangeJobResult[] = [];
      me.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => answers.push(m));
      me.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
      await until(() => seen(friend, me.sessionId)?.level === 10, "Lv 10");
      await metTrainer(inTown, me);
      me.send(C2S.changeJob, { requestId: newRequestId(), jobId: job });
      await until(() => answers.length > 0, "class change");
      assert.equal(answers[0]!.ok, true, JSON.stringify(answers[0]));
      await looksLike(friend, me.sessionId, job, face, "town, right after the class change");
    }
    // The same character opened in a second window takes the live seat over.
    me = await enter(inTown, key);
    await looksLike(friend, me.sessionId, job, face, "town, second window");
    await me.leave();
    await until(() => !seen(friend, me.sessionId), "left town");

    const outside = await field(), other = await enter(outside, `other-${job}-` + newRequestId());
    me = await enter(outside, key);
    await looksLike(other, me.sessionId, job, face, "field");
    me = await enter(outside, key);
    await looksLike(other, me.sessionId, job, face, "field, second window");
    await me.leave();
    await until(() => !seen(other, me.sessionId), "left the field");

    const later = await town(), again = await enter(later, `again-${job}-` + newRequestId());
    me = await enter(later, key);
    await looksLike(again, me.sessionId, job, face, "town, logged in again");
    assert.equal((await services.save.loadOrCreatePlayer(key, "x")).appearance, face, "the save is unchanged");
  });
}

test("G1.40 ตัวละครเก่าที่ไม่มีหน้าในเซฟ: ช่องหน้าว่างทุกอาชีพ เครื่องผู้เล่นใช้หน้าประจำอาชีพ", async () => {
  const room = await field(), key = "looks-none-" + newRequestId();
  const me = await enter(room, key), other = await enter(room, "looks-none-other-" + newRequestId());
  await until(() => !!seen(other, me.sessionId), "seen");
  assert.equal(seen(other, me.sessionId)!.appearance, "");
});
