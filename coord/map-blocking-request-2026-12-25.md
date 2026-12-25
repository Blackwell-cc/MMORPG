# ขอให้ Codex เลือก: ของใหญ่ชิ้นไหนในแผนที่ควรเดินผ่านไม่ได้ (25 ธันวาคม 2026)

ผู้ขอ: แชมป์ (หัวหน้าระบบ) · งาน G9.94 · ไม่ต้องทำภาพใหม่

## เรื่องที่เจอ

ตอนจัดมอนเป็นฝูง (G6.95, G6.98) พบว่าข้อมูลการชน (collision) ยังปล่อยให้เดินทะลุของใหญ่หลายชิ้น เช่น ตัวเรือ ศาลา เปลือกหอยยักษ์ มอนและผู้เล่นจึงยืนทับภาพได้

## สิ่งที่แชมป์ทำแล้ว

กันไม่ให้ฝูงมอนเกิดในกรอบ (`tools/roads/*.json` ช่อง `noPack`) · **ไม่ได้แก้ข้อมูลการชน** เพราะตามภาพของ Codex

## สิ่งที่ขอ

1. เลือกว่าชิ้นไหนควรเดินผ่านไม่ได้ ชิ้นที่เดินได้โดยตั้งใจ (เช่น พื้นศาลา ดาดฟ้าเรือ) ให้เขียนว่า "เดินได้"
2. ชิ้นที่ต้องกัน ส่งรูปทรงชนตามฐานของภาพ (ส่วนที่ติดพื้น) ไม่ใช่ทั้งกรอบด้านล่าง เพราะกรอบรวมส่วนสูงที่ควรเดินหลังได้
3. เว้นทางเดิน จุดเกิด และวงวาร์ปเดิมไว้

ที่ราบอัสนีบาตยังมีมอนอยู่ในกรอบของท่อส่งน้ำ ซุ้มประตู เมซา และสันหิน เพราะแมพนี้ไม่มีที่ว่างในถิ่นพอให้ย้าย ถ้ากันเดินทับ แชมป์จะจัดฝูงแมพนี้ใหม่

## รายการ 68 ชิ้น

กรอบเป็นพิกัดโลก [ซ้าย, บน, ขวา, ล่าง] หน่วย px · "มอนในกรอบ" นับจากแผนที่ใช้ตอนนี้

