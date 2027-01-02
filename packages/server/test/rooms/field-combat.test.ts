// ทดสอบการต่อสู้ในห้องแมพ: เห็นตรงกัน EXP และเลเวล ส่งคำขอซ้ำ ดาบกวาด สไลม์ชนและทุบมีวงเตือน ของดรอป · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S, type ActionEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import type { ServerServices } from "../../src/services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let services: ServerServices;

before(async () => {
  services = createMemoryServices();
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SLIME = "slime-1";
/** ดาเมจดาบกวาดหนึ่งครั้ง (ตัวสุ่มคงที่ ไม่ติดคริติคอล) */
const SWEEP = WARRIOR_SKILL1.beats[0]!.damage;

/** ตีปกติ 1 ครั้งไปที่ตำแหน่งสไลม์ แล้วเดินเวลา 450 มิลลิวินาที (เกินจังหวะโดนและท่าจบ แต่ยังอยู่ในช่วงคอมโบ) */
async function basicHit(room: FieldRoom, p: TestPlayer, requestId = newRequestId()) {
  const m = room.monster(SLIME)!.state;
  await sendAndWait(room, p, C2S.attack, { requestId, kind: "basic", aimX: m.x, aimY: m.y });
  room.advance(450);
}

test("สองหน้าต่างเห็นตำแหน่งกัน เห็น HP มอนเท่ากัน และเห็นมอนตายพร้อมกัน (เกณฑ์ 5)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-two-windows-a", "A");
  const b = await join(colyseus, room, "key-two-windows-b", "B");

  await sendAndWait(room, b, C2S.input, { seq: 1, moveX: 0, moveY: 1 });
  room.advance(500);
  await sendAndWait(room, b, C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  const serverB = room.state.players.get(b.sessionId)!;
  assert.ok(Math.abs(serverB.y - 800 - PLAYER.walkSpeed * 0.5) < 0.001, `B เดินลงตามความเร็วเดิน × 0.5 วินาที (y=${serverB.y})`);
  await until(() => Math.abs((a.state.players.get(b.sessionId)?.y ?? 0) - serverB.y) < 0.01, "A เห็น B ที่ตำแหน่งเดียวกับเซิร์ฟเวอร์");
  await until(() => b.state.players.get(a.sessionId)?.x === 1000, "B เห็น A");

  for (let i = 0; i < 5; i++) await basicHit(room, a);

  const expected = [
    { damage: 18, hpAfter: 102, killed: false },
    { damage: 24, hpAfter: 78, killed: false },
    { damage: 36, hpAfter: 42, killed: false },
    { damage: 18, hpAfter: 24, killed: false },
    { damage: 24, hpAfter: 0, killed: true },
  ];
  for (const viewer of [a, b]) {
    await until(() => viewer.hits.filter((h) => h.targetKind === "monster").length === 5, "ได้ผลโดนครบ 5 ครั้ง");
    const got = viewer.hits.filter((h) => h.targetKind === "monster").map(({ damage, hpAfter, killed }) => ({ damage, hpAfter, killed }));
    assert.deepEqual(got, expected, "ดาเมจตามตารางคอมโบ 18, 24, 36 แล้ววนกลับ");
  }
  assert.deepEqual(
    a.actions.filter((e) => e.actorKind === "player").map((e) => e.comboIndex),
    [0, 1, 2, 0, 1],
    "คลิกต่อเนื่องในช่วงคอมโบได้จังหวะถัดไป จังหวะสุดท้ายแล้ววนกลับ",
  );
  await until(() => a.state.monsters.get(SLIME)?.mode === "dead" && b.state.monsters.get(SLIME)?.mode === "dead", "ทั้งสองเห็นมอนตาย");
  assert.equal(a.state.monsters.get(SLIME).hp, 0);
  assert.equal(b.state.monsters.get(SLIME).hp, 0);
});

test("ฆ่ามอนได้ EXP ตามตาราง เลเวลขึ้น HP เต็ม และบันทึกแล้ว (เกณฑ์ 3)", async () => {
  const progress = await services.save.loadOrCreatePlayer("key-level-up-1", "Lv");
  await services.save.applyKillReward({ rewardId: "seed", playerId: progress.playerId, expGained: 55, newLevel: 1, newExp: 55 });

  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-level-up-1", "Lv");
  const me = room.state.players.get(a.sessionId)!;
  assert.equal(me.id, progress.playerId, "PlayerView.id เป็นรหัสถาวร ไม่ใช่ sessionId");
  assert.deepEqual([me.level, me.exp, me.expToNext, me.maxHp], [1, 55, 60, 100]);

  const growth = (room as any).runtimes.get(a.sessionId).growth;
  growth.mp = 1;
  me.hp = 50;
  for (let i = 0; i < 5; i++) await basicHit(room, a);
  await until(() => a.rewards.length === 1, "ได้รางวัล");
  assert.ok(growth.mp === growth.maxMp && growth.maxMp > 1, "(G4.61) มานาเต็มด้วย");
  assert.deepEqual(a.rewards[0], {
    playerId: progress.playerId,
    monsterId: SLIME,
    expGained: 12,
    level: 2,
    exp: 7,
    expToNext: 230, // (G4.31 26 ธ.ค.) Lv 2→3 230 เดิม 500
    leveledUp: true,
    // (14 ธ.ค. ขั้น 2) Job EXP = EXP 12 × 0.5 · ยังไม่ถึงขั้นแรก (80) จึงยัง Job 1
    jobExpGained: 6,
    jobLevel: 1,
    jobLeveledUp: false,
  });
  assert.deepEqual([me.level, me.exp, me.expToNext, me.maxHp, me.hp], [2, 7, 230, 112, 112], "เลเวล 2 HP สูงสุด 112 และฟื้นเต็ม");
  await room.settleSaves();
  const saved = await services.save.loadOrCreatePlayer("key-level-up-1", "Lv");
  assert.deepEqual([saved.level, saved.exp], [2, 7], "บันทึกถาวรผ่าน SaveStore");
});

test("(G4.27) มอนที่เลเวลต่ำกว่าผู้เล่น 5/8/11 ขึ้นไปให้ EXP และ Job EXP เหลือ 70/40/10% ทั้งรางวัลและที่บันทึก", async () => {
  assert.equal(SLIME_LEAF.level ?? 1, 1);
  // สไลม์ Lv 1 ให้ EXP 12 Job EXP 6 · ปัดลง ไม่ต่ำกว่า 1
  for (const [level, exp, jobExp, expPct] of [[5, 12, 6, undefined], [6, 8, 4, 70], [9, 4, 2, 40], [10, 3, 1, 40], [12, 1, 1, 10], [15, 1, 1, 10], [16, 0, undefined, 0]] as const) {
    const key = `key-level-gap-${level}`;
    const { playerId } = await services.save.loadOrCreatePlayer(key, "Gap");
    await services.save.applyKillReward({ rewardId: `seed-${key}`, playerId, expGained: 1, newLevel: level, newExp: 0 });
    const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
    const a = await join(colyseus, room, key, "Gap");
    room.monster(SLIME)!.state.hp = 1;
    room.rng = () => 0; // ทุกการสุ่มชนะ: ของต้องตกทุกเลเวล
    await basicHit(room, a);
    await until(() => a.rewards.length === 1, `รางวัลของ Lv ${level}`);
    const r = a.rewards[0]!;
    assert.deepEqual([r.expGained, r.jobExpGained, r.expPct, r.level, r.exp], [exp, jobExp, expPct, level, exp], `Lv ${level}`);
    await room.settleSaves();
    const saved = await services.save.loadOrCreatePlayer(key, "Gap");
    assert.deepEqual([saved.level, saved.exp], [level, exp], `บันทึกของ Lv ${level}`);
    // (G4.54) ต่ำกว่าเรา 15 ขึ้นไป ไม่ได้ EXP แต่ของยังตกได้
    assert.equal(room.state.drops.size, 1, `ของตกของ Lv ${level}`);
    await a.sdk.leave();
  }
});

test("สองคนตีตัวเดียวกัน แบ่ง EXP ตามดาเมจ รหัสรางวัลไม่ซ้ำต่อคน และของดรอปเป็นสิทธิ์คนตีมากสุด", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-share-a", "A");
  const b = await join(colyseus, room, "key-share-b", "B");
  const calls: string[] = [];
  const original = services.save.applyKillReward.bind(services.save);
  services.save.applyKillReward = async (input) => {
    calls.push(input.rewardId);
    return original(input);
  };
  try {
    await basicHit(room, a); // 18
    await basicHit(room, a); // 24
    await basicHit(room, a); // 36  → A 78
    await basicHit(room, b); // 18
    await basicHit(room, b); // 24  → B 42 ตาย
    await until(() => a.rewards.length === 1 && b.rewards.length === 1, "ทั้งสองได้รางวัล");
  } finally {
    services.save.applyKillReward = original;
  }
  assert.equal(a.rewards[0]!.expGained, 8, "A 78/120 ของ 12 = 7.8 ปัดเศษเหลือมากได้ 8");
  assert.equal(b.rewards[0]!.expGained, 4, "B 42/120 ของ 12 = 4.2 ได้ 4 รวมแล้ว 12 พอดี");
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;
  assert.deepEqual(
    calls.sort(),
    [`${room.roomId}:${SLIME}:1:${idA}`, `${room.roomId}:${SLIME}:1:${idB}`].sort(),
    "rewardId = roomId:monsterId:spawnSeq:playerId",
  );

  // 13 ธ.ค. เจ้าของสั่งให้มอนไม่ดรอปเหรียญ · (G7.21 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ตาราง 7 แถวของ Codex ตัวสุ่ม 0.1 ได้ 3 ชิ้น
  // เยลลี่ 80% กลีบชบา 22% เมล็ดใส 15% (แถวอื่นโอกาสต่ำกว่า 0.1)
  // (G6.46 แชมป์ 19 ธ.ค. แก้ตั้งใจ) มอน 1 ตัวดรอป 1 ชิ้น: เก็บแถวที่หายากสุด (เมล็ดใส) จำนวน 1
  // (G7.138) มีมีดในตารางแล้วสุ่มครั้งเดียวตามโอกาสจริงเดิม: 0.1 อยู่ในช่วงเยลลี่ (50.6%)
  await until(() => a.state.drops.size === 1, "เห็นของดรอป 1 ชิ้น");
  const drops = [...room.state.drops.values()];
  assert.deepEqual(drops.map((d) => [d.itemTypeId, d.qty]), [[ITEM.slimeJelly, 1]]);
  assert.ok(drops.every((d) => d.priorityOwnerId === idA), "A ทำดาเมจมากสุด ได้สิทธิ์เก็บก่อน");
});

