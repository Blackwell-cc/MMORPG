# ระบบอุปกรณ์ ขั้น B: ซื้อที่ช่างตีเหล็ก สวม/ถอด เซิร์ฟเวอร์ตัดสินและบันทึก ไอคอนในหน้าต่างตัวละคร V88

14 ธันวาคม 2026 · เจ้าของตอบในแชตกับ Claude Code · ต่อจาก [ร้านยารอบ 2](potion-seller-round2.md) · สถานะ: **ส่วนที่ 1 (หัวหน้า) และ Session B commit แล้ว · รอหัวหน้าตรวจท้าย** · e2e 8q ยังไม่ผ่านทั้งข้อ (ดูข้างล่าง) · ยังไม่ push (push ได้ 403) ไม่ออนไลน์ ไม่ deploy

ตัวเลขทุกตัว (ชื่อ ราคา เลเวล ช่อง) เป็น **ค่าทดลอง ยังไม่อนุมัติ** ต้องติดป้ายนี้ทั้งในโค้ดและเอกสาร

## ข้อตกลง (เจ้าของเลือก 14 ธ.ค. 2026)

| เรื่อง | ข้อตกลง |
|---|---|
| ขอบเขตชุด | ครบ **ทั้ง 4 ลุค + หมวก = 17 ชิ้น** (ดาบ โล่ เสื้อ กางเกง × traveler / tracker / azure-wolf / moon-alpha + หมวกหนัง) |
| ได้มาอย่างไร | **ซื้อที่ช่างตีเหล็กอย่างเดียว** มอนไม่ดรอปอุปกรณ์ |
| ชื่อ ราคา เลเวล | Claude ตั้งเอง เป็นค่าทดลอง |
| ผลต่อการต่อสู้ | **ไม่มี** (ยังไม่มีค่าโจมตี/ป้องกัน) |
| ภาพบนตัว | **ไม่มี** (ไม่มีเสื้อผ้า/อาวุธบนสไปรต์) เห็นเฉพาะไอคอนในหน้าต่างตัวละคร V88 |
| ของที่สวม | **ออกจากกระเป๋า** (คืนช่อง) · ขาย ล็อก ซื้อคืนไม่ได้ · แต่ละชิ้นใช้รหัสกองของตัวเองตลอด (สวม/ถอดได้รหัสเดิม) |
| สวมช่องที่มีของ | **สลับ** ของเดิมกลับกระเป๋า · กระเป๋าไม่มีที่ = `bag-full` และ**ไม่มีอะไรเปลี่ยน** |
| ล้มอยู่ | สวม/ถอดไม่ได้ (`dead`) |
| ซ้อนกอง / อาชีพ | อุปกรณ์ maxStack 1 · ทุกอาชีพสวมได้ทุกชิ้น |

## ตารางค่าทดลอง

| ช่อง | ชนิด | ขั้นเลเวลต่ำสุด (ลุคใช้เป็นขั้นไปก่อน) |
|---|---|---|
| มือขวา `right-hand` | ดาบ `weapon.<ลุค>-sword` | traveler 1 · tracker 5 · azure-wolf 10 · moon-alpha 15 |
| มือซ้าย `left-hand` | โล่ `offhand.<ลุค>-shield` | เท่ากัน |
| ตัว `body` | เสื้อ `top.<ลุค>-outfit` | เท่ากัน |
| ขา `legs` | กางเกง `bottom.<ลุค>-pants` | เท่ากัน |
| หัว `head` | หมวกหนัง `hat.leather-cap` | 1 |

