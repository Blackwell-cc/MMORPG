# G6.80 · ทีมมอนภูเขาและซากนคร — ข้อเสนอ 30 ชนิดใน 5 แมพ

**สถานะ:** ข้อเสนอรอเจ้าของรับแบบ/ค่าสู้/ดรอป ก่อนสร้างภาพหรือเชื่อมเกมจริง · ฐาน main 844e1e63 · เจ้าของงาน Codex / ทีมมอนภูเขาและซากนคร

## สัญญาการออกแบบ

- 6 ชนิดต่อแมพ รูปลักษณ์ ธาตุ ท่าโจมตี HP โล่ ดาเมจ EXP และรายการดรอป รักษาเอกลักษณ์แผนที่และค่าวงจรฟาร์มโดยใช้ชนิดที่ยืมอยู่จริงเป็นแม่แบบ
- ตัวเลขทุกรายเลเวลมาจาก wildSiteDef(site, 4000) บน runtime ณ ฐานนี้ รวมค่า typeId, ขนาด, timing และ drops ไม่เปิดเรทหรือเปลี่ยน schema เพิ่มเอง
- [แผน G6.80](farm-maps-plan.md) · [ตารางจุดเกิดและแม่แบบ](../packages/shared/src/data/wild-crowd.ts) · [ค่าสู้จริง](../packages/shared/src/data/forest-monsters.ts) · [มอนทุ่งใบอ่อน](../packages/shared/src/data/meadow-levels.ts) · [กติกาดรอป](../packages/shared/src/rules/combat.ts) · [รหัสไอเทม](../packages/shared/src/data/items.ts)
- [แบบสมุดดรอป Hollowwood](../data/Monster/loot/hollowwood-01/) · [Forest Stairs](../data/Monster/loot/forest-stairs-01/) · [Caravan Camp](../data/Monster/loot/caravan-camp-01/) · [Windmill](../data/Monster/loot/windmill-bluff-01/) · [ภาพต้นแบบ](../data/Monster/forest-stairs-v1/lineup.png)

## กติกาดรอปและค่าเริ่มต้น

- ทุกตารางยึด G6.46 ได้มากที่สุดหนึ่งชิ้นต่อการฆ่าที่มีสิทธิ์ จำนวนหนึ่งชิ้น กลุ่ม fs/wt/cc/wb/ag ใช้ผลสุ่ม exclusive ตามลำดับ กลุ่ม hw สุ่ม mapRare แบบ exclusive ก่อนสุ่มแถวธรรมดาแยกและเก็บแถวหายากที่สุด กลุ่ม meadow สุ่มแยกทุกแถวและเก็บโอกาสต่ำสุด เสมอกันใช้แถวแรก
- ตารางระบุ % โอกาสแถวจริง → % โอกาสชนะจริงจากการคำนวณตาม rollDrops (ถ้าเท่ากันแสดงค่าเดียว) และ % ไม่ได้ของ
- **ข้อควรระวังตอนเขียนโค้ด:** rollDrops เลือกชนิดสุ่มจาก prefix ของไอเทมแถวแรก การเปลี่ยนเป็นรหัสใหม่โดยไม่ระบุ policy จะเปลี่ยนการสุ่ม ต้องรักษาแม่แบบต้นทางอย่างชัดเจนและตรวจ regression ก่อนสลับ
- ของใหม่ในข้อเสนอ 4 ประเภทตั้งรหัส <species-key>-material, -trade, -collectible, -treasure โดยแทนแถวเดิมหนึ่งต่อหนึ่ง รักษาลำดับ/เรท/วิธีสุ่มเดิม รักษาค่าขนาดกอง/ราคาขายของแม่แบบเดิมเมื่อเจ้าของรับ ส่วนสมุนไพรและอุปกรณ์เดิมคงรหัสเดิมในช่วงแรก
- ของหายาก mapRare เสนอของสะสม 0.01% และอุปกรณ์ตามช่องเดิม 0.05% ในเฉพาะแม่แบบที่มีแถว mapRare อยู่ รักษาไอเทมเดิมจนเจ้าของรับภาพและค่าสู้ ไม่เพิ่มแถวในแม่แบบที่ไม่มี ตัวเลขราคาหรือสเตตัสใหม่ต้องให้เจ้าของรับ

## รายชื่อ 30 ชนิดและถิ่นพบ

ค่าสู้แสดง Lv: HP/โล่/ดาเมจหลัก+ตาม/EXP · จุดพบเป็น (x,y) ของ habitat เดิมในหน่วยโลก px · ระดับธาตุใช้ของระบบปัจจุบัน

### เนินเหมยชายสน · plum-ridge-01 · Lv 12–16

สีประจำแมพ ชมพูเหมยอ่อน เขียวสน น้ำตาลไม้ · มอนต้นทาง 99 ตัวตามข้อมูลปัจจุบัน · mapRare ที่เสนอ จี้กลีบเหมยเก้าฤดู / มงกุฎเหมยเหมันต์

