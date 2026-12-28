// (G18.74 แชมป์ ทีม H 23 ธ.ค. 2026) ผู้เล่นปกติที่เน็ตหลุดแล้วต่อกลับด้วยรหัสต่อใหม่ ไม่ถูกปฏิเสธเพราะเซิร์ฟเวอร์เต็ม
// แม้มีคนอื่นเข้ามาแทนที่ว่างระหว่างหลุด (เต็มอีกครั้ง) · ส่วนการเข้าใหม่แบบไม่มีรหัส (เช่นคนที่โดนตัดเพราะส่งรัว 4002)
// ยังผ่านด่านเต็มตามปกติ: หัวหน้ารับว่าใช้ได้ เพราะมีแต่เครื่องที่ส่งรัวที่ไปถึงทางนั้น
// เหตุ: Colyseus ต่อกลับด้วยรหัส = คำขอ "reconnect" (ไม่อยู่ใน GUARDED_METHODS ของ beta/setup.ts) และไม่เรียก onAuth ซ้ำ
// (Room.mjs ช่วง isWaitingReconnection) ด่านทั้งสองชั้นของ beta/instrument.ts admitJoin จึงไม่ถูกเรียก
import { test, after, before, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { ROOM_FIELD } from "@upclass/shared";
import { SERVER_FULL_CODE } from "@upclass/shared/beta.ts";
import { createServer } from "../../src/app.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { getTransferDesk } from "../../src/world/transfer-desk.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const CODE = "UPC-CAP-TEST1";
const dir = mkdtempSync(join(tmpdir(), "upclass-cap-"));
let colyseus: ColyseusTestServer;
let port = 0;

before(async () => {
  const cfg = readBetaConfig({
    UPCLASS_ENV: "production",
    UPCLASS_INVITE_CODES: CODE,
    UPCLASS_CLIENT_DIST: dir,
    UPCLASS_MAX_PLAYERS: "2",
    UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"),
    UPCLASS_VERSION: "cap12345",
  });
  const server = createServer(createMemoryServices(), betaServerSetup(cfg, { log: () => {} }));
  port = await freePort();
  await server.listen(port);
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const opts = (n: number) => ({ playerKey: `cap-test-player-key-${n}-xxxxxxxxxx`, name: `เต็ม${n}`, inviteCode: CODE });
const players = async () => ((await (await fetch(`http://localhost:${port}/health`)).json()) as { players: number }).players;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(check: () => Promise<boolean>, label: string, ms = 3000): Promise<void> {
  const end = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`รอไม่ครบ: ${label}`);
    await sleep(20);
  }
}
async function joinError(n: number, more: Record<string, unknown> = {}): Promise<{ code?: number }> {
  try {
    const r = await colyseus.sdk.joinOrCreate(ROOM_FIELD, { ...opts(n), ...more });
    await r.leave();
    return {};
  } catch (err) {
    return err as { code?: number };
  }
}
const quiet = (t: TestContext) => {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
};

test("G18.74 a player who drops at a full server gets back in with the reconnection token, even after someone took the free place", async (t) => {
  quiet(t);
  const a = (await colyseus.sdk.joinOrCreate(ROOM_FIELD, opts(1))) as SdkRoom;
  const b = (await colyseus.sdk.joinOrCreate(ROOM_FIELD, opts(2))) as SdkRoom;
  assert.equal(await players(), 2, "เต็ม 2/2");
  assert.equal((await joinError(9)).code, SERVER_FULL_CODE, "คนที่สามเข้าไม่ได้");
  // (G17.47) ตั๋วย้ายแมพแต่งเองไม่ข้ามด่านเต็ม · ตั๋วจริงข้ามได้ (ไม่มีบัญชี: ดูแค่ว่าตั๋วมีจริงและยังไม่หมดอายุ)
  assert.equal((await joinError(9, { transferTicket: "made-up" })).code, SERVER_FULL_CODE, "ตั๋วแต่งเอง");
  const real = getTransferDesk().issue({ playerId: "p9", fromMapId: "town", toMapId: "field", linkId: "l", arrive: null, now: Date.now() });
  assert.equal((await joinError(9, { transferTicket: real.id })).code, undefined, "ตั๋วจริง");

  // A เน็ตหลุด (ไม่ได้ตั้งใจออก): ห้องเก็บที่นั่งไว้ · ระหว่างนั้น C เข้ามาแทนที่ว่าง เต็มอีกครั้ง
  const token = a.reconnectionToken;
  (a as unknown as { reconnection: { enabled: boolean } }).reconnection.enabled = false;
  await a.leave(false);
  await until(async () => (await players()) === 1, "A หลุด นับเหลือ 1");
  const c = (await colyseus.sdk.joinOrCreate(ROOM_FIELD, opts(3))) as SdkRoom;
  assert.equal(await players(), 2, "C เข้าแทน เต็ม 2/2 อีกครั้ง");

  // A ต่อกลับด้วยรหัสต่อใหม่ตอนเต็ม: ไม่ถูกปฏิเสธ
  const back = (await colyseus.sdk.reconnect(token)) as SdkRoom;
  assert.equal(back.sessionId, a.sessionId, "กลับที่นั่งเดิม");
  assert.equal(await players(), 3, "ต่อกลับได้แม้เกินจำนวนสูงสุดชั่วคราว");
  // เข้าใหม่แบบไม่มีรหัสต่อใหม่ (ทางของคนที่โดนตัด 4002) ยังผ่านด่านเต็มตามปกติ
  assert.equal((await joinError(4)).code, SERVER_FULL_CODE, "เข้าใหม่แบบไม่มีรหัสตอนเต็ม = เต็ม");

  await back.leave();
  await b.leave();
  await c.leave();
});
