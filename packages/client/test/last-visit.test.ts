// (G18.117) หน้าเกมจำว่าครั้งก่อนจบอย่างไร แล้วบอกครั้งเดียวตอนเซิร์ฟเวอร์รับ
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readLastVisit, type LastVisitMessage } from "@upclass/shared/last-visit.ts";
import { LastVisit, VISIT_BEAT_MS, VISIT_KEY, VISIT_MAX_GAP_MS } from "../src/logic/last-visit.ts";

const S = 1000;

function store() {
  const kept = new Map<string, string>();
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
}

/** เครื่องหนึ่งเครื่อง: นาฬิกา ที่เก็บ และหน้าเกมที่เปิดใหม่ได้เรื่อย ๆ (ไม่ปิดก่อน = หน้าหายไปเฉย ๆ) */
function phone(t: TestContext) {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: 1_800_000_000_000 });
  const device = store();
  let tab = store();
  /** เวลาเดินทีละวินาที ตัวจับเวลาทำงานตามปกติ */
  const wait = (ms: number) => {
    for (let left = ms; left > 0; left -= S) t.mock.timers.tick(Math.min(S, left));
  };
  const open = (o: { newTab?: boolean; accepts?: boolean; hidden?: boolean } = {}) => {
    if (o.newTab) tab = store();
    let alive = true;
    const on = new Map<string, Array<(e: never) => void>>();
    const add = (type: string, cb: unknown) => void on.set(type, [...(on.get(type) ?? []), cb as (e: never) => void]);
    const fire = (type: string, e: unknown = {}) => on.get(type)?.forEach((cb) => cb(e as never));
    const sent: LastVisitMessage[] = [];
    const link = {
      state: { mapId: "meadow-01" },
      connected: false,
      on: (event: string, cb: unknown) => add(`link:${event}`, cb),
      sendLastVisit(m: LastVisitMessage) {
        if (!link.connected) return false;
        sent.push(structuredClone(m));
        return true;
      },
    };
    const doc = { hidden: o.hidden ?? false, addEventListener: add };
    const guard = (s: ReturnType<typeof store>) => ({ getItem: s.getItem, setItem: (k: string, v: string) => void (alive && s.setItem(k, v)) });
    const visit = new LastVisit({ tab: guard(tab), device: guard(device) });
    visit.start(link as never, { win: { addEventListener: add }, doc } as never);
    const page = {
      sent, link, fire,
      status: (s: string) => ((link.connected = s === "connected"), fire("link:status", s)),
      join: () => (page.status("connected"), fire("link:updateNotice", o.accepts === false ? {} : { visits: true })),
      hide: () => ((doc.hidden = true), fire("visibilitychange")),
      show: () => ((doc.hidden = false), fire("visibilitychange")),
      /** หน้าหายไป: ตัวจับเวลาที่ค้างเขียนอะไรไม่ได้อีก */
      die: () => void (alive = false),
    };
    return page;
  };
  return { open, wait, device };
}

test("เปิดครั้งแรกไม่มีอะไรบอก · ปิดเองแล้วเปิดใหม่ = closed", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  assert.deepEqual(a.sent, []);
  p.wait(25 * S);
  a.hide();
  a.fire("pagehide");
  a.die();
  p.wait(40 * S);
  const b = p.open();
  b.join();
  assert.deepEqual(b.sent, [{ how: "closed", map: "meadow-01", secs: 25, gap: 40 }]);
  b.fire("link:updateNotice", { visits: true });
  assert.equal(b.sent.length, 1, "บอกครั้งเดียว");
});

