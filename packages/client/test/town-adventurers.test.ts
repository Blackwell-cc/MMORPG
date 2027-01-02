// (G15.88) NPC นักผจญภัยในเมือง: เส้นทางบนพื้นว่างจริง เวลาเดินและพัก จำนวน และคำแนะนำ
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { npcsOnMap } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { TOWN_DUMMY } from "@upclass/shared/data/town-dummy.ts";
import { TOWN_V69_ACTORS } from "@upclass/shared/data/town-v69.generated.ts";
import { marketPlazaActors, WORLD_MARKET_COUNTER } from "@upclass/shared/data/world-market-site.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { readFileSync } from "node:fs";
import { TownAdventurers } from "../src/art/town/adventurers.ts";
import { ADVENTURER, ADVENTURERS, adventurerAt, adventurerCount, legsOf, townTipAt, townTips } from "../src/logic/town-adventurers.ts";

const TOWN = MAP_LAYOUTS["town-01"]!;
const world = compileCollision(TOWN);
const actors = marketPlazaActors(TOWN_V69_ACTORS);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const T0 = 1_798_900_000_000;
const EACH = ADVENTURERS.map((_, i) => i);
const HOUR = 3_600_000;

test("จุดพักห่างจาก NPC ประตู จุดมาถึง หุ่นฝึก และเคาน์เตอร์ตลาดอย่างน้อย 90", () => {
  const keep = [
    ...npcsOnMap(TOWN.id).map((n) => ({ what: n.id, x: n.x, y: n.y })),
    ...actors.map((a) => ({ what: `คนในฉาก ${a.sprite}`, x: a.x, y: a.y })),
    ...(TOWN.links ?? []).flatMap((l) => [{ what: l.id, x: l.x, y: l.y }, ...(l.arrive ? [{ what: `${l.id} มาถึง`, ...l.arrive }] : [])]),
    { what: "จุดเกิด", x: TOWN.spawn.x, y: TOWN.spawn.y }, { what: "ตลาด", ...WORLD_MARKET_COUNTER }, { what: "หุ่นฝึก", x: TOWN_DUMMY.x, y: TOWN_DUMMY.y },
  ];
  for (const a of ADVENTURERS) for (const p of a.route) if (p.look !== undefined) for (const k of keep) {
    assert.ok(dist(p, k) >= 90, `${a.label} (${p.x},${p.y}) ห่าง ${k.what} ${Math.round(dist(p, k))}`);
  }
});

test("ทางเดินทั้งหมดอยู่บนพื้นว่างตามขอบชนจริง ไม่เดินทับคนในฉากหรือ NPC และไม่เดินทับกันเอง", () => {
  const people = [...actors, ...npcsOnMap(TOWN.id)];
  for (const i of EACH) for (let t = 0; t < 30 * 60_000; t += 100) {
    const p = adventurerAt(i, T0 + t);
    assert.ok(!isBlocked(world, p.x, p.y, PLAYER.bodyRadius), `${ADVENTURERS[i]!.label} ชนที่ ${Math.round(p.x)},${Math.round(p.y)}`);
    for (const q of people) assert.ok(dist(p, q) >= 60, `${ADVENTURERS[i]!.label} ทับคนที่ ${q.x},${q.y} (ตัวอยู่ ${Math.round(p.x)},${Math.round(p.y)})`);
  }
  for (let t = 0; t < HOUR; t += 250) {
    const at = EACH.map((i) => adventurerAt(i, T0 + t));
    for (const i of EACH) for (let j = 0; j < i; j++) assert.ok(dist(at[i]!, at[j]!) >= 60, `${i} กับ ${j} ซ้อนกัน`);
  }
});

test("เดินช้าต่อเนื่อง พัก 8 ถึง 20 วินาที และไม่มีตอนที่ทุกคนเดินพร้อมกัน", () => {
  for (const a of ADVENTURERS) for (const leg of legsOf(a.route)) {
    const rest = ADVENTURER.slotMs - leg.walkMs;
    assert.ok(rest >= 8_000 && rest <= 20_000, `${a.label} พัก ${Math.round(rest)} ms`);
    assert.ok(leg.walkMs <= ADVENTURER.walkMaxMs, `${a.label} เดิน ${Math.round(leg.walkMs)} ms`);
  }
  for (const i of EACH) for (let t = 0, was = adventurerAt(i, T0); t < 10 * 60_000; t += 50) {
    const p = adventurerAt(i, T0 + t);
    assert.ok(dist(p, was) <= ADVENTURER.speed * 0.05 + 0.01, `${i} กระโดด ${dist(p, was)}`);
    was = p;
  }
  for (const count of [2, 3, 4, 6]) for (let t = 0; t < HOUR; t += 200) {
    assert.ok(EACH.slice(0, count).some((i) => !adventurerAt(i, T0 + t).walking), `${count} คนเดินพร้อมกันหมด`);
  }
});

