// (G15.74 G15.75) หน้าสกิลบนมือถือ: ปุ่มสกิลในเมนูไปทางเดียวกันทุกอาชีพ และรายละเอียดเรียงแบบจอสัมผัส
// วัดจริงทุกสกิลทุกอาชีพใน Chrome: tools/e2e/phone-skill-page.mts
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const css = read("src/ui/mobile.css");
const rule = (selector: string) => css.split("\n").find((l) => l.startsWith(`${selector}{`))?.slice(selector.length) ?? "";

test("G15.74 no class page takes the skills button of the menu for itself: the HUD closes the phone menu first", () => {
  const pages = ["playtest", "src/ui", "src/scenes"].flatMap((d) => readdirSync(new URL(`../${d}/`, import.meta.url)).filter((f) => f.endsWith(".ts")).map((f) => `${d}/${f}`));
  assert.ok(pages.includes("playtest/cleric-light.ts"));
  assert.deepEqual(pages.filter((p) => /closest[^\n]*data-menu="?skills/.test(read(p))), []);
  const press = /private pressMenu\(i: number\): void \{([^]*?)\n {2}\}\n/.exec(read("src/art/hud/art-hud.ts"))![1]!;
  assert.ok(press.indexOf("touchBar?.setOpen(false)") < press.indexOf("switch (m.action)"));
  assert.match(press, /if \(this\.sceneBoard\) \{[^}]*menuHandler\?\.\("mage-skills"\)/);
  assert.match(read("src/scenes/FieldScene.ts"), /private toggleMage541\(\): void \{[^}]*jobId === "cleric"\) return void this\.events\.emit\("cleric:skills"\)/);
  assert.match(read("playtest/cleric-light.ts"), /s\.events\.on\("cleric:skills", show\)/);
});

test("G15.75 desktop offsets of a class page do not move the phone details, and short screens show the level numbers first", () => {
  assert.match(rule(".touch-ui .skw-detail>.skw-tag:not(#x)"), /left:auto!important/);
  assert.match(rule(".touch-ui .skw-detail>:is(.skw-info,.skw-levels):not(#x)"), /margin:0!important/);
  const order = (selector: string) => Number(/order:(\d+)/.exec(rule(selector))?.[1]);
  assert.match(rule(".tp-short .skw-detail>.skw-levels"), /display:contents/);
  const numbers = order(".tp-short .skw-levels>:nth-child(-n+2)"), info = order(".touch-ui .skw-detail>.skw-info"), rest = order(".tp-short .skw-levels>*");
  assert.ok(order(".touch-ui .skw-detail>.skw-status") < numbers && numbers < info && info < rest, `${numbers} ${info} ${rest}`);
  // สองชิ้นแรกของทุกหน้า = หัวข้อ แล้วตัวเลข
  for (const p of ["playtest/cleric-board.ts", "src/scenes/mage-541-picker.ts", "src/ui/archer-skill-board.ts", "src/ui/assassin-skill-board.ts", "src/ui/skill-window.ts"])
    assert.match(read(p), /"skw-level-head"[^]{0,900}?"(skw-values|mage-compare)"/, p);
});
