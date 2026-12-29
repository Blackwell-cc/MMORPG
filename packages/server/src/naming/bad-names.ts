// (G1.38 แชมป์ 29 ธ.ค. 2026) คำหยาบ คำลามก และคำเหยียดที่ห้ามใช้เป็นชื่อตัวละคร · เจ้าของสั่ง "ทุกภาษา"
// อยู่ฝั่งเซิร์ฟเวอร์ที่เดียว: หน้าเกมไม่มีรายการนี้ (ไม่ให้เปิดดูเพื่อหาทางเลี่ยง) และแก้คำได้โดยไม่ต้องแก้หน้าเกม
// เติมคำใหม่: ใส่ในกลุ่มที่ถูกแล้วรัน packages/server/test/naming/bad-names.test.ts ซึ่งมีชื่อดี ๆ ที่ต้องยังใช้ได้
//   any  = อยู่ตรงไหนของชื่อก็ไม่ได้ (มองข้ามเว้นวรรค - _ . ตัวซ้ำ และเลขแทนตัวอักษร) ใช้กับคำที่ไม่ไปซ้อนในคำดี
//          อักษรอังกฤษที่ต่อกันข้ามคำยาวไม่นับ ("Rabbit Chan" "Then Taiga" "Jack Assassin" ใช้ได้)
//   word = ห้ามเฉพาะเมื่อเป็นทั้งคำหรือทั้งชื่อ ("Hancock" "Pornthip" ใช้ได้)
//   end  = ห้ามเมื่ออยู่ท้ายคำ (ไทยเขียนติดกัน: "เสือกระโดด" "แม่งาม" ใช้ได้)
//   accentAny / accentWord = เทียบแบบมีเครื่องหมายบนตัวอักษร (ไม่มีเครื่องหมายแล้วเป็นคำอื่น)
import { playerNameLookKey, playerNameProblem, playerNameTokens, type PlayerNameProblem } from "@upclass/shared/rules/player-name.ts";

interface Words {
  any?: string;
  word?: string;
  end?: string;
  accentAny?: string;
  accentWord?: string;
}

