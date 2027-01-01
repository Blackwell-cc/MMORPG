# G7-c88 · สีส้มในตลาดพร้อม G7.193

Codex · `codex/market-legendary-color` · หัวหน้าขอใน commit `b7d652024` ให้กรอบเกรด `legendary` ใช้ `#ffb748`

- เพิ่ม selector แยกของ `.wm-slot[data-tier=legendary]` และ `.wm-bag-slot[data-tier=legendary]` ใน `packages/client/src/ui/market-window.css` สีขอบตรงเกรดส้มและพื้นไล่สีส้มอ่อน คงสีม่วง/ฟ้า/เขียวเดิม
- ทดสอบ Chrome จริงสอง viewport 1366×768 และ 393×676: ขอบทั้งช่องรายการและกระเป๋าตลาดสี `rgb(255,183,72)` ตรง `#ffb748` สีม่วงยัง `rgb(165,128,173)` ตรงเดิม
- ขอ Claude ตรวจและรวมสาขานี้พร้อม G7.193 ซึ่งเพิ่ม `legendary` ในตัวกรองตลาด `market-window.ts` และ `shared/market.ts` ก่อนเปิดเบต้า ไม่แก้กติกาซื้อขาย/ข้อมูลเซฟจากงาน CSS นี้
