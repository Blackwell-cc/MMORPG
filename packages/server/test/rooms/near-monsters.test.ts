// (G18.69 แชมป์ E 23 ธ.ค. 2026) ส่งให้ผู้เล่นแต่ละคนเฉพาะมอนใกล้ตัว: ส่วนตัดสินใจล้วน (ไม่เปิดห้อง)
// กล่องเพิ่มและกล่องเอาออก · มอนที่ส่งเสมอ · พื้นที่ AUTO · มอนเกิดใหม่และผู้เล่นกระโดด · ขนาดแมพจากผังแมพ ไม่ตายตัว
import assert from "node:assert/strict";
import { test } from "node:test";
import { Encoder } from "@colyseus/schema";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { NEAR, NearMonsters, inBox, nearCentre, readAutoArea, type NearPlayer } from "../../src/rooms/near-monsters.ts";
import { FieldStateNear, MonsterState } from "../../src/rooms/state.ts";

const MAP = { width: MEADOW_01.width, height: MEADOW_01.height };
const MID = { x: Math.round(MAP.width / 2), y: Math.round(MAP.height / 2) };

type Mob = { id: string; state: MonsterState; spawnSeq: number; targetSession: string | null };

/** สถานะห้องแบบมีตัวกรองพร้อมตัวเข้ารหัส: StateView รับเฉพาะของที่อยู่ในสถานะห้องแล้ว */
function world() {
  const state = new FieldStateNear();
  new Encoder(state);
  const mobs: Mob[] = [];
  const mob = (x: number, y: number, targetSession: string | null = null): Mob => {
    const s = new MonsterState();
    const id = `m${mobs.length + 1}`;
    s.id = id;
    s.x = x;
    s.y = y;
    state.monsters.set(id, s);
    const m = { id, state: s, spawnSeq: 1, targetSession };
    mobs.push(m);
    return m;
  };
  return { mobs, mob };
}
const player = (x: number, y: number, sessionId = "me", markTargetId = ""): NearPlayer => ({ sessionId, x, y, markTargetId });
/** ครบรอบตรวจ 5 รอบ: ทุกคนได้ตรวจเต็มอย่างน้อยหนึ่งครั้ง */
const round = (near: NearMonsters, players: NearPlayer[], mobs: Mob[]) => {
  for (let i = 0; i < NEAR.everyTicks; i++) near.tick(players, mobs);
};
const seen = (near: NearMonsters, sid: string, mobs: Mob[]) => mobs.filter((m) => near.viewOf(sid)!.has(m.state)).map((m) => m.id);

test("G18.69 กล่องครอบจอกว้างสุด 2560×1440 ที่กล้อง 100% (สเกล 0.805) พร้อมเผื่อ · กล่องเอาออกใหญ่กว่ากล่องเพิ่ม", () => {
  assert.ok(NEAR.add.w >= 2560 / 0.805 / 2 + 300, `กว้าง ${NEAR.add.w}`);
  assert.ok(NEAR.add.h >= 1440 / 0.805 / 2 + 300, `สูง ${NEAR.add.h}`);
  assert.ok(NEAR.drop.w > NEAR.add.w && NEAR.drop.h > NEAR.add.h);
  assert.equal(NEAR.auto.maxRadius, 30 * 64, "30 เมตร");
});

test("G18.69 จุดกลางกล่องตามตัวละคร หยุดที่ขอบแมพแบบเดียวกับกล้อง · แมพเล็กกว่าจอใช้กลางแมพ (ขนาดจากผังแมพ)", () => {
  assert.deepEqual(nearCentre(MID, MAP), MID);
  assert.deepEqual(nearCentre({ x: 10, y: 10 }, MAP), { x: NEAR.screenHalf.w, y: NEAR.screenHalf.h });
  assert.deepEqual(nearCentre({ x: MAP.width, y: MAP.height }, MAP), { x: MAP.width - NEAR.screenHalf.w, y: MAP.height - NEAR.screenHalf.h });
  assert.deepEqual(nearCentre({ x: 0, y: 900 }, { width: 2000, height: 1200 }), { x: 1000, y: 600 }, "แมพเล็กกว่าจอทั้งสองด้าน");
  assert.equal(inBox(MID, { x: MID.x + NEAR.add.w, y: MID.y - NEAR.add.h }, NEAR.add), true, "ขอบกล่องนับว่าอยู่ใน");
  assert.equal(inBox(MID, { x: MID.x + NEAR.add.w + 1, y: MID.y }, NEAR.add), false);
});