const WORDS: Record<string, Words> = {
  th: {
    any: `ควย ค้วย ค่วย ฆวย ฅวย คvย คุวย เย็ด เย๊ด เยดแม่ เยดเข้ เยดเป็ด เย็ก เยสแม่ เยสเข้ หี แตด จู๋ จิ๋ม เจี๊ยว กระดอ เงี่ยน เหี้ย เฮี้ย เชี่ย เชี้ย เชรี่ย เชรี้ย เหรี้ย
      สัด สัส ไอ้สาด ไอ้สัตว์ อีสัตว์ ไอสัตว์ แสรด มึง มรึง กูเอง กูเทพ กูเก่ง กูหล่อ กูสวย กูไง กูนี่ กูจะ กูไม่ กูคือ กูรัก กูชื่อ
      อีดอก ดอกทอง อีตัว กะหรี่ กระหรี่ อีร่าน อีแรด อีควาย ไอ้ควาย ไอควาย ไอ้หมา อีหมา ไอ้เวร เวรตะไล ส้นตีน ตอแหล ระยำ จัญไร อัปรีย์ ชาติหมา ชาติชั่ว ชิงหมาเกิด สถุน สถุล
      โคตรพ่อ โคตรแม่ พ่อมึง แม่มึง หน้าส้น สันดานหมา ชักว่าว น้ำแตก แตกใน น้ำเงี่ยน ข่มขืน หื่นกาม นมโต ตูดหมึก`,
    word: `กู`,
    end: `เสือก แม่ง พ่อง หมอย หำ กู ร่าน`,
  },
  thLatin: { any: `yedmae yetmae yedkhe yedped yedhee heeyai eehia aihia aihere aisus aisud eedok`, word: `kuay kuy khuay yed yedd yedmom ngian` },
  lo: { any: `ຄວຍ ເຢັດ ສີ້ແມ່ ຫີ` },
  km: { any: `ចុយ កណ្ដួយ` },
  my: { any: `လိုး လီး စောက်ဖုတ် စောက်ပတ် မအေလိုး ဖာသည်` },
  vi: {
    any: `ditme djtme ditconme dumemay`,
    word: `vcl clmm dmm dcm vkl`,
    accentAny: `địt đụmá đụmẹ đụmạ đéo lồn cặc buồi đĩ`,
  },
  id: { any: `kontol ngentot ngewe jancok jancuk bangsat goblok pukimak pantek jembut bajingan bokep`, word: `lonte memek anjing pepek puki peler entot tempik tolol asw` },
  tl: { any: `putangina tangina tarantado kantot pekpek pokpok hindot`, word: `putang gago ulol burat kupal puke` },
  zh: {
    any: `操你 操妳 肏 草你妈 草你媽 草泥马 草泥馬 日你妈 日你媽 干你娘 幹你娘 傻逼 傻屄 傻比 煞笔 煞筆 妈的 媽的 他妈 他媽 你妈逼 妈逼 媽逼 屄 鸡巴 雞巴 鷄巴 屌 婊子 贱人 賤人 贱货 賤貨 妓女 强奸 強姦 强姦 轮奸 輪姦 迷奸 阴道 陰道 阴茎 陰莖 阴毛 陰毛
      性交 做爱 做愛 口交 肛交 精液 自慰 手淫 淫 色情 支那 王八蛋 龟头 龜頭 狗日的 狗杂种 狗雜種 杂种 雜種 婊 去死 死全家 冚家铲 冚家鏟 仆街 扑街 撲街 閪 𨳒 𨶙 纳粹 納粹 希特勒`,
  },
  pinyin: { any: `caonima caonimabi nimabi`, word: `shabi tamade jiba cnm nmsl` },
  ja: {
    any: `ちんこ ちんぽ まんこ おめこ きんたま せっくす ふぇらちお おなにー やりまん きちがい 気違い 気狂い 死ね 強姦 売春 売女 淫 糞 くそやろう くたばれ ひとらー`,
    word: `くそ れいぷ しね chinko chinpo manko omanko kuso`,
  },
  ko: {
    any: `씨발 씨팔 씨빨 시발 시팔 쉬발 병신 븅신 개새끼 개색기 개쌔끼 씹 썅 쌍년 쌍놈 지랄 좆 좃같 존나 창녀 창년 섹스 강간 느금 니애미 니어미 엠창 미친놈 미친년 보짓 자짓 히틀러 ㅅㅂ ㅆㅂ ㅂㅅ ㅈㄹ`,
    word: `보지 자지 새끼 걸레 니미`,
  },
  ru: {
    any: `хуй хуя хуев хуесос хуета хуеп пизд ебат ебал ебан ебло ебуч ёбан ёбну блят бляд мудак мудил пидор пидар пидр гандон гондон залуп шлюх дрочи сперма долбоеб долбоёб гитлер`,
    word: `сука суки сучка манда ебу еби ёб минет жопа чмо blyat cyka blyad pizda pidor pidar mudak`,
  },
  uk: { any: `їбат їбан йобан курва курви`, word: `йоб гівно` },
  pl: { any: `kurwa kurwy chujow pierdol pierdal jebac jebany jebana skurwysyn skurwiel spierdal`, word: `chuj cipa kutas pizda huj` },
  cs: { any: `kurva zmrd mrdka`, word: `kokot kokoti jebat hovno pica`, accentWord: `piča píča čurák` },
  sh: { any: `jebemti jebote`, word: `jebem kurac kurcina picka`, accentWord: `pička` },
  hu: { any: `baszd faszfej kurvaanyad`, word: `fasz geci picsa buzi` },
  ro: { any: `futut futemi`, word: `pula muie curva` },
  el: { any: `μαλακα μαλακι γαμωτο γαμησ γαμιε πουτανα πουστη αρχιδι καριολ`, word: `μουνι malaka gamoto` },
  de: { any: `scheisse scheiße arschloch fotze hurensohn wichser schlampe schwuchtel missgeburt siegheil heilhitler`, word: `heil ficken ficker fick nutte nutten hure arsch scheiss scheiß` },
  nl: { any: `kutwijf klootzak kankerlijer`, word: `kanker hoer kut neuken` },
  fr: { any: `putain salope connard connasse encule branleur couille niquetamere niquetamer filsdepute`, word: `pute putes merde niquer batard` },
  es: { any: `hijodeputa hijadeputa putamadre mierda pendejo pendeja cabron chingar chingada chingatu gilipolla maricon malparido gonorrea`, word: `puta puto putas putos verga joder polla culero`, accentAny: `coño` },
  pt: { any: `caralho filhodaputa buceta boceta piroca punheta xoxota arrombado vaisefoder`, word: `porra foda fodase merda viado vadia cuzao` },
  it: { any: `vaffanculo stronzo stronza puttana coglione porcodio diocane porcamadonna`, word: `cazzo minchia frocio` },
  nordic: { any: `knulla kukhuvud`, word: `fitta fitte kuk faen vittu huora perkele`, accentAny: `jävla kyrpä` },
  tr: { any: `orospu siktir sikerim sikeyim yarrak amcik aminakoy aminakoyim`, word: `amk amq kahpe`, accentWord: `piç göt` },
  ar: { any: `شرموط قحبة قحبه عاهرة كسمك كسامك كسختك منيوك متناك ابنالقحبه ابنالكلب يلعن هتلر`, word: `كس زب طيز خول sharmouta kosomak kosomk` },
  fa: { any: `جنده مادرجنده کسکش گایید`, word: `کیر کس کونی` },
  he: { any: `שרמוטה בןזונה כוסאמק כוסעמק מזדיין היטלר`, word: `זונה זין מניאק` },
  hi: {
    any: `madarchod maderchod behenchod bhenchod benchod bhosdi bhosdike bhosadi chutiya chutiye chutiyo मादरचोद बहनचोद भेनचोद बहेनचोद भोसड़ी भोसडी चूतिया चुतिया गांडू गाण्डू लौड़ा लौडा रंडी रण्डी हरामी माचिक्ने`,
    word: `gaand gandu lavda lauda harami चूत गांड लंड मुजी`,
  },
  ur: { any: `مادرچود بہنچود چوتیا گانڈو رنڈی`, word: `حرامی` },
  bn: { any: `চোদ মাগি মাগী খানকি ভোদা` },
  ta: { any: `புண்டை ஓத்தா தேவடியா`, word: `punda otha thevidiya` },
  te: { any: `దెంగు పూకు లంజ` },
  ml: { any: `മൈര് പൂറ് കുണ്ണ തായോളി` },
  si: { any: `හුත්ත පකයා හුකන` },
  en: {
    any: `fuck fvck phuck motherfuck bullshit shithead shitface dipshit bitch biatch whore slut faggot nigger nigga cocksucker dickhead dicksuck asshole arsehole bastard pussy vagina clitoris dildo blowjob handjob
      gangbang deepthroat cumshot jizz masturbat wanker childporn pornhub pornstar pornhwa pedophile paedophile retarded hitler siegheil killyourself hentai penis titties boobs orgasm`,
    word: `fuk fuq fck fuc fcuk fux shit shits shitty sh1t cunt cunts dick dicks cock cocks ass asses arse cum cums tits tit boob fag fags porn porno rape raper rapist pedo paedo milf anal anus sex twat wank vulva retard nazi nazis kike chink gook spic tranny paki coon kys bollocks badass dumbass jackass fatass`,
  },
};

