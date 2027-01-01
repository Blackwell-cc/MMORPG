// (G4.55) Numbers vanished from the character window while pointing at a + button. The cause was a drop-shadow on the whole
// window: Chrome paints only a part of such a window again and left out the texts beside it (measured 31 Dec 2026: 9 of 13
// steps lost texts, 0 of 13 with the same shadow on the board picture). So a window never carries a filter itself.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ui = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), "utf8").replace(/\r/g, "");
/** Declarations of every rule whose selector list has exactly this selector. */
const rules = (css: string, selector: string): string[] =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}\n]+)\{([^{}]*(?:\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*)\}/g)]
    .filter((m) => m[1]!.split(",").some((s) => s.trim() === selector))
    .map((m) => m[2]!);

const WINDOWS: readonly [file: string, window: string, shadowOn: string][] = [
  ["shop-d2.ts", ".d2-panel", ".d2-panel::before"],
  ["bag-v88.ts", ".v88-pop", ".v88-pop::before"],
  ["world-map.ts", ".wmap-frame", ".wmap-frame::before"],
  ["town-panels.ts", ".tdlg", ".tdlg::before"],
  ["town-panels.ts", ".tboard-frame", ".tboard-frame.v71-skin::before"],
  ["storage-window.ts", ".sta-panel", ".sta-panel::before"],
  ["class-choice.ts", ".ccw-panel", ".ccw-panel::before"],
  ["skill-window.ts", ".skw .skw-frame", "box-shadow"],
  ["auto-window.css", ".auto-window", "box-shadow"],
  ["archer-ii.css", ".arc-ii", "box-shadow"],
];
for (const [file, window, shadowOn] of WINDOWS)
  test(`G4.55: ${window} does not wear its shadow as a filter`, () => {
    const css = ui(file), own = rules(css, window);
    assert.ok(own.length, "the rule was found");
    for (const r of own) assert.doesNotMatch(r, /(?:^|[;\s])(?:filter|opacity|will-change)\s*:/);
    // A frame without a board picture uses box-shadow, which is no filter.
    if (shadowOn === "box-shadow") assert.ok(own.some((r) => /box-shadow\s*:/.test(r)), "box-shadow");
    else assert.ok(rules(css, shadowOn).some((r) => /filter\s*:\s*drop-shadow/.test(r)), "same shadow on the board");
  });
