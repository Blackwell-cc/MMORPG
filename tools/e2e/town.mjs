// เทสต์เมือง (หมู่บ้านนักผจญภัย v69 · 7680 × 4320) ฝั่งผู้เล่น 2 หน้าต่าง · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธ.ค. · ปรับเป็น v69 13 ธ.ค. 2026)
//
// เปิด Chrome headless 2 ตัว (ผู้เล่น ก และ ข) แบบเกมจริง ไม่มี ?map= : หน้าเว็บเข้าห้องทุ่งก่อน เซิร์ฟเวอร์ตอบ JOIN_REDIRECT_CODE
// พาไปห้องเมืองเอง (เซิร์ฟเวอร์ทดสอบรันด้วย --start-map town-01 ตัวละครใหม่จึงเริ่มที่เมือง)
// --new-player (13 ธ.ค.): เส้นทางจริงของผู้เล่นใหม่ เซิร์ฟเวอร์ทดสอบรัน *ไม่ใส่* --start-map ตัวละครใหม่เกิดในทุ่งตามกติกาจริง
//   0. ทั้งคู่เกิดในทุ่ง (ไม่มีการพาไปห้องอื่น มีช่องลัดโจมตี) → เดินด้วย A* ไปหน้าประตูเมือง (5500,3990) → เดินเข้าประตู
//      → จอเปลี่ยนแมพ → ถึงลานกิลด์ที่จุดมาถึง (ไม่เดินต่อเองจากปุ่มที่ค้าง) แล้วทำข้อ 1-8 ตามปกติ
//      (ข้อ 1 ตรวจว่าเข้าเมืองโดยเดินผ่านประตู ไม่ใช่ 4310)
// คุมด้วยปุ่มและเมาส์จริงผ่าน DevTools protocol อ่านสถานะจาก window.__upclass แล้วตรวจ:
//   1. เข้าเมืองทั้งคู่ผ่านการพาไปห้องอื่น (4310 wrong-map) เห็นกัน ตัวติดตามภารกิจ 0/1 · ในเมืองช่องโจมตีใช้ไม่ได้ คำแนะนำปุ่มของเมือง
//   2. ก เดินไปหาเจ้าหน้าที่กิลด์ (ทางหาด้วย A* ผังเมืองจริง) ขึ้นปุ่ม E · กด E → กล่องบทพูดจากเซิร์ฟเวอร์ · ภารกิจเป็น 1/1
//      กด E เลื่อนบรรทัดจนปิด · คุยซ้ำ ภารกิจไม่นับซ้ำ · ข ยัง 0/1 (ภารกิจแยกคน)
//   3. คลิกยามประตู = ไม่ส่งอะไร (ยามไม่มีเป้าคลิก) · คลิกกระดานจากไกล = ไม่ส่ง (บอกว่าไกลเกิน)
//   4. ก เดินไปหน้ากระดาน กด E เปิดแผงกระดาน (เห็นภารกิจ 1/1) Esc ปิด · คลิกกระดานด้วยเมาส์เปิดอีกครั้ง Esc ปิด
//   5. ก ดันกำแพงหน้าอาคารกิลด์ (กด W ค้าง 1.5 วินาที): ทุกจุดที่เซิร์ฟเวอร์ส่งและที่วาดไม่ทับขอบชน ไม่ทะลุ
//   5b. ก เดินไปหลังอาคารกิลด์ (3558,424): อาคารที่บังตัวเราจางลง (ภาพ 05b)
//   6. ข เห็น ก ที่ตำแหน่งเดียวกับที่เซิร์ฟเวอร์ยืนยัน
//   6b. แผนที่ใหญ่ในเมือง: M เปิด (ภาพ v71/map/town-01.webp ชื่อ "หมู่บ้านนักผจญภัย" จุดสำคัญ 11 จุด ประตูทุ่งเปิด) Esc ปิด
//   7. ย้ายแมพไปกลับ 3 รอบ (--rounds N): ก เดินเข้าประตูเมือง (6060,550) → จอเปลี่ยนแมพ (อย่างน้อย 400 ms) → ถึงทุ่งที่ (5500,3808)
//      (มีช่องลัดโจมตี ไม่เดินต่อเองจากปุ่มที่ค้าง) → เดินเข้าประตูทุ่ง (5500,3990) → กลับเมืองที่ (6060,785) · ภารกิจยัง 1/1
//      รอบ 1, 3: ข อยู่เมือง เห็น ก หายตอนออก และปรากฏที่จุดมาถึงตอนกลับ · รอบ 2: ข ไปรอที่ทุ่ง เห็น ก ปรากฏที่จุดมาถึงฝั่งทุ่งและหายตอนกลับ
//   7b. ก รีโหลดแท็บเดิม (ห้องที่จำไว้ในแท็บ) → กลับห้องเมือง ตัวเดิม ไม่ซ้ำตัว
//   7c. ก ออกเกมตอนอยู่เมือง (ปิดแท็บ) แล้วเปิดแท็บใหม่ไม่มี ?map= ทันที → เข้าทุ่งแล้วถูกพาไปเมือง
//       (4310 in-other-room ระหว่างที่นั่งยังรอต่อใหม่) ไม่ซ้ำตัว ภารกิจ 1/1
//   7d. ก ออกเกมอีกครั้ง รอจนหมดเวลารอต่อใหม่ (30 วินาที) แล้วเปิดใหม่ → ถูกพาไปเมืองตามแมพล่าสุด (4310 wrong-map)
//   9. ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด (6060,1740) ประตูเมือง (ฝั่งเมือง) ประตูฝั่งทุ่ง · FPS หน่วยความจำ จำนวนภาพที่ถอดรหัสอยู่
//   7e. ปิดแท็บระหว่างย้ายแมพ (หน่วงเน็ต 400 ms ให้ปิดทันก่อนถึง) แล้วเปิดใหม่ไม่มี ?map=: เข้าเกมได้ ตัวเดียว ภารกิจไม่หาย
//   8. ไม่มี error ในหน้าเว็บ
//   r8 (13 ธ.ค.): 1h HUD ตามแบบ V34 ครบ 8 กลุ่ม ไม่ทับกัน ไม่ล้นจอ ค่าที่แสดงตรงกับเซิร์ฟเวอร์ · 1l ปุ่มของระบบที่ยังไม่มี 16 ปุ่ม
//      กดด้วยเมาส์จริงแล้วขึ้น "ยังไม่เปิด" และไม่ส่งข้อความใดไปเซิร์ฟเวอร์ (นับจาก link.sentByType) · 1b หน้าต่างกระเป๋า · 1s ตั้งค่าขนาด HUD
//      8s ขายที่ร้านรับซื้อ town-buyer (ข้ามถ้าสาขานี้ยังไม่มีร้าน) ต้องรันเซิร์ฟเวอร์ทดสอบด้วย --give mat.slime-jelly:6
//   รอบ 11 (13 ธ.ค.) ร้านและกระเป๋าแบบ D2: 1b กระเป๋า D2 จากเมนู (ลากหัว ล้อ/คลิกขวาไม่ไปถึงโลก Esc)
//   รอบ 12 (13 ธ.ค.) V93/V88: 1b = ตัวละคร + กระเป๋า V88 จากเมนู ของผู้เล่น ข (แทนกระเป๋า D2 จากเมนู) · เซิร์ฟเวอร์ทดสอบต้องได้
//     --give-for "เมืองข-=mat.slime-jelly:1..28,currency.coin:137" (28 กองเต็ม 6 แถว + เงิน) ไม่งั้น 1b ไม่ผ่าน
//   รอบ 13 (13 ธ.ค.): 1h เพิ่มหน้าเว็บพอดีจอ (เคยสูงเกิน 4 px) และ Dash เทียบเวลาที่วัดจริง · 8f จบรอบแล้วหน้าเว็บทั้งสองคนยังพอดีจอ
//      8s ร้าน D2 (ไม่มีแท็บซื้อ: รอบ 2 ร้านรับซื้ออย่างเดียว · ตะกร้าว่างยืนยันไม่ได้ · คลิกขวา/ลากเข้าตะกร้า ปุ่มจำนวน ล้าง ยืนยันสองครั้งส่งครั้งเดียว Esc ทีละชั้น)
//      8c ตะกร้ากับเซิร์ฟเวอร์ที่รองรับ (ล็อก เลือกอัตโนมัติ ขายหลายกอง รหัสเดิมซ้ำ ซื้อคืน) ข้ามถ้าเซิร์ฟเวอร์ยังไม่ส่ง shop.stock/buyback
//      ใช้ --give mat.slime-jelly:40,mat.slime-jelly:25,mat.slime-jelly:6 (3 กอง)
//   ร้านยารอบ 2 (หัวหน้า 14 ธ.ค.): 8p ที่แม่ค้าน้ำยา ตะกร้ายาเล็ก+กลาง ซื้อทั้งตะกร้าครั้งเดียว (buyCart) · ปุ่ม 1 เลิกใช้ไม่ส่ง · ต้องมีเงิน ≥ 54
//      7p ลากยาจากกระเป๋า V88 ไปช่อง 3/4 (ช่อง Q ไม่รับ) กด 3 ใช้ · คูลดาวน์ร่วมกด 4 ไม่ส่ง · ลากช่อง 4 ออก
//   ร้านยา (หัวหน้า 13 ธ.ค. · รอบ 1 ข้างล่างเลิกใช้แล้ว): 8p แท็บซื้อร้าน D2 (เมาส์จริง): การ์ดยา V93 คลิกเข้าตะกร้าได้ไม่เกิน 10 · ต่ำสุดเหลือ 1 · ยืนยันสองครั้งซื้อครั้งเดียว
//      เงินลดตามราคา ยา +1 ตะกร้าว่าง · ส่งรหัสเดิมซ้ำไม่หักซ้ำ · กด 1 ในเมืองไม่ส่ง · ใช้เงินจากข้อ 8s/8c (ราคาทดลอง 12 ต้องมีอย่างน้อย 24)
//      7p (รอบย้ายแมพรอบ 1 ตอนอยู่ทุ่ง): HP เต็มกด 1 ไม่ส่ง · ตีสไลม์ให้มันตีกลับจน HP ลด · กด 1 ฟื้นไม่เกิน HP สูงสุด ยา −1 · กดซ้ำทันทีไม่ส่ง · ส่งรหัสเดิมซ้ำไม่หักซ้ำ
//   อุปกรณ์ขั้น B (Session B 14 ธ.ค.): 8q ที่ช่างตีเหล็ก ซื้อดาบ+เสื้อฝึกหัดในตะกร้าเดียว (buyCart) → เปิดกระเป๋า V88 จากเมนู คลิกของ กด "สวมใส่"
//      → ไอคอนในช่องมือขวา/มือซ้าย ช่องในกระเป๋าว่างลง · ขายของที่สวมไม่ได้ (ส่ง sell ตรง ๆ ได้ not-enough · ร้านไม่ลิสต์) → คลิกช่องที่มีของ กด "ถอด" ของกลับกระเป๋า
//      ต้องมีเงิน ≥ 115 (ค่าทดลอง 60 + 55) → รันเซิร์ฟเวอร์ทดสอบเพิ่ม --give currency.coin:300 (ข ใช้ --give-for ของตัวเอง ไม่กระทบ)
//   G15.25–G15.27 (แชมป์ 19 ธ.ค. ทีม G): 4p กดรูปโปรไฟล์ซ้ายบน (เมาส์จริง) เปิดหน้าตัวละครอย่างเดียว ตัวไม่ขยับ (คลิกขวาที่รูปก็ไม่เดิน)
//      ป้ายแต้มสเตตัสบนรูป = แต้มเหลือในหน้าตัวละคร · ป้ายแต้มสกิลบนปุ่มสกิล = แต้มในผังสกิล · ปุ่มกระเป๋าเปิดกระเป๋าคู่กันได้
//      ทั้งสองหน้าต่างย่อ 20% สเกลเดียว ไม่ทับแถบลัด 1–8 และเมนู ที่ขนาดจอที่รันและอีกขนาด (1366×768 ↔ 1920×1080 สลับด้วย DevTools)
//      4g 4k ตรวจเพิ่มว่าป้ายลดลงทันทีที่เซิร์ฟเวอร์ยืนยันการลงแต้ม (เหลือ 0 = ป้ายหาย) · 1b 8q เปิดหน้าตัวละครจากรูป (ปุ่มกระเป๋าเปิดแค่กระเป๋า)
//   G4.4/G4.6 (แชมป์ 15 ธ.ค.): 4g หน้าต่างสเตตัส V88 ลง STR 1 แต้ม รีโหลดแล้วค่ายังอยู่ · 4k ผังสกิลจากปุ่มสกิลในเมนู อัปดาบกวาด 1 ระดับ
//      รีโหลดแล้วระดับยังอยู่ · ข ต้องมีแต้มสกิล → รันเซิร์ฟเวอร์ทดสอบเพิ่ม --job-level-for "เมืองข-=2" --bron-level-10-for "เมืองก-" · ปุ่มที่ยังไม่เปิดใน 1l เหลือ 15 (G11.2 16 ธ.ค.: ปุ่มปาร์ตี้ในเมนูเปิดแล้ว เหลือ 14)
//   v71 (13 ธ.ค.): 2v ภาพผู้พูด = คนในฉากตรงจุด NPC (ภาพและทิศ) วาดครั้งเดียว · 4v แตะตัวติดตาม = รายการอ่านอย่างเดียว ไม่ส่งคำขอ
//      6c ป้ายชื่อคนยืนชิดไม่ทับ · 7 การ์ดย้ายพื้นที่มีป้ายแมพทั้งสองทาง · 9v ท่าพัก NPC (เฟรมเปลี่ยนตามเวลา ต่างกันตามจุด)
//      แผนที่ทุ่ง (ถ้ำยังไม่เปิด + กุญแจ) ตัวติดตามในทุ่ง · ข้อ 9 เพิ่มเฟรมช้า (long-animation-frame) และหน่วยความจำแผ่นท่าพัก
// ภาพหน้าจอทุกขั้นอยู่ในโฟลเดอร์ผล (ไม่ commit)
//
// ต้องมีเซิร์ฟเวอร์ก่อน:
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้ ใหม่ทุกรอบ> --start-map town-01 \
//     --give mat.slime-jelly:40,mat.slime-jelly:25,mat.slime-jelly:6,currency.coin:300 \
//     --give-for "เมืองข-=mat.slime-jelly:1..28,currency.coin:137" --job-level-for "เมืองข-=2" --bron-level-10-for "เมืองก-"
//   (ครบทุกตัวเลือกนี้ถึงจะผ่านทุกข้อ: เจล 3 กองของ ก = 8s/1b · เงิน ก ≥ 115 = ค่าทดลอง · ของ 28 กองและเงินของ ข = 1b/คลัง
//    · Job Lv 2 ของ ข = แต้มสกิล · ขาดตัวไหนจะล้มกลางทาง ไฟล์บันทึกต้องใหม่ เพราะตัวละครเดิมไม่ได้ของซ้ำ)
//   (--new-player: ไม่ใส่ --start-map · ประตูเมืองเปิดในผังจริงแล้ว ไม่ต้องใส่ --open-links)
//   cd packages/client && npx vite --port 5174 --strictPort                                     (หน้าเว็บแบบพัฒนา)
// แล้วรัน:
//   node tools/e2e/town.mjs --client http://localhost:5174 --port 2667 --size 1366x768
// ตัวเลือก: --size 1920x1080 · --art 0 (ตัววาดชั่วคราว) · --collide (ใส่ ?debug=collide) · --out <โฟลเดอร์> · --chrome <path>
//           --gl d3d11|swiftshader|auto · --no-transfer (ข้ามข้อ 7 ถ้าเซิร์ฟเวอร์ไม่ได้เปิดจุดเชื่อม) · --no-wait (ข้ามข้อ 7d) · --keep
//           --new-player (เริ่มในทุ่ง เดินเข้าประตูเมืองเอง ดูข้อ 0)
//           --rounds 3 (จำนวนรอบไปกลับในข้อ 7)
//           --arrival-timeout 360 (G18.58 วินาทีที่รอจอโหลดหมู่บ้าน #arrival หายหลังเปิดหน้า/รีโหลด)
//           --boot-timeout 120 (วินาทีที่รอหน้าเว็บโหลดเสร็จก่อนเริ่มนับ 30 วินาทีของการเข้าห้องในข้อแรก · รอบ 18)
//           --debug-port 9351 (พอร์ต DevTools ของ Chrome ก ใช้พอร์ตนี้ ข ใช้ +1 · ไม่ใส่ = เลือกพอร์ตว่างเอง)
// ผลออก: exit 0 = ผ่านทุกข้อ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01, propDefsOf } = await import("@upclass/shared/data/maps.ts");
const { TOWN_01, TOWN_01_SPOTS } = await import("@upclass/shared/data/town-01.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { NPC_BY_ID, TALK_RANGE, npcsOnMap } = await import("@upclass/shared/data/npcs.ts");
const { TOWN_V69_ACTORS } = await import("@upclass/shared/data/town-v69.generated.ts");
// (G18.49) 1b: ช่อง "ที่มา" ในกล่องรายละเอียดกระเป๋าสร้างจากข้อมูลเดียวกับที่กระเป๋าใช้ (itemInfo → ตารางดรอปใน shared)
// ไม่เขียนเลขหรือชื่อตายตัว · ตั้งแต่ G7.101 กระเป๋าแสดงชื่อมอนที่ดรอป (ไม่ซ้ำ) อย่างเดียว ไม่มีแผนที่/อัตรา (ui/bag-v88.ts)
const { itemInfo } = await import("../../packages/client/src/logic/bag-v88.ts");
const JELLY = itemInfo("mat.slime-jelly");
const JELLY_FROM = [...new Set(JELLY.sources.map((src) => src.monsterName))];
if (JELLY_FROM.length === 0) throw new Error("เยลลี่สไลม์ไม่มีแหล่งดรอปในตาราง shared (1b ตรวจไม่ได้)");
// (G5.19 · แชมป์ 16 ธ.ค.) จำนวนสกิลที่ยังไม่อยู่ในเกม (ผังสีเทา) อ่านจากตารางสกิล ไม่ตายตัว: G5.19 เปิด 5 ปุ่มแล้ว 10 → 5
const { SKILLS: SKILL_TABLE } = await import("@upclass/shared/data/growth.ts");
const NOT_IN_GAME = SKILL_TABLE.filter((s) => !s.inGame).length;
const { ITEM, ITEM_TYPES } = await import("@upclass/shared/data/items.ts");
const { buyPriceOf, BUY_MAX_QTY } = await import("@upclass/shared/data/shop.ts");
const { CONSUMABLES } = await import("@upclass/shared/data/consumables.ts");
const { compileCollision, isBlocked } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute, routeLength } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);
const { worldMapMarkers } = await import(new URL("../../packages/client/src/logic/world-map.ts", import.meta.url).href);
// (G15.27 ทีม G) ขนาดหน้าต่างตัวละคร/กระเป๋าตามผัง และอัตราย่อ
const { V88_PANELS, V88_SHRINK } = await import(new URL("../../packages/client/src/logic/bag-v88.ts", import.meta.url).href);
// (G4.20 ทีม H · ตรวจโดยทีม G) แปลง S2C.growth.combat เป็นข้อความแถวพลังต่อสู้ แบบเดียวกับหน้าต่าง
const { combatRows } = await import(new URL("../../packages/client/src/logic/combat-stats-view.ts", import.meta.url).href);

// ---------- ตัวเลือก ----------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5174").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2667"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const ART = opt("art", "1");
// (ลูกทีม ก 14 ธ.ค. รอบ 18) เวลารอหน้าเว็บโหลดเสร็จ (สคริปต์ + ภาพ จนฉากเริ่มต่อเซิร์ฟเวอร์) นับแยกจากเวลาเข้าห้องของข้อ 1
// Vite dev ส่งสคริปต์ไม่รวมไฟล์ ~28 MB + โปรไฟล์ Chrome ใหม่ไม่มีแคช: วัดได้ 11–43 วินาทีตามภาระเครื่อง (ครั้งแรกหลัง merge ช้าสุด)
const BOOT_MS = Number(opt("boot-timeout", "120")) * 1000;
// (G18.58 G18.59 G18.57 · แชมป์ 22 ธ.ค.) จอโหลดหมู่บ้าน #arrival (Codex G9.52 ui/loading.ts) คลุมทั้งหน้าจนพื้นตรงกล้องวาดครบ
// ระหว่างนั้นเกมข้างใต้ทำงานแล้ว (HUD อ่านค่าได้) แต่คลิกเมาส์จริงโดนจอโหลด · ทุกครั้งที่เปิดหน้าหรือรีโหลดต้องรอจอนี้หายก่อน
const ARRIVAL_MS = Number(opt("arrival-timeout", "360")) * 1000;
/** เวลาที่จอโหลดค้างแต่ละครั้ง (รายงานท้ายรอบ ดูเวลาโหลดจริง) */
const ARRIVALS = [];
const COLLIDE = flag("collide");
const NEW_PLAYER = flag("new-player");
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-town-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `เมืองก-${RUN}`, b: `เมืองข-${RUN}` };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const msg0 = (m) => {
  try {
    return JSON.parse(m.data);
  } catch {
    return undefined;
  }
};
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);

function findChrome() {
  const given = opt("chrome", process.env.CHROME_PATH);
  const candidates = [
    given,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

// ---------- Chrome + DevTools protocol (แบบเดียวกับ two-players.mjs) ----------
class Page {
  constructor(label, ws) {
    this.label = label;
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    /** ข้อความ [link] ของหน้าเว็บ (ไว้ดูตอนไม่ผ่าน) */
    this.linkLog = [];
    /** (รอบ 18) เวลาที่หน้าหลักเปลี่ยนหน้า/โหลดใหม่ (มากกว่า 1 ครั้งหลังเปิดเกม = หน้าโหลดซ้ำ เช่น Vite สั่งรีโหลด) */
    this.navigations = [];
    ws.addEventListener("message", (m) => {
      const nav = msg0(m);
      if (nav?.method === "Page.frameNavigated" && !nav.params.frame.parentId) {
        this.navigations.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${nav.params.frame.url.replace(/\?.*$/, "")}`);
      }
      if (msg0(m)?.method === "Runtime.consoleAPICalled") {
        const text = msg0(m).params.args.map((a) => a.value ?? a.description ?? "").join(" ");
        if (text.includes("[link]")) this.linkLog.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${text.split("\n")[0].slice(0, 160)}`);
      }
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      }
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 20_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result?.value;
  }

  /** อ่านค่าจาก __upclass (ลองใหม่สูงสุด 5 ครั้งระหว่างหน้าเพิ่งโหลด/ย้ายห้อง) */
  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }

  view() {
    return this.read("__upclass.view()");
  }

  town(fn, ...a) {
    return this.read(`__upclass.town.${fn}(${a.map((x) => JSON.stringify(x)).join(",")})`);
  }

  async key(code, ms = 60) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyM: 77, KeyQ: 81, Escape: 27, Digit1: 49, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55 };
    const key = code === "Escape" ? "Escape" : code.startsWith("Digit") ? code.slice(5) : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  /** modifiers: 8 = Shift (G8.19 · แชมป์ 16 ธ.ค.) · ไม่ใส่ = คลิกธรรมดาเหมือนเดิม */
  async click(x, y, modifiers = 0) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1, modifiers });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1, modifiers });
  }

  /** คลิกขวาจริง (ปุ่มขวาลงแล้วขึ้น) */
  async rightClick(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", buttons: 2, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", buttons: 0, clickCount: 1 });
  }

  /** กดซ้ายค้างที่ from เลื่อนเป็นช่วง ๆ ไป to แล้วปล่อย */
  async drag(from, to, steps = 8) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
      await sleep(16);
    }
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 });
  }

  async wheel(x, y, deltaY) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }

  /** ภาพเฉพาะส่วนของจอ (พิกเซล CSS) */
  async shotClip(name, clip) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

/** พอร์ต DevTools ของ Chrome: --debug-port N ใช้ N และ N+1 · ไม่ใส่ = ให้ระบบเลือกพอร์ตว่าง (หลายเซสชันรันพร้อมกันไม่คุมเบราว์เซอร์กันเอง) */
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}
async function debugPorts() {
  const fixed = Number(opt("debug-port", "0"));
  if (fixed > 0) return [fixed, fixed + 1];
  return [await freePort(), await freePort()];
}

async function launch(label, debugPort, chrome) {
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      // (13 ธ.ค.) เทสต์ต่อ localhost อย่างเดียว: ไม่ใช้พร็อกซีของระบบ (เครื่องที่ตั้ง PAC ไว้ Chrome ค้างก่อนโหลดหน้า)
      "--no-proxy-server",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--hide-scrollbars",
      ...GL_FLAGS,
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch {
      /* Chrome ยังไม่พร้อม */
    }
  }
  if (!target) throw new Error(`เปิด Chrome (${label}) ไม่ได้`);
  const page = await attachPage(label, target.webSocketDebuggerUrl);
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { label, page, proc, profile, exited, debugPort, targetId: target.id };
}

async function attachPage(label, wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return page;
}

/**
 * (แชมป์ G1.9) เซิร์ฟเวอร์ที่มี G1.2 ส่ง nameRequired ให้ตัวละครที่ยังไม่ตั้งชื่อทุกตัว หน้าตั้งชื่อจึงคลุมเกมทุกหน้าต่าง
 * ชุดทดสอบเมืองไม่ได้ทดสอบหน้านี้ (ดู tools/e2e/name-first-login.mjs): กดยืนยันชื่อที่ช่องเติมไว้ให้ (ชื่อเดิมจาก ?name=) ทันทีที่หน้าขึ้น
 * ชื่อซ้ำ (ไม่ควรเกิด ชื่อมีเลขรอบ) = เติมเลขท้ายแล้วกดใหม่ · เซิร์ฟเวอร์ที่ยังไม่มี G1.2 ไม่ส่ง หน้าไม่ขึ้น ตัวนี้ไม่ทำอะไร
 */
const AUTO_NAME_JS = `(() => { globalThis.__e2eAutoNamed = 0; setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); globalThis.__e2eAutoNamed += 1; } catch {} }, 150); })()`;

/**
 * ออกเกม = ปิดแท็บจริง (เปิดแท็บว่างใหม่ก่อน Chrome จะได้ไม่ปิดตัว) · แท็บใหม่ไม่มีความจำของแท็บเก่า (sessionStorage)
 * แต่โปรไฟล์เดิม (localStorage) จึงเป็นตัวละครเดิม · error ของแท็บเก่าย้ายมานับรวม
 */
async function closeGame(br) {
  const base = `http://127.0.0.1:${br.debugPort}`;
  const fresh = await (await fetch(`${base}/json/new?about:blank`, { method: "PUT" })).json();
  const old = br.page;
  const oldId = br.targetId;
  br.page = await attachPage(br.label, fresh.webSocketDebuggerUrl);
  br.page.errors.push(...old.errors);
  br.targetId = fresh.id;
  await fetch(`${base}/json/close/${oldId}`).catch(() => undefined);
  try {
    old.ws.close();
  } catch {}
  await sleep(500);
  return br.page;
}

