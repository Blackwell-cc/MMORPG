// (G6.153 แชมป์ 31 ธ.ค. 2026) สวิตช์ราชินีเคียวเมเปิลชาด (UPCLASS_FOREST_QUEEN) ค่าเริ่มต้นปิด จนกว่าเจ้าของเลือกเลเวล (G6.142)
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FOREST_STAIRS } from "@upclass/shared/data/maps.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { QUEEN_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { GEAR_RECIPES, WORKSHOP } from "@upclass/shared/data/workshop.ts";
import { ROOM_STAIRS } from "@upclass/shared/data/world.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { calendarFor } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";

afterEach(() => resetFieldRoomConfig());
const ours = (id: string) => id.startsWith("fsq-");

test("the switch needs both the western fields and its own flag, and is off by default", () => {
  const read = (env: Record<string, string>) => {
    const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_")));
    const r = spawnSync(process.execPath, ["--import", "tsx", "-e",
      'import("@upclass/shared/data/west-access.ts").then(m=>console.log(m.QUEEN_OPEN))'],
      { env: { ...clean, ...env } as NodeJS.ProcessEnv, encoding: "utf8", cwd: fileURLToPath(new URL("../../", import.meta.url)) });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const west = { UPCLASS_HOLLOWWOOD: "1", UPCLASS_WEST_FIELDS: "1" };
  assert.equal(read({}), "false");
  assert.equal(read(west), "false");
  assert.equal(read({ UPCLASS_FOREST_QUEEN: "1" }), "false");
  assert.equal(read({ ...west, UPCLASS_FOREST_QUEEN: "1" }), "true");
});

test("recipes, monster list and forest drops show the Queen only when she is on", () => {
  assert.equal(GEAR_RECIPES.filter((r) => ours(r.output)).length, QUEEN_OPEN ? 8 : 0);
  assert.equal(WORKSHOP.filter((r) => r.ingredients.some((i) => ours(i.itemTypeId))).length, QUEEN_OPEN ? 10 : 0);
  assert.equal(Object.hasOwn(MONSTER_TYPES, "queen-maple"), QUEEN_OPEN);
  for (const m of Object.values(MONSTER_TYPES)) assert.ok(!fieldDrops(FOREST_STAIRS.id, m).some((d) => ours(d.itemTypeId)), m.typeId);
});

test("Forest Stairs calls the Queen only when she is on, even with a visit left in the save", { skip: !WEST_OPEN }, async () => {
  const services = createMemoryServices();
  const server = await bootFreePort(createServer(services));
  try {
    const clock = { t: 1_000_000 };
    configureFieldRoom({ manualClock: clock, random: () => 0.5, monsterBreak: true, arrivalGuardMs: 0 });
    const calendar = calendarFor(services, false, true);
    assert.ok(calendar.defeat(clock.t, "earlier-room", () => 0));
    delete calendar.owner;
    const saved = JSON.stringify(calendar.data);
    const room = (await server.createRoom(ROOM_STAIRS, {})) as unknown as FieldRoom;
    room.advance(60_010);
    assert.equal(!!room.monster("queen-maple"), QUEEN_OPEN);
    assert.equal(!!(room as any).oak, QUEEN_OPEN);
    if (!QUEEN_OPEN) {
      room.advance(600_000);
      assert.equal(JSON.stringify(calendar.data), saved, "ห้องไม่แตะปฏิทินที่ปิดไว้");
    }
  } finally {
    await server.cleanup();
    await server.shutdown();
  }
});
