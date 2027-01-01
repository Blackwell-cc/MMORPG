// กติกาชื่อตัวละคร G1.2 (แชมป์ 16 ธันวาคม 2026) · ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าตั้งชื่อของทีมหน้าจอ
import { test } from "node:test";
import assert from "node:assert/strict";
import { NPCS } from "../../src/data/npcs.ts";
import {
  isReservedName,
  normalizePlayerName,
  PLAYER_NAME_MAX,
  PLAYER_NAME_MAX_CODE_POINTS,
  playerNameCodePoints,
  playerNameKey,
  playerNameLength,
  playerNameLookKey,
  playerNameProblem,
} from "../../src/rules/player-name.ts";

test("จัดรูป: ตัดช่องว่างหัวท้าย ช่องว่างข้างในเหลือ 1 ช่อง (รวมแท็บ ขึ้นบรรทัด ช่องว่างไม่ตัด) และ NFC", () => {
  assert.equal(normalizePlayerName("  Aster   Blade \t"), "Aster Blade");
  assert.equal(normalizePlayerName("นัก\n ล่า"), "นัก ล่า");
  assert.equal(normalizePlayerName("Café"), "Café");
});

test("ความยาวนับตัวที่เห็น: สระบน สระล่าง วรรณยุกต์ไทยไม่นับ · จุดรหัสนับทุกตัว", () => {
  assert.equal(playerNameLength("ผู้กล้า"), 4);
  assert.equal(playerNameCodePoints("ผู้กล้า"), 7);
  assert.equal(playerNameLength("น้ำใจ"), 4, "สระอำ (U+0E33) นับ ไม้โท (U+0E49) ไม่นับ");
  assert.equal(playerNameLength("กั กิ กี กึ กื กุ กู กฺ ก็ ก่ ก้ ก๊ ก๋ ก์ กํ ก๎"), 16 + 15, "ทุกเครื่องหมายในช่วงที่ตัดสินไม่นับ");
  assert.equal(playerNameLength("  Aster  "), 5);
  assert.equal(playerNameLength("Cafe\u0301"), 4, "NFC แล้วเหลือ 4 ตัว");
  assert.deepEqual([PLAYER_NAME_MAX, PLAYER_NAME_MAX_CODE_POINTS], [16, 32]);
});

test("ชื่อไทยเครื่องหมายเยอะแต่เห็นไม่เกิน 16 ตัว = ผ่าน · เกิน 32 จุดรหัส = too-long แม้เห็นไม่ถึง 16", () => {
  const long = "ผู้ยิ่งใหญ่แห่งทุ่งหญ้า";
  assert.deepEqual([playerNameLength(long), playerNameCodePoints(long)], [14, 23]);
  assert.equal(playerNameProblem(long), undefined);
  const fits = "กี่".repeat(10) + "ก";
  assert.deepEqual([playerNameLength(fits), playerNameCodePoints(fits)], [11, 31]);
  assert.equal(playerNameProblem(fits), undefined);
  const cap = "กี่".repeat(10) + "กี";
  assert.deepEqual([playerNameLength(cap), playerNameCodePoints(cap)], [11, 32]);
  assert.equal(playerNameProblem(cap), undefined, "32 จุดรหัสพอดี ผ่าน");
  const over = "กี่".repeat(11);
  assert.deepEqual([playerNameLength(over), playerNameCodePoints(over)], [11, 33]);
  assert.equal(playerNameProblem(over), "too-long");
  assert.equal(playerNameProblem("ก".repeat(16) + "่"), undefined, "16 ตัว + วรรณยุกต์ = ยังเห็น 16");
  assert.equal(playerNameProblem("ก".repeat(17)), "too-long");
});

test("ปัญหา: ว่าง · ยาวเกิน 16 · ตัวอักษรต้องห้าม · ผ่านได้ทั้งไทย อังกฤษ ตัวเลข ช่องว่าง - _ .", () => {
  assert.equal(playerNameProblem(""), "empty");
  assert.equal(playerNameProblem("   \t "), "empty");
  assert.equal(playerNameProblem("a".repeat(16)), undefined);
  assert.equal(playerNameProblem("a".repeat(17)), "too-long");
  assert.equal(playerNameProblem("ก".repeat(16)), undefined);
  for (const ok of ["Aster", "นักล่า", "ผู้กล้า", "Hero_01", "Mr. Slime", "ดาบ-เงิน", "Ünïcødé"]) assert.equal(playerNameProblem(ok), undefined, ok);
  for (const bad of ["<b>", "a@b", "😀hero", "a/b", "name​", "...", "-_-", "ab\u0000"]) assert.equal(playerNameProblem(bad), "bad-chars", JSON.stringify(bad));
  assert.equal(playerNameProblem("<" + "a".repeat(20)), "bad-chars", "ตัวอักษรต้องห้ามบอกก่อนยาวเกิน");
});

test("กุญแจชื่อซ้ำ: ไม่สนตัวพิมพ์และช่องว่าง", () => {
  assert.equal(playerNameKey(" ASTER  blade "), playerNameKey("aster blade"));
  assert.notEqual(playerNameKey("aster"), playerNameKey("aster2"));
  assert.equal(playerNameKey("ผู้กล้า"), "ผู้กล้า");
});

// ---------- (G1.36) ชื่อใหม่ที่ใช้หลอกคนอื่น ----------

