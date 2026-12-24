// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) ชุดชิ้นของโครง Warrior ตามบิตชุด ย้ายมาจาก warrior-rig.ts โดยไม่แก้เนื้อหา (warrior-rig.ts ส่งต่อเหมือนเดิม)
// ไฟล์นี้เบา: ภาพตัวละครในหน้าเลือกตัวละคร (mage-art.ts drawPortrait) ใช้ได้โดยไม่ดึงตัววาด Warrior ทั้งตัว
// ที่ดึงท่าตี การชนแมพ และข้อมูลแมพทุกแมพ (~280 kB บีบอัด) มาด้วย
import { hasMain, hasOff } from "../../logic/warrior-look.ts";

export function warriorKit(bits: number) {
  return {
    head: "none", body: bits & 1 ? "wolf" : "armor", legs: bits & 2 ? "wolf" : "linen",
    "right-hand": bits & 4 ? "wolf" : hasMain(bits) ? "blade" : "none",
    "left-hand": bits & 8 ? "wolf" : hasOff(bits) ? "shield" : "none",
  };
}
