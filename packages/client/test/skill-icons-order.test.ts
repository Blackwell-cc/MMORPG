// (G9.100 ต่อ 2 · แชมป์ ทีม E 25 ธ.ค. 2026 · หัวหน้าสั่ง) ไอคอนสกิลตามลำดับจริงของเกม: สร้างหน้าต่างสกิลจริง
// (ui/skill-window.ts) บนหน้าเว็บจำลอง แล้วเดินตามลำดับที่เกิดตอนเข้าเกม · เดิมตรวจแค่ข้อความในไฟล์ ผ่านทั้งที่หน้าจริง
// ยังโหลดไอคอน Warrior 13 ภาพ 476 kB ให้ Novice (ตัวสร้างวาดตอนซ่อน ช่องที่เลือกเริ่มเป็น Warrior)
//   - ไฟล์ .css ว่าง และ import.meta.env ที่ Vite ใส่ให้ ใส่ให้เฉพาะไฟล์ในกระบวนการทดสอบนี้ (registerHooks)
//   - รูปบนหน้าเว็บจำลองจด src ที่ตั้ง (= ขอไฟล์) · คิวภาพของหน้าต่าง (board-picture) ปล่อยแล้ว: ขอ = ตั้ง src ทันที
//   - เฟรมของเกม = setLineBusy(false) แบบเดียวกับ FieldScene ทุกเฟรม (จบช่วงรอของหน้าต่างที่เพิ่งเปิด)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, next) {
    if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
    // ผังของ Soul Binder (art/soul/*.mjs) ขอภาพแบบ ?url
    if (/\.(png|webp)\?url$/.test(url)) return { format: "module", source: `export default ${JSON.stringify(new URL(url).pathname)}`, shortCircuit: true };
    const out = next(url, context);
    if (url.includes("/packages/client/src/") && out.source) {
      const text = String(out.source);
      if (text.includes("import.meta.env")) out.source = 'import.meta.env ??= { BASE_URL: "/", DEV: false, PROD: true, MODE: "test" };\n' + text;
    }
    return out;
  },
});

/** src ที่หน้าเว็บจำลองถูกตั้ง (ตามลำดับ) */
const srcs: string[] = [];

function fakeEl(tag: string): any {
  const names = new Set<string>();
  const attrs = new Map<string, string>();
  const t: any = {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    children: [],
    childNodes: [],
    style: { setProperty() {}, removeProperty() {}, getPropertyValue: () => "" },
    dataset: {},
    classList: {
      add: (...c: string[]) => c.forEach((x) => names.add(x)),
      remove: (...c: string[]) => c.forEach((x) => names.delete(x)),
      toggle: (c: string, on = !names.has(c)) => (on ? names.add(c) : names.delete(c), on),
      contains: (c: string) => names.has(c),
    },
    hidden: false,
    textContent: "",
    innerHTML: "",
    className: "",
    parentElement: null,
    isConnected: false,
    complete: false,
    append(...nodes: any[]) {
      for (const n of nodes) if (n && typeof n === "object") (n.parentElement = this, this.children.push(n), this.childNodes.push(n));
    },
    appendChild(n: any) {
      this.append(n);
      return n;
    },
    prepend(...nodes: any[]) {
      this.append(...nodes);
    },
    insertBefore(n: any) {
      this.append(n);
      return n;
    },
    replaceChildren(...nodes: any[]) {
      this.children = [];
      this.childNodes = [];
      this.append(...nodes);
    },
    remove() {},
    after() {},
    before() {},
    setAttribute: (k: string, v: unknown) => void attrs.set(k, String(v)),
    getAttribute(k: string) {
      return k === "src" ? this.src || null : attrs.get(k) ?? null;
    },
    removeAttribute: (k: string) => void attrs.delete(k),
    hasAttribute: (k: string) => attrs.has(k),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
    querySelector: () => fakeEl("div"),
    querySelectorAll: () => [],
    closest: () => null,
    contains: () => false,
    matches: () => false,
    getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }),
    getClientRects: () => [],
    focus() {},
    blur() {},
    scrollIntoView() {},
    animate: () => ({ finished: Promise.resolve(), cancel() {}, finish() {} }),
    getAnimations: () => [],
    decode: () => Promise.resolve(),
  };
  return new Proxy(t, {
    set(o, k, v) {
      o[k as string] = v;
      // รูปจำลอง: ตั้ง src = ขอไฟล์ · โหลดเสร็จทันที (คิวภาพเดินต่อได้)
      if (k === "src" && v) (srcs.push(String(v)), (o.complete = true));
      return true;
    },
  });
}