| ลุค | ดาบ | โล่ | เสื้อ | กางเกง | (ขายคืน = ครึ่งปัดลง) |
|---|---|---|---|---|---|
| traveler (นักเดินทาง) | 60 | 50 | 55 | 40 | 30 / 25 / 27 / 20 |
| tracker (พรานป่า) | 150 | 125 | 140 | 100 | 75 / 62 / 70 / 50 |
| azure-wolf (หมาป่าคราม) | 350 | 300 | 330 | 240 | 175 / 150 / 165 / 120 |
| moon-alpha (จ่าฝูงจันทรา) | 800 | 680 | 750 | 550 | 400 / 340 / 375 / 275 |
| หมวกหนัง | 35 | | | | 17 |

ช่างตีเหล็กรับซื้อเฉพาะอุปกรณ์ · ร้านรับซื้อ (`town-buyer`) รับทุกอย่างที่มีราคา รวมอุปกรณ์

## แผน

| ส่วน | ใคร | งาน | สถานะ |
|---|---|---|---|
| รอบ 1 | Claude Code (session ก่อนหน้า) | ข้อมูลแค็ตตาล็อก: ชนิดไอเทม 17 · ตารางช่อง/เลเวล · NPC ช่างตีเหล็ก · สินค้า ราคา ราคารับซื้อ · ไอคอน 17 ไฟล์ + เทสต์ sha256 | ทำแล้ว · Session B ตรวจกับข้อตกลงแล้ว commit `7e52b3b` |
| ส่วนที่ 1 | หัวหน้า (Opus) | รวม `origin/main` · สัญญา protocol · ฐานข้อมูลรุ่น 7 · commitEquip/commitUnequip · เทสต์ ledger | **commit แล้ว** `5482fa6` `9530df4` |
| Session B | Sonnet | บริการสวม/ถอด · ห้อง · UI V88 · ข้อความ · e2e 8q (รายการไฟล์ข้างล่าง) | **ทำแล้ว** `7e52b3b` `2681b70` `89ad770` + commit ท้าย · e2e 8q ยังไม่ผ่านทั้งข้อ |
| ตรวจท้าย | หัวหน้า | ตรวจงาน Session B ทั้งหมดก่อนรวม | ยังไม่ทำ |

## ส่วนที่ 1 (หัวหน้า · 14 ธ.ค. 2026)

สาขา `claude/hp-potion-shop` · รวม `origin/main` (`f6f44e2` V98) แล้วที่ `340e8da` ไม่มี conflict · typecheck ผ่าน

| ส่วน | ไฟล์ | ทำอะไร |
|---|---|---|
| shared (commit `5482fa6`) | `protocol.ts` (เพิ่มอย่างเดียว) | `C2S.equip` `{requestId, stackId}` (ช่องหาจากชนิดฝั่งเซิร์ฟเวอร์) · `C2S.unequip` `{requestId, slot}` · `S2C.equipResult` `{requestId, ok, reason?, slot?, inventory}` · `InventorySnapshot.equipped?: {slot, stackId, itemTypeId}[]` · `EquipSlot` `EQUIP_SLOTS` (head right-hand left-hand body legs) `isEquipSlot` · `EquipFailReason` = not-found not-equippable level-too-low dead bag-full slot-empty |
| server (commit `9530df4`) | `persistence/schema.ts` รุ่น 7 ต่อท้าย | `equipped_items` (ไม่ซ้ำต่อผู้เล่น+ช่อง · `stack_id` UNIQUE · locked/created_at ติดตัว) + ทริกเกอร์ 2 ตัว: รหัสกองเดียวอยู่ทั้งกระเป๋าและช่องสวมพร้อมกันไม่ได้ · `equip_requests` (แบบ `buy_cart_requests`) |
| server | `persistence/types.ts` `sqlite-backend.ts` | `EquipLedger`: `getEquipped` `findEquip` `commitEquip` `commitUnequip` ในรายการเดียว · `EquipJudge` = ห้องส่งฟังก์ชันตัดสิน (ช่อง / not-equippable / level-too-low) แบบ `priceOf` |
| เทสต์ใหม่ | `server/test/equipment/equip-ledger.test.ts` 14 ข้อ | ตามข้อ 8 ของคำสั่ง + ลำดับสุ่ม 300 คำสั่งตรวจของไม่หายไม่ซ้ำ + ทริกเกอร์ |
| เทสต์เดิมที่แก้ | `world-store` `d2-ledger` `sale-ledger` `potion-cart-ledger` | เลขรุ่น 6 → 7 · รายชื่อตาราง · ทดสอบ 5 → 6 ให้หยุดที่ 6 (commit เฉพาะบรรทัดเลขรุ่น ไม่รวมงานรอบ 1 ที่ค้างในไฟล์เดียวกัน) |
| shared (working tree) | `data/equipment.ts` (ไฟล์รอบ 1 ยังไม่ commit) | ใช้ `EquipSlot` / `EQUIP_SLOTS` จาก `protocol.ts` แทนนิยามซ้ำ |

