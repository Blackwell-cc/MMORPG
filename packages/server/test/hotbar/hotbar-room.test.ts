// (G2.26 เจ้าของสั่ง 29 ธ.ค. 2026) เซิร์ฟเวอร์จำแถบลัดทีละตัวละคร · อยู่ครบหลังปิดเซิร์ฟเวอร์ · ข้อความเพี้ยนไม่ถูกเก็บ
import assert from "node:assert/strict";
import { test } from "node:test";
import { C2S, S2C } from "@upclass/shared";
import type { HotbarEvent } from "@upclass/shared/hotbar.ts";
import { SAVE_MS, attachHotbarRoom, sendHotbar, type HotbarHostRoom } from "../../src/hotbar/hotbar-room.ts";
import { setServices } from "../../src/services.ts";
import { worldStore } from "../../src/world/world-services.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const layout = (id: string) => ({ job: "base", slots: { "7": { kind: "item", id } }, starter: ["a"] });
const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

function room() {
  const players = new Map([["s1", { id: "hot-1", disconnected: false }], ["s2", { id: "hot-2", disconnected: false }]]);
  let handler: ((c: { sessionId: string }, m: unknown) => unknown) | undefined;
  attachHotbarRoom({ state: { players }, onMessage: (type, cb) => { assert.equal(type, C2S.hotbarSave); handler = cb; } } satisfies HotbarHostRoom);
  return (sessionId: string, message: unknown) => handler!({ sessionId }, message);
}
async function read(playerId: string): Promise<HotbarEvent | undefined> {
  let got: HotbarEvent | undefined;
  await sendHotbar({ send: (type, e) => { assert.equal(type, S2C.hotbar); got = e as HotbarEvent; } }, playerId);
  return got;
}

test("the newest layout is stored once, per character, and another room sees it before it is written", async () => {
  setServices({} as Parameters<typeof setServices>[0]); // ไม่มีช่อง world = ตัวในหน่วยความจำ
  const send = room();
  assert.deepEqual(await read("hot-1"), {});
  send("s1", layout("hp-s"));
  send("s1", layout("hp-m"));
  send("s1", { job: "base" });
  send("nobody", layout("hp-l"));
  assert.equal((await read("hot-1"))?.layout?.slots["7"]?.id, "hp-m");
  assert.equal(await worldStore().getHotbar!("hot-1"), null, "ยังไม่เขียน");
  await later(SAVE_MS + 150);
  assert.deepEqual(JSON.parse((await worldStore().getHotbar!("hot-1"))!), layout("hp-m"));
  assert.deepEqual(await read("hot-1"), { layout: layout("hp-m") });
  assert.deepEqual(await read("hot-2"), {});
});

test("the layout is still there after the server closes and opens the same save", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const p = await s.save.loadOrCreatePlayer("hotbar-key", "H");
  assert.equal(await s.world.getHotbar!(p.playerId), null);
  await s.world.saveHotbar!(p.playerId, JSON.stringify(layout("hp-s")));
  await s.world.saveHotbar!(p.playerId, JSON.stringify(layout("hp-m")));
  await s.world.saveHotbar!("no-such-player", "{}");
  await s.save.close();
  s = saves.open();
  assert.deepEqual(JSON.parse((await s.world.getHotbar!(p.playerId))!), layout("hp-m"));
  assert.equal(await s.world.getHotbar!("no-such-player"), null);
  await s.save.close();
});