| รหัสเสนอ · ชื่อไทย / อังกฤษ | เลเวล · ธาตุ | แม่แบบค่าสู้รายระดับ | ภาพและพฤติกรรม | จุดพบเดิม · จำนวนมอนเดิม |
|---|---|---|---|---|
| plum-seed-snapper · เมล็ดเหมยจอมงับ / Plum Seed Snapper | 12 · plant | thorn-chestnut<br>12: 457/150/22+0/44 | เมล็ดกลมมีตะเข็บแยก กลีบเหมยซ้อนบนหัว กิ่งเล็กเป็นเท้า สะบัดกลีบแล้วงับเป็นกรวย<br>รัศมี 19 px · สเกลเป้าประมาณ 0.58× Warrior · cone 102 px · ง้าง 620 ms · คูลดาวน์ 1350 ms · BREAK 1100 ms | (6718,1245) / (6797,3335) · 17 |
| pine-bandit-marten · เพียงพอนโจรสน / Pine Bandit Marten | 12 · normal | rookie-goblin<br>12: 447/146/22+0/43 | เพียงพอนตัวเตี้ยขนสีน้ำผึ้ง หางสนหนา สวมใบสนเป็นเกราะไหล่ ยกไม้สนฟาด<br>รัศมี 22 px · สเกลเป้าประมาณ 0.69× Warrior · cone 98 px · ง้าง 470 ms · คูลดาวน์ 1300 ms · BREAK 1050 ms | (5533,889) / (4742,534) · 9 |
| plum-silk-darter · ผีเสื้อไหมเหมย / Plum Silk Darter | 13 · wind | longwing-hornet<br>13: 483/148/23+0/46 | แมลงปีกกว้างรูปกลีบชมพูสามเหลี่ยม ลำตัวขาว ตีปีกนิ่งก่อนพุ่งตรง<br>รัศมี 17 px · สเกลเป้าประมาณ 0.53× Warrior · rect 215 px · ง้าง 500 ms · คูลดาวน์ 1170 ms · BREAK 950 ms | (5928,2757) / (4900,3201) · 18 |
| pine-shell-snail · หอยทากเปลือกสน / Pine Shell Snail | 14 · plant | log-grub<br>14: 544/190/28+0/53 | หอยทรงเตี้ยเปลือกเป็นวงเปลือกสนมอส หนวดหดก่อนกวาดเปลือกเป็นวง<br>รัศมี 21 px · สเกลเป้าประมาณ 0.65× Warrior · circle 145 px · ง้าง 880 ms · คูลดาวน์ 1640 ms · BREAK 1200 ms | (3952,2445) / (3557,1334) · 20 |
| plum-root-jackal · สุนัขจิ้งจอกรากเหมย / Plum Root Jackal | 15, 16 · plant | maple-fang<br>15: 602/176/22+12/58<br>16: 649/186/24+13/61 | สัตว์สี่ขาทรงเรียวหูยาว กิ่งเหมยที่หางและรากหุ้มเท้า งับแล้วตวัดรากซ้ำ<br>รัศมี 26 px · สเกลเป้าประมาณ 0.80× Warrior · cone 145 px · ง้าง 680 ms · คูลดาวน์ 2000 ms · BREAK 1050 ms | (1186,3201) / (1423,2668) · 17 |
| blossom-stump · ตอไม้ดอกเหมย / Blossom Stump | 16 · plant | stairs-hidden-pear<br>16: 649/186/32+0/61 | ตอไม้ตั้งสองขา ดอกเหมยบังตา เปลือกแยกเป็นปาก หดกลีบก่อนชกกวาด<br>รัศมี 19 px · สเกลเป้าประมาณ 0.60× Warrior · cone 130 px · ง้าง 780 ms · คูลดาวน์ 2100 ms · BREAK 1200 ms | (2529,2134) / (1976,1334) · 18 |

#### สมุดดรอป เนินเหมยชายสน

รหัสไอเทมในแถวต้นทางตรวจจาก ITEM_TYPES แล้ว รหัสท้องถิ่นใหม่ใช้หลังอนุมัติเท่านั้น

| มอนเสนอ · วิธีสุ่มต้นทาง | วัตถุดิบ/ของขาย/ของสะสม/แรร์ใหม่ (รหัสเดิม → ชื่อเสนอ) พร้อมเรท | ของเดิมและเรท | ไม่ดรอป |
|---|---|---|---|
| เมล็ดเหมยจอมงับ · hollowwood | hw-thorn-chestnut-material → เนื้อเมล็ดเหมย 73% → 41.5675%<br>hw-thorn-chestnut-trade → กลีบเหมยแห้ง 15% → 14.3551%<br>hw-thorn-chestnut-collectible → เมล็ดเหมยสองสี 3% → 2.9598%<br>hw-thorn-chestnut-treasure → แก่นเหมยอัญมณี 0.3% → 0.2998% | hw-starbloom 30% → 24.4036%<br>hw-burr-knees 0.9835% → 0.98%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01% | 15.3743% |
| เพียงพอนโจรสน · independent | meadow.old-cloth → เศษขนสน 81.684% → 41.8564%<br>meadow.copper-button → ลูกสนจิ๋ว 15.1701% → 14.4266%<br>meadow.camp-pin → เครื่องหมายโจรสน 3.033% → 2.9746%<br>meadow.silver-badge → กระดิ่งสนเงิน 0.302% → 0.2999% | herb.bluebell 36.4813% → 29.4303%<br>weapon.tracker-sword 0.2257% → 0.2256%<br>weapon.acorn-bow 0.2262% → 0.2256%<br>weapon.leaf-staff 0.2268% → 0.2256%<br>hat.oak-guard 0.3031% → 0.3%<br>hat.spore-sage 0.304% → 0.3%<br>hat.ranger-leaf 0.305% → 0.3%<br>ring.amber 0.05% | 9.3855% |
| ผีเสื้อไหมเหมย · hollowwood | hw-longwing-hornet-material → ไหมกลีบเหมย 77% → 42.6831%<br>hw-longwing-hornet-trade → เกสรเหมย 15% → 14.3856%<br>hw-longwing-hornet-collectible → เกล็ดปีกเหมย 3% → 2.9661%<br>hw-longwing-hornet-treasure → ปีกไหมแสงเช้า 0.3% → 0.2998% | hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-falls-orchid 32% → 26.0859%<br>hw-wasp-foil 0.3864% → 0.385%<br>hw-amberwing-bow 0.3879% → 0.385% | 12.7495% |
| หอยทากเปลือกสน · hollowwood | hw-log-grub-material → เปลือกสนอ่อน 82.9121% → 42.148%<br>hw-log-grub-trade → ยางสน 15.1906% → 14.3478%<br>hw-log-grub-collectible → เกลียวสนหยก 3.037% → 2.9583%<br>hw-log-grub-treasure → เกลียวสนอายุร้อยปี 0.3% → 0.2998% | hw-starbloom 36.5393% → 29.2695%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-log-buckler 0.3312% → 0.33%<br>hw-silk-knot 0.3752% → 0.37%<br>hw-mossring-book 0.3323% → 0.33%<br>hw-maple-legs 0.4275% → 0.42%<br>hw-maple-quiver 0.3637% → 0.36%<br>hw-slate-legs 0.4293% → 0.42% | 8.6866% |
| สุนัขจิ้งจอกรากเหมย · hollowwood | hw-maple-fang-material → รากเหมยแดง 85.8578% → 40.3964%<br>hw-maple-fang-trade → เกสรขนเหมย 15.259% → 14.3148%<br>hw-maple-fang-collectible → เขี้ยวรากเหมย 3.0502% → 2.9515%<br>hw-maple-fang-treasure → แก้วเขี้ยวเหมย 0.3% → 0.2975% | hw-starbloom 40.8151% → 32.4469%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-maple-saber 0.2757% → 0.275%<br>hw-scarlet-mantle 0.5141% → 0.5%<br>hw-maple-bow 0.2765% → 0.275%<br>hw-maple-staff 0.209% → 0.2089%<br>hw-maple-helm 0.3034% → 0.3%<br>hw-maple-hat 0.3043% → 0.3%<br>hw-maple-hood 0.3052% → 0.3%<br>hw-maple-wall 0.3674% → 0.36%<br>hw-maple-book 0.3688% → 0.36% | 6.654% |
| ตอไม้ดอกเหมย · exclusive | fs-hidden-pear-treasure → หัวใจตอไม้เหมย 0.3%<br>fs-hidden-pear-collectible → แกนตอมีลาย 3%<br>fs-hidden-pear-trade → ดอกเหมยบาน 14%<br>fs-hidden-pear-material → เสี้ยนไม้เหมย 38% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-maple-band 0.68%<br>hw-starbloom 31% | 12.96% |

