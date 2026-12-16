// (G10.26 แชมป์ 16 ธ.ค. 2026) รับประกันเยลลี่ในสไลม์ 3 ตัวแรกหลังสมัครกิลด์ · acceptance Q25–Q30
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import type { DropRecord } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createLootService } from "../../src/loot/loot-service.ts";
import { createTutorialJelly, naturalJellyFor, tutorialJellyDropId } from "../../src/loot/tutorial-jelly.ts";
import type { SaveBackend } from "../../src/persistence/types.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const SLIME = "slime.leaf";
const NOW = 1_000_000;
const jellyDrop = (owner: string | null): DropRecord => ({
  dropId: `n-${Math.random()}`,
  itemTypeId: ITEM.slimeJelly,
  qty: 1,
  x: 0,
  y: 0,
  priorityOwnerId: owner,
  priorityUntil: owner ? NOW + 10_000 : NOW,
  expiresAt: NOW + 60_000,
});

function jelly(save: SaveBackend, joined: Set<string>) {
  return createTutorialJelly({ ledger: save, guildJoined: async (id) => joined.has(id) });
}
const qtyOf = async (save: SaveBackend, p: string) => (await save.getInventory(p)).filter((s) => s.itemTypeId === ITEM.slimeJelly).reduce((n, s) => n + s.qty, 0);
const pick = (loot: ReturnType<typeof createLootService>, playerId: string, requestId: string) =>
  loot.pickup({ requestId, playerId, playerX: 0, playerY: 0, dropId: tutorialJellyDropId(playerId), now: NOW });

test("Q25 สามตัวแรกไม่มีเยลลี่ = ตัวที่ 3 วางเยลลี่ชดเชย 1 ชิ้นของคนนั้น ยังต้องกดเก็บเอง · ก่อนสมัครกิลด์ไม่นับ · มอนอื่นไม่นับ", async (t) => {
  const { save } = memorySaves(t);
  const p = (await save.loadOrCreatePlayer("jelly-a", "A")).playerId;
  const joined = new Set<string>();
  const j = jelly(save, joined);
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "pre-join", drops: [] }), null);
  assert.deepEqual(await j.progress(p), { kills: 0, outcome: null, claimed: false }, "ล่าก่อนสมัครไม่นับ");
  joined.add(p);
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: "puffcap.sleepy", eventId: "puff", drops: [] }), null);
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k1", drops: [] }), null);
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k2", drops: [] }), null);
  const top = await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k3", drops: [] });
  assert.deepEqual(top, { dropId: tutorialJellyDropId(p), ownerId: p, itemTypeId: ITEM.slimeJelly, qty: 1 });
  assert.equal(await qtyOf(save, p), 0, "ไม่โอนเข้ากระเป๋าเอง");
  const loot = createLootService(save);
  loot.spawnOwnedDrop!({ ...top!, x: 0, y: 0, now: NOW });
  assert.equal((await pick(loot, p, "pick-1")).ok, true);
  assert.equal(await qtyOf(save, p), 1);
  assert.deepEqual(await j.progress(p), { kills: 3, outcome: "top-up", claimed: true });
  assert.equal(await j.pendingDrop(p), null);
});

test("Q26 เยลลี่ปกติที่ตัวเองมีสิทธิ์ (รวมผลสุ่มตัวที่ 3) ไม่ชดเชยเพิ่ม · เยลลี่ที่สิทธิ์เป็นของอีกคนไม่นับแทน", async (t) => {
  const { save } = memorySaves(t);
  const a = (await save.loadOrCreatePlayer("jelly-n1", "A")).playerId;
  const b = (await save.loadOrCreatePlayer("jelly-n2", "B")).playerId;
  const j = jelly(save, new Set([a, b]));
  // a: ตัวที่ 2 มีเยลลี่ของตัวเอง
  await j.onKill({ playerId: a, monsterTypeId: SLIME, eventId: "a1", drops: [] });
  await j.onKill({ playerId: a, monsterTypeId: SLIME, eventId: "a2", drops: [jellyDrop(a)] });
  assert.equal(await j.onKill({ playerId: a, monsterTypeId: SLIME, eventId: "a3", drops: [] }), null);
  assert.deepEqual(await j.progress(a), { kills: 2, outcome: "natural", claimed: false });
  // b: ตัวที่ 3 ผลสุ่มมีเยลลี่ไม่มีเจ้าของ = ไม่ชดเชย · ก่อนหน้านั้นเยลลี่ที่สิทธิ์เป็นของ a ไม่นับ
  assert.equal(naturalJellyFor(b, [jellyDrop(a)], ITEM.slimeJelly), false);
  await j.onKill({ playerId: b, monsterTypeId: SLIME, eventId: "b1", drops: [jellyDrop(a)] });
  await j.onKill({ playerId: b, monsterTypeId: SLIME, eventId: "b2", drops: [] });
  assert.equal(await j.onKill({ playerId: b, monsterTypeId: SLIME, eventId: "b3", drops: [jellyDrop(null)] }), null);
  assert.deepEqual(await j.progress(b), { kills: 3, outcome: "natural", claimed: false });
});