test("ส่ง requestId เดิมซ้ำ ดาเมจเกิดครั้งเดียว และคำขอผิดถูกปฏิเสธ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await joinReady(colyseus, room, "key-dedupe-01", "A");
  const slime = room.monster(SLIME)!.state;

  await basicHit(room, a, "same-request");
  await basicHit(room, a, "same-request");
  await basicHit(room, a, "same-request");
  assert.equal(slime.hp, 102, "สามครั้งด้วยรหัสเดิม โดนครั้งเดียว");
  await basicHit(room, a, "another-request");
  assert.equal(slime.hp, 84, "รหัสใหม่ตีได้ตามปกติ (เลยช่วงคอมโบแล้ว จึงเป็นจังหวะแรก 18)");
  await until(() => a.hits.filter((h) => h.targetKind === "monster").length === 2, "ได้ผลโดนมอน 2 ครั้ง");
  assert.equal(a.actions.filter((e) => e.requestId === "same-request").length, 1, "ประกาศท่าครั้งเดียว");
  assert.equal(a.rejected.length, 0, "ส่งซ้ำแล้วเงียบ ไม่ตอบปฏิเสธ");

  await sendAndWait(room, a, C2S.attack, { requestId: "s1", kind: "skill", skillId: "warrior.skill1", aimX: 1100, aimY: 800 });
  room.advance(200);
  await sendAndWait(room, a, C2S.attack, { requestId: "s2", kind: "skill", skillId: "warrior.skill1", aimX: 1100, aimY: 800 });
  await sendAndWait(room, a, C2S.attack, { requestId: "b1", kind: "basic", aimX: 1100, aimY: 800 });
  await sendAndWait(room, a, C2S.attack, { requestId: "x1", kind: "skill", skillId: "fireball", aimX: 0, aimY: 0 });
  await sendAndWait(room, a, C2S.attack, { kind: "basic", aimX: 0, aimY: 0 });
  await sendAndWait(room, a, C2S.attack, { requestId: "n1", kind: "basic", aimX: "far", aimY: 0 });
  await until(() => a.rejected.length === 5, "ได้คำปฏิเสธ 5 รายการ");
  assert.deepEqual(a.rejected, [
    { requestId: "s2", reason: "cooldown" },
    { requestId: "b1", reason: "busy" },
    { requestId: "x1", reason: "unknown-skill" },
    { reason: "bad-request" },
    { requestId: "n1", reason: "bad-request" },
  ]);
});

