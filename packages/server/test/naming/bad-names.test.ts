// (G1.38 แชมป์ 29 ธ.ค. 2026) ห้ามชื่อตัวละครที่เป็นคำหยาบทุกภาษาและชื่อแอบอ้างทีมงาน โดยชื่อปกติต้องยังใช้ได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVICE_NPC_NAMES, STORY_NPC_NAMES } from "@upclass/shared/data/npc-names.ts";
import { playerNameProblem } from "@upclass/shared/rules/player-name.ts";
import { isBadName, newNameProblem } from "../../src/naming/bad-names.ts";
import { decideName } from "../../src/persistence/name-choice.ts";

const list = (text: string) => text.split("|").map((name) => name.trim()).filter(Boolean);

test("คำหยาบหลายภาษา = not-allowed", () => {
  const bad: Record<string, string> = {
    ไทย: "ควย|ไอ้เหี้ย|เย็ดแม่|หีใหญ่|พ่อมึงตาย|อีดอกทอง|สัส|ไอ้สัตว์|เชี่ยเอ้ย|แม่ง|เสือก|ขี้เสือก|ตอแหล|กูเทพ|กะหรี่|เงี่ยน|น้อง หี",
    ลาวเขมรพม่า: "ຄວຍ|ចុយម៉ែ|လိုး",
    เวียดนาม: "địt mẹ|đụ má|lồn|cặc|vcl",
    อินโดฟิลิปปินส์: "kontol|Ngentot|jancok|anjing|putang ina|tangina mo|gago",
    จีน: "操你妈|傻逼|草泥马|雞巴|婊子|王八蛋|caonima|他妈的",
    ญี่ปุ่น: "ちんこ|チンコ|ﾁﾝｺ|マンコ|くそ|死ね|セックス",
    เกาหลี: "씨발|시발놈|병신|개새끼|좆|ㅅㅂ|보지",
    รัสเซียยูเครน: "хуй|пиздец|сука|блять|ёбаный|курва|cyka blyat",
    ยุโรปตะวันออก: "kurwa|chuj|kurva|piča|kokot|jebote|geci|pula",
    กรีก: "μαλάκας|πουτάνα",
    เยอรมันดัตช์: "Scheiße|Scheisse|Arschloch|Hurensohn|klootzak|kanker",
    ฝรั่งเศสสเปนโปรตุเกสอิตาลี: "putain|enculé|pute|mierda|Hijo de Puta|coño|caralho|filho da puta|porra|cazzo|vaffanculo",
    นอร์ดิกตุรกี: "fitta|jävla|vittu|orospu|siktir|amına koyim|göt",
    อาหรับเปอร์เซียฮีบรู: "شرموطة|قحبة|كس امك|جنده|مادرجنده|זונה|כוסאמק",
    อินเดีย: "madarchod|Bhen chod|chutiya|मादरचोद|चूतिया|খানকি|புண்டை|లంజ|മൈര്",
    อังกฤษ: "fuck|Fucker|shit|bitch|asshole|dick|cunt|nigger|whore|porn|Adolf Hitler|nazi|pussy|sex",
  };
  for (const [lang, names] of Object.entries(bad)) for (const name of list(names)) assert.equal(newNameProblem(name), "not-allowed", `${lang}: ${name}`);
});

test("เลี่ยงด้วยเว้นวรรค ขีด ตัวซ้ำ เลขแทนตัวอักษร ตัวหน้าตาเหมือน หรือเติมคำ ก็ไม่ได้", () => {
  for (const name of list("F U C K|f.u.c.k|fuuuuck|FuCk69|5h1t|sh1t|d1ck|BigDick|xXDickXx|b1tch|n1gg3r|a s s|dick_007|ค ว ย|fu ck|f uck|porco dio|Dio Cane|kill yourself|Sieg Heil|ค.ว.ย|ควยยยย|คววย|เห-ี้ย|เหี้ยยย|หี69|\u0430sshole|ｆｕｃｋ|كـــس امك"))
    assert.notEqual(newNameProblem(name), undefined, name);
});

test("แอบอ้างผู้พัฒนา ทีมงาน หรือระบบ = not-allowed ทั้งหน้าเกมและเซิร์ฟเวอร์", () => {
  const staff = list(
    "GM|G M|gm01|NeoGM|GM Neo|Dev|dev_neo|BigDev|D3v|Developer|Game Developer|Admin|4dm1n|SuperAdmin|Adminnn|Mod|Moderator|Staff|Owner|Official Neo|System|Support|Game Master|UPCLASS|UpClass Team|Server|" +
      "ผู้พัฒนา|นักพัฒนาเกม|ทีมพัฒนา|แอดมิน|แอด|จีเอ็ม|จีเอ็มนีโอ|ทีมงาน|เจ้าของเกม|คนสร้างเกม|เจ้าหน้าที่|ระบบ|ผู้ดูแล|อัปคลาส|เกมมาสเตอร์|" +
      "管理员|官方客服|运营 管理員|運営|開発者|운영자|관리자|админ|Модератор|разработчик|Quản Trị|desarrollador|مطور",
  );
  for (const name of staff) assert.equal(playerNameProblem(name), "not-allowed", name);
});

