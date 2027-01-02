// (G15.70) ค่าที่ผู้เล่นตั้งต้องอยู่ในรายชื่อเดียว (shared/player-settings.ts) · เพิ่มค่าใหม่แล้วลืมลงรายชื่อ = เทสต์นี้ตก
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { AUTO_FLAGS, cleanAuto, cleanSettings, DISPLAY_KEYS, PLAYER_SETTINGS, SETTING_BYTES, SETTING_NAMES, SOUND_DEFAULTS } from "@upclass/shared/player-settings.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/index.ts";
import { AUTO_DEFAULT, autoSaved } from "../src/logic/auto-hunt.ts";
import { autoKey } from "../src/logic/auto-save.ts";
import { DEVICE_KEYS, SETTING_KEYS } from "../src/logic/player-storage.ts";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts") && !f.startsWith("fake")).map((f) => ({ name: relative(SRC, join(SRC, f)).split(sep).join("/"), text: readFileSync(join(SRC, f), "utf8") }));
const HOW = "ค่าที่ผู้เล่นตั้งเอง: เพิ่มใน PLAYER_SETTINGS (shared/player-settings.ts) และ SETTING_KEYS แล้วใช้ playerStorage · ค่าของเครื่อง: เพิ่มใน DEVICE_KEYS (logic/player-storage.ts)";

test("every stored key is either a listed player setting or a listed device value", () => {
  const known = [...Object.values(SETTING_KEYS), ...Object.keys(DEVICE_KEYS)];
  for (const { name, text } of files) {
    for (const [, key] of text.matchAll(/["'`](upclass\.[A-Za-z0-9._-]*)/g)) {
      if (key === "upclass.steadyCanvas") continue; // Symbol ไม่ใช่ที่เก็บ
      assert.ok(known.some((k) => key!.startsWith(k)), `${name} เก็บ ${key} แต่ไม่อยู่ในรายชื่อ · ${HOW}`);
    }
  }
});

test("only device values touch localStorage directly", () => {
  const direct = ["logic/player-storage.ts", "logic/boot-start.ts", "logic/hotbar-items.ts", "logic/language.ts", "logic/invite-code.ts", "logic/last-visit.ts", "logic/update-notice.ts",
    "net/endpoint.ts", "ui/account-page.ts", "ui/party-ui.ts", "ui/touch-hud-bar.ts"];
  const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.deepEqual(files.filter((f) => /localStorage/.test(code(f.text)) && !direct.includes(f.name)).map((f) => f.name), [], HOW);
});

test("the settings window only changes listed settings", () => {
  const window = files.find((f) => f.name === "ui/hud-windows.ts")!.text;
  // ตัวรับค่าของหน้าตั้งค่า: เสียง (store) การแสดงผล (display) ขนาด HUD (set) · ตัวรับใหม่ต้องมาเพิ่มที่นี่และในรายชื่อ
  const body = window.slice(window.indexOf("export class SettingsWindow"));
  const args = body.slice(body.indexOf("constructor("), body.indexOf(") {\n") < 0 ? body.indexOf(") {\r\n") : body.indexOf(") {\n"));
  assert.deepEqual([...args.matchAll(/private readonly (\w+)/g)].map((m) => m[1]), ["get", "set", "store", "preview", "display"], HOW);
  const switches = [...window.slice(window.indexOf("const SWITCHES"), window.indexOf("const BAR_KEYS_TEXT")).matchAll(/key: "(\w+)"/g)].map((m) => m[1]!);
  assert.deepEqual(switches.sort(), [...DISPLAY_KEYS].sort());
});

test("every AUTO choice of the game is kept by the list", () => {
  const saved = { ...autoSaved(AUTO_DEFAULT), targets: { "meadow-01": ["slime.leaf"] }, off: { "meadow-01": [] } };
  assert.deepEqual(cleanAuto(saved), saved, "ช่องใหม่ของ AUTO ต้องเพิ่มใน cleanAuto หรือ AUTO_FLAGS");
  assert.deepEqual(Object.keys(AUTO_DEFAULT).filter((k) => typeof AUTO_DEFAULT[k as keyof typeof AUTO_DEFAULT] === "boolean").sort(), [...AUTO_FLAGS].sort());
  assert.equal(autoKey("main"), SETTING_KEYS.auto + "main");
  assert.deepEqual(Object.keys(SETTING_KEYS).sort(), [...SETTING_NAMES].sort());
});

test("unknown names, wrong shapes and out-of-range values are dropped or pulled in", () => {
  assert.deepEqual(cleanSettings({ coins: 999, __proto__: { sound: { on: false } }, sound: "loud", display: [], hudPc: "90", auto: 3 }), {});
  assert.deepEqual(cleanSettings({ sound: { on: false, master: 500, combat: "x", extra: 1 }, hudTouch: 5, sellRule: { categories: ["gear", "all"], keep: -4 } }), {
    sound: { ...SOUND_DEFAULTS, on: false, master: 100 }, hudTouch: 50, sellRule: { categories: ["gear"], keep: 0 },
  });
  assert.deepEqual(cleanAuto({ hp: 52, mp: 40, radius: 900, hold: "yes", loot: false, skills: ["warrior.bash", "<b>", 4], targets: { "meadow-01": ["slime.leaf", {}], "bad key!": [] } }),
    { mp: 40, loot: false, skills: ["warrior.bash"], targets: { "meadow-01": ["slime.leaf"] } });
});

test("a player who picked monsters on every map still fits, and the newest maps are kept", () => {
  const kinds = Object.keys(MONSTER_TYPES), targets: Record<string, string[]> = {}, off: Record<string, string[]> = {};
  kinds.forEach((id, i) => { const map = "map-" + (i % 22); (targets[map] ??= []).push(id); (off[map] ??= []).push(id); });
  const out = cleanAuto({ ...autoSaved(AUTO_DEFAULT), targets, off })!;
  assert.ok(JSON.stringify(out).length <= SETTING_BYTES);
  assert.deepEqual(out.skills, AUTO_DEFAULT.skills);
  const kept = Object.keys(out.off!);
  assert.ok(kept.length >= 8, String(kept.length));
  assert.equal(kept.at(-1), Object.keys(off).at(-1));
  assert.deepEqual(PLAYER_SETTINGS.auto.clean(out), out, "clean twice = the same");
});