test("Q27 รหัสการฆ่าเดิมไม่นับซ้ำ · ปิดเปิดเซิร์ฟเวอร์ก่อนเก็บ = คืนสิทธิ์เดิม รหัสเดิม ไม่สร้างสิทธิ์ที่สอง", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  let s = saves.open();
  const p = (await s.save.loadOrCreatePlayer("jelly-r", "A")).playerId;
  let j = jelly(s.save, new Set([p]));
  await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k1", drops: [] });
  await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k1", drops: [] });
  assert.equal((await j.progress(p)).kills, 1, "ส่งเหตุตัวเดิมซ้ำไม่นับเป็นตัวใหม่");
  await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k2", drops: [] });
  assert.ok(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k3", drops: [] }));
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k3", drops: [] }), null, "ตัวที่ 3 ซ้ำไม่สร้างสิทธิ์อีก");
  await s.save.close();
  s = saves.open();
  j = jelly(s.save, new Set([p]));
  assert.deepEqual(await j.pendingDrop(p), { dropId: tutorialJellyDropId(p), ownerId: p, itemTypeId: ITEM.slimeJelly, qty: 1 });
  assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: "k4", drops: [] }), null);
  const loot = createLootService(s.save);
  const first = loot.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 0, y: 0, now: NOW });
  const again = loot.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 5, y: 5, now: NOW + 1 });
  assert.deepEqual(again, first, "วางซ้ำได้ของเดิม");
  assert.equal(loot.listDrops().length, 1);
});

test("Q28 กระเป๋าเต็ม = สิทธิ์ยังรอ · เก็บสำเร็จครั้งเดียว ส่งคำขอเดิมซ้ำได้ผลเดิม คำขอใหม่ไม่ได้เพิ่ม", async (t) => {
  const { save } = memorySaves(t);
  const p = (await save.loadOrCreatePlayer("jelly-full", "A")).playerId;
  const j = jelly(save, new Set([p]));
  for (const k of ["k1", "k2", "k3"]) await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: k, drops: [] });
  const full = createLootService(save, { maxBagStacks: 0 });
  full.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 0, y: 0, now: NOW });
  const r1 = await pick(full, p, "full-1");
  assert.equal(r1.ok, false);
  assert.ok(await j.pendingDrop(p), "สิทธิ์ยังไม่ปิด");
  // ห้องใหม่ (ของในหน่วยความจำหาย) วางรหัสเดิมกลับ แล้วเก็บได้
  const loot = createLootService(save);
  loot.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 0, y: 0, now: NOW });
  const ok = await pick(loot, p, "ok-1");
  assert.equal(ok.ok, true);
  assert.deepEqual(await pick(loot, p, "ok-1"), ok, "คำตอบหายแล้วส่งซ้ำ = ผลเดิม");
  loot.spawnOwnedDrop!({ dropId: tutorialJellyDropId(p), ownerId: p, itemTypeId: ITEM.slimeJelly, qty: 1, x: 0, y: 0, now: NOW });
  assert.equal((await pick(loot, p, "ok-2")).ok, false, "วางรหัสที่เก็บแล้วซ้ำก็เก็บไม่ได้อีก");
  assert.equal(await qtyOf(save, p), 1);
  assert.equal(await j.pendingDrop(p), null);
});

test("Q29 อีกคนเก็บของชดเชยไม่ได้ · ของหมดเวลาบนพื้นแล้ววางรหัสเดิมใหม่ได้ · Q30 รับแล้วขายหรือล่าต่อไม่เริ่มรับประกันใหม่", async (t) => {
  const { save } = memorySaves(t);
  const p = (await save.loadOrCreatePlayer("jelly-own", "A")).playerId;
  const other = (await save.loadOrCreatePlayer("jelly-thief", "B")).playerId;
  const j = jelly(save, new Set([p, other]));
  for (const k of ["k1", "k2", "k3"]) await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: k, drops: [] });
  const loot = createLootService(save);
  const drop = loot.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 0, y: 0, now: NOW });
  const steal = await loot.pickup({ requestId: "steal", playerId: other, playerX: 0, playerY: 0, dropId: drop.dropId, now: drop.expiresAt - 1 });
  // สิทธิ์ก่อนปกติหมดใน 10 วินาที แต่ของชดเชยเป็นของเจ้าของจนหมดอายุบนพื้น
  assert.deepEqual([steal.ok, !steal.ok && steal.reason], [false, "not-yet-yours"]);
  assert.deepEqual(loot.expire(drop.expiresAt), [drop.dropId]);
  assert.ok(await j.pendingDrop(p), "ของบนพื้นหายแต่สิทธิ์ยังอยู่");
  loot.spawnOwnedDrop!({ ...(await j.pendingDrop(p))!, x: 0, y: 0, now: NOW });
  assert.equal((await pick(loot, p, "mine")).ok, true);
  for (let k = 4; k <= 10; k++) assert.equal(await j.onKill({ playerId: p, monsterTypeId: SLIME, eventId: `k${k}`, drops: [] }), null);
  assert.deepEqual(await j.progress(p), { kills: 3, outcome: "top-up", claimed: true }, "ไม่มีรอบใหม่");
});