### ซากนครสุริยศิลา · sun-ruins-01 · Lv 14–18

สีประจำแมพ ศิลาทราย ทองหม่น เขียวมอส น้ำเงินหิน · มอนต้นทาง 107 ตัวตามข้อมูลปัจจุบัน · mapRare ที่เสนอ เหรียญดวงตะวันสาบสูญ / มงกุฎสุริยศิลา

| รหัสเสนอ · ชื่อไทย / อังกฤษ | เลเวล · ธาตุ | แม่แบบค่าสู้รายระดับ | ภาพและพฤติกรรม | จุดพบเดิม · จำนวนมอนเดิม |
|---|---|---|---|---|
| mosaic-scarab · ด้วงโมเสกโบราณ / Mosaic Scarab | 14, 15 · plant | log-grub<br>14: 544/190/28+0/53<br>15: 590/200/30+0/56 | ด้วงเกราะกระเบื้องโค้งเตี้ย มีลายแสงทองที่ท้อง ยกฝาปีกแล้วกระแทกรอบตัว<br>รัศมี 21 px · สเกลเป้าประมาณ 0.65× Warrior · circle 145 px · ง้าง 880 ms · คูลดาวน์ 1640 ms · BREAK 1200 ms | (5967,1119) / (5825,2877) · 19 |
| ruin-guardian-armadillo · อาร์มาดิลโลศิลา / Ruin Guardian Armadillo | 15, 16 · earth | slate-pangolin<br>15: 581/238/31+0/59<br>16: 628/251/33+0/62 | สัตว์หินทรายร่องสลัก แผ่นหลังซ้อนแบบศิลานคร งอเกราะแล้วกลิ้งแนวตรง<br>รัศมี 24 px · สเกลเป้าประมาณ 0.76× Warrior · rect 280 px · ง้าง 950 ms · คูลดาวน์ 2180 ms · BREAK 1300 ms | (5115,799) / (4973,2717) · 22 |
| ivy-statue-hound · สุนัขรูปปั้นเถาวัลย์ / Ivy Statue Hound | 16, 17 · plant | maple-fang<br>16: 649/186/24+13/61<br>17: 697/196/26+14/64 | สุนัขสี่ขาทรงรูปปั้นมอสและเถาวัลย์ห้อยคอ ตวัดเถาวัลย์ตามหลังงับ<br>รัศมี 26 px · สเกลเป้าประมาณ 0.80× Warrior · cone 145 px · ง้าง 680 ms · คูลดาวน์ 2000 ms · BREAK 1050 ms | (3907,599) / (3197,799) · 14 |
| reliquary-fox · จิ้งจอกตลับตรา / Reliquary Fox | 16, 17 · normal | stairs-ringtail-civet<br>16: 640/180/28+0/61<br>17: 688/190/30+0/64 | จิ้งจอกหูใหญ่หางพู่ คาบตลับเล็กติดคอ บิดตัวแล้วใช้หางตบกรวย<br>รัศมี 22 px · สเกลเป้าประมาณ 0.68× Warrior · cone 138 px · ง้าง 560 ms · คูลดาวน์ 1720 ms · BREAK 1100 ms | (3907,2478) / (2984,2997) · 20 |
| cistern-eel · ปลาไหลบ่อสุริยะ / Cistern Eel | 17, 18 · water | stairs-wavefin-viper<br>17: 692/202/24+15/65<br>18: 741/212/26+16/68 | ปลาไหลลอยต่ำทรงคดสีน้ำเงินขอบทอง ครีบแผ่นหิน เปิดปากพ่นน้ำแล้วซัดคลื่นตาม<br>รัศมี 25 px · สเกลเป้าประมาณ 0.78× Warrior · rect 220 px · ง้าง 720 ms · คูลดาวน์ 2250 ms · BREAK 1150 ms | (2131,2478) / (1421,2877) · 20 |
| sun-arch-kestrel · เหยี่ยวซุ้มสุริยะ / Sun Arch Kestrel | 18 · wind | stairs-gale-hawk<br>18: 750/194/39+0/68 | เหยี่ยวปีกงุ้มทรงซุ้มศิลา ขนแซมขอบทอง หุบปีกแล้วโฉบทางตรง<br>รัศมี 28 px · สเกลเป้าประมาณ 0.86× Warrior · rect 300 px · ง้าง 850 ms · คูลดาวน์ 2100 ms · BREAK 1150 ms | (852,999) / (1776,599) · 12 |

#### สมุดดรอป ซากนครสุริยศิลา

รหัสไอเทมในแถวต้นทางตรวจจาก ITEM_TYPES แล้ว รหัสท้องถิ่นใหม่ใช้หลังอนุมัติเท่านั้น

