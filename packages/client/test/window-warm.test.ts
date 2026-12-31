// (G18.82 แชมป์) เปิดกระเป๋าและหน้าต่างสกิลใต้จอโหลดแรกหนึ่งครั้ง: ลำดับขั้น ปิดคืน และกรณีจอโหลดหายกลางทาง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cooldownFace, cooldownKey } from "../src/art/hud/hud-math.ts";
import { PANEL_HOLD_FRAMES, THIN_ACTIONS, WINDOW_HOLD_FRAMES, WINDOW_WAIT_FRAMES, WindowWarm, holdFrames, hotbarWarmCooldown, panelWarmTypes, panelWarmView, windowWarmMode, type WindowWarmAction } from "../src/logic/window-warm.ts";

/** HUD ปลอม: กดปุ่มเดิม = สลับเปิด/ปิด · noOpen = กดแล้วไม่ขึ้น (เช่นหน้าต่างของ Mage อยู่นอก HUD) */
function fakeHud(opts: { ready?: () => boolean; noOpen?: WindowWarmAction[] } = {}) {
  const presses: string[] = [];
  const thin: boolean[] = [];
  let hushed = 0;
  let open: WindowWarmAction | undefined;
  return {
    presses,
    thin,
    get hushed() { return hushed; },
    get open() { return open; },
    deps: {
      press: (a: WindowWarmAction) => {
        presses.push(a);
        if (opts.noOpen?.includes(a)) return;
        open = open === a ? undefined : a;
      },
      anyOpen: () => open !== undefined,
      picturesReady: opts.ready ?? (() => true),
      thin: (on: boolean) => thin.push(on),
      hush: () => { hushed++; },
    },
  };
}
const run = (w: WindowWarm, n: number, active = true) => { for (let i = 0; i < n; i++) w.frame(active); };

test("สวิตช์ ?winwarm", () => {
  assert.equal(windowWarmMode("?mute=1"), "under");
  assert.equal(windowWarmMode("?winwarm=0"), "off");
  assert.equal(windowWarmMode("?winwarm=thin"), "thin");
});

test("Warrior: เปิดกระเป๋า ค้างไว้ไม่กี่เฟรม ปิด แล้วหน้าต่างสกิล · จอโหลดนับเป็นงานหนึ่งชิ้น", () => {
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  assert.deepEqual(w.items(), { done: 0, total: 0 }, "ยังไม่วางแผน = ไม่มีงาน");
  w.plan("warrior");
  assert.deepEqual(w.items(), { done: 0, total: 1 });
  run(w, 5, false);
  assert.deepEqual(h.presses, [], "จอโหลดยังไม่พร้อม = ไม่ทำ");
  w.frame(true);
  assert.deepEqual(h.presses, ["bag"]);
  assert.equal(h.open, "bag");
  run(w, WINDOW_HOLD_FRAMES - 1);
  assert.equal(h.open, "bag", "ยังค้างไว้");
  w.frame(true);
  assert.equal(h.open, undefined, "ปิดด้วยปุ่มเดิม");
  run(w, 1 + WINDOW_HOLD_FRAMES);
  assert.deepEqual(h.presses, ["bag", "bag", "skills", "skills"]);
  assert.equal(h.hushed, 4, "เงียบเสียงหน้าต่างก่อนกดทุกครั้ง");
  assert.equal(h.open, undefined);
  assert.equal(w.done, true);
  assert.deepEqual(w.items(), { done: 1, total: 1 });
  assert.deepEqual(w.log.map((l) => [l.action, l.opened]), [["bag", true], ["skills", true]]);
  run(w, 50);
  run(w, 5, false);
  run(w, 50);
  assert.equal(h.presses.length, 4, "ครั้งเดียวต่อหน้า (จอเปลี่ยนแมพไม่ทำซ้ำ)");
});

