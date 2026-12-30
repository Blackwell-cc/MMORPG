# เควสภูมิภาคและสำรวจ G10.73

ยืนยันขอบเขต: ครบทุกแมพที่รองรับในเกมปัจจุบัน ชุดนี้เพิ่มสายเสริม 14 แมพล่าจริง × 3 งาน และ 4 แมพไม่มีฝูง × 2 งาน รวม 50 งาน แยกจากตอนหลัก 1–42 ไม่เปลี่ยนแมพ มอน ของดรอป ราคา ตาราง EXP หรือเพดาน50

เควสภูมิภาคเริ่มหลัง main-return-06 และถึงระดับขั้นต่ำ max(10,ระดับมอนต้นงาน−1) ต่อได้ตาม lane ของแมพโดยไม่ต้องทำเส้นหลักถึง42 งานที่สอง/สามต้องจบงานก่อนในสายเดียวกัน รหัสอ้างอิง43–92 ไม่ใช่ตอนหลัก UIใช้ displayCategory และ title ไม่มีหมายเลขตอน

รางวัลยังเป็นค่าทดสอบ: ล่า20/25/30ตัว ได้30%/37.5%/45%ของขั้นEXPปัจจุบันตามระดับมอนต้นงาน Jobครึ่งหนึ่ง เงิน35+ระดับ×5+ขั้น×15 ยาHP2/3/4 MP1/2/3ขวด ใช้ขนาดSก่อน16 Mตั้งแต่16 Lตั้งแต่31 ไม่มีไอเทมใหม่ ต้องล่าก่อนแล้วกดยืนยันสำรวจที่ฝูงจริง และส่งกับมีนา/ไค/ลูน่าในเมือง จ่ายครั้งเดียวโดยเซิร์ฟเวอร์

สำรวจไม่มีฆ่ามอนหรือมอนจำลอง ได้Base80/120 Job40/60 เงิน15/20 ไม่ให้ยา จุดยืนยันอยู่บริเวณทางเข้าประตูที่มีในผังจริง ไม่เพิ่มวัตถุให้ฉาก ช่วงเลเวล winterstorm44–49 อิง paint-meadow.ts; cloudwing/jadecrag/whitecrown ยังรอระดับมอนตาม atlas.ts จึงใช้เกณฑ์เข้าถึงจากbell-pines11หรือwinterstorm44 และระบุlevelBasis ไม่ใช่การกำหนดมอนใหม่

หลักฐาน: regions-routes.json เก็บจุดเกิดฝูงหรือapproachของประตู เส้นทางBFSรัศมี18 ขั้น64/32 ทุกช่วงตรวจชนทุก8px ทางเข้าใช้arriveของlinkในแมพปลายทางเอง world graph เริ่มmeadowและตรวจreciprocalจริงทุกhop พร้อมtravelRoutes32เส้นพิสูจน์การเดินจากarriveในแมพตัวเองไปถึงวงประตูจริง; เป็นหลักฐานโครงสร้างและcollisionในเครื่อง ไม่ใช่การเล่นในเบราว์เซอร์หรือออนไลน์

