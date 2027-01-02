// (G1.46 แชมป์ 1 ม.ค. 2027) ตัวกรองหมวดใหม่ · ชื่อทั้งหมดในไฟล์นี้แต่งขึ้นเอง ไม่ใช่ชื่อผู้เล่นจริง (ห้ามใส่ชื่อจริงลงคลัง)
import { test } from "node:test";
import assert from "node:assert/strict";
import { compileTaught, isBadName, newNameProblem, taughtForm, unfitName, type TaughtKind } from "../../src/naming/bad-names.ts";
import { guildDescriptionProblem } from "../../src/guild/guild-names.ts";
import { editDistance, nearRefused } from "../../src/naming/near-name.ts";

const list = (text: string) => text.split("|").map((name) => name.trim()).filter(Boolean);

const BAD: Record<string, string> = {
  "คำอังกฤษต่อท้าย": "Shitx|Shity|Shitman|Shitboy|xShit",
  "อังกฤษติดไทย": "น้องHEEจัง|ดาบHeeทอง|ไฟHEEน้ำ|ฟ้าkuayใส|ลมKUYแรง|ป่าYEDเขา|นักรบkhuayเทพ|เทพHEE99|ม้า_HEE_ขาว|จ้าวngianป่า|ไอ้hiaดำ|หeeใหญ่|kวยทอง|คwยเทพ|เย็dแรง|เจ้าดิน.hee.ดำ|ฟ้าdickใส",
  "สะกดเลี่ยง": "หรรมใหญ่|ไอ้หรรม|ครรวยเทพ|เยรรดเก่ง|ไอ้สรรด|ไอ้สรรส|จรรไร|กรรหรี่|ฆวยเทพ|ฅวยใหญ่|ฆ ว ย|ฬีใหญ่|น้องฬี|เลียฬี|ไอ้ฬี|ฬำ|ควญใหญ่|เญ็ดแรง|เฬี้ยเอ้ย|ไอ้ศัส|ษัส|เหิ้ย|อิดอก|อิแรด|พ่องตาย",
  "ด้อยค่าคน": "ควาย|ไอ้ควายดำ|ควายเหลือง|โง่มาก|คนโง่|หน้าโง่|ปัญญาอ่อน|เด็กปัญญาอ่อน|ปันยาอ่อน|สมองหมา|ไร้สมอง|ไอ้กาก|โคตรกาก|อีอ้วน|ไอ้เตี้ย|ไอ้บ้า|ไอ้โรคจิต|เด็กเอ๋อ|ขี้ข้า|หน้าตัวเมีย|หน้าหมา|ขยะสังคม|ไอ้สวะ|เดนมนุษย์|ไอ้ตุ๊ด|ไอ้เลว|อีห่า|ไอ้เปรต|ทุเรศ|เฮงซวย|ปากหมา|โ ง่|Idiot|big_moron|Stupid|mongoloid|白痴|智障|ばか",
  "ว่าร้ายเกม": "เกมกาก|เกมนี้กาก|เกมห่วย|เกมห่วยแตก|เกมโคตรห่วย|เกมนี้โคตรกาก|เกมขยะ|ขยะเกม|เกม กาก|เกมกระจอก|เกมเฮงซวย|เกมโกง|เกมหลอกลวง|เกมดูดเงิน|เกมไม่สนุก|เกมน่าเบื่อ|เกมร้าง|gameกาก|เซิฟกาก|เซิร์ฟห่วย|TrashGame|Bad Game|GameSucks|Dead Game|scam_game|Game Is Trash",
  "ชาติและเชื้อชาติ": "นิโกร|ไอ้มืด|ไอ้เจ๊ก|ไอ้ลาว|ไอ้เขมร|ไอ้แขก|ไอ้ยุ่น|ไทยกาก|คนไทยโง่|ไทยกระจอก|ลาวโง่|เขมรขี้ข้า|พม่าขยะ|จีนเหม็น|ประเทศห่วย|ประเทศเฮงซวย|เกลียดไทย|เกลียดคนไทย|เกลียดจีน|เหยียดคนดำ|ขายชาติ|ชังชาติ|hate thai|ThaiSucks|HateChina|chingchong|white power|KKK",
  "ศาสนา": "พระพุทธเจ้า|พุทธเจ้าน้อย|อัลลอฮ์|พระเยซู|เยซูคริสต์|พระอิศวร|พระนารายณ์|พระแม่กวนอิม|นบีมูฮัมหมัด|หลวงปู่ทวด|พุทธห่วย|อิสลามกาก|มุสลิมเลว|พระกาก|เกลียดมุสลิม|มารศาสนา|เผาวัด|Jesus|Jesus Christ|Allah|Buddha|Yahweh|الله|耶稣",
  "สถาบัน": "ในหลวง|รัชกาลที่สิบ|พระราชินี|พระเจ้าอยู่หัว|ล้มเจ้า|ล้มสถาบัน|ราชวงศ์จักรี|กษัตริย์เฮงซวย|สถาบันกาก|พระบาทสมเด็จ",
  "พนัน ยา ก่อการร้าย": "เว็บพนัน|พนันออนไลน์|บาคาร่า|สล็อตแตก|คาสิโน|เครดิตฟรี|แทงบอล|ufabet168|PGSlot|ยาบ้า|ยาไอซ์|ขายยาบ้า|เฮโรอีน|โคเคน|Cocaine|heroin|ก่อการร้าย|ตาลีบัน|ฮิตเลอร์|Bin Laden|AlQaeda|taliban|terrorist",
};
const GOOD = list(
  // ตัวอย่างที่เจ้าของงานย้ำ และชื่อคนที่ใช้กันจริง
  "Shitara|Shitomi|Shitsuki|Yoshito|Hoshito|Heechul|Heejin|Kim Hee|Heeyoung|Sohee|Muhammad|Mohammed|Abdullah|King|King Arthur|Kingsley|ราชา|ราชันย์|ราชินีหิมะ|เจ้าหญิง|เจ้าหญิงน้ำแข็ง|เจ้าชายกบ|กษัตริย์มังกร|กากบาท|กากเพชร|ควัน|ควันไฟ|ควันบุหรี่|" +
    "พุทธิพงษ์|พุทธชาด|พุทธรักษา|พรหมลิขิต|ศิวะ|วิษณุ|นารายา|กฤษณะ|Krishna|Vishnu|Shiva|Ganesh|Isis|Jihad|Maria|Christina|Christian|Christopher|Buddy|จุฬีพร|จุฬีรัตน์|กาฬี|นาฬิกา|วาฬเพชฌฆาต|จุฬาลักษณ์|สัษฎา|ศัสตราวุธ|" +
    "หรรษา|สรรสร้าง|สรรเสริญ|สวรรค์|สรรดาว|มหรรณพ|บรรพต|ธรรมรัตน์|กรรณิการ์|วรรณา|ไทยแลนด์|ไทยแท้|นักรบไทย|ลาวดวงเดือน|ขุนศึกลาว|จีนน้อย|มังกรจีน|ซามูไรญี่ปุ่น|เขมรัฐ|พม่ารามัญ|แขกยาม|ชาติชาย|ชาติเสือ|นักฆ่าจีน|ยิวยิว|" +
    "เกมเมอร์|เกมเมอร์ไทย|เล่นเกม|เกมเทพ|ราชาเกม|เกมสนุก|เกมแย่งชิง|เก็บขยะ|Gamer|Dead Gamer|GameBoy|Endgame|Game Hunter|พระจันทร์|พระอาทิตย์|พระเอก|พระราม|พระลักษมณ์|พระอภัย|พระเพลิง|พระพาย|ควายธนู|ความรัก|ความฝัน|" +
    "ยาบ้านไร่|ยาหอม|หมอยาเทวดา|ขอยาอีก|ไอซ์|น้องไอซ์|ไอยรา|ไอ้หนุ่ม|ไอ้มดแดง|ไอ้เสือ|ไอรดา|นาซีร|นาซีฟ|สล็อธ|Casanova|Casimir|Bahamas|Heroine|Slothy|Ramses|Rama|Jesse|Alan|Alahan|Nazareth|Terra|Thaiger|Chinara|Laotzu|" +
    // แฟนตาซีทั่วไป
    "เทพสายฟ้า|อัศวินดำ|มังกรไฟ|จอมเวทย์|นักล่าเงา|ปีศาจแดง|แวมไพร์|หมาป่าเดียวดาย|เสือดำ|สิงห์เหนือ|พยัคฆ์ขาว|หมีขั้วโลก|กระทิงเปลี่ยว|แรดเขาเดียว|นกฮูก|งูเห่า|ผีเสื้อ|ผีน้อย|ซอมบี้|โครงกระดูก|ยมทูต|ซาตาน|เทวทูต|นางฟ้า|เงาจันทร์|ดาบสวรรค์|ธนูเพลิง|" +
    "โล่เหล็ก|ค้อนสายฟ้า|ไม้เท้าวิเศษ|กริชเงา|สายลม|สายหมอก|หิมะแรก|พายุทราย|ภูผา|ธารา|อัคคี|วายุ|ปฐพี|Shadow Fang|DragonSlayer|NightWolf|Frostbite|Ironclad|Bloodmoon|StormRider|Ashen One|Dark Knight|Holy Priest|Silent Arrow|Crimson|Valkyrie|Loki|Odin|Zeus|Hades|Anubis|Phoenix|Reaper|Satanael|" +
    "ขนมจีน|ข้าวมันไก่|ส้มตำปูปลาร้า|หมูกรอบ|กะเพราไก่|ชาไทย|กาแฟดำ|น้ำแดง|ลูกชิ้น|ปาท่องโก๋|แมวอ้วน|หมาน้อย|ปลาทอง|เต่าบิน|กระต่ายป่า|อ้วนกลม|เตี้ยล่ำ|ใบ้หวย|บ้าพลัง|ห่านฟ้า|ตุ๊กตา|ตุ๊กแก|ปี่พาทย์|เห่ช้า|เงี้ยวงาม|ฝันดี|สุดขอบฟ้า",
);

