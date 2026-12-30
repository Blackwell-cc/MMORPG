# G9.119 · หุบผาธารอรุณ N-01 V2

> เอกสารนี้บันทึก V2 ตาม [ต้นฉบับก่อนแก้](https://github.com/Blackwell-cc/MMORPG/tree/f8f102d9/previews/dawnsteam-gorge) · เจ้าของให้ปรับฉากจริงอีกครั้งตาม [G9.120 V3](dawnsteam-gorge-v3.md) ซึ่งรอตรวจรับ

เจ้าของรับแบบปรับเลย์เอาต์ให้มีช่องทางแคบซ่อนอยู่และเดินทะลุไปถึงแอ่งบอส

- ขนาด 11,264 × 6,336 หน่วย ตาม World Map ประมาณ 2.15 เท่าพื้นที่ทุ่งใบอ่อน · [ภาพที่รับ](../art/final/dawnsteam-gorge/selected.png) · [ภาพผังจริง](../previews/dawnsteam-gorge/overview.jpg)
- พื้นแยก 108 tiles, sprite โปร่งใส 17 ไฟล์, 1,292 placements · [ชิ้นภาพ](../previews/dawnsteam-gorge/pieces.jpg) · [หลักฐานตรวจต้นฉบับ](../previews/dawnsteam-gorge/asset-check.json)
- ฝั่งใต้ (4312,6141) ↔ ป่าพฤกษาบรรพกาลเหนือ (3858,494), จุดรับ (4312,5703) / (3858,771) · ฝั่งตะวันออก (11028,2747) ↔ สันเขาวิหคเมฆาตะวันตก (253,2950), จุดรับ (10462,2747) / (868,2950) · ทางตะวันตกสำรอง
- แอ่งบอส (9095,1407) รัศมี X909/Y451 หน่วย · ช่องลับกว้าง 175 หน่วย มีหน้าผาสองด้าน · [ตำแหน่ง](../art/final/dawnsteam-gorge/boss-reserve.json)
- สะท้อนน้ำแร่และไอน้ำร้อนตาม sprite · รองรับ reduced motion · ใช้สวิตช์ UPCLASS_DAWNSTEAM_GORGE=1 เมื่อ Wildwood และ Cloudwing เปิดแล้ว · World Map V11 ตรงกับแลนด์มาร์ค N-01
- ธาตุเด่นด้านภาพ ไฟ/น้ำ · มอนสเตอร์ เลเวล บอส และรางวัลรอออกแบบ · ไม่มีเปลี่ยน schema เซฟ

## ตรวจ
- TypeScript ทั้ง 3 workspace ผ่าน · ตรวจ runtime 127 ไฟล์ตรงต้นฉบับ ขนาดและความโปร่งใสผ่าน
- ตรวจ 702 คู่เส้นทาง World Map, 160 เส้นทางระหว่างประตู, 56 เส้นทางระหว่างจุดสำคัญ และ 801 จุดในแอ่งบอส · ทดสอบปิดช่องลับด้วย collider ชั่วคราวแล้วแอ่งบอสเข้าสู่ภายนอกไม่ได้
- Browser และเซิร์ฟเวอร์ทดสอบเดินจริง ไอน้ำ/น้ำกระเพื่อมถูกวาด เดินผ่านช่องลับไปถึงแอ่งบอส ข้ามทั้งสองประตูไปกลับครบ · [หลักฐาน](../previews/dawnsteam-gorge/runtime-verification.json) · [ช่องเขาลับ](../previews/dawnsteam-gorge/secret-cleft.jpg) · [World Map](../previews/dawnsteam-gorge/atlas.jpg)
- เทสต์ gate/build/bundle 36/36 ผ่าน · test:live-maps 90/91 ข้อที่ล้ม G7.95 หมวกค่ายกระโจมไม่พบหลังเก็บ ทดสอบซ้ำทั้งเปิด/ปิด N-01 และฐานออนไลน์ d6775fff ล้มเหมือนกัน · จองรายงาน G6.114
- [PR #34](https://github.com/Blackwell-cc/MMORPG/pull/34) รอหัวหน้า Claude ตรวจรวม

งานต่อ G9.118/G9.65/G9.104/G17.23 ตรวจรวมและออนไลน์ · G6.79/G6.80 มอนและบอสเมื่อรับแบบ

## เปิดออนไลน์ 30 ธ.ค. 2026 เวลา 11:50 น.

- รุ่น afcdcbbd เปิด 27 แมป · [PR #34](https://github.com/Blackwell-cc/MMORPG/pull/34) รอรวม main
- ซ้อมเปิดและ rollback ด้วยสำเนาเซฟผ่าน · ประกาศก่อน 3 นาที · สำรองเซฟจริงครบ 23 ราย โหลดครบ 23 ราย รุ่นข้อมูล 14 · rollback d6775fff
- ตรวจหน้าใส่รหัส 11/11 · public health ผ่านและมี N-01 · ตรวจ SHA-256 ของไฟล์ dist ทั้ง 7 ตรงต้นฉบับ · ทดสอบด่านไฟล์ภาพตอบ 401 เมื่อยังไม่ล็อกอิน
- [หลักฐานออนไลน์](../previews/dawnsteam-gorge/online-verification.json) · [ภาพเดินช่องเขาลับ](../previews/dawnsteam-gorge/secret-cleft.jpg) · ยังไม่ได้ใช้บัญชีผู้เล่นจริงผ่านลิงก์ออนไลน์
