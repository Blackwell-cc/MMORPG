// (G7.120 · แชมป์ ทีม H 26 ธ.ค. 2026) เปลี่ยนอาชีพแล้วเห็นชุดประจำอาชีพคลาส 1 ทั้งตัวเรา ผู้เล่นอื่น และภาพครึ่งตัว
// ตัววาดจริงบน ctx ปลอมที่จดทุกคำสั่ง (วิธีเดียวกับ ranged-cull.test.ts) · ภาพชุด Novice มีชื่อขึ้นต้น novice:
//   ช่องว่าง = Novice B (G7.98) · สวมเสื้อหรือกางเกงที่ไม่มีภาพของตัวเอง = ชุดประจำอาชีพ · ยังเป็น Novice = Novice B
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { EQUIPMENT } from "@upclass/shared/data/equipment.ts";
import { CLASS_KITS, ITEM } from "@upclass/shared/data/items.ts";
import { gearOfEquipped, gearOfRemote, lookBits, stockOn, type WornGear } from "../src/logic/warrior-look.ts";
import { classLayers } from "../src/art/world/class-costume.ts";
import { NOVICE_PARTS, setNoviceParts } from "../src/art/world/novice-outfit.mjs";
import type { WorldImages } from "../src/art/world/assets.ts";
import { sets as soulSets } from "../src/art/soul/rig/soul-binder-field/design.mjs";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; return next(u, c); }",
].join("\n")));

/** ctx ปลอมที่จดทุกคำสั่งพร้อมค่า (ภาพจดเป็นชื่อหรือที่อยู่ไฟล์) */
function recorder() {
  const calls: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1, filter: "none" };
  const fmt = (v: unknown): string => {
    if (typeof v === "number") return (Math.round(v * 1e6) / 1e6).toString();
    if (typeof v === "string") return v;
    const art = v as { name?: string; src?: string } | undefined;
    return art?.name ?? art?.src ?? typeof v;
  };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push(`${key}(${args.map(fmt).join(",")})`);
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        if (key === "getImageData") return { data: new Uint8ClampedArray(4 * Number(args[2]) * Number(args[3])), width: args[2], height: args[3] };
        return key.startsWith("create") ? { addColorStop() {} } : key === "measureText" ? { width: 10 } : undefined;
      };
    },
    set(target, key: string, value) {
      calls.push(`${key}=${fmt(value)}`);
      target[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
class ReadyImage {
  src = ""; decoding = ""; width = 512; height = 512; naturalWidth = 512; naturalHeight = 512; complete = true;
  onload: unknown; onerror: unknown;
  decode(): Promise<void> { return Promise.resolve(); }
}
(globalThis as { Image?: unknown }).Image = ReadyImage;
(globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => recorder().ctx }) };

const SOUL_RIG = new Set((soulSets as readonly { pieces: readonly { id: string }[] }[]).flatMap((s) => s.pieces.map((p) => p.id)));
const picture = (name: string) => ({ name, width: 512, height: 512, naturalWidth: 512, naturalHeight: 512, complete: true });
const img = new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => picture(k) }) as unknown as WorldImages;
setNoviceParts(Object.fromEntries(NOVICE_PARTS.map((name) => [name, picture("novice:" + name)])) as unknown as Record<string, CanvasImageSource>);

const { ArcherArt } = await import("../src/art/world/archer-art.ts");
const { MageArt } = await import("../src/art/world/mage-art.ts");
const { WarriorView } = await import("../src/art/world/warrior.ts");
const archer = new ArcherArt(), mage = new MageArt();
archer.set("a", true, 0, 0, 0);
mage.set("a", true);
await new Promise((r) => setTimeout(r, 50));

const JOBS = ["warrior", "archer", "mage"] as const;
type Job = (typeof JOBS)[number];
const kitGear = (job: Job): WornGear => Object.fromEntries(CLASS_KITS[job]!);

/** ตัวละครในฉาก: ทางเดียวกันทั้งตัวเราและผู้เล่นอื่น (world.ts เลือกตัววาดตามอาชีพ) */
function field(job: Job, gear: WornGear, novice = false, self = false): string[] {
  const p = new WarriorView("a", self);
  p.rigBits = lookBits(gear);
  p.novice = novice;
  p.moveTo(400, 300, 999);
  p.tick(1000);
  const r = recorder();
  if (job === "archer") archer.draw(r.ctx, img, p, 1000, false, new Map());
  else if (job === "mage") mage.draw(r.ctx, img, p, 1000, false, new Map());
  else p.draw(r.ctx, img, undefined as never, 1000);
  return r.calls;
}
/** ภาพครึ่งตัวใน HUD หน้าตัวละคร และหน้าเลือกตัวละคร */
function portrait(job: Job, gear: WornGear, novice = false): string[] {
  const r = recorder(), bits = lookBits(gear);
  const drawn = job === "archer" ? archer.drawPortrait(r.ctx, img, bits) : mage.drawPortrait(r.ctx, img, bits, job === "mage", undefined, false, novice);
  assert.equal(drawn, true, `${job} portrait`);
  return r.calls;
}
const noviceArt = (calls: string[]) => calls.some((c) => c.includes("novice:"));