/** ตำแหน่งรอบผู้เล่นที่ (1000, 800) ตามมุม (องศา ทางขวาคือ 0) และระยะ */
const around = (deg: number, d: number) => ({
  x: Math.round(1000 + Math.cos((deg * Math.PI) / 180) * d),
  y: Math.round(800 + Math.sin((deg * Math.PI) / 180) * d),
});

test("ดาบกวาดฟันเดียว: โดนทุกตัวในพัด 164 องศา ระยะ 320 ตัวละครั้งเดียวต่อการใช้ ไม่โดนตัวนอกพัด ข้างหลัง หรือไกลเกิน", async () => {
  const { room } = await makeRoom(colyseus, {
    slimes: [
      around(-8, 100), // slime-1 ใกล้ เกือบตรงหน้า
      around(0, 290), // slime-2 ไกลกว่าตีปกติ (194 + 24) แต่ยังอยู่ใน 320
      around(75, 200), // slime-3 เฉียงมาก 75 องศา พัด 120 องศาแบบเดิมไม่ถึง พัด 164 องศาถึง
      around(-100, 200), // slime-4 นอกพัด
      around(180, 120), // slime-5 ข้างหลัง (ไกลกว่า slime-1 สกิลจึงล็อก slime-1 · ลูกทีม ง 14 ธ.ค.)
      around(0, 360), // slime-6 ไกลเกิน 320 + ตัว 22
    ],
    spawn: { x: 1000, y: 800 },
  });
  const a = await joinReady(colyseus, room, "key-sweep-01", "A");
  const monsterHits = () => a.hits.filter((h) => h.targetKind === "monster");
  const sweep = { requestId: "sweep", kind: "skill", skillId: "warrior.skill1", aimX: 1200, aimY: 800 };

  await sendAndWait(room, a, C2S.attack, sweep);
  room.advance(250);
  assert.equal(room.monster("slime-1")!.state.hp, 120, "ยังไม่ถึงเวลาโดน 258");
  room.advance(50);
  await until(() => monsterHits().length === 3, "โดน 3 ตัวพร้อมกันที่ 258");
  for (const id of ["slime-1", "slime-2", "slime-3"]) {
    assert.deepEqual(
      monsterHits().filter((h) => h.targetId === id).map((h) => [h.hitIndex, h.damage, h.hpAfter]),
      [[0, SWEEP, SLIME_LEAF.maxHp - SWEEP]],
      `${id} โดนครั้งเดียว ${SWEEP}`,
    );
  }
  for (const id of ["slime-4", "slime-5", "slime-6"]) assert.equal(room.monster(id)!.state.hp, 120, `${id} ไม่โดน`);
  const ev = a.actions.find((e) => e.requestId === "sweep")!;
  assert.equal(ev.moveId, "warrior.skill1");
  assert.equal(ev.resolvesAt - ev.startedAt, 258, "ประกาศเวลาโดน 258");
  assert.equal(ev.comboIndex, undefined);
  // (ลูกทีม ง 14 ธ.ค. เจ้าของสั่ง) สกิลหันหามอนที่ใกล้ตัวที่สุด (slime-1 ที่ −8 องศา) ไม่ใช่ทางเมาส์ (0) · พัดจึงกว้างรอบ −8 องศา
  const nearest = around(-8, 100);
  assert.equal(ev.targetId, "slime-1", "สกิลล็อกตัวที่ใกล้ที่สุด");
  assert.equal(ev.angle, Math.atan2(nearest.y - 800, nearest.x - 1000), "บอกทิศท่าให้เครื่องอื่นหันภาพตรงกับที่โดนจริง");

  // จนจบท่า 583 ไม่มีจังหวะโดนเพิ่ม
  room.advance(400);
  // ส่งรหัสคำขอเดิมซ้ำหลังพ้นคูลดาวน์ 1280 แล้ว: ไม่ตีซ้ำ ไม่ตอบปฏิเสธ
  room.advance(700);
  await sendAndWait(room, a, C2S.attack, sweep);
  room.advance(400);
  assert.equal(monsterHits().length, 3, "ทั้งการใช้ครั้งนี้และรหัสซ้ำ รวมแล้วโดนตัวละครั้งเดียว");
  assert.equal(a.actions.filter((e) => e.requestId === "sweep").length, 1, "ประกาศท่าครั้งเดียว");
  assert.equal(a.rejected.length, 0);
  assert.equal(room.monster("slime-1")!.state.hp, SLIME_LEAF.maxHp - SWEEP);
});

