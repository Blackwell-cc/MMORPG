# G11.43–45 เมนูผู้เล่น เทรด และประลองฝึกฝน
ต่อจาก G11.42 บน codex/social-trade-duel แยกจาก main 26908cb2 รวมงานคลิกขวาสาขาของ Codex ก่อนทดสอบ ยังไม่เปิดออนไลน์
- G11.43 เมนูเล็กและคำเชิญ Codex UI รับ social-ui, party-ui, social-control, net/link, เครื่องมือ QA. จุดเชื่อม connection.ts รอยืนยัน G17.42
- G11.44 ทีมรายการแลกของรับ persistence และบริการเทรดแบบรายการเดียวทั้งคู่ ไม่เพิ่ม DB version ไม่แตะราคาหรือดรอป
- G11.45 ทีมประลองรับกติกาซ้อม 1v1 และ UI สนามฝึกเฉพาะคู่
- Codex เชื่อมทั้งสองผ่าน shared/player-interaction.ts, server/party/party-room.ts และ server/social/player-interaction.ts. จอง playerInteraction / playerInteractionState. ไม่มีรหัส NPC หรือไอเทมใหม่
- เจ้าของยืนยันให้ปรับหน้าตาและเพิ่มระบบทั้งคู่ ขอบเขตเริ่มต้นที่เสนอคือของซ้อนกองที่แลกได้และสนามซ้อมไม่มีเดิมพัน ใช้เซฟทดสอบแยก ตรวจการตอบรับ การยกเลิก และการเปลี่ยนข้อเสนอ