function gameUrl(slot, name) {
  // ไม่มี ?map= แบบเกมจริง: เซิร์ฟเวอร์เลือกแมพให้ (แมพล่าสุด) ผ่าน JOIN_REDIRECT_CODE
  // mute=1: เจ้าของไม่อยากได้ยินเสียงตอนทดสอบ (เปิดเสียงปกติเมื่อเล่นจริง) · Chrome ใส่ --mute-audio อยู่แล้ว
  const q = new URLSearchParams({ slot, name, fps: "1", mute: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  if (ART === "0") q.set("art", "0");
  if (COLLIDE) q.set("debug", "collide");
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last) return last;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

/**
 * (ลูกทีม ก 14 ธ.ค. รอบ 18) รอหน้าเว็บโหลดเสร็จ = ฉากสร้างแล้ว (__upclass.link มี) และเริ่มต่อเซิร์ฟเวอร์ · ยังไม่นับการเข้าห้อง
 * เดิมข้อ 1 ให้ 30 วินาทีรวมเวลาโหลดหน้า: รอบแรกหลัง merge (Vite แปลงไฟล์ใหม่ + เครื่องมีงานอื่น) โหลดเกิน 30 วินาทีเอง
 * ตอนหมดเวลาหน้ายังไม่มี __upclass ({}) หรือเพิ่งเริ่มต่อ (connecting, redirects []) ทั้งที่การเข้าห้อง + 4310 ใช้แค่ 1–4 วินาที
 */
async function waitBoot(page, tag, since = Date.now()) {
  const t = since;
  const booted = async () => ((await page.eval("!!globalThis.__upclass?.link").catch(() => false)) ? true : undefined);
  try {
    await waitFor(`${tag} หน้าเว็บโหลดเสร็จ`, booted, BOOT_MS, 250);
  } catch (err) {
    const res = await page.eval(RESOURCE_JS).catch(() => undefined);
    throw new Error(`${err.message} (ยังไม่ถึงขั้นเข้าห้อง · สคริปต์ ${JSON.stringify(res?.scripts)} · ภาพ ${JSON.stringify(res?.images)} · โหลดหน้า ${page.navigations.length} ครั้ง)`);
  }
  const ms = Date.now() - t;
  const res = await page.eval(RESOURCE_JS).catch(() => undefined);
  const reloads = page.navigations.length - 1;
  log(`${tag} หน้าเว็บโหลดเสร็จใน ${(ms / 1000).toFixed(1)} วินาที (นับจากสั่งเปิดหน้า · สคริปต์ ${res?.scripts?.n ?? "-"} ไฟล์ ช้าสุด ${res?.scripts?.slowest?.[0] ?? "-"} · ภาพ ${res?.images?.n ?? "-"} ไฟล์)${reloads > 0 ? ` · โหลดหน้าซ้ำ ${reloads} ครั้ง ${page.navigations.join(" / ")}` : ""} · เริ่มนับเวลาเข้าห้อง`);
  return ms;
}

/**
 * (G18.58) รอจอโหลด #arrival ของหน้าใหม่หาย (ตัวเกมเอาออกเองเมื่อต่อห้องแล้วและพื้นตรงกล้องวาดครบ หรือเมื่อหลุดเชื่อมต่อ)
 * since = Date.now() ก่อนสั่งเปิดหน้า: ต้องเป็นเอกสารที่เปิดหลังจากนั้น (performance.timeOrigin) ไม่งั้นหน้าเก่าที่ยังไม่ถูกแทนจะผ่านทันที
 * บันทึกเวลาค้างลง ARRIVALS · หมดเวลา = โยนข้อผิดพลาดพร้อมสถานะจอ (หัวข้อ เปอร์เซ็นต์ ข้อความ ปุ่มลองใหม่)
 */
async function waitArrival(page, tag, since) {
  const ARRIVAL_JS = `(() => {
    if (performance.timeOrigin < ${since - 250}) return { old: true };
    if (document.readyState === "loading") return { old: true };
    const r = document.querySelector("#arrival");
    if (!r) return { gone: true };
    return { gone: false, cls: r.className, title: r.querySelector("h1")?.textContent ?? "", percent: r.querySelector("strong")?.textContent ?? "",
      label: r.querySelector(".arrival-readout span")?.textContent ?? "", retry: !(r.querySelector("button")?.hidden ?? true) };
  })()`;
  let last;
  let named = false;
  const shown = await waitFor(`${tag} จอโหลดหมู่บ้านหาย`, async () => {
    last = await page.eval(ARRIVAL_JS).catch(() => undefined);
    // ช่องตั้งชื่อในจอโหลด (เซฟใหม่ G1.2 nameRequired): AUTO_NAME_JS กดยืนยันชื่อให้เอง รอต่อได้ · จดไว้ในรายงาน
    if (last?.cls?.includes("naming")) named = true;
    return last?.gone ? true : undefined;
  }, ARRIVAL_MS, 250).catch((err) => {
    ARRIVALS.push({ tag, ms: Date.now() - since, gone: false, named });
    throw new Error(`${err.message} · จอโหลด ${JSON.stringify(last)}`);
  });
  const ms = Date.now() - since;
  ARRIVALS.push({ tag, ms, gone: shown, named });
  log(`${tag} จอโหลดหมู่บ้านหายใน ${(ms / 1000).toFixed(1)} วินาที (นับจากสั่งเปิดหน้า${named ? " · ผ่านช่องตั้งชื่อ" : ""})`);
  return ms;
}

/** สรุปเวลาโหลดไฟล์ของหน้า (Resource Timing) ไว้บอกว่าช้าตรงไหนตอนโหลดไม่ทัน */
const RESOURCE_JS = `(() => {
  const r = performance.getEntriesByType("resource");
  const sum = (a) => ({ n: a.length, endMs: Math.round(Math.max(0, ...a.map((x) => x.responseEnd))), slowest: [...a].sort((x, y) => y.duration - x.duration).slice(0, 2).map((x) => x.name.replace(location.origin, "").replace(/\\?.*$/, "") + " " + Math.round(x.duration) + "ms") });
  return { scripts: sum(r.filter((x) => /\\.(ts|js|mjs)(\\?|$)/.test(x.name))), images: sum(r.filter((x) => /\\.(webp|png|jpg)(\\?|$)/.test(x.name))) };
})()`;

const me = (v) => v?.players.find((p) => p.self);
/** ประตูเมืองฝั่งเมือง (v69 meadow-gate (6060,550) มาถึง (6060,785)) และฝั่งทุ่ง (town-gate (5500,3990) มาถึง (5500,3808)) */
const TOWN_GATE = TOWN_01.links.find((l) => l.to === "meadow-01");
const MEADOW_GATE = MEADOW_01.links.find((l) => l.to === "town-01");
/** ความลื่นและการโหลดภาพ (กล่อง ?fps=1 · performance.memory ของ Chrome · ตัวนับของ MapArt) */
const PERF_JS = `(() => {
  const t = document.querySelector(".upclass-fps")?.textContent ?? "";
  const m = performance.memory;
  // เฟรมช้า >= 50 ms ตั้งแต่อ่านครั้งก่อน พร้อมสคริปต์ที่กินเวลามากสุด (long-animation-frame ของ Chrome)
  const loaf = (globalThis.__e2eLoaf ?? []).splice(0).filter((e) => e.duration >= 50).sort((x, y) => y.duration - x.duration).slice(0, 3)
    .map((e) => ({ ms: Math.round(e.duration), block: Math.round(e.blockingDuration), script: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)),
      top: [...e.scripts].sort((x, y) => y.duration - x.duration).slice(0, 2).map((s) => Math.round(s.duration) + "ms " + String(s.invoker).slice(0, 50) + " @" + String(s.sourceURL).split("/").pop().split("?")[0] + ":" + s.sourceFunctionName) }));
  return { fps: t, heapMB: m ? Math.round(m.usedJSHeapSize / 1048576) : null, art: globalThis.__upclassMapArt?.() ?? null, loaf };
})()`;
/** เริ่มเก็บเฟรมช้า (ครั้งเดียวต่อหน้า) */
const LOAF_JS = `(() => { if (globalThis.__e2eLoaf) return true; globalThis.__e2eLoaf = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__e2eLoaf.push(e.toJSON()); }).observe({ type: "long-animation-frame", buffered: true }); } catch {} return true; })()`;
/** กล่องตัวติดตามภารกิจบนจอ (v71) */
const TRACKER_JS = `(() => { const b = document.querySelector(".ahud-tracker"); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: Math.round(r.width), h: Math.round(r.height), text: b.textContent }; })()`;
/**
 * ช่องโจมตีใช้ได้ไหม กับคำแนะนำปุ่มที่แสดงจริงบนจอ (HUD ภาพ = DOM · ตัววาดชั่วคราว = ข้อความ Phaser)
 * r8: HUD V34 แสดงแถบช่องลัดตลอด ในเมืองช่องโจมตีจางและใช้ไม่ได้ (hotbar = ใช้ได้)
 */
const HUD_JS = `(() => {
  const hud = __upclass.scene.hud;
  if (document.querySelector(".ahud")) return { hotbar: hud.combat !== false && !!document.querySelector('.ahud-hotbar [data-slot="basic"]'), help: document.querySelector(".ahud-help")?.textContent ?? "" };
  return { hotbar: !!hud.skill?.visible, help: hud.help?.text ?? "" };
})()`;
const redirects = (page) => page.read("__upclass.link.redirectLog ?? []");
const byName = (v, name) => v?.players.filter((p) => p.name === name && !p.disconnected) ?? [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);

// ---------- เดินตามทางด้วยปุ่มจริง ----------
const MAPS = {
  "town-01": { world: compileCollision(TOWN_01) },
  "meadow-01": { world: compileCollision(MEADOW_01) },
};
for (const m of Object.values(MAPS)) m.grid = new RouteGrid(m.world, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };
const snap = (mapId, p) => MAPS[mapId].grid.centerOf(MAPS[mapId].grid.nearestFree(p));
const isFree = (mapId, p) => !isBlocked(MAPS[mapId].world, p.x, p.y, PLAYER.bodyRadius - 0.5);

async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

const predicted = (page) => page.eval("__upclass.predicted() ?? null").catch(() => null);
/**
 * (G18.11 แชมป์ 16 ธ.ค.) ตำแหน่งพร้อมแมพที่ห้องบอก (ย้ายแมพอยู่ = null) · walkTo ใช้หยุดกดเดินทันทีที่แมพเปลี่ยน
 * เดิม walkTo รู้ว่าย้ายแมพจาก until() อย่างเดียว ซึ่งอ่านไม่ได้ช่วงโหลดแมพ (read ลอง 5 ครั้งแล้วได้ 0) จึงเดินตามทางของเมืองต่อในทุ่ง
 * กด A/AS/S หลังถึง 0.1–0.4 วินาที ตัวไหล 83 px (town-1920b ข้อ 7-2) ไม่ใช่ปุ่มค้างที่เกมกันไม่อยู่
 */
const predictedOn = (page) =>
  page.eval("(() => { const p = __upclass.predicted(); const st = __upclass.scene?.link?.state; return { p: p ? { x: p.x, y: p.y } : null, map: (st && st.mapId) || null }; })()").catch(() => ({ p: null, map: undefined }));

/** (G18.9) ตัวบันทึกช่วงย้ายแมพ: แถวใหม่เมื่อตำแหน่ง ปุ่ม WASD ที่เกมเห็น หรือแมพเปลี่ยน (สูงสุด 2000 แถว) */
const XFER_JS = `(() => { const g = (globalThis.__e2eXfer = { t0: performance.now(), rows: [] }); const tick = () => { if (globalThis.__e2eXfer !== g || g.rows.length >= 2000) return; try { const sc = __upclass.scene; const p = __upclass.predicted(); const k = sc.keys; const keys = ["W", "A", "S", "D"].filter((c) => k && k[c] && k[c].isDown).join(""); const map = (sc.link && sc.link.state && sc.link.state.mapId) || null; const row = { t: Math.round(performance.now() - g.t0), x: p ? Math.round(p.x) : null, y: p ? Math.round(p.y) : null, keys, map }; const last = g.rows[g.rows.length - 1]; if (!last || last.x !== row.x || last.y !== row.y || last.keys !== row.keys || last.map !== row.map) g.rows.push(row); } catch {} requestAnimationFrame(tick); }; requestAnimationFrame(tick); return true; })()`;

/** สรุปหลังถึงแมพปลายทาง: ขยับไปกี่ px และตอนขยับเกมเห็นปุ่มอะไรกดอยู่ (ไม่มีปุ่ม = ไม่ใช่เทสต์กดเดิน) */
function xferAfter(rows, toMap) {
  const i = rows.findIndex((r) => r.map === toMap && r.x !== null);
  if (i < 0) return "ไม่มีบันทึกเฟรมหลังถึง";
  let moved = 0;
  const keys = new Set();
  for (let k = i + 1; k < rows.length; k++) {
    const a = rows[k - 1];
    const b = rows[k];
    if (b.x === null || a.x === null) continue;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d > 0 && d < 80) {
      moved += d;
      keys.add(b.keys || a.keys || "ไม่มีปุ่ม");
    }
  }
  const end = rows[rows.length - 1];
  return `หลังถึงขยับ ${moved.toFixed(0)} px จาก (${rows[i].x}, ${rows[i].y}) ถึง (${end.x}, ${end.y})${moved > 0 ? ` ตอนขยับเกมเห็นปุ่ม ${[...keys].join("/")}` : ""}`;
}

/** การเดินครั้งล่าสุดของ walkTo (ไว้บอกสาเหตุตอนไม่ถึง · G18.9) */
let lastWalk = {};
const walkText = (w) => `${w.why} · หาทางใหม่ ${w.replans} (ติด ${w.stuck} จบทาง ${w.done}) · อ่านตำแหน่ง ${w.polls} ครั้ง ช้าสุด ${w.pollMaxMs} ms · ห่างเป้า ${Number.isFinite(w.left) ? w.left.toFixed(0) : "?"} px · ${((w.ms ?? 0) / 1000).toFixed(1)} วินาที`;

/**
 * เดินไป goal ตามทาง A* ของแมพ mapId · until() คืน true = หยุดทันที (เช่น ได้ตั๋วย้ายแมพแล้ว)
 * (G18.9) timeoutMs = เวลาที่ยอมให้ไม่เข้าใกล้ขึ้น ยังเข้าใกล้อยู่เดินต่อได้ถึง 2 เท่า (เครื่องหนักเดินช้าลงแต่ยังไปถึง)
 */
async function walkTo(page, mapId, goal, stopAt = 16, timeoutMs = 20_000, until) {
  const start = Date.now();
  const hardEnd = start + timeoutMs * 2;
  let progressAt = start;
  const held = new Set();
  let replans = 0;
  let follower;
  let lastMoveAt = Date.now();
  let lastPos;
  let pollsSinceMove = 0;
  let bestLeft = Infinity;
  /** เคยเห็นว่าอยู่แมพ mapId แล้ว (หลังจากนั้นแมพเปลี่ยน = หยุดเดิน ไม่กดปุ่มในแมพใหม่) */
  let seenMap = false;
  const w = { why: "หมดเวลา", replans: 0, stuck: 0, done: 0, polls: 0, pollMaxMs: 0, left: Infinity };
  lastWalk = w;
  try {
    while (Date.now() < hardEnd && Date.now() - progressAt < timeoutMs) {
      if (until && (await until())) return (w.why = "ถึง (เงื่อนไขหยุด)", true);
      const asked = Date.now();
      const read = await predictedOn(page);
      if (read.map === mapId) seenMap = true;
      else if (seenMap && read.map !== undefined) {
        // ย้ายแมพแล้ว (หรือกำลังย้าย): ปล่อยปุ่มทันที (finally) ไม่เดินตามทางของแมพเดิมในแมพใหม่
        if (until && (await until())) return (w.why = "ถึง (เงื่อนไขหยุด)", true);
        return (w.why = "แมพเปลี่ยนระหว่างเดิน", false);
      }
      const pos = read.p;
      w.polls++;
      w.pollMaxMs = Math.max(w.pollMaxMs, Date.now() - asked);
      if (!pos) {
        await sleep(80);
        continue;
      }
      const left = dist(goal, pos);
      w.left = left;
      if (left <= stopAt) return (w.why = "ถึง", true);
      if (!lastPos || dist(pos, lastPos) > 3) {
        lastPos = pos;
        lastMoveAt = Date.now();
        pollsSinceMove = 0;
      } else pollsSinceMove++;
      // ติด = ไม่ขยับ 1.2 วินาที และอ่านตำแหน่งได้อย่างน้อย 8 ครั้งในช่วงนั้น (หน้าเว็บค้างทั้งก้อนไม่นับเป็นติด)
      const stuck = Date.now() - lastMoveAt > 1_200 && pollsSinceMove >= 8;
      // เข้าใกล้เป้าขึ้นจริง (≥ 16 px): เริ่มนับโควตาหาทางใหม่และเวลาใหม่ ให้หมดเฉพาะตอนวนไม่คืบหน้า
      if (left < bestLeft - 16) {
        bestLeft = left;
        replans = 0;
        progressAt = Date.now();
      }
      if (follower?.done && !stuck && left <= stopAt + 24) {
        await setKeys(page, held, eightWay(goal.x - pos.x, goal.y - pos.y));
        await sleep(30);
        continue;
      }
      if (!follower || follower.done || stuck) {
        if (follower && (stuck || follower.done)) {
          replans++;
          w.replans++;
          if (stuck) w.stuck++;
          else w.done++;
        }
        if (replans > 3) return (w.why = "หาทางใหม่เกิน 3 ครั้งโดยไม่เข้าใกล้ขึ้น", false);
        const route = findRoute(MAPS[mapId].grid, pos, goal);
        if (!route) return (w.why = "หาทางไม่ได้", false);
        follower = new RouteFollower(route, 12);
        lastMoveAt = Date.now();
        pollsSinceMove = 0;
      }
      await setKeys(page, held, follower.steer(pos));
      await sleep(30);
    }
    if (Date.now() >= hardEnd) w.why = "หมดเวลา (2 เท่า)";
    else w.why = "หมดเวลา (ไม่เข้าใกล้ขึ้น)";
    return false;
  } finally {
    w.ms = Date.now() - start;
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

/** บันทึกตำแหน่งตัวเองทุกเฟรม (x, y จากเซิร์ฟเวอร์ · dx, dy ที่วาด) */
const trackStart = (page, name) =>
  page.eval(`(() => {
    const t = (globalThis.__e2eTrack = { samples: [], on: true });
    const loop = () => {
      if (!t.on) return;
      const p = globalThis.__upclass?.playerByName?.(${JSON.stringify(name)});
      if (p) {
        const last = t.samples[t.samples.length - 1];
        const dx = p.drawn ? p.drawn.x : null;
        const dy = p.drawn ? p.drawn.y : null;
        if (!last || last.x !== p.x || last.y !== p.y || last.dx !== dx || last.dy !== dy) t.samples.push({ x: p.x, y: p.y, dx, dy });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return true;
  })()`);
const trackStop = (page) => page.eval("(() => { const t = globalThis.__e2eTrack; if (!t) return []; t.on = false; return t.samples; })()").catch(() => []);

/** ข้อความแจ้งเตือนบนจอ (HUD แบบ A เป็น DOM · ตัววาดชั่วคราวเป็น Phaser อ่านไม่ได้ คืน []) */
const notices = (page) => page.eval(`[...document.querySelectorAll(".ahud-notice")].map((n) => n.textContent)`).catch(() => []);

// ---------- ผล ----------
const results = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} · ${no}. ${name} · ${detail}`);
}

// ---------- r8 (13 ธ.ค.): HUD V34 · ปุ่มที่ยังไม่เปิด · กระเป๋า · ตั้งค่า · ร้านรับซื้อ ----------
const skipped = [];
/** ข้อที่รันไม่ได้บนสาขานี้ (ไม่นับว่าผ่าน ไม่นับว่าไม่ผ่าน แสดงแยกในสรุป) */
function skip(no, name, why) {
  skipped.push({ no, name, why });
  log(`ข้าม · ${no}. ${name} · ${why}`);
}
/** อ่านค่าจากตัวตรวจของ HUD (มีเฉพาะหน้าเว็บแบบพัฒนา) */
const hudRead = (page, expr) => page.eval(`globalThis.__upclassHud ? __upclassHud.${expr} : undefined`).catch(() => undefined);
/**
 * (r13) หน้าเกมพอดีจอ: html body #game ไม่สูง/กว้างเกินหน้าต่าง และสั่งเลื่อนแล้วไม่ขยับ
 * เคยเกิน 4 px (ผืนเกมเป็น inline วางบนเส้นฐานตัวอักษร) โฟกัสปุ่มหรือ scrollIntoView แล้วทั้งหน้าเลื่อน ฉากขยับ
 */
const pageFit = (page) =>
  page.eval(`(() => {
    const W = innerWidth, H = innerHeight;
    const out = { W, H, scrollX, scrollY };
    let ok = scrollX === 0 && scrollY === 0;
    for (const [k, e] of [["html", document.documentElement], ["body", document.body], ["game", document.getElementById("game")]]) {
      const at = [e.scrollTop, e.scrollLeft];
      e.scrollTop = 99;
      e.scrollLeft = 99;
      const moved = [e.scrollTop, e.scrollLeft];
      e.scrollTop = at[0];
      e.scrollLeft = at[1];
      out[k] = { h: e.scrollHeight, w: e.scrollWidth, at, moved };
      if (e.scrollHeight > H || e.scrollWidth > W || at.some(Boolean) || moved.some(Boolean)) ok = false;
    }
    out.ok = ok;
    return out;
  })()`);
const sentByType = (page) => page.eval("({ ...(__upclass.link.sentByType ?? {}) })").catch(() => ({}));
const sentDiff = (before, after) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((t) => (after[t] ?? 0) !== (before[t] ?? 0)).map((t) => `${t} +${(after[t] ?? 0) - (before[t] ?? 0)}`);
const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const boxOverlap = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
/** กระเป๋าที่เซิร์ฟเวอร์ยืนยัน (ฉากเก็บจาก S2C/สถานะ ไม่ใช่ที่ HUD วาด) */
const bagOf = (page) =>
  page.eval(`(() => { const s = [...__upclass.scene.bag.values()]; const sum = (id) => s.filter((x) => x.itemTypeId === id).reduce((n, x) => n + x.qty, 0); return { stacks: s.length, coins: sum(${JSON.stringify(ITEM.coin)}), jelly: sum(${JSON.stringify(ITEM.slimeJelly)}), items: s.filter((x) => x.itemTypeId !== ${JSON.stringify(ITEM.coin)}).length }; })()`);
const HUD_BLOCKS = ["status", "shortcuts", "minimap", "tracker", "chat", "hotbar", "menu"];

/** กล่องบนจอของแต่ละกลุ่ม: ครบ ไม่ทับกัน ไม่ล้นจอ */
async function hudBlocksCheck(page) {
  const blocks = (await hudRead(page, "blocks()")) ?? {};
  const missing = HUD_BLOCKS.filter((n) => !blocks[n]);
  const overlaps = [];
  for (let i = 0; i < HUD_BLOCKS.length; i++)
    for (let j = i + 1; j < HUD_BLOCKS.length; j++) {
      const [p, q] = [blocks[HUD_BLOCKS[i]], blocks[HUD_BLOCKS[j]]];
      if (p && q && boxOverlap(p, q)) overlaps.push(`${HUD_BLOCKS[i]}×${HUD_BLOCKS[j]}`);
    }
  const outside = HUD_BLOCKS.filter((n) => blocks[n] && (blocks[n].x < 0 || blocks[n].y < 0 || blocks[n].x + blocks[n].w > W + 1 || blocks[n].y + blocks[n].h > H + 1));
  return { blocks, missing, overlaps, outside, ok: missing.length === 0 && overlaps.length === 0 && outside.length === 0 };
}

async function stepHudLayout(page) {
  const NAME = `HUD ตามแบบ V34 ครบ 8 กลุ่ม (ซ้ายบน ปุ่มลัดบน มินิแมป+ตัวติดตาม แชท ช่องลัด+AUTO เมนู 4×2) ไม่ทับกัน ไม่ล้นจอ ค่าจริง · หน้าเว็บพอดีจอ (ไม่สูงเกิน สั่งเลื่อนไม่ขยับ) · Dash นับถอยหลังตามเวลาที่วัดจริง`;
  if (ART === "0") return skip("1h", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  try {
    await waitFor("HUD วาดครบ", async () => ((await hudBlocksCheck(page)).missing.length === 0 ? true : undefined), 10_000).catch(() => false);
    const c = await hudBlocksCheck(page);
    const painted = (await hudRead(page, "painted()")) ?? {};
    const layout = await hudRead(page, "layout()");
    const chat = await hudRead(page, "chat()");
    const slots = (await hudRead(page, "slots()")) ?? [];
    const v = await page.view();
    const self = me(v);
    const shown = await page.eval("(() => { const h = __upclass.scene.hud; return { stats: h.stats && { level: h.stats.level, hp: Math.round(h.stats.hp), maxHp: h.stats.maxHp, exp: h.stats.exp }, wallet: h.wallet ?? null, combat: h.combat }; })()");
    const bag = await bagOf(page);
    const paintedOk = ["status", "shortcuts", "hotbar", "menu"].every((k) => painted[k] > 20);
    const honest = shown.stats?.level === self?.level && shown.stats?.hp === Math.round(self?.hp ?? -1) && shown.wallet === bag.coins;
    const keys = slots.map((s) => s.key).join(" ");
    const fit = await pageFit(page);
    await page.shot("01h-hud");
    // Dash: ทีม ง เรียก hud.setDash ด้วยเวลา performance.now() · หน้าช่องต้องขึ้นคูลดาวน์ที่เหลือ และหายเมื่อส่ง null
    // (r13) เทียบกับเวลาที่วัดจริงในหน้าเว็บ ไม่ใช่เวลาที่ตั้งใจหลับ: เครื่องช้าไม่ทำให้ตกเอง แต่ยังจับได้ถ้าเงาค้าง กลับด้าน หรือใช้นาฬิกาผิด
    // ก. อ่านทันทีในคำสั่งเดียวกับ setDash: เงา = (2000 − เวลาที่ผ่านไปจริง) / 3000
    const d0 = await page.eval(`(() => { const t0 = performance.now(); __upclass.scene.hud.setDash({ readyAtMs: t0 + 2000, cooldownMs: 3000 }); const f = __upclassHud.slots()[0].face; return { t0, t1: performance.now(), f }; })()`);
    const set0 = { lo: (2000 - (d0.t1 - d0.t0)) / 3000, hi: 2000 / 3000 };
    const dashSet = d0.f?.active === true && d0.f.fraction >= set0.lo - 1e-9 && d0.f.fraction <= set0.hi + 1e-9;
    // ข. รอแล้วรอเฟรมใหม่ 2 เฟรม (HUD คิดเงาใหม่ทุกเฟรม) อ่านพร้อมเวลาจริง: ต้องลดลง ไม่นำหน้าเวลาจริง และตามหลังไม่เกิน 0.02 (60 ms)
    await sleep(600);
    const d1 = await page.eval(`new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok({ now: performance.now(), f: __upclassHud.slots()[0].face }))))`);
    const want1 = (d0.t0 + 2000 - d1.now) / 3000;
    const dashOn = d1.f;
    const behind = dashOn?.active ? dashOn.fraction - want1 : null;
    const dashTick =
      want1 > 0.02
        ? dashOn?.active === true && dashOn.fraction < d0.f.fraction && behind >= -0.002 && behind <= 0.02
        : want1 <= 0
          ? dashOn?.active === false
          : true;
    const hb = (await hudRead(page, "blocks()"))?.hotbar;
    if (hb) await page.shotClip("01h-dash-cooldown", { x: hb.x - 10, y: hb.y - 20, width: hb.w + 20, height: hb.h + 30 });
    // ค. ส่ง null แล้วเงาหายทันที
    const dashOff = await page.eval(`(() => { __upclass.scene.hud.setDash(null); return __upclassHud.slots()[0].face; })()`);
    const dashOk = dashSet && dashTick && dashOff?.active === false;
    const dashNote = `ตั้ง ${d0.f?.fraction?.toFixed(4)} (ควร ${set0.lo.toFixed(4)}–${set0.hi.toFixed(4)}) · ผ่านไป ${Math.round(d1.now - d0.t0)} ms เงา ${dashOn?.fraction?.toFixed(4)} ควร ${want1.toFixed(4)} ช้ากว่า ${behind === null ? "-" : behind.toFixed(4)} "${dashOn?.label ?? ""}"`;
    record(
      "1h",
      NAME,
      c.ok && fit.ok && paintedOk && honest && dashOk && layout?.percent === 85 && keys === "Shift คลิก 1 2 3 4 5 6 7 8" && chat?.lines.some((l) => l.includes("เข้าสู่")) && shown.combat === false,
      `กล่องบนจอ ${JSON.stringify(c.blocks)} · ขาด ${c.missing.join(",") || "-"} · ทับ ${c.overlaps.join(",") || "-"} · ล้น ${c.outside.join(",") || "-"} · พื้นที่วาดจริง % ${JSON.stringify(painted)} · ขนาด ${layout?.percent}% (บน ${layout?.canvas} ล่าง ${Number(layout?.bottom).toFixed(3)}) · ค่าที่แสดง ${JSON.stringify(shown.stats)} เงิน ${shown.wallet} · เซิร์ฟเวอร์ Lv ${self?.level} HP ${Math.round(self?.hp ?? -1)} เงิน ${bag.coins} · ช่องลัด ${keys} · หน้าพอดีจอ ${fit.ok} ${JSON.stringify({ H: fit.H, html: fit.html.h, body: fit.body.h, game: fit.game.h, moved: [fit.html.moved, fit.body.moved, fit.game.moved] })} · Dash ${dashNote} → null ${JSON.stringify(dashOff)} · ช่องโจมตีในเมืองใช้ได้ ${shown.combat} · แชท ${JSON.stringify(chat?.lines)}`,
    );
  } catch (err) {
    await page.shot("01h-fail");
    record("1h", NAME, false, err.message);
  }
}

// ---------- r10 (13 ธ.ค.): กรอบมุมกล้องบนมินิแมป A (V80) ----------
/** ชื่อปุ่ม +/− ของมินิแมป (TH.hud.zoomIn / zoomOut ใน packages/client/src/logic/text-th.ts) */
const TH_ZOOM_IN = "ขยายมินิแมป";
const TH_ZOOM_OUT = "ย่อมินิแมป";
async function stepMiniFrame(page) {
  const NAME = "มินิแมป A มีกรอบมุมกล้อง (V80) ตรงกับส่วนที่กล้องเห็นจริง (cam.worldView) ที่ซูม 100% และ 150% · ตามปุ่ม +/− ของมินิแมป (คลิกเมาส์จริง) · เส้นสีครีมแบบ radar() ของ Codex";
  if (ART === "0") return skip("1v", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีมินิแมป A");
  const near = (p, q, eps) => Math.abs(p - q) <= eps;
  const KEYS = ["x", "y", "width", "height"];
  /** ตั้งซูม รอเลื่อนนุ่ม (160 ms) และมินิแมปรอบถัดไป (ทุก 200 ms) จนกรอบที่วาดใช้ส่วนที่กล้องเห็นตอนนี้ */
  const settleAt = async (percent) => {
    await page.eval(`__upclass.zoom.set(${percent})`);
    // (รอบ 12) กล้องต้องถึงสเกลเป้าหมายแล้ว (ซูมจริง = targetScale ของตัวซูม) ไม่งั้นจับได้ก่อนเริ่มเลื่อน/กลางทาง
    // ที่กรอบตรงกล้องพอดีแต่กล้องยังไม่ถึง 150% (เคยได้สัดส่วน 1.0 และ 0.83 แทน 0.667)
    const got = await waitFor(`กรอบมินิแมปตามกล้อง ${percent}%`, async () => {
      const cam = await page.eval("__upclass.cameraProbe()");
      const z = await page.eval("__upclass.zoom.read()");
      const fr = await hudRead(page, "miniFrame()");
      const arrived = cam && z && Math.abs(cam.zoom - z.targetScale) < 1e-6;
      if (cam?.zoomLevel !== percent || !fr?.view || !arrived) return undefined;
      return KEYS.every((k) => near(cam.view[k], fr.view[k], 0.5)) ? { cam, fr } : undefined;
    }, 5_000).catch(() => undefined);
    return got ?? { cam: await page.eval("__upclass.cameraProbe()"), fr: await hudRead(page, "miniFrame()"), late: true };
  };
  /** กรอบที่วาด = ส่วนที่กล้องเห็นผ่านการวางแผนที่เดียวกับจุดบนมินิแมป (ox + x × scale) */
  const matches = ({ cam, fr }) =>
    Boolean(cam && fr?.rect && fr.view) &&
    KEYS.every((k) => near(cam.view[k], fr.view[k], 0.5)) &&
    near(fr.rect.x, fr.projection.ox + fr.view.x * fr.projection.scale, 0.05) &&
    near(fr.rect.y, fr.projection.oy + fr.view.y * fr.projection.scale, 0.05) &&
    near(fr.rect.w, fr.view.width * fr.projection.scale, 0.05) &&
    near(fr.rect.h, fr.view.height * fr.projection.scale, 0.05);
  /** เส้นสีครีม #f9e5aa: แดงและเขียวสูง น้ำเงินต่ำกว่า (อ่านสีที่สว่างที่สุดตรงเส้น) */
  const cream = (c) => Array.isArray(c) && c[0] >= 150 && c[1] >= 135 && c[0] - c[2] >= 25;
  const lineSeen = (fr) => [fr?.edgeColor?.top, fr?.edgeColor?.left].some(cream);
  const miniShot = async (name) => {
    const box = (await hudRead(page, "blocks()"))?.minimap;
    if (box) await page.shotClip(name, { x: box.x - 6, y: box.y - 6, width: box.w + 12, height: box.h + 12 });
  };
  const buttonBox = (label) =>
    page.eval(`(() => { const b = document.querySelector('button[aria-label="${label}"]'); if (!b || b.disabled) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  try {
    const at100 = await settleAt(100);
    await miniShot("01v-mini-frame-100");
    const at150 = await settleAt(150);
    await miniShot("01v-mini-frame-150");
    const ratio = at100.fr?.rect && at150.fr?.rect ? at150.fr.rect.w / at100.fr.rect.w : NaN;
    const ratioH = at100.fr?.rect && at150.fr?.rect ? at150.fr.rect.h / at100.fr.rect.h : NaN;
    // ปุ่ม + ของมินิแมป (คลิกเมาส์จริง): แผนที่ขยาย กรอบขยายตามซูมมินิแมป กล้องเท่าเดิม แล้ว − คืนค่า
    const z0 = at150.fr?.zoom;
    const plus = await buttonBox(TH_ZOOM_IN);
    let zoomed;
    let restored;
    if (plus) {
      await page.click(plus.x + plus.w / 2, plus.y + plus.h / 2);
      await sleep(300);
      zoomed = await hudRead(page, "miniFrame()");
      await miniShot("01v-mini-frame-150-plus");
      const minus = await buttonBox(TH_ZOOM_OUT);
      if (minus) await page.click(minus.x + minus.w / 2, minus.y + minus.h / 2);
      await sleep(300);
      restored = await hudRead(page, "miniFrame()");
    }
    const plusOk =
      Boolean(plus && zoomed?.rect && at150.fr?.rect) &&
      zoomed.zoom > z0 &&
      near(zoomed.rect.w / at150.fr.rect.w, zoomed.zoom / z0, 0.01) &&
      matches({ cam: at150.cam, fr: zoomed }) &&
      restored?.zoom === z0;
    const back = await settleAt(100);
    const pass =
      !at100.late && !at150.late && matches(at100) && matches(at150) && near(ratio, 100 / 150, 0.005) && near(ratioH, 100 / 150, 0.005) && lineSeen(at100.fr) && lineSeen(at150.fr) && plusOk && back.cam?.zoomLevel === 100;
    const brief = (r) => r && { zoom: r.zoom, view: r.view && Object.fromEntries(KEYS.map((k) => [k, Math.round(r.view[k])])), rect: r.rect, clipped: r.clipped, edge: r.edgeColor };
    record(
      "1v",
      NAME,
      pass,
      `100%: กล้อง ${JSON.stringify(at100.cam?.view && Object.fromEntries(KEYS.map((k) => [k, Math.round(at100.cam.view[k])])))} กรอบ ${JSON.stringify(brief(at100.fr))}${at100.late ? " (รอเกิน 5 วินาที)" : ""} · 150%: กล้อง ${JSON.stringify(at150.cam?.view && Object.fromEntries(KEYS.map((k) => [k, Math.round(at150.cam.view[k])])))} กรอบ ${JSON.stringify(brief(at150.fr))}${at150.late ? " (รอเกิน 5 วินาที)" : ""} · กว้าง 150/100 = ${ratio.toFixed(4)} สูง ${ratioH.toFixed(4)} (ควร 0.6667) · ปุ่ม + มินิแมป ซูม ${z0} → ${zoomed?.zoom} กรอบ ${JSON.stringify(zoomed?.rect)} · ปุ่ม − กลับ ${restored?.zoom} · แบบเส้น ${JSON.stringify(at100.fr?.style)} · คืนกล้อง ${back.cam?.zoomLevel}%`,
    );
  } catch (err) {
    await page.shot("01v-fail");
    await page.eval("__upclass.zoom.reset()").catch(() => {});
    record("1v", NAME, false, err.message);
  }
}

async function stepLocked(page) {
  const NAME = "ปุ่มของระบบที่ยังไม่มี (ปุ่มลัดบน 6 · เมนู 2 · ปาร์ตี้ G11.2 และแชต A G11.4 เปิดแล้ว ไม่นับ) กดด้วยเมาส์จริง ขึ้น “ยังไม่เปิด” ไม่ส่งอะไรไปเซิร์ฟเวอร์ · แท็บระบบเปิดได้";
  if (ART === "0") return skip("1l", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  try {
    const list = (await hudRead(page, "locked()")) ?? [];
    const before = await sentByType(page);
    const bad = [];
    for (const L of list) {
      if (!L.box) {
        bad.push(`${L.name}: มองไม่เห็น`);
        continue;
      }
      const c = center(L.box);
      await page.click(c.x, c.y);
      await sleep(150);
      const n = (await hudRead(page, "notices()")) ?? [];
      if (!n.some((t) => t.includes("ยังไม่เปิด") && t.includes(L.name))) bad.push(`${L.name}: ไม่มีข้อความแจ้ง (${n.join(" / ")})`);
    }
    // แท็บแชต: ระบบ (แชต A G11.13 อยู่ในปุ่ม •••) แล้วกลับทั้งหมด
    const tabs = await page.eval(`[...document.querySelectorAll(".chat-a-tab")].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.tab, x: r.x + r.width / 2, y: r.y + r.height / 2 }; })`);
    const sys = tabs.find((t) => t.id === "system");
    await page.click(sys.x, sys.y);
    await sleep(150);
    const sysItem = await page.eval(`(() => { const b = document.querySelector('.chat-a-pop[data-kind="more"] .chat-a-do'); const r = b?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (sysItem) await page.click(sysItem.x, sysItem.y);
    await sleep(150);
    const chatSys = await hudRead(page, "chat()");
    await page.shot("01l-locked");
    const all = tabs.find((t) => t.id === "all");
    await page.click(all.x, all.y);
    await sleep(500);
    const diff = sentDiff(before, await sentByType(page));
    record(
      "1l",
      NAME,
      // (G4.6 · แชมป์ 15 ธ.ค.) ปุ่มสกิลในเมนูเปิดผังสกิลแล้ว (เมนู 3) · (G11.4 16 ธ.ค.) แท็บแชต 3 กับช่องแชตเปิดแล้ว: เหลือ 11 · (G11.2 16 ธ.ค.) ปุ่มปาร์ตี้ในเมนูเปิดหน้าต่างปาร์ตี้แล้ว: เหลือ 10 (เมนู 2)
      list.length === 8 && await page.eval("document.querySelectorAll('[data-hunt]:not([data-locked])').length === 2") && bad.length === 0 && diff.length === 0 && chatSys?.tab === "system" && chatSys.lines.length > 0,
      `ปุ่ม ${list.length} ปุ่ม (${list.map((l) => l.name).join(", ")}) · ปัญหา ${bad.join(" | ") || "-"} · ข้อความที่ส่งออกระหว่างกด ${diff.join(", ") || "ไม่มี"} · แท็บระบบ ${JSON.stringify(chatSys)}`,
    );
  } catch (err) {
    await page.shot("01l-fail");
    record("1l", NAME, false, err.message);
  }
}

// ---------- รอบ 11 (13 ธ.ค.): ร้านและกระเป๋าแบบ D2 ----------
/** ตำแหน่งตัวเรา (ที่ทาย) และซูมกล้อง: ล้อเมาส์/คลิกขวาในหน้าต่างต้องไม่เปลี่ยนสองค่านี้ */
const worldState = (page) => page.eval("(() => { const s = __upclass.scene; const p = s.selfPos(); return { x: p.x, y: p.y, zoom: s.cameras.main.zoom }; })()").catch(() => undefined);
const sameWorld = (a, b) => !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) < 2 && Math.abs(a.zoom - b.zoom) < 1e-6;
const d2 = (page) => hudRead(page, "d2()");
/** ภาพ D2 ทุกไฟล์โหลดเสร็จ (เกมโหลดล่วงหน้าตั้งแต่เริ่ม) · รอได้ถึง 10 วินาทีก่อนเก็บภาพ ไม่ครบ = ไม่ผ่าน */
async function d2Art(page) {
  const t0 = Date.now();
  let r = await d2(page);
  while (!r?.artReady && !r?.artMissing?.length && Date.now() - t0 < 10_000) {
    await sleep(200);
    r = await d2(page);
  }
  return { ok: r?.artReady === true, ms: Date.now() - t0, missing: r?.artMissing ?? [] };
}
/** จำนวนข้อความขาย (แบบเดิม sell และตะกร้า sellCart) ที่ส่งออกจริง */
const sellSends = (diff) => diff.filter((d) => /^(sell|sellCart) /.test(d));
/** ล้อเมาส์ 2 ทาง + คลิกขวา ที่จุดหนึ่งในหน้าต่าง แล้วดูว่าโลกไม่ขยับ */
async function poke(page, at) {
  const w0 = await worldState(page);
  // ลงก่อนแล้วขึ้น: รายการที่เลื่อนได้กลับมาบนสุดเหมือนเดิม (ขึ้นก่อนจะค้างอยู่ล่าง ของช่องแรกหลุดจอ)
  await page.wheel(at.x, at.y, 480);
  await sleep(120);
  await page.wheel(at.x, at.y, -480);
  await sleep(120);
  await page.rightClick(at.x, at.y);
  await sleep(700);
  const w1 = await worldState(page);
  return { ok: sameWorld(w0, w1), w0, w1 };
}
/** ลากหัวหน้าต่างไป (dx, dy) แล้วลากกลับ: ต้องขยับตามเมาส์ทั้งสองครั้ง */
async function dragHead(page, key, dx, dy) {
  const r0 = await d2(page);
  const head = r0.panels[`${key}Head`];
  const from = { x: head.x + head.w * 0.62, y: head.y + head.h * 0.5 };
  await page.drag(from, { x: from.x + dx, y: from.y + dy });
  await sleep(150);
  const r1 = await d2(page);
  await page.drag({ x: from.x + dx, y: from.y + dy }, from);
  await sleep(150);
  const r2 = await d2(page);
  const p0 = r0.panels[key], p1 = r1.panels[key], p2 = r2.panels[key];
  const moved = { x: Math.round(p1.x - p0.x), y: Math.round(p1.y - p0.y) };
  const back = { x: Math.round(p2.x - p0.x), y: Math.round(p2.y - p0.y) };
  return { ok: Math.abs(moved.x - dx) <= 2 && Math.abs(moved.y - dy) <= 2 && Math.abs(back.x) <= 2 && Math.abs(back.y) <= 2, moved, back };
}

/** (รอบ 12) หน้าต่างตัวละคร + กระเป๋า V88 จากเมนู */
const v88 = (page) => hudRead(page, "v88()");
async function v88Wait(page, what, test, ms = 5_000) {
  return waitFor(what, async () => {
    const r = await v88(page);
    return r && test(r) ? r : undefined;
  }, ms);
}
/** (G15.26 ทีม G) กดรูปโปรไฟล์ซ้ายบน (เมาส์จริง) ให้หน้าตัวละครเปิด (เปิดอยู่แล้ว = ไม่กด) */
const badgesOf = (page) => hudRead(page, "badges()");
async function openCharacter(page, what = "หน้าตัวละครเปิด") {
  const now = await v88(page);
  if (now?.shown?.character) return now;
  const b = await waitFor("รูปโปรไฟล์", async () => (await badgesOf(page))?.portrait?.box ?? undefined, 5_000);
  const c = center(b);
  await page.click(c.x, c.y);
  return v88Wait(page, what, (r) => r.shown?.character && r.character?.equip?.every((e) => !!e.box), 5_000);
}
/** (G15.25) ตัวเลขบนป้ายตามกติกาเดียวกับเกม (logic/hud-points.ts): 0 = ซ่อน · เกิน 99 = 99+ */
const badgeText = (n) => (Number.isFinite(n) && n >= 1 ? (n > 99 ? "99+" : String(Math.floor(n))) : "");
/** (G4.20) ค่าในแถวพลังต่อสู้ของหน้าตัวละคร { "stat-atk": "52", ... } (null = หน้าตัวละครไม่ได้เปิด) */
const combatOf = (page) => page.eval(`(() => { const p = document.querySelector(".d2.v88 .v88-character .v88-combat"); if (!p?.offsetWidth) return null; return Object.fromEntries([...p.querySelectorAll(".v88-combat-row[data-combat]")].map((r) => [r.dataset.combat, r.querySelector("b")?.innerText ?? ""])); })()`);
/** (G4.20) แถวที่เซิร์ฟเวอร์ส่งค่ามา: โจมตี ป้องกัน โจมตีเวท คริติคอล (ความแม่นยำ ความเร็วโจมตียังไม่มีระบบ = "—") */
const COMBAT_SERVER_ROWS = ["stat-atk", "stat-def", "stat-matk", "stat-crit"];
const combatSame = (shown, combat) => !!shown && !!combat && combatRows(combat).every((r) => !COMBAT_SERVER_ROWS.includes(r.id) || shown[r.id] === r.value);
/**
 * (G15.27) หน้าต่าง V88 ที่เปิดอยู่: ไม่ทับกลุ่มแถบลัด (ช่อง 1–8 กล่อง Shift/คลิก AUTO) และเมนู · อยู่ในจอ · ย่อสเกลเดียวทั้งกว้างและสูง
 * · ตัวละครกับกระเป๋าไม่ทับกัน · กลางช่องลัด 1–8 และปุ่มเมนูทุกปุ่มกดถึง HUD (ไม่โดนหน้าต่างบัง)
 */
async function windowsClear(page, r) {
  const blocks = (await hudRead(page, "blocks()")) ?? {};
  const slots = ((await hudRead(page, "slots()")) ?? []).filter((x) => x.kind === "slot" && x.box).map((x) => x.box);
  const menu = ((await hudRead(page, "menuButtons()")) ?? []).map((x) => x.box).filter(Boolean);
  const vp = await page.eval("({ w: innerWidth, h: innerHeight })");
  const ps = Object.entries(r.panels).filter(([, b]) => b);
  const hb = blocks.hotbar;
  const free = (pts) => page.eval(`(${JSON.stringify(pts)}).every((p) => { const e = document.elementFromPoint(p.x, p.y); return !!e && !e.closest(".d2.v88") && !!e.closest(".ahud"); })`);
  const base = Math.min(vp.w / 1440, vp.h / 810);
  return {
    size: `${vp.w}x${vp.h}`,
    shown: ps.map(([k]) => k).join("+"),
    hotbarTop: hb?.y,
    menuTop: blocks.menu?.y,
    bottoms: Object.fromEntries(ps.map(([k, b]) => [k, Math.round(b.y + b.h)])),
    scale: Math.round(r.fit.scale * 1e4) / 1e4,
    ok: {
      hotbar: !!hb && slots.length === 8 && ps.length > 0 && ps.every(([, b]) => b.y + b.h <= hb.y && !boxOverlap(b, hb) && slots.every((x) => !boxOverlap(b, x))),
      menu: !!blocks.menu && ps.every(([, b]) => !boxOverlap(b, blocks.menu)),
      onScreen: ps.every(([, b]) => b.x >= -1 && b.y >= -1 && b.x + b.w <= vp.w + 1 && b.y + b.h <= vp.h + 1),
      apart: !(r.panels.character && r.panels.bag) || r.panels.character.x + r.panels.character.w < r.panels.bag.x,
      shrunk: Math.abs(r.fit.scale - base * V88_SHRINK) < 0.002,
      uniform: ps.every(([k, b]) => Math.abs(b.w / V88_PANELS[k][2] - r.fit.scale) < 0.01 && Math.abs(b.h / V88_PANELS[k][3] - r.fit.scale) < 0.01),
      slotsFree: slots.length === 8 && (await free(slots.map(center))),
      menuFree: menu.length === 8 && (await free(menu.map(center))),
    },
  };
}
const clearOk = (c) => Object.values(c.ok).every(Boolean);

/** ปลายลูกศรชี้ที่ช่อง: แนวนอนกลางช่อง · แนวตั้งแตะขอบล่าง (กล่องอยู่ใต้) หรือขอบบน (กล่องอยู่เหนือ) */
function arrowAt(r, slot) {
  const t = r.popup.tip;
  if (!t || !slot) return false;
  const cx = slot.box.x + slot.box.w / 2;
  const edge = r.popup.side === "below" ? slot.box.y + slot.box.h : slot.box.y;
  return Math.abs(t.x - cx) <= 2 && Math.abs(t.y - edge) <= 3;
}
// (G4.4 · แชมป์ 15 ธ.ค.) MP Job Lv ค่าสเตตัส (STR …) และพลังต่อสู้ V109 แสดงแล้ว · ตรวจ HP สูงสุดจากเซิร์ฟเวอร์
const V88_HIDDEN_TEXT = ["UP Coin", "น้ำหนัก", "จัดอัตโนมัติ", "ความหายาก"];

async function stepBag(page, playerName) {
  const NAME =
    "ตัวละคร + กระเป๋า V88 จากเมนู (เมาส์จริง ผู้เล่น ข 28 กอง + เงิน): ช่องและจำนวนตามเซิร์ฟเวอร์ เหรียญไม่กินช่อง (อยู่ที่ป้ายเงิน) ไอคอนเยลลี่ V93 · กล่องรายละเอียดชี้ช่องแถวแรก (ใต้) และแถวสุดท้าย (เหนือ) ที่มาจากข้อมูลจริง · ล็อกจากปุ่มล็อกและจากกล่อง (ในเมือง) เซิร์ฟเวอร์ยืนยัน · หมวด ค้นหา เรียง · ล้อ คลิกขวา ลากในหน้าต่างไม่ถึงโลก · Esc ปิดกล่องก่อนแล้วจึงปิดหน้าต่าง · ภาพ V97 (ไอคอนหมวด ช่องอุปกรณ์ว่าง ฉาก glade เงากลางแท่น ช่องเหรียญยึดขวา ลูกศรขึ้น/ลง) · (G15.26 G15.27 G7.112) ปุ่มกระเป๋าเปิดกระเป๋าคู่หน้าตัวละคร ปุ่ม X ปิดทีละบาน ปุ่มกระเป๋าเปิดบานที่ขาด หน้าต่างไม่บังปุ่มกระเป๋า เปิดครบแล้วกดซ้ำปิดทั้งคู่";
  if (ART === "0") return skip("1b", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  let stage = "เปิด";
  try {
    const before = await sentByType(page);
    const btn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
    const bc = center(btn.box);
    await page.click(bc.x, bc.y);
    const r00 = await v88Wait(page, "กระเป๋า V88 เปิด", (r) => r.open && r.slots.length > 0, 5_000);
    // (G7.112 แชมป์ 23 ธ.ค. เจ้าของขอ) ปุ่มกระเป๋า (และ I) เปิดกระเป๋าคู่หน้าตัวละคร · แทน G15.26 ที่เปิดแค่กระเป๋า
    const bagBoth = r00.shown.bag && r00.shown.character;
    const r0 = await openCharacter(page, "หน้าตัวละครเปิดคู่กระเป๋า");
    const bothOpen = r0.shown.bag && r0.shown.character;
    // ภาพทั้งหมดโหลดล่วงหน้าแล้ว รอได้ถึง 10 วินาที
    let art = r0;
    for (let i = 0; i < 50 && !(art.artReady && art.slots.every((s) => s.iconLoaded)) && !art.artMissing.length; i++) {
      await sleep(200);
      art = await v88(page);
    }
    const artOk = art.artReady && art.slots.every((s) => s.iconLoaded);
    const stacks = (await page.town("bagStacks")) ?? [];
    const items = stacks.filter((s) => s.itemTypeId !== ITEM.coin);
    const coins = stacks.filter((s) => s.itemTypeId === ITEM.coin).reduce((n, s) => n + s.qty, 0);
    // ค่าที่เซิร์ฟเวอร์ยืนยัน (สถานะผู้เล่นของเราในห้อง) ไม่ใช่ค่าที่ HUD วาด
    const self = me(await page.view());
    const stats = { name: self?.name, level: self?.level, hp: Math.round(self?.hp ?? -1), maxHp: self?.maxHp };
    const r = await v88(page);
    const sameSlots = r.slots.length === items.length && items.every((s, i) => r.slots[i]?.stackId === s.stackId && r.slots[i].qty === String(s.qty));
    const noCoinSlot = r.slots.every((s) => s.itemTypeId !== ITEM.coin);
    const jellyArt = r.slots.filter((s) => s.itemTypeId === ITEM.slimeJelly).every((s) => s.icon === "art" && /\/v93\/items\/ui\/jelly-64@2x\.png$/.test(s.iconSrc ?? ""));
    const moneyOk = r.wallet === String(coins) && coins > 0;
    const capOk = /^น้ำหนัก [\d,]+ \/ [\d,]+ WT$/.test(r.capacity);
    const ch = r.character;
    const charOk =
      ch.name === playerName &&
      ch.cls === `Warrior · Lv. ${stats.level}` &&
      ch.hp === `${stats.hp} / ${stats.maxHp}` &&
      ch.lv === `Base Lv. ${stats.level}` &&
      ch.equip.length === 7 &&
      ch.equip.every((e) => e.empty) &&
      ch.hero.loaded;
    const text = await page.eval("document.querySelector('.d2.v88').innerText");
    const hiddenShown = V88_HIDDEN_TEXT.filter((t) => text.includes(t));
    // G4.11 · check the rendered panel, not just the presence of a heading.
    const combat = await page.eval(`(() => {
      const panel = document.querySelector(".d2.v88 .v88-combat");
      if (!panel?.offsetWidth) return null;
      return {
        title: panel.querySelector(".v88-section")?.innerText,
        rows: [...panel.querySelectorAll(".v88-combat-row")].map(row => {
          const icon = row.querySelector("img");
          return { label: row.querySelector("span")?.innerText, value: row.querySelector("b")?.innerText,
            icon: icon?.complete && icon.naturalWidth > 0 && icon.src.split("/").pop() };
        }),
      };
    })()`);
    const expectedCombat = [
      ["พลังโจมตี", "atk"], ["พลังป้องกัน", "def"], ["พลังโจมตีเวท", "matk"],
      ["ความแม่นยำ", "hit"], ["โอกาสคริติคอล", "crit"], ["ความเร็วโจมตี", "aspd"], ["HP สูงสุด", "maxhp"],
    ];
    // (G4.20 ทีม H) โจมตี ป้องกัน โจมตีเวท คริติคอล = ตัวเลขจากเซิร์ฟเวอร์ (S2C.growth.combat · เทียบค่าตรงใน 4g) · แม่นยำ ความเร็วโจมตี = "—"
    const combatValue = (id, v) =>
      id === "maxhp" ? v === stats.maxHp.toLocaleString("en-US") : id === "crit" ? /^\d+%$/.test(v) : id === "hit" ? v === "—" :
      // (G18.49 · แชมป์ 22 ธ.ค.) Codex G4.25 bc0ff13d: ความเร็วโจมตีแสดงรอบตีปกติจริง "3.23 /วิ" (ui/bag-v88.ts) · ยังไม่มีข้อมูลพรีวิว = "—"
      id === "aspd" ? v === "—" || /^\d+\.\d{2} \/วิ$/.test(v) : /^\d[\d,]*$/.test(v);
    // หัวกล่องมีปุ่ม "รายละเอียด ›" (G4.25) อยู่ในหัวเดียวกัน: เทียบบรรทัดแรกเป็นชื่อกล่อง
    const combatOk = combat?.title?.split("\n")[0].trim() === "พลังต่อสู้" && combat.rows.length === expectedCombat.length &&
      expectedCombat.every(([label, id]) => combat.rows.some(row => row.label === label &&
        row.icon === "stat-" + id + ".png" && combatValue(id, row.value)));
    const rows = new Set(r.slots.filter((s) => s.visible).map((s) => s.row));
    // V97 (14 ธ.ค.): ไอคอนหมวด 7 ชิ้นโหลดครบ · พื้นช่องอุปกรณ์ว่างตามรหัสช่อง (ไม่เพิ่มลูก DOM) · ฉากหลัง glade
    // เงากลางแท่น (185,303) · ช่องเหรียญยึดขอบขวา x 522
    const k = r.fit.scale;
    const gl = ch.glade?.box;
    const v97 = {
      cats: r.categories.every((c) => c.icon?.loaded && new RegExp(`/art/v97/bag-${c.id}\\.png$`).test(c.icon.src)),
      equip: ch.equip.every((e) => e.empty && new RegExp(`/art/v97/empty-${e.id}\\.png`).test(e.image)),
      glade: /\/art\/v97\/glade\.png/.test(ch.glade?.image ?? ""),
      shadow: !!gl && !!ch.shadow && Math.abs(ch.shadow.x + ch.shadow.w / 2 - (gl.x + 185 * k)) <= 1.5 && Math.abs(ch.shadow.y + ch.shadow.h / 2 - (gl.y + 303 * k)) <= 1.5,
      wallet: !!r.walletBox && Math.abs(r.walletBox.x + r.walletBox.w - (r.panels.bag.x + 522 * k)) <= 1.5 && r.walletBox.w >= 126 * k - 1,
    };
    // V97 ตั้งใจให้หน้าต่างไม่ทับปุ่มเปิดกระเป๋า (ช่องซ้ายบนของเมนู 4 × 2 ใน HUD V34)
    // (G15.27 ทีม G) ย่อ 20% แล้วขอบล่างอยู่เหนือแถบลัดและเมนู ปุ่มเปิดกระเป๋าจึงกดได้ · นับผลแล้ว
    const menuCover = {
      free: await page.eval(`(() => { const e = document.elementFromPoint(${bc.x}, ${bc.y}); return !!e && !e.closest(".d2.v88"); })()`),
      button: { x: Math.round(btn.box.x), w: Math.round(btn.box.w) },
      bagRight: Math.round(r.panels.bag.x + r.panels.bag.w),
      scale: Math.round(k * 1e4) / 1e4,
    };
    await sleep(200);
    await page.shot("01b-v88");

    stage = "กล่องแถวแรก";
    // กล่องรายละเอียด แถวแรก ช่องที่ 5 (ขวาสุด) · ปิดด้วยปุ่มปิด
    const s5 = r.slots.find((s) => s.row === 0 && s.col === 4);
    const c5 = center(s5.box);
    await page.click(c5.x, c5.y);
    const p1 = await v88Wait(page, "กล่องแถวแรก", (x) => x.popup.open && x.popup.stackId === s5.stackId);
    const slot5 = p1.slots.find((s) => s.stackId === s5.stackId);
    const bag = p1.panels.bag;
    const inBag = (b) => b.x >= bag.x - 1 && b.x + b.w <= bag.x + bag.w + 1;
    const info = (p) => p.name === JELLY.name && p.sub.startsWith("ของดรอป · ") && JELLY_FROM.every((line) => p.from.includes(line)) && /ชิ้นละ 2 เหรียญ/.test(p.sell) && p.desc.length > 0 && p.icon === "art";
    const first = {
      side: p1.popup.side,
      arrow: arrowAt(p1, slot5),
      inBag: inBag(p1.popup.box),
      info: info(p1.popup) && p1.popup.sub === `ของดรอป · ${s5.qty} ชิ้น`,
      selected: slot5?.open === true,
      pointer: /\/art\/v97\/pointer-up\.png$/.test(p1.popup.arrowSrc ?? ""),
    };
    await sleep(150);
    await page.shot("01b-pop-first");
    await page.shotClip("01b-pop-first-bag", { x: Math.round(bag.x), y: Math.round(bag.y), width: Math.round(bag.w), height: Math.round(bag.h) });
    const cx = center(p1.popup.close);
    await page.click(cx.x, cx.y);
    const closedByButton = await v88Wait(page, "ปิดกล่องด้วยปุ่มปิด", (x) => !x.popup.open && x.open, 3_000).then(() => true, () => false);

    stage = "กล่องแถวสุดท้าย";
    // แถวสุดท้ายที่เห็น (แถว 6) · ปิดด้วย Esc (หน้าต่างยังเปิด)
    const lastSlot = [...r.slots].reverse().find((s) => s.visible);
    const cl = center(lastSlot.box);
    await page.click(cl.x, cl.y);
    const p2 = await v88Wait(page, "กล่องแถวสุดท้าย", (x) => x.popup.open && x.popup.stackId === lastSlot.stackId);
    const slotL = p2.slots.find((s) => s.stackId === lastSlot.stackId);
    const last = { row: lastSlot.row + 1, side: p2.popup.side, arrow: arrowAt(p2, slotL), inBag: inBag(p2.popup.box), info: info(p2.popup), pointer: /\/art\/v97\/pointer-down\.png$/.test(p2.popup.arrowSrc ?? "") };
    await sleep(150);
    await page.shot("01b-pop-last");
    await page.shotClip("01b-pop-last-bag", { x: Math.round(bag.x), y: Math.round(bag.y), width: Math.round(bag.w), height: Math.round(bag.h) });
    await page.key("Escape");
    const escPopup = await v88Wait(page, "Esc ปิดกล่องก่อน", (x) => !x.popup.open && x.open, 3_000).then(() => true, () => false);

    stage = "โหมดล็อก";
    // ล็อกจากปุ่มล็อก (โหมดล็อก) ที่ช่องแรก · เซิร์ฟเวอร์ยืนยัน
    const target = items[0];
    const serverLocked = async (id, want) =>
      waitFor(`เซิร์ฟเวอร์ ${want ? "ล็อก" : "ปลดล็อก"}`, async () => {
        const st = ((await page.town("bagStacks")) ?? []).find((s) => s.stackId === id);
        const v = await v88(page);
        const sl = v?.slots.find((s) => s.stackId === id);
        return st && (st.locked === true) === want && sl && sl.locked === want && !sl.pending ? v : undefined;
      }, 8_000).then((v) => v, () => undefined);
    const lb = center(r.lockButton.box);
    await page.click(lb.x, lb.y);
    const lockMode = (await v88(page)).lockMode;
    const t0 = center(r.slots[0].box);
    await page.click(t0.x, t0.y);
    const locked = await serverLocked(target.stackId, true);
    const noPopupInLockMode = locked ? !locked.popup.open : false;
    await sleep(150);
    await page.shot("01b-locked");
    await page.click(lb.x, lb.y);
    const lockModeOff = !(await v88(page)).lockMode;
    stage = "ปลดล็อกจากกล่อง";
    // ปลดล็อกจากกล่องรายละเอียด
    await page.click(t0.x, t0.y);
    const p3 = await v88Wait(page, "กล่องของกองที่ล็อก", (x) => x.popup.open && x.popup.stackId === target.stackId);
    const lockedPopup = p3.popup.lock.locked && p3.popup.lock.text.includes("ปลดล็อก") && p3.popup.lock.note === "ล็อกไว้" && !p3.popup.lock.disabled;
    const ub = center(p3.popup.lock.box);
    await page.click(ub.x, ub.y);
    const unlocked = await serverLocked(target.stackId, false);
    const unlockedPopup = unlocked ? unlocked.popup.open && !unlocked.popup.lock.locked && unlocked.popup.lock.text.includes("ล็อกไอเทม") : false;
    await page.key("Escape");
    await sleep(150);

    stage = "หมวด ค้นหา เรียง";
    // หมวด ค้นหา เรียง (คลิกเมาส์จริงที่หมวด · ช่องค้นหาและตัวเลือกเรียงตั้งค่าผ่านหน้าเว็บ)
    const cat = async (id) => {
      const b = (await v88(page)).categories.find((c) => c.id === id);
      const c = center(b.box);
      await page.click(c.x, c.y);
      await sleep(150);
      return (await v88(page)).slots.length;
    };
    const cats = { weapon: await cat("weapon"), drop: await cat("drop"), all: await cat("all") };
    const setField = (sel, value, ev) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event(${JSON.stringify(ev)}, { bubbles: true })); })()`);
    await setField(".v88-bag input[type=search]", "ไม่มีของนี้", "input");
    await sleep(100);
    const searchNone = (await v88(page)).slots.length;
    await setField(".v88-bag input[type=search]", "เยลลี่", "input");
    await sleep(100);
    const searchJelly = (await v88(page)).slots.length;
    await setField(".v88-bag input[type=search]", "", "input");
    await setField(".v88-bag select", "qty", "change");
    await sleep(100);
    const sorted = (await v88(page)).slots.map((s) => Number(s.qty));
    await setField(".v88-bag select", "bag", "change");
    await sleep(100);
    const filterOk = cats.weapon === 0 && cats.drop === items.length && cats.all === items.length && searchNone === 0 && searchJelly === items.length && sorted.every((q, i) => i === 0 || sorted[i - 1] >= q);

    stage = "ล้อ คลิกขวา ลาก";
    // ล้อ คลิกขวา ลาก ในหน้าต่าง: โลกไม่ขยับ ไม่ซูม ไม่เดิน
    // ชี้ที่กลางช่องจริง (แถว 2 คอลัมน์ 2) ไม่ใช่กลางตาราง: กลางตารางตกช่องว่างระหว่างแถว
    const pokeSlot = (await v88(page)).slots.find((s) => s.row === 1 && s.col === 1);
    const pokedBag = await poke(page, center(pokeSlot.box));
    // คลิกขวาที่ช่อง = เปิดกล่องรายละเอียดของช่องนั้น (ไม่เปิดเมนูเบราว์เซอร์ ไม่เดิน) แล้ว Esc ปิดกล่อง
    const rc = await v88(page);
    const rightOpens = rc.popup.open && rc.popup.stackId === pokeSlot.stackId;
    if (rc.popup.open) {
      await page.key("Escape");
      await sleep(150);
    }
    const heroBox = (await v88(page)).character.hero.box;
    const pokedChar = await poke(page, center(heroBox));
    const w0 = await worldState(page);
    const sl = (await v88(page)).slots;
    await page.drag(center(sl[0].box), center(sl[6].box));
    await sleep(500);
    const dragOk = sameWorld(w0, await worldState(page));
    const stillOpen = (await v88(page)).open;
    stage = "Esc ปิด";
    // Esc: กล่อง (ถ้ามี) → หน้าต่าง
    await page.key("Escape");
    await sleep(150);
    const after1 = await v88(page);
    if (after1.open) {
      await page.key("Escape");
      await sleep(150);
    }
    const closed = !(await v88(page)).open;
    // เปิดอีกครั้งจากปุ่มเมนู (เริ่มหมวดทั้งหมด) แล้วปิดด้วยปุ่ม X ของกระเป๋า
    // (G15.27 ทีม G) ย่อแล้วไม่ทับปุ่มเมนู จึงตรวจกดปุ่มเมนูซ้ำเพื่อปิดด้วย (menuToggle)
    await page.click(bc.x, bc.y);
    const reopened = (await v88Wait(page, "เปิดอีกครั้ง", (x) => x.open, 3_000).then(() => true, () => false)) && (await v88(page)).category === "all" && (await v88(page)).shown.character;
    const xBox = await page.eval("(() => { const b = document.querySelector('.d2.v88 .v88-bag .d2-close'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()");
    const xc = center(xBox);
    await page.click(xc.x, xc.y);
    await sleep(200);
    // (G7.112) X ของกระเป๋าปิดแค่กระเป๋า หน้าตัวละครยังเปิด
    const afterX = await v88(page);
    const toggledClosed = !afterX.shown.bag && afterX.shown.character;
    // (G15.27 G7.112) ปุ่มกระเป๋าไม่โดนบัง: เหลือบานเดียว = เปิดบานที่ขาด · ครบสองบาน = กดซ้ำปิดทั้งคู่
    await page.click(bc.x, bc.y);
    const menuOpen = await v88Wait(page, "ปุ่มเมนูเปิดกระเป๋า", (x) => x.shown.bag, 3_000).then(() => true, () => false);
    await page.click(bc.x, bc.y);
    const menuToggle = menuOpen && (await v88Wait(page, "ปุ่มเมนูปิดกระเป๋า", (x) => !x.open, 3_000).then(() => true, () => false));
    const diff = sentDiff(before, await sentByType(page));
    const lockSends = diff.every((d) => /^lockItem \+2$/.test(d)) && diff.length === 1;

    const pass =
      bagBoth && bothOpen && menuCover.free && menuToggle &&
      artOk && sameSlots && noCoinSlot && jellyArt && moneyOk && capOk && charOk && combatOk && hiddenShown.length === 0 && rows.size === 6 &&
      Object.values(v97).every(Boolean) &&
      first.side === "below" && first.arrow && first.inBag && first.info && first.selected && first.pointer && closedByButton &&
      last.row === 6 && last.side === "above" && last.arrow && last.inBag && last.info && last.pointer && escPopup &&
      lockMode && !!locked && noPopupInLockMode && lockModeOff && lockedPopup && !!unlocked && unlockedPopup &&
      filterOk && pokedBag.ok && rightOpens && pokedChar.ok && dragOk && stillOpen && closed && reopened && toggledClosed && lockSends;
    record(
      "1b",
      NAME,
      pass,
      `ปุ่มกระเป๋าเปิดคู่หน้าตัวละคร ${bagBoth} ตัวละครเปิดอยู่ ${bothOpen} ปุ่มเมนูไม่โดนบัง ${menuCover.free} กดซ้ำปิด ${menuToggle} · ภาพครบ ${artOk} · ช่อง ${r.slots.length} ตรงเซิร์ฟเวอร์ ${sameSlots} (${items.length} กอง จำนวน ${items.map((s) => s.qty).join(",")}) · เหรียญไม่กินช่อง ${noCoinSlot} ป้ายเงิน "${r.wallet}" เซิร์ฟเวอร์ ${coins} · "${r.capacity}" · ไอคอน V93 ${jellyArt} · พลังต่อสู้ V109 ${combatOk ? "ครบ" : JSON.stringify(combat)} · แถวที่เห็น ${rows.size} · ตัวละคร ${JSON.stringify({ name: ch.name, cls: ch.cls, hp: ch.hp, lv: ch.lv, pct: ch.lvPct })} ช่องอุปกรณ์ว่าง ${ch.equip.filter((e) => e.empty).length}/7 · V97 ${JSON.stringify(v97)} ช่องเหรียญ ${JSON.stringify(r.walletBox)} · ปุ่มเปิดกระเป๋าในเมนู ${JSON.stringify(menuCover)} · ซ่อน ${hiddenShown.length ? "หลุด " + hiddenShown.join(",") : "ครบ"} · แถวแรก ${JSON.stringify(first)} ปุ่มปิด ${closedByButton} · แถว ${last.row} ${JSON.stringify(last)} Esc ปิดกล่อง ${escPopup} · ที่มา "${p1.popup.from}" ราคา "${p1.popup.sell}" · ล็อก: โหมด ${lockMode} เซิร์ฟเวอร์ล็อก ${!!locked} ไม่เปิดกล่อง ${noPopupInLockMode} ออกโหมด ${lockModeOff} กล่อง ${lockedPopup} ปลดจากกล่อง ${!!unlocked} ${unlockedPopup} · หมวด ${JSON.stringify(cats)} ค้นหา ${searchNone}/${searchJelly} เรียงจำนวน ${sorted.slice(0, 3).join(",")}… · ล้อ+คลิกขวา กระเป๋า ${pokedBag.ok} (คลิกขวาเปิดกล่อง ${rightOpens}) ตัวละคร ${pokedChar.ok} ลาก ${dragOk} · Esc ปิด ${closed} · เปิดจากเมนูอีกครั้ง ${reopened} ปุ่ม X ปิดแค่กระเป๋า ${toggledClosed} · ส่งออก ${diff.join(", ") || "ไม่มี"}`,
    );
  } catch (err) {
    await page.shot("01b-fail");
    const st = await v88(page);
    record("1b", NAME, false, `ช่วง "${stage}" · ${err.message} · หน้าต่าง ${st?.open} กล่อง ${JSON.stringify(st?.popup ? { open: st.popup.open, stack: st.popup.stackId, lock: st.popup.lock } : null)} โหมดล็อก ${st?.lockMode}`);
  }
}

async function stepSell(page) {
  const NAME =
    "ร้าน D2 ที่ร้านรับซื้อ (เมาส์จริง): E เปิด · ไม่มีแท็บซื้อ (รอบ 2 ร้านรับซื้ออย่างเดียว) ตะกร้าว่างยืนยันไม่ได้ · คลิกขวา/ลากของจากกระเป๋าเข้าตะกร้า · ต่ำสุด − + สูงสุด · ล้าง · ตะกร้าว่างยืนยันไม่ได้ · กดยืนยันสองครั้งติดส่งครั้งเดียว เงินและของตามเซิร์ฟเวอร์ · ล้อ/คลิกขวาในหน้าต่างไม่ซูมไม่เดิน · ลากหัวย้าย · Esc ปิดป๊อปอัปก่อนแล้วจึงปิดร้าน · ภาพ V97 (ช่องเหรียญยึดขวา ความกว้างยอดยาวตามเอกสาร ตัวกรอง 5 ไอคอน ภาพ −/+ แผงเงื่อนไขและช่องเลือก)";
  const buyer = npcsOnMap("town-01").find((n) => n.id === "town-buyer");
  if (!buyer) return skip("8s", NAME, "ภาษากลางและเซิร์ฟเวอร์ของสาขานี้ยังไม่มีร้าน town-buyer (รองานลูกทีม ข รวมเข้ามา)");
  if (ART === "0") return skip("8s", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างร้าน");
  try {
    const start = await bagOf(page);
    if (start.jelly < 3) throw new Error(`ต้องมีเจลสไลม์อย่างน้อย 3 ชิ้น (มี ${start.jelly}) · รันเซิร์ฟเวอร์ทดสอบด้วย --give ${ITEM.slimeJelly}:40,${ITEM.slimeJelly}:25,${ITEM.slimeJelly}:6`);
    const reached = await walkTo(page, "town-01", snap("town-01", { x: buyer.x, y: buyer.y + 80 }), 24, 60_000);
    // (G18.9) เดินไม่ถึงแล้วกด E ไปก็ไม่มีร้านให้เปิด: บอกสาเหตุการเดินแทน "รอร้านเปิดเกินเวลา"
    if (!reached) throw new Error(`เดินไปหน้า buyer ไม่ถึง · ${walkText(lastWalk)}`);
    await sleep(300);
    const inRange = await page.town("inRange");
    const sent0 = await sentByType(page);
    await page.key("KeyE");
    const s0 = await waitFor("ร้าน D2 เปิด", async () => {
      const r = await d2(page);
      return r?.shopOpen && r.cards.length > 0 ? r : undefined;
    }, 8_000);
    const price = Number(String(s0.cards[0].price).replace(/[^\d]/g, ""));
    const art = await d2Art(page);
    await sleep(250);
    await page.shot("08s-sell");
    // แท็บซื้อ: (ร้านยา 13 ธ.ค.) มีการ์ดยา HP จาก SHOP_STOCK · ตะกร้าว่างยืนยันไม่ได้
    const tabTo = async (tab) => {
      const r = await d2(page);
      const c = center(r.tabs[tab].box);
      await page.click(c.x, c.y);
      return waitFor(`แท็บ ${tab}`, async () => {
        const x = await d2(page);
        return x?.tab === tab ? x : undefined;
      }, 3_000);
    };
    // (ร้านยารอบ 2 · เจ้าของขอ 14 ธ.ค.) ร้านรับซื้อไม่มีสินค้าขาย: ไม่มีแท็บซื้อ แท็บขายอยู่ซ้ายสุด
    const tabs0 = (await d2(page)).tabs;
    const buyOk = tabs0.buy.hidden === true && !tabs0.sell.hidden && !tabs0.buyback.hidden && tabs0.sell.box.x < tabs0.buyback.box.x;
    const bb0 = await tabTo("buyback");
    await sleep(150);
    await page.shot("08s-buyback-empty");
    const s1 = await tabTo("sell");
    const emptyCart = s1.cart.length === 0 && s1.confirm.disabled;
    // คลิกขวาช่องของในกระเป๋า = ใส่ตะกร้าทั้งกอง
    const slot = s1.bag.find((x) => x.itemTypeId === ITEM.slimeJelly && !x.locked);
    let p = center(slot.box);
    await page.rightClick(p.x, p.y);
    const c1 = await waitFor("ใส่ตะกร้าด้วยคลิกขวา", async () => {
      const r = await d2(page);
      return r?.cart.length === 1 ? r : undefined;
    }, 3_000);
    const full = c1.cart[0].qty;
    const stepQty = async (btn) => {
      const l = (await d2(page)).cart[0];
      const c = center(l.buttons[btn].box);
      await page.click(c.x, c.y);
      await sleep(150);
      return (await d2(page)).cart[0]?.qty;
    };
    const q = { less: await stepQty("less"), min: await stepQty("min"), more: await stepQty("more"), max: await stepQty("max") };
    const qOk = q.less === full - 1 && q.min === 1 && q.more === 2 && q.max === full;
    // ล้าง
    p = center((await d2(page)).clear.box);
    await page.click(p.x, p.y);
    const cleared = await waitFor("ล้างตะกร้า", async () => {
      const r = await d2(page);
      return r?.cart.length === 0 ? r : undefined;
    }, 3_000);
    // ลากช่องในกระเป๋าไปวางที่ตะกร้า
    const slot2 = cleared.bag.find((x) => x.stackId === slot.stackId);
    await page.drag(center(slot2.box), center(cleared.panels.cart), 10);
    const c2 = await waitFor("ลากเข้าตะกร้า", async () => {
      const r = await d2(page);
      return r?.cart.length === 1 ? r : undefined;
    }, 3_000);
    const dragOk = c2.cart[0].key === slot.stackId && c2.cart[0].qty === full;
    await stepQty("min");
    const c3 = await d2(page);
    await sleep(150);
    await page.shot("08s-cart");
    // V97 (14 ธ.ค.): ช่องเหรียญร้านยึดขอบขวา x 875 · ตัวกรอง 5 ไอคอน เส้นเลือกเริ่ม x+2 · ภาพ −/+ ในปุ่มเดิม
    // แผงเงื่อนไขที่ (320,146) พื้นภาพ auto-panel ช่องเลือกเป็นภาพ check-on/off (checkbox จริง) · ภาพ 08s-rules เทียบ V97-rules
    const ks = c3.scale;
    const sp = c3.panels.shop;
    const fAll = c3.filters.find((f) => f.id === "all");
    p = center(c3.gear.box);
    await page.click(p.x, p.y);
    const rules = await waitFor("แผงเงื่อนไข V97 เปิด", async () => {
      const r = await d2(page);
      return r?.gear.popover ? r : undefined;
    }, 3_000);
    await sleep(150);
    await page.shot("08s-rules");
    await page.key("Escape");
    await waitFor("Esc ปิดแผงเงื่อนไข ร้านยังเปิด", async () => {
      const r = await d2(page);
      return r && !r.gear.popover && r.shopOpen ? r : undefined;
    }, 3_000);
    const v97s = {
      wallet: !!c3.walletPill.box && Math.abs(c3.walletPill.box.x + c3.walletPill.box.w - (sp.x + 875 * ks)) <= 1.5 && c3.walletPill.box.w >= 97 * ks - 1,
      filters: c3.filters.length === 5 && c3.filters.every((f) => f.iconLoaded && new RegExp(`/art/v97/shop-${f.id}\\.png$`).test(f.iconSrc)),
      under: !!fAll?.box && !!c3.underline && Math.abs(c3.underline.x - (fAll.box.x + 2 * ks)) <= 1.5,
      steps: c3.cart[0]?.stepIcons.length === 2 && c3.cart[0].stepIcons.every((i) => i.loaded) && /\/minus\.png$/.test(c3.cart[0].stepIcons[0].src) && /\/plus\.png$/.test(c3.cart[0].stepIcons[1].src),
      panel: !!rules.gear.panel && Math.abs(rules.gear.panel.x - (sp.x + 320 * ks)) <= 1.5 && /\/art\/v97\/auto-panel\.png/.test(rules.gear.panelImage),
      checks: rules.gear.checks.length === 4 && rules.gear.checks.every((c) => (c.checked ? /\/art\/v97\/check-on\.png/ : /\/art\/v97\/check-off\.png/).test(c.image)),
    };
    // ยอดยาว (ตัวอย่างในเอกสาร V97 วัดด้วย Prompt SemiBold 22): ช่องเหรียญชั่วคราวจากโมดูลเดียวกับเกม (ซ่อนไว้ ลบทันที)
    // ร้าน 137 → 97 · 1,248 → 113 · 999,999 → 147 · 9,999,999 → 168 · กระเป๋า 137 และ 1,248 → 126 (ยาวกว่านั้นใช้สูตรเดียวกัน)
    const LONG = ["137", "1,248", "999,999", "9,999,999"];
    // ยอดที่หัวหน้าให้ตรวจหลังรวม N18 ของ will: ขอบขวาตรึง (ร้าน 875 · กระเป๋า 522) โตไปซ้าย ไม่เกิน 380 ตัวเลขไม่ถูกตัด
    const EDGE = ["0", "98,685", "999,999,999"];
    const longWallet = await page.eval(`(async () => {
      const m = await import("/src/ui/shop-d2.ts");
      const host = document.querySelector(".v97-wallet")?.parentElement;
      if (!host) return null;
      const out = { edge: {} };
      for (const kind of ["shop", "bag"]) {
        const pill = m.walletPill(host, kind);
        pill.style.visibility = "hidden";
        out[kind] = ${JSON.stringify(LONG)}.map((t) => { m.setWallet(pill, kind, t); return parseFloat(pill.style.width); });
        out.edge[kind] = ${JSON.stringify(EDGE)}.map((t) => {
          m.setWallet(pill, kind, t);
          const w = parseFloat(pill.style.width);
          const span = pill.querySelector("span");
          return { t, w, right: parseFloat(pill.style.left) + w, box: pill.offsetWidth, clipped: span.scrollWidth > span.clientWidth + 0.5 };
        });
        pill.remove();
      }
      return out;
    })()`);
    const near = (a, b) => !!a && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
    v97s.long = near(longWallet?.shop, [97, 113, 147, 168]) && near(longWallet?.bag, [126, 126, 147, 168]);
    const edgeOk = (kind, right, base) => (longWallet?.edge?.[kind] ?? []).length === EDGE.length &&
      longWallet.edge[kind].every((e) => Math.abs(e.right - right) <= 0.5 && e.w >= base && e.w <= 380 && Math.abs(e.box - e.w) <= 1 && !e.clipped);
    v97s.edge = edgeOk("shop", 875, 97) && edgeOk("bag", 522, 126);
    // กดยืนยันสองครั้งติดกัน: ส่งคำขอเดียว
    const sentA = await sentByType(page);
    const n0 = { sell: ((await page.town("sellLog")) ?? []).length, cart: ((await page.town("shopLog")) ?? []).length };
    const cb = center(c3.confirm.box);
    await page.click(cb.x, cb.y);
    await sleep(40);
    await page.click(cb.x, cb.y);
    const res = await waitFor("ผลขาย", async () => {
      if (s0.cartSupported) {
        const l = ((await page.town("shopLog")) ?? []).slice(n0.cart).filter((e) => e.kind === "sellCart");
        return l[0];
      }
      return ((await page.town("sellLog")) ?? [])[n0.sell];
    }, 8_000);
    await sleep(400);
    const b1 = await bagOf(page);
    const sends = sellSends(sentDiff(sentA, await sentByType(page)));
    const oneSend = sends.length === 1 && sends[0] === `${s0.cartSupported ? "sellCart" : "sell"} +1`;
    const soldOk = res?.ok === true && b1.jelly === start.jelly - 1 && b1.coins === start.coins + price;
    const after = await d2(page);
    const chat = await hudRead(page, "chat()");
    await page.shot("08s-sold");
    // เซิร์ฟเวอร์แบบเดิม (ยังไม่มีตะกร้า): ส่งรหัสเดิมซ้ำ 3 ครั้ง ขายครั้งเดียว (แบบตะกร้าตรวจใน 8c)
    let legacy = "ตรวจใน 8c";
    let legacyOk = true;
    if (!s0.cartSupported) {
      const id = `e2e-sell-${RUN}-${W}`;
      const byId = async () => ((await page.town("sellLog")) ?? []).filter((e) => e.requestId === id);
      await page.eval(`__upclass.town.sell(${JSON.stringify(ITEM.slimeJelly)}, 1, ${JSON.stringify(id)})`);
      await page.eval(`__upclass.town.sell(${JSON.stringify(ITEM.slimeJelly)}, 1, ${JSON.stringify(id)})`);
      await waitFor("ผลของรหัสเดิม 2 ครั้ง", async () => ((await byId()).length >= 2 ? true : undefined), 8_000);
      await page.eval(`__upclass.town.sell(${JSON.stringify(ITEM.slimeJelly)}, 1, ${JSON.stringify(id)})`);
      await waitFor("ผลของรหัสเดิมครั้งที่ 3", async () => ((await byId()).length >= 3 ? true : undefined), 8_000);
      await sleep(300);
      const b2 = await bagOf(page);
      const same = await byId();
      const fresh = same.filter((e) => !e.duplicate);
      legacyOk = fresh.length === 1 && fresh[0].ok && b2.jelly === b1.jelly - 1 && b2.coins === b1.coins + price;
      legacy = `รหัสเดิม 3 ครั้ง ${JSON.stringify(same.map((e) => ({ ok: e.ok, dup: e.duplicate })))} → เจล ${b2.jelly} เงิน ${b2.coins}`;
    }
    // ล้อเมาส์และคลิกขวาในแค็ตตาล็อก (ที่ว่าง) และในตะกร้า: โลกไม่ขยับ
    const cat = after.panels.catalog;
    const pokeCat = await poke(page, { x: cat.x + cat.w * 0.8, y: cat.y + cat.h * 0.85 });
    const cart = after.panels.cart;
    const pokeCart = await poke(page, { x: cart.x + cart.w * 0.5, y: cart.y + cart.h * 0.8 });
    const dragged = await dragHead(page, "shop", 100, 30);
    // Esc ทีละชั้น: ป๊อปอัปเงื่อนไขก่อน แล้วจึงปิดร้าน
    p = center(after.gear.box);
    await page.click(p.x, p.y);
    await sleep(200);
    const pop = (await d2(page))?.gear.popover === true;
    await page.shot("08s-auto-settings");
    await page.key("Escape");
    await sleep(250);
    const e1 = await d2(page);
    const escPop = e1?.gear.popover === false && e1.shopOpen;
    await page.key("Escape");
    await sleep(300);
    const closed = !(await d2(page))?.open && !(await page.town("shopOpen"));
    const diff = sentDiff(sent0, await sentByType(page));
    const extra = diff.filter((d) => !/^(sell|sellCart|interact) /.test(d));
    const pass =
      reached && art.ok && price > 0 && buyOk && emptyCart && c1.cart[0].key === slot.stackId && qOk && dragOk && c3.cart[0]?.qty === 1 && Object.values(v97s).every(Boolean) &&
      oneSend && soldOk && after.cart.length === 0 && chat?.lines.some((l) => l.includes("ขาย")) && legacyOk &&
      pokeCat.ok && pokeCart.ok && dragged.ok && pop && escPop && closed && extra.length === 0;
    record(
      "8s",
      NAME,
      pass,
      `ภาพ D2 ครบ ${art.ok} (${art.ms} ms) · เดินถึง ${reached} ในระยะ ${inRange} · ตะกร้าเซิร์ฟเวอร์ ${s0.cartSupported} · ราคา ${price} · แท็บ ${JSON.stringify(Object.fromEntries(Object.entries(tabs0).map(([k, v]) => [k, v.hidden ? "ซ่อน" : Math.round(v.box.x)])))} · ซื้อคืน "${bb0.empty}" · ตะกร้าว่างยืนยันไม่ได้ ${emptyCart} · คลิกขวา ${JSON.stringify(c1.cart.map((l) => l.qty))} · ปุ่มจำนวน ${JSON.stringify(q)} (เต็ม ${full}) · ล้าง ${cleared.cart.length === 0} · ลาก ${dragOk} · V97 ${JSON.stringify(v97s)} ช่องเหรียญ ${JSON.stringify(c3.walletPill)} ยอดยาว ${LONG.join(" / ")} → ${JSON.stringify(longWallet)} · ยืนยัน 2 ครั้ง ส่ง ${JSON.stringify(sends)} ผล ${JSON.stringify(res)} · เริ่ม เงิน ${start.coins} เจล ${start.jelly} → เงิน ${b1.coins} เจล ${b1.jelly} · ตะกร้าหลังขาย ${after.cart.length} · ${legacy} · แชท ${JSON.stringify(chat?.lines?.slice(-2))} · ล้อ/คลิกขวา แค็ตตาล็อก ${pokeCat.ok} ตะกร้า ${pokeCart.ok} · ลากหัว ${JSON.stringify(dragged)} · ป๊อปอัป ${pop} Esc→ปิดป๊อปอัปร้านยังเปิด ${escPop} · Esc ปิด ${closed} · ส่งออก ${diff.join(", ")}`,
    );
  } catch (err) {
    await page.shot("08s-fail");
    record("8s", NAME, false, err.message);
  }
}

async function stepCart(page) {
  const NAME =
    "ร้าน D2 กับเซิร์ฟเวอร์ที่รองรับตะกร้า (เมาส์จริง): ล็อกกองในเมือง แล้วการ์ดขึ้นล็อก คลิกขวาไม่เข้าตะกร้า · เลือกอัตโนมัติตามเงื่อนไข (วัตถุดิบ เก็บไว้ชนิดละ 1 ข้ามของล็อก) · ขายหลายกองในคำขอเดียว · รหัสเดิมซ้ำไม่ขายซ้ำ · ซื้อคืน 1 ชิ้นจากรายการของเซิร์ฟเวอร์ · ปลดล็อก";
  if (ART === "0") return skip("8c", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างร้าน");
  if (!npcsOnMap("town-01").some((n) => n.id === "town-buyer")) return skip("8c", NAME, "สาขานี้ยังไม่มีร้าน town-buyer");
  try {
    await page.key("KeyE");
    const s0 = await waitFor("ร้าน D2 เปิดอีกครั้ง", async () => {
      const r = await d2(page);
      return r?.shopOpen && r.cards.length > 0 ? r : undefined;
    }, 8_000);
    if (!s0.cartSupported) {
      await page.key("Escape");
      await sleep(250);
      return skip("8c", NAME, "เซิร์ฟเวอร์ของสาขานี้ยังไม่ส่ง shop.stock/shop.buyback (ยังไม่มีตัวรับ sellCart/lockItem/buyback ของลูกทีม ข) หน้าต่างจึงขายได้ครั้งละ 1 บรรทัดแบบเดิมและไม่ส่งข้อความใหม่");
    }
    const sent0 = await sentByType(page);
    const start = await bagOf(page);
    const price = Number(String(s0.cards[0].price).replace(/[^\d]/g, ""));
    const stacks0 = ((await page.town("bagStacks")) ?? []).filter((s) => s.itemTypeId === ITEM.slimeJelly);
    if (stacks0.length < 3) throw new Error(`ต้องมีเจลอย่างน้อย 3 กอง (มี ${stacks0.length}) · --give ${ITEM.slimeJelly}:40,${ITEM.slimeJelly}:25,${ITEM.slimeJelly}:6`);
    const target = [...stacks0].sort((a, b) => a.qty - b.qty)[0];
    const at = async (stackId) => center((await d2(page)).bag.find((x) => x.stackId === stackId).box);
    const press = async (box) => {
      const c = center(box);
      await page.click(c.x, c.y);
      await sleep(150);
    };
    // ล็อกกองเล็กสุด
    await press(s0.lockButton.box);
    const lockMode = (await d2(page)).lockMode;
    let p = await at(target.stackId);
    await page.click(p.x, p.y);
    const locked = await waitFor("ล็อกสำเร็จ", async () => {
      const r = await d2(page);
      const s = r?.bag.find((x) => x.stackId === target.stackId);
      return s?.locked && r.lockPending.length === 0 ? r : undefined;
    }, 8_000);
    await press(locked.lockButton.box);
    const l1 = await d2(page);
    const card = l1.cards.find((c) => c.key === target.stackId);
    await page.shot("08c-locked");
    p = await at(target.stackId);
    await page.rightClick(p.x, p.y);
    await sleep(250);
    const notIn = (await d2(page)).cart.length === 0;
    // เงื่อนไขอัตโนมัติ: วัตถุดิบ เก็บไว้ชนิดละ 1
    await press(l1.gear.box);
    await page.eval(`(() => { const p = document.querySelector(".d2-popover"); for (const cb of p.querySelectorAll("input[type=checkbox]")) { if (cb.checked !== (cb.dataset.cat === "material")) cb.click(); } const n = p.querySelector("input[type=number]"); n.value = "1"; n.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    const saved = await page.eval(`localStorage.getItem("upclass.shopAuto")`);
    await press(l1.gear.box);
    await press(l1.auto.box);
    const auto = await d2(page);
    const unlocked = stacks0.filter((s) => s.stackId !== target.stackId);
    const unlockedTotal = unlocked.reduce((n, s) => n + s.qty, 0);
    const autoQty = auto.cart.reduce((n, l) => n + l.qty, 0);
    const autoOk = auto.cart.length === unlocked.length && autoQty === unlockedTotal - 1 && !auto.cart.some((l) => l.key === target.stackId);
    await page.shot("08c-auto");
    // ยืนยัน: คำขอเดียวหลายบรรทัด
    const n0 = ((await page.town("shopLog")) ?? []).length;
    const sentA = await sentByType(page);
    await press(auto.confirm.box);
    const res = await waitFor("ผลขายตะกร้า", async () => ((await page.town("shopLog")) ?? []).slice(n0).find((e) => e.kind === "sellCart"), 8_000);
    await sleep(400);
    const b1 = await bagOf(page);
    const sends = sellSends(sentDiff(sentA, await sentByType(page)));
    const stacks1 = (await page.town("bagStacks")) ?? [];
    const multiOk =
      res.ok && res.lines === unlocked.length && sends.length === 1 && sends[0] === "sellCart +1" &&
      b1.jelly === start.jelly - autoQty && b1.coins === start.coins + price * autoQty &&
      stacks1.find((s) => s.stackId === target.stackId)?.qty === target.qty;
    await page.shot("08c-sold");
    // รหัสเดิมซ้ำ (ระหว่างรอ 2 ครั้ง + หลังได้ผล 1 ครั้ง): ขายครั้งเดียว
    const left = stacks1.find((s) => s.itemTypeId === ITEM.slimeJelly && !s.locked && s.qty >= 1);
    const id = `e2e-cart-${RUN}-${W}`;
    const call = `__upclass.town.sellCart([{ stackId: ${JSON.stringify(left?.stackId)}, qty: 1 }], ${JSON.stringify(id)})`;
    const byId = async () => ((await page.town("shopLog")) ?? []).filter((e) => e.requestId === id);
    await page.eval(call);
    await page.eval(call);
    await waitFor("ผลของรหัสเดิม 2 ครั้ง", async () => ((await byId()).length >= 2 ? true : undefined), 8_000);
    await page.eval(call);
    await waitFor("ผลของรหัสเดิมครั้งที่ 3", async () => ((await byId()).length >= 3 ? true : undefined), 8_000);
    await sleep(300);
    const b2 = await bagOf(page);
    const same = await byId();
    const fresh = same.filter((e) => !e.duplicate);
    const resendOk = !!left && fresh.length === 1 && fresh[0].ok && b2.jelly === b1.jelly - 1 && b2.coins === b1.coins + price;
    // ซื้อคืน 1 ชิ้น
    const tabRect = (await d2(page)).tabs.buyback.box;
    await press(tabRect);
    const bb = await waitFor("รายการซื้อคืน", async () => {
      const r = await d2(page);
      return r?.tab === "buyback" && r.cards.length > 0 ? r : undefined;
    }, 3_000);
    await press(bb.cards[0].box);
    const line = (await d2(page)).cart[0];
    if (line && line.qty > 1) await press(line.buttons.min.box);
    const bbPrice = Number(String(bb.cards[0].price).replace(/[^\d]/g, ""));
    await page.shot("08c-buyback");
    const n1 = ((await page.town("shopLog")) ?? []).length;
    await press((await d2(page)).confirm.box);
    const rb = await waitFor("ผลซื้อคืน", async () => ((await page.town("shopLog")) ?? []).slice(n1).find((e) => e.kind === "buyback"), 8_000);
    await sleep(400);
    const b3 = await bagOf(page);
    const buybackOk = rb.ok && b3.jelly === b2.jelly + 1 && b3.coins === b2.coins - bbPrice;
    await page.shot("08c-bought-back");
    // ปลดล็อก
    const u0 = await d2(page);
    await press(u0.lockButton.box);
    p = await at(target.stackId);
    await page.click(p.x, p.y);
    const unlocked2 = await waitFor("ปลดล็อก", async () => {
      const r = await d2(page);
      const s = r?.bag.find((x) => x.stackId === target.stackId);
      return s && !s.locked && r.lockPending.length === 0 ? r : undefined;
    }, 8_000).then(() => true, () => false);
    await press((await d2(page)).lockButton.box);
    await page.key("Escape");
    await sleep(300);
    const closed = !(await d2(page))?.open;
    const diff = sentDiff(sent0, await sentByType(page));
    const pass = lockMode && card?.state === "locked" && notIn && saved === JSON.stringify({ categories: ["material"], keep: 1 }) && autoOk && multiOk && resendOk && buybackOk && unlocked2 && closed;
    record(
      "8c",
      NAME,
      pass,
      `ล็อก ${target.stackId.slice(-8)} (${target.qty}) โหมดล็อก ${lockMode} การ์ด ${card?.state} คลิกขวาไม่เข้าตะกร้า ${notIn} · เงื่อนไข ${saved} · อัตโนมัติ ${JSON.stringify(auto.cart.map((l) => l.qty))} (ไม่ล็อกรวม ${unlockedTotal}) · ขาย ${JSON.stringify(res)} ส่ง ${JSON.stringify(sends)} → เงิน ${b1.coins} เจล ${b1.jelly} · รหัสเดิม ${JSON.stringify(same.map((e) => ({ ok: e.ok, dup: e.duplicate })))} → เจล ${b2.jelly} · ซื้อคืน ${JSON.stringify(rb)} ราคา ${bbPrice} → เงิน ${b3.coins} เจล ${b3.jelly} · ปลดล็อก ${unlocked2} · Esc ปิด ${closed} · ส่งออก ${diff.join(", ")}`,
    );
  } catch (err) {
    await page.shot("08c-fail");
    record("8c", NAME, false, err.message);
  }
}

async function stepSettings(page) {
  const NAME = "ตั้งค่าแบบ A (G15.16): เปิดที่หมวดหน้าจอ 4 หมวด · ขนาด HUD 50–110% (เริ่ม 85) ตัวอย่างแถบสกิล 85% คู่ค่าที่เลือก บันทึกในเครื่อง ใช้ทันที ไม่ทับกัน · หมวดเสียงแยกกลุ่มบันทึกได้ · หมวดการเล่นปิดวงแหวนเป้าหมายแล้วจำค่า · คืนค่าเริ่มต้นกลับครบทุกหมวด · Esc ปิด · ไม่ส่งข้อความถึงเซิร์ฟเวอร์";
  if (ART === "0") return skip("1s", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  try {
    const before = await sentByType(page);
    const btn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "settings");
    const c = center(btn.box);
    await page.click(c.x, c.y);
    const opened = await waitFor("หน้าต่างตั้งค่าเปิด", async () => {
      const s = await hudRead(page, "settings()");
      return s?.open ? s : undefined;
    }, 5_000);
    const first = { tab: opened.tab, focus: opened.focus, tabs: opened.tabs.join(" ") };
    const results = {};
    for (const p of [110, 50]) {
      await page.eval(`(() => { const r = document.querySelector(".hwin-settings input[data-setting=hud]"); r.value = "${p}"; r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await waitFor(`HUD ${p}%`, async () => ((await hudRead(page, "layout()"))?.percent === p ? true : undefined), 3_000);
      await sleep(250);
      const chk = await hudBlocksCheck(page);
      const samples = ((await hudRead(page, "settings()"))?.samples ?? []).map((s) => s.percent).join("/");
      results[p] = { saved: await page.eval(`localStorage.getItem("upclass.hudPercent")`), ok: chk.ok, overlaps: chk.overlaps, outside: chk.outside, samples };
      await page.shot(`01s-hud-${p}`);
    }
    // เปลี่ยนหมวดด้วยเมาส์จริง (ปุ่มเมนูซ้าย)
    const tabAt = (tab) => page.eval(`(() => { const r = document.querySelector('.hwin-settings .set-tab[data-tab="${tab}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const openTab = async (tab) => {
      const at = await tabAt(tab);
      await page.click(at.x, at.y);
      return waitFor(`หมวด ${tab}`, async () => ((await hudRead(page, "settings()"))?.tab === tab ? true : undefined), 3_000).catch(() => false);
    };
    // เสียง: ฝีเท้า 0 และ 100 บันทึกในเครื่อง · ปิดสวิตช์แล้วระดับเดิมยังอยู่
    const soundTab = await openTab("sound");
    const setRange = (label, v) =>
      page.eval(`(() => { const r = document.querySelector('.hwin-settings input[aria-label="${label}"]'); r.value = "${v}"; r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await setRange("ฝีเท้า", 0);
    const steps0 = JSON.parse((await page.eval(`localStorage.getItem("upclass.sound")`)) ?? "{}").steps;
    await setRange("ฝีเท้า", 100);
    await page.eval(`document.querySelector(".hwin-settings .set-sound .snd-switch").click()`);
    const off = JSON.parse((await page.eval(`localStorage.getItem("upclass.sound")`)) ?? "{}");
    await page.shot("01s-sound-off");
    const sound = { tab: soundTab, steps0, off: off.on === false && off.steps === 100 };
    // การเล่น: กดสวิตช์วงแหวนเป้าหมายด้วยเมาส์จริง ต้องบันทึกและภาพตัวอย่างซ่อนวงแหวน
    const playTab = await openTab("gameplay");
    const ring = await page.eval(`(() => { const r = document.querySelector('.hwin-settings [data-display="targetRing"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await page.click(ring.x, ring.y);
    await sleep(200);
    const ringOff = await page.eval(`(() => ({ saved: JSON.parse(localStorage.getItem("upclass.display") ?? "{}").targetRing, field: document.querySelector(".hwin-settings .set-field").classList.contains("no-ring"), live: __upclassHud.settings().display.targetRing }))()`);
    await page.shot("01s-gameplay");
    const reset = await page.eval(`(() => { const r = document.querySelector(".hwin-settings .set-reset").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await page.click(reset.x, reset.y);
    await sleep(300);
    const after = { percent: (await hudRead(page, "layout()"))?.percent, saved: await page.eval(`localStorage.getItem("upclass.hudPercent")`) };
    const back = (await hudRead(page, "settings()")) ?? {};
    const soundAfter = back.sound;
    const displayAfter = Object.values(back.display ?? {}).every((v) => v === true);
    await page.shot("01s-settings");
    await page.key("Escape");
    await sleep(250);
    const closed = !(await hudRead(page, "settings()"))?.open;
    const diff = sentDiff(before, await sentByType(page));
    record(
      "1s",
      NAME,
      first.tab === "screen" && first.tabs === "หน้าจอ เสียง การควบคุม การเล่น" &&
        results[110].saved === "110" && results[110].ok && results[110].samples === "85/110" &&
        results[50].saved === "50" && results[50].ok && results[50].samples === "85/50" &&
        after.percent === 85 && after.saved === "85" &&
        sound.tab === true && sound.steps0 === 0 && sound.off && soundAfter?.on === true && soundAfter?.steps === 50 &&
        playTab === true && ringOff.saved === false && ringOff.field && ringOff.live === false && displayAfter &&
        closed && diff.length === 0,
      `เปิด ${JSON.stringify(first)} · 110% ${JSON.stringify(results[110])} · 50% ${JSON.stringify(results[50])} · เสียง ${JSON.stringify(sound)} · ปิดวงแหวน ${JSON.stringify(ringOff)} · คืนค่า ${JSON.stringify(after)} เสียง ${JSON.stringify(soundAfter)} สวิตช์เปิดครบ ${displayAfter} · Esc ปิด ${closed} · ส่ง ${diff.join(", ") || "ไม่มี"}`,
    );
  } catch (err) {
    await page.shot("01s-fail");
    record("1s", NAME, false, err.message);
  }
}

// ---------- (หัวหน้าเพิ่ม 13 ธ.ค.) ร้านยา ----------

const POTION = ITEM.hpPotionS;
const POTION_M = ITEM.hpPotionM;
const POTION_L = ITEM.hpPotionL;
const potionsOf = (page, type = POTION) =>
  page.eval(`[...__upclass.scene.bag.values()].filter((x) => x.itemTypeId === ${JSON.stringify(type)}).reduce((n, x) => n + x.qty, 0)`);
const potionLog = (page, which) => page.eval(`__upclass.potion().${which}.map((e) => ({ ...e }))`).catch(() => []);

async function addPrimPotion(page, key) {
  const before = await d2(page);
  const card = before.cards.find((c) => c.key === key);
  await page.click(center(card.box).x, center(card.box).y);
  const selected = await waitFor("เปิดรายละเอียด " + key, async () => {
    const view = await d2(page);
    return view?.detail?.includes(ITEM_TYPES[key].name) ? view : undefined;
  }, 3_000);
  const lines = (view) => JSON.stringify(view.cart.map((line) => [line.key, line.qty]));
  if (lines(before) !== lines(selected)) throw new Error("คลิกดูรายละเอียดแล้วตะกร้าเปลี่ยนก่อนกดเพิ่ม " + key);
  await clickSel(page, ".d2-detail .prim-add");
}

async function stepBuyPotion(page) {
  const NAME = "(รอบ 2) แม่ค้าน้ำยา ร้าน D2 (เมาส์จริง): E เปิด → แท็บซื้อ การ์ดยา 3 ขนาด ไอคอน V93 · ดูรายละเอียดแล้วกดเพิ่มยาเล็กและกลาง ได้ชิ้นละ 1 · ปุ่มสูงสุด 9,999 ต่ำสุดกลับ 1 · ตะกร้า 2 บรรทัด · ยืนยันสองครั้งซื้อทั้งตะกร้าครั้งเดียว เงินลดตามราคารวม ยา +1 ทั้งสองชนิด ตะกร้าว่าง · ส่งรหัสเดิมซ้ำ 3 ครั้ง หักครั้งเดียว · กด 1 (เลิกใช้แล้ว) ไม่ส่ง · Esc ปิด";
  const seller = npcsOnMap("town-01").find((n) => n.id === "potion-seller");
  const pS = buyPriceOf("potion-seller", POTION);
  const pM = buyPriceOf("potion-seller", POTION_M);
  if (!seller || pS === undefined || pM === undefined) return skip("8p", NAME, "สาขานี้ยังไม่มีแม่ค้าน้ำยา");
  if (ART === "0") return skip("8p", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างร้าน");
  try {
    const start = await bagOf(page);
    const s0 = await potionsOf(page);
    const m0 = await potionsOf(page, POTION_M);
    const need = pS * 2 + pM;
    if (start.coins < need) throw new Error(`ต้องมีเงินอย่างน้อย ${need} (มี ${start.coins}) · ข้อ 8s/8c ต้องขายเยลลี่ได้ก่อน`);
    const reached = await walkTo(page, "town-01", snap("town-01", { x: seller.x, y: seller.y + 80 }), 24, 40_000);
    // (G18.9) เดินไม่ถึงแล้วกด E ไปก็ไม่มีร้านให้เปิด: บอกสาเหตุการเดินแทน "รอร้านเปิดเกินเวลา"
    if (!reached) throw new Error(`เดินไปหน้า seller ไม่ถึง · ${walkText(lastWalk)}`);
    await sleep(300);
    const sent0 = await sentByType(page);
    await page.key("KeyE");
    await waitFor("ร้าน D2 เปิด", async () => ((await d2(page))?.shopOpen ? true : undefined), 8_000);
    const t = (await d2(page)).tabs.buy;
    await page.click(center(t.box).x, center(t.box).y);
    const v0 = await waitFor("แท็บซื้อมีการ์ดยา 3 ขนาด", async () => {
      const x = await d2(page);
      return x?.tab === "buy" && [POTION, POTION_M, POTION_L].every((k) => x.cards.some((c) => c.key === k)) ? x : undefined;
    }, 3_000);
    const icons = await waitFor("ไอคอนยา 3 ขนาดโหลด", () =>
      page.eval(`(() => { const out = ${JSON.stringify([POTION, POTION_M, POTION_L])}.map((k) => { const i = document.querySelector('.d2-card[data-key="' + k + '"] img'); return i && i.naturalWidth > 0 ? i.naturalWidth + "x" + i.naturalHeight + " " + i.getAttribute("src") : null; }); return out.every(Boolean) ? out : undefined; })()`), 5_000).catch(() => ["ไม่ขึ้น"]);
    // เลือกการ์ดแล้วกดเพิ่มทีละ 1 ชิ้น · ปุ่มสูงสุด = BUY_MAX_QTY · ต่ำสุด = 1 · ทำกับยาเล็กแล้วยากลาง
    const toOne = async (key, lines) => {
      await addPrimPotion(page, key);
      const full = await waitFor(`${key} เข้าตะกร้า`, async () => {
        const x = await d2(page);
        return x?.cart.length === lines ? x : undefined;
      }, 3_000);
      const line = full.cart.find((l) => l.key === key);
      if (!line) throw new Error(`ไม่เห็น ${key} ในตะกร้า ${JSON.stringify(full.cart.map((l) => l.key))}`);
      const first = line.qty;
      await page.click(center(line.buttons.max.box).x, center(line.buttons.max.box).y);
      const maxed = await waitFor(`${key} สูงสุด`, async () => {
        const x = await d2(page);
        return x?.cart.find((l) => l.key === key)?.qty === BUY_MAX_QTY ? x : undefined;
      }, 3_000).catch(() => undefined);
      const atMax = maxed?.cart.find((l) => l.key === key);
      await page.click(center(atMax?.buttons.min.box ?? line.buttons.min.box).x, center(atMax?.buttons.min.box ?? line.buttons.min.box).y);
      await waitFor(`${key} เหลือ 1`, async () => {
        const x = await d2(page);
        return x?.cart.find((l) => l.key === key)?.qty === 1 ? x : undefined;
      }, 3_000);
      return { first, max: atMax?.qty };
    };
    const fullS = await toOne(POTION, 1);
    const fullM = await toOne(POTION_M, 2);
    const two = await waitFor("ตะกร้า 2 บรรทัด ชิ้นละ 1", async () => {
      const x = await d2(page);
      return x?.cart.length === 2 && x.cart.every((l) => l.qty === 1) ? x : undefined;
    }, 3_000);
    await page.shot("08p-buy-cart");
    const log0 = (await potionLog(page, "buyLog")).length;
    const c = center(two.confirm.box);
    await page.click(c.x, c.y);
    await page.click(c.x, c.y);
    const r1 = await waitFor("ผลซื้อทั้งตะกร้า", async () => (await potionLog(page, "buyLog"))[log0], 8_000);
    await sleep(400);
    const b1 = await bagOf(page);
    const s1 = await potionsOf(page);
    const m1 = await potionsOf(page, POTION_M);
    const after = await d2(page);
    await page.shot("08p-bought");
    // ส่งรหัสเดิมซ้ำ 2 ครั้งติดกันระหว่างรอผล แล้วอีกครั้งหลังได้ผล
    const id = `e2e-cart-${RUN}-${W}`;
    const lines = JSON.stringify([{ itemTypeId: POTION, qty: 1 }]);
    const raw = `__upclass.link.sendBuyCart({ requestId: ${JSON.stringify(id)}, npcId: "potion-seller", lines: ${lines} })`;
    await page.eval(`__upclass.potion().requestCart(${lines}, ${JSON.stringify(id)})`);
    await page.eval(raw);
    const byId = async () => (await potionLog(page, "buyLog")).filter((e) => e.requestId === id);
    await waitFor("ผลรหัสเดิม 2 ครั้ง", async () => ((await byId()).length >= 2 ? true : undefined), 8_000);
    await page.eval(raw);
    await waitFor("ผลรหัสเดิมครั้งที่ 3", async () => ((await byId()).length >= 3 ? true : undefined), 8_000);
    await sleep(300);
    const b2 = await bagOf(page);
    const s2 = await potionsOf(page);
    const same = await byId();
    await page.key("Escape");
    await sleep(300);
    if ((await d2(page))?.open) await page.key("Escape");
    await sleep(250);
    const closed = !(await d2(page))?.open;
    // ปุ่ม 1 เลิกใช้แล้ว (รอบ 2): กดแล้วไม่ส่งอะไร ไม่มีบันทึกใช้ยา
    const sentMid = await sentByType(page);
    const useLog0 = (await potionLog(page, "useLog")).length;
    await page.key("Digit1");
    await sleep(250);
    const oneDiff = sentDiff(sentMid, await sentByType(page));
    const oneLog = (await potionLog(page, "useLog")).length - useLog0;
    const diff = sentDiff(sent0, await sentByType(page));
    const fresh = same.filter((e) => !e.duplicate);
    const pass =
      reached && icons.length === 3 && icons.every((i) => /^256x256 /.test(i)) &&
      fullS.first === 1 && fullM.first === 1 && fullS.max === BUY_MAX_QTY && fullM.max === BUY_MAX_QTY && two.cart.length === 2 && !two.confirm.disabled &&
      r1.ok && r1.lines === 2 && r1.coinsSpent === pS + pM && b1.coins === start.coins - pS - pM && s1 === s0 + 1 && m1 === m0 + 1 && after.cart.length === 0 &&
      fresh.length === 1 && fresh[0].ok && b2.coins === b1.coins - pS && s2 === s1 + 1 &&
      oneDiff.length === 0 && oneLog === 0 && closed && diff.includes("buyCart +4") && !diff.some((d) => d.startsWith("buy +"));
    record(
      "8p",
      NAME,
      pass,
      `เดินถึง ${reached} · ไอคอน ${JSON.stringify(icons)} · ดูรายละเอียดแล้วเพิ่มลงตะกร้า เล็ก ${JSON.stringify(fullS)} กลาง ${JSON.stringify(fullM)} (คลิกได้ 1 · ปุ่มสูงสุด ${BUY_MAX_QTY}) → 2 บรรทัด ${JSON.stringify(two.cart.map((l) => l.qty))} ยืนยันกดได้ ${!two.confirm.disabled} · ราคา ${pS}/${pM} · เริ่ม เงิน ${start.coins} ยาเล็ก ${s0} กลาง ${m0} · ยืนยัน 2 ครั้ง: ${JSON.stringify(r1)} → เงิน ${b1.coins} ยาเล็ก ${s1} กลาง ${m1} ตะกร้า ${after.cart.length} · รหัสเดิม 3 ครั้ง ${JSON.stringify(same.map((e) => ({ ok: e.ok, spent: e.coinsSpent, dup: e.duplicate })))} → เงิน ${b2.coins} ยาเล็ก ${s2} · Esc ปิด ${closed} · กด 1 ส่งออก ${oneDiff.join(", ") || "ไม่มี"} บันทึกใช้ยา +${oneLog} · ส่งออกทั้งข้อ ${diff.join(", ")}`,
    );
  } catch (err) {
    await page.shot("08p-fail");
    record("8p", NAME, false, err.message);
  }
}

// ---------- (ยา MP · ลูกทีม ข 14 ธ.ค.): 8m ซื้อยา MP 1 ขวด (หลัง 8q) · 7m ลากไปช่อง 4 ใช้ในทุ่งหลังกด Q (หลัง 7p) ----------
const MP_S = ITEM.mpPotionS;
const MP_M = ITEM.mpPotionM;
const MP_L = ITEM.mpPotionL;
const manaOf = (page) => page.eval("(() => { const m = __upclass.potion().mana; return m ? { mp: m.mp, maxMp: m.maxMp } : null; })()").catch(() => null);

async function stepBuyMpPotion(page) {
  const NAME = "(ยา MP) แม่ค้าน้ำยา ร้าน D2 (เมาส์จริง): แท็บซื้อมีการ์ดยา 6 ชนิด (HP 3 + MP 3) ไอคอน V93 ยา MP 256×256 · ดูรายละเอียดแล้วกดเพิ่มยามานากลาง ตะกร้า 1 ชิ้น · ยืนยัน เงินลดตามราคา (30 ค่าทดลอง) ยา MP +1 · Esc ปิด";
  const seller = npcsOnMap("town-01").find((n) => n.id === "potion-seller");
  const price = buyPriceOf("potion-seller", MP_M);
  if (!seller || price === undefined) return skip("8m", NAME, "สาขานี้ยังไม่มียา MP");
  if (ART === "0") return skip("8m", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างร้าน");
  try {
    const start = await bagOf(page);
    const n0 = await potionsOf(page, MP_M);
    if (start.coins < price) throw new Error(`ต้องมีเงินอย่างน้อย ${price} (มี ${start.coins}) · เงินมาจากข้อ 8s/8c หลังซื้อในข้อ 8p/8q`);
    const reached = await walkTo(page, "town-01", snap("town-01", { x: seller.x, y: seller.y + 80 }), 24, 40_000);
    // (G18.9) เดินไม่ถึงแล้วกด E ไปก็ไม่มีร้านให้เปิด: บอกสาเหตุการเดินแทน "รอร้านเปิดเกินเวลา"
    if (!reached) throw new Error(`เดินไปหน้า seller ไม่ถึง · ${walkText(lastWalk)}`);
    await sleep(300);
    const sent0 = await sentByType(page);
    await page.key("KeyE");
    await waitFor("ร้าน D2 เปิด", async () => ((await d2(page))?.shopOpen ? true : undefined), 8_000);
    const t = (await d2(page)).tabs.buy;
    await page.click(center(t.box).x, center(t.box).y);
    const keys = [POTION, POTION_M, POTION_L, MP_S, MP_M, MP_L];
    const v0 = await waitFor("แท็บซื้อมีการ์ดยา 6 ชนิด", async () => {
      const x = await d2(page);
      return x?.tab === "buy" && keys.every((k) => x.cards.some((c) => c.key === k)) ? x : undefined;
    }, 3_000);
    const icons = await waitFor("ไอคอนยา MP โหลด", () =>
      page.eval(`(() => { const out = ${JSON.stringify([MP_S, MP_M, MP_L])}.map((k) => { const i = document.querySelector('.d2-card[data-key="' + k + '"] img'); return i && i.naturalWidth > 0 ? i.naturalWidth + "x" + i.naturalHeight + " " + i.getAttribute("src") : null; }); return out.every(Boolean) ? out : undefined; })()`), 5_000).catch(() => ["ไม่ขึ้น"]);
    await addPrimPotion(page, MP_M);
    const one = await waitFor("ยามานากลางเข้าตะกร้า 1 ชิ้น", async () => {
      const x = await d2(page);
      return x?.cart.length === 1 && x.cart[0].key === MP_M && x.cart[0].qty === 1 ? x : undefined;
    }, 3_000);
    await page.shot("08m-mp-cart");
    const log0 = (await potionLog(page, "buyLog")).length;
    await page.click(center(one.confirm.box).x, center(one.confirm.box).y);
    const r = await waitFor("ผลซื้อยา MP", async () => (await potionLog(page, "buyLog"))[log0], 8_000);
    await sleep(400);
    const b1 = await bagOf(page);
    const n1 = await potionsOf(page, MP_M);
    await page.shot("08m-mp-bought");
    await page.key("Escape");
    await sleep(300);
    if ((await d2(page))?.open) await page.key("Escape");
    await sleep(250);
    const closed = !(await d2(page))?.open;
    const diff = sentDiff(sent0, await sentByType(page));
    const pass =
      reached && v0.cards.length === 6 && icons.length === 3 && icons.every((i) => /^256x256 .*mp-[sml]\.png$/.test(i)) &&
      r.ok && r.coinsSpent === price && b1.coins === start.coins - price && n1 === n0 + 1 && closed && diff.includes("buyCart +1") && !diff.some((d) => d.startsWith("buy +"));
    record(
      "8m",
      NAME,
      pass,
      `เดินถึง ${reached} · การ์ด ${JSON.stringify(v0.cards.map((c) => c.key))} · ไอคอนยา MP ${JSON.stringify(icons)} · ตะกร้า ${JSON.stringify(one.cart.map((l) => [l.key, l.qty]))} · ผล ${JSON.stringify(r)} · ราคา ${price} · เงิน ${start.coins} → ${b1.coins} · ยามานากลาง ${n0} → ${n1} · Esc ปิด ${closed} · ส่งออก ${diff.join(", ")}`,
    );
  } catch (err) {
    await page.shot("08m-fail");
    record("8m", NAME, false, err.message);
  }
}

async function stepUseMpPotion(page) {
  const NAME = "(ยา MP) ใช้ยา MP ในทุ่งหลังกด Q: ลากยามานากลางจากกระเป๋าไปช่อง 4 · มานาเต็มกด 4 ไม่ส่ง (full-mp) · กด Q (ปุ่มจริง) มานาลด · กด 4 ฟื้นมานาไม่เกินสูงสุด ไม่ฟื้น HP ยา −1 เลข +MP สีฟ้า เงาคูลดาวน์ช่อง 4 · ส่งรหัสเดิมซ้ำไม่หักซ้ำ";
  if (ART === "0") return skip("7m", NAME, "ข้ามพร้อมข้อ 8m");
  const most = CONSUMABLES[MP_M]?.mp;
  const self = () => page.eval(`(() => { const p = __upclass.link.state.players.get(__upclass.link.sessionId); return p ? { hp: p.hp, maxHp: p.maxHp } : undefined; })()`);
  try {
    const n0 = await potionsOf(page, MP_M);
    if (n0 < 1) throw new Error(`ยามานากลาง ${n0} (ข้อ 8m ต้องผ่านก่อน)`);
    await waitFor("ยืนอยู่ (ไม่ล้ม)", async () => ((await self())?.hp > 0 ? true : undefined), 15_000);
    await dragPotionToSlot(page, MP_M, "4");
    const slot4 = await waitFor("ช่อง 4 มียามานา", async () => {
      const s = await hotSlot(page, "4");
      return s?.item?.itemTypeId === MP_M ? s : undefined;
    }, 3_000);
    await page.key("Escape");
    await sleep(250);
    if ((await v88(page))?.open) await page.key("Escape");
    await page.shot("07m-slot4");
    // มานาเต็ม (ยังไม่ได้ใช้สกิลในทุ่งนี้): กด 4 ไม่ส่ง
    const m0 = await waitFor("รู้มานา (S2C.growth)", async () => (await manaOf(page)) ?? undefined, 5_000);
    const sent0 = await sentByType(page);
    let fullBlock = "มานาไม่เต็ม ข้ามข้อย่อยนี้";
    // กดค้าง 400 ms: Phaser ทิ้งการกดที่ลงและขึ้นในเฟรมยาวเฟรมเดียว (Key.onUp ล้าง _justDown) · ท่า Q ครั้งแรกโหลดเอฟเฟกต์ เฟรมยาวสุดที่เห็น 354 ms (1920)
    if (m0.mp >= m0.maxMp) {
      await page.key("Digit4", 400);
      await sleep(250);
      fullBlock = (await potionLog(page, "useLog")).at(-1)?.blocked;
    }
    const fullDiff = sentDiff(sent0, await sentByType(page));
    // กด Q: ดาบกวาดหักมานาตอนท่าเริ่ม (เซิร์ฟเวอร์ส่ง growth) แล้วกด 4 ทันทีก่อนมานาฟื้นเต็ม
    const hp0 = (await self())?.hp;
    await page.key("Digit1", 40); // (G2.12) เลิกปุ่ม Q
    const low = await waitFor("มานาลดหลังกด Q", async () => {
      const m = await manaOf(page);
      return m && m.mp < m.maxMp ? m : undefined;
    }, 5_000);
    // รอเฟรมยาวตอนโหลดเอฟเฟกต์ท่า Q ผ่านไปก่อน (มานาฟื้น 2/วินาที ยังไม่เต็ม: Q ใช้ 8) · ถ้าเกมไม่เห็นการกดเลย (ไม่มีบันทึก ไม่ส่ง) กดใหม่ได้อีก 1 ครั้งแบบคน
    await sleep(500);
    const log0 = (await potionLog(page, "useLog")).length;
    const sent1 = await sentByType(page);
    let presses = 0;
    while (presses < 2) {
      presses++;
      await page.key("Digit4", 400);
      const seen = await waitFor("เกมเห็นการกด 4", async () =>
        (await potionLog(page, "useLog")).length > log0 || sentDiff(sent1, await sentByType(page)).some((d) => d.startsWith("useItem")) ? true : undefined, 800).catch(() => false);
      if (seen) break;
    }
    const r = await waitFor("ผลใช้ยา MP", async () => (await potionLog(page, "useLog")).slice(log0).find((e) => e.requestId && !e.blocked), 8_000)
      .catch(async () => {
        throw new Error(`ไม่ได้ผลใช้ยา MP ใน 8 วินาที (กด 4 ${presses} ครั้ง) · useLog หลังกด ${JSON.stringify((await potionLog(page, "useLog")).slice(log0))} · ส่งออก ${sentDiff(sent1, await sentByType(page)).join(", ") || "ไม่มี"} · มานา ${JSON.stringify(await manaOf(page))}`);
      });
    const blue = await waitFor("เลข +MP สีฟ้า", () =>
      page.eval(`(() => { const t = __upclass.scene.children.list.find((o) => o.type === "Text" && /^\\+\\d+ MP$/.test(o.text)); return t ? { text: t.text, color: t.style.color } : undefined; })()`), 1_500).catch(() => null);
    const cd4 = await hotSlot(page, "4");
    await page.shot("07m-mp-used");
    const useSent = sentDiff(sent1, await sentByType(page));
    await sleep(300);
    const n1 = await potionsOf(page, MP_M);
    const m1 = await manaOf(page);
    // ส่งรหัสเดิมตรงถึงเซิร์ฟเวอร์ 2 ครั้ง: ได้ผลเดิม ไม่หักยาซ้ำ
    for (let i = 0; i < 2; i++) await page.eval(`__upclass.link.sendUseItem({ requestId: ${JSON.stringify(r.requestId)}, itemTypeId: ${JSON.stringify(MP_M)} })`);
    const sameId = async () => (await potionLog(page, "useLog")).filter((e) => e.requestId === r.requestId);
    await waitFor("ผลรหัสเดิม 2 ครั้ง", async () => ((await sameId()).length >= 3 ? true : undefined), 8_000);
    await sleep(300);
    const n2 = await potionsOf(page, MP_M);
    const same = await sameId();
    const hp1 = (await self())?.hp;
    const pass =
      slot4.item.count === n0 && (m0.mp < m0.maxMp || fullBlock === "full-mp") && fullDiff.length === 0 &&
      r.ok && r.itemTypeId === MP_M && r.mpRestored > 0 && r.mpRestored <= most && r.mpRestored <= low.maxMp - low.mp + 1 && r.mpAfter <= low.maxMp && r.healed === 0 &&
      useSent.join(",") === "useItem +1" && blue?.color === "#5ab4ff" && cd4?.item?.cooldown?.active === true &&
      n1 === n0 - 1 && n2 === n1 && same.filter((e) => !e.duplicate).length === 1 && same.every((e) => e.mpRestored === r.mpRestored);
    record(
      "7m",
      NAME,
      pass,
      `ช่อง 4 ${JSON.stringify(slot4.item)} · มานาก่อน ${JSON.stringify(m0)} กด 4 ตอนเต็ม ${JSON.stringify(fullBlock)} ส่งออก ${fullDiff.join(", ") || "ไม่มี"} · หลัง Q ${JSON.stringify(low)} · กด 4 ${presses} ครั้ง · ใช้ยา ${JSON.stringify(r)} (ฟื้นสูงสุด ${most}) · เลขลอย ${JSON.stringify(blue)} · ช่อง 4 หลังใช้ ${JSON.stringify(cd4?.item)} · ส่งออกช่วงใช้ ${useSent.join(", ")} · มานาหลังใช้ ${JSON.stringify(m1)} · HP ${hp0} → ${hp1} · ยามานากลาง ${n0} → ${n1} → หลังส่งรหัสเดิม ${n2} · รหัสเดิม ${JSON.stringify(same.map((e) => ({ ok: e.ok, mp: e.mpRestored, dup: e.duplicate })))}`,
    );
  } catch (err) {
    await page.shot("07m-fail");
    record("7m", NAME, false, err.message);
  }
}

// ---------- G4.4 (แชมป์ 15 ธ.ค.): หน้าต่างสเตตัสในหน้าต่างตัวละคร V88 ----------

/** (G15.26 ทีม G) เปิดหน้าตัวละครจากรูปโปรไฟล์ซ้ายบน (เดิมจากปุ่มกระเป๋า) แล้วรอให้ค่าสเตตัสจากเซิร์ฟเวอร์ขึ้น */
async function openStats(page, what) {
  const b = await waitFor("รูปโปรไฟล์", async () => (await badgesOf(page))?.portrait?.box ?? undefined, 10_000);
  const c = center(b);
  await page.click(c.x, c.y);
  return v88Wait(page, what, (r) => r.shown?.character && r.character?.stat?.rows?.length === 6 && /^\d+$/.test(r.character.stat.rows[0].value), 10_000);
}
async function closeStats(page) {
  for (let i = 0; i < 3 && (await v88(page))?.open; i++) {
    await page.key("Escape");
    await sleep(150);
  }
}
const leftOf = (st) => Number(/(\d+)/.exec(st?.left ?? "")?.[1] ?? NaN);

/**
 * 4p (G15.25 G15.26 G15.27 · แชมป์ 19 ธ.ค. ทีม G): ป้ายแต้ม · รูปโปรไฟล์เปิดหน้าตัวละคร · หน้าต่างย่อไม่ทับแถบลัดสองขนาดจอ
 * คลิกขวาที่รูป = ไม่เดิน ไม่เปิดอะไร · คลิกซ้าย = หน้าตัวละครอย่างเดียว ตัวไม่ขยับ · ป้ายบนรูป = แต้มเหลือในหน้าตัวละคร
 * ปุ่มกระเป๋า = เปิดคู่ ไม่ทับกัน · ไม่ทับแถบลัด 1–8 และเมนู (ทดสอบด้วยการกดจริงกลางช่องลัด) · สลับขนาดจออีกขนาดแล้วตรวจซ้ำ
 * ปุ่ม X ของตัวละครปิดแค่ตัวละคร · Esc ปิดที่เหลือ · ป้ายบนปุ่มสกิล = แต้มในผังสกิล
 */
async function stepPortrait(page) {
  const NAME = "รูปโปรไฟล์และป้ายแต้ม (G15.25–G15.27): กดรูปซ้ายบนเปิดหน้าตัวละครอย่างเดียว ตัวไม่ขยับ · ป้ายแต้มสเตตัสบนรูป แต้มสกิลบนปุ่มสกิล ตรงกับเซิร์ฟเวอร์ · เปิดคู่กระเป๋าได้ · ย่อ 20% ไม่ทับแถบลัด 1–8 และเมนู ที่ 1366×768 และ 1920×1080";
  if (ART === "0") return skip("4p", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  let stage = "ป้าย";
  const other = W === 1920 && H === 1080 ? [1366, 768] : [1920, 1080];
  try {
    await closeStats(page);
    const b0 = await waitFor("ป้ายและรูปโปรไฟล์", async () => {
      const x = await badgesOf(page);
      return x?.portrait?.box ? x : undefined;
    }, 10_000);
    const pc = center(b0.portrait.box);
    // ป้ายวางที่มุมขวาบนของรูป / มุมขวาบนของปุ่มสกิล
    const skillBtn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "skills");
    const near = (badge, box) => !!badge && !!box && boxOverlap(badge, box) && center(badge).x > box.x + box.w / 2 && center(badge).y < box.y + box.h / 2;
    const place = { stat: !b0.stat.shown || near(b0.stat.box, b0.portrait.box), skill: !b0.skill.shown || near(b0.skill.box, skillBtn?.box) };

    stage = "คลิกขวาที่รูป";
    const w0 = await worldState(page);
    await page.rightClick(pc.x, pc.y);
    await sleep(700);
    const w1 = await worldState(page);
    const right = { still: sameWorld(w0, w1), closed: !(await v88(page))?.open };

    stage = "คลิกรูป";
    await page.click(pc.x, pc.y);
    const r1 = await v88Wait(page, "หน้าตัวละครเปิด", (r) => r.shown?.character && r.character?.stat?.rows?.length === 6 && /^\d+$/.test(r.character.stat.rows[0].value) && r.character.equip.every((e) => !!e.box), 10_000);
    await sleep(500);
    const w2 = await worldState(page);
    const left = leftOf(r1.character.stat);
    const plusAt = center(r1.character.stat.rows[0].plus.box);
    const opened = {
      only: r1.shown.character && !r1.shown.bag,
      still: sameWorld(w1, w2),
      statBadge: b0.stat.text === badgeText(left) && b0.stat.shown === left > 0,
      // จุดกดตรงภาพหลังย่อ: กลางปุ่ม + STR คือปุ่มนั้น
      hitPlus: await page.eval(`(() => { const e = document.elementFromPoint(${plusAt.x}, ${plusAt.y}); const b = e?.closest(".v88-stat-btn.more"); return !!b && b === document.querySelector(".d2.v88 .v88-character .v88-stat-btn.more"); })()`),
    };
    const geo1 = await windowsClear(page, r1);
    await page.shot("04p-character");

    stage = "เปิดกระเป๋าคู่";
    const bagBtn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
    await page.click(center(bagBtn.box).x, center(bagBtn.box).y);
    const r2 = await v88Wait(page, "เปิดคู่", (r) => r.shown.character && r.shown.bag && r.slots.length > 0, 5_000);
    await sleep(300);
    const geo2 = await windowsClear(page, r2);
    const slot0 = r2.slots[0] ? center(r2.slots[0].box) : undefined;
    const hitSlot = !!slot0 && (await page.eval(`(() => { const e = document.elementFromPoint(${slot0.x}, ${slot0.y}); return e?.closest(".v88-slot")?.dataset.stack ?? null; })()`)) === r2.slots[0].stackId;
    await page.shot("04p-both");

    stage = `จอ ${other[0]}×${other[1]}`;
    await page.send("Emulation.setDeviceMetricsOverride", { width: other[0], height: other[1], deviceScaleFactor: 1, mobile: false });
    const want = Math.min(other[0] / 1440, other[1] / 810) * V88_SHRINK;
    await waitFor("จัดหน้าต่างใหม่", async () => {
      const v = await v88(page);
      const vp = await page.eval("[innerWidth, innerHeight]");
      return vp[0] === other[0] && vp[1] === other[1] && v?.panels?.character && v?.panels?.bag && Math.abs(v.fit.scale - want) < 0.002 ? v : undefined;
    }, 8_000);
    await sleep(800);
    const geo3 = await windowsClear(page, await v88(page));
    await page.shot(`04p-both-${other[0]}`);
    await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await waitFor("กลับขนาดเดิม", async () => {
      const v = await v88(page);
      const vp = await page.eval("[innerWidth, innerHeight]");
      return vp[0] === W && vp[1] === H && v?.panels?.character && Math.abs(v.fit.scale - Math.min(W / 1440, H / 810) * V88_SHRINK) < 0.002 ? v : undefined;
    }, 8_000);
    await sleep(800);

    stage = "ปิด";
    const xBox = await page.eval("(() => { const b = document.querySelector('.d2.v88 .v88-character .d2-close'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()");
    await page.click(center(xBox).x, center(xBox).y);
    const xOnly = await v88Wait(page, "X ปิดแค่ตัวละคร", (r) => r.open && !r.shown.character && r.shown.bag, 3_000).then(() => true, () => false);
    await page.key("Escape");
    const escAll = await v88Wait(page, "Esc ปิดกระเป๋า", (r) => !r.open, 3_000).then(() => true, () => false);

    stage = "ป้ายสกิล";
    const rs = await openSkills(page, "ผังสกิล (ป้าย)");
    const skillPts = pointsOf(rs);
    const b1 = await badgesOf(page);
    const skill = { same: b1?.skill?.text === badgeText(skillPts) && b1?.skill?.shown === skillPts > 0 };
    await page.key("Escape");
    await skillsWait(page, "ปิดผังสกิล", (r) => !r.open, 2_000).catch(() => undefined);

    const pass = Object.values(place).every(Boolean) && Object.values(right).every(Boolean) && Object.values(opened).every(Boolean) &&
      clearOk(geo1) && clearOk(geo2) && clearOk(geo3) && hitSlot && xOnly && escAll && skill.same;
    record(
      "4p",
      NAME,
      pass,
      `ป้าย สเตตัส "${b0.stat.text}" สกิล "${b0.skill.text}" ที่วาง ${JSON.stringify(place)} · คลิกขวาที่รูป ${JSON.stringify(right)} · คลิกรูป ${JSON.stringify(opened)} แต้มเหลือ ${left} · ตัวละครอย่างเดียว ${JSON.stringify(geo1)} · คู่กระเป๋า ${JSON.stringify(geo2)} กดช่องแรกถึง ${hitSlot} · ${JSON.stringify(geo3)} · X ปิดแค่ตัวละคร ${xOnly} Esc ปิดที่เหลือ ${escAll} · ป้ายสกิลเทียบผัง ${skillPts} ${JSON.stringify(skill)}`,
    );
  } catch (err) {
    await page.shot("04p-fail");
    await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false }).catch(() => undefined);
    const st = await v88(page);
    record("4p", NAME, false, `ช่วง "${stage}" · ${err.message} · หน้าต่าง ${JSON.stringify(st?.shown)} ${JSON.stringify(st?.panels)} ป้าย ${JSON.stringify(await badgesOf(page))}`);
    await closeStats(page).catch(() => undefined);
    await page.key("Escape").catch(() => undefined);
  }
}

/**
 * 4g: เปิดหน้าต่างตัวละคร → ครึ่งขวามี 6 แถว · กด + ที่ STR (เมาส์จริง) → +1 สีเขียว แต้มเหลือลด 1 → ยืนยันการปรับ
 * → ส่ง allocateStats 1 ครั้ง เซิร์ฟเวอร์ตอบผ่าน ใช้ 1 แต้ม · รีโหลดหน้า (ตัวเดิม) แล้วเปิดใหม่ STR ยังเป็นค่าใหม่ แต้มเหลือเท่าเดิม
 */
async function stepStats(page) {
  const NAME = "หน้าต่างสเตตัส V88 (G4.4) จากรูปโปรไฟล์ (G15.26): กด + STR แล้วยืนยัน → เซิร์ฟเวอร์ลง 1 แต้ม ป้ายบนรูปลดตาม (G15.25) · แถวโจมตี ป้องกัน โจมตีเวท คริติคอลตรงกับเซิร์ฟเวอร์ (G4.20) · รีโหลดหน้าแล้ว STR ยังเป็นค่าใหม่";
  if (ART === "0") return skip("4g", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  let stage = "เปิด";
  try {
    const r0 = await openStats(page, "ค่าสเตตัสขึ้น");
    const s0 = r0.character.stat;
    const str0 = Number(s0.rows[0].value);
    const left0 = leftOf(s0);
    const panel = r0.panels.character;
    const inside = (b) => !!b && b.x >= panel.x - 1 && b.x + b.w <= panel.x + panel.w + 1 && b.y >= panel.y - 1 && b.y + b.h <= panel.y + panel.h + 1;
    const look = {
      ids: s0.rows.map((x) => x.id).join(","),
      inside: s0.rows.every((x) => inside(x.minus.box) && inside(x.plus.box)) && inside(s0.reset.box) && inside(s0.confirm.box),
      icons: s0.rows.every((x) => x.icons),
      idle: s0.reset.disabled && s0.confirm.disabled && s0.rows.every((x) => x.minus.disabled),
      mp: /^\d+ \/ \d+$/.test(r0.character.mp),
      job: /^Job Lv\. \d+$/.test(r0.character.jobLv),
    };
    if (!(left0 > 0)) throw new Error(`ไม่มีแต้มให้ลง (${s0.left})`);
    // (G15.25 G15.26 ทีม G) เปิดจากรูปโปรไฟล์ = หน้าตัวละครอย่างเดียว · ป้ายบนรูป = แต้มเหลือ
    const badge0 = (await badgesOf(page))?.stat?.text;
    const portrait = { only: r0.shown.character && !r0.shown.bag, badge: badge0 === badgeText(left0) };
    // (G4.20 ทีม H) แถวโจมตี ป้องกัน โจมตีเวท อยู่ในหน้าตัวละครจากรูปโปรไฟล์ และเป็นตัวเลข
    const combat0 = await combatOf(page);
    look.combat = !!combat0 && ["stat-atk", "stat-def", "stat-matk"].every((id) => /^\d[\d,]*$/.test(combat0[id] ?? ""));

    stage = "กด + STR";
    const plus = center(s0.rows[0].plus.box);
    await page.click(plus.x, plus.y);
    const r1 = await v88Wait(page, "STR +1", (r) => r.character.stat.rows[0].gain.trim() === "+1", 3_000);
    const s1 = r1.character.stat;
    // ป้ายนับตามเซิร์ฟเวอร์: จัดไว้ยังไม่ส่ง = ป้ายเท่าเดิม
    portrait.planBadge = (await badgesOf(page))?.stat?.text === badgeText(left0);
    const planned = { left: leftOf(s1) === left0 - 1, value: s1.rows[0].value === String(str0), ready: !s1.confirm.disabled && !s1.reset.disabled && !s1.rows[0].minus.disabled };
    await page.shot("04g-planned");

    stage = "ยืนยันการปรับ";
    const before = await sentByType(page);
    // (G4.20) เก็บข้อมูลเติบโตที่เซิร์ฟเวอร์ส่งหลังยืนยัน ไว้เทียบแถวพลังต่อสู้
    await page.eval("(() => { window.__e2eGrowth = []; __upclass.link.on('growth', (g) => window.__e2eGrowth.push(g)); return true; })()");
    const ok = center(s1.confirm.box);
    await page.click(ok.x, ok.y);
    const r2 = await v88Wait(page, "ผลยืนยัน", (r) => !r.character.stat.pending && r.character.stat.rows[0].value === String(str0 + 1), 8_000);
    const s2 = r2.character.stat;
    const sent = sentDiff(before, await sentByType(page));
    const last = (await page.eval("(__upclass.growth?.().log ?? []).map((x) => ({ ...x }))").catch(() => [])).at(-1);
    const confirmed = {
      left: leftOf(s2) === left0 - 1,
      cleared: s2.rows[0].gain === "" && s2.confirm.disabled,
      server: last?.ok === true && last.spent === 1 && !last.duplicate,
      once: sent.length === 1 && sent[0] === "allocateStats +1",
    };
    // ป้ายลดทันทีที่เซิร์ฟเวอร์ยืนยัน (เหลือ 0 = ป้ายหาย)
    const badge2 = await waitFor("ป้ายแต้มสเตตัสลด", async () => {
      const x = (await badgesOf(page))?.stat;
      return x && x.text === badgeText(left0 - 1) && x.shown === left0 - 1 > 0 ? x : undefined;
    }, 3_000).catch(() => (badgesOf(page)).then((x) => x?.stat));
    portrait.liveBadge = badge2?.text === badgeText(left0 - 1) && badge2?.shown === left0 - 1 > 0;
    // (G4.20) แถวพลังต่อสู้ = ค่าที่เซิร์ฟเวอร์ส่งมาล่าสุด
    const grown = await waitFor("ข้อมูลเติบโตหลังยืนยัน", async () => (await page.eval("(window.__e2eGrowth ?? []).at(-1)?.combat ?? null")) ?? undefined, 3_000).catch(() => undefined);
    const combat2 = await combatOf(page);
    confirmed.combat = combatSame(combat2, grown);
    await page.shot("04g-confirmed");
    await closeStats(page);

    stage = "รีโหลด";
    const url = await page.eval("location.href");
    const t = Date.now();
    await page.send("Page.navigate", { url });
    await sleep(500);
    await waitBoot(page, "ข (รีโหลด 4g)", t);
    await waitArrival(page, "ข (รีโหลด 4g)", t);
    await waitFor("ข กลับเข้าเกมหลังรีโหลด", async () => {
      const x = await page.view();
      return x?.status === "connected" && me(x) ? x : undefined;
    }, 25_000);
    await sleep(800);
    const r3 = await openStats(page, "ค่าสเตตัสหลังรีโหลด");
    const s3 = r3.character.stat;
    const combat3 = await combatOf(page);
    const kept = { str: s3.rows[0].value === String(str0 + 1), left: leftOf(s3) === left0 - 1, clean: s3.rows.every((x) => x.gain === ""), combat: combatSame(combat3, grown) };
    await page.shot("04g-after-reload");
    await closeStats(page);

    const pass = look.ids === "str,agi,vit,int,dex,luk" && look.inside && look.icons && look.idle && look.mp && look.job && look.combat &&
      Object.values(portrait).every(Boolean) &&
      Object.values(planned).every(Boolean) && Object.values(confirmed).every(Boolean) && Object.values(kept).every(Boolean);
    record(
      "4g",
      NAME,
      pass,
      `ก่อน STR ${str0} "${s0.left}" · หน้าตา ${JSON.stringify(look)} · รูปโปรไฟล์และป้าย ${JSON.stringify(portrait)} ("${badge0}") · กด + ${JSON.stringify(planned)} "${s1.left}" · ยืนยัน ${JSON.stringify(confirmed)} ส่ง ${sent.join(", ") || "ไม่มี"} ผล ${JSON.stringify(last)} · หลังรีโหลด STR ${s3.rows[0].value} "${s3.left}" ${JSON.stringify(kept)} · MP "${r3.character.mp}" "${r3.character.jobLv}" · พลังต่อสู้ (G4.20) ก่อน ${JSON.stringify(combat0)} หลังยืนยัน ${JSON.stringify(combat2)} เซิร์ฟเวอร์ ${JSON.stringify(grown)} หลังรีโหลด ${JSON.stringify(combat3)}`,
    );
  } catch (err) {
    await page.shot("04g-fail");
    const st = await v88(page);
    record("4g", NAME, false, `ช่วง "${stage}" · ${err.message} · หน้าต่าง ${st?.open} ค่าสเตตัส ${JSON.stringify(st?.character?.stat ? { left: st.character.stat.left, pending: st.character.stat.pending, rows: st.character.stat.rows.map((x) => x.id + "=" + x.value + x.gain) } : null)}`);
    await closeStats(page).catch(() => undefined);
  }
}

// ---------- G4.6 (แชมป์ 15 ธ.ค.): ผังสกิลแบบ B (V47) จากปุ่มสกิลในเมนู ----------

const skillsRead = (page) => hudRead(page, "skills()");
async function skillsWait(page, what, ok, ms) {
  return waitFor(`ผังสกิล: ${what}`, async () => {
    const r = await skillsRead(page);
    return r && ok(r) ? r : undefined;
  }, ms);
}
async function openSkills(page, what) {
  const btn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "skills");
  if (!btn) throw new Error("ไม่พบปุ่มสกิลในเมนู");
  const bc = center(btn.box);
  await page.click(bc.x, bc.y);
  return skillsWait(page, what, (r) => r.open && r.artReady && r.nodes.length === SKILL_TABLE.length && /\d/.test(r.points), 10_000);
}
const pointsOf = (r) => Number(/(\d+)/.exec(r?.points ?? "")?.[1] ?? NaN);

/**
 * 4k: ปุ่มสกิลในเมนู (เมาส์จริง) เปิดผังสกิล → ครบทุกช่องในตารางสกิลและอยู่ในหน้าต่าง ไม่ทับแถบลัด สกิลที่ยังไม่มีท่าในเกมเป็นสีเทา
 * → คลิกดาบกวาด กด "อัปเป็น Lv. N" → ส่ง learnSkills 1 ครั้ง เซิร์ฟเวอร์ตอบผ่าน ใช้ 1 แต้ม ระดับ +1 · Esc ปิด
 * → รีโหลดหน้า (ตัวเดิม) เปิดใหม่ ระดับยังเป็นค่าใหม่ แต้มเหลือเท่าเดิม
 * (G4.19 แชมป์ 19 ธ.ค.) ก่อนอัป: กดดาบกวาดค้างแล้วลากด้วยเมาส์จริงไปกลางหน้าต่างสกิล ภาพที่ลากต้องอยู่บนสุด
 *   (elementFromPoint ที่กลางภาพ = ภาพนั้น ไม่ใช่หน้าต่างสกิลที่ทับ) แล้วปล่อยนอกช่องลัด (ไม่เปลี่ยนแถบลัด)
 * (G5.92) ตัวละครใหม่ได้ 5 แต้มตอนได้อาชีพ จึงไม่ต้องใส่ --job-level-for แล้ว (ใส่ก็ได้) · เรียนดาบกวาด 1 ก่อนตรวจ
 */
/**
 * (G4.19 แชมป์ 19 ธ.ค.) กดค้างที่ from ลากด้วยเมาส์จริงไป to (ยังไม่ปล่อย) แล้วดูว่าภาพที่ลากอยู่บนสุดที่กลางภาพ
 * ภาพตั้ง pointer-events none (elementFromPoint ข้ามมัน) จึงเปิดชั่วครู่ตอนตรวจ · frame = กล่องหน้าต่างสกิล (จุดตรวจต้องอยู่ในหน้าต่าง)
 * ปล่อยที่ to (นอกช่องลัด = ไม่วาง)
 */
async function dragGhostTop(page, from, to, frame) {
  const steps = 10;
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y });
  await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
    await sleep(16);
  }
  await sleep(120);
  const probe = await page.eval(`(() => {
    const g = document.querySelector(".hotbar-drag-ghost");
    if (!g) return { ghost: false };
    const r = g.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    g.style.pointerEvents = "auto";
    const top = document.elementFromPoint(x, y);
    g.style.pointerEvents = "none";
    const name = (e) => e ? e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0] : "") : null;
    return { ghost: true, onTop: !!top && g.contains(top), top: name(top), x: Math.round(x), y: Math.round(y) };
  })()`).catch((e) => ({ ghost: false, error: String(e) }));
  await page.shot("04k-drag-ghost");
  await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 });
  await sleep(200);
  const inFrame = probe.ghost && probe.x >= frame.x && probe.x <= frame.x + frame.w && probe.y >= frame.y && probe.y <= frame.y + frame.h;
  return { ...probe, inFrame, ok: !!(probe.ghost && probe.onTop && inFrame) };
}

/** (G5.92) สกิลอาชีพเริ่ม 0 และแถบลัดว่าง: ลงแทงเปิดทาง 1 ดาบกวาด 1 จาก 5 แต้มตั้งต้น (เรียนแล้ว = ไม่ส่งซ้ำ) */
async function learnSweep(page) {
  const rank = () => page.eval('__upclass.hotbar.ranks()?.["warrior.skill1"]');
  await waitFor("รู้ระดับสกิล", async () => ((await rank()) != null ? true : undefined), 15_000);
  if (!((await rank()) > 0)) await page.eval('__upclass.growth().requestLearn({ "warrior.thrust": 1, "warrior.skill1": 1 })');
  await waitFor("เรียนดาบกวาด", async () => ((await rank()) > 0 ? true : undefined), 15_000);
}

async function stepSkills(page) {
  const NAME = "ผังสกิล V47 แบบ B (G4.6): ปุ่มสกิลในเมนูเปิดผัง → คลิกดาบกวาด วางแต้มและยืนยัน → เซิร์ฟเวอร์ลง 1 แต้ม ระดับ +1 ป้ายแต้มบนปุ่มสกิลลดตาม (G15.25) · รีโหลดแล้วระดับยังอยู่";
  if (ART === "0") return skip("4k", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มี HUD V34");
  const SWEEP = "warrior.skill1";
  let stage = "เรียนดาบกวาดก่อน (G5.92)";
  try {
    await learnSweep(page);
    stage = "เปิด";
    const r0 = await openSkills(page, "ผังขึ้น");
    const f = r0.frame;
    const vp = await page.eval("({ w: innerWidth, h: innerHeight })");
    // ช่องลัด 1–8 คือที่วางสกิล ต้องไม่ถูกหน้าต่างทับ (กล่อง Shift / คลิก เหนือช่องไม่ใช่ที่วาง)
    const slotTops = ((await hudRead(page, "slots()")) ?? []).filter((s) => s.kind === "slot" && s.box).map((s) => s.box.y);
    const hotbar = slotTops.length === 8 ? { slotTop: Math.min(...slotTops) } : undefined;
    const inside = (b) => !!b && b.x >= f.x - 1 && b.x + b.w <= f.x + f.w + 1 && b.y >= f.y - 1 && b.y + b.h <= f.y + f.h + 1;
    const sweep0 = r0.nodes.find((n) => n.id === SWEEP);
    const byId = new Map(r0.nodes.map((n) => [n.id, n]));
    const prerequisites = SKILL_TABLE.filter((s) => s.needs);
    const look = {
      onScreen: f.x >= 0 && f.y >= 0 && f.x + f.w <= vp.w && f.y + f.h <= vp.h,
      nodes: r0.nodes.every((n) => inside(n.box)) && inside(r0.detail.button.box),
      hotbarFree: !!hotbar && f.y + f.h <= hotbar.slotTop,
      grey: r0.nodes.filter((n) => n.state === "not-in-game").length === NOT_IN_GAME,
      sweep: sweep0?.state === "learned",
      tree: SKILL_TABLE.every((s) => {
        const node = byId.get(s.id);
        const met = !s.needs || byId.get(s.needs.skillId)?.rank >= s.needs.rank;
        return node?.state === (!s.inGame ? "not-in-game" : node.rank > 0 ? "learned" : met ? "ready" : "locked");
      }),
      links: r0.links.length === prerequisites.length && prerequisites.every(({ id, needs }) =>
        r0.links.some((l) => l.link === needs.skillId + ">" + id && l.text === "Lv. " + needs.rank &&
          l.met === (byId.get(needs.skillId)?.rank >= needs.rank))),
    };
    const left0 = pointsOf(r0);
    const rank0 = sweep0?.rank ?? NaN;
    if (!(left0 > 0)) throw new Error(`ไม่มีแต้มสกิล ("${r0.points}") · ตัวใหม่ต้องได้ 5 แต้มตอนได้อาชีพ (G5.92)`);
    // (G15.25 ทีม G) ป้ายบนปุ่มสกิล = แต้มในผัง
    const skillBadge0 = (await badgesOf(page))?.skill;
    look.badge = skillBadge0?.text === badgeText(left0) && skillBadge0?.shown === true;

    stage = "ลากดาบกวาด (G4.19)";
    const dragTop = await dragGhostTop(page, center(sweep0.box), { x: Math.round(f.x + f.w / 2), y: Math.round(f.y + f.h / 2) }, f);

    stage = "คลิกดาบกวาด";
    const nc = center(sweep0.box);
    await page.click(nc.x, nc.y);
    const r1 = await skillsWait(page, "เลือกดาบกวาด", (r) => r.selected === SWEEP && !r.detail.button.disabled, 3_000);
    await page.shot("04k-skills");

    stage = "กดอัป";
    const before = await sentByType(page);
    const bc = center(r1.detail.button.box);
    await page.click(bc.x, bc.y);
    const draft = await skillsWait(page, "วางแต้ม", (r) => r.plan[SWEEP] === rank0 + 1 && !r.confirm.disabled, 3000);
    if (sentDiff(before, await sentByType(page)).some((s) => s.startsWith("learnSkills"))) throw new Error("ส่งก่อนยืนยัน");
    const confirm = center(draft.confirm.box);
    await page.click(confirm.x, confirm.y);
    const r2 = await skillsWait(page, "ผลอัป", (r) => !r.pending && r.nodes.find((n) => n.id === SWEEP)?.rank === rank0 + 1, 8_000);
    const sent = sentDiff(before, await sentByType(page));
    const last = (await page.eval("(__upclass.growth?.().log ?? []).map((x) => ({ ...x }))").catch(() => [])).filter((x) => x.kind === "skills").at(-1);
    const learned = {
      left: pointsOf(r2) === left0 - 1,
      lv: r2.detail.lv === `Lv. ${rank0 + 1} / 10`,
      server: last?.ok === true && last.spent === 1 && !last.duplicate,
      once: sent.length === 1 && sent[0] === "learnSkills +1",
    };
    // ป้ายลดทันทีที่เซิร์ฟเวอร์ยืนยัน (เหลือ 0 = ป้ายหาย)
    const skillBadge1 = await waitFor("ป้ายแต้มสกิลลด", async () => {
      const x = (await badgesOf(page))?.skill;
      return x && x.text === badgeText(left0 - 1) && x.shown === left0 - 1 > 0 ? x : undefined;
    }, 3_000).catch(() => badgesOf(page).then((x) => x?.skill));
    learned.badge = skillBadge1?.text === badgeText(left0 - 1) && skillBadge1?.shown === left0 - 1 > 0;
    await page.shot("04k-learned");
    await page.key("Escape");
    const closed = await skillsWait(page, "Esc ปิด", (r) => !r.open, 2_000).then(() => true, () => false);

    stage = "รีโหลด";
    const url = await page.eval("location.href");
    const t = Date.now();
    await page.send("Page.navigate", { url });
    await sleep(500);
    await waitBoot(page, "ข (รีโหลด 4k)", t);
    await waitArrival(page, "ข (รีโหลด 4k)", t);
    await waitFor("ข กลับเข้าเกมหลังรีโหลด", async () => {
      const x = await page.view();
      return x?.status === "connected" && me(x) ? x : undefined;
    }, 25_000);
    await sleep(800);
    const r3 = await openSkills(page, "ผังหลังรีโหลด");
    const kept = { rank: r3.nodes.find((n) => n.id === SWEEP)?.rank === rank0 + 1, left: pointsOf(r3) === left0 - 1 };
    await page.shot("04k-after-reload");
    await page.key("Escape");

    const pass = Object.values(look).every(Boolean) && dragTop.ok && Object.values(learned).every(Boolean) && closed && Object.values(kept).every(Boolean);
    record(
      "4k",
      NAME,
      pass,
      `ลากดาบกวาดเหนือหน้าต่างสกิล (G4.19) ${dragTop.ok ? "ภาพที่ลากอยู่บนสุด" : "**ภาพที่ลากถูกทับหรือไม่มี**"} ${JSON.stringify(dragTop)} · ก่อน ดาบกวาด Lv ${rank0} "${r0.points}" · หน้าตา ${JSON.stringify(look)} (หน้าต่าง ${JSON.stringify(f)} ช่องลัด 1–8 ${JSON.stringify(hotbar)}) · อัป ${JSON.stringify(learned)} ส่ง ${sent.join(", ") || "ไม่มี"} ผล ${JSON.stringify(last)} · Esc ปิด ${closed} · หลังรีโหลด ${JSON.stringify(kept)} "${r3.points}"`,
    );
  } catch (err) {
    await page.shot("04k-fail");
    const st = await skillsRead(page);
    record("4k", NAME, false, `ช่วง "${stage}" · ${err.message} · ผัง ${st?.open} "${st?.points}" รอ ${st?.pending} เลือก ${st?.selected} ปุ่ม ${JSON.stringify(st?.detail?.button)} สถานะ "${st?.detail?.status}"`);
    await page.key("Escape").catch(() => undefined);
  }
}

// ---------- อุปกรณ์ขั้น B (Session B 14 ธ.ค.): 8q ----------
const equippedOf = (page) => page.eval("__upclass.equipped().map((e) => ({ ...e }))").catch(() => []);

/** (V97) ภาพของช่องสวมใส่: image = ชื่อไฟล์ empty-* ที่เป็นพื้นหลัง ("" = ไม่มี) · frame = กรอบ D2 ที่แสดงจริง ("" = ไม่มี) */
function slotArtOf(r, id) {
  const e = r?.character?.equip?.find((x) => x.id === id);
  const image = e?.image ? (/empty-[a-z0-9-]+\.png/.exec(e.image)?.[0] ?? "?") : "";
  return { image, frame: /slot-(item|selected|empty)\.png/.exec(e?.frame ?? "")?.[1] ?? "" };
}

function slotArtOk(worn, off) {
  const framed = (a) => a.image === "" && (a.frame === "item" || a.frame === "selected");
  return framed(worn.right) && framed(worn.body) && worn.head.image === "empty-head.png" && worn.head.frame === "" &&
    off.right.image === "empty-right-hand.png" && off.right.frame === "" && framed(off.body);
}

async function stepEquip(page) {
  const NAME = "(อุปกรณ์ขั้น B) ช่างตีเหล็ก (เมาส์จริง): ซื้อดาบ+เสื้อฝึกหัดตะกร้าเดียว → เมนูเปิดกระเป๋า V88 → คลิกของ กด สวมใส่ → ไอคอนในช่องมือขวา/ลำตัว ช่องกระเป๋าว่างลง · ขายของที่สวมไม่ได้ (ร้านไม่ลิสต์ ส่งตรงได้ not-enough) · คลิกช่องที่มีของ กด ถอด → ของกลับกระเป๋า · ช่องที่สวมไม่มีภาพช่องว่าง V97 ได้กรอบ D2 · ถอดแล้วกลับเป็นภาพ empty-*";
  const smith = npcsOnMap("town-01").find((n) => n.id === "smith");
  const SWORD = "weapon.training-sword";
  const SHIRT = "top.training-shirt";
  const pSword = buyPriceOf("smith", SWORD);
  const pShirt = buyPriceOf("smith", SHIRT);
  if (!smith || pSword === undefined || pShirt === undefined) return skip("8q", NAME, "สาขานี้ยังไม่มีช่างตีเหล็ก");
  if (ART === "0") return skip("8q", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างร้าน");
  const stackOf = (r, type) => r.slots.find((x) => x.itemTypeId === type);
  try {
    const start = await bagOf(page);
    const need = pSword + pShirt;
    if (start.coins < need) throw new Error(`ต้องมีเงินอย่างน้อย ${need} (มี ${start.coins}) · รันเซิร์ฟเวอร์ทดสอบเพิ่ม --give ${ITEM.coin}:100`);
    const reached = await walkTo(page, "town-01", snap("town-01", { x: smith.x, y: smith.y + 80 }), 24, 60_000);
    // (G18.9) เดินไม่ถึงแล้วกด E ไปก็ไม่มีร้านให้เปิด: บอกสาเหตุการเดินแทน "รอร้านเปิดเกินเวลา"
    if (!reached) throw new Error(`เดินไปหน้า smith ไม่ถึง · ${walkText(lastWalk)}`);
    await sleep(300);
    const sent0 = await sentByType(page);
    await page.key("KeyE");
    await waitFor("ร้านช่างตีเหล็กเปิด", async () => ((await d2(page))?.shopOpen ? true : undefined), 8_000);
    const t = (await d2(page)).tabs.buy;
    await page.click(center(t.box).x, center(t.box).y);
    await waitFor("แท็บซื้อมีดาบและเสื้อ", async () => {
      const x = await d2(page);
      return x?.tab === "buy" && [SWORD, SHIRT].every((k) => x.cards.some((c) => c.key === k)) ? x : undefined;
    }, 3_000);
    for (const key of [SWORD, SHIRT]) {
      const card = (await d2(page)).cards.find((c) => c.key === key);
      await page.click(center(card.box).x, center(card.box).y);
    }
    const two = await waitFor("ตะกร้า 2 บรรทัด", async () => {
      const x = await d2(page);
      return x?.cart.length === 2 && x.cart.every((l) => l.qty === 1) ? x : undefined;
    }, 3_000);
    const log0 = (await potionLog(page, "buyLog")).length;
    const c = center(two.confirm.box);
    await page.click(c.x, c.y);
    await page.click(c.x, c.y);
    const bought = await waitFor("ผลซื้อทั้งตะกร้า", async () => (await potionLog(page, "buyLog"))[log0], 8_000);
    await sleep(400);
    const afterBuy = await bagOf(page);
    await page.key("Escape");
    await sleep(300);
    if ((await d2(page))?.open) await page.key("Escape");
    await sleep(250);

    // เปิดกระเป๋า V88 จากเมนู · คลิกดาบ → กล่องรายละเอียดมีปุ่มสวมใส่
    const btn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
    await page.click(center(btn.box).x, center(btn.box).y);
    let bag = await v88Wait(page, "กระเป๋า V88 มีดาบและเสื้อ", (r) => r.open && !!stackOf(r, SWORD) && !!stackOf(r, SHIRT), 5_000);
    // (G15.26 ทีม G) ปุ่มกระเป๋าเปิดแค่กระเป๋า · ช่องที่สวมอยู่ในหน้าตัวละครจากรูปโปรไฟล์
    await openCharacter(page, "หน้าตัวละครคู่กระเป๋า");
    bag = await v88(page);
    const slotsBefore = bag.slots.length;
    const wear = async (type, slotId) => {
      const from = stackOf(bag, type);
      await page.click(center(from.box).x, center(from.box).y);
      const pop = await v88Wait(page, `กล่องรายละเอียด ${type}`, (r) => r.popup.open && r.popup.equip.shown, 3_000);
      const info = { text: pop.popup.equip.text, disabled: pop.popup.equip.disabled, note: pop.popup.equip.note, from: pop.popup.equip.from };
      const b = center(pop.popup.equip.box);
      await page.click(b.x, b.y);
      bag = await v88Wait(page, `${slotId} มีของ`, (r) => r.character.equip.find((e) => e.id === slotId)?.itemTypeId === type && !stackOf(r, type), 5_000);
      return info;
    };
    const swordPop = await wear(SWORD, "right-hand");
    const shirtPop = await wear(SHIRT, "body");
    await sleep(300);
    bag = await v88(page);
    const eq = (id) => bag.character.equip.find((e) => e.id === id);
    const worn = await equippedOf(page);
    const icons = ["right-hand", "body"].map((id) => ({ id, src: eq(id)?.iconSrc ?? "", loaded: eq(id)?.iconLoaded }));
    // V97: ช่องที่สวมของไม่มีภาพช่องว่าง empty-* และได้กรอบ D2 slot-item/slot-selected · ช่องที่ยังว่าง (หัว) ยังเป็นภาพ empty-* ไม่มีกรอบ
    const wornArt = { right: slotArtOf(bag, "right-hand"), body: slotArtOf(bag, "body"), head: slotArtOf(bag, "head") };
    await page.shot("08q-equipped");

    // ขายของที่สวมไม่ได้: ส่งตรงต้อง not-enough · ร้าน (ช่างตีเหล็ก) ไม่ลิสต์ของที่สวมในแท็บขาย
    const sell0 = ((await page.town("sellLog")) ?? []).length;
    await page.eval(`__upclass.link.sendSell({ requestId: "e2e-sell-equipped-${RUN}", npcId: "smith", itemTypeId: ${JSON.stringify(SWORD)}, qty: 1 })`);
    const sellRes = await waitFor("ผลขายของที่สวม", async () => ((await page.town("sellLog")) ?? [])[sell0], 8_000);
    await page.key("KeyE");
    const shop2 = await waitFor("ร้านเปิดอีกครั้ง", async () => {
      const x = await d2(page);
      return x?.shopOpen ? x : undefined;
    }, 8_000);
    const listed = shop2.bag.filter((x) => x.itemTypeId === SWORD || x.itemTypeId === SHIRT).length;
    await page.key("Escape");
    await sleep(300);
    if ((await d2(page))?.shopOpen) await page.key("Escape");
    await sleep(250);

    // ถอด: กระเป๋า V88 เปิดอยู่หรือไม่ก็เปิดใหม่ → คลิกช่องมือขวา → ปุ่มถอด
    bag = await v88(page);
    if (!bag?.open) {
      const b2 = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
      await page.click(center(b2.box).x, center(b2.box).y);
      bag = await v88Wait(page, "กระเป๋า V88 เปิดอีกครั้ง", (r) => r.open, 5_000);
    }
    bag = await openCharacter(page, "หน้าตัวละครเปิดอีกครั้ง");
    const slot = bag.character.equip.find((e) => e.id === "right-hand");
    await page.click(center(slot.box).x, center(slot.box).y);
    const popOff = await v88Wait(page, "กล่องรายละเอียดของที่สวม", (r) => r.popup.open && r.popup.equippedSlot === "right-hand" && r.popup.equip.shown, 3_000);
    const offInfo = { text: popOff.popup.equip.text, note: popOff.popup.equip.note, disabled: popOff.popup.equip.disabled };
    const ob = center(popOff.popup.equip.box);
    await page.click(ob.x, ob.y);
    bag = await v88Wait(page, "ดาบกลับกระเป๋า มือขวาว่าง", (r) => !!stackOf(r, SWORD) && !r.character.equip.find((e) => e.id === "right-hand")?.itemTypeId, 5_000);
    await sleep(300);
    const wornAfter = await equippedOf(page);
    const bagAfter = await bagOf(page);
    const offArt = { right: slotArtOf(bag, "right-hand"), body: slotArtOf(bag, "body") };
    const diff = sentDiff(sent0, await sentByType(page));
    await page.shot("08q-take-off");
    await page.key("Escape");
    await sleep(200);
    if ((await v88(page))?.open) await page.key("Escape");

    const pass =
      reached && two.cart.length === 2 && bought.ok && bought.lines === 2 && bought.coinsSpent === need && afterBuy.coins === start.coins - need &&
      swordPop.text === "สวมใส่" && !swordPop.disabled && shirtPop.text === "สวมใส่" && !shirtPop.disabled &&
      worn.length === 2 && worn.some((e) => e.slot === "right-hand" && e.itemTypeId === SWORD) && worn.some((e) => e.slot === "body" && e.itemTypeId === SHIRT) &&
      icons.every((i) => i.src.includes("art/bron/training-") && i.loaded === true) &&
      slotArtOk(wornArt, offArt) &&
      sellRes.ok === false && sellRes.reason === "not-enough" && listed === 0 &&
      offInfo.text === "ถอด" && !offInfo.disabled &&
      wornAfter.length === 1 && wornAfter[0].slot === "body" && bagAfter.items === afterBuy.items - 1 && !!stackOf(bag, SWORD) &&
      diff.some((d) => d.startsWith("buyCart +1")) && diff.some((d) => d.startsWith("equip +2")) && diff.some((d) => d.startsWith("unequip +1"));
    record(
      "8q",
      NAME,
      pass,
      `เดินถึง ${reached} · ซื้อตะกร้า ${JSON.stringify(bought)} เงิน ${start.coins} → ${afterBuy.coins} (ราคา ${pSword}+${pShirt}) · ช่องกระเป๋าก่อนสวม ${slotsBefore} · ปุ่ม ดาบ ${JSON.stringify(swordPop)} เสื้อ ${JSON.stringify(shirtPop)} · เซิร์ฟเวอร์ยืนยันสวม ${JSON.stringify(worn.map((e) => `${e.slot}:${e.itemTypeId}`))} · ไอคอนช่อง ${JSON.stringify(icons)} · ภาพช่อง V97 สวม ${JSON.stringify(wornArt)} ถอด ${JSON.stringify(offArt)} · ขายของที่สวมตรง ๆ ${JSON.stringify({ ok: sellRes.ok, reason: sellRes.reason })} ร้านลิสต์ของที่สวม ${listed} · ปุ่มถอด ${JSON.stringify(offInfo)} → ยังสวม ${JSON.stringify(wornAfter.map((e) => e.slot))} ของในกระเป๋า ${afterBuy.items} → ${bagAfter.items} · ส่งออกทั้งข้อ ${diff.join(", ")}`,
    );
  } catch (err) {
    await page.shot("08q-fail");
    record("8q", NAME, false, err.message);
  }
}

/** (รอบ 2) ช่องลัดตามปุ่ม ("1"–"8" · เฟส 2 ลูกทีม ง: Q ไม่ใช่ช่องแล้ว ใช้สกิลช่อง 1) จาก HUD */
const hotSlot = async (page, key) => ((await hudRead(page, "slots()")) ?? []).find((s) => s.key === key);

/** (รอบ 2) เปิดกระเป๋า V88 จากเมนู ลากยาชนิดนี้ไปวางที่ช่อง key ด้วยเมาส์จริง (กระเป๋าเปิดค้างไว้) */
async function dragPotionToSlot(page, itemTypeId, key) {
  let bag = await v88(page);
  if (!bag?.open) {
    const btn = ((await hudRead(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
    await page.click(center(btn.box).x, center(btn.box).y);
    bag = await v88Wait(page, "กระเป๋า V88 เปิด", (r) => r.open && r.slots.length > 0, 5_000);
  }
  const from = bag.slots.find((s) => s.itemTypeId === itemTypeId && s.visible);
  if (!from) throw new Error(`ไม่เห็น ${itemTypeId} ในกระเป๋า V88 ${JSON.stringify(bag.slots.map((s) => s.itemTypeId))}`);
  const to = await hotSlot(page, key);
  await page.drag(center(from.box), center(to.box), 12);
  await sleep(200);
}

async function stepUsePotion(page) {
  const NAME = "(รอบ 2) ใช้ยาในทุ่งจากช่องลัดที่ลากวาง: ลากยาเล็กจากกระเป๋าไปช่อง 3 ยากลางไปช่อง 4 (ไอคอน จำนวน จำในเครื่อง) · ลากไปช่อง 1 (ดาบกวาด) ไม่รับ · HP เต็มกด 3 ไม่ส่ง · ให้สไลม์ตีจน HP ลด · กด 3 (ปุ่มจริง) ฟื้นไม่เกิน HP สูงสุด ยา −1 จำนวนบนช่องลด เงาคูลดาวน์ขึ้นทั้งช่อง 3 และ 4 · กด 4 ทันทีไม่ส่ง (คูลดาวน์ร่วม) · ส่งรหัสเดิมซ้ำไม่หักซ้ำ · ลากช่อง 4 ออก ช่องว่าง";
  if (ART === "0") return skip("7p", NAME, "ข้ามพร้อมข้อ 8p");
  const heal = CONSUMABLES[POTION]?.heal;
  const self = () => page.eval(`(() => { const p = __upclass.link.state.players.get(__upclass.link.sessionId); return p ? { hp: p.hp, maxHp: p.maxHp, x: p.x, y: p.y } : undefined; })()`);
  // (เฟส 2 ลูกทีม ง) ที่เก็บใหม่ upclass.hotbar เก็บทั้งยาและสกิล { ช่อง: { kind, id } } · อ่านเป็น { ช่อง: รหัสยา } + skill ของช่อง 1 ไว้เทียบ
  const saved = () => page.eval(`(() => { try { const o = JSON.parse(localStorage.getItem("upclass.hotbar") ?? "{}"); const out = {}; for (const [k, e] of Object.entries(o)) out[k] = e.kind === "item" ? e.id : "skill:" + e.id; return out; } catch { return null; } })()`);
  try {
    const p0 = await potionsOf(page);
    const m0 = await potionsOf(page, POTION_M);
    if (p0 < 1 || m0 < 1) throw new Error(`ยาเล็ก ${p0} กลาง ${m0} (ข้อ 8p ต้องผ่านก่อน)`);
    // ลากจากกระเป๋าไปช่อง 3 และ 4 · ลากยาไปช่อง 1 (มีดาบกวาด · ช่องที่มีสกิลไม่รับยา · G2.12 ยาวางช่องว่างได้ทุกช่อง) ไม่รับ
    // (G5.92) แถบลัดไม่วางดาบกวาดให้แล้ว: เรียนและวางช่อง 1 เองก่อน
    await learnSweep(page);
    await page.eval('__upclass.hotbar.place("1", "warrior.skill1")');
    await dragPotionToSlot(page, POTION, "3");
    await dragPotionToSlot(page, POTION_M, "4");
    const qBefore = await hotSlot(page, "1");
    await dragPotionToSlot(page, POTION_M, "1");
    const qAfter = await hotSlot(page, "1");
    const slot3 = await waitFor("ช่อง 3 มียาเล็ก", async () => {
      const s = await hotSlot(page, "3");
      return s?.item?.itemTypeId === POTION ? s : undefined;
    }, 3_000);
    const slot4 = (await hotSlot(page, "4"))?.item;
    const store0 = await saved();
    await page.key("Escape");
    await sleep(250);
    if ((await v88(page))?.open) await page.key("Escape");
    await page.shot("07p-slots");

    const sent0 = await sentByType(page);
    await page.key("Digit3");
    await sleep(250);
    const full = (await potionLog(page, "useLog")).at(-1);
    const fullDiff = sentDiff(sent0, await sentByType(page));
    // เดินไปหาสไลม์ตัวที่ใกล้สุด หยุดเมื่อโดนตี
    const hurt = async () => {
      const s = await self();
      return s && s.hp > 0 && s.hp < s.maxHp ? s : undefined;
    };
    const slimes = await page.eval(`[...__upclass.link.state.monsters.values()].filter((m) => m.mode !== "dead" && m.hp > 0).map((m) => ({ x: m.x, y: m.y }))`);
    const at = await self();
    const target = slimes.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
    if (!target) throw new Error("ไม่มีสไลม์ในทุ่ง");
    await walkTo(page, "meadow-01", snap("meadow-01", target), 60, 60_000, hurt);
    // สไลม์ไม่ไล่เอง (aggroRadius 0): คลิกตี 1 ครั้งด้วยเมาส์จริงให้มันหันมาสู้ แล้วยืนรอให้มันตีกลับ (ไม่ตีต่อ กันสไลม์ตายก่อน)
    let before;
    const until = Date.now() + 40_000;
    while (!(before = await hurt()) && Date.now() < until) {
      const v = await page.view();
      const s = me(v);
      const m = (v?.monsters ?? []).filter((x) => x.screen && x.hp > 0).sort((p, q) => Math.hypot(p.drawn.x - s.drawn.x, p.drawn.y - s.drawn.y) - Math.hypot(q.drawn.x - s.drawn.x, q.drawn.y - s.drawn.y))[0];
      if (m && Math.hypot(m.drawn.x - s.drawn.x, m.drawn.y - s.drawn.y) > 110) await walkTo(page, "meadow-01", snap("meadow-01", m.drawn), 60, 6_000, hurt);
      else if (m) await page.click(m.screen.x, m.screen.y - 12);
      await waitFor("สไลม์ตีกลับ", hurt, 3_000).catch(() => undefined);
    }
    if (!before) throw new Error(`รอ "โดนสไลม์ตีจน HP ลด" เกิน 40 วินาที · ตัวเรา ${JSON.stringify(await self())}`);
    const log0 = (await potionLog(page, "useLog")).length;
    const sent1 = await sentByType(page);
    await page.key("Digit3");
    const r = await waitFor("ผลใช้ยา", async () => (await potionLog(page, "useLog")).slice(log0).find((e) => e.requestId && !e.blocked), 8_000)
      .catch(async () => {
        throw new Error(`ไม่ได้ผลใช้ยาใน 8 วินาที · useLog หลังกด ${JSON.stringify((await potionLog(page, "useLog")).slice(log0))} · ส่งออก ${sentDiff(sent1, await sentByType(page)).join(", ") || "ไม่มี"} · ตัวเรา ${JSON.stringify(await self())} · ยา ${await potionsOf(page)}`);
      });
    // หลังใช้: ช่อง 3 จำนวนลด · เงาคูลดาวน์ขึ้นทั้งช่อง 3 และ 4 (ร่วมกัน) · กด 4 ทันที (ยากลาง) ไม่ส่ง
    const usedAt = Date.now();
    // (แชมป์ 16 ธ.ค.) ผลใช้ยามาก่อนกระเป๋าที่ซิงก์ตามมาในแพตช์ถัดไป (มอน 24 ตัวทำให้ช้าขึ้นเล็กน้อย) · รอจำนวนบนช่อง 3 ลดไม่เกิน 1.5 วินาที ยังอยู่ในคูลดาวน์ 3 วินาที
    await waitFor("ช่อง 3 จำนวนลดหลังใช้ยา", async () => ((await hotSlot(page, "3"))?.item?.count === p0 - 1 ? true : undefined), 1_500).catch(() => {});
    const cd3 = await hotSlot(page, "3");
    const cd4 = await hotSlot(page, "4");
    // (G18.9) กด 4 ก่อนถ่ายภาพ: เครื่องหนักถ่ายภาพนานหลายวินาที คูลดาวน์ 3 วินาทีหมดก่อนกด ยากลางเลยถูกใช้จริง
    const pressLateMs = Date.now() - usedAt;
    await page.key("Digit4");
    await sleep(200);
    const again = (await potionLog(page, "useLog")).at(-1);
    await page.shot("07p-healed");
    const useSent = sentDiff(sent1, await sentByType(page));
    await sleep(300);
    const p1 = await potionsOf(page);
    // ส่งรหัสเดิมตรงถึงเซิร์ฟเวอร์ 2 ครั้ง: ได้ผลเดิม ไม่หักยาซ้ำ
    for (let i = 0; i < 2; i++) await page.eval(`__upclass.link.sendUseItem({ requestId: ${JSON.stringify(r.requestId)}, itemTypeId: ${JSON.stringify(POTION)} })`);
    const sameId = async () => (await potionLog(page, "useLog")).filter((e) => e.requestId === r.requestId);
    await waitFor("ผลรหัสเดิม 2 ครั้ง", async () => ((await sameId()).length >= 3 ? true : undefined), 8_000);
    await sleep(300);
    const p2 = await potionsOf(page);
    const same = await sameId();
    // ลากช่อง 4 ออกไปกลางจอ: ช่องว่าง และไม่จำแล้ว
    const s4 = await hotSlot(page, "4");
    const vp = await page.eval("({ w: innerWidth, h: innerHeight })");
    await page.drag(center(s4.box), { x: vp.w / 2, y: vp.h / 3 }, 12);
    await sleep(250);
    const cleared = (await hotSlot(page, "4"))?.item;
    const store1 = await saved();
    const pass =
      slot3.item.count === p0 && slot4?.itemTypeId === POTION_M && slot4.count === m0 &&
      store0?.["3"] === POTION && store0?.["4"] === POTION_M && JSON.stringify(qAfter) === JSON.stringify(qBefore) && qAfter?.skill?.skillId === "warrior.skill1" && store0?.["1"] === "skill:warrior.skill1" &&
      full?.blocked === "full-hp" && fullDiff.length === 0 &&
      r.ok && r.itemTypeId === POTION && r.healed > 0 && r.healed <= heal && r.healed <= before.maxHp - before.hp + 1 && r.hpAfter <= before.maxHp &&
      cd3?.item?.count === p0 - 1 && cd3?.item?.cooldown?.active && cd4?.item?.cooldown?.active &&
      ["cooldown", "full-hp"].includes(again?.blocked) && again?.itemTypeId === POTION_M && useSent.join(",") === "useItem +1" &&
      p1 === p0 - 1 && p2 === p1 && same.filter((e) => !e.duplicate).length === 1 && same.every((e) => e.healed === r.healed) &&
      cleared === null && store1?.["3"] === POTION && !("4" in (store1 ?? {}));
    record(
      "7p",
      NAME,
      pass,
      `ลากวาง: ช่อง 3 ${JSON.stringify(slot3.item)} ช่อง 4 ${JSON.stringify(slot4)} · ช่อง 1 ก่อน/หลังลากยา ${JSON.stringify(qBefore?.skill?.skillId ?? null)}/${JSON.stringify(qAfter?.skill?.skillId ?? null)} · จำในเครื่อง ${JSON.stringify(store0)} · HP เต็มกด 3 ${JSON.stringify(full)} ส่งออก ${fullDiff.join(", ") || "ไม่มี"} · โดนตีแล้ว ${JSON.stringify(before)} · ใช้ยา ${JSON.stringify(r)} (ฟื้นสูงสุด ${heal}) · หลังใช้ ช่อง 3 ${JSON.stringify(cd3?.item)} ช่อง 4 ${JSON.stringify(cd4?.item)} · กด 4 ทันที (${pressLateMs} ms หลังได้ผลยา) ${JSON.stringify(again)} · ส่งออกช่วงใช้ ${useSent.join(", ")} · ยาเล็ก ${p0} → ${p1} → หลังส่งรหัสเดิม ${p2} · รหัสเดิม ${JSON.stringify(same.map((e) => ({ ok: e.ok, healed: e.healed, dup: e.duplicate })))} · ลากช่อง 4 ออก ${JSON.stringify(cleared)} จำ ${JSON.stringify(store1)}`,
    );
  } catch (err) {
    await page.shot("07p-fail");
    record("7p", NAME, false, err.message);
  }
}

// ---------- (G8.19 · แชมป์ 16 ธ.ค.) 8k คลังแบบ A กับเซิร์ฟเวอร์จริง สองหน้าต่าง ----------
// ข (เยลลี่ 28 กองจาก --give-for) คุยเจ้าหน้าที่คลัง → ฝากทั้งหมด: กล่องยืนยันขึ้น Esc ปิดแค่กล่อง · กดใหม่ ยืนยัน → ของย้ายครบ เงินไม่ย้าย
// → Shift+คลิกช่องคลัง ถอน 1 ชิ้น → Esc ปิด รีโหลดหน้า ข → เปิดคลังใหม่ ของเท่าเดิม (บันทึกที่เซิร์ฟเวอร์)
// → ก เปิดคลังของตัวเองพร้อมกัน ไม่เห็นของ ข · ข ถอนทั้งหมด ของกลับกระเป๋าครบ · ส่งแค่ storageDeposit/storageWithdraw
const STORAGE_CLERK = npcsOnMap("town-01").find((n) => n.storage);
const storageRead = (page) => page.eval("__upclass.storageWindow().read()").catch(() => undefined);
const storageNow = (page) =>
  page.eval(`(() => { const s = __upclass.storage().current; if (!s) return null; const j = s.stacks.filter((x) => x.itemTypeId === ${JSON.stringify(ITEM.slimeJelly)}); return { max: s.maxSlots, used: s.stacks.length, jelly: j.reduce((n, x) => n + x.qty, 0), items: s.stacks.reduce((n, x) => n + x.qty, 0) }; })()`).catch(() => null);
const rectOf = (page, sel) =>
  page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; })()`);
const STA = { depositAll: ".sta-bag .sta-actions .sta-gold", withdrawAll: ".sta-storage .sta-actions .sta-gold", yes: ".sta-confirm-card .sta-gold", firstStored: ".sta-storage .sta-grid [data-slot]" };

async function clickSel(page, sel, modifiers = 0) {
  const r = await waitFor(`ปุ่ม ${sel}`, () => rectOf(page, sel), 5_000);
  const c = center(r);
  await page.click(c.x, c.y, modifiers);
}

async function openClerk(page, who) {
  const reached = await walkTo(page, "town-01", snap("town-01", { x: STORAGE_CLERK.x, y: STORAGE_CLERK.y + 80 }), 24, 40_000);
  if (!reached) throw new Error(`${who} เดินไปหน้าเจ้าหน้าที่คลังไม่ถึง · ${walkText(lastWalk)}`);
  await sleep(300);
  await page.key("KeyE");
  await waitFor(`${who} หน้าต่างคลังเปิด`, async () => ((await storageRead(page))?.open && (await storageNow(page)) ? true : undefined), 8_000);
  await sleep(300);
}

async function bulkAll(page, sel, what, done) {
  await clickSel(page, sel);
  const asked = await waitFor(`${what}: กล่องยืนยัน`, async () => { const r = await storageRead(page); return r?.confirmOpen ? r : undefined; }, 3_000);
  await clickSel(page, STA.yes);
  await waitFor(`${what} เสร็จ`, async () => { const r = await storageRead(page); return r && !r.busy && !r.confirmOpen && (await done()) ? true : undefined; }, 60_000);
  await sleep(300);
  return asked.confirmText;
}

/** toTown(page): พาผู้เล่นที่อยู่ทุ่งกลับเมือง (ท้ายรอบ ก อาจค้างที่ทุ่งจากข้อ 7) */
async function stepStorage(b, a, toTown = async () => {}) {
  const NAME = "(G8.19) คลังแบบ A กับเซิร์ฟเวอร์จริง: ข ฝากทั้งหมด (Esc ปิดกล่องยืนยันก่อน) · Shift+คลิกถอน 1 · รีโหลดแล้วของอยู่ · ก เปิดคลังตัวเองพร้อมกันไม่เห็นของ ข · ข ถอนทั้งหมดกลับครบ";
  if (!STORAGE_CLERK) return skip("8k", NAME, "สาขานี้ยังไม่มีเจ้าหน้าที่คลัง");
  if (ART === "0") return skip("8k", NAME, "ตัววาดชั่วคราว (--art 0) ไม่มีหน้าต่างคลัง");
  let stage = "เปิดคลัง ข";
  try {
    if ((await b.view())?.mapId !== "town-01") throw new Error("ข ไม่ได้อยู่ในเมือง");
    await openClerk(b, "ข");
    const sent0 = await sentByType(b);
    const bag0 = await bagOf(b);
    const st0 = await storageNow(b);
    const win0 = await storageRead(b);
    if (bag0.items < 2) throw new Error(`ข ต้องมีของในกระเป๋าอย่างน้อย 2 กอง (มี ${bag0.items}) · รันเซิร์ฟเวอร์ทดสอบด้วย --give-for "เมืองข-=mat.slime-jelly:1..28,..."`);
    await b.shot("08k-open");

    stage = "Esc ปิดกล่องยืนยันก่อน";
    await clickSel(b, STA.depositAll);
    await waitFor("กล่องยืนยันฝาก", async () => ((await storageRead(b))?.confirmOpen ? true : undefined), 3_000);
    await b.key("Escape");
    await sleep(250);
    const afterEsc = await storageRead(b);
    const escOk = afterEsc?.open === true && afterEsc.confirmOpen === false && sentDiff(sent0, await sentByType(b)).length === 0;

    stage = "ฝากทั้งหมด";
    const depositText = await bulkAll(b, STA.depositAll, "ฝากทั้งหมด", async () => (await bagOf(b)).items === 0);
    const bag1 = await bagOf(b);
    const st1 = await storageNow(b);
    await b.shot("08k-deposited");
    const deposited = bag1.items === 0 && bag1.coins === bag0.coins && st1.jelly === st0.jelly + bag0.jelly && st1.used <= st1.max;

    stage = "Shift+คลิกถอน 1";
    await clickSel(b, STA.firstStored, 8);
    await waitFor("ถอน 1 ชิ้น", async () => ((await bagOf(b)).jelly === 1 ? true : undefined), 5_000);
    const st2 = await storageNow(b);
    const one = (await bagOf(b)).jelly === 1 && st2.jelly === st1.jelly - 1;

    stage = "Esc ปิดหน้าต่าง แล้วรีโหลด ข";
    await b.key("Escape");
    await sleep(250);
    const closed = !(await storageRead(b))?.open;
    const url = await b.eval("location.href");
    const t = Date.now();
    await b.send("Page.navigate", { url });
    await sleep(500);
    await waitBoot(b, "ข (รีโหลด 8k)", t);
    await waitArrival(b, "ข (รีโหลด 8k)", t);
    await waitFor("ข กลับเข้าเกมหลังรีโหลด", async () => { const x = await b.view(); return x?.status === "connected" && me(x) ? x : undefined; }, 25_000);
    await sleep(800);
    await openClerk(b, "ข หลังรีโหลด");
    const st3 = await storageNow(b);
    const kept = st3.jelly === st2.jelly && st3.used === st2.used && (await bagOf(b)).jelly === 1;
    await b.shot("08k-after-reload");

    stage = "ก เปิดคลังของตัวเองพร้อมกัน";
    let other = { skipped: "ก ไม่อยู่ในเมือง" };
    if ((await a.view())?.mapId !== "town-01") await toTown(a).catch(() => undefined);
    if ((await a.view())?.mapId === "town-01") {
      const aSt0 = await storageNow(a).catch(() => null);
      await openClerk(a, "ก");
      const aSt = await storageNow(a);
      other = { open: (await storageRead(a))?.open === true, jelly: aSt.jelly, bOpen: (await storageRead(b))?.open === true, before: aSt0 };
      await a.shot("08k-a-own-storage");
      await a.key("Escape");
      await sleep(250);
      other.closed = !(await storageRead(a))?.open;
    }
    const otherOk = other.skipped ? false : other.open && other.bOpen && other.jelly === 0 && other.closed;

    stage = "ข ถอนทั้งหมด";
    const withdrawText = await bulkAll(b, STA.withdrawAll, "ถอนทั้งหมด", async () => (await storageNow(b))?.items === st0.items);
    const bag4 = await bagOf(b);
    const st4 = await storageNow(b);
    await b.shot("08k-withdrawn");
    const back = bag4.jelly === bag0.jelly && bag4.coins === bag0.coins && st4.jelly === st0.jelly;
    await b.key("Escape");
    await sleep(250);
    const closed2 = !(await storageRead(b))?.open;
    const sentAll = sentDiff(sent0, await sentByType(b));
    // ข รีโหลดกลางทาง ตัวนับส่งออกเริ่มใหม่: ตรวจว่าไม่มีคำขอของระบบอื่นที่ย้ายของ ไม่นับจำนวน
    const foreign = sentAll.filter((d) => /^(sell|sellCart|buy|buyCart|buyback|equip|unequip|useItem|pickup|attack|lock) \+/.test(d));
    const onlyStorage = foreign.length === 0 && sentAll.some((d) => d.startsWith("storageWithdraw +"));

    const pass = escOk && deposited && one && closed && kept && otherOk && back && closed2 && onlyStorage && win0.open;
    record(
      "8k",
      NAME,
      pass,
      `กระเป๋าเริ่ม ${JSON.stringify(bag0)} คลังเริ่ม ${JSON.stringify(st0)} "${win0.slotsText}" · Esc ปิดกล่องก่อน ${escOk} · ฝากทั้งหมด "${depositText}" → กระเป๋า ${JSON.stringify(bag1)} คลัง ${JSON.stringify(st1)} ผ่าน ${deposited} · Shift+คลิก ${one} ${JSON.stringify(st2)} · Esc ปิด ${closed} · รีโหลดแล้ว ${JSON.stringify(st3)} อยู่ครบ ${kept} · ก ${JSON.stringify(other)} · ถอนทั้งหมด "${withdrawText}" → กระเป๋า ${JSON.stringify(bag4)} คลัง ${JSON.stringify(st4)} ครบ ${back} · Esc ปิด ${closed2} · ส่งออก (หลังรีโหลด) ${sentAll.join(", ") || "ไม่มี"}`,
    );
  } catch (err) {
    await b.shot("08k-fail");
    record("8k", NAME, false, `${stage}: ${err.message}`);
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome ในเครื่อง ใส่ --chrome <path> หรือ CHROME_PATH");
    return 2;
  }
  const clientUp = await fetch(CLIENT).then((r) => r.ok).catch(() => false);
  const serverUp = await portOpen(GAME_PORT);
  if (!clientUp || !serverUp) {
    console.error(`ต้องรันเซิร์ฟเวอร์ก่อน: หน้าเว็บ ${CLIENT} ${clientUp ? "พร้อม" : "ไม่ตอบ"} · เกม พอร์ต ${GAME_PORT} ${serverUp ? "พร้อม" : "ไม่ตอบ"}`);
    return 2;
  }
  log(`Chrome: ${chrome}`);
  log(`หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ขนาด ${W}×${H} · art=${ART}${COLLIDE ? " · debug=collide" : ""} · ผลอยู่ที่ ${OUT}`);

  const [portA, portB] = await debugPorts();
  log(`พอร์ต DevTools ของ Chrome: ก ${portA} · ข ${portB}`);
  const A = await launch("a", portA, chrome);
  const B = await launch("b", portB, chrome);
  const browsers = [A, B];
  let a = A.page;
  const b = B.page;
  try {
    const navAt = Date.now();
    await a.send("Page.navigate", { url: gameUrl("a", NAMES.a) });
    await b.send("Page.navigate", { url: gameUrl("b", NAMES.b) });

    const STEP0 = "ผู้เล่นใหม่เกิดในทุ่ง เดิน A* ไปประตูเมือง เข้าลานกิลด์ (ถึงตรงจุดมาถึง)";
    const STEP1 = NEW_PLAYER
      ? "เข้าเมือง 2 คนด้วยการเดินผ่านประตู (ไม่มี 4310) เห็นกัน ภารกิจ 0/1 ช่องโจมตีใช้ไม่ได้"
      : "เข้าเมือง 2 คน (ไม่มี ?map= เซิร์ฟเวอร์พาไป 4310) เห็นกัน ภารกิจ 0/1 ช่องโจมตีใช้ไม่ได้";
    // (รอบ 18) รอหน้าเว็บโหลดเสร็จก่อน (สูงสุด --boot-timeout 120 วินาที) แล้วค่อยนับเวลาเข้าห้องของข้อแรก
    // ไม่ผ่านตรงนี้ = หน้าโหลดไม่เสร็จ ไม่ใช่การเข้าห้องค้าง
    try {
      await Promise.all([waitBoot(a, "ก", navAt), waitBoot(b, "ข", navAt)]);
      // (G18.58 G18.59) ข้อ 1v 1l คลิกเมาส์จริงบน HUD: จอโหลดต้องหายก่อน
      await Promise.all([waitArrival(a, "ก", navAt), waitArrival(b, "ข", navAt)]);
    } catch (err) {
      await a.shot(`0${NEW_PLAYER ? 0 : 1}-boot-fail`);
      await b.shot(`0${NEW_PLAYER ? 0 : 1}-boot-fail`);
      record(NEW_PLAYER ? 0 : 1, NEW_PLAYER ? STEP0 : STEP1, false, `หน้าเว็บโหลดไม่เสร็จ: ${err.message}`);
      throw err;
    }

    // 0. ผู้เล่นใหม่: เกิดในทุ่ง เดินด้วย A* ไปประตูเมือง แล้วเดินเข้าลานกิลด์
    if (NEW_PLAYER) {
      try {
        const gate = MEADOW_GATE;
        const townArrive = TOWN_GATE.arrive;
        const inMap = (p, mapId) => async () => {
          const v = await p.view();
          return v?.status === "connected" && v.mapId === mapId && me(v) ? v : undefined;
        };
        const [va0, vb0] = await Promise.all([waitFor("ก เกิดในทุ่ง", inMap(a, "meadow-01"), 30_000), waitFor("ข เกิดในทุ่ง", inMap(b, "meadow-01"), 30_000)]);
        await sleep(800);
        const spawnA = round(me(va0));
        const spawnB = round(me(vb0));
        const r0 = [await redirects(a), await redirects(b)];
        const hud0 = await a.eval(HUD_JS);
        await a.shot("00a-meadow-spawn");
        await b.shot("00a-meadow-spawn");
        // เดินพร้อมกันไปหน้าประตู (ใต้วงประตู) คนละข้างเล็กน้อย
        const nearA = snap("meadow-01", { x: gate.x - 36, y: gate.y - gate.radius - 110 });
        const nearB = snap("meadow-01", { x: gate.x + 36, y: gate.y - gate.radius - 110 });
        const routeLen = Math.round(routeLength(findRoute(MAPS["meadow-01"].grid, spawnA, nearA) ?? []));
        const w0 = Date.now();
        const [okA, okB] = await Promise.all([walkTo(a, "meadow-01", nearA, 24, 60_000), walkTo(b, "meadow-01", nearB, 24, 60_000)]);
        const walkMs = Date.now() - w0;
        await sleep(300);
        await a.shot("00b-gate-front");
        await b.shot("00b-gate-front");
        // เดินเข้าวงประตูจนได้ตั๋ว (ตัวละ 1 คน ก ก่อน)
        const enter = async (p, tag) => {
          const before = (await p.town("transferLog"))?.length ?? 0;
          let shot;
          const ticket = async () => {
            if (((await p.town("transferLog"))?.length ?? 0) > before) {
              if (!shot) shot = await p.shot(`00c-transfer-screen`);
              return true;
            }
            return false;
          };
          await walkTo(p, "meadow-01", snap("meadow-01", { x: gate.x, y: gate.y - gate.radius + 10 }), 6, 15_000, ticket);
          if (!(await ticket())) {
            const held = new Set();
            await setKeys(p, held, { x: 0, y: -1 });
            await waitFor(`${tag} ได้ตั๋วเข้าประตูเมือง`, ticket, 4_000).catch(() => false);
            await setKeys(p, held, { x: 0, y: 0 });
          }
          const v = await waitFor(`${tag} ถึงลานกิลด์`, inMap(p, "town-01"), 20_000);
          await sleep(700);
          const at = me(v);
          const log1 = (await p.town("transferLog")) ?? [];
          const t = log1[log1.length - 1];
          await p.shot("00d-town-arrive");
          return { at: round(at), off: Math.round(dist(at, townArrive)), ms: t?.arrivedAt ? Math.round(t.arrivedAt - t.at) : undefined, link: t?.linkId, heldBlocked: t?.heldBlocked, shot: !!shot };
        };
        const ea = await enter(a, "ก");
        const eb = await enter(b, "ข");
        record(
          0,
          STEP0,
          r0[0].length === 0 && r0[1].length === 0 && hud0.hotbar && hud0.help.includes("ตี") && okA && okB && ea.link === "town-gate" && eb.link === "town-gate" && ea.off < 60 && eb.off < 60,
          `เกิดที่ ก ${JSON.stringify(spawnA)} ข ${JSON.stringify(spawnB)} (จุดเกิดผัง ${JSON.stringify({ x: MEADOW_01.spawn.x, y: MEADOW_01.spawn.y })}) · การพาไปห้องอื่น ก ${r0[0].length} ข ${r0[1].length} · ช่องโจมตีใช้ได้ในทุ่ง ${hud0.hotbar} · เดิน A* ถึงหน้าประตู ก ${okA} ข ${okB} ใน ${(walkMs / 1000).toFixed(1)} วินาที (ทาง ~${routeLen} px) · เข้าประตู ก ถึงเมืองที่ ${JSON.stringify(ea.at)} ห่างจุดมาถึง ${JSON.stringify(townArrive)} ${ea.off} px ตั๋ว ${ea.ms} ms ปุ่มค้างถูกกัน ${ea.heldBlocked} · ข ที่ ${JSON.stringify(eb.at)} ห่าง ${eb.off} px ตั๋ว ${eb.ms} ms ปุ่มค้างถูกกัน ${eb.heldBlocked} · ภาพจอเปลี่ยนแมพ ก ${ea.shot ? "เก็บได้" : "ไม่ทัน"}`,
        );
      } catch (err) {
        await a.shot("00-fail");
        await b.shot("00-fail");
        record(0, STEP0, false, err.message);
        throw err;
      }
    }

    // 1. เข้าเมือง เห็นกัน ภารกิจ 0/1
    try {
      const both = async () => {
        const [va, vb] = [await a.view(), await b.view()];
        const ok = va?.status === "connected" && vb?.status === "connected" && va.mapId === "town-01" && vb.mapId === "town-01" && me(va) && me(vb) && byName(va, NAMES.b).length === 1 && byName(vb, NAMES.a).length === 1;
        return ok ? { va, vb } : undefined;
      };
      const { va } = await waitFor("ทั้งสองเข้าเมืองและเห็นกัน", both, 30_000);
      const qa = await waitFor("ภารกิจของ ก", async () => (await a.town("quests"))?.[0], 10_000);
      const qb = await waitFor("ภารกิจของ ข", async () => (await b.town("quests"))?.[0], 10_000);
      const npcs = await a.town("npcs");
      await sleep(800); // ให้ภาพพื้นและ NPC โหลดเสร็จก่อนเก็บภาพ
      const ra = await redirects(a);
      const rb = await redirects(b);
      const hudA = await a.eval(HUD_JS);
      // คนประกอบฉาก v69 (manifest.actors 45 ตำแหน่ง) วาดเป็นฉาก · ตัววาดชั่วคราวไม่มีภาพ
      // ภาพคนประกอบฉากโหลดหลังเข้าแมพ (เครื่องช้า/แคชเย็นเกิน 800 ms ได้): รอได้ถึง 10 วินาทีก่อนตัดสิน
      let artA = await a.eval("globalThis.__upclassMapArt?.() ?? null");
      for (let i = 0; ART !== "0" && artA?.actors !== 45 && i < 40; i++) {
        await sleep(250);
        artA = await a.eval("globalThis.__upclassMapArt?.() ?? null");
      }
      // ผู้เล่นใหม่เดินเข้าประตูเอง ไม่มีการพาไปห้องอื่น · แบบเดิมเซิร์ฟเวอร์พาเข้าเมืองด้วย 4310 wrong-map
      const viaRedirect = NEW_PLAYER
        ? (log) => log.length === 0
        : (log) => log.length === 1 && log[0].reason === "wrong-map" && log[0].from === "field" && log[0].roomName === "town" && log[0].followed;
      await a.shot("01-enter");
      await b.shot("01-enter");
      record(
        1,
        STEP1,
        qa.progress === 0 && qa.goal === 1 && !qa.completed && qb.progress === 0 && npcs.length === npcsOnMap("town-01").length && npcs.length >= 4 && npcs.every((n) => n.drawn) && (ART === "0" || artA?.actors === 45) && viaRedirect(ra) && viaRedirect(rb) && !hudA.hotbar && hudA.help.includes("คุยกับ NPC") && !hudA.help.includes("ตี"),
        `การพาไปห้องอื่น ก ${JSON.stringify(ra)} · ข ${JSON.stringify(rb)} · ช่องโจมตีใช้ได้ ${hudA.hotbar} · คำแนะนำ "${hudA.help}" · ก อยู่ที่ ${JSON.stringify(round(me(va)))} (จุดเกิดผัง ${JSON.stringify({ x: TOWN_01.spawn.x, y: TOWN_01.spawn.y })}) · ก ${qa.title} ${qa.progress}/${qa.goal} · ข ${qb.progress}/${qb.goal} · NPC ${npcs.map((n) => n.id).join(", ")} · คนประกอบฉาก ${artA?.actors ?? "-"}/45`,
      );
    } catch (err) {
      await a.shot("01-enter-fail");
      await b.shot("01-enter-fail");
      const brief = async (p) => {
        const v = await p.view();
        // (รอบ 18) ข้อความ [link] ล่าสุด + การโหลดหน้าซ้ำ: บอกได้ว่าค้างตอนไหน (ยังไม่ส่งคำขอ / รอเซิร์ฟเวอร์ / หน้ารีโหลด)
        return JSON.stringify({ status: v?.status, mapId: v?.mapId, players: v?.players.map((x) => x.name), redirects: await redirects(p), link: p.linkLog.slice(-3), loads: p.navigations });
      };
      // ข้อผิดพลาดของหน้าเว็บ (ถ้ามี) ช่วยหาสาเหตุที่ฉากไม่เปลี่ยนเป็นเมือง
      const errs = (p) => JSON.stringify((p.errors ?? []).slice(-4));
      record(1, STEP1, false, `${err.message} (นับหลังหน้าโหลดเสร็จ) · ก ${await brief(a)} · ข ${await brief(b)} · ข้อผิดพลาดหน้าเว็บ ก ${errs(a)} ข ${errs(b)}`);
      throw err;
    }

    // 1h, 1l, 1b, 1s (r8): HUD V34 ครบและไม่ทับกัน · ปุ่มที่ยังไม่มีระบบไม่ส่งอะไร · กระเป๋า · ตั้งค่าขนาด HUD
    await stepHudLayout(a);
    // 1v (r10): กรอบมุมกล้องบนมินิแมป A ตรงกับกล้องจริงที่ 100% และ 150%
    await stepMiniFrame(a);
    await stepLocked(a);
    // 1b (r12): ตัวละคร + กระเป๋า V88 ของผู้เล่น ข (ของ 28 กอง + เงิน จาก --give-for)
    await stepBag(b, NAMES.b);
    await stepSettings(a);

    // 2. คุยกับเจ้าหน้าที่กิลด์
    const portrait = {};
    // (G8.21) จำนวนบรรทัดตามบทจริงของเจ้าหน้าที่ (ตั้งแต่ 23 ธ.ค. เหลือบรรทัดเดียว จึงไม่มีหน้าถัดไปให้ตรวจ)
    const clerkLines = NPC_BY_ID.get("guild-clerk").lines.length;
    const clerk = TOWN_01_SPOTS.clerk;
    const nearClerk = snap("town-01", { x: clerk.x - 85, y: clerk.y + 35 });
    try {
      const reached = await walkTo(a, "town-01", nearClerk, 10, 20_000);
      await sleep(300);
      const inRange = await a.town("inRange");
      await a.shot("02-near-clerk");
      const logBefore = (await a.town("interactLog")).length;
      await a.key("KeyE");
      const dlg = await waitFor("กล่องบทพูดเปิด", async () => {
        const d = await a.town("dialog");
        return d?.open ? d : undefined;
      }, 5_000);
      const q1 = await waitFor("ภารกิจเป็น 1/1", async () => {
        const q = (await a.town("quests"))?.[0];
        return q?.completed ? q : undefined;
      }, 5_000);
      // ภาพผู้พูดตัดจากแผ่นท่าพัก อาจมาหลังกล่องเปิด รอให้วาดก่อนถ่าย
      portrait.first = await waitFor("ภาพผู้พูด", async () => {
        const d = await a.town("dialog");
        return d?.speaker ? d : undefined;
      }, 5_000).catch(() => a.town("dialog"));
      await sleep(250);
      await a.shot("03-dialog");
      await a.shotClip("03-dialog-box", { x: Math.round(W / 2 - 340), y: H - 330, width: 680, height: 320 });
      const lines = [dlg.line];
      for (let i = 0; i < 4; i++) {
        await a.key("KeyE");
        await sleep(200);
        const d = await a.town("dialog");
        if (!d?.open || d.index === (portrait.lastPage?.index ?? 0)) break;
        portrait.lastPage = d;
        lines.push(d.line);
      }
      // (G10.70) E ไม่ปิดหน้าคุยแล้ว: ข้อความหมด = ปิดด้วย Esc
      await a.key("Escape");
      await sleep(200);
      const closed = !(await a.town("dialog"))?.open;
      // คุยซ้ำ: ส่งใหม่ได้ ภารกิจต้องไม่นับเกิน 1
      await a.key("KeyE");
      await waitFor("กล่องบทพูดเปิดรอบสอง", async () => (await a.town("dialog"))?.open, 5_000);
      await sleep(300);
      portrait.again = await a.town("dialog");
      await a.key("Escape");
      await sleep(300);
      const q2 = (await a.town("quests"))?.[0];
      const ilog = await a.town("interactLog");
      const okTalks = ilog.slice(logBefore).filter((e) => e.ok && e.npcId === "guild-clerk").length;
      const qb = (await b.town("quests"))?.[0];
      const pos = me(await a.view());
      record(
        2,
        "เดินไปคุยเจ้าหน้าที่ กด E ภารกิจเป็น 1/1",
        reached && inRange === "guild-clerk" && dlg.npcId === "guild-clerk" && lines.length === clerkLines && closed && q1.progress === 1 && q2.progress === 1 && q2.goal === 1 && okTalks === 2 && qb?.progress === 0,
        `เดินถึง ${reached} ที่ ${JSON.stringify(round(pos))} ห่างเจ้าหน้าที่ ${pos ? dist(pos, clerk).toFixed(0) : "?"} px (ระยะคุย ${TALK_RANGE}) · ปุ่ม E ขึ้นที่ ${inRange} · บทพูดจากเซิร์ฟเวอร์ ${lines.length} บรรทัด: ${lines.map((l) => `"${l}"`).join(" / ")} · E จนปิด ${closed} · ภารกิจ ${q1.progress}/${q1.goal} คุยซ้ำแล้วยัง ${q2.progress}/${q2.goal} (ได้คำตอบคุย ${okTalks} ครั้ง) · ข ยัง ${qb?.progress}/${qb?.goal}`,
      );
    } catch (err) {
      record(2, "เดินไปคุยเจ้าหน้าที่ กด E ภารกิจเป็น 1/1", false, err.message);
    }

    // 2v. ภาพผู้พูด (v72): คนในฉากที่ยืนตรงจุดเจ้าหน้าที่ ใช้ภาพและทิศของตัวนั้น · วาดครั้งเดียว ไม่วาดใหม่ระหว่างเปลี่ยนหน้าหรือคุยซ้ำ
    if (ART !== "0") {
      const want = TOWN_V69_ACTORS.find((x) => Math.hypot(x.x - clerk.x, x.y - clerk.y) <= 4);
      const key = want ? `guild-clerk|${want.sprite}|${want.flip ? 1 : 0}` : "?";
      const { first: f, lastPage: l, again: g } = portrait;
      record(
        "2v",
        "ภาพผู้พูด = คนในฉากตรงจุด NPC วาดครั้งเดียว",
        !!f && f.speaker === key && f.portraitInk > 15 && f.portraitPaints >= 1 && (clerkLines === 1 || l?.portraitPaints === f.portraitPaints) && g?.portraitPaints === f.portraitPaints && g?.speaker === key,
        `คนในฉากตรงจุด ${JSON.stringify(want)} · วาด "${f?.speaker}" (ต้องเป็น "${key}") · พิกเซลทึบ ${f?.portraitInk}% · วาด ${f?.portraitPaints} ครั้ง → หน้าสุดท้าย ${l?.portraitPaints} → คุยซ้ำ ${g?.portraitPaints} (${g?.speaker})`,
      );
    }

    // 3. คลิกยาม = ไม่มีอะไร · คลิกกระดานจากไกล = ไม่ส่ง
    try {
      const before = (await a.town("interactLog")).length;
      const sentBefore = (await a.view())?.hitCount;
      const guard = await a.town("screenOf", "gate-guard-east");
      if (guard) await a.click(guard.x, guard.y);
      await sleep(600);
      const afterGuard = (await a.town("interactLog")).length;
      const dlgGuard = await a.town("dialog");
      const boardAt = await a.town("screenOf", "quest-board");
      let farNotice = [];
      if (boardAt) {
        await a.click(boardAt.x, boardAt.y);
        await sleep(150);
        farNotice = await notices(a);
      }
      await sleep(500);
      const afterBoard = (await a.town("interactLog")).length;
      const boardOpen = (await a.town("board"))?.open;
      const view = await a.view();
      record(
        3,
        "คลิกยามไม่มีผล · คลิกกระดานจากไกลไม่ส่ง",
        before === afterGuard && afterGuard === afterBoard && !dlgGuard?.open && !boardOpen && view?.hitCount === sentBefore && (ART === "0" || farNotice.some((t) => t.includes("ไกล"))),
        `คลิกยามที่จอ ${JSON.stringify(round(guard))}: คำขอคุยเพิ่ม ${afterGuard - before} · คลิกกระดานที่จอ ${JSON.stringify(round(boardAt))} จากระยะ ${me(view) ? dist(me(view), TOWN_01_SPOTS.board).toFixed(0) : "?"} px: คำขอเพิ่ม ${afterBoard - afterGuard} · ข้อความบนจอ ${JSON.stringify(farNotice)} · ไม่มีการโจมตีในเมือง (hitCount ${view?.hitCount})`,
      );
    } catch (err) {
      record(3, "คลิกยามไม่มีผล · คลิกกระดานจากไกลไม่ส่ง", false, err.message);
    }

    // 4. กระดานภารกิจ: E เปิด Esc ปิด · คลิกเปิด Esc ปิด
    try {
      const board = TOWN_01_SPOTS.board;
      const front = snap("town-01", { x: board.x, y: board.y + 48 });
      const reached = await walkTo(a, "town-01", front, 10, 25_000);
      await sleep(300);
      const inRange = await a.town("inRange");
      await a.key("KeyE");
      const opened = await waitFor("แผงกระดานเปิด", async () => {
        const s = await a.town("board");
        return s?.open ? s : undefined;
      }, 5_000);
      await sleep(250);
      await a.shot("04-board");
      await a.shotClip("04-board-panel", { x: Math.round(W / 2 - 300), y: Math.round(H / 2 - 180), width: 600, height: 360 });
      await a.key("Escape");
      await sleep(300);
      const closedByEsc = !(await a.town("board"))?.open;
      const at = await a.town("screenOf", "quest-board");
      await a.click(at.x, at.y);
      const reopened = await waitFor("แผงกระดานเปิดด้วยคลิก", async () => (await a.town("board"))?.open, 5_000).catch(() => false);
      await a.key("Escape");
      await sleep(300);
      const closedAgain = !(await a.town("board"))?.open;
      record(
        4,
        "เปิด/ปิดกระดานภารกิจ",
        reached && inRange === "quest-board" && opened.rows.some((r) => r.includes("ก้าวแรกของนักผจญภัย")) && closedByEsc && reopened && closedAgain,
        `ยืนที่ ${JSON.stringify(round(me(await a.view())))} ปุ่ม E ขึ้นที่ ${inRange} · E เปิด: ${JSON.stringify(opened.rows)} · Esc ปิด ${closedByEsc} · คลิกเปิด ${!!reopened} · Esc ปิด ${closedAgain}`,
      );
    } catch (err) {
      record(4, "เปิด/ปิดกระดานภารกิจ", false, err.message);
    }

    // 4v. แตะตัวติดตามภารกิจ (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ · Esc ปิด
    if (ART !== "0") {
      try {
        await a.shotClip("04v-tracker-town", { x: W - 340, y: 0, width: 340, height: 460 });
        const before = (await a.town("interactLog")).length;
        const tr = await a.eval(TRACKER_JS);
        await a.click(tr.x, tr.y);
        const opened = await waitFor("รายการภารกิจจากตัวติดตาม", async () => {
          const s = await a.town("board");
          return s?.open ? s : undefined;
        }, 3_000);
        await sleep(250);
        await a.shot("04v-tracker-list-town");
        const after = (await a.town("interactLog")).length;
        await a.key("Escape");
        await sleep(250);
        const closed = !(await a.town("board"))?.open;
        record(
          "4v",
          "แตะตัวติดตาม (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ",
          opened.source === "tracker" && opened.rows.some((r) => r.includes("ก้าวแรกของนักผจญภัย")) && after === before && closed,
          `ตัวติดตาม ${tr.w}×${tr.h} "${tr.text}" · เปิดจาก ${opened.source} แถว ${JSON.stringify(opened.rows)} ท้ายแผง "${opened.note}" · คำขอคุยเพิ่ม ${after - before} · Esc ปิด ${closed}`,
        );
      } catch (err) {
        record("4v", "แตะตัวติดตาม (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ", false, err.message);
      }
    }

    // 5. ดันกำแพงหน้าอาคารกิลด์ (ขอบชนตัวอาคาร ขอบล่าง y = โคน + dy + h/2 ≈ 866)
    let pushed;
    try {
      const hall = TOWN_01.props.find((p) => p.id === "guild-hall");
      const body = propDefsOf(TOWN_01)["guild-hall"].colliders[0];
      const wallY = hall.y + body.dy + body.h / 2;
      const below = snap("town-01", { x: hall.x, y: wallY + 150 });
      const reached = await walkTo(a, "town-01", below, 10, 25_000);
      await trackStart(a, NAMES.a);
      const held = new Set();
      await setKeys(a, held, { x: 0, y: -1 });
      await sleep(1_500);
      await setKeys(a, held, { x: 0, y: 0 });
      await sleep(400);
      const samples = await trackStop(a);
      const server = samples.map((s) => ({ x: s.x, y: s.y }));
      const drawn = samples.filter((s) => s.dx !== null).map((s) => ({ x: s.dx, y: s.dy }));
      const serverBlocked = server.filter((p) => !isFree("town-01", p)).length;
      const drawnBlocked = drawn.filter((p) => !isFree("town-01", p)).length;
      const minY = Math.min(...server.map((p) => p.y));
      const end = me(await a.view());
      pushed = end;
      await a.shot("05-wall");
      record(
        5,
        "ดันกำแพงอาคารกิลด์ค้างไม่ทะลุ",
        reached && server.length > 3 && serverBlocked === 0 && drawnBlocked === 0 && minY > wallY && end.y - wallY < PLAYER.bodyRadius + 12,
        `เริ่มที่ ${JSON.stringify(round(below))} กด W ค้าง 1.5 วินาที · หยุดที่ ${JSON.stringify(round(end))} ขอบกำแพง y=${wallY} · y น้อยสุดที่เซิร์ฟเวอร์ส่ง ${minY.toFixed(1)} · จุดเซิร์ฟเวอร์ทับขอบชน ${serverBlocked}/${server.length} · จุดที่วาดทับ ${drawnBlocked}/${drawn.length}`,
      );
    } catch (err) {
      record(5, "ดันกำแพงอาคารกิลด์ค้างไม่ทะลุ", false, err.message);
    }

    // 5b. หลังอาคารกิลด์: อาคารบังตัวเรา ต้องจางลง (จุด (3760,600) อยู่หลังหลังคา: เหนือโคนอาคาร 268 px ห่างกลาง 80 px เดินถึงได้จากหน้ากระดาน)
    try {
      const behind = snap("town-01", { x: 3760, y: 600 });
      const reached = await walkTo(a, "town-01", behind, 16, 40_000);
      await sleep(900);
      const st = await a.eval("globalThis.__upclassMapArt?.() ?? null");
      await a.shot("05b-behind-hall");
      record(
        "5b",
        "เดินหลังอาคารกิลด์ อาคารที่บังจางลง",
        reached && (ART === "0" || (st?.propsFaded ?? 0) > 0),
        `ถึง ${JSON.stringify(round(me(await a.view())))} (${reached ? "ถึง" : "ไม่ถึง"}) · ของที่จางอยู่ ${st?.propsFaded ?? "-"} ชิ้น${ART === "0" ? " (ตัววาดชั่วคราวไม่จาง)" : ""}`,
      );
    } catch (err) {
      record("5b", "เดินหลังอาคารกิลด์ อาคารที่บังจางลง", false, err.message);
    }

    // 6. ข เห็น ก ที่ตำแหน่งเดียวกับเซิร์ฟเวอร์
    try {
      await sleep(300);
      const [va, vb] = [await a.view(), await b.view()];
      const self = me(va);
      const seen = byName(vb, NAMES.a)[0];
      const gap = self && seen ? dist(self, seen) : Infinity;
      const drawnGap = seen?.drawn && self ? dist(seen.drawn, self) : Infinity;
      await b.shot("06-b-sees-a");
      record(6, "ข เห็น ก ตรงตำแหน่งเซิร์ฟเวอร์", gap < 0.01 && drawnGap < 2, `ก (เซิร์ฟเวอร์) ${JSON.stringify(round(self))} · ข ได้ ${JSON.stringify(round(seen))} ห่าง ${gap.toFixed(3)} px · ข วาดห่าง ${drawnGap.toFixed(2)} px`);
    } catch (err) {
      record(6, "ข เห็น ก ตรงตำแหน่งเซิร์ฟเวอร์", false, err.message);
    }

    // 6c. ป้ายชื่อไม่ทับกัน: ข เดินมายืนชิด ก · บนจอ ก ป้ายตัวเองอยู่ที่เดิม ป้าย ข ยกขึ้นเหนือป้าย ก
    if (ART !== "0") {
      try {
        const at = me(await a.view());
        await walkTo(b, "town-01", snap("town-01", { x: at.x + 14, y: at.y + 10 }), 8, 15_000);
        await sleep(500);
        const plates = await a.read("globalThis.__upclassPlates?.() ?? []");
        const mine = plates.find((p) => p.self);
        const other = plates.find((p) => p.name === NAMES.b);
        const gap = dist(me(await a.view()), me(await b.view()));
        await a.shotClip("06c-nameplates", { x: Math.round(W / 2 - 200), y: Math.round(H / 2 - 280), width: 400, height: 380 });
        // กล่องป้ายหลังยก (พิกเซลโลก) ต้องไม่ซ้อนกันทุกคู่ · ป้ายตัวเราไม่ขยับ ป้ายอีกคนถูกยก
        const hit = (p, q) => Math.abs(p.box.x - q.box.x) < (p.box.width + q.box.width) / 2 && p.box.top < q.box.top + q.box.height && q.box.top < p.box.top + p.box.height;
        const boxes = plates.filter((p) => p.box);
        const overlaps = boxes.flatMap((p, i) => boxes.slice(i + 1).filter((q) => hit(p, q)).map((q) => `${p.name}/${q.name}`));
        record(
          "6c",
          "ป้ายชื่อคนยืนชิดกันไม่ทับ",
          boxes.length >= 2 && mine?.lift === 0 && (other?.lift ?? 0) > 0 && overlaps.length === 0,
          `ก กับ ข ห่าง ${gap.toFixed(0)} px · ป้ายทับกัน ${overlaps.length} คู่ · ป้าย ${JSON.stringify(plates)}`,
        );
      } catch (err) {
        record("6c", "ป้ายชื่อคนยืนชิดกันไม่ทับ", false, err.message);
      }
    }

    // 6b. แผนที่ใหญ่ในเมือง: M เปิด เห็นจุดสำคัญ 11 จุด ประตูทุ่ง (เปิด) Esc ปิด
    try {
      await a.key("KeyM");
      const wm = await waitFor("แผนที่ใหญ่เปิด", async () => {
        const r = await a.read("__upclass.worldMap.read()");
        return r?.open ? r : undefined;
      }, 5_000);
      const title = await a.eval(`document.querySelector(".wmap-title")?.textContent`);
      const img = await a.eval(`document.querySelector(".wmap-img")?.getAttribute("src")`);
      await sleep(400);
      await a.shot("06b-town-map");
      await a.key("Escape");
      await sleep(300);
      const closed = !(await a.read("__upclass.worldMap.read()"))?.open;
      const want = TOWN_01.landmarks.map((l) => l.name);
      const gotMarks = want.filter((n) => wm.labels.includes(n)).length;
      // ทางออกบนแผนที่ใหญ่ใช้ชื่อจุดสำคัญที่ตรงกับจุดเชื่อม (ประตูสู่ทุ่งใบอ่อน) ไม่ใช่ชื่อจุดเชื่อม
      const wantExit = worldMapMarkers(TOWN_01).find((m) => m.exit?.id === TOWN_GATE.id && m.exit.open)?.name;
      // (G9.23 แชมป์) ประตูตะวันออก ใต้ ตะวันตกยังไม่มีปลายทาง: แผนที่ใหญ่แสดงเป็นทางออกที่ยังไม่เปิด ครบทั้งสามและไม่มีอย่างอื่น
      const wantClosed = worldMapMarkers(TOWN_01).filter((m) => m.exit && !m.exit.open).map((m) => m.name);
      const sameSet = (x, y) => x.length === y.length && y.every((n) => x.includes(n));
      record(
        "6b",
        "แผนที่ใหญ่ในเมือง (M เปิด Esc ปิด)",
        String(title).includes("หมู่บ้านนักผจญภัย") && want.length === 11 && gotMarks === 11 && !!wm.self && wm.others >= 1 && String(img).includes("v71/map/town-01.webp") && !!wantExit && wm.exits.includes(wantExit) && sameSet(wm.closedExits ?? [], wantClosed) && !!wm.self && closed,
        `ชื่อ "${title}" · ภาพ ${img} · จุดสำคัญ ${gotMarks}/${want.length} ${JSON.stringify(wm.labels)} · ทางออก ${JSON.stringify(wm.exits)} (ผัง ${wantExit} เปิด · ยังไม่เปิด ${JSON.stringify(wm.closedExits ?? [])} ควรเป็น ${JSON.stringify(wantClosed)}) · ตัวเรา ${!!wm.self} · ผู้เล่นอื่น ${wm.others} · ขนาด ${wm.size.width}×${wm.size.height} · Esc ปิด ${closed}`,
      );
    } catch (err) {
      record("6b", "แผนที่ใหญ่ในเมือง (M เปิด Esc ปิด)", false, err.message);
    }

    // 8s (r8 · รอบ 11 ร้าน D2): ขายของที่ร้านรับซื้อ (ข้ามถ้าสาขานี้ยังไม่มีร้าน) · 8c ตะกร้า ล็อก ซื้อคืน (ข้ามถ้าเซิร์ฟเวอร์ยังไม่รองรับ)
    await stepSell(a);
    await stepCart(a);
    // 8p (ร้านยารอบ 2): ซื้อยาเล็ก+กลางทั้งตะกร้าที่แม่ค้าน้ำยาในแท็บซื้อของร้าน D2 ด้วยเงินจากข้อ 8s/8c
    await stepBuyPotion(a);
    // 8q (อุปกรณ์ขั้น B): ซื้อดาบ+เสื้อฝึกหัดที่ช่างตีเหล็ก สวม ถอด ขายของที่สวมไม่ได้ (ต้องมีเงิน ≥ 115 หลัง 8p)
    await stepEquip(a);
    // 8m (ยา MP · ลูกทีม ข): ซื้อยามานากลาง 1 ขวดที่แม่ค้าน้ำยา (หลัง 8q ให้เงินพอซื้ออุปกรณ์ก่อน)
    await stepBuyMpPotion(a);

    // 7. ย้ายแมพไปกลับหลายรอบผ่านประตูเมือง ↔ ประตูทุ่ง
    const tCount = async (p) => (await p.town("transferLog"))?.length ?? 0;
    let xferNo = 0;
    const inMapOf = (p, mapId) => async () => {
      const v = await p.view();
      return v?.status === "connected" && v.mapId === mapId && me(v) ? v : undefined;
    };
    /** เดินเข้าวงจุดเชื่อมจนได้ตั๋ว แล้วรอถึงแมพปลายทาง (จุดมาถึงอยู่ฝั่งไหนของวง ก็เดินเข้าจากฝั่งนั้น) */
    async function cross(p, fromMap, link, toMap, shotName) {
      // (G18.9) บันทึกทุกเฟรมช่วงย้ายแมพ: ตำแหน่งเรา ปุ่ม WASD ที่เกมเห็น และแมพ · ไว้บอกว่าหลังถึงแล้วตัวขยับเพราะอะไร
      await p.eval(XFER_JS).catch(() => undefined);
      const before = await tCount(p);
      let shot;
      const ticket = async () => {
        if ((await tCount(p)) > before) {
          if (shotName && !shot) shot = await p.shot(shotName);
          return true;
        }
        return false;
      };
      const side = Math.sign(link.arrive.y - link.y) || 1;
      await walkTo(p, fromMap, snap(fromMap, { x: link.x, y: link.y + side * (link.radius - 10) }), 6, 45_000, ticket);
      // (G18.11) กดเดินเข้าประตูเพิ่มเฉพาะตอนยังอยู่แมพเดิม (ย้ายแล้วแต่อ่านตั๋วไม่ทัน = ไม่กดปุ่มในแมพใหม่)
      if (!(await ticket()) && (await predictedOn(p)).map === fromMap) {
        const held = new Set();
        await setKeys(p, held, { x: 0, y: -side });
        await waitFor("ได้ตั๋วย้ายแมพ", ticket, 4_000).catch(() => false);
        await setKeys(p, held, { x: 0, y: 0 });
      }
      const got = await ticket();
      await waitFor(`ถึง ${toMap}`, inMapOf(p, toMap), 20_000);
      await sleep(700);
      const at = me(await p.view());
      const tl = (await p.town("transferLog")) ?? [];
      const t = tl[tl.length - 1];
      const rows = (await p.eval("(() => { const g = globalThis.__e2eXfer; globalThis.__e2eXfer = null; return g ? g.rows : null; })()").catch(() => null)) ?? [];
      const after = xferAfter(rows, toMap);
      fs.writeFileSync(path.join(OUT, `xfer-${String(++xferNo).padStart(2, "0")}-${toMap}.json`), JSON.stringify({ toMap, transfer: t, rows }, null, 0));
      return { got, at: round(at), ms: t?.arrivedAt ? Math.round(t.arrivedAt - t.at) : undefined, heldBlocked: t?.heldBlocked, shot: !!shot, after };
    }
    if (!flag("no-transfer")) {
      const ROUNDS = Number(opt("rounds", "3"));
      for (let i = 1; i <= ROUNDS; i++) {
        const no = i === 1 ? 7 : `7-${i}`;
        const bInMeadow = i === 2;
        const name = `ย้ายแมพรอบ ${i}: เมือง → ทุ่ง → เมือง (ข ${bInMeadow ? "รอดูที่ทุ่ง" : "ดูอยู่ในเมือง"})`;
        try {
          if (bInMeadow) {
            await cross(b, "town-01", TOWN_GATE, "meadow-01");
            await walkTo(b, "meadow-01", snap("meadow-01", { x: MEADOW_GATE.arrive.x + 170, y: MEADOW_GATE.arrive.y - 110 }), 16, 10_000);
          }
          const out = await cross(a, "town-01", TOWN_GATE, "meadow-01", i === 1 ? "07-transfer-screen" : undefined);
          const hudMeadow = await a.eval(HUD_JS);
          const npcsInMeadow = await a.town("npcs");
          const seenOut = bInMeadow
            ? await waitFor("ข (ทุ่ง) เห็น ก ปรากฏ", async () => byName(await b.view(), NAMES.a)[0], 8_000).catch(() => undefined)
            : await waitFor("ข (เมือง) เลิกเห็น ก", async () => byName(await b.view(), NAMES.a).length === 0, 8_000).catch(() => false);
          const screen1 = await a.town("transferScreen");
          await a.shot(`07-r${i}-meadow-arrive`);
          // 7p (ร้านยารอบ 2): รอบแรกตอนอยู่ทุ่ง ลากยาที่ซื้อในข้อ 8p ไปช่อง 3/4 แล้วกด 3 ใช้
          if (i === 1) await stepUsePotion(a);
          // 7m (ยา MP · ลูกทีม ข): ลากยามานาที่ซื้อในข้อ 8m ไปช่อง 4 · กด Q แล้วกด 4 ใช้
          if (i === 1) await stepUseMpPotion(a);
          if (bInMeadow) await b.shot(`07-r${i}-b-sees-a-meadow`);
          const back = await cross(a, "meadow-01", MEADOW_GATE, "town-01", i === 1 ? "07-transfer-screen-back" : undefined);
          const hudTown = await a.eval(HUD_JS);
          const seenBack = bInMeadow
            ? await waitFor("ข (ทุ่ง) เลิกเห็น ก", async () => byName(await b.view(), NAMES.a).length === 0, 8_000).catch(() => false)
            : await waitFor("ข (เมือง) เห็น ก ปรากฏ", async () => byName(await b.view(), NAMES.a)[0], 10_000).catch(() => undefined);
          const quests = (await a.town("quests"))?.[0];
          const screen2 = await a.town("transferScreen");
          await a.shot(`07-r${i}-town-return`);
          if (!bInMeadow) await b.shot(`07-r${i}-b-sees-a-town`);
          if (bInMeadow) await cross(b, "meadow-01", MEADOW_GATE, "town-01");
          const offOut = dist(out.at, MEADOW_GATE.arrive);
          const offBack = dist(back.at, TOWN_GATE.arrive);
          const seeOk = bInMeadow
            ? !!seenOut && dist(seenOut, MEADOW_GATE.arrive) < 60 && seenBack === true
            : seenOut === true && !!seenBack && dist(seenBack, TOWN_GATE.arrive) < 60;
          const shown1 = screen1?.lastShownMs ?? 0;
          const shown2 = screen2?.lastShownMs ?? 0;
          // v71: การ์ดย้ายพื้นที่มีป้ายแมพที่ไปถึง (ทุ่งขาไป เมืองขากลับ)
          const badges = ART === "0" || (String(screen1?.badge).includes("meadow-01-badge") && String(screen2?.badge).includes("town-01-badge"));
          record(
            no,
            name,
            out.got && back.got && offOut < 60 && offBack < 60 && seeOk && quests?.progress === 1 && shown1 >= 400 && shown2 >= 400 && !screen2?.shown && badges &&
              npcsInMeadow?.length === 0 && hudMeadow.hotbar && hudMeadow.help.includes("ตี") && !hudTown.hotbar && hudTown.help.includes("คุยกับ NPC"),
            `ถึงทุ่งที่ ${JSON.stringify(out.at)} ห่างจุดมาถึง ${JSON.stringify(MEADOW_GATE.arrive)} ${offOut.toFixed(0)} px (ตั๋วถึงใน ${out.ms} ms ปุ่มค้างถูกกัน ${out.heldBlocked} · ${out.after}) · กลับเมืองที่ ${JSON.stringify(back.at)} ห่าง ${JSON.stringify(TOWN_GATE.arrive)} ${offBack.toFixed(0)} px (${back.ms} ms ปุ่มค้างถูกกัน ${back.heldBlocked} · ${back.after}) · ข ${bInMeadow ? `(ทุ่ง) เห็น ก ปรากฏที่ ${JSON.stringify(round(seenOut))} แล้วหาย ${seenBack}` : `(เมือง) เห็น ก หาย ${seenOut} แล้วปรากฏที่ ${JSON.stringify(round(seenBack))}`} · จอเปลี่ยนแมพ ${shown1}/${shown2} ms ปิดแล้ว ${!screen2?.shown} · ช่องโจมตีใช้ได้ ทุ่ง ${hudMeadow.hotbar} เมือง ${hudTown.hotbar} · NPC ในทุ่ง ${npcsInMeadow?.length} · ภารกิจ ${quests?.progress}/${quests?.goal}${out.shot ? " · ภาพจอเปลี่ยนแมพเก็บได้" : ""} · ป้ายแมพบนการ์ด ${String(screen1?.badge).split("/").pop()} / ${String(screen2?.badge).split("/").pop()}`,
          );
        } catch (err) {
          await a.shot(`07-r${i}-fail`);
          await b.shot(`07-r${i}-fail`);
          record(no, name, false, err.message);
          // ให้ข้อถัดไปเริ่มจากเมือง
          for (const p of [a, b]) if ((await p.view())?.mapId === "meadow-01") await cross(p, "meadow-01", MEADOW_GATE, "town-01").catch(() => undefined);
        }
      }
    }

    // 7b. ก รีโหลดหน้าโดยไม่มี ?map= : กลับห้องเมืองที่จำไว้ (ห้องล่าสุดที่เดินเข้า) ตัวเดิม ไม่ซ้ำตัว
    if (!flag("no-transfer")) {
      try {
        const url = gameUrl("a", NAMES.a).replace(/([?&])map=town-01&?/, "$1").replace(/[?&]$/, "");
        const t7b = Date.now();
        await a.send("Page.navigate", { url });
        await waitArrival(a, "ก (รีโหลด 7b)", t7b);
        await waitFor("ก กลับเข้าเกมหลังรีโหลด", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 25_000);
        await sleep(1_500);
        // อ่านใหม่หลังรอ: ครั้งแรกที่ต่อติดอาจเร็วกว่าฉากเปลี่ยนแมพ 1 เฟรม
        const v = await a.view();
        const vb = await b.view();
        const copies = byName(vb, NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        record(
          "7b",
          "รีโหลด (ไม่มี ?map=) กลับเมืองที่จำไว้ ไม่ซ้ำตัว",
          v.mapId === "town-01" && copies === 1 && quests?.progress === 1,
          `URL ${url.replace(CLIENT, "")} · กลับมาที่แมพ ${v.mapId} ตำแหน่ง ${JSON.stringify(round(me(v)))} · ข เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        record("7b", "รีโหลด (ไม่มี ?map=) กลับเมืองที่จำไว้ ไม่ซ้ำตัว", false, err.message);
      }
    }

    // 7c / 7d. ออกเกมตอนอยู่เมือง (ปิดแท็บ) แล้วเปิดแท็บใหม่แบบไม่มี ?map= และไม่มีห้องที่จำไว้ ต้องเข้าเมือง
    const reopen = async (no, name, expectReason, waitMs) => {
      try {
        const before = await a.view();
        if (before?.mapId !== "town-01") throw new Error(`ก ไม่ได้อยู่เมืองก่อนออก (${before?.mapId})`);
        a = await closeGame(A);
        if (waitMs > 0) {
          log(`${no}: รอ ${waitMs / 1000} วินาทีให้หมดเวลารอต่อใหม่`);
          await sleep(waitMs);
        }
        const gone = (await b.view())?.players.filter((p) => p.name === NAMES.a) ?? [];
        const url = gameUrl("a", NAMES.a);
        const tOpen = Date.now();
        await a.send("Page.navigate", { url });
        await waitArrival(a, `ก (เปิดใหม่ ${no})`, tOpen);
        await waitFor("ก เข้าเกมใหม่", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 25_000);
        await sleep(1_500);
        // อ่านใหม่หลังรอ: ครั้งแรกที่ต่อติดอาจเร็วกว่าฉากเปลี่ยนแมพ 1 เฟรม (13 ธ.ค. รอบ 1366 r1 เห็น meadow-01 ทั้งที่ภาพเป็นเมือง)
        const v = await a.view();
        const log2 = await redirects(a);
        const copies = byName(await b.view(), NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        const memory = await a.eval(`Object.keys(sessionStorage).filter((k) => k.startsWith("upclass.room")).map((k) => sessionStorage.getItem(k))`);
        await a.shot(`${no}-reopen`);
        record(
          no,
          name,
          v.mapId === "town-01" && log2.length === 1 && log2[0].reason === expectReason && log2[0].from === "field" && log2[0].roomName === "town" && copies === 1 && quests?.progress === 1,
          `URL ${url.replace(CLIENT, "")} · ก่อนเปิดใหม่ ข เห็น ก ${gone.length} ตัว${gone[0]?.disconnected ? " (รอต่อใหม่)" : ""} · การพาไปห้องอื่น ${JSON.stringify(log2)} · เข้าแมพ ${v.mapId} ตำแหน่ง ${JSON.stringify(round(me(v)))} · ห้องที่จำในแท็บ ${JSON.stringify(memory)} · ข เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        await a.shot(`${no}-reopen-fail`);
        const page = await a.eval(`({ url: location.href, ready: document.readyState, debug: !!globalThis.__upclass, canvas: !!document.querySelector("canvas"), status: globalThis.__upclass?.link?.status, redirects: globalThis.__upclass?.link?.redirectLog })`).catch((e) => e.message);
        record(no, name, false, `${err.message} · หน้า ${JSON.stringify(page)} · [link] ${JSON.stringify(a.linkLog.slice(-6))}`);
      }
    };
    if (!flag("no-transfer")) {
      await reopen("7c", "ออกเกมในเมือง เปิดใหม่ทันที (ไม่มี ?map=) → เมือง (4310 in-other-room)", "in-other-room", 0);
      if (!flag("no-wait")) await reopen("7d", "ออกเกมในเมือง รอ 33 วินาทีแล้วเปิดใหม่ (ไม่มี ?map=) → เมือง (4310 wrong-map)", "wrong-map", 33_000);
    }

    // 9. ความลื่นและการโหลดภาพที่ ลานกิลด์ ตลาด ประตูเมือง (ฝั่งเมือง) ประตูฝั่งทุ่ง
    if (!flag("no-transfer")) {
      const perf = [];
      // เฟรมช้าตั้งแต่เปิดหน้านี้ (buffered) แยกตามช่วงที่อ่าน
      await a.eval(LOAF_JS);
      const stop = async (label, mapId, at) => {
        const ok = await walkTo(a, mapId, snap(mapId, at), 24, 45_000);
        await sleep(2_500);
        const r = await a.eval(PERF_JS);
        await a.shot(`09-${label}`);
        // หน่วยความจำ JS ที่ถูกใช้อยู่จริง: เก็บขยะก่อนอ่าน (อ่าน FPS ไปก่อนแล้ว การหยุดเก็บขยะจึงไม่นับเป็นเฟรมช้า)
        r.heapAfterGcMB = await a
          .send("HeapProfiler.collectGarbage")
          .then(() => a.eval("Math.round(performance.memory.usedJSHeapSize / 1048576)"))
          .catch(() => null);
        perf.push({ label, ok, at: round(me(await a.view())), ...r });
      };
      const idle = [];
      let meadowMap;
      let meadowList;
      try {
        await stop("plaza", "town-01", { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y + 60 });
        // ท่าพัก NPC ที่ลาน: 3 จังหวะห่างกัน 0.7 วินาที เฟรมเปลี่ยนตามเวลา และคนข้าง ๆ ไม่ขยับพร้อมกัน
        for (let i = 0; i < 3; i++) {
          idle.push((await a.eval("globalThis.__upclassMapArt?.()?.npcFrames ?? []")).slice(0, 20));
          await a.shotClip(`09-plaza-idle-${i}`, { x: Math.round(W / 2 - 560), y: Math.round(H / 2 - 300), width: 1120, height: 600 });
          await sleep(700);
        }
        await stop("market", "town-01", { x: 6060, y: 1740 });
        await stop("town-gate", "town-01", { x: TOWN_GATE.arrive.x, y: TOWN_GATE.arrive.y + 40 });
        // ภาพใกล้ประตู (นอกวงจุดเชื่อม) ให้เห็นตัวประตูและป้ายทางออกที่ลอยสูงเหนือประตู
        await walkTo(a, "town-01", snap("town-01", { x: TOWN_GATE.x + 40, y: TOWN_GATE.y + 140 }), 24, 20_000);
        await sleep(800);
        await a.shot("09b-town-gate-sign");
        await cross(a, "town-01", TOWN_GATE, "meadow-01");
        await stop("meadow-gate", "meadow-01", { x: MEADOW_GATE.arrive.x, y: MEADOW_GATE.arrive.y - 60 });
        // แผนที่ทุ่ง: ทางที่ยังไม่เปิด (ถ้ำ) มีป้าย "ยังไม่เปิด" + กุญแจ · ตัวติดตามในทุ่งแตะได้ (อ่านอย่างเดียว)
        await a.key("KeyM");
        meadowMap = await waitFor("แผนที่ทุ่งเปิด", async () => {
          const r = await a.read("__upclass.worldMap.read()");
          return r?.open ? r : undefined;
        }, 5_000).catch(() => undefined);
        await sleep(500);
        if (meadowMap) {
          meadowMap.lock = await a.eval(`!!document.querySelector(".wmap-closed img")?.complete`);
          meadowMap.img = await a.eval(`document.querySelector(".wmap-img")?.getAttribute("src")`);
        }
        await a.shot("09-meadow-map");
        await a.key("Escape");
        await sleep(300);
        const tr = await a.eval(TRACKER_JS);
        const before = (await a.town("interactLog")).length;
        if (tr) await a.click(tr.x, tr.y);
        await sleep(400);
        meadowList = { ...(await a.town("board")), sent: (await a.town("interactLog")).length - before };
        await a.shot("09-meadow-tracker-list");
        await a.key("Escape");
        await sleep(300);
        meadowList.closed = !(await a.town("board"))?.open;
        const fpsOf = (t) => Number(/FPS ([\d.]+)/.exec(t ?? "")?.[1] ?? 0);
        const moved = idle.length === 3 && idle[0].length >= 10 && idle[0].some((f, i) => f !== idle[2][i]) && new Set(idle[0]).size >= 5;
        record(
          "9v",
          "ท่าพัก NPC · แผนที่ทุ่ง (ถ้ำยังไม่เปิด + กุญแจ) · ตัวติดตามในทุ่ง",
          ART === "0" ||
            (moved && (meadowMap?.closedExits ?? []).length >= 1 && meadowMap.lock && String(meadowMap.img).includes("v71/map/meadow-01.webp") && meadowList?.source === "tracker" && meadowList.sent === 0 && meadowList.closed),
          `เฟรมท่าพัก 3 จังหวะ ${JSON.stringify(idle)} · แผนที่ทุ่ง ภาพ ${meadowMap?.img} ทางออก ${JSON.stringify(meadowMap?.exits)} ยังไม่เปิด ${JSON.stringify(meadowMap?.closedExits)} กุญแจ ${meadowMap?.lock} · รายการจากตัวติดตามในทุ่ง ${meadowList?.source} ${JSON.stringify(meadowList?.rows)} คำขอเพิ่ม ${meadowList?.sent} ปิด ${meadowList?.closed}`,
        );
        record(
          9,
          "ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด ประตูเมือง ประตูฝั่งทุ่ง",
          perf.length === 4 && perf.every((p) => p.ok && fpsOf(p.fps) >= 30 && (ART === "0" || (p.art && p.art.failures === 0 && p.art.tilesFallback === 0))),
          perf
            .map(
              (p) =>
                `${p.label} ${JSON.stringify(p.at)}: ${p.fps || "ไม่มีกล่อง FPS"} · JS heap ${p.heapMB} MB (หลังเก็บขยะ ${p.heapAfterGcMB ?? "-"} MB) · ภาพถอดรหัสอยู่ ${p.art?.imagesLoaded ?? "-"} ภาพ ${p.art?.decodedMB ?? "-"} MB (แผ่นท่าพัก ${p.art?.npcSheets ?? "-"} แผ่น ${p.art?.npcSheetMB ?? "-"} MB แบบ ${p.art?.npcSheetMode ?? "-"}) · พื้นในจอ ${p.art?.tilesShown ?? "-"} ชิ้น ใช้ภาพรอง ${p.art?.tilesFallback ?? "-"} · ของที่วาด ${p.art?.propsDrawn ?? "-"} · โหลด/คืน ${p.art?.loads ?? "-"}/${p.art?.releases ?? "-"} · เฟรมช้า ${JSON.stringify(p.loaf ?? [])}`,
            )
            .join(" | "),
        );
      } catch (err) {
        record(9, "ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด ประตูเมือง ประตูฝั่งทุ่ง", false, `${err.message} · ${JSON.stringify(perf)}`);
      }
    }

    // 7e. ปิดแท็บระหว่างย้ายแมพ แล้วเปิดใหม่ (ไม่มี ?map=): เซิร์ฟเวอร์พาไปแมพที่ถูกต้อง ตัวเดียว ภารกิจไม่หาย
    if (!flag("no-transfer")) {
      const name = "ปิดแท็บระหว่างย้ายแมพ (ได้ตั๋วแล้ว ยังไม่ถึง) แล้วเปิดใหม่ → เข้าเกมได้ ตัวเดียว ภารกิจไม่หาย";
      try {
        const from = (await a.view())?.mapId;
        const link = from === "meadow-01" ? MEADOW_GATE : TOWN_GATE;
        const target = from === "meadow-01" ? "town-01" : "meadow-01";
        // หน่วงเน็ตของแท็บนี้ 400 ms: การเข้าห้องใหม่ช้าพอให้ปิดแท็บได้ก่อนถึง
        await a.send("Network.enable", {});
        await a.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: -1, uploadThroughput: -1 });
        const before = await tCount(a);
        let atClose;
        const ticket = async () => {
          const tl = (await a.town("transferLog")) ?? [];
          if (tl.length > before) {
            atClose = tl[tl.length - 1];
            return true;
          }
          return false;
        };
        const side = Math.sign(link.arrive.y - link.y) || 1;
        await walkTo(a, from, snap(from, { x: link.x, y: link.y + side * (link.radius - 10) }), 6, 30_000, ticket);
        if (!(await ticket())) {
          const held = new Set();
          await setKeys(a, held, { x: 0, y: -side });
          await waitFor("ได้ตั๋ว", ticket, 4_000);
          await setKeys(a, held, { x: 0, y: 0 });
        }
        const midway = atClose && atClose.arrivedAt === undefined;
        a = await closeGame(A);
        await sleep(1_000);
        const t7e = Date.now();
        await a.send("Page.navigate", { url: gameUrl("a", NAMES.a) });
        await waitArrival(a, "ก (เปิดใหม่ 7e)", t7e);
        await waitFor("ก เข้าเกมใหม่", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 30_000);
        await sleep(2_000);
        const v = await a.view();
        const log2 = await redirects(a);
        const copies = byName(await b.view(), NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        await a.shot("7e-reopen");
        const okMap = v.mapId === "town-01" || v.mapId === "meadow-01";
        const okCopies = v.mapId === "town-01" ? copies === 1 : copies === 0;
        record(
          "7e",
          name,
          midway && okMap && okCopies && quests?.progress === 1,
          `ปิดแท็บตอน ${midway ? "ได้ตั๋วแล้วยังไม่ถึง" : "ถึงแล้ว (ปิดไม่ทัน)"} (${from} → ${target}) · เปิดใหม่เข้า ${v.mapId} ที่ ${JSON.stringify(round(me(v)))} · การพาไปห้องอื่น ${JSON.stringify(log2)} · ข (เมือง) เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        await a.shot("7e-fail");
        record("7e", name, false, err.message);
      }
    }

    // 4p (G15.25–G15.27 · แชมป์ 19 ธ.ค. ทีม G): รูปโปรไฟล์ ป้ายแต้ม หน้าต่างย่อไม่ทับแถบลัดสองขนาดจอ (ก่อนลงแต้ม ป้ายยังขึ้นทั้งสอง)
    await stepPortrait(b);
    // 4g (G4.4 · แชมป์ 15 ธ.ค.): หน้าต่างสเตตัส ลง STR 1 แต้ม แล้วรีโหลดหน้า ข (ท้ายรอบ จึงไม่กระทบข้ออื่น)
    await stepStats(b);
    // 4k (G4.6 · แชมป์ 15 ธ.ค.): ผังสกิล อัปดาบกวาด 1 ระดับ แล้วรีโหลดหน้า ข
    await stepSkills(b);
    // 8k (G8.19 · แชมป์ 16 ธ.ค.): คลังแบบ A สองหน้าต่าง ข ฝาก/ถอน รีโหลด · ก เปิดคลังตัวเองพร้อมกัน
    await stepStorage(b, a, async (p) => {
      if ((await p.view())?.mapId === "meadow-01") await cross(p, "meadow-01", MEADOW_GATE, "town-01");
    });

    // 8f (r13). จบการทดสอบแล้วหน้าเกมทั้งสองคนยังพอดีจอ ไม่มีส่วนไหนเลื่อนค้าง (หลังกดปุ่ม HUD เปิดปิดหน้าต่างมาตลอด)
    {
      const NAME8F = "จบรอบแล้วหน้าเว็บทั้งสองคนยังพอดีจอ: html body #game ไม่สูงหรือกว้างเกิน ไม่มีส่วนที่เลื่อนค้าง และสั่งเลื่อนแล้วไม่ขยับ";
      try {
        const fa = await pageFit(A.page);
        const fb = await pageFit(b);
        const brief = (f) => JSON.stringify({ H: f.H, scroll: [f.scrollX, f.scrollY], html: f.html, body: f.body, game: f.game });
        record("8f", NAME8F, fa.ok && fb.ok, `ก ${fa.ok} ${brief(fa)} · ข ${fb.ok} ${brief(fb)}`);
      } catch (err) {
        record("8f", NAME8F, false, err.message);
      }
    }

    // 8. ไม่มี error ในหน้าเว็บ
    const errors = [...A.page.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
    record(8, "ไม่มี error ในหน้าเว็บ", errors.length === 0, errors.length ? errors.slice(0, 5).join(" | ") : "ไม่มี");
    void pushed;
  } catch (err) {
    log(`หยุดกลางทาง: ${err.message}`);
  } finally {
    const passed = results.filter((r) => r.pass).length;
    const md = [
      `# เมือง v69 ฝั่งผู้เล่น${NEW_PLAYER ? " (ผู้เล่นใหม่ เริ่มในทุ่ง)" : ""} · ${W}×${H} · art=${ART}${COLLIDE ? " · debug=collide" : ""}`,
      "",
      `ผ่าน ${passed}/${results.length}`,
      "",
      ...results.map((r) => `- ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} · ${r.no}. ${r.name} · ${r.detail}`),
      ...(skipped.length ? ["", `ข้าม ${skipped.length} ข้อ (รันไม่ได้บนสาขานี้ ไม่นับว่าผ่าน)`, "", ...skipped.map((r) => `- ข้าม · ${r.no}. ${r.name} · ${r.why}`)] : []),
    ].join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ size: `${W}x${H}`, art: ART, collide: COLLIDE, newPlayer: NEW_PLAYER, results, skipped, arrivals: ARRIVALS }, null, 2));
    if (ARRIVALS.length) log(`จอโหลดหมู่บ้าน ${ARRIVALS.length} ครั้ง: ${ARRIVALS.map((x) => `${x.tag} ${(x.ms / 1000).toFixed(1)}s${x.named ? " (ตั้งชื่อ)" : ""}${x.gone ? "" : " (ไม่หาย)"}`).join(" · ")}`);
    log(`สรุป ผ่าน ${passed}/${results.length}${skipped.length ? ` · ข้าม ${skipped.length}` : ""} · ${OUT}`);
    for (const br of browsers) {
      try {
        br.page.ws.send(JSON.stringify({ id: 999_999, method: "Browser.close" }));
      } catch {}
    }
    await Promise.race([Promise.all(browsers.map((br) => br.exited)), sleep(5_000)]);
    for (const br of browsers) if (br.proc.exitCode === null) br.proc.kill();
    if (!flag("keep")) {
      await sleep(500);
      for (const br of browsers) {
        try {
          fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch (err) {
          log(`ลบโปรไฟล์ชั่วคราวไม่ได้ (${br.profile}): ${err.message}`);
        }
      }
    }
  }
  return results.length > 0 && results.every((r) => r.pass) ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err);
    process.exit(2);
  },
);
