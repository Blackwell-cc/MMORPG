// (G9.87 แชมป์ · เจ้าของสั่ง 24 ธ.ค. 2026) จอโหลดรอภาพหน้าต่างและของที่เหลือของแมพก่อนให้เข้า · เน็ตช้าไม่ถูกขัง
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { coverProgress, REST_QUIET_MS, restShare, RestWait } from "../src/logic/entry-rest.ts";
import { MapCoverGate, MAP_COVER_MIN_MS, MAP_COVER_PAINT_MS, mapCoverLimit } from "../src/logic/map-loading.ts";
import { EntryPictures, questMonsterSheetUrl, talkPictureUrls } from "../src/art/ui/entry-pictures.ts";
import { STORY_PORTRAITS } from "../src/logic/quest-dialogue.ts";

const PUBLIC = fileURLToPath(new URL("../public", import.meta.url));

test("G9.87 the share counts every group's pieces; nothing left = ready", () => {
  assert.equal(restShare(), 1);
  assert.equal(restShare(undefined, { done: 0, total: 0 }), 1);
  assert.equal(restShare({ done: 1, total: 2 }, undefined, { done: 2, total: 2 }), 0.75);
  assert.equal(restShare({ done: 5, total: 2 }), 1, "never above 1");
});

test("G9.87 the percentage leaves room for the rest: never 99% and stuck, never backwards, unchanged without a rest", () => {
  assert.equal(coverProgress(0.5, undefined), 0.5);
  let last = -1;
  for (const [view, rest] of [[0, 0], [0.5, 0], [0.99, 0], [1, 0], [1, 0.4], [1, 1]] as const) {
    const p = coverProgress(view, rest);
    assert.ok(p >= last, `${view}/${rest}`);
    last = p;
  }
  assert.equal(last, 1);
  assert.ok(coverProgress(1, 0) <= 0.75, "view ready alone is not nearly done");
});

test("G9.87 + G9.95 the wait ends when everything is in, after 8 s with nothing new, or at the screen's own limit; never starts again", () => {
  const full = new RestWait();
  assert.equal(full.holds(0, 0.5), true);
  assert.equal(full.holds(100, 1), false);
  assert.equal(full.holds(200, 0.2), false, "released once = released");

  // (G9.95) a slow line that keeps bringing bytes is waited for (the old 20 s cut let the player in with 1.3 MB of the meadow still coming)
  const slow = new RestWait();
  let t = 0;
  for (; t <= 40_000; t += 1000) assert.equal(slow.holds(t, t / 1e6, 55_000), true, `still arriving at ${t}`);
  assert.equal(slow.holds(41_000, 1, 55_000), false, "everything in");
  const slower = new RestWait();
  for (t = 0; t < 55_000; t += 1000) assert.equal(slower.holds(t, t / 1e6, 55_000), true, `still arriving at ${t}`);
  assert.equal(slower.holds(55_000, 0.9, 55_000), false, "the screen's own limit still opens it");

  const stuck = new RestWait();
  assert.equal(stuck.holds(0, 0.6), true);
  assert.equal(stuck.holds(REST_QUIET_MS - 1, 0.6), true);
  assert.equal(stuck.holds(REST_QUIET_MS, 0.6), false);

  const capped = new RestWait();
  assert.equal(capped.holds(0, 0.1, 3000), true);
  assert.equal(capped.holds(3000, 0.2, 3000), false);
});

test("G9.87 map change: view in view first, then the rest, then it opens; a slow rest never passes the 55 s limit", () => {
  const gate = new MapCoverGate(0);
  const base = { joined: true, joinedAt: 0, failures: 0, maxMs: mapCoverLimit("meadow-01") };
  assert.equal(gate.step(1000, { ...base, coverage: 0.5, rest: 0 }).open, undefined);
  const held = gate.step(2000, { ...base, coverage: 1, rest: 0.2 });
  assert.equal(held.open, undefined);
  assert.ok(held.percent > gate.step(2001, { ...base, coverage: 1, rest: 0 }).percent - 20 && held.percent < 99);
  assert.equal(gate.step(2000 + MAP_COVER_PAINT_MS + 500, { ...base, coverage: 1, rest: 0.9 }).open, undefined, "painted, still waiting for the rest");
  assert.equal(gate.step(4000, { ...base, coverage: 1, rest: 1 }).open, "full");

  const late = new MapCoverGate(0);
  late.step(50_000, { ...base, coverage: 1, rest: 0.1 });
  assert.equal(late.step(54_900, { ...base, coverage: 1, rest: 0.2 }).open, undefined);
  assert.equal(late.step(55_000, { ...base, coverage: 1, rest: 0.3 }).open, "full");

  // Everything already here (coming back to a map): no longer than before.
  const back = new MapCoverGate(0);
  back.step(MAP_COVER_MIN_MS - MAP_COVER_PAINT_MS, { ...base, coverage: 1, rest: 1 });
  assert.equal(back.step(MAP_COVER_MIN_MS, { ...base, coverage: 1, rest: 1 }).open, "full");
});

test("G9.87 the list covers the talk window, the quest card and every speaker, and every file exists", () => {
  const urls = talkPictureUrls();
  assert.equal(new Set(urls).size, urls.length);
  for (const part of ["dialog.png", "next.png", "close.png", "ledger.png", "notice.png", "guild-crest.png"]) assert.ok(urls.some((u) => u.endsWith("/" + part)), part);
  assert.ok(STORY_PORTRAITS.includes("guild-clerk"));
  for (const s of STORY_PORTRAITS) assert.ok(urls.some((u) => u.endsWith(`portraits/${s}.webp`)), s);
  let bytes = 0;
  for (const url of [...urls, questMonsterSheetUrl()]) {
    const file = PUBLIC + url;
    if (!url.startsWith("/art/")) continue; // icons bundled by Vite
    assert.ok(existsSync(file), url);
    if (url !== questMonsterSheetUrl()) bytes += readFileSync(file).length;
  }
  assert.ok(bytes < 1_500_000, `starts together with the first view: ${bytes} bytes`);
});

test("G9.87 pictures: asked for once, ready only after decoding, a missing file does not hold the player", async () => {
  const made: { src: string; onload?: () => void; onerror?: () => void; decode: () => Promise<void> }[] = [];
  const pics = new EntryPictures(() => {
    const img = { src: "", decode: () => Promise.resolve() };
    made.push(img);
    return img as unknown as HTMLImageElement;
  });
  pics.start(["/a.png", "/b.png"]);
  pics.start(["/a.png"]);
  assert.deepEqual(made.map((m) => m.src), ["/a.png", "/b.png"]);
  assert.deepEqual(pics.items(), { done: 0, total: 2 });
  made[0]!.onload!();
  assert.equal(pics.items().done, 0, "loaded is not decoded yet");
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(pics.items().done, 1);
  made[1]!.onerror!();
  assert.deepEqual(pics.items(), { done: 2, total: 2 });
});