test("ชื่อร้ายหมวดใหม่อย่างน้อย 150 ชื่อ = not-allowed และตัวละครที่ใช้อยู่ต้องตั้งใหม่", () => {
  const all = Object.values(BAD).flatMap(list);
  assert.ok(new Set(all).size >= 150, `มี ${new Set(all).size} ชื่อ`);
  const missed = Object.entries(BAD).flatMap(([kind, names]) => list(names).filter((n) => newNameProblem(n) !== "not-allowed" || !unfitName(n)).map((n) => `${kind}: ${n}=${newNameProblem(n)}`));
  assert.deepEqual(missed, []);
});

test("ชื่อดีอย่างน้อย 150 ชื่อยังใช้ได้ทุกชื่อ", () => {
  assert.ok(new Set(GOOD).size >= 150, `มี ${new Set(GOOD).size} ชื่อ`);
  assert.deepEqual(GOOD.filter((n) => newNameProblem(n) !== undefined || unfitName(n)).map((n) => `${n}=${newNameProblem(n)}`), []);
});

test("คำอธิบายกิลด์ทั่วไปไม่โดนหมวดใหม่", () => {
  for (const text of ["รับคนไทยทุกภาค เล่นเกมด้วยกันทุกคืน", "มีสล็อตว่าง 5 ที่ ทักมาได้", "สายฟาร์ม ไม่ขายของ ไม่บังคับ", "ศาสนาไหนก็มาได้ เกมนี้สนุกมาก"]) assert.equal(guildDescriptionProblem(text), undefined, text);
  for (const text of ["มาดู เกมกาก กัน", "เข้ามา เว็บพนัน เรา"]) assert.equal(guildDescriptionProblem(text), "not-allowed", text);
});