const g = globalThis as any;
g.document = {
  documentElement: fakeEl("html"),
  head: fakeEl("head"),
  body: fakeEl("body"),
  createElement: (tag: string) => fakeEl(tag),
  createElementNS: (_ns: string, tag: string) => fakeEl(tag),
  createTextNode: (text: string) => ({ textContent: text }),
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  removeEventListener() {},
};
g.Image = function () {
  return fakeEl("img");
};
g.window ??= g;
g.addEventListener ??= () => {};
g.removeEventListener ??= () => {};
g.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
g.requestAnimationFrame ??= () => 0;
g.cancelAnimationFrame ??= () => {};
g.getComputedStyle ??= () => ({ getPropertyValue: () => "" });
g.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
g.MutationObserver ??= class { observe() {} disconnect() {} takeRecords() { return []; } };

const board = await import("../src/art/ui/board-picture.ts");
const { SkillWindow } = await import("../src/ui/skill-window.ts");
const { WindowWarm } = await import("../src/logic/window-warm.ts");
const { SKILL_NODES } = await import("../src/logic/skill-tree.ts");
const { NOVICE_NODES } = await import("../src/logic/novice-tree.ts");
const { skillArt } = await import("../src/art/ui/v109-art.ts");

// จอแรกพร้อมแล้ว (FieldScene: holdBoardPicture(false)) · ภาพของหน้าต่างที่ขอ = เริ่มทันที
board.holdBoardPicture(false);
/** เฟรมหนึ่งของเกม (FieldScene เรียกทุกเฟรม) */
const frame = () => board.setLineBusy(false);

const warriorIcons = new Set(Object.keys(SKILL_NODES).map((id) => skillArt(id)!));
const noviceIcons = new Set(Object.keys(NOVICE_NODES).map((id) => skillArt(id)!));
const asked = (icons: Set<string>) => new Set(srcs.filter((s) => icons.has(s))).size;

/** ข้อมูลเติบโตจากห้อง (S2C.growth) เท่าที่หน้าต่างสกิลใช้ */
const growth = (skillTree: "novice" | "warrior", jobId: string) =>
  ({ jobId, jobLevel: 1, level: 1, skillRanks: {}, skillPoints: 0, skillTree, mp: 10, maxMp: 10, stats: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 } }) as any;

/** หน้าต่างสกิลใหม่ (เหมือนตอน HUD สร้าง: ซ่อนอยู่) · ล้างรายการไฟล์ที่ขอก่อน */
function fresh(): any {
  srcs.length = 0;
  const w = new SkillWindow(fakeEl("div"));
  frame();
  return w;
}

/** G18.82 เปิดหน้าต่างใต้จอโหลดแรก (logic/window-warm.ts จริง · กดปุ่มเดียวกับผู้เล่น) */
function warmUnderCover(w: any, jobId: string): { action: string; opened: boolean }[] {
  const warm = new WindowWarm({ press: (a: string) => (a === "skills" ? w.toggle() : undefined), anyOpen: () => w.isOpen, picturesReady: () => true });
  warm.plan(jobId);
  for (let i = 0; i < 60 && !warm.done; i++) {
    warm.frame(true);
    frame();
  }
  assert.ok(warm.done, "เตรียมหน้าต่างจบ");
  return warm.log;
}

