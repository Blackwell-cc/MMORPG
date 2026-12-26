# ข้อเสนอ G6.80 · ทีมมอนป่าและผลึก (ห้าแมพ)

สถานะ **ข้อเสนอรอเจ้าของรับภาพและข้อมูล** · โค้ดฐาน 844e1e63 · ไม่แก้ runtime หรือข้อมูลเซฟ

ขอบเขต G6.80 รวม G6.47/G6.48 และเชื่อม G6.79/G6.101 ส่วนที่เกี่ยวข้อง: 30 ชนิดใหม่ 6 ชนิดต่อแมพ ทั้งหมดเป็นลักษณะสิ่งมีชีวิตต้นฉบับของเกมและใช้ธาตุที่มีในระบบเท่านั้น. ระดับ อัตราดรอป HP โล่ การโจมตี และ EXP ยึดโปรไฟล์ที่ใช้มอนยืมจริงในแต่ละแมพก่อน เพื่อให้แทนได้ทีละจุดโดยเศรษฐกิจไม่กระโดด.

แหล่งตัวเลข: [แผน G6.80](farm-maps-plan.md) · [wild-crowd.ts](../packages/shared/src/data/wild-crowd.ts) · [meadow-levels.ts](../packages/shared/src/data/meadow-levels.ts) · [forest-monsters.ts](../packages/shared/src/data/forest-monsters.ts) · [forest-loot.generated.ts](../packages/shared/src/data/forest-loot.generated.ts) · [stairs.generated.ts](../packages/shared/src/data/stairs.generated.ts) · [rules/combat.ts](../packages/shared/src/rules/combat.ts) · [shop.ts](../packages/shared/src/data/shop.ts).

- ชื่ออังกฤษเป็นชื่อสำหรับ localization ที่เสนอ ยังไม่ได้อนุมัติชื่อแปล. รหัสใหม่เป็น slug ที่จองในเอกสารนี้เพื่อใช้ในอนาคต.
- ใช้รหัสไอเทมเก่าครบทุกแถวก่อน ไม่เพิ่มจำนวนไอเทมหรืออัตราได้ของจริง. วัตถุดิบประจำตัวใหม่ในแต่ละแถวเป็นชื่อที่เสนอสำหรับแทนช่อง material เดิมในภายหลัง ใช้ราคาและโอกาสเดิมเมื่ออนุมัติแล้ว ห้ามใส่เพิ่มอีกแถว
- มอนใหม่แทนจุดยืมแบบจับคู่ key/level คงจำนวน จุดเกิด และเวลาเกิดใหม่. ถ้า key เดิมใช้สองตัวใหม่ ให้แบ่งตามเลเวลที่มีอยู่จริง โดยคงประวัติการกระจายเลเวลไว้. ค่าพลังและตารางดรอปของทั้งสองสืบจากแถวเดิมตรง ๆ
- EXP และดาเมจเป็นค่าฐาน MonsterTypeDef ก่อนตัวคูณกติกาการล่า/ปาร์ตี้. ไม่ใช่ดาเมจสุดท้ายที่ผู้เล่นรับหรือค่าประสบการณ์สุดท้าย.
- ภาพต้นแบบเสนอแนว silhouette/วัสดุ/ท่าตามในตาราง สร้าง master PNG โปร่งใสด้วยกระบวนการภาพที่เจ้าของรับ แยก action frames ตามขนาดและจุดเท้าเดิม จากนั้นอนุมัติภาพก่อนเชื่อม sprite. ขนาดและจุดยึดใช้ bodyRadius และ ratio ฝั่งมอนที่ยืมเป็นค่าตั้งต้น (เทียบ Warrior ตามมาตรฐาน field-review/sizes.json).

## ถ้ำผลึก · crystal-cavern-01

Lv.8–10 · ถ้ำหินชื้น แสงผลึกฟ้าขาว มอสเรืองแสง · จำนวนมอนจาก runtime ปัจจุบัน 126 ตัว (รวมตัวเดี่ยว/คู่ที่มีแล้ว) · ประตูอ้างอิง meadow-pass

| ID / ชื่อไทย · EN | ธาตุ · Lv. ฐาน | HP / โล่ / ดาเมจหลัก+ตาม / EXP | ฐาน | จุดยึดถิ่น x,y (px) | รูปร่างและท่า | วัตถุดิบประจำตัวที่เสนอ |
|---|---|---|---|---|---|---|
| `cave-moss-scarab`<br>ด้วงมอสแร่ · Moss Ore Scarab | พืช · 8 | 262 / 122 / 12 / 30 | acorn-beetle | 1011, 790 | กระดองมอสเขียวติดผลึกเล็ก หนวดมน · พุ่งชนเป็นเส้นตรง | เกล็ดมอสแร่ |
| `cave-prism-rammer`<br>ด้วงโคมผลึก · Prism Lantern Rammer | พืช · 9 | 288 / 134 / 13 / 33 | acorn-beetle | 2022, 695 | กระดองผลึกทรงโคมเหลี่ยม ขาสั้น 6 ขา · พุ่งกระแทก | เปลือกโคมผลึก |
| `cave-geode-crab`<br>ปูกระดองจีโอด · Geode Crab | ดิน · 8 | 263 / 144 / 12 / 32 | pebble-crab | 1123, 2148 | กระดองหินกลวงมีแกนผลึก ก้ามทู่ · หนีบด้านหน้า | เศษกระดองจีโอด |
| `cave-lamp-scout`<br>กอบลินคนเฝ้าแร่ · Ore Watch Goblin | ปกติ · 9 | 321 / 116 / 16 / 34 | rookie-goblin | 3650, 632 | หมวกหนังมีโคมเล็กและค้อนมือเดียว · ฟาดกรวยหน้าตัว | แผ่นหนังเฝ้าแร่ |
| `cave-pick-guard`<br>คนแคระค้อนถ้ำ · Cavern Pick Guard | ปกติ · 10 | 362 / 126 / 18 / 37 | rookie-goblin | 4605, 948 | ล่ำสั้น ค้อนหัวทื่อ ผ้าคาดสีคราม · ฟาดค้อน | ผ้าคาดช่างแร่ |
| `cave-amber-seed`<br>เมล็ดอำพันตื่น · Awakened Amber Seed | พืช · 10 | 372 / 130 / 18 / 38 | thorn-chestnut | 4493, 2274 | เมล็ดหนามรากอำพันมีจุดแสงในเปลือก · กลิ้งชน | กาบเมล็ดอำพัน |

