// store บล็อกแชตสำหรับ ChatService ของทีม ค (G11.37 · แชมป์ ทีม E 17 ธ.ค. 2026)
import assert from "node:assert/strict";
import { test } from "node:test";
import { chatBlockStore } from "../../src/social/chat-block-store.ts";
import { memorySaves } from "../persistence/temp-save.ts";

test("chatBlockStore: load/set บนที่บันทึก · ไม่มีที่บันทึก = undefined", async (t) => {
  const kit = memorySaves(t);
  const a = (await kit.save.loadOrCreatePlayer("key-a", "Ann")).playerId;
  const b = (await kit.save.loadOrCreatePlayer("key-b", "Bo")).playerId;
  let clock = 100;
  const store = chatBlockStore({ ledger: kit.friends, now: () => clock })!;
  assert.ok(store);
  assert.equal(await store.set(a, b, true), true);
  clock = 200;
  assert.deepEqual(await store.load(a), [{ playerId: b, name: "Bo", at: 100 }]);
  assert.equal(await store.set(a, b, false), true);
  assert.deepEqual(await store.load(a), []);
  assert.equal(chatBlockStore({ ledger: undefined }), undefined);
});