test("หน้าหายโดยไม่มีสัญญาณ = gone เวลาคลาดไม่เกินหนึ่งจังหวะ · จบก่อนได้บอกหลายครั้งนับรวม", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(103 * S);
  a.die();
  p.wait(60 * S);
  const b = p.open();
  p.wait(6 * S);
  b.die();
  p.wait(60 * S);
  const c = p.open();
  c.join();
  assert.equal(c.sent.length, 1);
  assert.equal(c.sent[0]!.how, "gone");
  assert.equal(c.sent[0]!.times, 2);
  c.die();
  const d = p.open();
  d.join();
  assert.equal(d.sent[0]!.times, undefined, "บอกแล้วเริ่มนับใหม่");
});

test("เวลาที่บอกของหน้าที่ล้ม: ตั้งแต่เปิดหน้าถึงจังหวะสุดท้าย", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(103 * S);
  a.die();
  p.wait(60 * S);
  const b = p.open();
  b.join();
  const [m] = b.sent;
  assert.deepEqual(m, { how: "gone", map: "meadow-01", secs: 100, gap: 63 });
  assert.ok(103 - m!.secs <= VISIT_BEAT_MS / S);
});

test("พับจอแล้วหน้าถูกทิ้ง = hidden แม้มี pagehide ตามมาทีหลัง", (t) => {
  for (const late of [false, true]) {
    t.mock.timers.reset();
    const p = phone(t);
    const a = p.open();
    a.join();
    p.wait(8 * S);
    a.hide();
    p.wait(30 * S);
    if (late) a.fire("pagehide");
    a.die();
    p.wait(5 * S);
    const b = p.open();
    b.join();
    assert.equal(b.sent[0]!.how, "hidden", String(late));
  }
});

test("หน้าเดิมสายขาดแล้วต่อได้: จออยู่ตลอด = net · เพิ่งกลับมาจากพับจอ = hidden · บอกว่าหน้าเดิม", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(8 * S);
  a.status("reconnecting");
  a.status("reconnecting");
  p.wait(20 * S);
  a.join();
  assert.deepEqual(a.sent, [{ how: "net", same: true, map: "meadow-01", secs: 8, gap: 20 }]);
  p.wait(60 * S);
  a.hide();
  p.wait(40 * S);
  a.show();
  p.wait(1 * S);
  a.status("reconnecting");
  p.wait(2 * S);
  a.join();
  assert.deepEqual(a.sent.slice(1), [{ how: "hidden", same: true, map: "meadow-01", secs: 101, gap: 2 }]);
});

test("เครื่องหลับโดยไม่บอกว่าพับจอ: ตัวจับเวลาหยุดไปนาน = hidden", (t) => {
  for (const timerFirst of [false, true]) {
    t.mock.timers.reset();
    const a = phone(t).open();
    a.join();
    // เวลาเดินไปโดยไม่มีตัวจับเวลาทำงานระหว่างทาง · ตื่นแล้วตัวจับเวลาหรือสายขาดมาก่อนก็ได้
    if (timerFirst) t.mock.timers.tick(90 * S);
    else t.mock.timers.setTime(Date.now() + 90 * S);
    a.status("reconnecting");
    a.join();
    assert.equal(a.sent[0]!.how, "hidden", String(timerFirst));
  }
});

test("สายขาดอยู่แล้วปิดหน้า = net · กำลังปิดหน้าแล้วสายถูกตัด = closed", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(5 * S);
  a.status("reconnecting");
  p.wait(20 * S);
  a.fire("pagehide");
  a.die();
  const b = p.open();
  b.join();
  assert.equal(b.sent[0]!.how, "net");
  b.fire("pagehide");
  b.status("reconnecting");
  b.die();
  const c = p.open();
  c.join();
  assert.equal(c.sent[0]!.how, "closed");
});

test("การ์ดจอทิ้งภาพแล้วไม่คืน = gpu · คืนแล้ว = ไม่นับ", (t) => {
  const p = phone(t);
  const canvas = {};
  const a = p.open();
  a.join();
  a.fire("webglcontextlost", { target: canvas });
  a.fire("webglcontextrestored", { target: canvas });
  a.fire("contextlost", { target: canvas });
  a.die();
  const b = p.open();
  b.join();
  assert.equal(b.sent[0]!.how, "gpu");
  b.fire("webglcontextlost", { target: canvas });
  b.fire("webglcontextrestored", { target: canvas });
  b.die();
  const c = p.open();
  c.join();
  assert.equal(c.sent[0]!.how, "gone");
});

