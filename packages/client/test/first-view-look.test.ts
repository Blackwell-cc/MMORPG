// (G9.80 ต่อ 2 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพหน้าสร้างตัวละครและชิ้นส่วนตัว ~2.6 MB บนจอโหลดแรก
// วัด b5e22bd2 ที่ 1.6 Mbps ยืนยันชื่อทันที: ผม 9 ทรง หน้า พื้นหลังหมู่บ้าน ยังโหลดต่อระหว่างจอโหลด · แผ่นหมวก 1.5 MB โหลดพร้อมหัวแรก
// และหัวทุกหัวรอแผ่นนี้ · ตัวเราไม่ได้นับเป็นของในจอ (จอเปิดได้ทั้งที่ตัวเรายังไม่ครบ)
// กติกา: ของที่ตัวเราบนจอแรกใช้ = ของในจอ · ที่เหลือ (ผมทรงอื่น หมวก ภาพหน้าสร้างตัวละคร) เริ่มหลังภาพในจอครบ
// ใครในจอใช้ภาพนั้น = เริ่มทันที · หน้าสร้างตัวละครเองเร็วเท่าเดิม (ยกเลิกเฉพาะหลังยืนยันชื่อ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dropPictures, keptAfterName } from "../src/ui/creator-drop.ts";
import { CharacterLook, lookItems, type CharacterHead } from "../src/art/world/character-look.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

class Pending {
  removed = false;
  constructor(readonly url: string) {}
  removeAttribute(name: string) {
    if (name === "src") this.removed = true;
  }
}

test("G9.80 cont. 2 confirming the name drops the creator's unfinished pictures the player's own character does not use", () => {
  const own = ["/assets/M03-crown-a.png", "/assets/M03-front-b.png", "/assets/M03-back-c.png", "/assets/M-face-d.png"];
  const others = ["/assets/M01-crown-e.png", "/assets/M07-back-f.png", "/art/outfit03/oakBand.png", "/assets/village-clean-g.webp", "/art/loading/novice-creator-static-body.webp"];
  const body = ["/art/novice-b-items/torso.png", "/art/novice-b-items/bootFar.png", "/art/v99g/rig.png"];
  const loads = new Map([...own, ...others, ...body].map((url) => [new Pending(url), url] as const));
  const all = [...loads.keys()];
  const dropped = dropPictures(loads, keptAfterName(own));
  assert.deepEqual(dropped.sort(), [...others].sort());
  assert.deepEqual(all.filter((p) => p.removed).map((p) => p.url).sort(), [...others].sort(), "เอา src ออก = เลิกขอไฟล์");
  assert.deepEqual([...loads.values()].sort(), [...own, ...body].sort(), "หัวของเรา ชุด Novice โครงตัว โหลดต่อ");
  assert.deepEqual(dropPictures(loads, keptAfterName(own)), [], "ไม่ยกเลิกซ้ำ");
});