**กติกาที่ฐานข้อมูลรับประกัน (Session B ต้องรู้)**

- สวม = ย้ายแถวจาก `item_stacks` ไป `equipped_items` ด้วย `stack_id` เดิม · ถอด = ย้ายกลับ (ต่อท้ายกระเป๋า) · ไม่สร้างของใหม่ ไม่ลบของทิ้ง
- ของที่สวม**ไม่อยู่ใน `getInventory`** จึงขาย (`commitSale` `commitSellCart`) ล็อก (`setLocked`) ใช้ (`commitUse`) ไม่ได้ และเข้ารายการซื้อคืนไม่ได้เพราะขายไม่ได้ · ไม่ต้องแก้บริการร้าน
- สวมรหัสที่ไม่อยู่ในกระเป๋าของตัวเอง (ไม่มี ของคนอื่น สวมอยู่แล้ว `wallet`) = `not-found` · กองที่ qty ไม่ใช่ 1 = `not-equippable`
- สำเร็จเท่านั้นที่บันทึก (แบบซื้อทั้งตะกร้า) · ไม่สำเร็จไม่มีอะไรเปลี่ยน ไม่เขียนดิสก์ · requestId เดิมที่เคยไม่สำเร็จส่งใหม่อาจสำเร็จได้ (เช่นกระเป๋าว่างแล้ว) ไม่มีทางได้ของซ้ำ
- equip และ unequip ใช้ requestId ชุดเดียวกัน (ส่ง unequip ด้วยรหัสของ equip ที่สำเร็จ = ได้ผล equip เดิม)
- `dead` ห้องตอบเองก่อนถึงฐานข้อมูล · `level-too-low` มาจาก `judge` ที่ห้องส่ง (ใช้เลเวลของผู้เล่นในห้อง)
- ชื่อช่องผิดรูปจากเครื่องผู้เล่น: บริการต้องตอบ `slot-empty` เอง (ฐานข้อมูลโยน TypeError) · `stackId` ผิดรูป ตอบ `not-found`
- `#addManyToBag` กับชนิด maxStack 1: ซื้อ 3 ชิ้นได้ 3 แถว 3 รหัส กองละ 1 ไม่รวมกองเดิม (ตรวจแล้ว ไม่ต้องแก้)

**ผลตรวจจริง (เครื่องพัฒนา macOS 14 ธ.ค. 2026)**

- `npm run typecheck` ผ่าน (working tree และ commit ล่าสุดแยกใน worktree สะอาด)
- `equip-ledger.test.ts` 14/14 · ลองทำให้โค้ดผิด 2 แบบ (ถอดแล้วได้รหัสใหม่ · ตัดเช็กกระเป๋าเต็มตอนสลับ) เทสต์จับได้ทั้งสอง แล้วคืนโค้ดเดิม
- commit ล่าสุดอย่างเดียว (worktree ไม่มีงานรอบ 1): equip-ledger 14/14 · world-store 6/6 · d2-ledger 15/15 · sale-ledger 10/10 · potion-cart-ledger 9/9 · save-store 11/11
- `npm test` ทั้งหมดใน working tree (รวมรอบ 1): 564 ข้อ ผ่าน 562 · ไม่ผ่าน 0 · todo 2 (ช่องโหว่สไลม์ข้ามลำธารที่รู้แล้ว) · รอบนี้ `field-collision` "ลากสไลม์เกิน leash 600…" ผ่าน
- ไม่ได้ทดสอบสองหน้าต่าง ไม่ได้ทดสอบออนไลน์ (ยังไม่มีห้องหรือ UI)