/** คำดีที่มีคำต้องห้ามซ้อนอยู่: ตัดออกก่อนตรวจแบบ any */
const SAFE = `หีบ มหี เชี่ยว เหี้ยม กระดอง กระดอน กระดอก ดอกทองกวาว ดอกทองหลาง สัดส่วน สัสดี กะหรี่ปั๊บ แกงกะหรี่ ผงกะหรี่ ข้าวกะหรี่ เจี๊ยวจ๊าว จู๋จี๋ แตดแต๋ อีตัวน้อย อีตัวเล็ก ตอแหลม
  ຫີບ ぱちんこ しばいぬ 시발점 시발역 씹다 건강간`;

/** คาตาคานะ = ฮิรางานะ · สระและเครื่องหมายอ่านของอาหรับ/ฮีบรูที่เติมหรือไม่เติมก็ได้ */
const fold = (text: string) =>
  text
    .replace(/[\u30A1-\u30F6]/gu, (ch) => String.fromCodePoint(ch.codePointAt(0)! - 0x60))
    .replace(/[\u0640\u064B-\u0652\u0670\u0591-\u05C7]/gu, "");
const noAccent = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036F]/gu, "").normalize("NFC");
const plain = (text: string) => fold(noAccent(playerNameLookKey(noAccent(text))));
const accented = (text: string) => fold(playerNameLookKey(text)).normalize("NFC");
const joined = (text: string) => text.replace(/[ ._-]/gu, "");

/** เลขที่คนใช้แทนตัวอักษรอังกฤษ */
const LEET: Record<string, string> = { a: "a4", b: "b8", e: "e3", g: "g9", i: "i1l", l: "l1", o: "o0", s: "s5", t: "t7", z: "z2" };