**โปรไฟล์เลเวลที่ใช้ได้จริงและค่าท่า**

- `cave-moss-scarab` 8:262/122/12/30 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 92px/s · ท่า `beetle.charge` rect reach 157px windup 440ms period 1810ms · charge 96px/160ms · stun 1150ms
- `cave-prism-rammer` 9:288/134/13/33 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 92px/s · ท่า `beetle.charge` rect reach 157px windup 440ms period 1810ms · charge 96px/160ms · stun 1150ms
- `cave-geode-crab` 8:263/144/12/32 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 62px/s · ท่า `crab.pinch` cone reach 98px windup 620ms period 1840ms · stun 1400ms
- `cave-lamp-scout` 9:321/116/16/34 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 101px/s · ท่า `goblin.swing` cone reach 98px windup 470ms period 1300ms · stun 1050ms
- `cave-pick-guard` 10:362/126/18/37 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 101px/s · ท่า `goblin.swing` cone reach 98px windup 470ms period 1300ms · stun 1050ms
- `cave-amber-seed` 10:372/130/18/38 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 19px · chase 90px/s · ท่า `hollow.thorn-chestnut.10.husk-bite` cone reach 102px windup 620ms period 1350ms · stun 1100ms

พิกัดด้านบนเป็นจุดอ้างอิงถิ่นจาก wild-crowd ไม่ใช่จุดเกิดที่สั่งวางตรง ๆ. ให้เครื่องมือเดิมเลือกจุดเดินถึงที่อยู่ใกล้ถิ่น ไม่เปลี่ยนประตูและเส้นทางเดิน. ทดสอบมอนเดี่ยว คู่ และฝูงตามการจัด G6.100/G6.101.

## ทุ่งกระดิ่งเกสร · pollen-bells-01

Lv.8–12 · ดอกไม้ระฆัง ทุ่งละอองเกสร บ่อน้ำทางตะวันตก · จำนวนมอนจาก runtime ปัจจุบัน 103 ตัว (รวมตัวเดี่ยว/คู่ที่มีแล้ว) · ประตูอ้างอิง stair-return

| ID / ชื่อไทย · EN | ธาตุ · Lv. ฐาน | HP / โล่ / ดาเมจหลัก+ตาม / EXP | ฐาน | จุดยึดถิ่น x,y (px) | รูปร่างและท่า | วัตถุดิบประจำตัวที่เสนอ |
|---|---|---|---|---|---|---|
| `pollen-bell-beetle`<br>ด้วงกระดิ่งเหลือง · Yellowbell Beetle | พืช · 8 | 262 / 122 / 12 / 30 | acorn-beetle | 621, 978 | ปีกเหมือนดอกระฆังเหลืองซ้อน หนวดสั้น · พุ่งชน | กลีบกระดองระฆัง |
| `pollen-petal-rammer`<br>ด้วงใบกลีบ · Petal Rammer | พืช · 9 | 288 / 134 / 13 / 33 | acorn-beetle | 621, 2619 | กระดองกลีบส้ม 4 แผ่น ขาว่องไว · พุ่งตรง | เศษปีกกลีบดอก |
| `pollen-pond-fin`<br>ปลาครีบระฆัง · Bellpond Fin | น้ำ · 12 | 453 / 143 / 23 / 45 | bank-finskip | 1862, 1467 | ครีบคล้ายระฆังน้ำ รอยเกสรบนสัน · ตวัดครีบ | เอ็นครีบระฆัง |
| `pollen-seed-burr`<br>เมล็ดหนามทอง · Golden Pollen Burr | พืช · 10 | 372 / 130 / 18 / 38 | thorn-chestnut | 2483, 2619 | ลูกกลมหนามใบแหลมมีพู่เกสร · กลิ้งชน | เปลือกเมล็ดเกสร |
| `pollen-bell-wasp`<br>แตนระฆังผงทอง · Goldbell Wasp | ลม · 11 | 396 / 128 / 19 / 40 | longwing-hornet | 3414, 978 | แตนปีกเว้าเหมือนกระดิ่ง ท้องลายเกสร · พุ่งเหล็กใน | ใยปีกผงทอง |
| `pollen-harvester`<br>ภูตคนเก็บเกสร · Pollen Harvester | ปกติ · 12 | 447 / 146 / 22 / 43 | rookie-goblin | 5091, 698 | ภูตใส่เสื้อชาวสวน หมวกกลีบดอก มีตะกร้า · ฟาดด้ามเคียว | ผ้าคลุมคนเก็บเกสร |

**โปรไฟล์เลเวลที่ใช้ได้จริงและค่าท่า**