/** เดินเวลาทีละรอบคำนวณจนเงื่อนไขเป็นจริง */
function advanceUntil(room: FieldRoom, cond: () => boolean, label: string, maxMs = 5000) {
  for (let t = 0; t < maxMs && !cond(); t += 50) room.advance(50);
  assert.ok(cond(), `ไม่ถึง: ${label}`);
}

test("สไลม์ชน: ไม่มีวงเตือน ชนเฉพาะคนที่ล็อกไว้ โดนเมื่อยังอยู่ในระยะ ถอยออกทันแล้วไม่โดน", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-bump-a", "A");
  const b = await join(colyseus, room, "key-bump-b", "B"); // ยืนจุดเดียวกับ A แต่ไม่ได้ตี สไลม์จึงไม่ล็อก B
  const slime = room.monster(SLIME)!;
  const hpOf = (p: TestPlayer) => room.state.players.get(p.sessionId)!.hp;

  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  advanceUntil(room, () => slime.attack !== null, "สไลม์เริ่มชนครั้งแรก");
  assert.equal(slime.state.mode, "windup");
  const first = slime.attack!;
  await until(() => b.actions.some((e) => e.actionId === first.actionId), "ทุกคนได้ประกาศท่าชน");
  const bump = b.actions.find((e) => e.actionId === first.actionId)!;
  assert.deepEqual([bump.moveId, bump.actorKind, bump.targetId], ["slime.bump", "monster", a.sessionId]);
  assert.equal(bump.area, undefined, "ท่าชนไม่มีวงเตือน");
  assert.equal(bump.resolvesAt - bump.startedAt, 330);

  room.advance(300);
  assert.equal(hpOf(a), 100, "ยังไม่ถึง 330");
  room.advance(50);
  assert.equal(hpOf(a), 94, "A ยืนอยู่ในระยะ โดน 6");
  assert.equal(hpOf(b), 100, "B ยืนใกล้เท่ากันแต่ไม่ใช่เป้าที่ล็อก");
  await until(() => a.hits.some((h) => h.actionId === first.actionId), "ได้ผลโดนของท่าชน");
  assert.deepEqual(
    a.hits.filter((h) => h.actionId === first.actionId).map((h) => [h.targetId, h.targetKind, h.damage, h.hpAfter]),
    [[a.sessionId, "player", 6, 94]],
  );

  // ชนครั้งที่ 2: A ถอยออกระหว่างสไลม์ย่อตัว
  advanceUntil(room, () => slime.attack !== null, "สไลม์เริ่มชนครั้งที่ 2");
  const second = slime.attack!;
  assert.equal(second.move.moveId, "slime.bump");
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: -1, moveY: 0 });
  room.advance(350);
  await sendAndWait(room, a, C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  const gap = Math.hypot(slime.state.x - room.state.players.get(a.sessionId)!.x, slime.state.y - 800);
  assert.ok(gap > second.move.beats[0]!.reach, `A ถอยพ้นระยะชนแล้ว (ห่าง ${gap.toFixed(0)})`);
  assert.equal(hpOf(a), 94, "ถอยออกทัน ไม่โดน");
  assert.ok(!a.hits.some((h) => h.actionId === second.actionId), "ไม่มีผลโดนของท่าชนครั้งที่ 2");
});