| แมพ | ของ | กรอบ | มอนในกรอบ | กันฝูงแล้ว |
|---|---|---|---|---|
| thunder-plateau-01 | aqueduct | [5184, 1096, 6155, 1732] | 5 | ยังไม่กัน |
| thunder-plateau-01 | big C-mesa (cliffs) | [2415, 743, 4724, 2104] | 6 | ยังไม่กัน |
| thunder-plateau-01 | small mesa top-left | [1542, 185, 2104, 506] | 0 | ยังไม่กัน |
| thunder-plateau-01 | arch ruins | [5630, 278, 6378, 915] | 5 | ยังไม่กัน |
| thunder-plateau-01 | ridge lower-left | [1561, 2230, 2457, 2606] | 1 | ยังไม่กัน |
| thunder-plateau-01 | ridge lower-middle | [2378, 2508, 3238, 2903] | 0 | ยังไม่กัน |
| thunder-plateau-01 | ridge lower-right | [4032, 2620, 4799, 3089] | 0 | ยังไม่กัน |
| thunder-plateau-01 | storm orb shrine | [1691, 1375, 2086, 1770] | 0 | ยังไม่กัน |
| spirit-wreck-01 | ship hull | [3389, 1005, 6114, 2192] | 0 | กันแล้ว |
| spirit-wreck-01 | anchor | [5833, 1793, 6272, 2212] | 0 | กันแล้ว |
| spirit-wreck-01 | small boat west | [2029, 886, 2724, 1305] | 0 | กันแล้ว |
| spirit-wreck-01 | small boat south | [3665, 2995, 4222, 3414] | 0 | กันแล้ว |
| spirit-wreck-01 | small boat east | [6365, 2365, 6883, 2764] | 0 | กันแล้ว |
| spirit-wreck-01 | small boat north-east | [6819, 1438, 7198, 1778] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | giant shell | [2172, 1125, 3164, 2177] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | crane | [3140, 1125, 3816, 1999] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | basalt columns 1 | [6517, 2251, 7351, 2927] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | basalt columns 2 | [5925, 2607, 6561, 3164] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | basalt columns 3 | [5253, 2883, 5969, 3480] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | basalt columns 4 | [4779, 3239, 5376, 3796] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | smithy | [6004, 158, 7055, 972] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | ore cart | [6418, 1046, 6700, 1249] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | wagon | [4226, 197, 4547, 478] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | gear wheel | [1165, 3357, 1999, 3915] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | swords | [414, 2883, 972, 3559] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | small shell | [4661, 2528, 5021, 2817] | 0 | กันแล้ว |
| ironwhorl-quarry-01 | small shell east | [6794, 3535, 7233, 3895] | 0 | กันแล้ว |
| embercliff-flats-01 | arch pillars | [2660, 100, 4484, 1004] | 0 | กันแล้ว |
| embercliff-flats-01 | mesa | [3440, 1120, 5324, 2664] | 0 | กันแล้ว |
| embercliff-flats-01 | brazier platform | [2000, 1280, 2744, 2164] | 0 | กันแล้ว |
| embercliff-flats-01 | geyser terraces | [520, 2340, 1824, 3324] | 0 | กันแล้ว |
| embercliff-flats-01 | lava pool north | [520, 600, 1204, 1044] | 0 | กันแล้ว |
| embercliff-flats-01 | lava pool south | [400, 3220, 964, 3544] | 0 | กันแล้ว |
| embercliff-flats-01 | cannon | [4340, 3140, 4704, 3444] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | pavilion | [2823, 420, 4289, 1778] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | mirror shrine | [6323, 1563, 7705, 2478] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | ruins platform | [1283, 2706, 2548, 3575] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | big tree | [3360, 2263, 5325, 3482] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | waterfall | [863, 956, 1825, 1755] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | small waterfall | [7163, 3290, 7752, 3692] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | rock outcrop | [5413, 1773, 6258, 2245] | 0 | กันแล้ว |
| shadowveil-pavilion-01 | rock outcrop south | [5693, 2683, 6375, 3108] | 0 | กันแล้ว |
| crystal-cavern-01 | central crystal | [2486, 687, 3221, 1334] | 0 | กันแล้ว |
| frostglass-basin-01 | bell arch | [4818, 1082, 6130, 2026] | 0 | กันแล้ว |
| frostglass-basin-01 | ice dome | [6165, 306, 6967, 903] | 0 | กันแล้ว |
| hollowwood-01 | big stump | [2140, 1400, 2884, 1964] | 0 | กันแล้ว |
| hollowwood-01 | waterfall pond | [1160, 220, 1964, 824] | 0 | กันแล้ว |
| hollowwood-01 | fallen log | [960, 3000, 1544, 3364] | 0 | กันแล้ว |
| forest-stairs-01 | stump | [1859, 921, 2235, 1200] | 0 | กันแล้ว |
| forest-stairs-01 | broken column | [1325, 2522, 1685, 2817] | 0 | กันแล้ว |
| forest-stairs-01 | sundial | [323, 2683, 683, 3027] | 0 | กันแล้ว |
| watchtower-01 | watchtower | [825, 437, 1290, 1528] | 0 | กันแล้ว |
| watchtower-01 | tower house | [1237, 1175, 1678, 1565] | 0 | กันแล้ว |
| watchtower-01 | covered wagon | [3862, 725, 4353, 1078] | 0 | กันแล้ว |
| caravan-camp-01 | circus tents | [2650, 1432, 3852, 2121] | 0 | กันแล้ว |
| caravan-camp-01 | red maple | [641, 2800, 1330, 3425] | 0 | กันแล้ว |
| caravan-camp-01 | rocks east | [7459, 1902, 8149, 2164] | 0 | กันแล้ว |
| caravan-camp-01 | rocks east 2 | [7630, 2308, 8149, 2741] | 0 | กันแล้ว |
| caravan-camp-01 | cart west | [491, 1923, 988, 2228] | 0 | กันแล้ว |
| windmill-bluff-01 | windmill | [2755, 775, 3360, 1501] | 0 | กันแล้ว |
| windmill-bluff-01 | cart | [3330, 1270, 3548, 1474] | 0 | กันแล้ว |
| amber-root-01 | big amber tree | [3879, 1599, 4695, 2460] | 0 | กันแล้ว |
| amber-root-01 | fox shrine | [1293, 701, 1824, 1101] | 0 | กันแล้ว |
| amber-root-01 | woodshed | [6925, 1906, 7763, 2438] | 0 | กันแล้ว |
| amber-root-01 | pond | [854, 3090, 1780, 3796] | 0 | กันแล้ว |
| amber-root-01 | red-tree shrine | [6136, 3024, 7215, 3599] | 0 | กันแล้ว |
| amber-root-01 | birch log | [6312, 789, 7084, 1298] | 0 | กันแล้ว |
| amber-root-01 | small log | [3265, 3331, 3687, 3533] | 0 | กันแล้ว |
