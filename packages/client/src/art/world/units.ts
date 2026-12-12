// หน่วยวาด: ฟังก์ชันวาดของ Codex ใช้ "หน่วยเดโม" (ฉาก 1280 × 720) ตัวเกมใช้พิกเซลโลกจริง
// 1 หน่วยเดโม = UNIT พิกเซลโลก · เลือก 1.23 ให้ระยะตีปกติของเดโม (149) ใกล้ระยะตีปกติของเซิร์ฟเวอร์ (165–194)
// Warrior ยืนจึงสูงราว 144 พิกเซลโลก ตรงกับที่ Codex เสนอในฉากตรวจวง 1 · ค่าทดลอง ปรับที่นี่ที่เดียว
export const UNIT = 1.23;
export const toDemo = (world: number): number => world / UNIT;
export const toWorld = (demo: number): number => demo * UNIT;
