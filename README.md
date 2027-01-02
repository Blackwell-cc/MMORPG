# UPCLASS Online

**🎮 ออนไลน์ล่าสุดคือรุ่น 939bb9e2d (3 ม.ค. 2027 เวลา 00:54 น.)** เปิด AUTO ทิ้งไว้แล้วมีอัปเดต เกมรีเฟรชเองใน 3 นาทีและกลับไปฟาร์มต่อ (เริ่มอัปเดตครั้งถัดไป) เขากวาง มงกุฎ และชุดทุกชิ้นของ Soul Binder แสดงบนตัวพร้อมทรงผมของผู้เล่น หน้าแฟชั่นแสดงอาชีพของตัวเอง และ NPC นักผจญภัยในเมืองยืนอยู่กับที่ [หน้ารุ่นออนไลน์](coord/online-version.md)

**[ภาพที่เจ้าของเลือกและโค้ดที่ใช้ต่อได้](coord/approved-visuals.md)** · ดูตัวเลือกที่ผ่าน ไฟล์ต้นฉบับ และงานต่อก่อนเริ่มทำหน้าจอ

**[📋 กระดานงานทีม](task-board.md#progress)**　·　[ประวัติการอัปเดต](task-board.md#updates)　·　[ข้อมูลเกม 18 หมวด](data/)

เกม MMORPG บนเว็บที่เน้นการออกล่ามอนสเตอร์ เก็บเลเวล และพัฒนาตัวละครตามสายอาชีพ ผู้เล่นจะได้เสี่ยงลงดันเจี้ยนช่วงหลัง

**เริ่มงานจาก `main`** · [ดูงานที่ยังค้าง](coord/README.md) · [วิธีส่งงาน](docs/github-workflow.md) · [สาขา](https://github.com/Blackwell-cc/MMORPG/branches) · [Pull requests](https://github.com/Blackwell-cc/MMORPG/pulls)

> **เพื่อนที่เข้ามาช่วยทดสอบครั้งแรก** เริ่มที่ [บรีฟทีม จ บน Mac](coord/friend/00-brief.md) และ [ข้อความเริ่มงาน](coord/friend/01-start-prompt.md) ก่อนดูภาพตัวอย่างหรืออ่านวิธีเล่น เพื่อเก็บประสบการณ์ผู้เล่นใหม่ตามแผน

<a id="game-topics"></a>

## ค้นไฟล์ตามหัวข้อเกม

เลือกหมวดตามรหัสใน [กระดานงาน](task-board.md) แต่ละหมวดมีทางไปยังข้อมูลเกม งานออกแบบ และตัวอย่างที่เกี่ยวข้อง เปิด [สถานะการนำภาพเข้าเกม](coord/codex-integration-progress.md) เพื่อตรวจว่าชุดไหนใช้งานแล้ว

| ตัวละครและการเล่น | โลกและกิจกรรม | ระบบและคุณภาพ |
|---|---|---|
| [G1 · เข้าเกมและบัญชี](data/Account/) | [G7 · ไอเทมและอุปกรณ์](data/Item/) | [G13 · ดันเจี้ยน](data/Dungeon/) |
| [G2 · การควบคุมและกล้อง](data/Control/) | [G8 · เมืองและ NPC](data/Town/) | [G14 · เศรษฐกิจและรายได้](data/Economy/) |
| [G3 · การต่อสู้](data/Combat/) | [G9 · โลกและแมพ](data/World/) | [G15 · หน้าจอและการตั้งค่า](data/Interface/) |
| [G4 · ตัวละครและการเติบโต](data/Character/) | [G10 · ภารกิจและนำทาง](data/Quest/) | [G16 · ภาพ ท่าทาง เอฟเฟกต์ เสียง](data/Visual/) |
| [G5 · อาชีพและสกิล](data/Class/) | [G11 · เล่นด้วยกัน](data/Social/) | [G17 · เซิร์ฟเวอร์และการเปิดให้เล่น](data/Server/) |
| [G6 · มอนและบอส](data/Monster/) | [G12 · AUTO](data/Auto/) | [G18 · ทดสอบและคุณภาพ](data/Testing/) |

หาไฟล์ตามชนิดงานได้ที่ [ภาพต้นฉบับ](art/) · [ตัวอย่าง](previews/) · [โค้ดเกม](packages/) · [เครื่องมือ](tools/) · [เอกสารทีม](coord/)

## ลองเกมในเครื่อง

วง 1 มี Warrior ทุ่งใบอ่อน หมู่บ้านนักผจญภัย สไลม์ EXP ของดรอป กระเป๋าและร้านรับซื้อ ทดสอบผู้เล่นสองหน้าต่างกับเซิร์ฟเวอร์ในเครื่องแล้ว เกมออนไลน์เปิดให้ผู้ที่ได้รับเชิญ ดู [รุ่นออนไลน์ล่าสุด](coord/online-version.md) และขอลิงก์กับรหัสเชิญจากเจ้าของ

ใช้ Git และ Node.js 24 พร้อม npm เปิดเทอร์มินัลในโฟลเดอร์ที่จะเก็บโปรเจกต์ แล้วรัน

```sh
git clone https://github.com/Blackwell-cc/MMORPG.git
cd MMORPG
npm ci
npm run dev
```

เปิด [เกมในเครื่อง](http://localhost:5173/) หรือ [เปิดแบบปิดเสียง](http://localhost:5173/?mute=1) หลังหน้าเว็บและเซิร์ฟเวอร์เริ่มทำงาน ใช้พอร์ต 5173 และ 2567 ตามลำดับ กด Ctrl+C เพื่อหยุด

## เริ่มงานหนึ่งเรื่อง

จากโฟลเดอร์โปรเจกต์ที่ไม่มีงานค้าง ใช้ตัวอย่างนี้สำหรับคู่มือติดตั้งบน Mac เปลี่ยนชื่อสาขาตามงานของคุณ

```sh
git fetch origin
git switch -c friend/install-guide origin/main
```

1. เลือกคำนำหน้า `friend/`, `codex/` หรือ `claude/` ตามผู้รับผิดชอบ ตรวจ [ขอบเขตของทีม](docs/design/07-ring1-team.md) แล้วบันทึกสาขาและไฟล์ที่จะทำใน `coord/` ตามบทบาท
2. ก่อนส่งงาน ดึง `origin/main` ล่าสุดเข้าสาขางาน ตรวจผลและข้อจำกัด แล้ว commit เฉพาะไฟล์ที่เกี่ยวข้อง
3. ใช้ `git push -u origin HEAD` ขณะอยู่บนสาขางาน ส่งลิงก์และ commit ให้ผู้รวมตาม [ขั้นตอนของทีม](docs/github-workflow.md) หากเปิด PR ให้เลือกปลายทาง `main`

| ต้องการทำอะไร | ไปที่ |
|---|---|
| ดูงานที่เข้าเกมแล้ว งานค้าง และผลตรวจ | [หน้ารวมทีม](coord/README.md) · [ผลทดสอบฐานร่วม](coord/codex-main-check-2026-12-13.md) |
| พัฒนาเกม | [ฝั่งผู้เล่น](packages/client/) · [เซิร์ฟเวอร์](packages/server/) · [ข้อมูลร่วม](packages/shared/) · [ทดสอบในเบราว์เซอร์](tools/e2e/) |
| ตรวจงานภาพ | [ต้นฉบับ](art/) · [เดโมแยก](previews/) · [ภาพที่ใช้ในเกม](packages/client/src/art/) |
| ดูทิศทางเกม | [คอนเซปต์](docs/design/01-concept.md) · [แผนและเกณฑ์วง 1](docs/design/05-plan.md) · [การแบ่งงาน](docs/design/07-ring1-team.md) |

ตรวจโค้ดด้วย `npm run typecheck`, `npm test` และ `npm run build` จากรากคลัง รันทีละคำสั่งเพื่อให้ผลทดสอบที่จับเวลาเทียบกันได้

<details>
<summary>เอกสารตั้งต้นและเดโมย้อนหลัง</summary>

- [บรีฟเจ้าของ](docs/00-owner-brief.md) · [ภาพรวมเกม](docs/01-game-vision.md) · [ดันเจี้ยนและการชุบ](docs/02-dungeon-contract.md) · [แผนตั้งต้น](docs/03-roadmap.md)
- [บทเรียนจากเกมเดิม](docs/04-lessons-learned.md) · [การศึกษา Night Camp](docs/05-reference-study.md) · [หลักฐานการเล่นจากวิดีโอ](docs/06-nightcamp-gameplay-study.md)
- [ส่งต่อครั้งแรก](coord/claude-handoff.md) · [คำตอบและรายงานภาพของ Codex](coord/codex-response.md) · [คำตอบของ Claude](coord/claude-response.md)
- [Warrior V47](previews/skills/design/README.md) · [เดโม V53](previews/skills/live/) · [สมุดภารกิจ V57](previews/quests/live/README.md)

เอกสารเก่าระบุสถานะในวันที่เขียน งานนี้ใช้คลัง Blackwell-cc/MMORPG แยกจากเกมเดิม ยึดคำสั่งล่าสุดของเจ้าของและแผนที่อนุมัติ ตาม [กติกากลาง](AGENTS.md)

</details>
