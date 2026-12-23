// (G18.73 step 1, แชมป์ E 23 ธ.ค. 2026) สวิตช์ UPCLASS_COMPACT_STATE=1: ส่ง x y facing ของผู้เล่นและมอนเป็น float32
// · เครื่องผู้เล่นรุ่นเดิม (SDK อ่านชนิดช่องจากเซิร์ฟเวอร์) ได้ค่าถูกทั้งสถานะแรกและ patch
// · เซิร์ฟเวอร์ยังถือเลขเต็ม ไม่มีอะไรอ่านค่าที่ปัด · ไบต์ patch ลดลงเมื่อเทียบกับสวิตช์ปิด (วัดในโปรเซสลูก)
// สวิตช์อ่านตอนโหลด state.ts จึงตั้งค่าก่อน import แบบไดนามิก (node --test แยกโปรเซสต่อไฟล์)
// ทางกลับ (เครื่องรุ่นใหม่กับเซิร์ฟเวอร์รุ่นเดิม) = สวิตช์ปิด: ห้องทดสอบอื่นทั้งหมดรันแบบนั้น และขั้นนี้ไม่แก้โค้ดเครื่องผู้เล่น
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ColyseusTestServer } from "@colyseus/testing";

process.env.UPCLASS_COMPACT_STATE = "1";
const { createServer } = await import("../../src/app.ts");
const { createMemoryServices } = await import("../../src/testing/memory-services.ts");
const { resetFieldRoomConfig } = await import("../../src/rooms/config.ts");
const { compactState } = await import("../../src/rooms/state.ts");
const { bootFreePort } = await import("./boot-free-port.ts");
const { join, makeRoom, until } = await import("./helpers.ts");

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const f32 = Math.fround;
/** ค่าที่ float32 เก็บตรงไม่ได้ (ปัดแล้วไม่เท่าเดิม) */
const ODD = { x: 7911.123456789, y: 4499.987654321, facing: 2.718281828459045 };

test("G18.73 สวิตช์เปิด: เครื่องรุ่นเดิมได้ตำแหน่ง float32 ทั้งสถานะแรกและ patch · เซิร์ฟเวอร์ยังถือเลขเต็ม", async () => {
  assert.equal(compactState, true);
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1200.3333333, y: 900.7777777 }], spawn: { x: 1000.1234567, y: 800.7654321 } });
  const a = await join(colyseus, room, "key-compact-a", "A");
  const b = await join(colyseus, room, "key-compact-b", "B");
  // สถานะแรก: ผู้เล่นและมอนเป็นค่าปัดของเลขเต็มบนเซิร์ฟเวอร์
  for (const [id, s] of room.state.players) {
    const seen = b.state.players.get(id);
    assert.equal(seen.x, f32(s.x), "x ผู้เล่นในสถานะแรก");
    assert.equal(seen.y, f32(s.y));
  }
  const [mid, mob] = [...room.state.monsters][0]!;
  assert.notEqual(mob.x, f32(mob.x), "เซิร์ฟเวอร์ถือเลขเต็มของมอน");
  assert.equal(b.state.monsters.get(mid).x, f32(mob.x), "มอนในสถานะแรก");

  // patch: ตั้งเลขที่ float32 เก็บตรงไม่ได้ แล้วให้ห้องเดินหนึ่งรอบ
  const sa = room.state.players.get(a.sessionId)!;
  sa.x = ODD.x;
  sa.y = ODD.y;
  sa.facing = ODD.facing;
  room.advance(50);
  await until(() => b.state.players.get(a.sessionId)?.x === f32(ODD.x), "patch ตำแหน่ง");
  const seen = b.state.players.get(a.sessionId);
  assert.equal(seen.y, f32(ODD.y));
  assert.equal(seen.facing, f32(ODD.facing));
  assert.ok(Math.abs(seen.x - ODD.x) <= 0.0005 && Math.abs(seen.y - ODD.y) <= 0.0005, "คลาดไม่เกิน 0.0005 px");
  assert.equal(a.state.players.get(a.sessionId).x, f32(ODD.x), "ตัวเราเองก็ได้ค่าเดียวกัน");
  // เซิร์ฟเวอร์ไม่ปัดค่าในหน่วยความจำ: กติกาทุกข้อ (ชน ระยะ จุดดรอป) อ่านเลขเต็ม
  assert.equal(sa.x, ODD.x);
  assert.equal(sa.y, ODD.y);
  assert.equal(sa.facing, ODD.facing);
  room.advance(50);
  assert.equal(sa.x, ODD.x, "เดินรอบต่อไปแล้วยังเป็นเลขเต็ม");
  await until(() => b.state.serverTime === room.state.serverTime, "เวลาของห้องยังส่งเต็ม (ไม่ใช่ float32)");
});

