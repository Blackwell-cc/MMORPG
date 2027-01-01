// (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) เข้าเมืองบนเน็ตช้า: เอาไบต์ที่ไม่มีใครเห็นออกจากจอโหลด
// วัด route5 ของ G ที่ 5 Mbit (จอปิด 89.8 วินาที): แผ่นหมวก 1.5 MB (ไม่มีใครสวม) ไอคอนผัง Warrior 13 ไฟล์ 0.46 MB (Novice มองไม่เห็นผังนี้)
// และภาพตัวฐาน 0.27 MB ที่หน้าสร้างตัวละครโหลดแล้วด้วยที่อยู่อื่น (v109-base.png = v62/warrior/idle.png ไบต์เดียวกัน)
// กติกาของหัวหน้า: คนสวมหมวกที่เดินเข้าจอไม่โผล่แบบไม่สวมนานกว่าเดิม · เป็น Warrior แล้วเปิดหน้าต่างสกิลไอคอนครบ · สองหน้าแสดงภาพตัวฐานเดียวกัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { hatSheetWatch } from "../src/logic/hat-sheet-need.ts";
import { lookBits, TRAINING_CAP } from "../src/logic/warrior-look.ts";
import { worldArtUrl } from "../src/art/world/assets.ts";
import { NOVICE_NODES } from "../src/logic/novice-tree.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url));

class FakeImage {
  static made: FakeImage[] = [];
  src = "";
  decoding = "";
  complete = false;
  isConnected = false;
  onload?: (() => void) | null;
  private readonly heard: (() => void)[] = [];
  constructor() {
    FakeImage.made.push(this);
  }
  decode() {
    return Promise.resolve();
  }
  getAttribute(name: string) {
    return name === "src" && this.src ? this.src : null;
  }
  removeAttribute(name: string) {
    if (name === "src") this.src = "";
  }
  addEventListener(type: string, fn: () => void) {
    if (type === "load") this.heard.push(fn);
  }
  getClientRects() {
    return this.isConnected ? [{}] : [];
  }
  /** ไบต์มาครบ */
  finish() {
    this.complete = true;
    for (const fn of this.heard.splice(0)) fn();
    this.onload?.();
  }
}

/** board-picture ใหม่ทุกครั้ง (สถานะอยู่ในโมดูล) บนหน้าเว็บปลอม */
async function fresh(name: string) {
  const g = globalThis as Record<string, unknown>;
  const prev = { document: g.document, Image: g.Image };
  g.document = {
    documentElement: { classList: { add() {}, remove() {} } },
    head: { append() {} },
    createElement: () => ({ id: "", textContent: "" }),
    addEventListener() {},
    querySelectorAll: () => [],
  };
  g.Image = FakeImage;
  FakeImage.made = [];
  const m = await import(`../src/art/ui/board-picture.ts?case=${name}`);
  return { m, restore: () => Object.assign(g, prev) };
}

const never = () => new Promise<void>(() => undefined);