test("Mage หรือยังไม่รู้อาชีพ: เฉพาะกระเป๋า (หน้าต่างสกิล Mage อยู่นอก HUD ตรวจว่าเปิดไม่ได้)", () => {
  for (const cls of ["mage", "cleric", undefined]) {
    const h = fakeHud();
    const w = new WindowWarm(h.deps);
    w.plan(cls);
    run(w, 40);
    assert.deepEqual(h.presses, ["bag", "bag"], String(cls));
    assert.equal(w.done, true);
  }
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  w.plan(undefined);
  w.plan("archer");
  run(w, 40);
  assert.deepEqual(h.presses, ["bag", "bag", "skills", "skills"], "รู้อาชีพทีหลัง (ก่อนเปิด) ใช้ค่าล่าสุด");
});

test("รอภาพหน้าต่างครบก่อน · รอนานเกินเลิก (ไม่ค้างจอโหลด)", () => {
  let ready = false;
  const h = fakeHud({ ready: () => ready });
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 10);
  assert.deepEqual(h.presses, []);
  ready = true;
  w.frame(true);
  assert.deepEqual(h.presses, ["bag"]);
  const slow = fakeHud({ ready: () => false });
  const s = new WindowWarm(slow.deps);
  s.plan("warrior");
  run(s, WINDOW_WAIT_FRAMES + 1);
  assert.equal(s.done, true);
  assert.equal(s.stopped, "timeout");
  assert.deepEqual(slow.presses, []);
  assert.deepEqual(s.items(), { done: 1, total: 1 });
});

test("จอโหลดหายตอนหน้าต่างเปิด: ปิดคืนทันทีแล้วเลิก · กดแล้วไม่ขึ้นไม่กดซ้ำ", () => {
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 2);
  assert.equal(h.open, "bag");
  w.frame(false);
  assert.equal(h.open, undefined);
  assert.equal(w.stopped, "cover");
  run(w, 30);
  assert.deepEqual(h.presses, ["bag", "bag"]);

  const n = fakeHud({ noOpen: ["skills"] });
  const v = new WindowWarm(n.deps);
  v.plan("warrior");
  run(v, 40);
  assert.deepEqual(n.presses, ["bag", "bag", "skills"], "หน้าต่างสกิลไม่ขึ้น = ไม่กดซ้ำ (กดซ้ำจะเปิดค้าง)");
  assert.deepEqual(v.log.at(-1), { action: "skills", waited: 0, opened: false });
});

test("หน้าต่างอื่นเปิดอยู่ = รอ · ?winwarm=0 ไม่ทำเลย · thin โปร่งเฉพาะช่วงเปิด", () => {
  const h = fakeHud();
  h.deps.press("skills");
  h.presses.length = 0;
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 5);
  assert.deepEqual(h.presses, [], "ไม่แตะหน้าต่างที่เปิดอยู่");

  const o = fakeHud();
  const off = new WindowWarm(o.deps, "off");
  off.plan("warrior");
  run(off, 40);
  assert.deepEqual([o.presses, off.items()], [[], { done: 0, total: 0 }]);

  const t = fakeHud();
  const thin = new WindowWarm(t.deps, "thin");
  thin.plan("warrior");
  w.frame(true);
  thin.frame(true);
  assert.equal(t.thin.at(-1), true);
  run(thin, 40);
  assert.equal(t.thin.at(-1), false, "จบแล้วจอโหลดกลับทึบ");
  const u = fakeHud();
  const under = new WindowWarm(u.deps);
  under.plan("warrior");
  run(under, 40);
  assert.ok(!u.thin.includes(true), "ค่าเริ่มไม่แตะความทึบของจอโหลด");
});

test("ต่อเข้าเกม: ตัวเตรียมได้ HUD จาก art/index.ts · เดินทุกเฟรม · นับในจอโหลด", () => {
  const index = readFileSync(new URL("../src/art/index.ts", import.meta.url), "utf8");
  assert.match(index, /createFirstUseWarm\(scene, hud\)/);
  const drv = readFileSync(new URL("../src/art/first-use-warm.ts", import.meta.url), "utf8");
  assert.match(drv, /win\?\.frame\(active\);/);
  assert.match(drv, /win\?\.plan\(cls\);/);
  assert.match(drv, /win\?\.items\(\)/);
});

