// (G18.69 แชมป์ E 23 ธ.ค. 2026) ตัวเลือกวัดของ G18.69 ใน tools/load
// แผน near= spread= map= ของ compare.mts · จุดกระจายของ spread.mts · load-server --near --field-map กับเซิร์ฟเวอร์จริง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client, type Room } from "@colyseus/sdk";
import { ROOM_FIELD, readJoinRedirect } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "upclass-load-near-"));
const INVITE = "UPC-LOAD-TEST";
const CAMP = "caravan-camp-01";
const CAMP_SWITCHES = ["UPCLASS_HOLLOWWOOD", "UPCLASS_WEST_FIELDS", "UPCLASS_CARAVAN_CAMP"];
const children: ChildProcess[] = [];
after(async () => {
  for (const c of children) if (c.exitCode === null) c.kill();
  await new Promise((r) => setTimeout(r, 300));
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

function env(switches: readonly string[] = []): NodeJS.ProcessEnv {
  const e: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(e)) if (k.startsWith("UPCLASS_") || k === "PORT") delete e[k];
  for (const k of switches) e[k] = "1";
  return e;
}

test("compare.mts: แผนต่อท้าย near= spread= map= ได้ (ช่อง new|old ไม่ใส่ก็ได้) · ไม่ใส่ = เหมือนเดิม · ผิดรูปแบบ = โยน", async () => {
  const { parsePlan, MAP_SWITCHES } = await import("../../../../tools/load/compare.mts");
  assert.deepEqual(parsePlan(`30:C:on:new:near=on:spread=on:map=${CAMP},10:C:on:near=off`), [
    { bots: 30, drive: "C", worker: true, crowd: true, near: true, spread: true, map: CAMP },
    { bots: 10, drive: "C", worker: true, crowd: true, near: false },
  ]);
  assert.deepEqual(parsePlan("12:C:on,10:C:on:old"), [
    { bots: 12, drive: "C", worker: true, crowd: true },
    { bots: 10, drive: "C", worker: true, crowd: false },
  ]);
  for (const bad of ["30:C:on:near=yes", "30:C:on:near=on:near=off", "30:C:on:map=Camp_1", "30:C:on:new:near", "30:C:on:speed=on", "30:C:on:near=on=off", "10:C:on:old:x"])
    assert.throws(() => parsePlan(bad), /--plan/, bad);
  assert.deepEqual(MAP_SWITCHES[CAMP], CAMP_SWITCHES, "สวิตช์ของ Caravan Camp ตาม west-access.ts");
});

test("spread.mts: บอท 30 ตัวกระจายทั่วทุ่งหญ้า บนพื้นว่าง ห่างกัน · แมพไม่มีผัง = undefined · ยืนจุดเดียว = ช่องเดียว", async () => {
  const { spreadSpot, spreadStats } = await import("../../../../tools/load/spread.mts");
  const world = compileCollision(MEADOW_01);
  const pts = Array.from({ length: 30 }, (_, i) => spreadSpot(MEADOW_01.id, i, 30));
  for (const p of pts) {
    assert.ok(p, "ทุกตัวมีจุด");
    assert.ok(p.x > 0 && p.y > 0 && p.x < MEADOW_01.width && p.y < MEADOW_01.height, `ในแมพ ${p.x},${p.y}`);
    assert.equal(isBlocked(world, p.x, p.y, 40), false, `ไม่ติดของหรือน้ำ ${p.x},${p.y}`);
  }
  const s = spreadStats(pts as { x: number; y: number }[]);
  assert.equal(s.bots, 30);
  assert.ok(s.cells1024 >= 20, `กระจายหลายช่อง ${s.cells1024}`);
  assert.ok(s.medianNearest >= 500, `ห่างกัน ${s.medianNearest}`);
  assert.equal(spreadSpot("no-such-map", 0, 30), undefined);
  assert.deepEqual(spreadStats([{ x: 10, y: 10 }, { x: 10, y: 10 }]), { bots: 2, cells1024: 1, medianNearest: 0 });
});

async function startServer(extra: string[], switches: readonly string[]): Promise<{ url: string; start: Record<string, unknown> }> {
  const port = await freePort();
  const child = spawn(process.execPath, ["--import", "tsx", "tools/load/load-server.mts", "--port", String(port), "--invite", INVITE, "--save", join(dir, `near-${port}.sqlite`), ...extra], {
    cwd: root,
    env: env(switches),
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(child);
  const start = await new Promise<Record<string, unknown>>((done, fail) => {
    let out = "";
    let err = "";
    const timer = setTimeout(() => fail(new Error(`load-server ไม่ขึ้นใน 60 วินาที ${err}`)), 60_000);
    child.stdout!.on("data", (chunk) => {
      out += String(chunk);
      for (const line of out.split(/\r?\n/)) {
        if (!line.startsWith("{")) continue;
        try {
          const j = JSON.parse(line) as Record<string, unknown>;
          if (j.ev === "load-server") {
            clearTimeout(timer);
            done(j);
          }
        } catch {
          // บรรทัดยังมาไม่ครบ
        }
      }
    });
    child.stderr!.on("data", (chunk) => (err += String(chunk)));
    child.on("exit", (code) => {
      clearTimeout(timer);
      fail(new Error(`load-server ปิดเอง ${code} ${err}`));
    });
  });
  return { url: `http://127.0.0.1:${port}`, start };
}

type View = { mapId?: string; nearMonsters?: boolean; monsters?: { size: number } };

/** ตัวละครใหม่เข้าทุ่ง ตามที่เซิร์ฟเวอร์พาไป แล้วรอสถานะแรก */
async function joinField(url: string): Promise<{ room: Room; state: View }> {
  const client = new Client(url);
  const opts = { playerKey: `load-near-${randomBytes(8).toString("hex")}`, name: `botFn${randomBytes(2).toString("hex").slice(0, 3)}1`, inviteCode: INVITE };
  let roomName = ROOM_FIELD;
  for (let i = 0; i < 4; i++) {
    try {
      const room = await client.joinOrCreate(roomName, opts);
      const until = Date.now() + 5000;
      while (!(room.state as View | undefined)?.mapId && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
      return { room, state: room.state as View };
    } catch (err) {
      const redirect = readJoinRedirect(err);
      if (!redirect) throw err;
      roomName = redirect.roomName;
    }
  }
  throw new Error("พาไปห้องอื่นเกิน 4 ครั้ง");
}

test("load-server --field-map Caravan Camp: --near on = ห้องบอกว่ารับและส่งเฉพาะมอนใกล้ตัว · --near off = ทั้งแมพ ไม่มีช่อง nearMonsters", async () => {
  const on = await startServer(["--near", "on", "--field-map", CAMP], CAMP_SWITCHES);
  assert.equal(on.start.near, "on");
  assert.equal(on.start.fieldMap, CAMP);
  const a = await joinField(on.url);
  const near = { mapId: a.state.mapId, flag: a.state.nearMonsters, monsters: a.state.monsters?.size ?? 0 };
  await a.room.leave();

  const off = await startServer(["--near", "off", "--field-map", CAMP], CAMP_SWITCHES);
  assert.equal(off.start.near, "off");
  const b = await joinField(off.url);
  const all = { mapId: b.state.mapId, flag: b.state.nearMonsters, monsters: b.state.monsters?.size ?? 0 };
  await b.room.leave();

  assert.equal(near.mapId, CAMP, "บอทใหม่เริ่ม Caravan Camp");
  assert.equal(all.mapId, CAMP);
  assert.equal(near.flag, true);
  assert.equal(all.flag, undefined, "สวิตช์ปิด: สถานะแบบเดิม");
  assert.ok(near.monsters > 0, "ใกล้ตัวมีมอน");
  assert.ok(near.monsters < all.monsters / 2, `ใกล้ตัว ${near.monsters} น้อยกว่าทั้งแมพ ${all.monsters} มาก`);
});

test("load-server: --field-map แมพที่ไม่เปิด และ --near ค่าผิด = ไม่ขึ้น (รหัส 2)", () => {
  for (const extra of [["--field-map", CAMP], ["--near", "maybe"]]) {
    const r = spawnSync(process.execPath, ["--import", "tsx", "tools/load/load-server.mts", "--port", "2989", "--invite", INVITE, "--save", join(dir, "never.sqlite"), ...extra], {
      cwd: root,
      env: env(),
      encoding: "utf8",
      timeout: 60_000,
    });
    assert.equal(r.status, 2, `${extra.join(" ")}: ${r.stderr}`);
  }
});