- `pollen-bell-beetle` 8:262/122/12/30 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 92px/s · ท่า `beetle.charge` rect reach 157px windup 440ms period 1810ms · charge 96px/160ms · stun 1150ms
- `pollen-petal-rammer` 9:288/134/13/33 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 92px/s · ท่า `beetle.charge` rect reach 157px windup 440ms period 1810ms · charge 96px/160ms · stun 1150ms
- `pollen-pond-fin` 12:453/143/23/45 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 18px · chase 84px/s · ท่า `hollow.bank-finskip.12.brook-shot` rect reach 340px windup 760ms period 1460ms · stun 1050ms
- `pollen-seed-burr` 10:372/130/18/38, 11:414/140/20/41 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 19px · chase 90px/s · ท่า `hollow.thorn-chestnut.10.husk-bite` cone reach 102px windup 620ms period 1350ms · stun 1100ms
- `pollen-bell-wasp` 11:396/128/19/40, 12:439/138/21/43 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 17px · chase 143px/s · ท่า `hollow.longwing-hornet.11.wind-shear` rect reach 215px windup 500ms period 1170ms · charge 176.29999999999998px/250ms · stun 950ms
- `pollen-harvester` 12:447/146/22/43 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 101px/s · ท่า `goblin.swing` cone reach 98px windup 470ms period 1300ms · stun 1050ms

พิกัดด้านบนเป็นจุดอ้างอิงถิ่นจาก wild-crowd ไม่ใช่จุดเกิดที่สั่งวางตรง ๆ. ให้เครื่องมือเดิมเลือกจุดเดินถึงที่อยู่ใกล้ถิ่น ไม่เปลี่ยนประตูและเส้นทางเดิน. ทดสอบมอนเดี่ยว คู่ และฝูงตามการจัด G6.100/G6.101.

## เนินรวงลม · wind-rise-01

Lv.10–14 · หญ้าปลิว ต้นว่าว ลานเข็มทิศ ศิลากระดิ่งลม · จำนวนมอนจาก runtime ปัจจุบัน 100 ตัว (รวมตัวเดี่ยว/คู่ที่มีแล้ว) · ประตูอ้างอิง bells-path

| ID / ชื่อไทย · EN | ธาตุ · Lv. ฐาน | HP / โล่ / ดาเมจหลัก+ตาม / EXP | ฐาน | จุดยึดถิ่น x,y (px) | รูปร่างและท่า | วัตถุดิบประจำตัวที่เสนอ |
|---|---|---|---|---|---|---|
| `wind-seed-wheel`<br>เมล็ดใบพัด · Whirligig Seed | พืช · 10 | 372 / 130 / 18 / 38 | thorn-chestnut | 1958, 3011 | ขนหนามรูปใบพัด มีแถบสีฟ้าเขียว · ม้วนชน | เปลือกเมล็ดใบพัด |
| `wind-compass-scout`<br>กอบลินนายลม · Wind Compass Scout | ปกติ · 11 | 404 / 136 / 20 / 40 | rookie-goblin | 1436, 2424 | ผ้าพันคอยาว ตราลูกศรลม กระบองสั้น · ฟาด | ผ้าพันคอลายทิศ |
| `wind-chime-wasp`<br>แตนกระดิ่งลม · Windchime Wasp | ลม · 12 | 439 / 138 / 21 / 43 | longwing-hornet | 2154, 1212 | ปีกคู่ทรงกังหัน ปลายท้องทองรูปกระดิ่ง · พุ่งตรง | ใยปีกกระดิ่งลม |
| `wind-kite-skimmer`<br>แมลงปีกว่าว · Kite Skimmer | ลม · 13 | 483 / 148 / 23 / 46 | longwing-hornet | 2742, 734 | ปีกสี่เหลี่ยมข้าวหลามตัด หางริ้วผ้า ดูคล่อง · พุ่งตรง | เส้นใยปีกว่าว |
| `wind-kite-crawler`<br>หนอนไหมหางว่าว · Kite Silk Crawler | พืช · 13 | 499 / 180 / 26 / 50 | log-grub | 4831, 2020 | ปล้องคล้ายม้วนด้ายกับหางใบไม้ · โขกตัวหน้า | ไหมหางว่าว |
| `wind-ridge-roller`<br>ตัวนิ่มหินลม · Gale Ridge Roller | ดิน · 14 | 535 / 224 / 29 / 56 | slate-pangolin | 783, 551 | เกล็ดหินรูปปลายลูกศร เกราะสันหลังเข้ม · ม้วนพุ่งชน | เกล็ดหินลม |

**โปรไฟล์เลเวลที่ใช้ได้จริงและค่าท่า**

- `wind-seed-wheel` 10:372/130/18/38, 11:414/140/20/41 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 19px · chase 90px/s · ท่า `hollow.thorn-chestnut.10.husk-bite` cone reach 102px windup 620ms period 1350ms · stun 1100ms
- `wind-compass-scout` 11:404/136/20/40, 12:447/146/22/43 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 101px/s · ท่า `goblin.swing` cone reach 98px windup 470ms period 1300ms · stun 1050ms
- `wind-chime-wasp` 12:439/138/21/43 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 17px · chase 143px/s · ท่า `hollow.longwing-hornet.12.wind-shear` rect reach 215px windup 500ms period 1170ms · charge 176.29999999999998px/250ms · stun 950ms
- `wind-kite-skimmer` 13:483/148/23/46 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 17px · chase 143px/s · ท่า `hollow.longwing-hornet.13.wind-shear` rect reach 215px windup 500ms period 1170ms · charge 176.29999999999998px/250ms · stun 950ms
- `wind-kite-crawler` 13:499/180/26/50, 14:544/190/28/53 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 21px · chase 67px/s · ท่า `hollow.log-grub.13.log-slam` circle reach 145px windup 880ms period 1640ms · stun 1200ms
- `wind-ridge-roller` 14:535/224/29/56 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 24px · chase 78px/s · ท่า `hollow.slate-pangolin.14.slate-roll` rect reach 280px windup 950ms period 2180ms · charge 229.6px/440ms · stun 1300ms

พิกัดด้านบนเป็นจุดอ้างอิงถิ่นจาก wild-crowd ไม่ใช่จุดเกิดที่สั่งวางตรง ๆ. ให้เครื่องมือเดิมเลือกจุดเดินถึงที่อยู่ใกล้ถิ่น ไม่เปลี่ยนประตูและเส้นทางเดิน. ทดสอบมอนเดี่ยว คู่ และฝูงตามการจัด G6.100/G6.101.

