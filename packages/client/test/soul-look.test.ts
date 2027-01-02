// (G7.220 แชมป์ 2 ม.ค. 2027) หน้าแฟชั่นและภาพตัวละครทุกหน้าเป็นอาชีพของผู้เล่นเอง: ไล่จากรายชื่ออาชีพ เพิ่มอาชีพใหม่แล้วลืมตัววาด = ไม่ผ่าน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JOB_NAMES } from "@upclass/shared/avatar.ts";
import { NEW_YEAR_ANTLERS, SOUL_CROWN, fashionGear } from "@upclass/shared/fashion.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { lookBits, stockOn } from "../src/logic/warrior-look.ts";

const jobs = Object.keys(JOB_NAMES) as (keyof typeof JOB_NAMES)[];

test("every class has its own way in the portrait painter (Warrior is the fallback)", () => {
  const source = readFileSync(new URL("../src/ui/character-painter.ts", import.meta.url), "utf8");
  for (const job of jobs) if (job !== "warrior") assert.match(source, new RegExp(`job\\s*===\\s*"${job}"`), `${job} ถูกวาดเป็น Warrior`);
});

test("the class 1 costume belongs to the player's own class and keeps the head and the hands", () => {
  const worn = { head: "hat.leather-cap", body: "wt-coat", legs: "wt-legs", "right-hand": "sb-gear-solar-scythe", "fashion-head": NEW_YEAR_ANTLERS };
  for (const job of jobs) {
    const look = fashionGear(worn, { enabled: true, preset: 1, hidden: 0 }, job) as Record<string, string>, bits = lookBits(look as never);
    assert.equal(look.head, NEW_YEAR_ANTLERS);
    assert.equal(look["right-hand"], worn["right-hand"]);
    if (job === "novice") continue; // Novice B มีภาพของตัวเอง
    assert.ok(stockOn(bits, "body") && stockOn(bits, "legs"), `${job}: ชุดประจำอาชีพต้องมาจากโครงของอาชีพ`);
    if (job === "soul-binder") for (const slot of ["body", "legs"] as const) assert.deepEqual([look[slot], equipmentOf(look[slot]!)?.slot], [`sb-gear-requiem-${slot}`, slot]);
  }
  assert.equal((fashionGear({ "fashion-head": SOUL_CROWN } as Record<string, string>, { enabled: true, preset: 0, hidden: 0 }, "soul-binder") as Record<string, string>).head, SOUL_CROWN);
});