/** คำ → แบบเทียบ: ตัวซ้ำกี่ตัวก็ได้ ("fuuuck") · คำอังกฤษ 4 ตัวขึ้นไปรับเลขแทนตัวอักษรด้วย ("sh1t") */
function pattern(word: string): string {
  const leet = /^[a-z]{4,}$/u.test(word);
  return [...word.matchAll(/(.)\1*/gu)]
    .map(([run, ch]) => {
      const one = leet && LEET[ch!] ? `[${LEET[ch!]}]` : ch!.replace(/[\\^$.*+?()[\]{}|]/gu, "\\$&");
      const n = [...run].length;
      return n > 1 ? `${one}{${n},}` : `${one}+`;
    })
    .join("");
}

const group = (pick: keyof Words, form: (text: string) => string) =>
  Object.values(WORDS)
    .flatMap((lang) => (lang[pick] ?? "").split(/\s+/u))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((word) => pattern(form(word)))
    .join("|");

/** สระ/วรรณยุกต์ไทยหรือลาวที่ตามมาทำให้เป็นคำอื่น ("หี่") · สระเอียก็เช่นกัน ("เหียง" "เหี่ยว") */
const THAI_END = "(?![\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECD])";
const ANY = new RegExp(`(?<!\u0E40(?=\u0E2B\u0E35))(?:${group("any", plain)})${THAI_END}`, "gu");
const WORD = new RegExp(`^(?:${group("word", plain)})$`, "u");
const END = new RegExp(`(?:${group("end", plain)})$`, "u");
const ACCENT_ANY = new RegExp(group("accentAny", accented), "u");
const ACCENT_WORD = new RegExp(`^(?:${group("accentWord", accented)})$`, "u");
const SAFE_WORDS = new RegExp(SAFE.split(/\s+/u).map((word) => plain(word)).join("|"), "gu");

/** ตัวเลขล้วนหรือเกือบล้วนไม่นับเป็นคำ ("8008" "4550") */
const lettersEnough = (hit: string) => [...hit].filter((ch) => !/\p{N}/u.test(ch)).length * 2 >= [...hit].length;
const hits = (text: string) => [...text.matchAll(ANY)].map(([hit]) => hit).filter(lettersEnough);

/** คำในชื่อ รวมแบบตัดเลขหัวท้าย ("dick69") และตัวเดี่ยวที่คั่นกัน ("s h i t") */
function* pieces(name: string, form: (text: string) => string): Generator<string> {
  yield joined(form(name));
  for (const token of playerNameTokens(name)) {
    const t = form(token);
    yield t;
    yield t.replace(/^\p{N}+/u, "");
    yield t.replace(/\p{N}+$/u, "");
    yield t.replace(/^\p{N}+|\p{N}+$/gu, "");
  }
}

/** ชื่อนี้มีคำหยาบ คำลามก หรือคำเหยียด */
export function isBadName(raw: string): boolean {
  const chunks = plain(raw).split(/[ ._-]+/u).filter(Boolean);
  if (chunks.some((chunk) => hits(chunk.replace(SAFE_WORDS, " ")).length > 0)) return true;
  // ต่อข้ามช่องว่าง: ภาษาที่เขียนติดกันนับเสมอ · อักษรอังกฤษนับเมื่อแยกเป็นชิ้นสั้น ๆ ("fu ck") หรือทั้งชื่อคือคำนั้น ("porco dio")
  const whole = chunks.join("");
  const cutUp = chunks.some((chunk) => [...chunk].length <= 2);
  if (hits(whole.replace(SAFE_WORDS, " ")).some((hit) => cutUp || hit === whole || /[^\p{Script=Latin}\p{N}]/u.test(hit))) return true;
  if (ACCENT_ANY.test(joined(accented(raw)))) return true;
  for (const piece of pieces(raw, plain)) if (piece !== "" && lettersEnough(piece) && (WORD.test(piece) || END.test(piece))) return true;
  for (const piece of pieces(raw, accented)) if (ACCENT_WORD.test(piece)) return true;
  return false;
}

/** กติกาของชื่อใหม่ฝั่งเซิร์ฟเวอร์: กติกากลาง แล้วคำหยาบ · ใช้ทุกทางที่ตั้งชื่อตัวละครได้ */
export function newNameProblem(raw: string): PlayerNameProblem | undefined {
  return playerNameProblem(raw) ?? (isBadName(raw) ? "not-allowed" : undefined);
}
