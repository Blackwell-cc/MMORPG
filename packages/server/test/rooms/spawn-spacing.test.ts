// (G6.83 แชมป์ ทีม H 23 ธ.ค. 2026) จุดเกิดมอนทุกแมพ: ไม่มีสองตัวเกิดทับกัน (ศูนย์กลางห่างอย่างน้อยรัศมีสองตัวรวมกัน = ตัวกว้างหนึ่งตัว)
// เปิดห้องจริงทุกชนิดที่ FieldRoom.ts ส่งออก ค่าแบบออนไลน์ (ทุ่งใบอ่อนเปิดชุดเควสหลัก แมพฟาร์มเปิดจุดเพิ่ม) · แมพใหม่ที่เพิ่มทีหลังถูกตรวจด้วยเอง
// ที่มา: ป่ารากอำพัน ภูตรากหัวใจ Lv 40 ตัวที่ 2 กับ Lv 41 ตัวที่ 2 เกิดห่างกัน 32 px (ทีม D เห็นในเบราว์เซอร์)
import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import * as rooms from "../../src/rooms/FieldRoom.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";

const FIELD_ROOMS = Object.entries(rooms).filter(
  ([, v]) => typeof v === "function" && (v === rooms.FieldRoom || v.prototype instanceof rooms.FieldRoom),
) as [string, typeof rooms.FieldRoom][];

test("ทุกแมพ: ไม่มีมอนสองตัวเกิดทับกัน", async (t) => {
  assert.ok(FIELD_ROOMS.length >= 7, `ห้องสนาม ${FIELD_ROOMS.length}`);
  const app = createServer(memorySaves(t));
  for (const [name, klass] of FIELD_ROOMS) app.define(`spacing-${name}`, klass);
  const server = await bootFreePort(app);
  t.after(() => server.shutdown());
  t.after(resetFieldRoomConfig);
  configureFieldRoom({ questLevelBands: true, manualClock: { t: 1_000_000 } });
  const counted: string[] = [];
  for (const [name] of FIELD_ROOMS) {
    const room = (await server.createRoom(`spacing-${name}`, {})) as any;
    const homes = [...room.state.monsters.keys()].map((id: string) => {
      const m = room.monster(id);
      return { id, x: m.site.x as number, y: m.site.y as number, r: m.def.bodyRadius as number };
    });
    if (homes.length) counted.push(`${room.fieldLayout.id} ${homes.length}`);
    for (let i = 0; i < homes.length; i++) {
      for (let j = i + 1; j < homes.length; j++) {
        const a = homes[i]!;
        const b = homes[j]!;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(d >= a.r + b.r, `${room.fieldLayout.id}: ${a.id} กับ ${b.id} ห่าง ${d.toFixed(0)} px น้อยกว่า ${a.r + b.r}`);
      }
    }
  }
  // ทุ่งใบอ่อน + 6 แมพฟาร์มมีมอน
  for (const id of ["meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01", "caravan-camp-01", "windmill-bluff-01", "amber-root-01"]) {
    assert.ok(counted.some((c) => c.startsWith(`${id} `)), `${id} ไม่มีมอน (${counted.join(", ")})`);
  }
});