## หุบสนระฆังเก่า · bell-pines-01

Lv.11–15 · ป่าสนสูง ซากระฆัง โคนสน ทางเดินหิน · จำนวนมอนจาก runtime ปัจจุบัน 106 ตัว (รวมตัวเดี่ยว/คู่ที่มีแล้ว) · ประตูอ้างอิง meadow-towers

| ID / ชื่อไทย · EN | ธาตุ · Lv. ฐาน | HP / โล่ / ดาเมจหลัก+ตาม / EXP | ฐาน | จุดยึดถิ่น x,y (px) | รูปร่างและท่า | วัตถุดิบประจำตัวที่เสนอ |
|---|---|---|---|---|---|---|
| `pine-bell-cone`<br>ลูกสนระฆัง · Bell Pine Cone | พืช · 11 | 414 / 140 / 20 / 41 | thorn-chestnut | 5530, 3456 | ลูกสนไม้กลมมีเกล็ดระฆังซ้อน · กลิ้งชน | เกล็ดลูกสนระฆัง |
| `pine-bell-keeper`<br>กอบลินยามระฆัง · Oldbell Keeper | ปกติ · 12 | 447 / 146 / 22 / 43 | rookie-goblin | 5990, 1296 | เสื้อขนสัตว์ผืนสั้น ค้อนตีระฆังไม้ · ฟาด | ผ้าคลุมยามระฆัง |
| `pine-resin-grub`<br>หนอนยางสน · Pine Resin Grub | พืช · 13 | 499 / 180 / 26 / 50 | log-grub | 3840, 2376 | ปล้องไม้สน ยางใสสีอำพันตามร่อง · พุ่งโขก | ไหมยางสน |
| `pine-creek-fin`<br>ปลาครีบลำธารสน · Pine Creek Fin | น้ำ · 13 | 497 / 153 / 25 / 48 | bank-finskip | 1536, 2678 | ครีบเหมือนใบสน ขอบเกล็ดสีชื้น · ตวัดครีบ | เอ็นครีบไม้สน |
| `pine-boulder-shell`<br>ตัวนิ่มไหล่หิน · Pine Boulder Shell | ดิน · 14 | 535 / 224 / 29 / 56 | slate-pangolin | 3072, 648 | เกล็ดหินกลมรองด้วยเศษเปลือกสน · ม้วนชน | แผ่นเกล็ดหินสน |
| `pine-root-fang`<br>เขี้ยวรากสนเก่า · Ancient Pine Rootfang | พืช · 15 | 602 / 176 / 22+12 / 58 | maple-fang | 614, 1296 | สี่เท้ารากไม้ทรงสน กรงเล็บยางทอง · ฟาดและกวาดรากซ้ำ | แก่นรากสนเก่า |

**โปรไฟล์เลเวลที่ใช้ได้จริงและค่าท่า**

- `pine-bell-cone` 11:414/140/20/41, 12:457/150/22/44 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 19px · chase 90px/s · ท่า `hollow.thorn-chestnut.11.husk-bite` cone reach 102px windup 620ms period 1350ms · stun 1100ms
- `pine-bell-keeper` 12:447/146/22/43 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 101px/s · ท่า `goblin.swing` cone reach 98px windup 470ms period 1300ms · stun 1050ms
- `pine-resin-grub` 13:499/180/26/50, 14:544/190/28/53 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 21px · chase 67px/s · ท่า `hollow.log-grub.13.log-slam` circle reach 145px windup 880ms period 1640ms · stun 1200ms
- `pine-creek-fin` 13:497/153/25/48, 14:542/163/27/51 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 18px · chase 84px/s · ท่า `hollow.bank-finskip.13.brook-shot` rect reach 340px windup 760ms period 1460ms · stun 1050ms
- `pine-boulder-shell` 14:535/224/29/56, 15:581/238/31/59 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 24px · chase 78px/s · ท่า `hollow.slate-pangolin.14.slate-roll` rect reach 280px windup 950ms period 2180ms · charge 229.6px/440ms · stun 1300ms
- `pine-root-fang` 15:602/176/22+12/58 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 26px · chase 122px/s · ท่า `hollow.maple-fang.15.root-double` cone reach 145px windup 680ms period 2000ms · stun 1050ms

พิกัดด้านบนเป็นจุดอ้างอิงถิ่นจาก wild-crowd ไม่ใช่จุดเกิดที่สั่งวางตรง ๆ. ให้เครื่องมือเดิมเลือกจุดเดินถึงที่อยู่ใกล้ถิ่น ไม่เปลี่ยนประตูและเส้นทางเดิน. ทดสอบมอนเดี่ยว คู่ และฝูงตามการจัด G6.100/G6.101.

## แอ่งจันทร์สะท้อน · moon-mirror-01

Lv.12–16 · บ่อน้ำสะท้อนจันทร์ ผิวน้ำสงบ หินสีคราม · จำนวนมอนจาก runtime ปัจจุบัน 102 ตัว (รวมตัวเดี่ยว/คู่ที่มีแล้ว) · ประตูอ้างอิง pollen-lanterns

