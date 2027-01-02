// (G7.146 แชมป์ ทีม G 30 ธ.ค. 2026) เน็ตช้า: Cleric เปลี่ยนชุดแล้วภาพมาช้ากว่า 12 วินาที
// ใช้ createPlayer ตัวจริงใน world.ts · ปลอมเฉพาะ Phaser ค่า env ของ Vite นาฬิกา และภาพที่ "โหลดเสร็จ" เมื่อเทสต์สั่ง
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.css', '.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (b.endsWith('/soul/player.mjs')) return { shortCircuit:true, url:'data:text/javascript,export {}' }; if (b.endsWith('/soul/body.ts')) return { shortCircuit:true, url:'data:text/javascript,export function warm(){return true};export function icon(){}' }; if (b === 'phaser') return { shortCircuit: true, url: 'upclass-phaser:' }; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u === 'upclass-phaser:') return { shortCircuit: true, format: 'module', source: 'const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === \"prototype\" ? t.prototype : any, apply: () => any, construct: () => ({}) }); export default any;' }; if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; const r = await next(u, c); return u.includes('/client/src/') && r.format === 'module' && r.source ? { ...r, source: 'import.meta.env ??= { BASE_URL: \"/\" };' + r.source } : r; }",
].join("\n")));

/** ภาพที่ยังมาไม่ถึงจนกว่าจะเรียก arrive() */
const pictures: SlowImage[] = [];
class SlowImage {
  src = "";
  complete = false;
  naturalWidth = 0;
  onload?: () => void;
  onerror?: () => void;
  constructor() { pictures.push(this); }
  arrive(): void { this.complete = true; this.naturalWidth = 8; this.onload?.(); }
  decode(): Promise<void> { return new Promise(() => {}); }
}
(globalThis as { Image?: unknown }).Image = SlowImage;
const arrive = (name: RegExp): void => {
  const found = pictures.filter((i) => name.test(i.src));
  assert.ok(found.length > 0, String(name));
  for (const i of found) i.arrive();
};
/** แผ่นผ้าที่เสื้อทุกตัวใช้ร่วมกัน (outfit-layers.ts sheetsFor) */
const CLOTH = /outfit03\/travel(Body|Legs|Atlas)\.png$/;

const { ArtWorld } = await import("../src/art/world/world.ts");
const { NOVICE_PARTS, setNoviceParts } = await import("../src/art/world/novice-outfit.mjs");
const { lookBits } = await import("../src/logic/warrior-look.ts");
setNoviceParts(Object.fromEntries(NOVICE_PARTS.map((name: string) => [name, new SlowImage() as unknown as HTMLImageElement])));

const JACKET = { body: "wr-jacket-cleric" };
const COAT = { body: "cv-warden-coat" };
let now = 0;
mock.method(performance, "now", () => now);
mock.timers.enable({ apis: ["setTimeout"] });
/** เวลาเดินทีละ 80 ms เท่ารอบที่เกมถามภาพ */
const pass = (ms: number): void => { for (let t = 0; t < ms; t += 80) { now += 80; mock.timers.tick(80); } };

function player(cleric = true) {
  const world = Object.assign(Object.create(ArtWorld.prototype), {
    players: new Map(),
    mage: { isCleric: () => cleric, has: () => cleric, set() {} },
    archer: { has: () => false, set() {} },
  });
  const sprite = world.createPlayer({ id: "me", isSelf: true });
  sprite.setGear({});
  const view = world.players.get("me") as { rigBits:number; soulGear:Record<string,string>; soulKey:string };
  return { sprite, view, drawn: () => view.rigBits };
}

test("G7.146 the swap keeps the old outfit while the picture loads, then goes through at 12 s without another call", () => {
  const p = player();
  p.sprite.setGear(JACKET);
  assert.equal(p.drawn(), 0, "ชุดเดิมอยู่ระหว่างรอภาพ");
  pass(11_600);
  assert.equal(p.drawn(), 0, "ยังไม่ครบ 12 วินาที");
  pass(800);
  assert.equal(p.drawn(), lookBits(JACKET), "ครบเวลาแล้วเปลี่ยนเอง ไม่ต้องรอกระเป๋าเปลี่ยน");
  arrive(CLOTH);
  arrive(/wind-rise\/worn\.png$/);
  pass(400);
  assert.equal(p.drawn(), lookBits(JACKET), "ภาพมาทีหลัง ชุดยังเป็นชุดใหม่");
});