| สาย | รหัส | Lvขั้นต่ำ | เป้า | Base/Job | เงิน |
|---|---|---:|---|---:|---:|
| ถ้ำผลึก | regional-crystal-cavern-01-01 | 10 | hollow.cave-moss-scarab.10 ×20 | 690/345 | 85 |
| ถ้ำผลึก | regional-crystal-cavern-01-02 | 12 | hollow.cave-lantern-mimic.13 ×25 | 1312/656 | 115 |
| ถ้ำผลึก | regional-crystal-cavern-01-03 | 14 | hollow.cave-amber-seed.15 ×30 | 2025/1012 | 140 |
| ทุ่งกระดิ่งเกสร | regional-pollen-bells-01-01 | 10 | hollow.pb-bell-snail.8 ×20 | 390/195 | 75 |
| ทุ่งกระดิ่งเกสร | regional-pollen-bells-01-02 | 10 | hollow.pb-spiral-pod.10 ×25 | 862/431 | 100 |
| ทุ่งกระดิ่งเกสร | regional-pollen-bells-01-03 | 11 | hollow.pb-pollen-gulper.12 ×30 | 1350/675 | 125 |
| เนินรวงลม | regional-wind-rise-01-01 | 10 | hollow.thorn-chestnut.10 ×20 | 690/345 | 85 |
| เนินรวงลม | regional-wind-rise-01-02 | 11 | hollow.longwing-hornet.12 ×25 | 1125/562 | 110 |
| เนินรวงลม | regional-wind-rise-01-03 | 13 | hollow.slate-pangolin.14 ×30 | 1755/877 | 135 |
| หุบสนระฆังเก่า | regional-bell-pines-01-01 | 10 | hollow.thorn-chestnut.11 ×20 | 810/405 | 90 |
| หุบสนระฆังเก่า | regional-bell-pines-01-02 | 12 | hollow.log-grub.13 ×25 | 1312/656 | 115 |
| หุบสนระฆังเก่า | regional-bell-pines-01-03 | 14 | hollow.maple-fang.15 ×30 | 2025/1012 | 140 |
| แอ่งจันทร์สะท้อน | regional-moon-mirror-01-01 | 11 | hollow.longwing-hornet.12 ×20 | 900/450 | 95 |
| แอ่งจันทร์สะท้อน | regional-moon-mirror-01-02 | 13 | hollow.log-grub.14 ×25 | 1462/731 | 120 |
| แอ่งจันทร์สะท้อน | regional-moon-mirror-01-03 | 15 | hollow.stairs-ringtail-civet.16 ×30 | 2520/1260 | 145 |
| เนินเหมยชายสน | regional-plum-ridge-01-01 | 39 | hollow.pr-seed.40 ×20 | 10140/5070 | 235 |
| เนินเหมยชายสน | regional-plum-ridge-01-02 | 43 | hollow.pr-snail.44 ×25 | 15150/7575 | 270 |
| เนินเหมยชายสน | regional-plum-ridge-01-03 | 46 | hollow.pr-stump.47 ×30 | 20070/10035 | 300 |
| ซากนครสุริยศิลา | regional-sun-ruins-01-01 | 13 | hollow.log-grub.14 ×20 | 1170/585 | 105 |
| ซากนครสุริยศิลา | regional-sun-ruins-01-02 | 15 | hollow.maple-fang.16 ×25 | 2100/1050 | 130 |
| ซากนครสุริยศิลา | regional-sun-ruins-01-03 | 17 | hollow.stairs-gale-hawk.18 ×30 | 2880/1440 | 155 |
| ป่าพฤกษาบรรพกาล | regional-wildwood-01-01 | 15 | hollow.maple-fang.16 ×20 | 1680/840 | 115 |
| ป่าพฤกษาบรรพกาล | regional-wildwood-01-02 | 17 | hollow.stairs-gale-hawk.18 ×25 | 2400/1200 | 140 |
| ป่าพฤกษาบรรพกาล | regional-wildwood-01-03 | 19 | hollow.stairs-sunhorn-ram.20 ×30 | 3420/1710 | 165 |
| ที่ราบอัสนีบาต | regional-thunder-plateau-01-01 | 26 | hollow.camp-provision-rat.27 ×20 | 4830/2415 | 170 |
| ที่ราบอัสนีบาต | regional-thunder-plateau-01-02 | 28 | hollow.camp-gale-wheel.29 ×25 | 6900/3450 | 195 |
| ที่ราบอัสนีบาต | regional-thunder-plateau-01-03 | 30 | hollow.mill-shale-gecko.31 ×30 | 9360/4680 | 220 |
| ลานผาอัคนี | regional-embercliff-flats-01-01 | 29 | hollow.camp-red-bluff-bison.30 ×20 | 5880/2940 | 185 |
| ลานผาอัคนี | regional-embercliff-flats-01-02 | 31 | hollow.mill-shale-gecko.32 ×25 | 8250/4125 | 210 |
| ลานผาอัคนี | regional-embercliff-flats-01-03 | 34 | hollow.mill-dew-lynx.35 ×30 | 11970/5985 | 240 |
| เหมืองเกลียวเหล็ก | regional-ironwhorl-quarry-01-01 | 31 | hollow.mill-shale-gecko.32 ×20 | 6600/3300 | 195 |
| เหมืองเกลียวเหล็ก | regional-ironwhorl-quarry-01-02 | 34 | hollow.mill-mill-fist.35 ×25 | 9975/4987 | 225 |
| เหมืองเกลียวเหล็ก | regional-ironwhorl-quarry-01-03 | 36 | hollow.grove-timber-sawyer.37 ×30 | 13320/6660 | 250 |
| สุสานเรือวิญญาณ | regional-spirit-wreck-01-01 | 33 | hollow.mill-wind-kite.34 ×20 | 7500/3750 | 205 |
| สุสานเรือวิญญาณ | regional-spirit-wreck-01-02 | 36 | hollow.grove-goldfish-bell.37 ×25 | 11100/5550 | 235 |
| สุสานเรือวิญญาณ | regional-spirit-wreck-01-03 | 37 | hollow.grove-amber-cleft.38 ×30 | 13950/6975 | 255 |
| แอ่งเกลือเหมันต์ | regional-frostglass-basin-01-01 | 35 | hollow.mill-dew-lynx.36 ×20 | 8460/4230 | 215 |
| แอ่งเกลือเหมันต์ | regional-frostglass-basin-01-02 | 37 | hollow.grove-timber-sawyer.38 ×25 | 11625/5812 | 240 |
| แอ่งเกลือเหมันต์ | regional-frostglass-basin-01-03 | 40 | hollow.grove-heartroot-wraith.41 ×30 | 15930/7965 | 270 |
| ศาลาม่านเงา | regional-shadowveil-pavilion-01-01 | 38 | hollow.grove-amber-cleft.39 ×20 | 9720/4860 | 230 |
| ศาลาม่านเงา | regional-shadowveil-pavilion-01-02 | 39 | hollow.grove-birch-whistler.40 ×25 | 12675/6337 | 250 |
| ศาลาม่านเงา | regional-shadowveil-pavilion-01-03 | 40 | hollow.grove-heartroot-wraith.41 ×30 | 15930/7965 | 270 |
| ช่องผาพายุเหมันต์ | survey-winterstorm-pass-01-01 | 44 | สำรวจประตูจริง | 80/40 | 15 |
| ช่องผาพายุเหมันต์ | survey-winterstorm-pass-01-02 | 44 | สำรวจประตูจริง | 120/60 | 20 |
| สันเขาวิหคเมฆา | survey-cloudwing-ridge-01-01 | 11 | สำรวจประตูจริง | 80/40 | 15 |
| สันเขาวิหคเมฆา | survey-cloudwing-ridge-01-02 | 11 | สำรวจประตูจริง | 120/60 | 20 |
| หุบเขาศิลาหยก | survey-jadecrag-valley-01-01 | 11 | สำรวจประตูจริง | 80/40 | 15 |
| หุบเขาศิลาหยก | survey-jadecrag-valley-01-02 | 11 | สำรวจประตูจริง | 120/60 | 20 |
| ธารน้ำแข็งมงกุฎขาว | survey-whitecrown-glacier-01-01 | 44 | สำรวจประตูจริง | 80/40 | 15 |
| ธารน้ำแข็งมงกุฎขาว | survey-whitecrown-glacier-01-02 | 44 | สำรวจประตูจริง | 120/60 | 20 |

สร้าง: `node --import tsx tools/main-quest-regions.mts`
ตรวจซ้ำ deterministic และ invariants: `node --import tsx tools/main-quest-regions.mts --check`

เปิดสวิตช์ทั้งหมดเฉพาะprocessตัวสร้างเพื่ออ่านผังครบ26แมพ ไม่มีการแก้flagsourceหรือเปิดออนไลน์ Rootรับช่วงเชื่อม runtime/service/client และทดสอบ integration ตามG10.73/G10.55 ไม่เพิ่มงานบอร์ดจากagentเอง