| ID / ชื่อไทย · EN | ธาตุ · Lv. ฐาน | HP / โล่ / ดาเมจหลัก+ตาม / EXP | ฐาน | จุดยึดถิ่น x,y (px) | รูปร่างและท่า | วัตถุดิบประจำตัวที่เสนอ |
|---|---|---|---|---|---|---|
| `moon-mirror-moth`<br>แตนเงาจันทร์ · Moonveil Stinger | ลม · 12 | 439 / 138 / 21 / 43 | longwing-hornet | 3994, 648 | ปีกโปร่งรูปจันทร์เสี้ยวสองแผ่น ท้องคราม · พุ่งแนวตรง | ใยปีกเงาจันทร์ |
| `moon-silver-fin`<br>ปลาครีบเงาเงิน · Silvermirror Fin | น้ำ · 13 | 497 / 153 / 25 / 48 | bank-finskip | 3226, 2074 | ครีบโค้งเสี้ยวจันทร์ เกล็ดขอบโลหะเงิน · ตวัดครีบ | เอ็นครีบเงาเงิน |
| `moon-reed-crawler`<br>หนอนไหมอ้อจันทร์ · Moonreed Crawler | พืช · 14 | 544 / 190 / 28 / 53 | log-grub | 4454, 2160 | ปล้องคล้ายไม้อ้อมีเส้นไหมสีมุก · โขกเป็นแนว | ไหมอ้อจันทร์ |
| `moon-ringtail`<br>ชะมดหางแหวนจันทร์ · Lunar Ringtail Civet | ปกติ · 16 | 640 / 180 / 28 / 61 | stairs-ringtail-civet | 6144, 864 | สัตว์ว่องไวขนเทาเงิน หางปล้องเด่น · ตะปบ | หนังหางวงจันทร์ |
| `moon-root-fang`<br>เขี้ยวเถาจันทร์ · Moonvine Fang | พืช · 15 | 602 / 176 / 22+12 / 58 | maple-fang | 6144, 2160 | สัตว์สี่เท้ารากเถาใบสีเงิน ใบหูเรียว · ฟันและกวาดรากซ้ำ | แก่นเถาจันทร์ |
| `moon-shale-guard`<br>ตัวนิ่มเกล็ดจันทร์ · Moonshale Guard | ดิน · 15 | 581 / 238 / 31 / 59 | slate-pangolin | 5760, 3110 | เกล็ดแผ่นเรียงคล้ายพระจันทร์เต็มดวง · ม้วนชน | เกล็ดศิลาจันทร์ |

**โปรไฟล์เลเวลที่ใช้ได้จริงและค่าท่า**

- `moon-mirror-moth` 12:439/138/21/43, 13:483/148/23/46 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 17px · chase 143px/s · ท่า `hollow.longwing-hornet.12.wind-shear` rect reach 215px windup 500ms period 1170ms · charge 176.29999999999998px/250ms · stun 950ms
- `moon-silver-fin` 13:497/153/25/48, 14:542/163/27/51 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 18px · chase 84px/s · ท่า `hollow.bank-finskip.13.brook-shot` rect reach 340px windup 760ms period 1460ms · stun 1050ms
- `moon-reed-crawler` 14:544/190/28/53 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 21px · chase 67px/s · ท่า `hollow.log-grub.14.log-slam` circle reach 145px windup 880ms period 1640ms · stun 1200ms
- `moon-ringtail` 16:640/180/28/61 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 22px · chase 139px/s · ท่า `hollow.stairs-ringtail-civet.16.side-rake` cone reach 138px windup 560ms period 1720ms · stun 1100ms
- `moon-root-fang` 15:602/176/22+12/58, 16:649/186/24+13/61 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 26px · chase 122px/s · ท่า `hollow.maple-fang.15.root-double` cone reach 145px windup 680ms period 2000ms · stun 1050ms
- `moon-shale-guard` 15:581/238/31/59, 16:628/251/33/62 (Lv:HP/โล่/ATK+ตาม/EXP) · radius 24px · chase 78px/s · ท่า `hollow.slate-pangolin.15.slate-roll` rect reach 280px windup 950ms period 2180ms · charge 229.6px/440ms · stun 1300ms

พิกัดด้านบนเป็นจุดอ้างอิงถิ่นจาก wild-crowd ไม่ใช่จุดเกิดที่สั่งวางตรง ๆ. ให้เครื่องมือเดิมเลือกจุดเดินถึงที่อยู่ใกล้ถิ่น ไม่เปลี่ยนประตูและเส้นทางเดิน. ทดสอบมอนเดี่ยว คู่ และฝูงตามการจัด G6.100/G6.101.

## ตารางดรอปสืบทอดตามฐาน (ครบทุกแถวจาก runtime)

แสดง % ที่เก็บใน chance และ % ได้จริงต่อการสุ่มหนึ่งครั้งในคอลัมน์แยก. การสุ่มเป็นแบบเดียวกับ rollDrops ปัจจุบัน: meadow ใช้สำเร็จแยกแถวเลือกโอกาสต่ำสุด (เสมอใช้แถวก่อน), hw สุ่ม mapRare ครั้งเดียวก่อนแล้วเลือกโอกาสต่ำสุดจากแถวทั่วไป, fs เป็นการสุ่มแบบ exclusive ทั้งตาราง. ห้ามแปลงเปอร์เซ็นต์ได้จริงกลับเป็น chance ของแบบสุ่มแยกแถว. ทุกตำแหน่งคงไอเทมเพียงหนึ่งชิ้นหรือไม่ได้เลย. ราคาขายจาก SELL_PRICES ไม่ตั้งราคาใหม่. ของเฉพาะตัวในตารางด้านบนเป็นแผนวัตถุดิบระยะถัดไป แทน 1 ต่อ 1 หลังได้รับอนุมัติ โดยรักษาโหมดสุ่มและลำดับแถวด้วย.

### acorn-beetle · ด้วงลูกโอ๊ก

