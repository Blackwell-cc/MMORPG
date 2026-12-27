// (G4.36 แชมป์ ทีม H 27 ธ.ค. 2026 · เจ้าของสั่ง "ฟื้นเลือดระหว่างสู้ตามอัตราของตัวละคร") ห้องทุ่งจริง นาฬิกาทดสอบ
// - ฟื้นทันทีหลังโดนตีและระหว่างตี ตามเลเวลและ VIT · พักครบ 5 วินาที = 3 เท่า · ล้มแล้วไม่ฟื้น · ไม่เกิน HP สูงสุด
// - ตัวละครแบบเดิมยังรอ 5 วินาทีแล้วฟื้น 3% ต่อวินาทีเหมือนเดิม
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { noviceHpRegen } from "@upclass/shared/rules/novice.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { seatCombatStats, seatHpRegen } from "../../src/growth/combat-stats.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, until } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => { setNoviceMode(true); server = await bootFreePort(createServer(createMemoryServices())); });
afterEach(async () => { setNoviceMode(true); resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { await server.shutdown(); setNoviceMode(false); });

async function hero(level: number, vit: number) {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, "g436-" + newRequestId(), "ฟื้นเลือด");
  await until(() => p.growths.length > 0, "growth");
  const rt = room["runtimes"].get(p.sessionId)!, st = rt.state;
  st.level = level;
  rt.growth.record.statsAdded.vit = vit;
  st.maxHp = 1000;
  return { room, rt, st };
}

test("G4.36 HP comes back right after a hit and while attacking, at the character's own rate", async () => {
  for (const [level, vit] of [[1, 0], [10, 6], [40, 20]] as const) {
    const { room, rt, st } = await hero(level, vit);
    st.hp = 100;
    // โดนตีและตีทุกวินาที 20 วินาที: อยู่ในการต่อสู้ตลอด
    for (let s = 0; s < 20; s++) { rt.lastDamagedAt = room.now; rt.lastAttack = room.now; room.advance(1000); }
    const want = noviceHpRegen(level, 5 + vit, false) * 20;
    assert.ok(Math.abs(st.hp - 100 - want) <= 1.01, `Lv ${level} VIT +${vit}: +${st.hp - 100}, expected ${want.toFixed(1)}`);
  }
});

test("G4.36 a real hit keeps the fraction already recovered", async () => {
  const { room, rt, st } = await hero(1, 0); // 0.43 a second
  st.hp = 100;
  let taken = 0;
  for (let s = 0; s < 10; s++) {
    const before = st.hp;
    room["hitPlayer"](rt.state.id && [...room["runtimes"].entries()].find(([, r]) => r === rt)![0], rt, { actionId: `t-${s}`, landed: false } as never, 2, { x: 1000, y: 800 });
    taken += before - st.hp;
    room.advance(1000);
  }
  assert.ok(taken > 0);
  assert.ok(st.hp - (100 - taken) >= 4, `recovered ${st.hp - (100 - taken)} of 4.3 in 10 s with a hit every second`);
});

test("G4.36 five seconds without attacking or being hit = three times faster; attacking or a hit ends it", async () => {
  const { room, rt, st } = await hero(20, 10);
  const slow = noviceHpRegen(20, 15, false), fast = noviceHpRegen(20, 15, true);
  assert.ok(Math.abs(fast - slow * 3) < 1e-9);
  const gained = (seconds: number) => { const was = st.hp; room.advance(seconds * 1000); return st.hp - was; };
  st.hp = 100;
  rt.lastDamagedAt = rt.lastAttack = room.now;
  assert.ok(Math.abs(gained(4) - slow * 4) <= 1.01, "still in the fight");
  room.advance(1500);
  assert.ok(Math.abs(gained(20) - fast * 20) <= 1.01, "resting");
  rt.lastAttack = room.now;
  assert.ok(Math.abs(gained(4) - slow * 4) <= 1.01, "attacked again");
});

test("G4.36 VIT from worn gear counts, and the character page shows the rate the room uses", async () => {
  const { rt } = await hero(20, 10);
  const bare = seatHpRegen(rt.growth, 20, false)!;
  rt.growth.worn.stats.vit = 5;
  const worn = seatHpRegen(rt.growth, 20, false)!;
  assert.ok(Math.abs(worn - bare - 0.2) < 1e-9);
  assert.equal(seatCombatStats(rt.growth, 20).hpRegen, Math.round(worn * 100) / 100);
  assert.equal(rt.growth.snapshot(20).combat!.hpRegen, Math.round(worn * 100) / 100);
});

test("G4.36 nothing comes back while down, and never above the maximum", async () => {
  const { room, rt, st } = await hero(30, 10);
  st.hp = st.maxHp - 1;
  room.advance(10_000);
  assert.equal(st.hp, st.maxHp);
  assert.equal(rt.regenCarry, 0, "no stored fraction at full HP");
  st.hp = 0;
  room.advance(3000);
  assert.equal(st.hp, 0);
});

test("G4.36 the older characters keep the old rule: 5 s after a hit, then 3% a second", async () => {
  setNoviceMode(false);
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, "g436-old-" + newRequestId(), "ตัวเดิม");
  const rt = room["runtimes"].get(p.sessionId)!, st = rt.state;
  st.hp = 10;
  rt.lastDamagedAt = room.now;
  room.advance(PLAYER.regenDelayMs - 200);
  assert.equal(st.hp, 10);
  room.advance(200 + 2000);
  assert.ok(Math.abs(st.hp - 10 - st.maxHp * PLAYER.regenPerSecond * 2) <= 1.5, `${st.hp}`);
});
