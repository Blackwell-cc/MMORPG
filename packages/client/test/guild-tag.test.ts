// (G11.85 G11.86) บรรทัด [ชื่อกิลด์] เหนือชื่อ: ตัวบางโหลดจริง ไม่มีกิลด์ป้ายเท่าเดิม ชื่อยาวสุด มือถือ ยืนชิดกันไม่ทับ
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { GUILD_TAG, PLATE_HEIGHT, guildTagText, plateHeight } from "../src/logic/guild-tag.ts";
import { stackPlates, type Plate } from "../src/logic/nameplates.ts";
import { plateShrink } from "../src/logic/camera-zoom.ts";
import { textWidth } from "./font-width.ts";

const read = (p: string): string => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const world = read("../src/art/world/world.ts");
const assets = read("../src/art/hud/assets.ts");
const scene = read("../src/scenes/FieldScene.ts");
const LIGHT = "Prompt-Light.ttf";

/** กว้างป้าย (หน่วยป้าย) สูตรเดียวกับ plateWidth ใน world.ts */
const width = (name: string, guild: string): number =>
  Math.max(103, Math.max(textWidth(`Lv. 50  ${name}`, 18, "Prompt-SemiBold.ttf"), guild ? textWidth(guildTagText(guild), GUILD_TAG.size, LIGHT) : 0) + 10);

test("G11.85 the guild line uses a real light font file: weight 300, declared and loaded, not a bolder stand-in", () => {
  const file = new URL(`../public/art/v62/fonts/${LIGHT}`, import.meta.url);
  assert.ok(existsSync(file));
  const b = readFileSync(file);
  const tables = Array.from({ length: b.readUInt16BE(4) }, (_, i) => 12 + i * 16);
  const os2 = tables.find((o) => b.toString("latin1", o, o + 4) === "OS/2")!;
  assert.equal(b.readUInt16BE(b.readUInt32BE(os2 + 8) + 4), 300);
  assert.equal(GUILD_TAG.weight, 300);
  assert.match(assets, /const FONT_LIGHT = `\$\{BASE\}fonts\/Prompt-Light\.ttf`;/);
  assert.match(assets, /@font-face\{font-family:Prompt;font-weight:300;[^}]*url\(\$\{FONT_LIGHT\}\)/);
  assert.match(assets, /document\.fonts\.load\("300 16px Prompt"/, "canvas ไม่สั่งโหลดฟอนต์เอง");
  // อักษรไทย อังกฤษ และวงเล็บมีในไฟล์นี้จริง (ไม่ตกไปใช้ฟอนต์อื่น)
  for (const ch of "[]กฮะำเแไใAz09-_. ") assert.ok(textWidth(ch, 16, LIGHT) > 0, ch);
});

test("G11.85 no guild: same text, same height, nothing extra drawn", () => {
  assert.equal(guildTagText(""), "");
  assert.equal(plateHeight(""), PLATE_HEIGHT);
  assert.equal(PLATE_HEIGHT, 38);
  assert.match(world, /if \(p\.guild\) v34Text\(ctx, guildTagText\(p\.guild\), x, y - \(160 \+ GUILD_TAG\.rise\) \* k, GUILD_TAG\.size \* k, GUILD_TAG\.stroke \* k, GUILD_TAG\.colour, GUILD_TAG\.weight\);/);
  assert.match(world, /const guild = p\.guild \? this\.labelWidths\.width\([^\n]*\) : 0;/);
  // ความสูงเดิม 38 ไม่เหลือที่ไหนใน world.ts: คำว่าหลบ การหลบกัน ข้อความแชต ป้ายมอน และเลขดาเมจใช้ความสูงเดียวกัน
  assert.doesNotMatch(world, /38 \* k|\(38 \+/);
  assert.equal((world.match(/plateHeight\(p\.guild\)/g) ?? []).length, 8);
});

test("G11.85 both lines come from the server for me and for others; smaller, lighter and a little darker than the name", () => {
  assert.match(scene, /r\.sprite\.setGuild\?\.\(p\.guild \?\? ""\);/);
  assert.match(scene, /s\.setGuild\?\.\(mine\.guild \?\? ""\);/);
  assert.equal(guildTagText("Leafbound"), "[Leafbound]");
  assert.ok(GUILD_TAG.size < 18 && GUILD_TAG.size >= 15 && GUILD_TAG.stroke < 5);
});

test("G11.86 the longest names fit a phone, and people standing together never cover each other", () => {
  // 16 ตัวกว้างสุด: อังกฤษ W และไทย ฌ
  for (const wide of ["W".repeat(16), "ฌ".repeat(16)]) {
    // บรรทัดกิลด์ยาวสุดแคบกว่าบรรทัดชื่อยาวสุดที่มีอยู่แล้ว (ป้ายไม่กว้างขึ้น) และไม่เกินจอมือถือ 393
    const line = textWidth(guildTagText(wide), GUILD_TAG.size, LIGHT);
    assert.ok(line < 300, `${wide}: ${line}`);
    assert.equal(width(wide, wide), width(wide, ""), wide);
    // ชื่อสั้น กิลด์ยาว: กรอบกว้างตามกิลด์ ป้ายข้าง ๆ จึงหลบพ้น
    assert.ok(width("CC", wide) > width("CC", ""), wide);
  }
  // มือถือซูมออก ป้ายย่อทั้งใบ บรรทัดกิลด์ยังไม่เล็กกว่า 10 พิกเซล
  for (const zoom of [0.5, 0.62, 0.805, 1, 1.5]) assert.ok(GUILD_TAG.size * plateShrink(zoom) >= 10, `${zoom}: ${GUILD_TAG.size * plateShrink(zoom)}`);

  const guilds = ["ฌ".repeat(16), "", "Leafbound", "กุญแจดำ", "", "W".repeat(16)];
  const plates: Plate[] = guilds.map((guild, i) => {
    const y = 500 + (i % 3) * 9, height = plateHeight(guild) + (i === 0 ? 8 : 0);
    return { id: String(i), x: 300 + i * 14, top: y - 132 - plateHeight(guild), width: width("ผู้กล้า", guild), height, depth: y, self: i === 0 };
  });
  const lifts = stackPlates(plates, 2);
  assert.equal(lifts.get("0"), 0, "ตัวเราอยู่ที่เดิม");
  const boxes = plates.map((p) => ({ l: p.x - p.width / 2, r: p.x + p.width / 2, t: p.top - lifts.get(p.id)!, b: p.top - lifts.get(p.id)! + p.height }));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b, j) =>
    assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `ป้าย ${i} ทับ ${i + 1 + j}`)));
});
