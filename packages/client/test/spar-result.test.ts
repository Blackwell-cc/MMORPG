// (G11.99 G11.97) ผลประลอง เวลาถอยหลัง ช่วงห้ามใช้ท่า และที่ของป้ายผลบนจอสัมผัส
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SPAR, type SparState } from "@upclass/shared/sparring.ts";
import { sparClock, sparHeld, sparLeave, sparTone } from "../src/logic/spar-result.ts";
import { SparWards } from "../src/logic/spar-ward.ts";
import { NO_INSETS, sparResult, touchHud, touchZones } from "../src/logic/touch-hud.ts";

const spar = (more: Partial<SparState> = {}): SparState => ({
  x: 0, y: 0, start: 5000, end: 95000, winner: null,
  fighters: [{ sid: "a", hp: 100, maxHp: 100 }, { sid: "b", hp: 100, maxHp: 100 }],
  ...more,
});

test("G11.99 คนชนะเห็นชนะ คนแพ้เห็นแพ้ เสมอเห็นเสมอ ยังไม่จบไม่มีผล", () => {
  assert.deepEqual([sparTone(0, 0), sparTone(0, 1), sparTone(1, 1), sparTone("draw", 0), sparTone(null, 0)], ["win", "lose", "win", "draw", undefined]);
});

test("นาฬิกาประลองรองรับเกิน 60 วินาที", () => {
  const s = spar();
  assert.deepEqual([0, 5000, 34_100, 35_000, 36_000, 94_500, 99_000].map((t) => sparClock(s, t)), ["1:30", "1:30", "1:01", "1:00", "0:59", "0:01", "0:00"]);
});

test("G11.99 นับ 3 2 1 จากเวลาที่ได้ผล ไม่เกิน 3 ไม่ต่ำกว่า 1", () => {
  assert.equal(SPAR.result, 3000);
  assert.deepEqual([-200, 0, 900, 1000, 2000, 2999, 3400].map((t) => sparLeave(10_000, 10_000 + t)), [3, 3, 3, 2, 1, 1, 1]);
});

test("G11.99 ใช้ท่าไม่ได้ก่อนเริ่มและหลังได้ผล", () => {
  assert.equal(sparHeld(spar(), 4999), "wait");
  assert.equal(sparHeld(spar(), 5000), undefined);
  assert.equal(sparHeld(spar({ winner: 1 }), 20_000), "over");
  assert.equal(sparHeld(spar({ winner: "draw" }), 95_000), "over");
});

test("G11.97 G11.99 ฉากกันทุกทางส่งสกิลช่วงประกาศผล และไม่ห้าม Cleric ในประลอง", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  const body = (head: string) => scene.slice(scene.indexOf(head), scene.indexOf(head) + 700);
  for (const head of ["private castBreath(", "private queueArcher(", "private castSpell(", "private runMageQueue(", "private heldSwordSkill("]) assert.match(body(head), /this\.duelHeld/, head);
  assert.match(scene, /this\.arrival \|\| this\.duelHeld/);
  assert.doesNotMatch(scene, /ใช้ในการประลองไม่ได้/);
});

type Box = ReturnType<typeof sparResult>;
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
test("G11.99 ป้ายผลบนมือถือไม่ทับแถบเลือด แป้นเดิน และปุ่มสกิล ไม่ล้นจอ", () => {
  const sizes = [[393, 676], [360, 600], [375, 667], [360, 740], [430, 932], [360, 540], [844, 390], [600, 270], [640, 264], [740, 360], [812, 300], [932, 430]] as const;
  for (const [w, h] of sizes)
    for (const inset of w >= 812 ? [NO_INSETS, { t: 0, r: 44, b: 21, l: 44 }] : [NO_INSETS])
      for (const p of [50, 85, 110]) {
        const T = touchHud(w, h, p, inset);
        const box = sparResult(T, w, h, inset);
        const at = `${w}x${h} ${p}% ${JSON.stringify([inset, T.spar, box])}`;
        assert.ok(box.w >= 210 && box.h >= 104, `เล็กไป ${at}`);
        assert.ok(box.x >= inset.l && box.x + box.w <= w - inset.r && box.y + box.h <= h - inset.b, `ล้นจอ ${at}`);
        assert.ok(!hits(box, T.spar), `ทับแถบเลือด ${at}`);
        for (const z of touchZones(w, h, inset)) if (z.h > 60) assert.ok(!hits(box, z), `ทับปุ่มเล่น ${at} ${JSON.stringify(z)}`);
      }
});

test("G11.49 a beat past the damage cap (0 damage on a player) draws no number and keeps the earlier one", () => {
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r/g, "");
  const player = world.slice(world.indexOf("const readout = p.isSelf && this.isRanged(p.id)"));
  const stop = player.indexOf("if (spec.amount <= 0) return;");
  assert.ok(stop > 0 && stop < player.indexOf("p.hurt = {"));
});

test("G11.97 the shield on the duel strip follows the server's messages, in duel health", () => {
  const wards = new SparWards();
  const aid = (id: string, value: number, seconds = 0, bonus = "") => ({ kind: "aid" as const, actor: "a", target: "a", action: "x", id, point: { x: 0, y: 0 }, value, seconds, bonus });
  wards.aid(aid("cleric.shield", 200, 8), 1000);
  assert.equal(wards.of("a", 1000), Math.ceil(200 * SPAR.pvpMultiplier));
  assert.equal(wards.of("b", 1000), 0);
  wards.absorbed("a", 150);
  assert.equal(wards.of("a", 1000), Math.ceil(50 * SPAR.pvpMultiplier));
  wards.aid(aid("cleric.shield", 0, 0, "โล่เดิมแข็งแกร่งกว่า"), 1500);
  assert.ok(wards.of("a", 1500) > 0, "ขึ้นโล่ซ้ำที่อ่อนกว่า โล่เดิมยังอยู่");
  assert.equal(wards.of("a", 9000), 0, "ครบ 8 วินาที");
  wards.aid(aid("cleric.shield", 200, 8), 1000);
  wards.aid(aid("cleric.heart", 0, 0, "break"), 1200);
  assert.equal(wards.of("a", 1200), 0, "โล่แตก");
});