test("G1.36 ชื่อธรรมดาทั้งไทย อังกฤษ และผสม ยังใช้ได้", () => {
  const ordinary = [
    "Aster", "Rowan", "Mira", "Kai", "Nova", "Leon", "Ivy", "Finn", "Hero_01", "Mr. Slime", "xXDragonXx", "Café Noir", "Ünïcødé", "O-Ren", "Zoë", "Sigma", "Badminton", "Pigman", "Gmork", "Systema",
    "ต้นกล้า", "ใบเตย", "ฟ้าใส", "สายลม", "ดาวเหนือ", "ทานตะวัน", "ลมหนาว", "ใบไม้", "ผู้กล้า", "นักล่า", "น้ำใจ", "น้ำผึ้ง", "นำ้ตาล", "สิทธิ์", "พันธุ์ดี", "จันทร์เจ้า", "กษัตริย์", "เคเบิ้ล", "ปี๊บ", "ก๋วยเตี๋ยว", "จ๋าจ้า", "โอ๊ยเจ็บ", "เด็กดี", "เก่งมาก", "ก็ได้", "ฤทธิ์เดช", "พฺรหฺม", "ผู้ยิ่งใหญ่แห่งทุ่งหญ้า",
    "มีนาคม", "เรนนี่", "พริมโรส", "น้องไค", "เเมวส้ม", "ดาบ-เงิน", "GG ครับ", "น้องFern", "Mark คนจริง", "สไลม์ no.1", "๑๒๓ ลุย", "Иван", "Ελένη", "さくら", "김민수", "हिंदी", "မြို့",
  ];
  assert.ok(ordinary.length >= 40);
  for (const name of ordinary) assert.equal(playerNameProblem(name), undefined, name);
  assert.equal(new Set(ordinary.map(playerNameLookKey)).size, ordinary.length, "ชื่อต่างกันไม่ชนกันเอง");
});

test("G1.36 ตัวที่มองไม่เห็น และเครื่องหมายซ้อนที่ภาษาไทยไม่ใช้ = bad-chars", () => {
  const hidden = ["\u3164", "Aster\u3164", "\u115F\u1160", "\uFFA0", "As\u200Bter", "Aster\u200D", "\u202Eretsa", "\u2066Aster", "Aster\u034F", "Aster\uFE0F", "A\u00ADster", "\u2800\u2800", "Aster\u{E0041}"];
  for (const name of hidden) assert.equal(playerNameProblem(name), "bad-chars", JSON.stringify(name));
  const stacked = ["ผู้้กล้า", "ก่่", "ก่้", "กิี", "กุู", "ก่ี", "ก็่", "ก์์", "า้", "เ่ก", "่ก", "Aster่", "A่dmin", "ก\u0301", "a\u0301\u0302\u0303", "1\u20DD", "Aster\u05B0", "น้ำ้"];
  for (const name of stacked) assert.equal(playerNameProblem(name), "bad-chars", name);
});

test("G1.36 G1.38 ชื่อทีมงาน = not-allowed และชื่อ NPC = taken แม้คั่นด้วยเว้นวรรค ขีด จุด หรือใช้ตัวหน้าตาเหมือน", () => {
  const staff = ["ระบบ", "แอดมิน", "แอด มิน", "แ-อ-ด-มิน", "แอดมินนิด", "ผู้ดูแล", "ผู้ ดูแล_ระบบ", "ทีมงาน", "ทีม.งาน 01", "GM", "gm", "G M", "G.M.", "GM01", "GM Nid", "Admin", "ADMIN_1", "a d m i n", "Administrator", "\u0410dmin", "\uFF21\uFF24\uFF2D\uFF29\uFF2E", "\u1D00\u1D05\u1D0D\u026A\u0274", "\u00C0dm\u0131n", "ADM\u0130N", "System", "S-y-s-t-e-m", "UPCLASS", "UP Class Online", "เเอดมิน"];
  for (const name of staff) assert.equal(playerNameProblem(name), "not-allowed", name);
  for (const name of ["ไค", "ไ ค", "มีนา", "มี-นา", "พริม", "โทบี้", "บรอน", "เรน", "ลูน่า", "นาเดีย"]) assert.equal(playerNameProblem(name), "taken", name);
  for (const npc of NPCS) assert.equal(isReservedName(npc.name.replace(" · ", " ")), true, `NPC ใหม่ต้องอยู่ในชื่อสงวน: ${npc.name}`);
  for (const name of ["ฟ้า", "วิน", "หยก", "ริน"]) assert.equal(playerNameProblem(name), undefined, `${name} เป็นชื่อเล่นทั่วไป ใช้ได้`);
});

test("G1.36 กุญแจหน้าตา: ชื่อที่มองเหมือนกันได้ค่าเดียวกัน · กุญแจในฐานข้อมูลไม่เปลี่ยน", () => {
  const same: [string, string][] = [
    ["Aster", "\u0410ster"],
    ["Aster", "ASTER"],
    ["Aster", "\uFF21ster"],
    ["Aster", "As\u200Bter"],
    ["Hope", "\u041D\u043E\u0440\u0435"],
    ["Zeta", "\u0396eta"],
    ["ผู้กล้า", "ผู้้กล้า"],
    ["กี่", "ก่ี"],
    ["น้ำ", "นำ้"],
    ["น้ำ", "น\u0E49\u0E4D\u0E32"],
    ["แมว", "เเมว"],
    ["มานา", "มๅนา"],
  ];
  for (const [a, b] of same) assert.equal(playerNameLookKey(a), playerNameLookKey(b), `${a} / ${b}`);
  assert.notEqual(playerNameLookKey("ผู้กล้า"), playerNameLookKey("ผู้กลา"));
  assert.notEqual(playerNameKey("Aster"), playerNameKey("\u0410ster"));
});