test("เสียงหน้าต่าง: ช่วงเงียบตามเวลา ไม่ค้าง", async () => {
  const { hushWindowSounds, windowSoundsHushed } = await import("../src/ui/ui-sounds.ts");
  assert.equal(windowSoundsHushed(), false);
  hushWindowSounds(40);
  assert.equal(windowSoundsHushed(), true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(windowSoundsHushed(), false);
  const drv = readFileSync(new URL("../src/art/first-use-warm.ts", import.meta.url), "utf8");
  assert.match(drv, /hush: \(\) => hushWindowSounds\(\d+\)/);
});

test("(รอบ 2) แผนที่และปาร์ตี้ของฉาก: เปิด ค้าง ปิดด้วยตัวปิดของฉาก · ไม่มีตัวเปิด = ข้าม · เปิดไม่ขึ้นไม่ปิด", () => {
  const h = fakeHud();
  const calls: string[] = [];
  const open = { map: false, party: false };
  const win = (k: "map" | "party", works = true) => ({
    open: () => { calls.push(`open:${k}`); if (works) open[k] = true; },
    close: () => { calls.push(`close:${k}`); open[k] = false; },
    isOpen: () => open[k],
  });
  let extra: Record<string, ReturnType<typeof win>> = {};
  const w = new WindowWarm({ ...h.deps, extra: () => extra });
  extra = { map: win("map"), party: win("party") };
  w.plan("warrior");
  run(w, 100);
  assert.deepEqual(h.presses, ["bag", "bag", "skills", "skills"]);
  assert.deepEqual(calls, ["open:map", "close:map", "open:party", "close:party"]);
  assert.deepEqual(w.log.map((l) => [l.action, l.opened]), [["bag", true], ["skills", true], ["map", true], ["party", true]]);
  assert.equal(w.done, true);
  assert.equal(h.hushed, 8, "เงียบก่อนเปิดและปิดทุกครั้ง ทั้งสี่หน้าต่าง");

  const h2 = fakeHud();
  const c2: string[] = [];
  const dead = { open: () => c2.push("open"), close: () => c2.push("close"), isOpen: () => false };
  const w2 = new WindowWarm({ ...h2.deps, extra: () => ({ party: dead }) });
  w2.plan("mage");
  run(w2, 60);
  assert.deepEqual(c2, ["open"], "เปิดไม่ขึ้น (เช่นไม่มีเซิร์ฟเวอร์ปาร์ตี้) = ไม่ปิด");
  assert.deepEqual(h2.presses, ["bag", "bag"]);

  const h3 = fakeHud();
  const w3 = new WindowWarm(h3.deps);
  w3.plan("warrior");
  run(w3, 60);
  assert.deepEqual(w3.log.map((l) => l.action), ["bag", "skills"], "ฉากไม่ส่งหน้าต่าง = กระเป๋ากับสกิลเท่านั้น");
});

test("(รอบ 2) แผนที่เปิดค้างจากผู้เล่น = รอ ไม่แตะ · จอโหลดหายตอนแผนที่เปิด = ปิดคืน", () => {
  const h = fakeHud();
  let mapOpen = true;
  const map = { open: () => { mapOpen = true; }, close: () => { mapOpen = false; }, isOpen: () => mapOpen };
  const w = new WindowWarm({ ...h.deps, extra: () => ({ map }) });
  w.plan("warrior");
  run(w, 5);
  assert.deepEqual(h.presses, [], "หน้าต่างของฉากเปิดอยู่ = รอ");
  mapOpen = false;
  run(w, 2 * (WINDOW_HOLD_FRAMES + 1) + 1);
  assert.equal(mapOpen, true, "ถึงคิวแผนที่ เปิดอยู่");
  w.frame(false);
  assert.equal(mapOpen, false);
  assert.equal(w.stopped, "cover");
});

test("(รอบ 2) ฉากส่งแผนที่และปาร์ตี้ทางเดียวกับปุ่ม · ปาร์ตี้เฉพาะเมื่อส่งข้อความปาร์ตี้ได้", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.firstUse\?\.setWindows\?\.\(\{\s*map: \{ open: \(\) => this\.onHudMenu\("map"\)/);
  assert.match(scene, /open: \(\) => \{ if \(this\.link\.sendParty && !this\.party\.windowOpen\) this\.party\.toggleWindow\(\); \}/);
});

test("(รอบ 2) โหมด under: จอโหลดโปร่งนิดหนึ่งเฉพาะตอนเปิดแผนที่ (ชั้นเบลอถูกบังแล้วไม่วาด) · ปิดแผนที่แล้วทึบคืน", () => {
  const h = fakeHud();
  let mapOpen = false;
  const map = { open: () => { mapOpen = true; }, close: () => { mapOpen = false; }, isOpen: () => mapOpen };
  const w = new WindowWarm({ ...h.deps, extra: () => ({ map }) });
  w.plan("warrior");
  const seen: [string | undefined, boolean][] = [];
  for (let i = 0; i < 60 && !w.done; i++) {
    const before = h.thin.length;
    w.frame(true);
    if (h.thin.length > before) seen.push([w.phase.action, h.thin.at(-1)!]);
  }
  assert.ok(seen.some(([p, on]) => p === "map" && on), JSON.stringify(seen));
  assert.ok(!seen.some(([p, on]) => p !== "map" && on), JSON.stringify(seen));
  assert.equal(h.thin.at(-1), false);
});

test("(G18.80 รอบ 4) กรอบมอน: ขั้นสุดท้ายหลังปาร์ตี้ · จอโหลดโปร่ง .999 · เลือด/เกราะสลับทุกเฟรม (Chrome วาดซ้ำทับของเดิม)", () => {
  const h = fakeHud();
  let shown = false;
  const calls: string[] = [];
  const panel = { open: () => { calls.push("open"); shown = true; }, close: () => { calls.push("close"); shown = false; }, isOpen: () => shown };
  const w = new WindowWarm({ ...h.deps, extra: () => ({ panel }) });
  w.plan("novice");
  run(w, 80);
  assert.deepEqual(w.log.map((l) => l.action), ["bag", "skills", "panel"]);
  assert.deepEqual(calls, ["open", "close"]);
  assert.ok(THIN_ACTIONS.has("panel"));
  const a = panelWarmView(0, "slime.leaf", "warrior", 3);
  const b = panelWarmView(1, "slime.leaf", "warrior", 3);
  assert.ok(a && b);
  assert.notEqual(a!.hpPct, b!.hpPct);
  assert.notEqual(a!.shield?.pct, b!.shield?.pct);
  assert.ok(a!.shield, "แถบเกราะขึ้นด้วย");
  assert.equal(a!.name, b!.name);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /if \(this\.panelWarm >= 0\) return this\.warmPanelFrame\(state\);/, "ระหว่างเตรียม กรอบไม่ถูกตัวติดตามจริงปิด");
  assert.match(scene, /close: \(\) => \{ this\.panelWarm = -1; this\.monsterTrack\.clear\(\); this\.monsterPanel\?\.update\(undefined\); \}/);
});

test("(G18.80 รอบ 5) แถบลัดวาดเฉพาะช่อง: ขั้นหลังกรอบมอน · วงคูลดาวน์สลับทุกเฟรม · ฉากใส่ค่าปลอมหลังค่าจริง ก่อน HUD วาด", () => {
  const h = fakeHud();
  let warm = -1;
  const calls: string[] = [];
  const panel = { open() {}, close() {}, isOpen: () => false };
  const hotbar = { open: () => { calls.push("open"); warm = 0; }, close: () => { calls.push("close"); warm = -1; }, isOpen: () => warm >= 0 };
  const w = new WindowWarm({ ...h.deps, extra: () => ({ panel, hotbar }) });
  w.plan("warrior");
  run(w, 80);
  assert.deepEqual(w.log.map((l) => l.action), ["bag", "skills", "panel", "hotbar"]);
  assert.deepEqual(calls, ["open", "close"]);
  assert.ok(THIN_ACTIONS.has("hotbar"));
  const faces = [0, 1, 2].map((n) => { const c = hotbarWarmCooldown(n); return cooldownFace(c.remainingMs, c.totalMs); });
  assert.ok(faces.every((f) => f.active && f.label), "วงและตัวเลขขึ้นทุกเฟรม");
  assert.notEqual(cooldownKey(faces[0]!), cooldownKey(faces[1]!), "เฟรมติดกันต่างกัน = วาดเฉพาะช่องทุกเฟรม");
  assert.equal(cooldownKey(faces[0]!), cooldownKey(faces[2]!));
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.updateHud\(now, state\);\r?\n\s+if \(this\.hotbarWarm >= 0\) this\.warmHotbarFrame\(\);\r?\n\s+this\.hud\.update\(/, "ค่าปลอมทับค่าจริงของเฟรมนั้น แล้ว HUD จึงวาด");
  assert.match(scene, /close: \(\) => \{ this\.hotbarWarm = -1; this\.dashHudReadyAt = Number\.NaN; \}/, "ปิดแล้วส่งพุ่งจริงใหม่");
  assert.match(scene, /if \(this\.dashSupported\) this\.hud\.setDash/, "อาชีพที่ไม่มีพุ่งไม่ขึ้นช่องพุ่ง");
});

test("(G18.80 รอบ 6) กรอบมอน Novice ตีตัวแรก: ทุกเฟรมเปลี่ยนชนิดมอน (แถวธาตุสร้างใหม่) ขอบสลับ เกราะโผล่/หาย · ค้างนานกว่าหน้าต่างอื่น", async () => {
  const { MONSTER_TYPES } = await import("@upclass/shared/data/slime.ts");
  const { ELEMENTS } = await import("@upclass/shared/rules/elements.ts");
  assert.ok(PANEL_HOLD_FRAMES > WINDOW_HOLD_FRAMES && PANEL_HOLD_FRAMES <= 12, "ค้างไม่เกิน 12 เฟรม (≈0.2 วิ)");
  assert.equal(holdFrames("panel"), PANEL_HOLD_FRAMES);
  assert.equal(holdFrames("bag"), WINDOW_HOLD_FRAMES);
  const first = Object.keys(MONSTER_TYPES)[0]!;
  const types = panelWarmTypes([first, first, "no.such"]);
  assert.equal(types[0], first, "ชนิดในแมพมาก่อน");
  assert.equal(new Set(types).size, types.length, "ไม่ซ้ำ");
  assert.ok(types.every((t) => MONSTER_TYPES[t]), "มีจริงทุกตัว");
  const els = new Set(types.map((t) => MONSTER_TYPES[t]!.element ?? "normal"));
  const exist = new Set(Object.values(MONSTER_TYPES).map((d) => d.element ?? "normal"));
  for (const e of ELEMENTS) if (exist.has(e)) assert.ok(els.has(e), `ครบธาตุ ${e}`);
  assert.ok(types.length <= PANEL_HOLD_FRAMES, "ทุกชนิดได้ขึ้นภายในช่วงค้าง");
  assert.deepEqual(panelWarmTypes([]).length > 0, true);
  const views = [0, 1, 2, 3].map((f) => panelWarmView(f, first, "novice", 3)!);
  assert.deepEqual(views.slice(0, 3).map((v) => v.edge), ["strong", "weak", "normal"], "ขอบเรืองสลับ (เงาตัวอักษรของแถวธาตุ)");
  assert.ok(views[0]!.shield && !views[2]!.shield, "แถบเกราะโผล่และหาย");
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /const types = panelWarmTypes\(this\.mapMonsterTypes\(\)\);\s+const typeId = types\[this\.panelWarm % types\.length\]!;/);
  const h = fakeHud();
  let shown = false;
  let frames = 0;
  const panel = { open: () => { shown = true; }, close: () => { shown = false; }, isOpen: () => (shown && frames++, shown) };
  const w = new WindowWarm({ ...h.deps, extra: () => ({ panel }) });
  w.plan("novice");
  run(w, 120);
  assert.deepEqual(w.log.map((l) => l.action), ["bag", "skills", "panel"]);
  assert.equal(shown, false, "ปิดแล้ว");
});