| มอนเสนอ · วิธีสุ่มต้นทาง | วัตถุดิบ/ของขาย/ของสะสม/แรร์ใหม่ (รหัสเดิม → ชื่อเสนอ) พร้อมเรท | ของเดิมและเรท | ไม่ดรอป |
|---|---|---|---|
| ด้วงโมเสกโบราณ · hollowwood | hw-log-grub-material → กระเบื้องด้วง 82.9121% → 42.148%<br>hw-log-grub-trade → ฝาปีกสลัก 15.1906% → 14.3478%<br>hw-log-grub-collectible → กระเบื้องสุริยะ 3.037% → 2.9583%<br>hw-log-grub-treasure → โมเสกทองบริสุทธิ์ 0.3% → 0.2998% | hw-starbloom 36.5393% → 29.2695%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-log-buckler 0.3312% → 0.33%<br>hw-silk-knot 0.3752% → 0.37%<br>hw-mossring-book 0.3323% → 0.33%<br>hw-maple-legs 0.4275% → 0.42%<br>hw-maple-quiver 0.3637% → 0.36%<br>hw-slate-legs 0.4293% → 0.42% | 8.6866% |
| อาร์มาดิลโลศิลา · hollowwood | hw-slate-pangolin-material → เกราะศิลาทราย 87.7417% → 41.8518%<br>hw-slate-pangolin-trade → ผงศิลาทราย 15.4397% → 14.3521%<br>hw-slate-pangolin-collectible → รอยสลักโบราณ 3.0852% → 2.9592%<br>hw-slate-pangolin-treasure → แผ่นศิลาดวงตะวัน 0.3025% → 0.2998% | hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-falls-orchid 39.3174% → 30.905%<br>hw-shale-wall 0.5106% → 0.5%<br>hw-slate-book 0.5133% → 0.5%<br>hw-slate-helm 0.3036% → 0.3%<br>hw-slate-hat 0.3045% → 0.3%<br>hw-slate-hood 0.3055% → 0.3%<br>hw-slate-body 0.5159% → 0.5%<br>hw-slate-saber 0.2752% → 0.275%<br>hw-slate-staff 0.2759% → 0.275%<br>hw-slate-bow 0.2767% → 0.275%<br>hw-slate-quiver 0.5186% → 0.5% | 5.8471% |
| สุนัขรูปปั้นเถาวัลย์ · hollowwood | hw-maple-fang-material → เถาวัลย์ศิลา 85.8578% → 40.3964%<br>hw-maple-fang-trade → มอสโบราณ 15.259% → 14.3148%<br>hw-maple-fang-collectible → เศษตรารูปปั้น 3.0502% → 2.9515%<br>hw-maple-fang-treasure → หัวใจศิลาเถา 0.3% → 0.2975% | hw-starbloom 40.8151% → 32.4469%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-maple-saber 0.2757% → 0.275%<br>hw-scarlet-mantle 0.5141% → 0.5%<br>hw-maple-bow 0.2765% → 0.275%<br>hw-maple-staff 0.209% → 0.2089%<br>hw-maple-helm 0.3034% → 0.3%<br>hw-maple-hat 0.3043% → 0.3%<br>hw-maple-hood 0.3052% → 0.3%<br>hw-maple-wall 0.3674% → 0.36%<br>hw-maple-book 0.3688% → 0.36% | 6.654% |
| จิ้งจอกตลับตรา · exclusive | fs-ringtail-civet-treasure → ตลับตราราชา 0.3%<br>fs-ringtail-civet-collectible → ตราดวงอาทิตย์ 3%<br>fs-ringtail-civet-trade → เศษตลับ 14%<br>fs-ringtail-civet-material → ขนจิ้งจอกฝุ่น 37% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-ember-blade 0.187%<br>fs-ember-staff 0.187%<br>fs-ember-bow 0.187%<br>fs-maple-legs 0.55%<br>hw-starbloom 31%<br>fs-ember-quiver 0.2024% | 13.3266% |
| ปลาไหลบ่อสุริยะ · exclusive | fs-wavefin-viper-treasure → ไข่มุกบ่อสุริยะ 0.3%<br>fs-wavefin-viper-collectible → ครีบลายตะวัน 3%<br>fs-wavefin-viper-trade → หยดน้ำศิลา 14%<br>fs-wavefin-viper-material → เกล็ดปลาไหล 37% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-slate-vest 0.42%<br>fs-tide-wall 0.42%<br>fs-tide-book 0.42%<br>hw-falls-orchid 31% | 13.38% |
| เหยี่ยวซุ้มสุริยะ · exclusive | fs-gale-hawk-treasure → ปีกทองโบราณ 0.3%<br>fs-gale-hawk-collectible → ขนนกสุริยะ 3%<br>fs-gale-hawk-trade → เศษขนศิลา 14%<br>fs-gale-hawk-material → ขนเหยี่ยวทอง 36% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-solar-blade 0.187%<br>fs-solar-staff 0.187%<br>fs-solar-bow 0.187%<br>fs-slate-legs 0.43%<br>hw-falls-orchid 31%<br>fs-solar-quiver 0.2024% | 14.4466% |

### ป่าพฤกษาบรรพกาล · wildwood-01 · Lv 16–20

สีประจำแมพ หยกเข้ม เขียวเฟิร์น น้ำตาลราก ส้มเห็ด · มอนต้นทาง 108 ตัวตามข้อมูลปัจจุบัน · mapRare ที่เสนอ เมล็ดไม้พันปี / หน้ากากวิญญาณวนา

| รหัสเสนอ · ชื่อไทย / อังกฤษ | เลเวล · ธาตุ | แม่แบบค่าสู้รายระดับ | ภาพและพฤติกรรม | จุดพบเดิม · จำนวนมอนเดิม |
|---|---|---|---|---|
| fern-maw-panther · เสือดำเขี้ยวเฟิร์น / Fern Maw Panther | 16, 17 · plant | maple-fang<br>16: 649/186/24+13/61<br>17: 697/196/26+14/64 | แมวป่าสีเขียวเข้มทรงล่ำ ใบเฟิร์นเป็นแผงคอ งับแล้วรากหางตวัดซ้ำ<br>รัศมี 26 px · สเกลเป้าประมาณ 0.80× Warrior · cone 145 px · ง้าง 680 ms · คูลดาวน์ 2000 ms · BREAK 1050 ms | (8669,1701) / (8669,4253) · 21 |
| ancient-spore-pod · ฝักสปอร์ยักษ์ / Ancient Spore Pod | 17 · plant | stairs-hidden-pear<br>17: 697/196/34+0/64 | ฝักเห็ดยาวอวบมีฝาปิดและขาสั้นสองข้าง งุ้มตัวก่อนกวาดปากกรวย<br>รัศมี 19 px · สเกลเป้าประมาณ 0.60× Warrior · cone 130 px · ง้าง 780 ms · คูลดาวน์ 2100 ms · BREAK 1200 ms | (7258,3515) / (6250,4253) · 22 |
| canopy-glider · กระรอกบินยอดไม้ / Canopy Glider | 18, 19 · wind | stairs-gale-hawk<br>18: 750/194/39+0/68<br>19: 800/204/41+0/71 | สัตว์ร่อนตัวแบน ขอบพังผืดเป็นใบไม้ หางใบยาว รวบเยื่อแล้วพุ่งตรง<br>รัศมี 28 px · สเกลเป้าประมาณ 0.86× Warrior · rect 300 px · ง้าง 850 ms · คูลดาวน์ 2100 ms · BREAK 1150 ms | (7560,1134) / (6048,851) · 21 |
| spring-neck-newt · ซาลาแมนเดอร์ธารต้นน้ำ / Spring Neck Newt | 19 · water | stairs-wavefin-viper<br>19: 791/222/28+17/71 | ตัวสี่ขาต่ำพัดครีบรอบคอสีน้ำฟ้า หางยาวหักมุม พ่นน้ำแล้วกวาดคลื่นตาม<br>รัศมี 25 px · สเกลเป้าประมาณ 0.78× Warrior · rect 220 px · ง้าง 720 ms · คูลดาวน์ 2250 ms · BREAK 1150 ms | (2016,1418) / (3024,1134) · 13 |
| sunseed-boar · หมูป่าเมล็ดไฟ / Sunseed Boar | 19, 20 · fire | stairs-ember-squirrel<br>19: 806/210/35+10/72<br>20: 857/220/37+11/75 | หมูป่าทรงป้อม ขนเป็นเมล็ดสีส้มที่แผงหลัง สะบัดหัวแล้วส่งประกายตาม<br>รัศมี 26 px · สเกลเป้าประมาณ 0.80× Warrior · cone 162 px · ง้าง 700 ms · คูลดาวน์ 1950 ms · BREAK 1100 ms | (2520,3969) / (4032,4536) · 15 |
| ancient-root-stag · กวางเขารากพันปี / Ancient Root Stag | 20 · earth | stairs-sunhorn-ram<br>20: 838/283/47+0/79 | กวางหินสี่ขาทรงแน่น เขารากแตกแขนงมีมอส ขูดเท้าก่อนพุ่งตรง<br>รัศมี 31 px · สเกลเป้าประมาณ 0.98× Warrior · rect 295 px · ง้าง 1050 ms · คูลดาวน์ 2500 ms · BREAK 1350 ms | (706,2722) / (1008,3515) · 16 |

