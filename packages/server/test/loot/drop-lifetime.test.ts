// (G6.110 เจ้าของสั่ง 27 ธ.ค. 2026) ของบนพื้นหายตามชนิด เพดานของทั่วไปต่อห้อง และห้องอื่นไม่ลบของห้องนี้
import { test } from "node:test";
import assert from "node:assert/strict";
import { DROP_LIFETIME_MS, DROP_LIFETIME_RARE_MS, type DropSpec } from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { dropLifetimeMs, isPreciousDrop } from "@upclass/shared/rules/drop-lifetime.ts";
import { createLootService } from "../../src/loot/index.ts";
import type { PickupLedger } from "../../src/persistence/types.ts";

const ledger = {} as PickupLedger;
const put = (loot: ReturnType<typeof createLootService>, drops: DropSpec[], now = 0) =>
  loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: "p", drops, now });
const common = ITEM.slimeJelly, gear = ITEM.leatherCap;

test("materials stay 45 s, equipment and better grades 90 s", () => {
  assert.equal(DROP_LIFETIME_MS, 45_000);
  assert.equal(DROP_LIFETIME_RARE_MS, 90_000);
  assert.equal(dropLifetimeMs(common), DROP_LIFETIME_MS);
  assert.equal(dropLifetimeMs(gear), DROP_LIFETIME_RARE_MS);
  assert.equal(dropLifetimeMs(common, "rare"), DROP_LIFETIME_RARE_MS);
  const better = Object.values(ITEM_TYPES).find((i) => i.grade && i.grade !== "common");
  assert.ok(better && isPreciousDrop(better.itemTypeId), "graded item types count as precious");
  assert.equal(isPreciousDrop("no-such-item"), false);
  const loot = createLootService(ledger);
  const [a, b] = put(loot, [{ itemTypeId: common, qty: 1 }, { itemTypeId: gear, qty: 1 }]);
  assert.deepEqual(loot.expire(DROP_LIFETIME_MS), [a!.dropId]);
  assert.deepEqual(loot.expire(DROP_LIFETIME_RARE_MS - 1), []);
  assert.deepEqual(loot.expire(DROP_LIFETIME_RARE_MS), [b!.dropId]);
});

test("over the room's limit the oldest common items go first; equipment and reserved items never", () => {
  const loot = createLootService(ledger);
  const kept = [...put(loot, [{ itemTypeId: gear, qty: 1 }]), ...put(loot, [{ itemTypeId: common, qty: 1, exclusive: true, persistentId: "tutorial-jelly:p" }])];
  const plain = Array.from({ length: 6 }, (_, i) => put(loot, [{ itemTypeId: common, qty: 1 }], 100 + i)[0]!);
  const other = put(loot, [{ itemTypeId: common, qty: 1 }], 1)[0]!;
  const room = new Set([...kept, ...plain].map((d) => d.dropId));
  assert.deepEqual(loot.crowdOut!(room, 6), []);
  assert.deepEqual(loot.crowdOut!(room, 4), plain.slice(0, 2).map((d) => d.dropId));
  assert.deepEqual(loot.crowdOut!(room, 0).length, 4);
  assert.deepEqual(new Set(loot.listDrops().map((d) => d.dropId)), new Set([...kept, other].map((d) => d.dropId)), "another room's items stay");
});

test("a room clears its own items; a closed room's leftovers go a minute later", () => {
  const loot = createLootService(ledger);
  const [mine, theirs] = put(loot, [{ itemTypeId: common, qty: 1 }, { itemTypeId: common, qty: 1 }]);
  assert.deepEqual(loot.expire(DROP_LIFETIME_MS, new Set([mine!.dropId])), [mine!.dropId]);
  assert.deepEqual(loot.expire(DROP_LIFETIME_MS + 59_999, new Set()), []);
  assert.deepEqual(loot.expire(DROP_LIFETIME_MS + 60_000, new Set()), [theirs!.dropId]);
});
