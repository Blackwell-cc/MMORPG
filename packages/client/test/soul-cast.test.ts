// (G12.48 G15.89 แชมป์ 2 ม.ค. 2027) สกิล Soul Binder บนแถบกลางและใน AUTO
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
import { castableSkills } from "@upclass/shared/data/class-books.ts";
import { isSoulSkill, SOUL_BUSY, SOUL_REACH, soulBusyMs, soulCastNow, soulReach, soulReady, type SoulState } from "../src/logic/soul-cast.ts";

const read = (url: string) => readFileSync(new URL(url, import.meta.url), "utf8");
const table = (src: string): Record<string, number> => Object.fromEntries(src.split(",").map((p) => p.split(":")).map(([k, v]) => ["soul." + k!.trim(), Number(v)]));

test("reach and swing times match the server's tables", () => {
  const server = read("../../server/src/rooms/soul/combat.mjs");
  const { ["soul.break"]: _bone, ...ranges } = table(server.match(/const ranges=\{([^}]+)\}/)![1]!);
  assert.deepEqual(SOUL_REACH, ranges);
  const lock = server.match(/actionEndsAt=t\+\(\{([^}]+)\}\[id\]\?\?(\d+)\)/)!;
  const channel = table(server.match(/castMs=\{([^}]+)\}/)![1]!);
  assert.deepEqual(SOUL_BUSY, { ...table(lock[1]!), ...channel });
  assert.equal(soulBusyMs("soul.grasp"), Number(lock[2]));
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