#### สมุดดรอป ป่าพฤกษาบรรพกาล

รหัสไอเทมในแถวต้นทางตรวจจาก ITEM_TYPES แล้ว รหัสท้องถิ่นใหม่ใช้หลังอนุมัติเท่านั้น

| มอนเสนอ · วิธีสุ่มต้นทาง | วัตถุดิบ/ของขาย/ของสะสม/แรร์ใหม่ (รหัสเดิม → ชื่อเสนอ) พร้อมเรท | ของเดิมและเรท | ไม่ดรอป |
|---|---|---|---|
| เสือดำเขี้ยวเฟิร์น · hollowwood | hw-maple-fang-material → รากเฟิร์น 85.8578% → 40.3964%<br>hw-maple-fang-trade → ฝุ่นขนพฤกษา 15.259% → 14.3148%<br>hw-maple-fang-collectible → เขี้ยวเฟิร์น 3.0502% → 2.9515%<br>hw-maple-fang-treasure → แก้วเขี้ยวพฤกษา 0.3% → 0.2975% | hw-starbloom 40.8151% → 32.4469%<br>hw-moss-crown 0.05%<br>hw-gate-lantern 0.01%<br>hw-maple-saber 0.2757% → 0.275%<br>hw-scarlet-mantle 0.5141% → 0.5%<br>hw-maple-bow 0.2765% → 0.275%<br>hw-maple-staff 0.209% → 0.2089%<br>hw-maple-helm 0.3034% → 0.3%<br>hw-maple-hat 0.3043% → 0.3%<br>hw-maple-hood 0.3052% → 0.3%<br>hw-maple-wall 0.3674% → 0.36%<br>hw-maple-book 0.3688% → 0.36% | 6.654% |
| ฝักสปอร์ยักษ์ · exclusive | fs-hidden-pear-treasure → สปอร์ฟอสซิล 0.3%<br>fs-hidden-pear-collectible → สปอร์ลายไม้ 3%<br>fs-hidden-pear-trade → เส้นใยฝัก 14%<br>fs-hidden-pear-material → ฝักสปอร์ 38% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-maple-band 0.68%<br>hw-starbloom 31% | 12.96% |
| กระรอกบินยอดไม้ · exclusive | fs-gale-hawk-treasure → แผ่นปีกวนา 0.3%<br>fs-gale-hawk-collectible → เยื่อปีกมรกต 3%<br>fs-gale-hawk-trade → ใบไม้สูง 14%<br>fs-gale-hawk-material → เยื่อปีกยอดไม้ 36% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-solar-blade 0.187%<br>fs-solar-staff 0.187%<br>fs-solar-bow 0.187%<br>fs-slate-legs 0.43%<br>hw-falls-orchid 31%<br>fs-solar-quiver 0.2024% | 14.4466% |
| ซาลาแมนเดอร์ธารต้นน้ำ · exclusive | fs-wavefin-viper-treasure → ผลึกธารต้นน้ำ 0.3%<br>fs-wavefin-viper-collectible → เกล็ดบ่อมรกต 3%<br>fs-wavefin-viper-trade → เมือกธาร 14%<br>fs-wavefin-viper-material → ครีบซาลาแมนเดอร์ 37% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-slate-vest 0.42%<br>fs-tide-wall 0.42%<br>fs-tide-book 0.42%<br>hw-falls-orchid 31% | 13.38% |
| หมูป่าเมล็ดไฟ · exclusive | fs-ember-squirrel-treasure → หัวใจเมล็ดสุริยะ 0.3%<br>fs-ember-squirrel-collectible → เมล็ดไฟคู่ 3%<br>fs-ember-squirrel-trade → ขนป่าอุ่น 14%<br>fs-ember-squirrel-material → เมล็ดไฟป่า 36% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-ember-blade 0.275%<br>fs-ember-staff 0.275%<br>fs-ember-bow 0.275%<br>hw-starbloom 31%<br>fs-ember-helm 0.3812%<br>fs-ember-hat 0.3812%<br>fs-ember-hood 0.3812% | 13.6713% |
| กวางเขารากพันปี · exclusive | fs-sunhorn-ram-treasure → แกนรากพันปี 0.3%<br>fs-sunhorn-ram-collectible → เขารากดึกดำบรรพ์ 3%<br>fs-sunhorn-ram-trade → มอสเขากวาง 14%<br>fs-sunhorn-ram-material → แผ่นรากพันปี 35% | fs-noon-core 0.01%<br>fs-sun-band 0.05%<br>fs-solar-blade 0.275%<br>fs-solar-staff 0.275%<br>fs-solar-bow 0.275%<br>fs-slate-helm 0.35%<br>hw-falls-orchid 31%<br>fs-solar-helm 0.345%<br>fs-solar-hat 0.345%<br>fs-solar-hood 0.345% | 14.4301% |

