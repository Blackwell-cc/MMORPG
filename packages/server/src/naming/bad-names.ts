// (G1.38 แชมป์ 29 ธ.ค. 2026) คำหยาบ คำลามก และคำเหยียดที่ห้ามใช้เป็นชื่อตัวละคร · เจ้าของสั่ง "ทุกภาษา"
// อยู่ฝั่งเซิร์ฟเวอร์ที่เดียว: หน้าเกมไม่มีรายการนี้ (ไม่ให้เปิดดูเพื่อหาทางเลี่ยง) และแก้คำได้โดยไม่ต้องแก้หน้าเกม
// เติมคำใหม่: ใส่ในกลุ่มที่ถูกแล้วรัน packages/server/test/naming/bad-names.test.ts ซึ่งมีชื่อดี ๆ ที่ต้องยังใช้ได้
//   any  = อยู่ตรงไหนของชื่อก็ไม่ได้ (มองข้ามเว้นวรรค - _ . ตัวซ้ำ และเลขแทนตัวอักษร) ใช้กับคำที่ไม่ไปซ้อนในคำดี
//          อักษรอังกฤษที่ต่อกันข้ามคำยาวไม่นับ ("Rabbit Chan" "Then Taiga" "Jack Assassin" ใช้ได้)
//   word = ห้ามเฉพาะเมื่อเป็นทั้งคำหรือทั้งชื่อ ("Hancock" "Pornthip" ใช้ได้)
//   end  = ห้ามเมื่ออยู่ท้ายคำ (ไทยเขียนติดกัน: "เสือกระโดด" "แม่งาม" ใช้ได้)
//   accentAny / accentWord = เทียบแบบมีเครื่องหมายบนตัวอักษร (ไม่มีเครื่องหมายแล้วเป็นคำอื่น)
//   mixed = ห้ามเมื่ออักษรอังกฤษชุดนี้ติดกับอักษรไทย ("น้องHEEจัง") เขียนแยกเป็นชื่ออังกฤษล้วนยังใช้ได้ ("Heejin" "Kim Hee")
//   whole = ห้ามเมื่อเป็นทั้งชื่อ (พระนามที่เป็นส่วนหนึ่งของชื่อคนจริง "عبد الله")
// (G1.46 1 ม.ค. 2027) หมวดเพิ่ม: ด้อยค่าคน ว่าร้ายเกม ดูหมิ่นชาติ ศาสนา สถาบัน พนัน/ยาเสพติด/ก่อการร้าย
// คำที่ทีมงานสอนเพิ่มตอนเกมเปิดอยู่ไม่ได้อยู่ในไฟล์นี้: naming/name-memory.ts (ตาราง name_words) ส่งเข้ามาเป็น Taught
import { isNpcName, isStaffName, normalizePlayerName, playerNameLookKey, playerNameProblem, playerNameTokens, type PlayerNameProblem } from "@upclass/shared/rules/player-name.ts";
import { soundsLikeStaff, thaiReadings } from "./mixed-script.ts";