test("G18.69 เข้าห้อง: ได้มอนในกล่องเพิ่มทันที (ก่อนสถานะแรก) ไม่ได้ตัวที่ไกล · ตัวที่มุมแมพก็ได้เมื่อยืนที่มุม", () => {
  const { mobs, mob } = world();
  const near = mob(MID.x + 600, MID.y - 300);
  const edge = mob(MID.x + NEAR.add.w - 10, MID.y + NEAR.add.h - 10);
  const between = mob(MID.x + NEAR.add.w + 100, MID.y);
  const far = mob(100, 100);
  const corner = mob(MAP.width - 50, MAP.height - 50);
  const n = new NearMonsters(MAP);
  n.join(player(MID.x, MID.y), mobs);
  assert.deepEqual(seen(n, "me", mobs), [near.id, edge.id]);
  assert.ok(!seen(n, "me", mobs).includes(between.id) && !seen(n, "me", mobs).includes(far.id));
  n.join(player(MAP.width - 20, MAP.height - 20, "corner"), mobs);
  assert.ok(seen(n, "corner", mobs).includes(corner.id), "กล่องหยุดที่ขอบแมพ: มุมแมพยังอยู่ในกล่อง");
});

test("G18.69 เพิ่มเมื่อเข้ากล่องเพิ่ม · ไม่เอาออกจนกว่าจะพ้นกล่องเอาออก (มอนเดินวนที่ขอบไม่กะพริบ)", () => {
  const { mobs, mob } = world();
  const m = mob(MID.x + NEAR.add.w + 150, MID.y);
  const n = new NearMonsters(MAP);
  const me = player(MID.x, MID.y);
  n.join(me, mobs);
  assert.deepEqual(seen(n, "me", mobs), [], "ระหว่างกล่องเพิ่มกับกล่องเอาออก: ยังไม่เพิ่ม");
  m.state.x = MID.x + NEAR.add.w - 50;
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), [m.id], "เข้ากล่องเพิ่ม");
  m.state.x = MID.x + NEAR.drop.w - 50;
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), [m.id], "ยังอยู่ในกล่องเอาออก: คงไว้");
  m.state.x = MID.x + NEAR.drop.w + 50;
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), [], "พ้นกล่องเอาออก: เอาออก");
});

test("G18.69 มอนที่ไล่เรา ถูกเรายั่ว หรือถูกเราตีตรา ส่งเสมอแม้อยู่ไกล · มอนที่ไล่คนอื่นไม่ส่ง", () => {
  const { mobs, mob } = world();
  const chasing = mob(100, 100, "me");
  const taunted = mob(200, 100);
  taunted.state.tauntBy = "me";
  const marked = mob(300, 100);
  const other = mob(400, 100, "someone");
  const n = new NearMonsters(MAP);
  const me = player(MID.x, MID.y, "me", marked.id);
  n.join(me, mobs);
  assert.deepEqual(seen(n, "me", mobs), [chasing.id, taunted.id, marked.id]);
  assert.ok(!seen(n, "me", mobs).includes(other.id));
  chasing.targetSession = null;
  taunted.state.tauntBy = "";
  round(n, [player(MID.x, MID.y)], mobs);
  assert.deepEqual(seen(n, "me", mobs), [], "เลิกไล่ เลิกยั่ว เลิกตีตรา และอยู่ไกล: เอาออก");
});

test("G18.69 มอนเกิดใหม่ไกลออกไปเอาออกในรอบเดียวกัน · ตัวที่เพิ่งเข้าแมพใกล้ตัวได้ทันที แม้ไม่ใช่รอบตรวจของคนนี้", () => {
  const { mobs, mob } = world();
  const m = mob(MID.x + 300, MID.y);
  const n = new NearMonsters(MAP);
  const me = player(MID.x, MID.y);
  n.join(me, mobs);
  n.tick([me], mobs); // รอบตรวจของคนแรก (ช่อง 0)
  assert.deepEqual(seen(n, "me", mobs), [m.id]);
  m.state.x = 100;
  m.state.y = 100;
  m.spawnSeq++;
  n.tick([me], mobs); // ช่อง 1: ไม่ใช่รอบของคนนี้ แต่เป็นมอนเกิดใหม่
  assert.deepEqual(seen(n, "me", mobs), [], "เกิดใหม่ที่บ้านไกล");
  const fresh = mob(MID.x - 200, MID.y + 100);
  n.tick([me], mobs); // ช่อง 2
  assert.ok(seen(n, "me", mobs).includes(fresh.id), "เพิ่งเข้าแมพ (เช่นสไลม์ซ่อนของ Mage)");
});

test("G18.69 ผู้เล่นกระโดดไกล (พุ่ง ฟื้น วาร์ป) ตรวจทันที ไม่รอรอบของตัวเอง", () => {
  const { mobs, mob } = world();
  const here = mob(MID.x + 200, MID.y);
  const there = mob(500, 500);
  const n = new NearMonsters(MAP);
  n.join(player(MID.x, MID.y), mobs);
  n.tick([player(MID.x, MID.y)], mobs);
  n.tick([player(520, 520)], mobs); // ช่อง 1 ไม่ใช่รอบของคนนี้
  assert.deepEqual(seen(n, "me", mobs), [there.id]);
  assert.ok(!seen(n, "me", mobs).includes(here.id));
});