## Session B (Sonnet) · ไฟล์ที่ต้องทำ (แผน · ผลจริงอยู่ในหัวข้อ "Session B ทำอะไรไป" ข้างล่าง)

| ส่วน | ไฟล์ | ทำอะไร |
|---|---|---|
| shared | `data/items.ts` `data/equipment.ts` `data/npcs.ts` (NPC `smith`) `data/shop.ts` (`SHOP_STOCK` `SELL_PRICES` `SHOP_BUYS`) | **มีแล้วใน working tree (รอบ 1)** ตรวจกับข้อตกลงแล้ว commit |
| ภาพ | `client/public/art/v93-extra/` 17 ไฟล์ | **มีแล้ว (รอบ 1)** ตรวจ sha256 แล้ว commit |
| server | ใหม่ `items/equipment-service.ts` | ตรวจรูปข้อความ · `judge` จาก `equipmentOf` + เลเวล · เรียก `commitEquip` / `commitUnequip` · `maxBagStacks` ตามกระเป๋า |
| server | `town/TownRoom.ts` `rooms/FieldRoom.ts` | รับ `C2S.equip` / `C2S.unequip` · ล้มอยู่ = `dead` · ตอบ `S2C.equipResult` · ทุก `InventorySnapshot` ใส่ `equipped` |
| server | `persistence/durable-services.ts` | ต่อ `equipment` service (ไฟล์เดียวกับ save) |
| client | `ui/bag-v88.ts` (ทีม ค เพิ่มน้อยที่สุด) | ไอคอนของที่สวมในช่อง V88 · กดสวม/ถอด |
| client | `net/*` `logic/text-th.ts` | ส่ง/รับข้อความใหม่ · ข้อความเหตุไม่สำเร็จภาษาไทย |
| e2e | `tools/e2e/town.mjs` ตรวจ 8q | ซื้อที่ช่างตีเหล็ก สวม ถอด สลับ เห็นไอคอน ปิดเปิดแล้วยังสวมอยู่ |

## Session B ทำอะไรไป (14 ธ.ค. 2026)