โหมด independent · ไม่มีดรอป 12.467% · ขายเฉลี่ย 430.1894 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `meadow.acorn-husk` | เปลือกลูกโอ๊ก | material | 77.457% | 42.840% | 5 |
| `herb.bluebell` | ดอกระฆังฟ้า | herb | 31.848% | 25.846% | 2 |
| `meadow.resin` | เศษยางไม้ | trade | 14.939% | 14.253% | 4 |
| `meadow.jade-wing` | ปีกเหลือบเขียว | collectible | 2.988% | 2.938% | 11 |
| `meadow.gold-acorn` | ลูกโอ๊กทอง | treasure | 0.30% | 0.299% | 55 |
| `offhand.tracker-shield` | โล่พรานป่า | equipment | 0.095% | 0.095% | 62 |
| `weapon.tracker-sword` | ดาบยาวพรานป่า | equipment | 0.185% | 0.185% | 75 |
| `weapon.acorn-bow` | ธนูปีกด้วงลูกโอ๊ก | equipment | 0.186% | 0.185% | 50 |
| `weapon.leaf-staff` | คทาหยดใบอ่อน | equipment | 0.186% | 0.185% | 30 |
| `offhand.traveler-shield` | โล่นักเดินทาง | equipment | 0.153% | 0.153% | 25 |
| `offhand.puffcap-book` | ตำราสปอร์ปุ๊กปิ๊ก | equipment | 0.251% | 0.249% | 25 |
| `offhand.oakwing-quiver` | ซองลูกธนูปีกโอ๊ก | equipment | 0.251% | 0.249% | 25 |
| `ring.amber` | แหวนอำพัน | mapRare | 0.0% | 0.0% | 150 |

### pebble-crab · ปูหินลำธาร

โหมด independent · ไม่มีดรอป 12.786% · ขายเฉลี่ย 421.3060 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `meadow.shell-shard` | เศษกระดองหิน | material | 77.226% | 43.360% | 5 |
| `herb.hibiscus` | กลีบชบาแดง | herb | 30.337% | 24.451% | 2 |
| `meadow.wave-pebble` | กรวดลายคลื่น | trade | 15.143% | 14.383% | 3 |
| `meadow.rainbow-shell` | เปลือกหอยลายรุ้ง | collectible | 3.027% | 2.965% | 10 |
| `meadow.stream-pearl` | มุกลำธาร | treasure | 0.302% | 0.299% | 45 |
| `offhand.traveler-shield` | โล่นักเดินทาง | equipment | 0.24% | 0.245% | 25 |
| `weapon.tracker-sword` | ดาบยาวพรานป่า | equipment | 0.169% | 0.169% | 75 |
| `weapon.acorn-bow` | ธนูปีกด้วงลูกโอ๊ก | equipment | 0.169% | 0.169% | 50 |
| `weapon.leaf-staff` | คทาหยดใบอ่อน | equipment | 0.170% | 0.169% | 30 |
| `offhand.tracker-shield` | โล่พรานป่า | equipment | 0.153% | 0.153% | 62 |
| `offhand.puffcap-book` | ตำราสปอร์ปุ๊กปิ๊ก | equipment | 0.403% | 0.398% | 25 |
| `offhand.oakwing-quiver` | ซองลูกธนูปีกโอ๊ก | equipment | 0.405% | 0.398% | 25 |
| `ring.amber` | แหวนอำพัน | mapRare | 0.0% | 0.0% | 150 |

### rookie-goblin · กอบลินฝึกหัด

โหมด independent · ไม่มีดรอป 9.385% · ขายเฉลี่ย 518.7631 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `meadow.old-cloth` | เศษผ้าเก่า | material | 81.68% | 41.856% | 6 |
| `herb.bluebell` | ดอกระฆังฟ้า | herb | 36.481% | 29.430% | 2 |
| `meadow.copper-button` | กระดุมทองแดง | trade | 15.170% | 14.426% | 5 |
| `meadow.camp-pin` | เข็มกลัดค่ายเก่า | collectible | 3.03% | 2.974% | 13 |
| `meadow.silver-badge` | ตรายามเงิน | treasure | 0.30% | 0.299% | 65 |
| `weapon.tracker-sword` | ดาบยาวพรานป่า | equipment | 0.225% | 0.225% | 75 |
| `weapon.acorn-bow` | ธนูปีกด้วงลูกโอ๊ก | equipment | 0.226% | 0.225% | 50 |
| `weapon.leaf-staff` | คทาหยดใบอ่อน | equipment | 0.226% | 0.225% | 30 |
| `hat.oak-guard` | หมวกเกราะอัศวินโอ๊ก | equipment | 0.303% | 0.% | 40 |
| `hat.spore-sage` | หมวกเวทสปอร์คราม | equipment | 0.30% | 0.% | 40 |
| `hat.ranger-leaf` | หมวกพรานปีกใบ | equipment | 0.30% | 0.% | 40 |
| `ring.amber` | แหวนอำพัน | mapRare | 0.0% | 0.0% | 150 |

### thorn-chestnut · เกาลัดหนาม