test("G18.69 ข้อความพื้นที่ AUTO: ตรวจรูปและตัวเลข รัศมีเกิน 30 เมตรตัดลง จุดเริ่มต้องในแมพและใกล้ตัว", () => {
  const me = { x: 3000, y: 2000 };
  assert.equal(readAutoArea({}, me, MAP), null, "{} = ปิด");
  assert.equal(readAutoArea({ x: 3000, y: 2000, r: 0 }, me, MAP), null, "รัศมี 0 = ปิด");
  for (const bad of [null, undefined, [], "x", 5, { x: "1", y: 2, r: 3 }, { x: 1, y: 2 }, { x: NaN, y: 2000, r: 100 },
    { x: 3000, y: Infinity, r: 100 }, { x: 3000, y: 2000, r: -Infinity }, { x: -1, y: 2000, r: 100 }, { x: MAP.width + 1, y: 2000, r: 100 }]) {
    assert.equal(readAutoArea(bad, me, MAP), undefined, JSON.stringify(bad));
  }
  assert.equal(readAutoArea({ x: me.x + NEAR.auto.anchorMax + 1, y: me.y, r: 500 }, me, MAP), undefined, "จุดเริ่มไกลตัว");
  assert.deepEqual(readAutoArea({ x: 3100, y: 2000, r: 999999 }, me, MAP), { x: 3100, y: 2000, r: NEAR.auto.maxRadius });
  assert.deepEqual(readAutoArea({ x: 3100, y: 2000, r: 640 }, me, MAP), { x: 3100, y: 2000, r: 640 });
});

test("G18.69 พื้นที่ AUTO ส่งมอนทั้งวงแม้นอกกล่อง · ตั้งใหม่ไม่ถี่กว่า 500 ms · ปิดได้เสมอ · เดินห่างจุดเริ่มเกินกำหนดก็ไม่ใช้", () => {
  const { mobs, mob } = world();
  const ring = mob(MID.x, MID.y + NEAR.add.h + 250);
  const n = new NearMonsters(MAP);
  const me = player(MID.x, MID.y);
  n.join(me, mobs);
  assert.deepEqual(seen(n, "me", mobs), [], "นอกกล่องเพิ่ม");
  assert.equal(n.setAuto(me, { x: MID.x, y: MID.y, r: NEAR.add.h + 200 }, 1000), true);
  assert.equal(n.setAuto(me, { x: MID.x, y: MID.y, r: NEAR.add.h + 300 }, 1200), false, "ถี่เกิน");
  assert.equal(n.autoOf("me")?.r, NEAR.add.h + 200);
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), [ring.id], "ในรัศมี + 100");
  assert.equal(n.setAuto(me, { x: "bad" }, 1300), false, "ผิดรูปไม่รับ และพื้นที่เดิมยังอยู่");
  assert.ok(n.autoOf("me"));
  // เดินห่างจุดเริ่มเกิน 2500: ไม่ใช้วง (มอนตัวนี้พ้นกล่องเอาออกด้วย)
  const away = player(MID.x + 1900, MID.y - 1800);
  assert.ok(Math.hypot(1900, 1800) > NEAR.auto.anchorMax);
  round(n, [away], mobs);
  assert.deepEqual(seen(n, "me", mobs), []);
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), [ring.id], "กลับมาใกล้จุดเริ่ม");
  assert.equal(n.setAuto(me, {}, 1301), true, "ปิดรับเสมอแม้ถี่");
  assert.equal(n.autoOf("me"), undefined);
  ring.state.y = MID.y + NEAR.drop.h + 10;
  round(n, [me], mobs);
  assert.deepEqual(seen(n, "me", mobs), []);
  assert.equal(n.setAuto(player(1, 1, "nobody"), { x: 1, y: 1, r: 100 }, 5000), false, "คนที่ไม่มีมุมมองไม่รับ");
});

test("G18.69 ออกจากห้องทิ้งมุมมองและพื้นที่ AUTO · เข้าใหม่ได้มุมมองใหม่", () => {
  const { mobs, mob } = world();
  mob(MID.x, MID.y);
  const n = new NearMonsters(MAP);
  const me = player(MID.x, MID.y);
  const first = n.join(me, mobs);
  n.setAuto(me, { x: MID.x, y: MID.y, r: 300 }, 0);
  n.leave("me");
  assert.equal(n.viewOf("me"), undefined);
  assert.equal(n.autoOf("me"), undefined);
  const again = n.join(me, mobs);
  assert.notEqual(again, first);
  assert.equal(seen(n, "me", mobs).length, 1);
  n.leave("ghost"); // ไม่มีที่นั่ง: ไม่ล้ม
});