test("สไลม์โจมตีเป็นวง ชน ชน ทุบ: ท่าที่ 3 ทุกครั้งเป็นท่าทุบมีวงเตือน 800", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-cycle-a", "A");
  const monsterActions = () => a.actions.filter((e) => e.actorKind === "monster");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  // ชน 1600 + ชน 1600 + ทุบ 2200 = รอบละ 5.4 วินาที สองรอบไม่เกิน 11 วินาที
  for (let t = 0; t < 11_000; t += 500) room.advance(500);
  await until(() => monsterActions().length >= 6, "ได้ท่าโจมตีครบ 6 ท่า");
  const six = monsterActions().slice(0, 6);
  assert.deepEqual(six.map((e) => e.moveId), ["slime.bump", "slime.bump", "slime.slam", "slime.bump", "slime.bump", "slime.slam"]);
  for (const e of six) {
    if (e.moveId === "slime.slam") {
      assert.equal(e.resolvesAt - e.startedAt, 800, "ทุบเตือนก่อน 800");
      assert.ok(e.area?.shape === "circle" && e.area.radius === 100, "ทุบมีวงเตือนรัศมี 100");
    } else {
      assert.equal(e.resolvesAt - e.startedAt, 330);
      assert.equal(e.area, undefined);
    }
  }
  await until(() => a.hits.filter((h) => h.targetKind === "player").length >= 6, "ได้ผลโดนครบ");
  const taken = six.map((e) => a.hits.find((h) => h.actionId === e.actionId)?.damage);
  assert.deepEqual(taken, [6, 6, 14, 6, 6, 14], "A ยืนนิ่ง โดนทุกท่า");
});

