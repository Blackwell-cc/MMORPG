# ร้านพริม B · codex/prim-shop-b

Codex G8.27 G8.28 G7.22 จาก 109b6f37 เกมจริง เฉพาะ potion-seller เดิม เพิ่ม potion.mp-s +16 MP 12 เหรียญ รับซื้อคืน HP/MP และปรุงฟรี 3 สูตรตาม data/Monster/loot/recipes.json

ทีมเซิร์ฟเวอร์รับ packages/server และ shared protocol, data/recipes.ts ข้อความ brewPotion / brewPotionResult ใช้ธุรกรรมคลังเดิม ทีมข้อมูลรับ shared/data/{items,shop,consumables} และไอคอน ทีมไคลเอนต์รับ client/src/ui/shop-d2, prim, shop protocol และทดสอบ ไม่มี NPC ใหม่
ฐานข้อมูลยังเป็นรุ่น 11 ยกเลิกการจองรุ่น 12 เพื่อไม่ชน G4.8 บันทึกผลปรุงเป็นใบเสร็จ 0 เหรียญใน buy_cart_requests กุญแจแยกจากคำขอซื้อจริงด้วย prefix ยาวกว่ารหัสที่รับจากไคลเอนต์
