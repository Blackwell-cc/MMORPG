# ตรวจฐานร่วมของทีม · 13 ธันวาคม 2026

Codex รับงานบน `codex/team-main-1213` จาก [main ที่ ee2c014](https://github.com/Blackwell-cc/MMORPG/commit/ee2c014b1731bddc3975d25b8a674341b1d4a0a6) รับผิดชอบทางเข้าใน README, กติกาเริ่มงานใน AGENTS และ CLAUDE, ดัชนีและสถานะใน coord, แบบฟอร์ม PR และการตรวจงานของ Codex หลังรวม ไม่เปลี่ยนโค้ดเกมหรือเอกสารออกแบบของ Claude

## ประวัติที่ตรวจ

ตรวจสาขาบน GitHub 78 สาขารวม `main` เดิมที่ `1c361b1` มี 6 สายที่รวมประวัติครบทั้ง 77 สาขางาน รวมถึง [PR #1](https://github.com/Blackwell-cc/MMORPG/pull/1) ที่ GitHub ระบุว่า merged แล้ว

| ปลายทาง ณ เวลาตรวจ | Commit | ขอบเขต |
|---|---|---|
| `claude/slice-1-hunt` | `20fd1af` | เกมวง 1 ระบบบันทึก การทดสอบ เอกสารทีม |
| `codex/visual-team-v71` | [`b70db68`](https://github.com/Blackwell-cc/MMORPG/commit/b70db682686444b3778f0d951bb72c0c9bad238e) | ภาพถึง V93 และงานตัวอย่างที่สืบต่อกัน |
| `codex/village-handoff-v68` | `bf304f1` | การออกแบบหมู่บ้านและ NPC |
| `codex/slice-1-visuals` | `750f518` | ฉากทดลอง Phaser และรายงานภาพ |
| `codex/slice-1-response` | `e23a974` | ข้อตกลงก่อนลงมือทำวง 1 |
| `codex/pixelfx-study` | `27f1e63` | การทดลองใช้ PixelFX |

ผลรวมที่ตรวจแยกกับผลบน GitHub ตรงกันใน `packages/`, `tools/`, `art/`, `previews/`, package manifests, lockfile และการตั้งค่า TypeScript ใช้ประวัติที่อยู่บน GitHub ต่อโดยเก็บ [รายงาน Codex ทั้งสองฉบับ](codex-response.md) ไว้ด้วยกัน ดู [รายการสาขาย้อนหลัง](branches-archived-2026-12-13.md) ประกอบ

การมีไฟล์ต้นฉบับบน main บอกได้ว่าส่งงานภาพแล้ว สถานะอนุมัติและการนำเข้าเกมให้ตรวจแยกจากรายงานส่งต่อและโค้ดที่ใช้งานจริง

## ผลทดสอบ

ทำใน worktree แยกบน Windows ด้วย Node.js 24.24.0 และ npm 11.21.3 ใช้ฐานข้อมูลทดสอบแยกจากเซิร์ฟเวอร์ที่เปิดอยู่ ผลนี้ครอบคลุมการเล่นในเครื่อง ยังไม่มีผลทดสอบข้ามเครื่องหรือการ deploy

| ชุดตรวจ | ผล |
|---|---|
| `npm ci`, `npm run typecheck`, `npm run build` | ผ่านทั้งหมด ติดตั้งจาก lockfile บนเครื่องพัฒนา |
| `npm test` | รอบแยกผ่าน 434 จาก 436 ข้อ ล้มเหลว 0 และมี 2 TODO เดิมเกี่ยวกับการตีสไลม์ข้ามลำธารใน [field-collision.test.ts](../packages/server/test/rooms/field-collision.test.ts) |
| [สองหน้าต่าง](../tools/e2e/two-players.mjs) | 19/19 ข้อ เห็นกัน เดิน ตี เก็บของ ต่อกลับ แผนที่และพุ่ง |
| [หมู่บ้าน](../tools/e2e/town.mjs) | 24/24 ข้อที่รัน รวมกระเป๋า ร้าน ภารกิจและย้ายแมพ ใช้ `--rounds 1 --no-wait` จึงไม่ได้รอหมดเวลา 30 วินาทีในข้อ 7d |
| `node --test "previews/**/*.test.mjs"` | 19/19 ข้อ หลังติดตั้ง Playwright ด้วย `npm ci --prefix previews/npc-motion-v71` และใช้ Chrome ที่ติดตั้งในเครื่อง |

รอบแรกที่รันเซิร์ฟเวอร์เทสต์พร้อม Chrome พบ 16 รอบเกมเริ่มช้าเกิน 10 ms ใน [last-map-disk.test.ts](../packages/server/test/world/last-map-disk.test.ts) รัน `npm test` ใหม่หลังปิดชุดทดสอบเบราว์เซอร์แล้วผ่าน โดยไม่ได้แก้เกณฑ์หรือโค้ด จึงควรรันแยกกันเมื่อเปรียบเทียบเวลา ผลนี้ยังไม่ปิดเกณฑ์ความลื่นบนเครื่องเจ้าของ

### ทดสอบสองหน้าต่างซ้ำ

เปิดแต่ละคำสั่งในเทอร์มินัลแยกจากรากคลัง ใช้พอร์ตว่างและไฟล์บันทึกชั่วคราวของ [เซิร์ฟเวอร์ทดสอบ](../tools/e2e/test-server.mts) รอให้สองคำสั่งแรกพร้อมก่อนเริ่มคำสั่งที่สาม

```sh
node --import tsx tools/e2e/test-server.mts --port 27683
npm run dev -w @upclass/client -- --host 127.0.0.1 --port 15183 --strictPort
node tools/e2e/two-players.mjs --client http://127.0.0.1:15183 --port 27683 --size 1366x768
```

สำหรับหมู่บ้านให้หยุดเซิร์ฟเวอร์ทดสอบตัวแรก แล้วเปิดใหม่ด้วยคำสั่งด้านล่าง รอให้พร้อมก่อนรันบรรทัดที่สองในอีกเทอร์มินัล เมื่อจบให้หยุดบริการทดสอบทั้งสองด้วย Ctrl+C

```sh
node --import tsx tools/e2e/test-server.mts --port 27683 --start-map town-01 --give mat.slime-jelly:6
node tools/e2e/town.mjs --client http://127.0.0.1:15183 --port 27683 --size 1366x768 --rounds 1 --no-wait
```
