import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { marketBlock } from "../src/logic/market-access.ts";
import { UPDATE_NEWS } from "@upclass/shared/update-news.ts";

test("market access: proximity for every mutation, Lv 30 only for selling", () => {
  const remote = { near: false, inTown: false, level: 30 };
  for (const action of ["buy", "sell", "cancel"] as const) assert.ok(marketBlock(remote, action));
  const near = { near: true, inTown: true, level: 25 };
  assert.equal(marketBlock(near, "buy"), undefined);
  assert.equal(marketBlock(near, "cancel"), undefined);
  assert.match(marketBlock(near, "sell")!, /Lv\. 30/);
  assert.equal(marketBlock({ ...near, level: 30 }, "sell"), undefined);
});

test("market patch note shows the actual pavilion image", () => {
  const note = UPDATE_NEWS.find(n => n.id === "2027-01-02-world-market-plaza")!;
  assert.ok(note.image && existsSync(new URL(`../public/${note.image}`, import.meta.url)));
  assert.ok(note.items.some(item => item.includes("ได้ตามปกติทุกที่")));
});