test("G9.100 ต่อ 2 · ลำดับจริง: สร้างหน้าต่าง (ซ่อน) → ห้องส่งผัง Novice → G18.82 เปิดหน้าต่างสกิลใต้จอโหลด = ไอคอน Warrior 0 ภาพ · Novice ครบ", () => {
  const w = fresh();
  assert.equal(asked(warriorIcons), 0, "ตัวสร้างวาดตอนซ่อน (ช่องที่เลือกเริ่ม = Warrior) ไม่ขอไอคอน");
  // FieldScene: growth handler ตั้ง growthJob แล้วเรียก hud.setGrowth ในรอบเดียวกัน → จอโหลดเรียก firstUse.plan(growthJob)
  w.setGrowth(growth("novice", "novice"));
  const log = warmUnderCover(w, "novice");
  assert.deepEqual(log.find((l) => l.action === "skills")?.opened, true, "หน้าต่างสกิลเปิดใต้จอโหลดจริง");
  assert.equal(w.isOpen, false, "ปิดคืนแล้ว");
  assert.equal(asked(warriorIcons), 0, "Novice ไม่ขอไอคอน Warrior");
  assert.equal(asked(noviceIcons), noviceIcons.size, "ไอคอนผัง Novice ครบ");
});

test("G9.100 ต่อ 2 · เปิดก่อนห้องบอกผัง (กดเองหรือเตรียมหน้าต่าง) แล้วห้องบอกว่า Novice = ไอคอน Warrior 0 ภาพ", () => {
  const w = fresh();
  w.open();
  frame();
  assert.equal(asked(warriorIcons), 0, "ยังไม่รู้ผัง: ไม่ขอ (ผังที่แสดงตอนนี้เป็นค่าเริ่ม)");
  w.setGrowth(growth("novice", "novice"));
  frame();
  w.close();
  assert.equal(asked(warriorIcons), 0);
  assert.equal(asked(noviceIcons), noviceIcons.size);
});

test("G9.100 ต่อ 2 · Warrior: ห้องบอกผังแล้วขอไอคอนครบทุกช่องก่อนเปิด · เปิดครั้งแรก (ใต้จอโหลดหรือกดเอง) ทุกช่องมีภาพ", () => {
  const w = fresh();
  w.setGrowth(growth("warrior", "warrior"));
  frame();
  assert.equal(asked(warriorIcons), warriorIcons.size, `ไอคอนผัง Warrior ครบ ${warriorIcons.size} ภาพ`);
  warmUnderCover(w, "warrior");
  w.open();
  frame();
  const nodes = w.nodes as { tree: string; id: string }[];
  const images = w.images as Map<string, { src?: string }>;
  for (const n of nodes) if (n.tree === "warrior") assert.equal(images.get(n.id)?.src, skillArt(n.id), `${n.id} มีภาพตอนเปิด`);
});

test("G9.100 ต่อ 2 · Novice → Warrior: ห้องส่งผังใหม่ = ขอไอคอน Warrior ทั้งผังตอนนั้น (ก่อนผู้เล่นเปิดหน้าต่าง)", () => {
  const w = fresh();
  w.setGrowth(growth("novice", "novice"));
  warmUnderCover(w, "novice");
  assert.equal(asked(warriorIcons), 0);
  w.setGrowth(growth("warrior", "warrior"));
  frame();
  assert.equal(asked(warriorIcons), warriorIcons.size);
});

test("G9.100 ต่อ 2 · ไอคอนตั้งโล่บน HUD (Warrior) ไม่โหลดตั้งแต่เปิดเกม: ขอเมื่อห้องบอกผังที่ไม่ใช่ Novice หรือตอนขึ้นจอครั้งแรก", () => {
  const hud = fs.readFileSync(path.resolve(import.meta.dirname, "../src/art/hud/art-hud.ts"), "utf8").replace(/\r\n/g, "\n");
  assert.match(hud, /this\.guardIcon = el\("img","",this\.guardStatus\);\s*this\.guardIcon\.alt = "";/, "ตัวสร้างไม่ตั้ง src ของไอคอนตั้งโล่");
  assert.equal((hud.match(/guardIcon\.src = /g) ?? []).length, 1, "ตั้ง src ที่เดียว (guardArt)");
  assert.match(hud, /private guardArt\(\): void \{\s*if \(!this\.guardIcon\.getAttribute\("src"\)\) this\.guardIcon\.src = skillArt\("warrior\.guard"\)!;\s*\}/);
  assert.match(hud, /this\.skillWindow\.setGrowth\(g\);\s*if \(g\.skillTree !== "novice"\) this\.guardArt\(\);/);
  assert.match(hud, /if\(this\.guardStatus\.hidden\) return;\s*this\.guardArt\(\);/, "ขึ้นจอครั้งแรก = ขอ (เผื่ออาชีพอื่นได้บัฟตั้งโล่)");
});