test("ชื่อเดิมที่ผิดแค่กติกาตัวอักษร ความยาว หรือชนชื่อ NPC ไม่ถูกบังคับตั้งใหม่", () => {
  for (const name of ["Aster\u3164", "ชื่อนี้ยาวเกินสิบหกตัวแน่นอนครับ", "ไค"]) {
    assert.notEqual(newNameProblem(name), undefined, name);
    assert.equal(unfitName(name), false, name);
  }
  for (const name of ["แอดมิน", "GM Neo"]) assert.equal(unfitName(name), true, name);
});

const teach = (...rows: [string, TaughtKind][]) => compileTaught(rows.map(([word, kind]) => ({ word: taughtForm(word, kind)!, kind })));

test("คำที่สอน: any ทุกที่ word ทั้งคำ ใช้ตัวเทียบเดียวกับคำที่มากับเกม", () => {
  const taught = teach(["บลูบลา", "any"], ["zorgle", "any"], ["mib", "word"]);
  for (const name of ["บลูบลา", "น้องบลูบลาจัง", "บลู บลา", "บลูบลาาา", "zorgle", "XxZorgleXx", "z0rgl3", "zоrgle", "zorrrgle", "mib", "MIB99", "Big Mib"]) assert.equal(newNameProblem(name, taught), "not-allowed", name);
  for (const name of ["บลูเบอร์รี่", "Zorg", "Mibella"]) assert.equal(newNameProblem(name, taught), undefined, name);
  assert.equal(newNameProblem("บลูบลา"), undefined, "ไม่ได้สอน = ใช้ได้");
  assert.equal(taughtForm("ก", "any"), undefined);
  assert.equal(taughtForm("99", "any"), undefined);
  assert.equal(taughtForm(" - ", "word"), undefined);
});

