// (G7.215 เจ้าของสั่ง 2 ม.ค. 2027) ปุ่ม "ข้าม" ระหว่างภาพตีบวก: ขึ้นผลทันที ไม่โชว์ผลก่อนเซิร์ฟเวอร์ตอบ ไม่ส่งซ้ำ ตีบวกต่อได้เลย
// หน้าตีบวกและภาพเคลื่อนไหวตัวจริง (bron-forge.ts + bron-motion.ts) บนหน้าเว็บจำลอง · ลองกดจริงใน Chrome: tools/e2e/forge-skip.mts
import { doc, FakeEl } from "./fake-page.ts";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { EQUIPMENT } from "@upclass/shared/data/equipment.ts";
import { forgeStat, forgeStep } from "@upclass/shared/data/forge.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
const { BronForge } = await import("../src/ui/bron-forge.ts");
const { FORGE_MOTION_SECONDS } = await import("../src/ui/bron-motion.ts");

/** ข้อความที่ภาพเคลื่อนไหวเขียนลงผ้าใบในภาพล่าสุด */
let painted: string[] = [];
const ctx: any = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
  get: (t, k) => k in t ? t[k as string] : k === "fillRect" ? (x: number, y: number, w: number) => { if (x === 0 && w === 840) painted = []; }
    : k === "fillText" ? (s: string) => void painted.push(s) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined,
  set: (t, k, v) => { t[k as string] = v; return true; },
});
(FakeEl.prototype as any).getContext = () => ctx;
(globalThis as any).Path2D ??= class { addPath() {} }; // ภาพเคียวและตะเกียงของ Soul Binder วาดจากหุ่น: ในเทสต์นี้ไม่ต้องรอภาพ
(FakeEl.prototype as any).decode = () => new Promise(() => undefined);
let now = 0, frames = new Map<number, (t: number) => void>(), frameId = 0;
performance.now = () => now;
(globalThis as any).requestAnimationFrame = (fn: (t: number) => void) => { frames.set(++frameId, fn); return frameId; };
(globalThis as any).cancelAnimationFrame = (id: number) => void frames.delete(id);
/** เดินภาพไปถึงวินาทีนี้นับจากเริ่ม */
const runTo = (sec: number, from: number) => { now = from + sec * 1000; const due = [...frames.values()]; frames.clear(); for (const f of due) f(now); };

type Hand = NonNullable<(typeof EQUIPMENT)[string]["hand"]>;
/** อาวุธหนึ่งชิ้นของทุกแบบที่ตีบวกได้ = ครบทุกอาชีพ */
const WEAPONS = new Map<Hand, string>();
for (const [id, e] of Object.entries(EQUIPMENT)) if (e.hand && forgeStat(id)?.weapon && !WEAPONS.has(e.hand)) WEAPONS.set(e.hand, id);

function open(itemTypeId: string, level: number) {
  doc.body.replaceChildren(); frames.clear();
  const bag = new FakeEl("div"), shop = new FakeEl("div"); doc.body.append(bag, shop);
  const sent: { id: string; level: number }[] = [];
  let view: any, n = 0;
  const forge = new BronForge(bag as never, shop as never, (id, lv) => { sent.push({ id, level: lv }); show({ forgePending: true, forgeOutcome: undefined }); return true; });
  const stacks = (lv: number) => ({ equipped: [], stacks: [{ stackId: "w", itemTypeId, qty: 1, locked: false, forgeLevel: lv }, { stackId: "c", itemTypeId: ITEM.coin, qty: 1e7, locked: false },
    ...[...new Set(Array.from({ length: 10 }, (_, i) => forgeStep(i, itemTypeId)!.materials.map((m) => m.id)).flat())].map((id) => ({ stackId: id, itemTypeId: id, qty: 999, locked: false }))] });
  const show = (over: object) => { view = { ...view, ...over }; forge.render(view); };
  forge.active = true;
  show({ forgeBag: stacks(level) });
  const q = (css: string) => shop.querySelector(css);
  const answer = (before: number, success: boolean) => {
    const after = success ? before + 1 : forgeStep(before, itemTypeId)!.failure;
    show({ forgePending: false, forgeBag: stacks(after), forgeOutcome: { requestId: `r${++n}`, ok: true, stackId: "w", itemTypeId, before, after, success } });
    return after;
  };
  return { forge, sent, q, answer, go: () => q(".bf-go")!.click(), start: () => { now += 10_000; return now; } };
}
/** โหลดไฟล์ภาพเคลื่อนไหวครั้งแรก */
{ open(WEAPONS.get("sword")!, 0); for (let i = 0; i < 20 && !doc.querySelector(".bf-motion"); i++) await new Promise((r) => setTimeout(r, 10)); }