| ส่วน | ไฟล์ | ทำอะไร |
|---|---|---|
| ข้อมูล (`7e52b3b`) | รอบ 1 ทั้งชุด (ตารางข้างล่าง) | ตรวจกับข้อตกลง: ราคา 60/50/55/40 · 150/125/140/100 · 350/300/330/240 · 800/680/750/550 · หมวก 35 · รับซื้อครึ่งปัดลง · เลเวล 1/5/10/15/1 ตรง แล้ว commit (ไม่รวม `package-lock.json` `scratch.txt`) |
| server (`2681b70`) | ใหม่ `items/equipment-service.ts` | `answer()` ตรวจ: ผลเดิมก่อน → ล้มอยู่ = `dead` → รูปข้อความ (`stackId` ผิดรูป = `not-found` · ช่องผิดรูป = `slot-empty`) → `commitEquip`/`commitUnequip` · `judge` ใช้ `equipmentOf` + เลเวลที่ห้องส่ง · คำขอซ้ำที่ยังทำอยู่ได้งานเดียวกัน |
| server | ใหม่ `items/inventory-snapshot.ts` | กระเป๋าที่ส่งผู้เล่นทุกที่ (`sendInventory` · `inventoryOf` · ผลใช้ยา · ผลร้าน) มี `equipped` เสมอ (ไม่มีบริการ = ว่าง) |
| server | `town/TownRoom.ts` `rooms/FieldRoom.ts` | `handleEquip` ทั้งสองห้อง: ผิดรูป = `bad-request` · ไม่มีบริการ = `item-unavailable` · ถือตั๋ว = `transferring` · ล้มอยู่ (ทุ่ง) = `dead` · ตอบ `S2C.equipResult` แล้ว `S2C.inventory` · เมืองไม่ต้องอยู่ใกล้ร้าน |
| server | `services.ts` `persistence/durable-services.ts` `items/item-service.ts` | เพิ่ม `equipment?` ใน services · `once` export เพิ่ม 1 คำ |
| client (`89ad770`) | `net/shop-protocol.ts` `net/link.ts` `net/connection.ts` | `sendEquip` `sendUnequip` `equipResult` |
| client | ใหม่ `logic/equip.ts` `scenes/equip-control.ts` · `scenes/FieldScene.ts` (ทีม ค เพิ่มน้อยที่สุด) | ส่งครั้งละ 1 คำขอ · ผลซ้ำไม่แจ้งซ้ำ · ส่งซ้ำด้วยรหัสเดิมตอนต่อใหม่ · `equipped` ที่เซิร์ฟเวอร์ยืนยัน (ผลที่ส่งมาเฉพาะกอง ไม่ล้าง `equipped`) |
| client | `view/renderer.ts` `art/hud/art-hud.ts` `ui/bag-v88.ts` (ทีม ค เพิ่มน้อยที่สุด) | `setEquipped` · `ShopActions.equip/unequip` · กล่องรายละเอียดของอุปกรณ์มีปุ่ม "สวมใส่" + เลเวลที่ต้องการ (กดไม่ได้ถ้าเลเวลไม่ถึง) สูงขึ้น 44 หน่วยเฉพาะอุปกรณ์ · ช่องในหน้าต่างตัวละครแสดงไอคอน (`EXTRA_ITEM_ICONS`) · คลิกช่องที่มีของ = รายละเอียด + "ถอด" · `V88_HIDDEN` ไม่แตะ · ไม่นำเข้าภาพ V97 |
| client | `logic/bag-v88.ts` | `offhand.` `top.` `bottom.` `hat.` อยู่หมวด "อุปกรณ์" (เดิมตกไป "ของดรอป") |
| e2e | `tools/e2e/town.mjs` | ข้อ 8q ใหม่ (ต่อจาก 8p) |

**ข้อความไทยใหม่ทั้งหมด (เจ้าของต้องอนุมัติ)** · อยู่ใน `logic/text-th.ts`

- `v88.equipTip` (แก้จาก "ช่องอุปกรณ์ยังว่าง ระบบสวมใส่ยังไม่เปิด"): "คลิกของแล้วกด สวมใส่ · คลิกช่องเพื่อถอด"
- ปุ่ม: "สวมใส่" · "ถอด"
- ข้างปุ่ม: "ต้องเลเวล N ขึ้นไป" · "เลเวลไม่ถึง (ต้อง Lv. N)" · "สวมอยู่"
- ที่มาของอุปกรณ์ในกล่องรายละเอียด: "ซื้อที่ช่างตีเหล็ก"
- แจ้งเตือน: "สวม<ชื่อ>แล้ว" · "ถอด<ชื่อ>แล้ว" · "สวมใส่ไม่สำเร็จ"
- เหตุไม่สำเร็จ: not-found "ไม่พบของชิ้นนี้ในกระเป๋า" · not-equippable "ของชิ้นนี้สวมใส่ไม่ได้" · level-too-low "เลเวลยังไม่ถึง" · dead "หมดแรงอยู่ สวมใส่ไม่ได้" · bag-full "กระเป๋าเต็ม ไม่มีที่เก็บของที่ถอด" · slot-empty "ช่องนี้ว่างอยู่"
- ชื่อไอเทมและชื่อ NPC "ช่างตีเหล็ก" มาจาก label ใน manifest ของ Codex / ข้อตกลงเจ้าของ