### ที่ราบอัสนีบาต · thunder-plateau-01 · Lv 27–32

สีประจำแมพ ทองหญ้า เทาหินผา ม่วงหมอก ฟ้าอมขาว · มอนต้นทาง 211 ตัวตามข้อมูลปัจจุบัน · mapRare ที่เสนอ ลูกแก้วอัสนีจิ๋ว / รัดเกล้าพายุผา

| รหัสเสนอ · ชื่อไทย / อังกฤษ | เลเวล · ธาตุ | แม่แบบค่าสู้รายระดับ | ภาพและพฤติกรรม | จุดพบเดิม · จำนวนมอนเดิม |
|---|---|---|---|---|
| storm-grass-hare · กระต่ายหญ้าพายุ / Storm Grass Hare | 27, 28 · normal | camp-provision-rat<br>27: 1198/288/52+0/97<br>28: 1257/298/54+0/100 | กระต่ายหูพับตัวเตี้ย มีหญ้าทองม้วนเป็นปลอกคอ กวาดหน้าด้วยหูหลังย่อตัว<br>รัศมี 23 px · สเกลเป้าประมาณ 0.72× Warrior · cone 118 px · ง้าง 700 ms · คูลดาวน์ 2650 ms · BREAK 1250 ms | (2712,482) / (4424,562) · 25 |
| storm-vane-drake · มังกรแผงหันลม / Storm Vane Drake | 29, 30 · wind | camp-gale-wheel<br>29: 1388/324/60+0/110<br>30: 1450/335/62+0/113 | มังกรเล็กทรงลิ่มปีกใบพัดหิน หางสองง่าม เรียงปีกก่อนโฉบเส้นตรง<br>รัศมี 29 px · สเกลเป้าประมาณ 0.90× Warrior · rect 315 px · ง้าง 800 ms · คูลดาวน์ 2100 ms · BREAK 1200 ms | (856,803) / (1855,1606) · 32 |
| stormbloom-crawler · ดอกพายุเดินได้ / Stormbloom Crawler | 28, 29 · plant | camp-pollen-maw<br>28: 1308/313/58+0/105<br>29: 1369/324/60+0/108 | พุ่มดอกหัวกรวยปากบาน มีรากเดินหลายขา กลีบหดแล้วงับกรวย<br>รัศมี 27 px · สเกลเป้าประมาณ 0.83× Warrior · cone 156 px · ง้าง 850 ms · คูลดาวน์ 2400 ms · BREAK 1250 ms | (856,3131) / (2498,3291) · 42 |
| mesa-horn-beast · อสูรเขาเมซา / Mesa Horn Beast | 30, 31 · earth | camp-red-bluff-bison<br>30: 1424/468/68+0/119<br>31: 1488/484/70+0/122 | สัตว์หนักสี่ขาเขาแบนซ้อนชั้นดั่งหน้าผา สะสมแรงแล้วกวาดเขากรวย<br>รัศมี 35 px · สเกลเป้าประมาณ 1.10× Warrior · cone 185 px · ง้าง 1150 ms · คูลดาวน์ 2450 ms · BREAK 1450 ms | (3568,2208) / (4424,2810) · 45 |
| storm-cinder-warden · ผู้เฝ้าถ่านฟ้าผ่า / Storm Cinder Warden | 30 · fire | camp-coal-pot<br>30: 1401/398/65+0/114 | โกเลมหินดำหัวแยกปากทรงเตาถ่านคล้ายก้อนเมฆ เรืองแสงส้มก่อนปะทุกรวย<br>รัศมี 28 px · สเกลเป้าประมาณ 0.87× Warrior · cone 180 px · ง้าง 950 ms · คูลดาวน์ 2400 ms · BREAK 1250 ms | (6066,2730) / (5352,3412) · 37 |
| archstone-monitor · ตะกวดศิลาซุ้มประตู / Archstone Monitor | 31, 32 · earth | mill-shale-gecko<br>31: 1530/438/65+0/120<br>32: 1596/452/67+0/123 | ตะกวดลำตัวแบนเกล็ดเทารอยแตก พัดหางทรงซุ้มศิลาก่อนกวาดครึ่งวง<br>รัศมี 26 px · สเกลเป้าประมาณ 0.81× Warrior · cone 163 px · ง้าง 950 ms · คูลดาวน์ 2450 ms · BREAK 1300 ms | (5709,803) / (6422,1806) · 30 |

#### สมุดดรอป ที่ราบอัสนีบาต

รหัสไอเทมในแถวต้นทางตรวจจาก ITEM_TYPES แล้ว รหัสท้องถิ่นใหม่ใช้หลังอนุมัติเท่านั้น

| มอนเสนอ · วิธีสุ่มต้นทาง | วัตถุดิบ/ของขาย/ของสะสม/แรร์ใหม่ (รหัสเดิม → ชื่อเสนอ) พร้อมเรท | ของเดิมและเรท | ไม่ดรอป |
|---|---|---|---|
| กระต่ายหญ้าพายุ · exclusive | cc-provision-rat-material → ขนกระต่ายพายุ 38%<br>cc-provision-rat-trade → หญ้าพายุแห้ง 14%<br>cc-provision-rat-collectible → หูหญ้าสีเงิน 3%<br>cc-provision-rat-treasure → แก้วหญ้าพายุ 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-crest 0.76%<br>hw-starbloom 30%<br>cc-guard-hood 0.2899% | 13.5901% |
| มังกรแผงหันลม · exclusive | cc-gale-wheel-material → เศษแผงลม 38%<br>cc-gale-wheel-trade → เกล็ดวายุ 14%<br>cc-gale-wheel-collectible → แกนแผงพายุ 3%<br>cc-gale-wheel-treasure → ใบพัดผลึกพายุ 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-bow 0.246%<br>cc-legs 0.38%<br>hw-falls-orchid 30%<br>cc-guard-quiver 0.222% | 13.792% |
| ดอกพายุเดินได้ · exclusive | cc-pollen-maw-material → กลีบดอกพายุ 38%<br>cc-pollen-maw-trade → เกสรหญ้าทอง 14%<br>cc-pollen-maw-collectible → ดอกพายุผลึก 3%<br>cc-pollen-maw-treasure → แก่นดอกอัสนี 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-book 0.302%<br>hw-falls-orchid 30% | 14.338% |
| อสูรเขาเมซา · exclusive | cc-red-bluff-bison-material → เศษเขาเมซา 38%<br>cc-red-bluff-bison-trade → ผงหินเมซา 14%<br>cc-red-bluff-bison-collectible → เขาผาสีทอง 3%<br>cc-red-bluff-bison-treasure → ศิลาเขาโบราณ 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-saber 0.25%<br>cc-staff 0.25%<br>cc-bow 0.25%<br>cc-wall 0.302%<br>hw-starbloom 30%<br>cc-guard-helm 0.2014% | 13.3866% |
| ผู้เฝ้าถ่านฟ้าผ่า · exclusive | cc-coal-pot-material → ถ่านฟ้าผ่า 38%<br>cc-coal-pot-trade → ผงถ่านร้อน 14%<br>cc-coal-pot-collectible → เศษถ่านอัญมณี 3%<br>cc-coal-pot-treasure → หัวใจถ่านพายุ 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-saber 0.335%<br>cc-coat 0.52%<br>hw-starbloom 30% | 13.785% |
| ตะกวดศิลาซุ้มประตู · exclusive | wb-shale-gecko-material → เกล็ดซุ้มศิลา 38%<br>wb-shale-gecko-trade → หินรอยแตก 14%<br>wb-shale-gecko-collectible → เกล็ดฟ้าสะท้อน 3%<br>wb-shale-gecko-treasure → แก่นศิลาพายุ 0.3% | wb-mill 0.01%<br>wb-diadem 0.05%<br>wb-legs 0.46%<br>hw-falls-orchid 30% | 14.18% |

