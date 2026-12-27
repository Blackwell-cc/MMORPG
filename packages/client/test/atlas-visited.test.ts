// (G9.107 เจ้าของสั่ง 27 ธ.ค. 2026) แผนที่โลก: เดินอัตโนมัติไปแมพที่เคยไป เลือกทางที่ผ่านแต่แมพที่เคยไปก่อน
import { test } from "node:test";
import assert from "node:assert/strict";
import { atlasMapIds, atlasRoute } from "../src/ui/atlas.ts";

type Key = keyof typeof atlasMapIds;
const all = (Object.keys(atlasMapIds) as Key[]).filter((k) => atlasRoute("c", k).length > 0);

test("ทางผ่านเฉพาะแมพที่อนุญาต ปลายทางไม่ต้องอยู่ในรายการ · ไม่มีทาง = ว่าง", () => {
  assert.ok(all.length > 1, "มีแมพที่เดินถึงได้");
  for (const k of all) {
    const short = atlasRoute("c", k);
    assert.deepEqual(atlasRoute("c", k, () => true), short);
    const only = new Set(short);
    assert.deepEqual(atlasRoute("c", k, (x) => only.has(x)), short, "เคยไปทุกแมพบนทางสั้นสุด = ทางเดิม");
    const none = atlasRoute("c", k, () => false);
    if (short.length > 2) assert.deepEqual(none, [], `${k}: ทุกทางต้องผ่านแมพที่ยังไม่เคยไป`);
    else assert.deepEqual(none, short, `${k}: ติดเมือง เดินตรงได้เลย`);
  }
});