**สิ่งที่ผมเลือกเองและหัวหน้าควรตรวจ**

- ห้องจำผลของ requestId (ทั้งสำเร็จและไม่สำเร็จ ไม่เกิน 64 รายการ) เหมือนร้าน: ส่ง requestId เดิมซ้ำหลังไม่สำเร็จได้ผลเดิมจากห้อง · ฝั่งเครื่องผู้เล่นออกรหัสใหม่ทุกครั้งที่กด จึงไม่กระทบ (มีเทสต์ยืนยัน)
- กองที่ qty ไม่ใช่ 1 สวมไม่ได้ (`not-equippable`) · ผลของ `judge` อยู่ที่ฐานข้อมูลของหัวหน้า
- `ShopActions.equip/unequip` เป็น optional · ไม่มี = ปุ่มสวมกดไม่ได้
- ตรวจแล้วจาก e2e: คำแนะนำใต้ช่องอุปกรณ์เดิมของผมยาวจนตัดเป็น 2 บรรทัด จึงย่อข้อความเป็นข้างบน (ย่อแล้วยังไม่ได้ดูภาพซ้ำ)

**ผลตรวจจริง (เครื่องพัฒนา macOS 14 ธ.ค. 2026)**

- `npm run typecheck` ผ่าน
- `npm test` ทั้งหมด: **584 ข้อ ผ่าน 582 · ไม่ผ่าน 0 · todo 2** (ช่องโหว่สไลม์ข้ามลำธารที่รู้แล้ว) · รอบนี้ `field-collision` "ลากสไลม์เกิน leash 600…" ผ่าน
- เทสต์ใหม่ของ Session B: `server/test/equipment/equip-room.test.ts` 12 ข้อ (สวม ถอด สลับ เลเวลไม่ถึง กระเป๋าเต็ม ส่งซ้ำ ขายของที่สวมไม่ได้ ผิดรูป ไม่มีบริการ ทุ่ง ล้มอยู่ ปิดเปิดเซิร์ฟเวอร์) · `client/test/equip.test.ts` 8 ข้อ
- เทสต์เดิมที่แก้เพราะ `equipped` อยู่ในกระเป๋าทุกที่: `shop/sell-room.test.ts` 1 บรรทัด
- **e2e (รันครั้งเดียว ตามคำสั่ง)**: `--gl auto --rounds 1 --no-wait` เซิร์ฟเวอร์ทดสอบ 2667 · หน้าเว็บ 5174 (ปิดแล้ว) · **ผ่าน 28/29**
  - ข้อเดียวที่ไม่ผ่านคือ **8q** · สาเหตุ: สคริปต์ของผมเรียก `__upclass.sellLog()` ซึ่งไม่มี (ที่ถูกคือ `page.town("sellLog")`) · **พังหลังขั้นสวมสำเร็จ ก่อนขั้นขายและถอด**
  - ที่ e2e พิสูจน์แล้วก่อนพัง: เดินถึงช่างตีเหล็ก · ซื้อดาบ+โล่ในตะกร้าเดียว · เปิดกระเป๋าจากเมนู · คลิกของ กดสวมใส่ทั้งสองชิ้น · ภาพ `08q-equipped` (ดูแล้ว 1 ภาพ): ดาบในช่องมือขวา โล่ในช่องมือซ้าย ช่องในกระเป๋าว่างลง เงิน 64 · ข้อความ "สวมดาบนักเดินทางแล้ว" "สวมโล่นักเดินทางแล้ว"
  - **ยังไม่ได้พิสูจน์ด้วย e2e:** ขายของที่สวมไม่ได้ผ่านหน้าร้าน · คลิกช่องกดถอด (ฝั่งเซิร์ฟเวอร์ครอบด้วยเทสต์ห้องและฐานข้อมูลแล้ว แต่ปุ่มถอดบนหน้าจอยังไม่เคยรัน) · แก้สคริปต์แล้ว (`node --check` ผ่าน) แต่**ยังไม่ได้รันซ้ำ** เพราะคำสั่งให้รัน e2e ครั้งเดียว
  - ปรับคำสั่งเซิร์ฟเวอร์ทดสอบ: เพิ่ม `,currency.coin:100` ใน `--give` (ผู้เล่น ก มีเงินหลังข้อ 8p ราว 74 แต่ต้องมี ≥ 110) · ผู้เล่น ข ใช้ `--give-for` เดิม ไม่กระทบ