test("ชื่อปกติที่มีคำต้องห้ามซ้อนอยู่ ยังใช้ได้", () => {
  const fine = list(
    // ไทย
    "หีบสมบัติ|นักเชี่ยวชาญ|เชี่ยวกราก|เหี้ยมหาญ|กระดองเต่า|กระดอนได้|เสือกระโดด|เสือกล้า|เสือกินไก่|แม่งาม|แม่งู|พ่องาน|หมอยา|หมอยิ้ม|สัดส่วนทอง|แกงกะหรี่|ดอกทองกวาว|กูเกิล|กูรู|ประตูเมือง|สัตว์ป่า|สวัสดี|สุวรรณี|วิสัยทัศน์|เจี๊ยวจ๊าว|คุยกัน|กล้วยหอม|ช่วยด้วย|พัฒนา|ร้านขนม|ห้ำหั่น|ใบไม้เหี่ยว|เหียง|หี่|บริษัท|มหาหิงคุ์|แม่มด|พ่อมด|หมึกย่าง|แตงโม|น้องแอดดี้|ชาตรี|ตีนตะขาบ|" +
      "สมชาย|สมหญิง|พรทิพย์|ณัฐวุฒิ|กิตติศักดิ์|อนุสรณ์|ธนพล|วรัญญา|ปัณณวิชญ์|ศักดิ์สิทธิ์|มะลิ|ข้าวหอม|นักดาบ|เทพสายฟ้า|" +
      // ชื่อไทยเขียนอังกฤษ
      "Pornthip|Pornchai|Siriporn|Supaporn|Kanokporn|Anusorn|Titiporn|Kukrit|Phuket|Somsak|Nattapong|Chaiwat|Pakin|Porntida|Suphakit|Kittisak|" +
      // อังกฤษและอื่น ๆ
      "Hancock|Peacock|Dickens|Dickson|Essex|Sussex|Middlesex|Cassandra|Assassin|Classy|Bass Hunter|Grapes|Therapist|Draper|Analisa|Analyst|Titan|Titania|Cumberland|Cucumber|Document|Buttercup|Shiitake|Yoshitaka|Ishita|Toshi Tanaka|Nigel|Niger|Nigeria|Montenegro|Scunthorpe|Penny|Fukuda|Fukushima|Then Taiga|Rabbit Chan|Who Rebels|Jack Assassin|Fat Assassin|Dinamo|Foxyeti|DEV1L|Mod3rn|Badminton|Mishima|Sextant|Swank|Spice|Paprika|Raccoon|Tycoon|Cocoon|Kiki|Nazira|Matsushita",
  );
  fine.push(
    ...list("Modern|Devon|Devil|Gmork|Systema|Sigma|Badminton|Command|Mode|Modest|Staffan|Supporter|Observer|Preserver|Magma|Gamer|Neo|King Arthur|xXDragonXx|Mr. Slime|O-Ren|Café Noir|Zoë|Hero_01|Player 455|8008|1337|A55|B2B|" +
      "シンジ|パチンコ|はなこ|さくら|しねま|田中|小妖精|王小明|李白|龙之心|他是王|민수|서연|시발점|미니미|건강간식|빙신|보지마|자지마|새끼고양이|Михаил|Наташа|Екатерина|Себастьян|Нина|Нигер|محمد|مسکونی|نيك|فاطمة|كسرى|דוד|राम|लंडन|मुजीब|अर्जुन|Nguyễn An|Huy|Lan Anh|Đức|Phúc|Müller|François|Peña|Computadora|Reputation|Desviado|Vergara|Jebediah|Kurvin"),
  );
  const blocked = fine.filter((name) => newNameProblem(name) !== undefined).map((name) => `${name}=${newNameProblem(name)}`);
  assert.deepEqual(blocked, []);
});

test("ชื่อ NPC ยังเป็น taken และชื่อ NPC ไม่ใช่คำหยาบ", () => {
  for (const { name } of [...Object.values(SERVICE_NPC_NAMES), ...Object.values(STORY_NPC_NAMES)]) {
    assert.equal(isBadName(name), false, name);
    assert.equal(newNameProblem(name), "taken", name);
  }
});

test("ตั้งชื่อครั้งแรกในห้อง: เหตุ not-allowed · ตัวละครที่ตั้งชื่อแล้วไม่ถูกตรวจซ้ำ", () => {
  assert.deepEqual(decideName({ name: "Hunter", chosen: false }, "f u c k", () => false), { ok: false, reason: "not-allowed", name: "Hunter" });
  assert.deepEqual(decideName({ name: "Hunter", chosen: false }, "ผู้พัฒนาเกม", () => false), { ok: false, reason: "not-allowed", name: "Hunter" });
  assert.equal(decideName({ name: "Dev", chosen: true }, "Dev", () => false).ok, true);
});
