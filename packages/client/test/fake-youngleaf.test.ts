// โหมดจำลอง (?fake=1) มีมอนทุ่งใบอ่อน 5 ชนิด ชนิดละ 2 ตัว · โล่ BREAK สตันใช้กติกาเดียวกับห้องจริง (G6.23 แชมป์)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { HitEvent, MonsterView } from "@upclass/shared";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_TYPES } from "@upclass/shared/data/youngleaf.ts";
import { SHIELD_FLOW } from "@upclass/shared/data/group-combat.ts";
import { FakeLink } from "../src/fake/fake-link.ts";

interface FakeInternals {
  monsters: Map<string, MonsterView>;
  brains: Map<string, { typeId: string; strike?: unknown }>;
  damageMonster(m: MonsterView, damage: number, critical: boolean, by: string, actionId: string, hitIndex: number): void;
}

test("โหมดจำลอง: สไลม์ 10 ตัวเดิม + มอนทุ่งใบอ่อนชนิดละ 2 · HP โล่จริง · โล่แตกยกเลิกท่าง้างและสตัน", async (t) => {
  const link = new FakeLink({ name: "ทดสอบมอน", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const server = (link as unknown as { server: FakeInternals }).server;
  const all = [...server.monsters.values()];
  assert.equal(all.filter((m) => m.typeId === "slime.leaf").length, 10);
  assert.equal(all.filter((m) => m.typeId === "slime.leaf" && m.shieldMax).length, 0, "สไลม์จำลองคงเดิม ไม่มีโล่");
  for (const type of YOUNGLEAF_TYPES) {
    const mine = all.filter((m) => m.typeId === type.typeId);
    assert.equal(mine.length, 2, type.typeId);
    for (const m of mine) {
      assert.equal(m.maxHp, type.maxHp);
      assert.equal(m.shieldMax, type.shield!.max);
      assert.equal(m.shield, type.shield!.max);
    }
  }

  const hits: HitEvent[] = [];
  link.on("hit", (h) => hits.push(h));
  const crab = all.find((m) => m.typeId === "crab.pebble")!;
  const def = MONSTER_TYPES["crab.pebble"]!.shield!;
  server.brains.get(crab.id)!.strike = { pending: true };
  // (G3.10) ดาเมจแบ่งลงโล่ SHIELD_FLOW.splitPct: ฮิตต้องใหญ่พอให้ส่วนของโล่ถึงเต็มโล่ ส่วนที่เหลือลงเลือด
  const big = Math.ceil((def.max * 100) / SHIELD_FLOW.splitPct) + 7;
  server.damageMonster(crab, big, false, "player-self", "x1", 0);
  assert.equal(crab.shield, 0);
  assert.equal(crab.mode, "stunned");
  assert.ok((crab.stunUntil ?? 0) > 0);
  assert.equal(server.brains.get(crab.id)!.strike, undefined, "โล่แตกระหว่างง้าง = ยกเลิกท่า");
  assert.equal(crab.hp, crab.maxHp - (big - def.max));
  link.start();
  const started = Date.now();
  while (!hits.some((h) => h.targetId === crab.id) && Date.now() - started < 2000) await new Promise((r) => setTimeout(r, 5));
  const hit = hits.find((h) => h.targetId === crab.id)!;
  assert.equal(hit.broke, true);
  assert.equal(hit.absorbed, def.max);
  assert.equal(hit.damage, big, "damage = ส่วนโล่ + ส่วน HP");
  assert.equal(hit.stunUntil, crab.stunUntil);

  // ระหว่างสตันได้โบนัส
  server.damageMonster(crab, 10, false, "player-self", "x2", 0);
  assert.equal(crab.hp, crab.maxHp - (big - def.max) - Math.round((10 * (100 + def.bonusPct)) / 100));
});