for (const job of JOBS) {
  test(`G7.120 ${job}: ชุดที่ได้ตอนเปลี่ยนอาชีพวาดเป็นชุดประจำอาชีพ ไม่ใช่ชุด Novice หรือชุดฝึกหัด`, () => {
    const gear = kitGear(job);
    const hands: WornGear = { "right-hand": gear["right-hand"], "left-hand": gear["left-hand"] };
    for (const [where, paint] of [["ในฉาก", field], ["ภาพครึ่งตัว", portrait]] as const) {
      const kit = paint(job, gear);
      assert.ok(kit.length > 100, `${where} วาดจริง ${kit.length} คำสั่ง`);
      assert.equal(noviceArt(kit), false, `${where}: ไม่มีชิ้นของชุด Novice`);
      assert.equal(noviceArt(paint(job, hands)), true, `${where}: ช่องว่างยังเป็น Novice B (G7.98)`);
      assert.notDeepEqual(kit, paint(job, { ...hands, body: "top.training-shirt", legs: "bottom.training-pants" }), `${where}: ชุดฝึกหัดบังชุดประจำอาชีพ`);
    }
    // ผู้เล่นอื่นเห็นจาก state.gear เท่ากับที่เราเห็นจากกระเป๋าของตัวเอง
    const own = gearOfEquipped(CLASS_KITS[job]!.map(([slot, itemTypeId]) => ({ slot, itemTypeId })));
    const seen = gearOfRemote({ gear: new Map(CLASS_KITS[job]!) } as never)!;
    assert.equal(lookBits(seen), lookBits(own));
    assert.deepEqual(field(job, seen), field(job, own, false, true));
  });
}

test("G7.120 เปลี่ยนทีละช่อง: เสื้ออย่างเดียวหรือกางเกงอย่างเดียว อีกช่องยังเป็นของช่องนั้น", () => {
  const body = lookBits({ body: ITEM.trackerOutfit }), legs = lookBits({ legs: ITEM.trackerPants });
  const own = { chest() {}, arm() {}, hand() {}, legs() {} } as never;
  const onlyBody = classLayers(undefined, body), onlyLegs = classLayers(undefined, legs);
  assert.deepEqual([onlyBody.chest, onlyBody.arm, onlyBody.hand], [undefined, undefined, undefined]);
  assert.ok(onlyBody.legs);
  assert.ok(onlyLegs.chest && onlyLegs.arm && onlyLegs.hand);
  assert.equal(onlyLegs.legs, undefined);
  const drawn = classLayers(own, lookBits({ body: "top.training-shirt", legs: "bottom.training-pants" }));
  assert.ok(drawn.chest && drawn.arm && drawn.legs, "ชุดที่มีภาพของตัวเองยังเป็นภาพของชุดนั้น");
});

test("G7.120 ยังเป็น Novice: สวมเสื้อกางเกงที่ไม่มีภาพก็ยังเป็น Novice B", () => {
  const gear: WornGear = { body: ITEM.trackerOutfit, legs: ITEM.trackerPants };
  assert.equal(noviceArt(field("warrior", gear, true)), true);
  assert.equal(noviceArt(portrait("warrior", gear, true)), true);
  assert.equal(noviceArt(field("warrior", gear)), false);
});

test("G7.120 เสื้อกางเกงทุกชิ้นในเกม: มีภาพของตัวเองหรือเป็นชุดประจำอาชีพ อย่างใดอย่างหนึ่ง · เลขภาพไม่ล้น", () => {
  const stock: string[] = [], soul: string[] = [];
  for (const [id, def] of Object.entries(EQUIPMENT)) {
    if (def.slot !== "body" && def.slot !== "legs") continue;
    const bits = lookBits({ [def.slot]: id });
    assert.ok(Number.isSafeInteger(bits), id);
    assert.equal(stockOn(bits, def.slot === "body" ? "legs" : "body"), false, id);
    // (G7.214) Soul Binder has a body of its own (art/soul/body.ts) that reads the item id, not these bits
    if (id.startsWith("sb-gear-")) { assert.ok(SOUL_RIG.has(id), id + " has no picture in the Soul Binder rig"); soul.push(id); continue; }
    if (stockOn(bits, def.slot)) stock.push(id);
  }
  assert.deepEqual(stock.sort(), [ITEM.moonAlphaPants, ITEM.trackerPants, ITEM.moonAlphaOutfit, ITEM.trackerOutfit].sort());
  assert.equal(soul.length, 24);
});