โหมด hw · ไม่มีดรอป 15.374% · ขายเฉลี่ย 585.3065 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-thorn-chestnut-material` | เปลือกเกาลัดหนาม | material | 73% | 41.567% | 7 |
| `hw-starbloom` | ดอกดาวชาด | herb | 30% | 24.403% | 2 |
| `hw-thorn-chestnut-trade` | เยื่อหุ้มเกาลัด | trade | 15% | 14.355% | 4 |
| `hw-thorn-chestnut-collectible` | เกาลัดแฝดชายป่า | collectible | 3% | 2.959% | 12 |
| `hw-thorn-chestnut-treasure` | เกาลัดทองคำ | treasure | 0.% | 0.299% | 60 |
| `hw-burr-knees` | กางเกงสนับหนาม | equipment | 0.983% | 0.9% | 120 |
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |

### bank-finskip · ปลาครีบค้ำ

โหมด hw · ไม่มีดรอป 10.687% · ขายเฉลี่ย 813.4378 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |
| `hw-falls-orchid` | กล้วยไม้ม่านธาร | herb | 34% | 27.529% | 2 |
| `hw-bank-finskip-material` | เอ็นครีบค้ำ | material | 80% | 42.751% | 8 |
| `hw-bank-finskip-trade` | เกล็ดเงินลายธาร | trade | 15% | 14.288% | 6 |
| `hw-bank-finskip-collectible` | กรวดริ้วน้ำตก | collectible | 3% | 2.946% | 16 |
| `hw-bank-finskip-treasure` | มุกเกลียวธาร | treasure | 0.% | 0.299% | 85 |
| `hw-fin-collar` | เสื้อครีบธารา | equipment | 1.047% | 1.0% | 165 |
| `hw-fin-staff` | คทาหยดครีบธาร | equipment | 0.398% | 0.396% | 175 |

### longwing-hornet · แตนปีกยาว

โหมด hw · ไม่มีดรอป 12.749% · ขายเฉลี่ย 637.1442 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |
| `hw-longwing-hornet-material` | เส้นใยปีกแตน | material | 77% | 42.683% | 7 |
| `hw-falls-orchid` | กล้วยไม้ม่านธาร | herb | 32% | 26.085% | 2 |
| `hw-longwing-hornet-trade` | ช่องรังแตน | trade | 15% | 14.385% | 5 |
| `hw-longwing-hornet-collectible` | น้ำผึ้งใบบิร์ช | collectible | 3% | 2.966% | 14 |
| `hw-longwing-hornet-treasure` | แตนโบราณในอำพัน | treasure | 0.% | 0.299% | 70 |
| `hw-wasp-foil` | ดาบเหล็กในปีกยาว | equipment | 0.386% | 0.38% | 175 |
| `hw-amberwing-bow` | ธนูปีกอำพัน | equipment | 0.387% | 0.38% | 175 |

### log-grub · หนอนขอนไม้

โหมด hw · ไม่มีดรอป 8.686% · ขายเฉลี่ย 1178.3395 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-starbloom` | ดอกดาวชาด | herb | 36.539% | 29.269% | 2 |
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |
| `hw-log-grub-material` | ไหมพันแก่นขอน | material | 82.912% | 42.14% | 9 |
| `hw-log-grub-trade` | ขุยขอนหอม | trade | 15.190% | 14.347% | 6 |
| `hw-log-grub-collectible` | คราบหนอนวงปี | collectible | 3.03% | 2.958% | 18 |
| `hw-log-grub-treasure` | ขอนหยกตอยักษ์ | treasure | 0.% | 0.299% | 100 |
| `hw-log-buckler` | โล่วงปีตอยักษ์ | equipment | 0.331% | 0.3% | 150 |
| `hw-silk-knot` | กางเกงไหมขอนไม้ | equipment | 0.375% | 0.3% | 275 |
| `hw-mossring-book` | ตำราวงปีมอส | equipment | 0.332% | 0.3% | 150 |
| `hw-maple-legs` | กางเกงปักใบเมเปิล | equipment | 0.427% | 0.4% | 275 |
| `hw-maple-quiver` | ซองลูกธนูไหมขอน | equipment | 0.363% | 0.3% | 340 |
| `hw-slate-legs` | กางเกงสนับศิลา | equipment | 0.429% | 0.4% | 275 |

### slate-pangolin · ตัวนิ่มเกล็ดหิน

โหมด hw · ไม่มีดรอป 5.847% · ขายเฉลี่ย 1993.4148 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |
| `hw-falls-orchid` | กล้วยไม้ม่านธาร | herb | 39.317% | 30.90% | 2 |
| `hw-slate-pangolin-material` | แผ่นเกล็ดศิลา | material | 87.741% | 41.851% | 10 |
| `hw-slate-pangolin-trade` | หินพิมพ์เกล็ด | trade | 15.439% | 14.352% | 7 |
| `hw-slate-pangolin-collectible` | เกล็ดสายแร่เงิน | collectible | 3.085% | 2.959% | 21 |
| `hw-slate-pangolin-treasure` | หินดาวในรอยเกล็ด | treasure | 0.302% | 0.299% | 120 |
| `hw-shale-wall` | โล่เกล็ดผาซ้อน | equipment | 0.510% | 0.% | 340 |
| `hw-slate-book` | ตำราเกล็ดศิลา | equipment | 0.513% | 0.% | 340 |
| `hw-slate-helm` | หมวกเกราะเกล็ดผา | equipment | 0.303% | 0.% | 300 |
| `hw-slate-hat` | หมวกเวทเกล็ดศิลา | equipment | 0.304% | 0.% | 300 |
| `hw-slate-hood` | ฮู้ดพรานเกล็ดศิลา | equipment | 0.305% | 0.% | 300 |
| `hw-slate-body` | เกราะอกเกล็ดผา | equipment | 0.515% | 0.% | 375 |
| `hw-slate-saber` | ดาบยาวสันศิลา | equipment | 0.275% | 0.27% | 400 |
| `hw-slate-staff` | คทาแกนอำพัน | equipment | 0.275% | 0.27% | 400 |
| `hw-slate-bow` | ธนูขอบศิลา | equipment | 0.276% | 0.27% | 400 |
| `hw-slate-quiver` | ซองลูกธนูเกล็ดผา | equipment | 0.518% | 0.% | 340 |

### maple-fang · เขี้ยวเมเปิล

