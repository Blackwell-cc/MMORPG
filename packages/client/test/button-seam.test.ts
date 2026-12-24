// (G5.82 แชมป์ 25 ธ.ค.) เส้นพาดกลางปุ่ม วางแต้ม / ล้างแผน / ยืนยันอัปสกิล (และปุ่มยืนยันของร้าน D2)
// สาเหตุ: กรอบ 9 ส่วน (border-image) ตอนหน้าต่างย่อขยายด้วย scale ที่ไม่เป็นเลขเต็ม ขอบแต่ละชิ้นโปร่งบางส่วน พื้นมืดลอดเป็นเส้น
// แก้: รองภาพเดียวกันแบบยืดเต็มปุ่มไว้ใต้กรอบทุกปุ่มที่ใช้กรอบ 9 ส่วนแบบนี้ · ไม่แก้ไฟล์ภาพ
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { D2_CONFIRM_FILL, D2_CONFIRM_IMAGE } from "../src/art/ui/v86-art.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");

test("ปุ่มยืนยัน D2: กรอบ 9 ส่วนทุกสถานะมีภาพเดียวกันยืดรองข้างใต้", () => {
  assert.ok(D2_CONFIRM_IMAGE("next.png").startsWith(D2_CONFIRM_FILL("next.png")), "ภาพรองเป็นไฟล์เดียวกับกรอบ");
  const shop = read("src/ui/shop-d2.ts");
  assert.match(shop, /\.d2-confirm::before\{[^}]*border-image:var\(--d2-next\);background:var\(--d2-next-fill\) 0 0\/100% 100% no-repeat border-box\}/);
  assert.match(shop, /\.d2-confirm:hover:not\(:disabled\)::before\{border-image:var\(--d2-next-hover\);background-image:var\(--d2-next-hover-fill\)\}/);
  assert.match(shop, /\.d2-confirm:active:not\(:disabled\)::before\{border-image:var\(--d2-next-pressed\);background-image:var\(--d2-next-pressed-fill\)\}/);
  // ทุกที่ที่ตั้งภาพปุ่มยืนยันใช้ตัวช่วยเดียวกัน (ตั้งทั้งกรอบและภาพรอง)
  for (const f of ["src/ui/shop-d2.ts", "src/ui/skill-frame.ts"]) {
    assert.doesNotMatch(read(f), /setProperty\("--d2-next/, `${f} ไม่ตั้งเองทีละค่า`);
    assert.match(read(f), /setD2ConfirmArt\(/, f);
  }
});

test("ปุ่มล้างแผนและยืนยันอัปสกิล: ภาพเดียวกันยืดรองใต้กรอบ", () => {
  const css = read("src/ui/skill-window.ts");
  for (const [cls, art] of [["skw-reset", "btn-secondary"], ["skw-confirm", "btn-primary"]]) {
    const rule = css.match(new RegExp(`^\\.${cls}\\{[^\\n]*\\}`, "m"))?.[0] ?? "";
    assert.match(rule, new RegExp(`border-image:url\\("\\$\\{v109Art\\("${art}"\\)\\}"\\) 0 36 fill`), `${cls} กรอบเดิม`);
    assert.match(rule, new RegExp(`background:url\\("\\$\\{v109Art\\("${art}"\\)\\}"\\) 0 0/100% 100% no-repeat border-box`), `${cls} ภาพรอง`);
  }
});