test("G9.100 work after the cover: the cover does not count it or start it (even when its rush releases the window pictures); it starts once the cover is down", async () => {
  const { m, restore } = await fresh("after-cover");
  try {
    const left = () => {
      const p = m.pictureItems();
      return p.total - p.done;
    };
    m.setCoverUp(true);
    m.holdBoardPicture(true);
    let late = 0;
    let counted = 0;
    let land: () => void = () => undefined;
    const before = left();
    m.afterCover(() => {
      late++;
      return never(); // แผ่นหมวกที่ยังโหลดอยู่
    });
    assert.equal(left(), before, "รอหลังจอโหลด = จอโหลดไม่นับ");
    m.whenPicturesFree(() => {
      counted++;
      return new Promise<void>((r) => (land = r));
    });
    assert.equal(left(), before + 1, "ของที่รอภาพในจอแรก (whenPicturesFree) จอยังนับเหมือนเดิม");
    // ของในจอครบ: จอโหลดปล่อยภาพหน้าต่างทั้งหมด (G9.87) · ของหลังจอโหลดยังไม่เริ่ม
    m.setCoverRush(true);
    m.holdBoardPicture(false);
    assert.equal(counted, 1);
    assert.equal(late, 0, "จอโหลดขึ้นอยู่ = ยังไม่เริ่ม");
    assert.equal(m.afterCoverJobs(), 1);
    // ของที่จอนับมาครบ (งานที่นับ + กรอบกระดาน) แล้วจอปิด
    land();
    await new Promise((r) => setTimeout(r, 0));
    for (const img of FakeImage.made) img.finish();
    assert.equal(left(), 0, "ของที่จอโหลดนับครบ");
    assert.equal(late, 0, "ครบแล้วแต่จอยังไม่ปิด = ยังไม่เริ่ม");
    m.setCoverRush(false);
    m.setCoverUp(false);
    assert.equal(late, 1, "จอปิดแล้ว = เริ่ม");
    assert.equal(m.afterCoverJobs(), 0);
    // หลังจอปิด: อีกงานถือช่องที่สอง · ขอเพิ่ม = รอในคิว (ช่องเต็ม ไม่ใช่รอจอโหลด)
    m.whenPicturesFree(never);
    m.afterCover(() => {
      late++;
      return never();
    });
    assert.equal(late, 1);
    assert.equal(m.afterCoverJobs(), 1, "สองช่องไม่ว่าง: รอในคิว");
    // จอเปลี่ยนแมพขึ้น: งานหลังจอโหลดที่ยังไม่เริ่มกลับไปรอหลังจอโหลด ไม่ไปรอในของที่จอนับ
    m.setCoverUp(true);
    m.holdBoardPicture(true);
    m.setCoverRush(true);
    m.holdBoardPicture(false);
    assert.equal(late, 1, "จอเปลี่ยนแมพขึ้นอยู่ = ยังไม่เริ่ม");
    assert.equal(m.afterCoverJobs(), 1);
    assert.equal(left(), 0, "จอเปลี่ยนแมพไม่นับงานหลังจอโหลด");
    m.setCoverRush(false);
    m.setCoverUp(false);
    assert.equal(late, 2, "จอปิด: เริ่ม");
    assert.equal(m.afterCoverJobs(), 0);
  } finally {
    restore();
  }
});

test("G9.100 work after the cover waits for the released pictures too: cover down but map pictures not free yet = not started until the release", async () => {
  const { m, restore } = await fresh("after-cover-free");
  try {
    let late = 0;
    m.afterCover(() => {
      late++;
    });
    m.holdBoardPicture(true);
    m.setCoverUp(false);
    assert.equal(late, 0, "ไฟล์ในจอและรอบจอยังไม่ครบ (holdBoardPicture ยังรอ)");
    m.holdBoardPicture(false);
    assert.equal(late, 1);
  } finally {
    restore();
  }
});

test("G9.100 hat sheet in the cover: counted only when someone in the map wears the training cap (read from the room's gear bits, before that player's head is baked); started once; a failed load does not hold the cover", async () => {
  const capped = lookBits({ head: TRAINING_CAP });
  const bare = lookBits({});
  assert.notEqual(capped, bare);
  let starts = 0;
  let land: () => void = () => undefined;
  const watch = hatSheetWatch(() => {
    starts++;
    return new Promise<void>((r) => (land = r));
  });
  const bits = (b: number) => b;
  assert.deepEqual(watch([bare, bare], bits), { done: 0, total: 0 }, "ไม่มีใครสวม = ไม่มีชิ้น (โหลดหลังจอปิด)");
  assert.equal(starts, 0);
  assert.deepEqual(watch([bare, capped], bits), { done: 0, total: 1 }, "มีคนสวม = จอรอแผ่นนี้");
  await Promise.resolve();
  assert.equal(starts, 1, "เริ่มทันที");
  assert.deepEqual(watch([bare], bits), { done: 0, total: 1 }, "คนสวมออกจากแมพก่อนแผ่นมา: จอยังรอแผ่นที่เริ่มแล้ว");
  land();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(watch([capped], bits), { done: 1, total: 1 });
  assert.equal(starts, 1, "ไม่เริ่มซ้ำ");
  const failing = hatSheetWatch(() => Promise.reject(new Error("404")));
  assert.deepEqual(failing([capped], bits), { done: 0, total: 1 });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(failing([capped], bits), { done: 1, total: 1 }, "โหลดพลาด = จบ (หมวกใช้หัวไม่สวมแทนเหมือนเดิม)");
});

