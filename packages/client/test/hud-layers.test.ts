// (G11.105 G4.55 · owner's play test 31 Dec 2026) What is always on the screen stays under every window the player
// opens, and the numbers in the character window stay on the screen while the mouse points at a button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setText } from "../src/ui/set-text.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const zOf = (file: string, selector: string): number => {
  const line = src(file).split("\n").find((l) => l.startsWith(`${selector}{`) && l.includes("z-index:"));
  assert.ok(line, `${file} ${selector}`);
  return Number(/z-index:\s*(-?\d+)/.exec(line)![1]);
};
const WINDOWS: [string, string][] = [
  ["ui/shop-d2.ts", ".d2"],
  ["ui/storage-window.ts", ".sta-win"],
  ["ui/party-ui.ts", ".pty-win"],
  ["ui/social-ui.ts", ".frd-panel"],
  ["ui/town-panels.ts", ".tdlg"],
  ["ui/town-panels.ts", ".tboard"],
  ["ui/world-map.ts", ".wmap"],
];

test("G11.105 the party box and the follow strip lie on the main screen, under every window", () => {
  const hud = zOf("art/hud/assets.ts", ".ahud"), touch = zOf("ui/touch-controls.ts", ".tctl");
  for (const box of [".pty-hud", ".pty-follow"]) {
    const z = zOf("ui/party-ui.ts", box);
    assert.ok(z > hud && z > touch, `${box} can still be pressed (z ${z})`);
    for (const [file, win] of WINDOWS) assert.ok(z < zOf(file, win), `${box} under ${win}`);
  }
});

test("G4.55 a text is written only when it changes", () => {
  let writes = 0, value: string | null = "เหลือ 6";
  const el = { get textContent() { return value; }, set textContent(v: string | null) { writes++; value = v; } };
  setText(el, "เหลือ 6");
  assert.equal(writes, 0);
  setText(el, "เหลือ 5");
  assert.deepEqual([writes, value], [1, "เหลือ 5"]);
});

test("G4.55 pointing at a status button neither rewrites the numbers nor starts a paint layer over them", () => {
  const bag = src("ui/bag-v88.ts"), from = bag.indexOf("  private renderStats(): void {"), to = bag.indexOf("\n  }\n", from);
  assert.ok(from > 0 && to > from);
  assert.doesNotMatch(bag.slice(from, to), /\.textContent = /);
  const hover = bag.split("\n").filter((l) => l.includes(".v88-stat-btn") && l.includes(":hover"));
  assert.ok(hover.length > 0);
  for (const line of hover) assert.doesNotMatch(line, /filter|opacity|will-change/);
  const preview = bag.split("\n").filter((l) => l.startsWith(".v88-gain.preview{"));
  assert.equal(preview.length, 1);
  assert.doesNotMatch(preview[0]!, /filter|opacity|will-change/, "the +1 shown while pointing");
});