test("เวลาเดียวกันได้ที่เดียวกันเสมอ ไม่ขึ้นกับจำนวนคนหรือลำดับที่ถาม", () => {
  const a = adventurerAt(3, T0 + 12_345);
  adventurerAt(3, T0); adventurerAt(1, T0 + 99_999);
  assert.deepEqual(adventurerAt(3, T0 + 12_345), a);
  for (const t of [0, -5_000, 1]) assert.ok(Number.isFinite(adventurerAt(0, t).x));
});

test("จำนวน: คนน้อย 6 คน คนเยอะ 3 คน · จอสัมผัส 4 และ 2", () => {
  assert.deepEqual([0, 9, 10, 50, undefined].map((n) => adventurerCount(n, false)), [6, 6, 3, 3, 3]);
  assert.deepEqual([0, 9, 10, 50, undefined].map((n) => adventurerCount(n, true)), [2, 2, 2, 2, 2]);
});

test("ป้ายเป็นบทบาทและมีคำว่า NPC ไม่มีเลเวล ไม่ซ้ำกัน", () => {
  for (const a of ADVENTURERS) { assert.match(a.label, /^นัก\S+ · NPC$/); assert.doesNotMatch(a.label, /Lv|เลเวล/); }
  assert.equal(new Set(ADVENTURERS.map((a) => a.label)).size, ADVENTURERS.length);
});

test("คำแนะนำ 12 ถึง 16 ข้อ สั้น ไม่พูดเรื่อง EXP อาชีพขั้น 2 หรือลิงก์ · มือถือไม่มีชื่อปุ่มคีย์บอร์ด", () => {
  for (const touch of [false, true]) {
    const tips = townTips(touch);
    assert.ok(tips.length >= 12 && tips.length <= 16);
    assert.equal(new Set(tips).size, tips.length);
    for (const t of tips) {
      assert.ok([...new Intl.Segmenter("th").segment(t)].length <= 62, t);
      assert.doesNotMatch(t, /EXP|ค่าประสบการณ์|ขั้น ?2|คลาส|http|www|\.com|undefined|NaN/i);
      if (touch) assert.doesNotMatch(t, /กด [A-Z]|Shift|คลิก/);
    }
  }
});

test("กล่องพูดทีละกล่องทั้งเมือง ห่าง 15 ถึง 25 วินาที พูดตอนยืนพัก และครบทุกข้อก่อนซ้ำ", () => {
  for (const [count, touch] of [[2, true], [3, false], [4, true], [6, false]] as const) {
    const starts: { at: number; text: string; speaker: number; endAt: number }[] = [];
    for (let t = 0; t < HOUR; t += 100) {
      const tip = townTipAt(T0 + t, count, touch);
      if (!tip || starts.at(-1)?.at === tip.startAt) continue;
      assert.ok(tip.speaker < count);
      assert.ok(!adventurerAt(tip.speaker, tip.startAt).walking);
      starts.push({ at: tip.startAt, text: tip.text, speaker: tip.speaker, endAt: tip.endAt });
    }
    for (let i = 1; i < starts.length; i++) {
      const gap = starts[i]!.at - starts[i - 1]!.at;
      assert.ok(gap >= 15_000 && gap <= 25_000, `${count} คน ห่าง ${gap}`);
      assert.ok(starts[i]!.at >= starts[i - 1]!.endAt);
    }
    const n = townTips(touch).length;
    assert.equal(new Set(starts.slice(1, n + 1).map((s) => s.text)).size, n);
    assert.equal(new Set(starts.map((s) => s.speaker)).size, count);
  }
});