test("ท่าทุบสไลม์มีวงเตือน 800 มิลลิวินาที คนที่ยืนอยู่โดน คนที่เดินออกไม่โดน (เกณฑ์ 8)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const stay = await join(colyseus, room, "key-slam-stay", "Stay");
  const leave = await join(colyseus, room, "key-slam-leave", "Leave");
  // ท่าทุบเป็นท่าที่ 3 ของวง (ชน ชน ทุบ) บังคับให้ท่าถัดไปเป็นท่าทุบ
  room.monster(SLIME)!.attackCount = 2;

  // สไลม์รอให้ถูกตีก่อน (เอกสาร 3.3) จึงตี 1 ครั้งให้มันโกรธ
  await sendAndWait(room, stay, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  room.advance(150);
  const slime = room.monster(SLIME)!;
  assert.equal(slime.state.mode, "windup", "สไลม์เริ่มท่าทุบ");
  await until(() => leave.actions.some((e) => e.moveId === "slime.slam"), "ทุกคนได้ประกาศท่าทุบ");
  const slam = leave.actions.find((e) => e.moveId === "slime.slam") as ActionEvent;
  assert.equal(slam.actorKind, "monster");
  assert.equal(slam.actorId, SLIME);
  assert.equal(slam.resolvesAt - slam.startedAt, 800, "เตือนก่อน 800 มิลลิวินาที");
  assert.equal(slam.area?.shape, "circle");
  assert.equal(slam.area?.shape === "circle" && slam.area.radius, 100);
  await until(() => leave.state.monsters.get(SLIME)?.mode === "windup", "เครื่องผู้เล่นเห็นสถานะ windup");

  await sendAndWait(room, leave, C2S.input, { seq: 1, moveX: -1, moveY: 0 });
  room.advance(400);
  assert.equal(room.state.players.get(stay.sessionId)!.hp, 100, "ยังไม่ถึงเวลาโดน");
  room.advance(450);

  const stayer = room.state.players.get(stay.sessionId)!;
  const walker = room.state.players.get(leave.sessionId)!;
  assert.equal(stayer.hp, 86, "คนที่ยืนในวงโดน 14");
  assert.equal(walker.hp, 100, `คนที่เดินออก (x=${walker.x.toFixed(0)}) ไม่โดน`);
  await until(() => stay.hits.some((h) => h.actionId === slam.actionId), "ได้ผลโดนของท่าทุบ");
  const slamHits = stay.hits.filter((h) => h.actionId === slam.actionId);
  assert.deepEqual(slamHits.map((h) => [h.targetId, h.damage, h.hpAfter]), [[stay.sessionId, 14, 86]]);
  assert.notEqual(slime.state.mode, "windup", "จบท่าทุบแล้ว");
});