test("G18.73 ไบต์ patch ของผู้เล่นและมอนที่เดิน: สวิตช์เปิดน้อยกว่าสวิตช์ปิดชัดเจน", () => {
  const server = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  // ทั่วแมพกว้างเท่าลานคาราวาน: สวิตช์ปิด ตัวเลขทศนิยมที่ปัดเป็น float32 แล้วคลาดไม่ถึง 1e-4 ส่ง 5 ไบต์อยู่แล้ว (ส่วนใหญ่ x < 2048)
  // ที่เหลือส่ง 9 ไบต์ · สวิตช์เปิดส่ง 4 ไบต์ทุกค่า
  const code = `
    import { Encoder } from "@colyseus/schema";
    const { FieldState, PlayerState, MonsterState, compactState } = await import("./src/rooms/state.ts");
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = 8208, H = 4617;
    const s = new FieldState(); const enc = new Encoder(s);
    for (let i = 0; i < 30; i++) { const p = new PlayerState(); p.id = "p" + i; p.x = rnd() * W; p.y = rnd() * H; s.players.set(p.id, p); }
    for (let i = 0; i < 45; i++) { const m = new MonsterState(); m.id = "m" + i; m.x = rnd() * W; m.y = rnd() * H; s.monsters.set(m.id, m); }
    enc.encodeAll(); enc.discardChanges();
    let players = 0, monsters = 0;
    for (let t = 0; t < 200; t++) {
      for (const p of s.players.values()) { const a = rnd() * 6.283; p.x = Math.min(W, Math.max(0, p.x + Math.cos(a) * 11)); p.y = Math.min(H, Math.max(0, p.y + Math.sin(a) * 11)); p.facing = a - Math.PI; }
      players += enc.encode().byteLength; enc.discardChanges();
      let k = 0; for (const m of s.monsters.values()) if (k++ % 3 === 0) { m.x += 2.2345; m.y += 1.1234; m.facing = 0.4636476; }
      monsters += enc.encode().byteLength; enc.discardChanges();
    }
    console.log(JSON.stringify({ compactState, perPlayer: players / 200 / 30, perMonster: monsters / 200 / 15 }));`;
  const run = (on: boolean) => {
    const env = { ...process.env, UPCLASS_COMPACT_STATE: on ? "1" : "" };
    const out = execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { cwd: server, env, encoding: "utf8" });
    return JSON.parse(out.trim().split("\n").pop()!) as { compactState: boolean; perPlayer: number; perMonster: number };
  };
  const off = run(false);
  const on = run(true);
  assert.equal(off.compactState, false);
  assert.equal(on.compactState, true);
  // ต่อตัวที่เดินหนึ่งจังหวะ: ผู้เล่น (x y facing) และมอน (x y facing)
  assert.ok(on.perPlayer < off.perPlayer * 0.85, `ผู้เล่น ปิด ${off.perPlayer} B เปิด ${on.perPlayer} B`);
  assert.ok(on.perMonster < off.perMonster * 0.85, `มอน ปิด ${off.perMonster} B เปิด ${on.perMonster} B`);
  console.log(`G18.73 compact bytes per moving entity per patch: player ${off.perPlayer.toFixed(1)} -> ${on.perPlayer.toFixed(1)}, monster ${off.perMonster.toFixed(1)} -> ${on.perMonster.toFixed(1)}`);
});
