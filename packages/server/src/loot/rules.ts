// กติกากระเป๋าและของดรอปของวง 1 เจ้าของไฟล์: ลูกทีม ข · ค่าที่เขียนว่า "ทดลอง" ปรับได้จากการเล่นจริง
// (G7.3) ความจุที่ผู้เล่นเห็นเป็นน้ำหนัก WT (shared/rules/bag-weight.ts) ฐานข้อมูลตรวจในรายการเดียวกับการเพิ่มของ

/** เพดานจำนวนกองกันไฟล์เซฟโต เกินแล้วตอบ "bag-full" */
export { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";

/** จำนวนสูงสุดต่อกองสำรอง ใช้เฉพาะชนิดที่ไม่มี maxStack ในตารางของ (shared/data/items.ts) (ทดลอง) */
export const STACK_MAX_QTY = 9999;

/** ระยะห่างระหว่างของที่ดรอปพร้อมกันจากมอนตัวเดียว หน่วยพิกเซลในโลก (เท่าตัวจำลอง) */
export const DROP_SPACING = 16;

/**
 * (G18.116) รหัสของบนพื้นที่ระบบสุ่มให้ต่อชิ้น (randomUUID ใน loot-service.ts) ใช้ครั้งเดียวแล้วไม่เกิดซ้ำอีก
 * รหัสแบบอื่นคือสิทธิ์ถาวรที่สร้างรหัสเดิมขึ้นใหม่ได้ เช่น tutorial-jelly:<ผู้เล่น> และ playtest-start:<ผู้เล่น>:<ของ>
 */
const RANDOM_DROP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isRandomDropId = (dropId: string): boolean => RANDOM_DROP_ID.test(dropId);

/** ความยาวสูงสุดของรหัสคำขอจากเครื่องผู้เล่น กันข้อความยาวผิดปกติล้นฐานข้อมูล (ทดลอง) */
export const MAX_REQUEST_ID_LENGTH = 128;