const won = "ตีบวกสำเร็จ", lost = (lv: number, from: number) => `ตีบวกไม่สำเร็จ  ·  ${lv === from ? "คงเดิม +" : "ลดเหลือ +"}${lv}`;

test("G7.215 every weapon, won or lost: skip shows the server's result at once, sends nothing, and the next forge is ready", (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  assert.deepEqual([...WEAPONS.keys()].sort(), ["bow", "dagger", "lantern", "scythe", "spellbook", "staff", "sword"]);
  for (const [hand, id] of WEAPONS) for (const [level, success] of [[0, true], [8, true], [4, false], [8, false]] as const) {
    const name = `${hand} +${level} ${success ? "สำเร็จ" : "พลาด"}`, w = open(id, level);
    w.go();
    assert.equal(w.sent.length, 1, name);
    // ยังไม่ได้คำตอบ: ไม่มีปุ่มข้าม ไม่มีผลบนภาพ
    assert.equal(w.q(".bf-skip"), null, name);
    assert.equal(painted.some((s) => s.startsWith("ตีบวก")), false, name);
    const from = w.start(), after = w.answer(level, success), text = success ? won : lost(after, level);
    runTo(1, from);
    assert.equal(w.q(".bf-skip")!.textContent, "ข้าม", name);
    assert.equal(w.q(".bf-skip")!.closest(".bf-stage")!.getAttribute("role"), "group", name);
    assert.equal(painted.includes(text), false, `${name}: ผลยังไม่ขึ้นก่อนกดข้าม`);
    assert.equal(w.q(".bf-go")!.disabled, true, name);
    w.q(".bf-skip")!.click();
    assert.ok(painted.includes(text), `${name}: ผลบนภาพ ${painted}`);
    assert.equal(w.q(".bf-feedback")!.textContent, (success ? "ตีบวกสำเร็จ +" : "ตีบวกพลาด ระดับ +") + after, name);
    assert.deepEqual([w.q(".bf-skip"), frames.size, w.forge.busy, w.sent.length, w.q(".bf-go")!.disabled], [null, 0, false, 1, false], name);
    // ตีบวกต่อทันทีที่ระดับใหม่ ภาพกลับไปรอผลครั้งใหม่
    w.go();
    assert.deepEqual(w.sent.at(-1), { id: "w", level: after }, name);
    assert.equal(w.sent.length, 2, name);
    assert.equal(painted.some((s) => s.startsWith("ตีบวก")), false, `${name}: ผลเก่าไม่ค้าง`);
  }
});

test("G7.215 the result picture goes back to the next step by itself; the last step shows +10", (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const w = open(WEAPONS.get("bow")!, 3);
  w.go(); w.start(); w.answer(3, true); w.q(".bf-skip")!.click();
  assert.ok(painted.includes(won));
  mock.timers.tick(1400); assert.ok(painted.includes(won));
  mock.timers.tick(200); assert.equal(painted.includes(won), false);
  assert.ok(painted.includes("+4") && painted.includes("+5"), String(painted));
  const top = open(WEAPONS.get("staff")!, 9);
  top.go(); top.start(); top.answer(9, true); top.q(".bf-skip")!.click();
  assert.equal(top.q(".bf-max")!.textContent, "ระดับสูงสุด +10");
  assert.equal(top.q(".bf-skip"), null);
  mock.timers.tick(5000);
});

test("G7.215 an animation left alone ends as before without the button; closing the shop leaves no timer that paints", (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const w = open(WEAPONS.get("sword")!, 2);
  w.go(); let from = w.start(); w.answer(2, true);
  runTo(FORGE_MOTION_SECONDS - 0.2, from);
  assert.ok(painted.includes(won) && w.q(".bf-skip"));
  runTo(FORGE_MOTION_SECONDS, from);
  assert.deepEqual([w.q(".bf-skip"), w.forge.busy, w.q(".bf-go")!.disabled], [null, false, false]);
  w.go(); from = w.start(); w.answer(3, true);
  const late = w.q(".bf-skip")!;
  w.forge.reset(); painted = [];
  late.click(); mock.timers.tick(5000); runTo(1, from);
  assert.deepEqual([painted, frames.size, w.forge.busy], [[], 0, false]);
});

test("G7.215 the word has its English, and the button stays inside the picture", () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.equal(JSON.parse(read("i18n/en/windows.json"))["ข้าม"], "Skip");
  assert.match(read("src/ui/bron-forge.css"), /\.d2 \.bf-skip\{position:absolute;top:0;right:0;/);
});