test("G9.100 hat sheet wiring: the sheet waits for the cover to close unless someone wears it; whoever wears it starts it at once; the world checks every frame and the cover counts it", () => {
  const hw = src("art/world/headwear.ts");
  assert.match(hw, /\nafterCover\(startSheet\);/, "ไม่มีใครสวม = หลังจอโหลดปิด");
  assert.doesNotMatch(hw, /whenPicturesFree\(startSheet\)/, "ไม่อยู่ในคิวที่จอโหลดนับแล้ว");
  assert.match(hw, /export function needSheet\(\): Promise<void> \{\s*wantSheet\(\);/, "คนในแมพสวม = เริ่มทันทีและไม่หยุดตอนจอเปลี่ยนแมพ");
  assert.match(hw, /if \(item && !sheetReady\) \{\s*if \(sheetDone\) return fit\("bare"\);\s*wantSheet\(\);/, "หัวที่สวมหมวกจากแผ่นนี้เริ่มเองเหมือนเดิม");
  assert.match(hw, /if \(!started \|\| sheetDone \|\| sheetWorn\) return;/, "มีคนสวม = จอเปลี่ยนแมพไม่หยุด");
  // หมวกฝึกของทุกอาชีพมาจากแผ่นนี้ (Warrior/Novice หมวกฝึก · Mage หมวกพ่อมด · Archer ฮู้ด) และบิตเดียวกันบอกว่าสวม
  assert.match(src("art/world/character-look.ts"), /const cover = (?:id==="fg-warrior-0"\?"hat\.fg":)?(?:id==="iq-warrior-0"\?"hat\.iq":)?id === TRAINING_CAP \? training :/);
  const world = src("art/world/world.ts");
  assert.match(world, /hatSheetWatch\(\(\) => import\("\.\/headwear\.ts"\)\.then\(\(m\) => m\.needSheet\(\)\)\)/);
  assert.match(world, /return this\.hatSheet\(this\.players\.values\(\), \(p\) => p\.rigBits\);/, "ทุกคนในแมพ (ห้องส่งผู้เล่นทั้งแมพ ไม่กรองตามระยะ)");
  assert.match(world, /for \(const p of this\.players\.values\(\)\) p\.tick\(now\);\s*this\.hatSheetItems\(\);/, "ทุกเฟรม: คนสวมที่เข้าแมพทีหลังเริ่มแผ่นตั้งแต่ข้อมูลมา");
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.firstUse\?\.setActive\(this\.restOpen\);\s*\/\/[^\n]*\n\s*setCoverUp\(coverUp\);/);
  assert.match(scene, /return restShare\([^;]*this\.world\.hatSheetItems\?\.\(\),[^;]*\);/, "จอโหลด (จอแรกและจอเปลี่ยนแมพ) นับแผ่นหมวกเมื่อมีคนสวม");
  // ห้องส่งผู้เล่นทั้งแมพและของที่สวมให้ทุกคน: กรองตามระยะมีแค่มอน (near-monsters) · ถ้าวันหนึ่งกรองผู้เล่น ต้องคิดกติกานี้ใหม่
  const state = readFileSync(new URL("../../server/src/rooms/state.ts", import.meta.url), "utf8");
  const players = state.split(/\r?\n/).filter((l) => /^\s*players: /.test(l));
  assert.ok(players.length >= 2 && players.every((l) => l.trim() === "players: t.map(PlayerState),"), "ผู้เล่นไม่ติด .view()");
  assert.match(state, /\n\s*gear: t\.map\("string"\),/, "ของที่สวมส่งให้ทุกคน (ไม่ใช่ own())");
});

test("G9.100 skill icons: only the character's own tree asks for its icons; becoming a Warrior asks for the whole Warrior tree at once; the hotbar still gets any icon it draws", () => {
  const skill = src("ui/skill-window.ts");
  // สร้างช่องแบบยังไม่ขอ · ขอทีละผัง
  assert.match(skill, /const image = img\("", "skw-node-ico", btn, true\);\s*image\.onload = \(\) => this\.deps\.onArtLoad\?\.\(\);\s*this\.images\.set\(id, image\);\s*this\.iconUrls\.set\(id, url\);/);
  assert.doesNotMatch(skill.slice(skill.indexOf("private buildNode("), skill.indexOf("private buildNode(") + 900), /windowPicture\(/);
  assert.match(skill, /private askTree\(tree: SkillTreeId\): void \{\s*if \(this\.askedTrees\.has\(tree\)\) return;\s*this\.askedTrees\.add\(tree\);\s*for \(const n of this\.nodes\) if \(n\.tree === tree\) this\.askIcon\(n\.id\);/);
  // ห้องส่งผังใหม่ (Novice → Warrior) = ขอทั้งผังตอนนั้น ก่อนผู้เล่นเปิดหน้าต่าง
  assert.match(skill, /setGrowth\(g: GrowthView\): void \{\s*this\.growth = [^\n]*\n[^\n]*\n\s*this\.askTree\(this\.tree\);/);
  assert.match(skill, /return this\.growth\?\.skillTree === "novice" \? "novice" : "warrior";/);
  // เปิดก่อนห้องบอกผัง = ผังที่แสดงขอตอนเปิด (หน้าต่างเปิดอยู่: windowPicture เริ่มทันที)
  // (G9.100 ต่อ · วัดจริง 25 ธ.ค.) ตัวสร้างเรียก render() → showTree ตอนหน้าต่างยังซ่อนและยังไม่รู้ผัง (= warrior):
  // showTree ขอเฉพาะตอนเปิดอยู่ ไม่อย่างนั้น Novice โหลดไอคอน Warrior 13 ภาพระหว่างจอโหลด (วัดได้ 476 kB)
  // (G9.100 ต่อ 2) และต้องรู้ผังจากห้องแล้ว (เปิดก่อนห้องบอกผัง = ยังไม่ขอ) · ลำดับจริงตรวจใน skill-icons-order.test.ts
  assert.match(skill, /private showTree\(tree: SkillTreeId\): void \{(?:\s*\/\/[^\n]*\n)+\s*if \(this\.iconsKnown\) this\.askTree\(tree\);/, "showTree ขอไอคอนเฉพาะตอนหน้าต่างเปิดและรู้ผังแล้ว");
  assert.match(skill, /private get iconsKnown\(\): boolean \{\s*return this\.opened && this\.growth !== undefined;\s*\}/);
  assert.match(skill, /open\(archer = false\): void \{[\s\S]*?this\.opened = true;[\s\S]*?this\.render\(\);/, "เปิด = opened ก่อน render (ผังที่แสดงขอทันที)");
  assert.equal((skill.match(/this\.askTree\(/g) ?? []).length, 2, "ขอผังแค่ 2 ที่: setGrowth (รู้ผังแล้ว) และ showTree ตอนเปิด");
  // แถบลัดวาดไอคอนไหน (ทุกผัง) ขอไอคอนนั้นทันที
  assert.match(skill, /if \(image\) \{\s*this\.askIcon\(id\);\s*startPicture\(image\);/);
  // ผัง Novice ไม่มีช่องของ Warrior: ไอคอน Warrior ไม่มีใครขอตอน Novice เข้าเมือง
  for (const id of Object.keys(NOVICE_NODES)) assert.ok(id.startsWith("novice."), id);
});

test("G9.100 base picture: the character page, the class path and the Warrior career use the game's address of the same bytes, so the game page gets it from the cache", () => {
  const sha = (p: string) => createHash("sha256").update(file(p)).digest("hex");
  // ภาพที่แสดงเหมือนเดิม: ไบต์ของที่อยู่ใหม่ = ไบต์ของ v109-base.png ที่หน้าสร้างตัวละครเคยแสดง
  assert.equal(sha("public/art/v62/warrior/idle.png"), sha("public/art/v109-base.png"));
  const game = worldArtUrl("idle");
  assert.equal(game, "/art/v62/warrior/idle.png", "ที่อยู่ของหน้าเกม (WORLD_ART.idle ไม่มี ?v=)");
  const html = file("characters.html").toString("utf8");
  assert.ok(html.includes(`<img src="${game}" alt="">`), "หน้าสร้างตัวละคร");
  // (ทีม G) ที่อยู่มาจากที่เดียว: WORLD_ART.idle · characters.html เป็น HTML นิ่ง (import ไม่ได้) จึงเขียนที่อยู่ไว้และเทสต์นี้ตรวจว่าตรงกับหน้าเกม
  assert.ok(src("ui/class-path-page.ts").includes('warrior: worldArtUrl("idle"),'), "หน้าเส้นทางอาชีพ");
  assert.ok(src("ui/warrior-career-style.ts").includes('url("${worldArtUrl("idle")}")'), "หน้าอาชีพ Warrior");
  for (const name of ["ui/class-path-page.ts", "ui/warrior-career-style.ts"]) {
    assert.doesNotMatch(src(name).replace(/\/\/[^\n]*/g, ""), /v62\/warrior\/idle\.png/, `${name}: ไม่เขียนที่อยู่เอง`);
  }
  for (const [name, text] of [["characters.html", html], ["class-path-page.ts", src("ui/class-path-page.ts")], ["warrior-career-style.ts", src("ui/warrior-career-style.ts")]] as const) {
    assert.doesNotMatch(text.replace(/\/\/[^\n]*/g, ""), /v109-base\.png/, name);
  }
});
