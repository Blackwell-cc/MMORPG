// (G8.21 ส่วนชื่อ · แชมป์ 16 ธ.ค. 2026) ชื่อคนในเมืองตาม data/Town/cast.md ที่เจ้าของยืนยัน (G8.24)
import { test } from "node:test";
import assert from "node:assert/strict";
import { NPCS, NPC_BY_ID } from "../../src/data/npcs.ts";
import { SERVICE_NPC_NAMES, STORY_NPC_NAMES, npcInSentence, npcLabel, type ServiceNpcId } from "../../src/data/npc-names.ts";
import { FIRST_STEPS_QUEST } from "../../src/data/quests.ts";

/** ลำดับ 01–13 ใน cast.md (ชื่อ, หน้าที่) · 14–20 เป็นร่างเนื้อเรื่อง */
const CAST_01_13: Record<number, [string, string]> = {
  1: ["มีนา", "เจ้าหน้าที่กิลด์"],
  2: ["พริม", "แม่ค้าน้ำยา"],
  3: ["โทบี้", "พ่อค้ารับซื้อของ"],
  4: ["นาเดีย", "ครูฝึก"],
  5: ["บรอน", "ช่างตีเหล็ก"],
  6: ["เรน", "เจ้าหน้าที่คลัง"],
  7: ["ลินดา", "เจ้าของโรงเตี๊ยม"],
  8: ["ไอริส", "นักสมุนไพร"],
  9: ["ฟิน", "คนดูแลคอกม้า"],
  10: ["อ็อตโต", "ยามหน้ากิลด์ 1"],
  11: ["เลโอ", "ยามหน้ากิลด์ 2"],
  12: ["เคน", "ยามประตูเมือง 1"],
  13: ["นีล", "ยามประตูเมือง 2"],
};
const STORY_DRAFTS = ["ไค", "ลูน่า", "เซน", "เร็กซ์", "เอวา", "โนอา", "เวก้า"];

test("G8.21: 5 จุดบริการได้ชื่อและหน้าที่ตรงลำดับใน cast.md ผูกกับรหัส NPC เดิม", () => {
  assert.deepEqual(
    Object.entries(SERVICE_NPC_NAMES).map(([id, c]) => [id, c.no, c.name, c.role]),
    [
      ["guild-clerk", 1, "มีนา", "เจ้าหน้าที่กิลด์"],
      ["potion-seller", 2, "พริม", "แม่ค้าน้ำยา"],
      ["town-buyer", 3, "โทบี้", "พ่อค้ารับซื้อของ"],
      ["smith", 5, "บรอน", "ช่างตีเหล็ก"],
      ["storage-clerk", 6, "เรน", "เจ้าหน้าที่คลัง"],
    ],
  );
  for (const c of Object.values(SERVICE_NPC_NAMES)) assert.deepEqual([c.name, c.role], CAST_01_13[c.no], `ลำดับ ${c.no} ตรง cast.md`);
});

test("G8.21: ป้ายในเกมเป็น \"ชื่อ · หน้าที่\" ทั้งบนหัว หน้าคุยและชื่อร้าน (ชื่อ NPC ชุดเดียว)", () => {
  for (const id of Object.keys(SERVICE_NPC_NAMES) as ServiceNpcId[]) {
    const npc = NPC_BY_ID.get(id);
    assert.ok(npc, `มี NPC ${id}`);
    assert.equal(npc.name, npcLabel(id));
    assert.ok(npc.name.endsWith(` · ${SERVICE_NPC_NAMES[id].role}`), `${id} คงคำบอกหน้าที่ไว้ให้ตามหาร้านได้`);
  }
  assert.equal(npcLabel("guild-clerk"), "มีนา · เจ้าหน้าที่กิลด์");
  assert.equal(NPC_BY_ID.get("quest-board")?.name, "กระดานภารกิจ", "กระดานไม่ใช่คน ชื่อเดิม");
});

test("G8.21: เป้าภารกิจแรกเรียกชื่อเจ้าหน้าที่กิลด์", () => {
  assert.equal(npcInSentence("guild-clerk"), "มีนา เจ้าหน้าที่กิลด์");
  assert.equal(FIRST_STEPS_QUEST.objective, "คุยกับมีนา เจ้าหน้าที่กิลด์");
});

test("G8.21: ชื่อร่างเนื้อเรื่อง 14–20 ไม่อยู่ในเกม · คนที่ยังไม่มีป้ายหรือหน้าคุยไม่ได้ชื่อ", () => {
  const all = NPCS.map((n) => n.name).join("|") + "|" + FIRST_STEPS_QUEST.objective;
  // (G10.64 · 25 ธ.ค.) ไคและลูน่าเข้าเกมแล้วเพราะเควสหลักให้ไปคุย (STORY_NPC_NAMES) · ที่เหลือยังเป็นร่าง
  const inGame = new Set<string>(Object.values(STORY_NPC_NAMES).map((c) => c.name));
  assert.deepEqual([...inGame].sort(), ["นาเดีย", "ลูน่า", "ไค"].sort()); // (G10.65) นาเดีย = ลำดับ 04 ไม่ใช่ร่าง
  for (const name of STORY_DRAFTS.filter((n) => !inGame.has(n))) assert.ok(!all.includes(name), `${name} ยังเป็นร่าง`);
  // ยามเป็นตัวประกอบ ไม่มีป้ายในเกม: ชื่ออ็อตโต เลโอ เคน นีล ยังไม่ใส่ (cast.md ใช้รหัสจริงเฉพาะ 5 จุดบริการ)
  for (const n of NPCS.filter((x) => x.role === "ambient")) {
    for (const [name] of Object.values(CAST_01_13)) assert.ok(!n.name.includes(name), `${n.id} ยังไม่ได้ชื่อ ${name}`);
  }
});