test("กลับมาจากแคชของเบราว์เซอร์: ไม่ถือว่าปิดแล้ว", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  a.fire("pagehide");
  p.wait(3 * S);
  a.fire("pageshow", { persisted: true });
  p.wait(3 * S);
  a.die();
  const b = p.open();
  b.join();
  assert.equal(b.sent[0]!.how, "gone");
});

test("แท็บใหม่อ่านจากเครื่อง · แท็บอื่นที่ยังเล่นอยู่ไม่ใช่ครั้งก่อน · นานเกินไม่บอก", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(12 * S);
  const other = p.open({ newTab: true });
  other.join();
  assert.deepEqual(other.sent, []);
  a.die();
  other.die();
  p.wait(60 * S);
  const b = p.open({ newTab: true });
  b.join();
  assert.equal(b.sent[0]!.how, "gone");
  b.die();
  p.wait(VISIT_MAX_GAP_MS + S);
  const c = p.open();
  c.join();
  assert.deepEqual(c.sent, []);
});

test("เซิร์ฟเวอร์รุ่นเก่า: ไม่ส่งเลย เก็บไว้บอกเมื่อเซิร์ฟเวอร์รับ · ส่งไม่ออกก็ยังเก็บ", (t) => {
  const p = phone(t);
  p.open().die();
  p.wait(30 * S);
  const a = p.open({ accepts: false });
  a.join();
  assert.deepEqual(a.sent, []);
  a.link.connected = false;
  a.fire("link:updateNotice", { visits: true });
  assert.deepEqual(a.sent, []);
  a.link.connected = true;
  a.fire("link:updateNotice", { visits: true });
  assert.equal(a.sent.length, 1);
});

test("ที่เก็บใช้ไม่ได้หรือข้อมูลเพี้ยน: เกมไม่พัง", (t) => {
  const p = phone(t);
  for (const bad of ["{", "null", "[]", '{"from":"x","at":1}', '{"from":1}']) {
    p.device.kept.set(VISIT_KEY, bad);
    const a = p.open({ newTab: true });
    a.join();
    assert.deepEqual(a.sent, [], bad);
    a.die();
  }
  const broken = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  for (const s of [broken, undefined]) new LastVisit({ tab: s, device: s }).start({ on: () => undefined }, { win: { addEventListener() {} }, doc: { hidden: false, addEventListener() {} } } as never);
});

test("ที่จดไว้ไม่มีชื่อหรือรหัส และทุกข้อความผ่านตัวตรวจของเซิร์ฟเวอร์โดยไม่เปลี่ยน", (t) => {
  const p = phone(t);
  const a = p.open();
  a.join();
  p.wait(20 * S);
  assert.deepEqual(Object.keys(JSON.parse(p.device.kept.get(VISIT_KEY)!) as object).sort(), ["at", "from", "map"]);
  a.die();
  p.open().die();
  const b = p.open();
  b.join();
  assert.deepEqual(readLastVisit(b.sent[0]), b.sent[0]);
});

test("หน้าเกมเริ่มจดหลังสร้างตัวต่อและก่อนฉากเริ่ม · ไฟล์ใช้ร่วมไม่ดึงไฟล์อื่น (อยู่ในไฟล์แรกของหน้า)", () => {
  const main = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
  const [link, start, game] = ["await createLink()", "new LastVisit().start(link)", "startGame(link)"].map((s) => main.indexOf(s));
  assert.ok(link! > 0 && link! < start! && start! < game!);
  assert.doesNotMatch(readFileSync(new URL("../../shared/src/last-visit.ts", import.meta.url), "utf8"), /^import /m);
});