### ลานผาอัคนี · embercliff-flats-01 · Lv 30–35

สีประจำแมพ แดงอิฐ ดำออบซิเดียน ส้มลาวา ฟ้าน้ำเย็น · มอนต้นทาง 183 ตัวตามข้อมูลปัจจุบัน · mapRare ที่เสนอ ลูกแก้วลาวาเก่า / มงกุฎแก่นผาอัคนี

| รหัสเสนอ · ชื่อไทย / อังกฤษ | เลเวล · ธาตุ | แม่แบบค่าสู้รายระดับ | ภาพและพฤติกรรม | จุดพบเดิม · จำนวนมอนเดิม |
|---|---|---|---|---|
| basalt-shell-tortoise · เต่ากระดองบะซอลต์ / Basalt Shell Tortoise | 30, 31 · earth | camp-red-bluff-bison<br>30: 1424/468/68+0/119<br>31: 1488/484/70+0/122 | เต่ากระดองหินดำแตกเป็นช่องลาวา ยื่นขาหน้าคู่ก่อนกวาดกรวย<br>รัศมี 35 px · สเกลเป้าประมาณ 1.10× Warrior · cone 185 px · ง้าง 1150 ms · คูลดาวน์ 2450 ms · BREAK 1450 ms | (6298,1296) / (6144,3110) · 49 |
| slag-mouth-golem · โกเลมปากตะกรัน / Slag Mouth Golem | 30 · fire | camp-coal-pot<br>30: 1401/398/65+0/114 | หินหลอมทรงป้อมหัวกลม ปากช่องเตาหลอม ยืดแขนหินก่อนพ่นไฟกรวย<br>รัศมี 28 px · สเกลเป้าประมาณ 0.87× Warrior · cone 180 px · ง้าง 950 ms · คูลดาวน์ 2400 ms · BREAK 1250 ms | (5530,2160) / (4762,3370) · 37 |
| obsidian-tail-lizard · จิ้งเหลนหางออบซิเดียน / Obsidian Tail Lizard | 32, 33 · earth | mill-shale-gecko<br>32: 1596/452/67+0/123<br>33: 1663/466/69+0/126 | จิ้งเหลนสี่ขาหัวกว้างหางยาวเป็นแท่งแก้วดำแตกเงา กางเท้าแล้วกวาดหาง<br>รัศมี 26 px · สเกลเป้าประมาณ 0.81× Warrior · cone 163 px · ง้าง 950 ms · คูลดาวน์ 2450 ms · BREAK 1300 ms | (4224,1728) / (3456,2592) · 22 |
| ash-vine-crab · ปูหนามเถ้าภูไฟ / Ash Vine Crab | 33, 34 · plant | mill-samara-scorpion<br>33: 1706/427/70+0/127<br>34: 1775/440/72+0/130 | ปูทรงกว้างสีเทา ก้ามเป็นหนามพืชแห้งคู่ มีเศษเถ้าบนหลัง กางก้ามแล้วหนีบกรวย<br>รัศมี 28 px · สเกลเป้าประมาณ 0.88× Warrior · cone 152 px · ง้าง 850 ms · คูลดาวน์ 2400 ms · BREAK 1250 ms | (2458,3672) / (1920,2160) · 28 |
| thermal-ray · กระเบนลมร้อน / Thermal Ray | 34, 35 · wind | mill-wind-kite<br>34: 1794/403/73+0/131<br>35: 1864/415/75+0/134 | กระเบนร่อนแผ่นสามเหลี่ยมขอบวงไฟหม่น พู่ควันเหนือหาง พับปีกก่อนโฉบเส้นตรง<br>รัศมี 31 px · สเกลเป้าประมาณ 0.96× Warrior · rect 322 px · ง้าง 900 ms · คูลดาวน์ 2350 ms · BREAK 1200 ms | (3456,864) / (768,950) · 27 |
| hot-spring-otter · นากบ่อน้ำร้อน / Hot Spring Otter | 35 · water | mill-dew-lynx<br>35: 1858/439/50+27/136 | นากทรงยาวขนสีน้ำตาลแดง หางพัดหยดน้ำ กลั้นไอแล้วพุ่งตบตรงตามด้วยหยดน้ำ<br>รัศมี 31 px · สเกลเป้าประมาณ 0.96× Warrior · rect 204 px · ง้าง 800 ms · คูลดาวน์ 2250 ms · BREAK 1300 ms | (922,2678) / (1536,3240) · 20 |

#### สมุดดรอป ลานผาอัคนี

รหัสไอเทมในแถวต้นทางตรวจจาก ITEM_TYPES แล้ว รหัสท้องถิ่นใหม่ใช้หลังอนุมัติเท่านั้น

