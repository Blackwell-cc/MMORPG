// (G12.48 G15.89 แชมป์ 2 ม.ค. 2027) สกิล Soul Binder บนแถบกลางและใน AUTO
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
import { castableSkills } from "@upclass/shared/data/class-books.ts";
import { isSoulSkill, soulBusyMs, soulCastNow, soulReach, soulReady, type SoulState } from "../src/logic/soul-cast.ts";

const read = (url: string) => readFileSync(new URL(url, import.meta.url), "utf8");

test("reach and swing times are the server's own tables", () => {
  const server = read("../../server/src/rooms/soul/combat.mjs");
  assert.match(server, /import \{castMs,ranges,recoveryMs\} from "@upclass\/shared\/data\/soul-timing\.mjs"/);
  assert.match(server, /rt\.actionEndsAt=t\+recoveryMs\(id\)/);
  assert.equal(soulReach("soul.grasp"), 520);
  assert.equal(soulReach("soul.keeper"), 132, "ไม่ต้องมีเป้า: ใช้เมื่อสู้อยู่ใกล้ตัว");
  assert.deepEqual(["soul.rend", "soul.ward", "soul.grasp"].map(soulBusyMs), [1195, 1200, 370]);
  for (const s of castableSkills("soul-binder")) assert.ok(soulReach(s.id) > 0 && soulBusyMs(s.id) >= 300, s.id);
});

const state = (more: Partial<SoulState> = {}): SoulState => ({ r: { hook: 3, grasp: 1 }, ready: {}, souls: 2, events: [], ...more });

test("a skill is ready only when learned, off cooldown, paid for with souls and not channelling", () => {
  assert.ok(soulReady("soul.hook", 1, state(), 1000));
  assert.ok(!soulReady("soul.hook", 1, undefined, 1000), "ห้องยังไม่ส่งสถานะ");
  assert.ok(!soulReady("soul.recall", 3, state(), 1000), "ยังไม่เรียน");
  assert.ok(!soulReady("soul.hook", 1, state({ ready: { hook: 1001 } }), 1000), "ติดคูลดาวน์");
  assert.ok(!soulReady("soul.hook", 1, state({ souls: 0 }), 1000), "วิญญาณไม่พอ");
  assert.ok(!soulReady("soul.hook", 1, state({ events: [{ channel: 1200 }] }), 1000), "กำลังร่ายบัฟ");
  assert.ok(soulReady("soul.hook", 1, state({ events: [{ channel: 1200, finished: 900 }, { channel: 1200, cancel: true }] }), 1000));
});

test("a living soldier or a running buff is not paid for twice", () => {
  const all = { r: { keeper: 1, ward: 1, edge: 1 }, souls: 9 };
  for (const [id, now] of [["soul.keeper", { units: [{ hp: 1, until: 1500 }] }], ["soul.ward", { ward: { until: 1500 } }], ["soul.edge", { edge: { until: 1500 } }]] as const) {
    assert.ok(soulReady(id, 1, state({ ...all, units: [], ward: null, edge: null }), 1000), id);
    assert.ok(!soulReady(id, 1, state({ ...all, ...now }), 1000), id);
    assert.ok(soulReady(id, 1, state({ ...all, ...now }), 1500), id + " หมดแล้วใช้ใหม่ได้");
  }
  assert.ok(!soulReady("soul.keeper", 1, state({ ...all, units: [{ hp: 0, until: 1500 }, { hp: 5, until: 1200 }] }), 1100));
  assert.ok(soulReady("soul.keeper", 1, state({ ...all, units: [{ hp: 0, until: 1500 }] }), 1100), "ทหารล้มแล้ว");
});

test("a new cooldown in the room's state means the skill was cast", () => {
  assert.deepEqual(soulCastNow(undefined, state({ ready: { hook: 9 } })), [], "สถานะแรกหลังเข้าห้องไม่ใช่การร่าย");
  assert.deepEqual(soulCastNow(state({ ready: { hook: 9 } }), state({ ready: { hook: 9 } })), []);
  assert.deepEqual(soulCastNow(state({ ready: { hook: 9 } }), state({ ready: { hook: 90, scent: 70 } })), ["soul.hook"], "สกิลติดตัวไม่นับ");
});

test("only soul skills take this path", () => {
  for (const id of SOUL_SKILLS.keys()) assert.ok(isSoulSkill(id));
  for (const id of ["novice.slash", "warrior.skill1", undefined, "potion.hp-s"]) assert.ok(!isSoulSkill(id));
});

test("(G18.169) the game page never waits for a soul picture", () => {
  const dir = new URL("../src/art/soul/", import.meta.url), files = readdirSync(dir).filter((f) => /\.(mjs|ts)$/.test(f) && !f.includes(".d."));
  assert.ok(files.includes("paint.mjs") && files.includes("player.mjs"));
  for (const f of files) assert.doesNotMatch(read("../src/art/soul/" + f), /^await /m, f);
});