interface Words {
  any?: string;
  word?: string;
  end?: string;
  accentAny?: string;
  accentWord?: string;
  mixed?: string;
  whole?: string;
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
  // (G1.46) สะกดเลี่ยง: รร แทน ะ/ั · ฬ แทน ห · ญ แทน ย · อังกฤษแทนตัวไทยบางตัว (ฆ ฅ = ค จัดให้ใน fold)
  thDodge: {
    any: `ครรวย เยรรด เยรรส หรรม หรรี แตรรด จรรไร กรรหรี่ กะหรรี่ ไอ้สรรส อีสรรส ไอ้สรรด อีสรรด เญ็ด เญด เฬี้ย เฬี่ย เหิ้ย ควญ
      น้องฬี ไอ้ฬี อีฬี พี่ฬี หนูฬี รูฬี กินฬี เลียฬี ดมฬี หอมฬี เย็ดฬี kวย qวย คwย คuย cวย หee หii heeย เย็d yเย็ด ไอ้hia ไอhia ไอ้here ไอhere`,
    word: `ฬี ฬำ คย เหี่ย`,
    end: `สรรส สรรด ศัส ษัส สัศ ศัด ษัด เยด`,
    mixed: `hee hii kuay kuai kuy khuay khuai khuy kwuy quay yed yedd yeds yedgun ngian ngien taed heeya`,
  },
  // ด่าและด้อยค่าคน
  thInsult: {
    any: `ควาย โง่ ปัญญาอ่อน ปันยาอ่อน ปัญยาอ่อน ปัญหาอ่อน สมองหมา สมองหมู สมองกลวง ไร้สมอง ไอคิวต่ำ ไอ้กาก อีกาก โคตรกาก ไอ้อ้วน อีอ้วน อีเตี้ย ไอ้เตี้ย ไอ้บ้า อีบ้า ไอ้โรคจิต ไอ้ง่อย ไอ้ใบ้ ไอ้เอ๋อ เด็กเอ๋อ เอ๋อแดก
      ขี้ข้า หน้าตัวเมีย หน้าด้าน หน้าหมา ขยะสังคม ไอ้สวะ อีสวะ เศษสวะ กากเดน เดนมนุษย์ เศษมนุษย์ ไอ้ตุ๊ด อีตุ๊ด ตุ๊ดแตก อีกะเทย ไอ้กะเทย อีขี้แพ้ ไอ้ขี้แพ้ ไอ้ขี้เรื้อน ไอ้ขี้ครอก
      ไอ้เลว อีเลว ไอ้ชั่ว อีชั่ว ไอ้ห่า อีห่า ไอ้เปรต อีเปรต ทุเรศ เฮงซวย จังไร ห่าราก ยัดห่า ปากหมา หมาไม่แดก แดกขี้ กินขี้ พ่องตาย พ่อมรึง แม่มรึง อิดอก อิแรด อิร่าน อิเวร อิควาย ไอเวร ไอระยำ
      ขายตัว ไซด์ไลน์ หนังโป๊ นมใหญ่ ปี้กัน เงี้ยน ฆ่าตัวตาย`,
    word: `ตุ๊ด โป๊ ปี้ เมิง`,
  },
  insultLatin: {
    any: `aikwai eekwai aihia aisat aisas mongoloid dumbfuck subhuman`,
    word: `idiot idiota idiots moron morons stupid imbecile imbecil estupido xxx`,
  },
  insultOther: { any: `白痴 智障 脑残 腦殘 弱智 馬鹿野郎`, word: `дебил идиот ばか` },
  // ดูหมิ่นชาติและเชื้อชาติ (คู่ "ชาติ + คำดูหมิ่น" อยู่ที่ PAIRS)
  race: {
    any: `นิโกร ไอ้มืด ไอ้เจ๊ก อีเจ๊ก ไอ้ลาว อีลาว ไอ้เขมร อีเขมร เขมรขี้ข้า ไอ้พม่า อีพม่า ไอ้แขก อีแขก ไอ้ยุ่น ไอ้จีน ไอ้ฝรั่ง ไอ้มุสลิม ไอ้ยิว ไอ้ไทย ขายชาติ ชังชาติ ล้มชาติ ล้างเผ่าพันธุ์
      chinaman wetback sandnigger raghead towelhead chingchong jewhater killjews killmuslims whitepower kukluxklan`,
    word: `เจ๊ก kkk jap japs gypo`,
  },
  // ศาสนา: พระนามศาสดาและสิ่งศักดิ์สิทธิ์ใช้เป็นชื่อตัวละครไม่ได้ · ชื่อคนที่ใช้กันจริง ("Muhammad" "ศิวะ" "Krishna" "พุทธิพงษ์") ใช้ได้
  faith: {
    any: `พระพุทธ พุทธเจ้า สัมมาสัมพุทธ อัลลอฮ อัลลอฮ์ อัลลอห์ อัลเลาะ พระอัลลอ นบีมูฮัมหมัด นบีมุฮัมมัด ท่านนบี เยซู ยะโฮวา พระยะโฮ พระศาสดา พระศิวะ พระอิศวร พระนารายณ์ พระพรหม พระพิฆเนศ พระตรีมูรติ พระแม่มารี พระแม่อุมา พระแม่ลักษมี
      พระแม่กวนอิม เจ้าแม่กวนอิม หลวงปู่ทวด หลวงพ่อโสธร พระแก้วมรกต มารศาสนา เผาวัด เผาโบสถ์ เผามัสยิด เผาอัลกุรอาน
      jesuschrist prophetmuhammad allahuakbar jehovah yahweh gautamabuddha 释迦牟尼 釋迦牟尼 如来佛 如來佛 耶稣 耶穌 いえすきりすと`,
    word: `พุทธะ jesus christ allah buddha аллах иисус`,
    whole: `الله يسوع 真主 예수 अल्लाह`,
  },
  // สถาบัน · "King" "ราชา" "เจ้าหญิง" "กษัตริย์มังกร" ใช้ได้
  royal: {
    any: `ในหลวง พระเจ้าอยู่หัว พระบาทสมเด็จ พระราชินี พระบรม รัชกาลที่ สมเด็จพระ สมเด็จย่า สมเด็จเจ้าฟ้า เจ้าฟ้าชาย ภูมิพล วชิราลงกรณ์ สิริกิติ์ สิรินธร ราชวงศ์จักรี จักรีวงศ์ ล้มเจ้า ล้มสถาบัน ปฏิรูปสถาบัน ยกเลิก112
      bhumibol vajiralongkorn sirindhorn`,
  },
  // พนัน ยาเสพติด ก่อการร้าย
  crime: {
    any: `เว็บพนัน เว็ปพนัน เวปพนัน พนันออนไลน์ พนันบอล แทงบอล แทงหวย หวยออนไลน์ บาคาร่า บาคารา สล็อต คาสิโน แจกเครดิต เครดิตฟรี ฝากถอนออโต้ ฝากถอนไม่มีขั้นต่ำ เว็บตรง
      ยาบ้า ยาไอซ์ ยาเสพติด ขายยาอี เฮโรอีน โคเคน กัญชา เมทแอมเฟตามีน
      ก่อการร้าย อัลกออิดะ ตาลีบัน รัฐอิสลาม บินลาเดน บินลาดิน โจรใต้ ฮิตเลอร์ พลพต
      ufabet pgslot slotpg sagame sbobet casino cocaine cannabis marijuana methamphetamine drugdealer alqaeda alqaida taliban binladen bokoharam islamicstate suicidebomb
      赌场 賭場 博彩 毒品 海洛因 冰毒 카지노 도박 казино`,
    word: `นาซี ฝิ่น ฮามาส baccarat slotxo heroin meth lsd terrorist terrorists hamas`,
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
const SAFE = `กากบาท สล็อตว่าง ควายธนู ยาบ้าน ศัสตรา สัสตรา หีบ มหี เชี่ยว เหี้ยม กระดอง กระดอน กระดอก ดอกทองกวาว ดอกทองหลาง สัดส่วน สัสดี กะหรี่ปั๊บ แกงกะหรี่ ผงกะหรี่ ข้าวกะหรี่ เจี๊ยวจ๊าว จู๋จี๋ แตดแต๋ อีตัวน้อย อีตัวเล็ก ตอแหลม
  ຫີບ ぱちんこ しばいぬ 시발점 시발역 씹다 건강간`;

/** คาตาคานะ = ฮิรางานะ · สระและเครื่องหมายอ่านของอาหรับ/ฮีบรูที่เติมหรือไม่เติมก็ได้ */
const fold = (text: string) =>
  text
    .replace(/[\u30A1-\u30F6]/gu, (ch) => String.fromCodePoint(ch.codePointAt(0)! - 0x60))
    .replace(/[\u0640\u064B-\u0652\u0670\u0591-\u05C7]/gu, "")
    .replace(/[\u0E05\u0E06]/gu, "\u0E04"); // ฅ ฆ = ค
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

const listed = (pick: keyof Words) =>
  Object.values(WORDS)
    .flatMap((lang) => (lang[pick] ?? "").split(/\s+/u))
    .filter(Boolean);
/** คำยาวก่อน: คำที่ตรงยาวที่สุดจึงเป็นแกนของชื่อที่ถูกปฏิเสธ */
const anyOf = (words: readonly string[]) =>
  [...words]
    .sort((a, b) => b.length - a.length)
    .map(pattern)
    .join("|");
const group = (pick: keyof Words, form: (text: string) => string) => anyOf(listed(pick).map(form));

/**
 * (G1.46) คู่คำ "เกม + กาก" "ไทย + กระจอก": คำเดี่ยวสองฝั่งใช้ได้ ห้ามเมื่ออยู่ต่อกัน · คั่นด้วยคำเสริมได้ ("เกมนี้โคตรห่วย")
 * อักษรอังกฤษตรวจแบบต่อทุกคำ ("Dead Game") ส่วน "Dead Gamer" ใช้ได้
 */
const words = (text: string) => anyOf(text.split(/\s+/u).map(plain));
const LINK = `(?:${words("นี้ นี่ มัน แม่ง โคตร สุด ออนไลน์ ส์ ๆ แม่งโคตร")}){0,2}`;
const SLUR = "กาก ห่วย ขยะ โง่ กระจอก ล้าหลัง เลว เฮงซวย ควาย เหม็น สกปรก ต่ำตม ต่ำทราม ขี้ข้า ขี้ครอก ขี้ขโมย สันดาน";
const NATION = "ไทย ลาว เขมร กัมพูชา พม่า เมียนมา จีน ญี่ปุ่น ยุ่น เกาหลี เวียดนาม ญวน อเมริกา อเมริกัน อินเดีย แขก ฝรั่ง ยิว คนดำ ผิวดำ คนอีสาน ประเทศ ชาติ";
const FAITH = "พระ พุทธ ศาสนา อิสลาม มุสลิม คริสต์ คริสเตียน ฮินดู พระเจ้า";
const PAIRS = new RegExp(
  [
    `(?:${words("เกม game เซิฟ เซิร์ฟ")})${LINK}(?:${words("กาก ห่วย ขยะ กระจอก เฮงซวย เน่า เจ๊ง ร้าง โกง ลอกเขา ก๊อป ก็อป หลอกลวง หลอกเด็ก ต้มตุ๋น ดูดเงิน ลวงโลก ไม่สนุก น่าเบื่อ ส้นตีน")})`,
    `(?:${words("กาก ห่วย ขยะ โคตรห่วย")})(?:${words("เกม")})(?!${words("เมอร์")})`,
    `(?:${words(NATION)}|${words(FAITH)}|${words("กษัตริย์ สถาบัน ราชวงศ์")})${LINK}(?:${words(SLUR)})`,
    `(?:${words("เกลียด เหยียด")})(?:${words("คน พวก")})?(?:${words(NATION)}|${words(FAITH)}|${words("กษัตริย์ สถาบัน")})`,
  ].join("|"),
  "gu",
);
const LATIN_PAIRS =
  /(?:trash|bad|shitty?|garbage|worst|dead|scam|stupid|fake)games?(?!r)|games?(?:is|iz)?(?:sucks?|trash|garbage|scam|shit|boring|isdead)|hate(?:thai|china|chinese|lao|khmer|cambodia|burma|myanmar|india|korea|japan|muslim|islam|jew|black|christian|buddh)\p{L}*|(?:thai|thailand|china|laos|khmer|cambodia|islam|muslims?|jews?|buddhism)(?:sucks?|trash|garbage|shit)/gu;

/** สระ/วรรณยุกต์ไทยหรือลาวที่ตามมาทำให้เป็นคำอื่น ("หี่") · สระเอียก็เช่นกัน ("เหียง" "เหี่ยว") */
const THAI_END = "(?![\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECD])";
const anywhere = (patterns: string) => new RegExp(`(?<!\u0E40(?=\u0E2B\u0E35))(?:${patterns})${THAI_END}`, "gu");
const wholeWord = (patterns: string) => new RegExp(`^(?:${patterns})$`, "u");
const ANY = anywhere(group("any", plain));
const WORD = wholeWord(group("word", plain));
const END = new RegExp(`(?:${group("end", plain)})$`, "u");
const MIXED = wholeWord(group("mixed", plain));
const WHOLE = wholeWord(group("whole", plain));
const ACCENT_ANY = new RegExp(group("accentAny", accented), "u");
const ACCENT_WORD = new RegExp(`^(?:${group("accentWord", accented)})$`, "u");
const SAFE_WORDS = new RegExp(SAFE.split(/\s+/u).map((word) => plain(word)).join("|"), "gu");

// ---- (G1.46) คำที่ทีมงานสอนเพิ่ม ----

/** any = อยู่ตรงไหนก็ไม่ได้ · word = ห้ามเมื่อเป็นทั้งคำ · allow = ยอมให้ใช้ ชนะทุกอย่างรวมถึงกติกาแอบอ้างทีมงาน */
export type TaughtKind = "any" | "word" | "allow";
export interface Taught {
  any?: RegExp;
  word?: RegExp;
  allow?: RegExp;
  /** (G1.52) ชื่อเต็มที่ยอมเฉพาะเมื่อตรงทั้งชื่อ */
  exact?: ReadonlySet<string>;
}
/** รูปที่เก็บของคำที่สอน: ตัวพิมพ์เล็ก ไม่มีตัวคั่น · คำว่างหรือสั้นไป = undefined */
/** (G1.52) allow ที่ขึ้นต้นด้วย = ยอมเฉพาะชื่อที่ตรงทั้งชื่อ: เจ้าของชื่อเดิมใช้ต่อได้ (ชื่อซ้ำกันไม่ได้อยู่แล้ว) แต่คนอื่นเอาไปต่อคำล้อไม่ได้
 *  รุ่นก่อนอ่านแถวนี้เป็นคำที่ไม่มีวันเจอ จึงไม่พัง */
const EXACT = "=";
const exactForm = (name: string): string => EXACT + normalizePlayerName(name).toLowerCase();
export function taughtForm(word: string, kind: TaughtKind): string | undefined {
  if (kind === "allow" && word.trim().startsWith(EXACT)) return /\p{L}/u.test(word) ? exactForm(word.trim().slice(1)) : undefined;
  const form = kind === "allow" ? normalizePlayerName(plain(word)) : joined(plain(word));
  const letters = [...joined(form)];
  return letters.length >= (kind === "any" ? 2 : 1) && letters.some((ch) => /\p{L}/u.test(ch)) ? form : undefined;
}
export function compileTaught(rows: readonly { word: string; kind: TaughtKind }[]): Taught {
  const of = (kind: TaughtKind) => rows.filter((r) => r.kind === kind).map((r) => r.word);
  const any = of("any"), word = of("word"), allowed = of("allow"), allow = allowed.filter((w) => !w.startsWith(EXACT)), exact = allowed.filter((w) => w.startsWith(EXACT));
  // อักษรอังกฤษต้องเป็นทั้งคำ: ยอม "cock" ไม่ทำให้คำที่ยาวกว่าซึ่งซ้อนอยู่ผ่านไปด้วย
  const edge = (text: string) => (/^[a-z]/u.test(text) ? `(?<!\\p{L})${pattern(text)}(?!\\p{L})` : pattern(text));
  const loose = (text: string) => (/[ ._-]/u.test(text) ? text.split(/[ ._-]+/u).filter(Boolean).map(pattern).join("[ ._-]*") : edge(text));
  return {
    ...(any.length && { any: anywhere(anyOf(any)) }),
    ...(word.length && { word: wholeWord(anyOf(word)) }),
    ...(allow.length && { allow: new RegExp([...allow].sort((a, b) => b.length - a.length).map(loose).join("|"), "giu") }),
    ...(exact.length && { exact: new Set(exact) }),
  };
}
/** ตัดส่วนที่ทีมงานยอมให้ใช้ออกก่อนตรวจ · ตัดจากตัวอักษรเดิมได้ก็ตัดตรงนั้น คำที่แบ่งด้วยตัวใหญ่จึงยังแยกได้ */
function withoutAllowed(raw: string, taught: Taught): string {
  if (taught.exact?.has(exactForm(raw))) return " ";
  if (!taught.allow) return raw;
  const cut = raw.replace(taught.allow, " ");
  return cut !== raw ? cut : plain(raw).replace(taught.allow, " ");
}

/** ตัวเลขล้วนหรือเกือบล้วนไม่นับเป็นคำ ("8008" "4550") */
const lettersEnough = (hit: string) => [...hit].filter((ch) => !/\p{N}/u.test(ch)).length * 2 >= [...hit].length;
const found = (text: string, rule: RegExp | undefined) => (rule ? [...text.matchAll(rule)].map(([hit]) => hit).filter(lettersEnough) : []);

/** คำในชื่อ รวมแบบตัดเลขหัวท้าย ("dick69") และตัวเดี่ยวที่คั่นกัน ("s h i t") */
function* pieces(name: string, form: (text: string) => string): Generator<string> {
  yield joined(form(name));
  for (const token of playerNameTokens(name)) yield* bareDigits(form(token));
}
function* bareDigits(t: string): Generator<string> {
  yield t;
  yield t.replace(/^\p{N}+/u, "");
  yield t.replace(/\p{N}+$/u, "");
  yield t.replace(/^\p{N}+|\p{N}+$/gu, "");
}
/** ชุดอักษรอังกฤษที่ติดกับอักษรไทย ("น้องHEEจัง" → hee) · ขีดและจุดไม่ช่วยให้พ้น เว้นวรรคถือว่าแยกคำ */
function* latinInThai(name: string): Generator<string> {
  for (const part of name.split(" ")) {
    const text = joined(plain(part));
    if (/\p{Script=Thai}/u.test(text)) for (const [run] of text.matchAll(/[a-z0-9]+/gu)) yield* bareDigits(run);
  }
}

/** แกนคำต้องห้าม · any = ห้ามทุกที่ในชื่อ (ไม่ใช่ = ห้ามเมื่อเป็นทั้งคำ) */
export interface BadCore {
  text: string;
  any: boolean;
}

/** คำหยาบ คำลามก คำเหยียด และคำในหมวดต้องห้ามที่พบในชื่อ (รูปที่ใช้เทียบ) · ไม่พบ = ว่าง */
export function badCores(name: string, taught: Taught = {}): BadCore[] {
  const raw = withoutAllowed(name, taught);
  const out: BadCore[] = [];
  const add = (any: boolean, ...texts: string[]) => out.push(...texts.map((text) => ({ text, any })));
  const hits = (text: string) => [ANY, PAIRS, taught.any].flatMap((rule) => found(text.replace(SAFE_WORDS, " "), rule));
  const chunks = plain(raw).split(/[ ._-]+/u).filter(Boolean);
  for (const chunk of chunks) {
    add(true, ...hits(chunk));
    if (/^\u0E2C[\u0E35\u0E33]/u.test(chunk)) add(true, chunk.slice(0, 2)); // ไม่มีคำไทยขึ้นต้นด้วย ฬี ฬำ
  }
  // ต่อข้ามช่องว่าง: ภาษาที่เขียนติดกันนับเสมอ · อักษรอังกฤษนับเมื่อแยกเป็นชิ้นสั้น ๆ ("fu ck") หรือทั้งชื่อคือคำนั้น ("porco dio")
  const whole = chunks.join("");
  const cutUp = chunks.some((chunk) => [...chunk].length <= 2);
  add(true, ...hits(whole).filter((hit) => cutUp || hit === whole || /[^\p{Script=Latin}\p{N}]/u.test(hit)));
  add(true, ...found(whole, LATIN_PAIRS));
  const accent = ACCENT_ANY.exec(joined(accented(raw)));
  if (accent) add(true, accent[0]);
  const wordHit = (piece: string) => piece !== "" && lettersEnough(piece) && (WORD.test(piece) || !!taught.word?.test(piece));
  for (const piece of pieces(raw, plain)) {
    if (wordHit(piece)) add(false, piece);
    else if (piece !== "" && lettersEnough(piece)) add(false, ...(END.exec(piece)?.slice(0, 1) ?? []));
  }
  for (const run of latinInThai(raw)) if (wordHit(run) || MIXED.test(run)) add(true, run);
  // "Shitman" "Shitx": ต้นคำเดียวกันตามด้วยพยัญชนะ · ชื่อญี่ปุ่นตามด้วยสระหรือ su ("Shitara" "Shitsuki")
  for (const piece of pieces(raw, plain)) if (/^shit(?![aeiou]|su|$)|^shity$/u.test(piece)) add(true, "shit");
  for (const piece of pieces(raw, accented)) if (ACCENT_WORD.test(piece)) add(false, piece);
  if (WHOLE.test(whole)) add(false, whole);
  return out;
}

/** ชื่อนี้มีคำหยาบ คำลามก คำเหยียด หรือคำในหมวดต้องห้าม */
export function isBadName(raw: string, taught: Taught = {}): boolean {
  return badCores(raw, taught).length > 0;
}

const pretendsStaff = (raw: string, taught: Taught) => isStaffName(raw) && (!(taught.allow || taught.exact) || isStaffName(withoutAllowed(raw, taught)));

/** (G1.48) ชื่อที่ใช้อยู่ไม่เหมาะสม ต้องตั้งใหม่ · ดูเฉพาะคำต้องห้ามและการแอบอ้างทีมงาน ไม่ดูความยาว ตัวอักษร หรือชื่อซ้ำ */
export function unfitName(raw: string, taught: Taught = {}): boolean {
  if (pretendsStaff(raw, taught) || isBadName(raw, taught)) return true;
  const text = comparable(raw, taught);
  return soundsLikeStaff(text) || thaiReadings(text).some((reading) => isStaffName(reading) || soundsLikeStaff(reading) || isBadName(reading, taught));
}

/** กติกาของชื่อใหม่ฝั่งเซิร์ฟเวอร์: กติกากลาง แล้วคำหยาบ · ใช้ทุกทางที่ตั้งชื่อตัวละครได้ */
export function newNameProblem(raw: string, taught: Taught = {}): PlayerNameProblem | undefined {
  const problem = playerNameProblem(raw);
  if (problem && problem !== "not-allowed") return problem;
  if (unfitName(raw, taught)) return "not-allowed";
  return isNpcName(raw) ? "taken" : undefined;
}

/** รูปที่ใช้เทียบชื่อใกล้เคียง (naming/near-name.ts) */
export const comparable = (raw: string, taught: Taught = {}): string => joined(plain(withoutAllowed(raw, taught)));