| มอนเสนอ · วิธีสุ่มต้นทาง | วัตถุดิบ/ของขาย/ของสะสม/แรร์ใหม่ (รหัสเดิม → ชื่อเสนอ) พร้อมเรท | ของเดิมและเรท | ไม่ดรอป |
|---|---|---|---|
| เต่ากระดองบะซอลต์ · exclusive | cc-red-bluff-bison-material → กระดองบะซอลต์ 38%<br>cc-red-bluff-bison-trade → เศษหินบะซอลต์ 14%<br>cc-red-bluff-bison-collectible → แผ่นกระดองลายลาวา 3%<br>cc-red-bluff-bison-treasure → แก่นกระดองอัคนี 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-saber 0.25%<br>cc-staff 0.25%<br>cc-bow 0.25%<br>cc-wall 0.302%<br>hw-starbloom 30%<br>cc-guard-helm 0.2014% | 13.3866% |
| โกเลมปากตะกรัน · exclusive | cc-coal-pot-material → ตะกรันหลอม 38%<br>cc-coal-pot-trade → ผงเตาถ่าน 14%<br>cc-coal-pot-collectible → ตะกรันเรืองแสง 3%<br>cc-coal-pot-treasure → แกนเตาหลอม 0.3% | cc-wagon 0.01%<br>cc-diadem 0.05%<br>cc-saber 0.335%<br>cc-coat 0.52%<br>hw-starbloom 30% | 13.785% |
| จิ้งเหลนหางออบซิเดียน · exclusive | wb-shale-gecko-material → แผ่นออบซิเดียน 38%<br>wb-shale-gecko-trade → ฝุ่นแก้วดำ 14%<br>wb-shale-gecko-collectible → หางหินเงา 3%<br>wb-shale-gecko-treasure → เกล็ดออบซิเดียนใส 0.3% | wb-mill 0.01%<br>wb-diadem 0.05%<br>wb-legs 0.46%<br>hw-falls-orchid 30% | 14.18% |
| ปูหนามเถ้าภูไฟ · exclusive | wb-samara-scorpion-material → หนามเถ้า 38%<br>wb-samara-scorpion-trade → เส้นใยพืชแห้ง 14%<br>wb-samara-scorpion-collectible → ก้ามหนามทอง 3%<br>wb-samara-scorpion-treasure → เมล็ดเถ้าภูไฟ 0.3% | wb-mill 0.01%<br>wb-diadem 0.05%<br>wb-saber 0.29%<br>hw-starbloom 30% | 14.35% |
| กระเบนลมร้อน · exclusive | wb-wind-kite-material → เยื่อปีกลมร้อน 38%<br>wb-wind-kite-trade → ฝุ่นควันแร่ 14%<br>wb-wind-kite-collectible → ปีกแก้วไอร้อน 3%<br>wb-wind-kite-treasure → แผ่นปีกอัคนี 0.3% | wb-mill 0.01%<br>wb-diadem 0.05%<br>wb-bow 0.283%<br>wb-coat 0.215%<br>hw-falls-orchid 30% | 14.142% |
| นากบ่อน้ำร้อน · exclusive | wb-dew-lynx-material → ขนนากน้ำร้อน 38%<br>wb-dew-lynx-trade → หยดน้ำอุ่น 14%<br>wb-dew-lynx-collectible → ฟองแร่สีฟ้า 3%<br>wb-dew-lynx-treasure → ไข่มุกธารอัคนี 0.3% | wb-mill 0.01%<br>wb-diadem 0.05%<br>wb-staff 0.211%<br>wb-book 0.198%<br>hw-falls-orchid 30% | 14.231% |

## ส่งต่อภาพ จุดเกิด และการทดสอบ

- หลังเจ้าของรับแบบ ให้ทำภาพ lineup หนึ่งแผ่นต่อแมพ 6 ตัว เทียบสเกลกับ Warrior จริง ใช้ลายเส้นสีน้ำตาลเข้ม เงาอุ่น มุมสามส่วนสี่ตามภาพ Forest Stairs รูปทรงและวัสดุแยกบทบาทชัดขนาดเล่นจริง พร้อม alpha โปร่งใสจากภาพที่ตรวจแล้ว
- ใช้สเกลและจุดเท้า/จุดสัมผัสพื้นของแม่แบบเดิมก่อน ทดสอบความสูงและเงาด้วย field-review/sizes.json ตามแม่แบบ Windmill ไม่เพิ่มหรือย่อ collision ตามขนาดภาพโดยพลการ
- หลังได้รับอนุมัติภาพ จัด data/Monster/<map>-v1/ roster.json, levels.json, concept.png, field-review/sizes.json, atlas โปร่งใสและ motion ตามแนว template เดิม และ data/Monster/loot/<map-id>/ catalog.json, icons และผลจำลองดรอปก่อนเชื่อม กลไกต่อจริงใช้ tool sync ตามมาตรฐานเดิม
- จุดพบและจำนวนมอนเดิมใช้ baseline G6.79/G6.101 วางใหม่ในถิ่นเดิมด้วย tools/farm-crowd-plan.mts และ tools/map-packs-plan.mts ตรวจ collision และทางเดิน จุดเกิด/วงวาร์ปไม่โดนปิด ที่ราบอัสนีบาตต้องแก้และตรวจฐานวัตถุ G9.94 ก่อนจัดฝูงแมพนี้ใหม่
- ธาตุใช้ normal, plant, wind, water, earth, fire ตามแม่แบบ เอฟเฟกต์พายุเป็นภาพประกอบ อนาคตธาตุสายฟ้าแยกไปให้เจ้าของและหัวหน้าระบบตัดสินก่อนเปิดกติกาใหม่
- ตรวจภาพนิ่ง รูปร่างและสเกล 6 ตัว/แมพ motion ปิดแสง telegraph และ BREAK ตรงจังหวะ ตรวจวาร์ปทั้งสองทาง ฝูงและตัวเดี่ยว ตำแหน่งไม่ทับผู้เล่น ประตู ถนน และวัตถุ ทดสอบ 2 คนและ 30 ตัวจำลอง เทียบ HP/EXP/ดรอป/ค่ายากับแม่แบบเดิม
- Regression RNG คงที่ตรวจขอบช่วง exclusive และ rarest เทียบข้อมูลเดิม แล้วจำลองอย่างน้อย 1,000,000 ครั้งต่อชนิด ตรวจ % ชนะและไม่ดรอป รหัสทั้งหมดมี registry และทดสอบสวมถอดเกียร์จริงก่อนเปิด
- G6.80 จบรอบข้อเสนอ 5 แมพ รอเจ้าของรับก่อนสร้างภาพและต่อ runtime ร่วม G6.79/G6.101, G9.94, G18.70/G18.95 (ภาระเซิร์ฟเวอร์), G17.3 (ทดสอบข้ามเครื่อง)
