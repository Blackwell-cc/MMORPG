# Warrior · โค้ดภาพตั้งโล่ V108

ชุดสำหรับทดลองเกม UPCLASS Online ใช้ `warrior.guard` ร่วมกับอุปกรณ์สลับชิ้นบนโครง V99g

**ถ้าใช้ G5.19 อยู่แล้ว** ใช้ตัวนำเข้าของทีมใน `tools/sync-visual-v108.mjs` และคง `RigState.setWard` เดิม ตรวจด้วย `node tools/sync-visual-v108.mjs --check` ไม่ต้องเพิ่มตัววาดรอบสอง ไฟล์ [manifest](../../../previews/warrior-play-v108/manifest.json) บันทึกที่มา จังหวะ และ SHA-256 ของต้นฉบับ

**ถ้าต้องการไฟล์เดียว** ใช้ [guard-v108.mjs](guard-v108.mjs) กับ [guard-v108.d.mts](guard-v108.d.mts) ได้ทันที ไฟล์รันไทม์รวมโครง ฟังก์ชันวาด และเสียงสังเคราะห์รอบทดลอง ไม่มีการเรียกเซิร์ฟเวอร์และไม่มีสูตรความเสียหาย ตัวอย่าง TypeScript ต่อกับ `StrikeDef` และเวลาของฉาก

```ts
import { guardStrike, paintWard, warmGuard } from "./guard-v108.mjs";
import type { StrikeDef } from "./warrior-strikes.ts";

const guard: StrikeDef = guardStrike; // ลงทะเบียนด้วย guard.moveId
warmGuard(); // ครั้งเดียวตอนโหลด

// เรียกแยกชั้นก่อนและหลังวาดผู้เล่นแต่ละคน
function paintActive(
  ctx: CanvasRenderingContext2D, layer: "ground" | "front", nowS: number,
  actor: { wx: number; wy: number; alive: boolean; guardUntilMs: number; rank: number },
  serverNowMs: number, calm: boolean, castStartS?: number, hitAtS?: number
) {
  const remainingMs = actor.guardUntilMs - serverNowMs;
  if (!actor.alive || remainingMs <= 0) return;
  paintWard(ctx, layer, nowS, {
    x: actor.wx, y: actor.wy, rank: actor.rank,
    start: castStartS === undefined ? undefined : castStartS + guard.impact,
    until: nowS + remainingMs / 1000, hitAt: hitAtS
  }, calm);
}
```

ส่งเวลาเริ่มท่าของบัฟครั้งนั้นเท่านั้น เมื่อเข้าห้องกลางบัฟให้เว้น `castStartS` เพื่อแสดงออร่าช่วงคงที่ โดยไม่เล่นตราเปิดซ้ำ ใช้พิกัดเท้าเป็นพิกเซลโลก ออร่าตามผู้เล่นแม้เปลี่ยนท่าหรือหันหลัง ตั้ง `calm` ตามการลดการเคลื่อนไหว แยกเวลาสิ้นสุดบัฟจากคูลดาวน์ ปิดเสียงด้วยการตัดโหนดที่ `audio()` คืนมา

## ตรวจจากรากคลัง

```sh
node art/proposals/warrior-guard-v108/verify.mjs
node art/proposals/warrior-guard-v108/check-browser.mjs
```

ตรวจข้ามสองสาขาด้วย `node art/proposals/warrior-guard-v108/verify.mjs --pair <client-ref> <server-ref>` ใช้เฉพาะ commit ที่เชื่อถือได้และอยู่ในเครื่อง สคริปต์อ่านไฟล์จาก Git แล้วโหลดโมดูลท่ากับข้อมูลสกิลในหน่วยความจำ ไม่สลับสาขา ไม่แตะข้อมูลผู้เล่น เมื่อรวมทั้งสองฝั่งแล้วตรวจด้วย `--pair HEAD HEAD` ได้

ตรวจไฟล์ต้องมี dependencies จากรากคลัง ส่วนการตรวจ Canvas ใช้ Chrome และ Playwright ชุดเดียวกับ V108 ถ้าปรับต้นฉบับให้สร้างชุดอีกครั้งด้วย `node art/proposals/warrior-guard-v108/build.mjs --write` และปรับ commit อ้างอิงในสคริปต์กับตัวนำเข้าทีมให้ตรงกันก่อนส่งรุ่นใหม่

[ขอบเขตการส่งงานและการตรวจสองผู้เล่น](../../../coord/warrior-guard-kit-v108.md)