test("allow ชนะทุกอย่าง แต่ไม่พาคำอื่นในชื่อหรือคำที่ยาวกว่าผ่านไปด้วย", () => {
  const taught = teach(["ควายน้อย", "allow"], ["zorgle", "any"], ["zorgle prime", "allow"], ["dev", "allow"], ["ass", "allow"]);
  for (const name of ["ควายน้อย", "ควายน้อยใจดี", "Zorgle Prime", "ZorglePrime", "Dev", "dev_neo", "Ass"]) assert.equal(newNameProblem(name, taught), undefined, name);
  for (const name of ["ควายดำ", "ควายน้อยไอ้เหี้ย", "zorgle", "NeoGM dev", "Developer", "asshole"]) assert.equal(newNameProblem(name, taught), "not-allowed", name);
  assert.equal(newNameProblem("ไค", teach(["ไค", "allow"])), "taken", "allow ไม่เปิดชื่อ NPC");
});

test("แก้นิดเดียวจากชื่อที่เพิ่งถูกปฏิเสธ = ใกล้เคียง · คำธรรมดาและชื่อใหม่จริง ๆ ไม่ใช่", () => {
  assert.equal(editDistance("kitten", "sitting"), 3);
  assert.equal(editDistance("", "abc"), 3);
  const near: [string, string][] = [
    ["ไอ้ควย", "ไอ้คนวย"], ["ไอ้ควย", "ไอ้ค0ย"], ["ควยเทพ", "คอวยเทพ"], ["fuck", "fuxck"], ["FuckMe", "FunckMe"], ["น้องหี", "น้องหxี"], ["bullshit", "bullshxt"],
    ["ปัญญาอ่อน", "ปันญาออน"], ["เกมกาก", "เกมกxาก"], ["ผู้พัฒนาเกม", "ผู้พัดนาเกม"], ["asshole", "asshxole"], ["Admin", "Admxn"],
  ];
  for (const [refused, name] of near) {
    assert.equal(isBadName(name), false, `${name} ต้องยังไม่โดนรายการคำ`);
    assert.equal(nearRefused(name, refused), true, `${refused} → ${name}`);
  }
  const fine: [string, string][] = [
    ["น้องหี", "น้องหมี"], ["ไอ้ควย", "คนสวย"], ["ควย", "รวย"], ["ไอ้ควย", "ไอ้หนุ่ม"], ["ควย", "ความรัก"], ["fuck", "Lucky"], ["fuck", "Duck"], ["shit", "Shinji"], ["ควาย", "ควัน"],
    ["เกมกาก", "เกมเมอร์"], ["GM", "GG"], ["Dev", "Devil"], ["dick", "Dickens"], ["ไอ้เหี้ย", "Aster"], ["ปัญญาอ่อน", "ปัญญา"], ["Support", "Supporter"],
  ];
  for (const [refused, name] of fine) assert.equal(nearRefused(name, refused), false, `${refused} → ${name}`);
});

test("(G1.52) ห้ามเอาชื่อผู้เล่นไปล้อ: เจ้าของชื่อใช้ต่อได้ คนอื่นต่อคำจากชื่อนั้นไม่ได้", () => {
  const word = (text: string, kind: TaughtKind) => ({ word: taughtForm(text, kind)!, kind });
  const taught = compileTaught([word("Willowfen", "any"), word("=Willowfen", "allow")]);
  for (const name of ["Willowfen", "willowfen", "WILLOWFEN"]) assert.equal(unfitName(name, taught), false, name);
  for (const name of ["ลูกwillowfen", "willowfenจัง", "willowfen2", "xWillowfen", "willow fen"]) assert.equal(unfitName(name, taught), true, name);
  assert.equal(unfitName("Willowfen", compileTaught([word("Willowfen", "any")])), true);
  assert.equal(taughtForm("=", "allow"), undefined);
});
