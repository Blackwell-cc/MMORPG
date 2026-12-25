// (G7.120 · แชมป์ ทีม H 26 ธ.ค. 2026) เสื้อผ้าบนตัวของทุกอาชีพ: ชั้นชุดที่สวม ชุด Novice B หรือชุดประจำอาชีพคลาส 1
// ชุดประจำอาชีพ (เกราะ Warrior · เสื้อเขียวกับผ้าคลุม Archer · เสื้อคลุมน้ำเงิน Mage) อยู่ในโครงของแต่ละอาชีพแล้ว
// และเป็นชุดเดียวกับภาพคลาส 1 ในหน้าเส้นทางอาชีพ · โครงวาดชุดนี้เมื่อช่องนั้นไม่มีชั้นชุดมาทับ
//   ช่องว่าง = Novice B ทุกอาชีพ (G7.98 เจ้าของรับ) · สวมเสื้อหรือกางเกงที่ไม่มีภาพของตัวเอง = ชุดประจำอาชีพ
//   ยังเป็น Novice = Novice B เสมอ
import { stockOn } from "../../logic/warrior-look.ts";
import { noviceLayers } from "./novice-outfit.mjs";

type Existing = Parameters<typeof noviceLayers>[0];

export function classLayers(existing: Existing, bits: number, novice = false): ReturnType<typeof noviceLayers> {
  const layers = noviceLayers(existing, bits);
  if (novice) return layers;
  if (stockOn(bits, "body")) layers.chest = layers.arm = layers.hand = undefined;
  if (stockOn(bits, "legs")) layers.legs = undefined;
  return layers;
}