test("สไลม์รอให้ถูกตีก่อน โดนตีแล้วไล่ ผู้เล่นวิ่งหนีไกลแล้วเลิกไล่และกลับบ้าน", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-chase-01", "A");
  const slime = room.monster(SLIME)!;
  room.advance(3000);
  assert.notEqual(slime.state.mode, "chase", "ผู้เล่นยืนใกล้ แต่สไลม์ยังไม่ไล่ (แมพช่วงต้น เอกสาร 3.3)");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: slime.state.x, aimY: slime.state.y });
  room.advance(150);
  assert.ok(["chase", "windup"].includes(slime.state.mode), `โดนตีแล้วโกรธ (${slime.state.mode})`);
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: -1, moveY: 0 });
  room.advance(4000);
  assert.ok(!["chase", "windup"].includes(slime.state.mode), `ผู้เล่นไกลเกิน 520 แล้วเลิกไล่ (${slime.state.mode})`);
  await sendAndWait(room, a, C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  room.advance(12000);
  const home = Math.hypot(slime.state.x - 1100, slime.state.y - 800);
  assert.ok(home <= slime.def.wanderRadius, `กลับมาอยู่แถวบ้าน (ห่าง ${home.toFixed(0)})`);
});

test("มอนตายระหว่างเตือน ท่าทุบถูกยกเลิก และเกิดใหม่ที่จุดเดิมพร้อม HP เต็ม", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-cancel-a", "A");
  const b = await joinReady(colyseus, room, "key-cancel-b", "B");
  const aim = { aimX: 1100, aimY: 800 };
  room.monster(SLIME)!.attackCount = 2; // บังคับให้ท่าถัดไปเป็นท่าทุบ (ท่าที่ 3 ของวง)
  // A ตีปกติ 3 จังหวะ (18+24+36) B ใช้ดาบกวาด (60) รวม 138 ตายก่อนท่าทุบลง
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", ...aim });
  await sendAndWait(room, b, C2S.attack, { requestId: newRequestId(), kind: "skill", ...aim });
  room.advance(250);
  const slime = room.monster(SLIME)!;
  assert.equal(slime.state.mode, "windup", "โดนแล้วเริ่มเตือนท่าทุบ");
  const slamAt = slime.attack!.resolvesAt;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", ...aim });
  room.advance(300);
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", ...aim });
  room.advance(200);
  assert.equal(slime.state.mode, "dead");
  assert.ok(room.now < slamAt, "ตายก่อนเวลาท่าทุบลง");
  room.advance(600);
  assert.equal(room.state.players.get(a.sessionId)!.hp, 100, "ท่าทุบถูกยกเลิก A ไม่โดน");
  assert.equal(room.state.players.get(b.sessionId)!.hp, 100, "ท่าทุบถูกยกเลิก B ไม่โดน");
  assert.ok(!a.hits.some((h) => h.targetKind === "player"), "ไม่มีผลโดนผู้เล่น");
  room.advance(8000);
  assert.equal(slime.state.mode, "idle");
  assert.equal(slime.state.hp, 120);
  assert.deepEqual([slime.state.x, slime.state.y], [1100, 800]);
  assert.equal(slime.spawnSeq, 2, "รอบชีวิตใหม่ รหัสรางวัลจึงไม่ซ้ำกับชีวิตก่อน");
});