- ไม่ได้ทดสอบออนไลน์ ไม่ได้ deploy · ทดสอบสองหน้าต่างในเครื่องเท่านั้น

## ไฟล์ที่แตะในรอบ 1 (commit `7e52b3b`)

สาขา `claude/hp-potion-shop` (ยังไม่ push) · รวม `origin/main` ที่ `db7dbbe` แล้ว

| ส่วน | ไฟล์ | ทำอะไร |
|---|---|---|
| shared | `data/items.ts` (เพิ่ม `ITEM.*` 17 + `ITEM_TYPES` กองละ 1 ชื่อไทยตรง label ใน manifest) | เพิ่มอย่างเดียว |
| shared | **ใหม่** `data/equipment.ts` | รหัสไอเทม → ช่อง + เลเวลต่ำสุด + สถานะ `experimental` · `EQUIPMENT_ITEM_IDS` · `equipmentOf` |
| shared | `data/npcs.ts` | NPC `smith` "ช่างตีเหล็ก" `shop: true` ตำแหน่ง `talkMarker("smith")` |
| shared | `data/shop.ts` | ตารางราคาซื้อ · `SHOP_STOCK.smith` · `SELL_PRICES` ครึ่งปัดลง · `SHOP_BUYS.smith` = อุปกรณ์อย่างเดียว |
| client | `art/ui/item-art.ts` (ทีม ค · เพิ่มน้อยที่สุด) | `EXTRA_ITEM_ICONS` 17 ชิ้น + `equipmentIconFile` |
| ภาพ | `public/art/v93-extra/` 17 ไฟล์ | คัดไบต์ตรงจาก `art/final/items-v93/png/` ไม่แก้ manifest ของ Codex |
| เทสต์ใหม่ | `client/test/equipment-icons.test.ts` `shared/test/rules/equipment-data.test.ts` | sha256 + ขนาด + ชื่อตรง label · ข้อมูลช่อง เลเวล ราคา ร้าน |
| เทสต์เดิมที่แก้ | `client/test/town.test.ts` `town-markers.test.ts` · `server/test/shop/d2-ledger.test.ts` `sale-ledger.test.ts` · `server/test/potion/potion-room.test.ts` | รายชื่อ NPC/ร้าน · ตารางราคา · ข้อเสนอของร้านรับซื้อ |

ไม่แตะ: `coord/status.json` · `package-lock.json` (เปลี่ยนในเครื่องไม่เกี่ยวกับงานนี้ ไม่ commit) · manifest ของ Codex

## ข้อจำกัดที่รู้แล้ว

- ยังสวมในเกมไม่ได้จนกว่า Session B ต่อบริการ ห้อง และ UI · ฐานข้อมูลและสัญญาพร้อมแล้ว
- ช่องประดับ (accessory-1/2) ในหน้าต่าง V88 ยังไม่มีของ · ตาราง `equipped_items` ไม่ล็อกชื่อช่องไว้ เพิ่มช่องทีหลังไม่ต้องสร้างตารางใหม่
- เทสต์ `field-collision` "ลากสไลม์เกิน leash 600…" ไม่ผ่านบน `main` อยู่แล้ว ไม่เกี่ยวกับงานนี้