test("G9.80 cont. 2 the creator itself loads as before; only the name being confirmed drops pictures, and opening it again reloads", () => {
  const art = src("ui/creator-art.ts");
  const panel = src("ui/creator-panel.ts");
  const screen = src("ui/name-screen.ts");
  // หน้าสร้างตัวละครขอทุกทรงเหมือนเดิม (sheet ไม่มีทรง) · หัวในเกม (sheet มีทรง) ไม่อยู่ในรายการที่ยกเลิกได้
  assert.match(art, /await image\(url, !style\)/);
  assert.match(art, /export const armor = \(\) => image\(body, true\);/);
  assert.match(panel, /start\(\) \{\s*if \(this\.started\) return;\s*this\.started = true;[\s\S]*?void creatorPicture\(village\)[\s\S]*?void this\.load\(\);\s*\}/);
  assert.match(panel, /stop\(\) \{[\s\S]*?dropCreatorPictures\(keptAfterName\(lookUrls\(this\.female, this\.selection\.style\)\)\);[\s\S]*?this\.started = false;/);
  assert.match(screen, /this\.el\.hidden = true;\s*\/\/[^\n]*\n\s*this\.creator\.stop\(\);/);
});

test("G9.80 cont. 3 the stone plinth (187 kB) loads through the creator's own list, so confirming the name drops it like the other creator pictures", () => {
  const plinth = "/art/loading/novice-stone-plinth-v2.webp";
  assert.equal(keptAfterName(["/assets/M-face-d.png"])(plinth), false, "ยืนยันชื่อ = ยกเลิกแท่นหิน");
  const loads = new Map([[new Pending(plinth), plinth] as const]);
  assert.deepEqual(dropPictures(loads, keptAfterName([])), [plinth]);
  const panel = src("ui/creator-panel.ts");
  assert.match(panel, /const PLINTH = `\$\{import\.meta\.env\?\.BASE_URL \?\? "\/"\}art\/loading\/novice-stone-plinth-v2\.webp`;/);
  const start = panel.slice(panel.indexOf("  start() {"), panel.indexOf("  stop() {"));
  assert.ok(start.includes("void creatorPicture(PLINTH).then(() => {"), "void creatorPicture(PLINTH).then(() => {");
  assert.ok(start.includes("this.find(\".nm-plinth\").style.backgroundImage = 'url(\"' + PLINTH + '\")';"), "this.find(\".nm-plinth\").style.backgroundImage = 'url(\"' + PL");
  assert.doesNotMatch(src("ui/creator-style.css"), /stone-plinth/, "CSS ไม่ขอไฟล์เอง (CSS ยกเลิกไม่ได้)");
});

const head = (sheet?: () => boolean): CharacterHead => ({ key: "M03:2:0", back() {}, front() {}, ...(sheet ? { hatSheet: sheet } : {}) });

test("G9.80 cont. 2 the player's own character counts as in view: head, the hat sheet only under a training cap, worn pieces, the Novice outfit", () => {
  const look = new CharacterLook();
  assert.deepEqual(lookItems(look, false, true, true), { done: 4, total: 4 }, "ไม่มีหน้าตา (ตัวเก่า) = ไม่มีหัวให้รอ");
  let sheetDone = false;
  let asked = 0;
  const ready = { loading: false, head: head(() => (asked++, sheetDone)) };
  assert.deepEqual(lookItems(ready, false, true, true), { done: 4, total: 4 });
  assert.equal(asked, 0, "ไม่สวมหมวกฝึก: ไม่แตะแผ่นหมวก (รอหลังจอแรก)");
  assert.deepEqual(lookItems(ready, true, true, true), { done: 3, total: 4 }, "สวมหมวกฝึก: แผ่นหมวกเป็นของในจอ");
  assert.equal(asked, 1, "ถามแล้วแผ่นหมวกเริ่มโหลด");
  sheetDone = true;
  assert.deepEqual(lookItems(ready, true, true, true), { done: 4, total: 4 });
  assert.deepEqual(lookItems({ loading: true, head: undefined }, true, false, false), { done: 0, total: 4 });
  assert.deepEqual(lookItems({ loading: false, head: undefined }, true, true, true), { done: 4, total: 4 }, "หัวโหลดพลาด: ไม่ขังจอแรก");
});

test("G9.80 cont. 2 a head that cannot load stops counting as loading, so it does not hold the first screen", async () => {
  const look = new CharacterLook();
  look.set("M03:2:0");
  assert.equal(look.loading, true, "กำลังโหลดหัว = ยังไม่ครบ");
  // ใน node โหลดภาพไม่ได้ (เหมือนไฟล์เสีย): รอลองใหม่ ไม่นับว่ากำลังโหลด
  for (let i = 0; i < 100 && look.loading; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(look.loading, false);
  look.set(undefined);
  assert.equal(look.loading, false);
});

test("G9.80 cont. 2 the 1.5 MB hat sheet no longer loads with the first head: someone wearing such a hat starts it, otherwise it waits for the first view", () => {
  const hw = src("art/world/headwear.ts");
  assert.doesNotMatch(hw, /\nimage\.src = url;/, "ไม่เริ่มตอนโหลดโมดูล");
  assert.doesNotMatch(hw, /await ready/, "หัวไม่รอแผ่นหมวก");
  assert.match(hw, /function startSheet\(\)[^{]*\{\s*if \(started\) return undefined;\s*started = true;\s*image\.src = url;/);
  // (G9.100) ไม่มีใครในแมพสวม = โหลดหลังจอโหลดปิด (เดิมรอภาพในจอแรกแล้วจอโหลดนับ) · มีคนสวม = world.ts hatSheetItems (town-entry-smaller.test.ts)
  assert.match(hw, /\nafterCover\(startSheet\);/);
  // สวมหมวกจากแผ่นนี้ระหว่างรอ = เริ่มทันที ใช้หัวไม่สวมหมวกแทน (ไม่อบภาพครึ่งแผ่นลงแคช)
  assert.match(hw, /if \(item && !sheetReady\) \{\s*if \(sheetDone\) return fit\("bare"\);\s*wantSheet\(\);\s*return \(standIn \?\?= \{ \.\.\.fit\("bare"\), waiting: true \}\);/);
  assert.match(src("scenes/FieldScene.ts"), /holdBoardPicture\(!picturesFree && !this\.restOpen\);/);
});