test("เก็บของดรอป: ได้ผลและกระเป๋าใหม่ ส่งคำขอซ้ำได้ผลเดิม คนอื่นเก็บก่อน 10 วินาทีไม่ได้", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1060, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-pickup-a", "A");
  const b = await join(colyseus, room, "key-pickup-b", "B");
  await until(() => a.inventories.length === 1, "ได้กระเป๋าตอนเข้าห้อง");
  for (let i = 0; i < 5; i++) await basicHit(room, a);
  // 13 ธ.ค. มอนไม่ดรอปเหรียญแล้ว: ใช้เยลลี่ชิ้นเดียวทั้งคนอื่นขอก่อนเวลาและเจ้าของสิทธิ์เก็บ
  // (G7.21 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ตาราง 7 แถวของ Codex ตัวสุ่ม 0.1 ได้ 3 ชิ้น (เยลลี่ กลีบชบา เมล็ดใส)
  // (G6.46 แก้ตั้งใจ) มอน 1 ตัวดรอป 1 ชิ้น (เมล็ดใส)
  await until(() => room.state.drops.size === 1, "มีของดรอป 1 ชิ้น");
  const me = room.state.players.get(a.sessionId)!;
  const near = [...room.state.drops.values()][0];
  const far = near;

  await sendAndWait(room, b, C2S.pickup, { requestId: "b-pick", dropId: far!.id });
  await until(() => b.pickups.length === 1, "B ได้ผล");
  assert.deepEqual([b.pickups[0]!.ok, b.pickups[0]!.reason], [false, "not-yet-yours"]);

  await sendAndWait(room, a, C2S.pickup, { requestId: "a-pick", dropId: near!.id });
  await until(() => a.pickups.length === 1 && a.inventories.length === 2, "A ได้ผลและกระเป๋าใหม่");
  assert.equal(a.pickups[0]!.ok, true);
  assert.equal(a.inventories[1]!.stacks.length, 1);
  await sendAndWait(room, a, C2S.pickup, { requestId: "a-pick", dropId: near!.id });
  await until(() => a.pickups.length === 2, "ได้ผลของคำขอซ้ำ");
  assert.deepEqual(a.pickups[1], a.pickups[0], "คำขอเดิมได้ผลเดิม");
  const bag = await services.save.getInventory(me.id);
  assert.equal(bag.length, 1, "ของในกระเป๋าไม่ซ้ำ");
  await until(() => a.state.drops.size === 0 && !a.state.drops.has(near!.id), "ของที่เก็บแล้วหายจากพื้นในทุกเครื่อง");

  await sendAndWait(room, a, C2S.pickup, { requestId: "ghost", dropId: "not-in-this-room" });
  await until(() => a.pickups.length === 3, "ได้ผลของชิ้นที่ไม่มี");
  assert.equal(a.pickups[2]!.reason, "not-found");
});