test("ตัววาด: สร้างตามจำนวน พูดทีละคน และเอาออกแล้วไม่เหลืออะไร", () => {
  const mages = new Set<string>(), bubbles = new Map<string, string>();
  let ready = false, asked = 0;
  const host = {
    setMage: (id: string, on: boolean) => void (on ? mages.add(id) : mages.delete(id)),
    ready: () => (asked++, ready),
    say: (id: string, text: string | undefined) => void (text ? bubbles.set(id, text) : bubbles.delete(id)),
  };
  const all = { x: 0, y: 0, width: TOWN.width, height: TOWN.height };
  const town = new TownAdventurers(host, false, 6);
  assert.equal(town.figures.length, 6);
  assert.equal(mages.size, ADVENTURERS.filter((a) => a.look === "mage").length);
  town.update(T0, 1);
  assert.equal(town.visible(all, 1).length, 0, "ภาพยังไม่ครบ = ยังไม่วาด");
  ready = true;
  let spoken = 0;
  for (let t = 0; t < 60_000; t += 50) { const was = bubbles.size; town.update(T0 + t, 1 + t / 1000); if (bubbles.size > was) spoken++; }
  assert.equal(town.visible(all, 60).length, 6);
  assert.ok(spoken >= 1 && bubbles.size >= 1);
  assert.ok(town.figures.every((f, i) => f.id === `adventurer:${i}` && town.has(f.id) && f.view.name === ""));
  town.destroy();
  town.destroy();
  assert.equal(mages.size, 0);
  assert.equal(bubbles.size, 0);
  assert.equal(town.visible(all, 61).length, 0);
  assert.ok(!town.has("adventurer:0"));
  const before = asked;
  town.update(T0 + 70_000, 71);
  assert.equal(asked, before, "เอาออกแล้วไม่ทำงานต่อ");
  assert.equal(bubbles.size, 0);
});

test("เป็นภาพบนเครื่องเท่านั้น: ไม่มีข้อความถึงเซิร์ฟเวอร์ ไม่อยู่บนแผนที่ รายการผู้เล่น หรือการเลือก", () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  for (const f of ["logic/town-adventurers.ts", "art/town/adventurers.ts"]) assert.doesNotMatch(read(f), /sendInput|C2S|\.send\(|localStorage|minimap|players\.set/);
  const scene = read("scenes/FieldScene.ts");
  assert.equal(scene.split("setAdventurers").length - 1, 1, "ฉากเรียกที่เดียว");
  assert.doesNotMatch(scene, /adventurers\b(?!\.ts)/);
});

test("วาดแผ่นทีละตัวต่อเฟรม ตัวที่ค้างนานสุดก่อน และเครื่องช้าเว้นช่วงนานขึ้น", () => {
  const was = (globalThis as { document?: unknown }).document;
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  (globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  try {
    const town = new TownAdventurers({ setMage: () => {}, ready: () => true, say: () => {} }, false, 6);
    town.update(T0, 1);
    const all = town.visible({ x: 0, y: 0, width: TOWN.width, height: TOWN.height }, 1), painted: string[] = [];
    for (let i = 0; i < 6; i++) town.repaint(all, 1.1 + i * 0.05, 1, (_c, v) => void painted.push(v.id));
    assert.equal(painted.length, 6, "เฟรมละหนึ่งตัว");
    assert.equal(new Set(painted).size, 6, "ครบทุกตัวก่อนวนซ้ำ");
    let slow = 0;
    for (let i = 0; i < 60; i++) town.repaint(all, 10 + i / 60, 1, () => { slow++; const end = performance.now() + 7; while (performance.now() < end); });
    assert.ok(slow >= 4 && slow <= 13, `เครื่องช้าวาด ${slow} ครั้งต่อวินาที`);
    const canvas = town.figures[0]!.sheet!.canvas;
    town.destroy();
    assert.equal(canvas.width, 0, "คืนหน่วยความจำภาพ");
  } finally { (globalThis as { document?: unknown }).document = was; }
});

test("จอสัมผัสใช้แค่สองทรงผมตั้งต้น ไม่โหลดหน้าและผมเพิ่ม", () => {
  const styles = new Set(ADVENTURERS.slice(0, 4).map((a) => a.lite.slice(0, 3)));
  assert.deepEqual([...styles].sort(), ["M01", "M08"]);
  assert.equal(new Set(ADVENTURERS.slice(0, 4).map((a) => a.lite)).size, 4, "หน้าตาไม่ซ้ำกัน");
});