test("G7.146 a picture that arrives in time changes the outfit at once; taking off or swapping midway ends on the last choice", () => {
  const p = player();
  p.sprite.setGear(COAT);
  pass(3_000);
  assert.equal(p.drawn(), 0);
  p.sprite.setGear({});
  pass(20_000);
  assert.equal(p.drawn(), 0, "ถอดกลางทาง: คำขอเก่าไม่กลับมาใส่ให้เอง");

  p.sprite.setGear(COAT);
  pass(6_000);
  p.sprite.setGear(JACKET); // ภาพนี้มาแล้วจากข้อก่อน
  assert.equal(p.drawn(), lookBits(JACKET), "ภาพพร้อม = เปลี่ยนทันที");
  pass(20_000);
  assert.equal(p.drawn(), lookBits(JACKET), "เสื้อที่ขอไว้ก่อนไม่ทับชุดล่าสุด");

  p.sprite.setGear(COAT);
  pass(8_000);
  p.sprite.setGear({ ...COAT, head: "cv-warden-hat" });
  pass(8_000);
  assert.equal(p.drawn(), lookBits(JACKET), "คำขอใหม่เริ่มนับ 12 วินาทีใหม่");
  arrive(/cv-warden-(coat|hat)/);
  pass(160);
  assert.equal(p.drawn(), lookBits({ ...COAT, head: "cv-warden-hat" }), "ภาพมาครบก่อนกำหนด = เปลี่ยนเลย");
});

test("G7.146 other classes still change at once, and the Cleric and Assassin portraits outlast a 2.8 MB picture at 1.6 Mbps", () => {
  const p = player(false);
  p.sprite.setGear(COAT);
  assert.ok(lookBits(COAT) > 0);
  assert.equal(p.drawn(), lookBits(COAT));
  const painter = readFileSync(new URL("../src/ui/character-painter.ts", import.meta.url), "utf8");
  const wait = Number(/const OUTFIT_WAIT_MS=([\d_]+);/.exec(painter)![1]!.replaceAll("_", ""));
  assert.ok(wait >= 2 * (2_848_205 * 8) / 1_600, "เผื่อสองเท่าของเวลาโหลดไฟล์นี้");
  assert.equal(painter.match(/await (?:cleric|assassin)\.ready\(\);\s*const deadline=performance\.now\(\)\+OUTFIT_WAIT_MS;/g)?.length, 2);
});

test("G5-c108 Soul Binder preserves equipped hands before and after the class flag", () => {
  const main = "sb-gear-bud-scythe", off = "sb-gear-bud-lantern";
  const both = { "right-hand": main, "left-hand": off };
  const p = player(false);
  p.sprite.setGear(both);
  p.sprite.setSoulBinder(true);
  assert.deepEqual(p.view.soulGear, both);
  const firstKey = p.view.soulKey;
  p.sprite.setSoulBinder(true);
  assert.equal(p.view.soulKey, firstKey);
  p.sprite.setGear({ "left-hand": off });
  assert.deepEqual(p.view.soulGear, { "left-hand": off });
  assert.notEqual(p.view.soulKey, firstKey);
  p.sprite.setGear({});
  assert.deepEqual(p.view.soulGear, {});
  p.sprite.setGear({ "right-hand": main });
  assert.deepEqual(p.view.soulGear, { "right-hand": main });
  const other = player(false);
  other.sprite.setSoulBinder(true);
  other.sprite.setGear({ ...both, "right-hand": "sb-gear-plum-scythe" });
  assert.equal(other.view.soulGear["right-hand"], "sb-gear-plum-scythe");
  assert.equal(p.view.soulGear["right-hand"], main);
});