โหมด hw · ไม่มีดรอป 6.65% · ขายเฉลี่ย 1759.1184 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `hw-starbloom` | ดอกดาวชาด | herb | 40.815% | 32.446% | 2 |
| `hw-moss-crown` | มงกุฎตอไม้ตื่น | mapRare | 0.0% | 0.0% | 250 |
| `hw-gate-lantern` | คทาโคมปากโพรง | mapRare | 0.0% | 0.0% | 450 |
| `hw-maple-fang-material` | แก่นรากเมเปิล | material | 85.857% | 40.396% | 11 |
| `hw-maple-fang-trade` | ใบเมเปิลชาด | trade | 15.25% | 14.314% | 8 |
| `hw-maple-fang-collectible` | หยดยางเมเปิล | collectible | 3.050% | 2.951% | 24 |
| `hw-maple-fang-treasure` | เขี้ยวแก้วใบชาด | treasure | 0.% | 0.297% | 140 |
| `hw-maple-saber` | ดาบเขี้ยวเมเปิล | equipment | 0.275% | 0.27% | 400 |
| `hw-scarlet-mantle` | เสื้อคลุมรากชาด | equipment | 0.514% | 0.% | 375 |
| `hw-maple-bow` | ธนูรากเมเปิล | equipment | 0.276% | 0.27% | 400 |
| `hw-maple-staff` | คทาแก่นเมเปิล | equipment | 0.20% | 0.208% | 400 |
| `hw-maple-helm` | หมวกเกราะยอดเมเปิล | equipment | 0.303% | 0.% | 300 |
| `hw-maple-hat` | หมวกเวทหยดเมเปิล | equipment | 0.304% | 0.% | 300 |
| `hw-maple-hood` | ฮู้ดพรานเขี้ยวเมเปิล | equipment | 0.305% | 0.% | 300 |
| `hw-maple-wall` | โล่รากเมเปิล | equipment | 0.367% | 0.3% | 340 |
| `hw-maple-book` | ตำราใบเมเปิล | equipment | 0.368% | 0.3% | 340 |

### stairs-ringtail-civet · ชะมดหางปล้อง

โหมด exclusive · ไม่มีดรอป 13.326% · ขายเฉลี่ย 1225.3015 เหรียญ/100 ครั้งฆ่า (ก่อนค่ายา/เดิน/เวลาเก็บของ) · ค่า winnerChance ของ runtime ต่างจากการคำนวณสูงสุด 0%

| Item ID | ชื่อ | กลุ่ม | chance | ได้จริง | ขาย/ชิ้น |
|---|---|---|---:|---:|---:|
| `fs-noon-core` | แก่นตะวันในศิลา | mapRare | 0.0% | 0.0% | 1200 |
| `fs-sun-band` | รัดเกล้าเงาตะวัน | mapRare | 0.0% | 0.0% | 580 |
| `fs-ember-blade` | ดาบเมเปิลสนไฟ | equipment | 0.18% | 0.18% | 540 |
| `fs-ember-staff` | คทาเมเปิลสนไฟ | equipment | 0.18% | 0.18% | 540 |
| `fs-ember-bow` | ธนูเมเปิลสนไฟ | equipment | 0.18% | 0.18% | 540 |
| `fs-ringtail-civet-treasure` | ลูกปัดอำพันในรัง | treasure | 0.% | 0.% | 130 |
| `fs-maple-legs` | กางเกงเมเปิลหางปล้อง | equipment | 0.5% | 0.5% | 275 |
| `fs-ringtail-civet-collectible` | หนวดชะมดเงิน | collectible | 3% | 3% | 23 |
| `fs-ringtail-civet-trade` | ถุงหอมผลแพร์ | trade | 14% | 14% | 7 |
| `hw-starbloom` | ดอกดาวชาด | herb | 31% | 31% | 2 |
| `fs-ringtail-civet-material` | หนังหางปล้อง | material | 37% | 37% | 10 |
| `fs-ember-quiver` | ซองลูกธนูขนชาด | equipment | 0.202% | 0.202% | 455 |

## เกณฑ์ส่งต่อเมื่ออนุมัติแล้ว

- สร้าง roster.json และ levels.json จากตารางโดยใช้ id แบบ map slug ไม่ชนรหัสปัจจุบัน รักษาโปรไฟล์รายเลเวลให้ครบและยืนยันจำนวนชนิด 6 ต่อแมพ. สร้างภาพตาม SOP แยก capture ภาพนิ่ง/เคลื่อนไหว/telegraph และ collision; ทดสอบขนาดเทียบ Warrior กับสเกลเดิม. รักษาเท้าติดพื้น เงา และ silhouette แยกอ่านง่ายแม้ซ้อนในฝูง.
- ใช้จุดเกิดปัจจุบันจาก wildCrowdPlans และค่อยเปลี่ยน key รายจุดหลังผ่านภาพ. จุดต้องผ่าน collision/clearance/spawnSafe/gateSafe/การเดินถึงตาม farm-crowd; รักษาระยะ leash และเขตปลอดภัยประตู. รอบเกิด 4 วิ ตาม G6.79 และปรับตัวเดี่ยว/คู่ด้วยระบบเดิม G6.101 หลังตรวจในเกม.
- เทสต์ runtime drop แบบ deterministic: no success, several success, rare tie, hw relic draw, fs exclusive, party personal/random/equal และ item ID ทั้งหมดมีใน catalog/ร้าน. คงตารางเดิมทั้ง raw และ order โดยตรวจเปรียบเทียบ expected coins/100 kill กับฐาน.
- ทดลองจริงเข้าแต่ละแมพจากประตูทั้งสองทาง กด M ตรวจชื่อและระดับ มอน 6 แบบ ป้ายธาตุและ HP/โล่ถูกต้อง ล่า/เก็บของ/ขายได้จริง. วัด TTK และอัตราใช้ยาตาม G6.94, 2 ผู้เล่นจริงและโหลด 30 ผู้เล่นจำลองตาม G18.70 ก่อนเปลี่ยนเพดานผู้เล่น. ไม่อนุมัติค่าพลังใหม่หรือดรอปใหม่จากการทดสอบเพียงอย่างเดียว.

ถัดไป: ให้เจ้าของเลือกภาพต้นแบบทีละแมพ แล้วจองงานแยกสำหรับภาพ/แอนิเมชัน/การเชื่อม runtime และ loot ใหม่ที่ได้รับอนุมัติ. ส่งต่อหัวหน้าโดยอ้าง G6.80, G6.47, G6.48, G6.101, G18.70, G17.3. เอกสารนี้ยังไม่ใช่การติดตั้งมอนใหม่ในเซิร์ฟเวอร์ออนไลน์.
