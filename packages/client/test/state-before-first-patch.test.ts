// (G10.65 แชมป์ 25 ธ.ค. 2026) Colyseus สร้างวัตถุสถานะห้องก่อนได้ข้อมูลชุดแรก: ระหว่างเปลี่ยนแมพ state มีแล้วแต่ players / monsters / drops ยังไม่มี
// โค้ดที่ทำงานทุกเฟรมแล้วอ่าน state?.players.get(…) จะโยน error กลางเฟรม ลูปเกมหยุด และจอโหลดค้างที่ 0% (เจอจริงตอนลองเควสครูนาเดีย)
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src", import.meta.url));

test("no client code reads room lists as state?.players.x: the lists can be missing before the first patch", () => {
  const bad: string[] = [];
  for (const name of readdirSync(SRC, { recursive: true, encoding: "utf8" })) {
    if (!name.endsWith(".ts")) continue;
    readFileSync(join(SRC, name), "utf8").split("\n").forEach((line, i) => {
      if (/state\?\.(players|monsters|drops)\.\w/.test(line)) bad.push(`${name}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, [], "ใช้ state?.players?.get(…) แทน");
});
