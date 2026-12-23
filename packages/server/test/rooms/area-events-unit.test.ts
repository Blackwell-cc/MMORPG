// (G18.73 step 2, แชมป์ E 23 ธ.ค. 2026) ส่วนตัดสินของ src/rooms/area-events.ts แบบไม่เปิดห้อง
// - farFrom: ใครไม่ได้รับ (กล่องเพิ่ม กล่องเอาออก ได้รับเสมอ ไม่รู้ตำแหน่ง ไม่มีจุด)
// - ขนาดกล่องเอาออกพอสำหรับท่าเตือนของมอนทุกท่าในข้อมูล (ตรวจซ้ำทุกครั้งที่ข้อมูลมอนเปลี่ยน)
import { test } from "node:test";
import assert from "node:assert/strict";
import { MONSTER_TYPES, type MonsterAttackStep } from "@upclass/shared/data/slime.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { farFrom } from "../../src/rooms/area-events.ts";
import { NEAR } from "../../src/rooms/near-monsters.ts";

const MAP = { width: 8208, height: 4617 };
const at = (sessionId: string, x: number, y: number) => ({ sessionId, x, y });
const ids = (cs: { sessionId: string }[]) => cs.map((c) => c.sessionId).sort();

test("farFrom: กล่องเพิ่มรอบจุดกลางจอ · ห่างเกิน 1950 ในแกน x หรือ 1250 ในแกน y ไม่ได้รับ", () => {
  const clients = [at("near", 4000, 2300), at("x-edge-in", 4000 + 1950, 2300), at("x-out", 4000 + 1960, 2300), at("y-out", 4000, 2300 + 1260)];
  const pos = new Map(clients.map((c) => [c.sessionId, c]));
  const far = farFrom(clients, (sid) => pos.get(sid), MAP, { at: [{ x: 4000, y: 2300 }], always: () => false });
  assert.deepEqual(ids(far), ["x-out", "y-out"]);
});

test("farFrom: wide = กล่องเอาออก (ท่าเตือนของมอน) · ได้รับเสมอ · ไม่รู้ตำแหน่ง = ได้รับ · ไม่มีจุด = ทุกคน", () => {
  const clients = [at("mid", 4000 + 2100, 2300), at("far", 400, 400), at("always", 400, 4400), at("unknown", 0, 0)];
  const pos = new Map(clients.filter((c) => c.sessionId !== "unknown").map((c) => [c.sessionId, c]));
  const reach = { at: [{ x: 4000, y: 2300 }], always: (sid: string) => sid === "always" };
  assert.deepEqual(ids(farFrom(clients, (sid) => pos.get(sid), MAP, reach)), ["far", "mid"], "กล่องเพิ่ม: mid ห่าง 2100 ไม่ได้");
  assert.deepEqual(ids(farFrom(clients, (sid) => pos.get(sid), MAP, { ...reach, wide: true })), ["far"], "กล่องเอาออก: mid ได้");
  assert.deepEqual(farFrom(clients, (sid) => pos.get(sid), MAP, { at: [], always: () => false }), []);
});

test("farFrom: จุดใดจุดหนึ่งของเหตุการณ์อยู่ในกล่องก็พอ (ผู้ทำไกล แต่เป้าหรือปลายกระสุนใกล้)", () => {
  const clients = [at("watcher", 1000, 1000)];
  const reach = { at: [{ x: 7000, y: 4000 }, { x: 1500, y: 1100 }], always: () => false };
  assert.deepEqual(farFrom(clients, (sid) => (sid === "watcher" ? clients[0] : undefined), MAP, reach), []);
});

test("farFrom: ขอบแมพ จุดกลางกล่องดันเข้าในแมพเหมือนกล้อง (ยืนชิดขอบยังเห็นฝั่งในแมพกว้างเท่าเดิม)", () => {
  // ยืนที่ x 100: จุดกลางกล่องคือ x 1590 · เหตุการณ์ที่ x 3500 ห่างจุดกลาง 1910 ได้รับ (ห่างตัวจริง 3400)
  const clients = [at("edge", 100, 2300)];
  const far = farFrom(clients, () => clients[0], MAP, { at: [{ x: 3500, y: 2300 }], always: () => false });
  assert.deepEqual(far, []);
});

test("กล่องเอาออกพอสำหรับท่าเตือนทุกท่า: วงท่า + พุ่ง + ตัวผู้เล่น + ระยะที่ผู้เล่นไปได้ระหว่างเตือน < ครึ่งกล่องแกนสั้น", () => {
  let worst = { move: "", need: 0 };
  for (const def of Object.values(MONSTER_TYPES)) {
    const steps: MonsterAttackStep[] = [...def.attackCycle, ...(def.followup ? [def.followup] : [])];
    for (const s of steps) {
      const m = s.move;
      const beat = m.beats[0];
      if (!beat) continue;
      // วงท่าไกลสุดจากตัวมอน: วงกลมใช้รัศมี กรวยใช้ระยะ สี่เหลี่ยมใช้มุมไกลสุด ท่าชนใช้ระยะชน
      const area = m.targeting === "circle" ? (m.radius ?? beat.reach) : m.targeting === "rect" ? Math.hypot(beat.reach, (m.width ?? 48) / 2) : beat.reach;
      const charge = s.motion?.kind === "charge" ? s.motion.distance : s.motion?.kind === "hop-back" ? s.motion.distance : 0;
      // ผู้เล่นเดินเร็วขึ้น 50% (เผื่อบัฟ) และพุ่งได้ทุกครั้งที่คูลดาวน์หมดในช่วงเตือน
      const travel = (PLAYER.walkSpeed * 1.5 * beat.atMs) / 1000 + (1 + Math.floor(beat.atMs / DASH.cooldownMs)) * DASH.distance;
      const need = area + charge + PLAYER.bodyRadius + travel;
      if (need > worst.need) worst = { move: m.moveId, need };
    }
  }
  assert.ok(worst.need > 0, "มีท่ามอนในข้อมูล");
  assert.ok(worst.need < Math.min(NEAR.drop.w, NEAR.drop.h), `${worst.move} ต้องการ ${Math.round(worst.need)} px เกินครึ่งกล่องเอาออก ${NEAR.drop.h}`);
});
