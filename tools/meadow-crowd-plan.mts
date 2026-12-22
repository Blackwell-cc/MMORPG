// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) คำนวณจุดเกิดมอนเพิ่มของทุ่งใบอ่อน (MEADOW_CROWD_SITES) จากแผนที่จริง
// พิมพ์รายการจุดตายตัวออกหน้าจอ แล้ววางลง packages/shared/src/data/meadow-crowd.ts เอง (ไม่สุ่ม ผลเดิมทุกครั้ง)
// ต้องรันใหม่เมื่อแผนที่ทุ่งหรือจุดของเควสหลักเปลี่ยน · test/rooms/meadow-crowd.test.ts ตรวจกติกาเดียวกันกับรายการที่วางแล้ว
//
//   node --import tsx tools/meadow-crowd-plan.mts            รายการ + ตารางนับต่อช่อง
//
// กติกา (ค่าตั้งต้นที่หัวหน้าเลือก 23 ธ.ค.):
//   ช่อง 960×720 ทุกช่องที่เดินถึงได้มีมอนอย่างน้อย 2 ตัว (นับรวม 32 จุดของเควสหลักที่ไม่แตะ) · รวมราว 100–120
//   ไม่ทับน้ำ ต้นไม้ หิน (มีที่ว่างรอบตัว) · ไม่อยู่ใต้พุ่มต้นไม้และในแถบป่ารอบแมพ · เดินถึงได้จากประตูหมู่บ้าน · ห่างประตูและจุดโผล่ · นอกวงปลอดภัยของจุดเกิดผู้เล่น
//   เลเวลตามระยะและทิศแบบจุดเดิม: ใกล้จุดเดิมใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม · ไกลออกไปขึ้นตามระยะจากประตูหมู่บ้าน (ขอบแมพสูงกว่า)
//   ชนิด: ใกล้ประตูหมู่บ้านสลับสไลม์ใบไม้ (บทสอนล่าแรก) กับเห็ด Lv ไม่เกิน 3 (เควสหลักแรก) · ที่อื่นเป็นชนิดที่มีจุดเดิมอยู่ใกล้ที่สุดและมีเลเวลนั้น
// (G6.78) ตัววางย้ายไป packages/shared/src/data/field-crowd.ts (planCrowd ใช้ได้ทุกแมพ) · ข้อมูลของทุ่งอยู่ใน meadowCrowdInput · ผลเท่าเดิมทุกตัว
import { planCrowd, crowdCellTable } from "../packages/shared/src/data/field-crowd.ts";
import { meadowCrowdInput } from "../packages/shared/src/data/meadow-crowd.ts";
import { currentFieldRoomConfig } from "../packages/server/src/rooms/config.ts";

const input = meadowCrowdInput(currentFieldRoomConfig().collision);
const plan = planCrowd(input);
const placed = plan.sites;

console.log(`export const MEADOW_CROWD_SITES: readonly MeadowSite[] = [`);
for (const s of placed) console.log(`  { id: "${s.id}", key: "${s.key}", level: ${s.level}, x: ${s.x}, y: ${s.y} },`);
console.log(`];`);
console.log(`\n// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม ${input.old.length}+${placed.length} = ${input.old.length + placed.length}`);
for (const l of crowdCellTable(plan)) console.log(`// ${l}`);
const byKey = new Map<string, number>();
for (const s of placed) byKey.set(`${s.key} Lv${s.level}`, (byKey.get(`${s.key} Lv${s.level}`) ?? 0) + 1);
console.log(`// เพิ่มตามชนิด: ${[...byKey].sort().map(([k, v]) => `${k}×${v}`).join(", ")}`);
