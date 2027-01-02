// (G15.79–G15.81 แชมป์ 2 ม.ค. 2027) เกมสองภาษา: ทุกข้อความไทยมีคำแปล ตัวแปลงโค้ดไม่เปลี่ยนความหมาย และข้อความของเซิร์ฟเวอร์แปลตอนรับ
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSync } from "rolldown/utils";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { UPDATE_NEWS, withEnglish, readEnglish } from "@upclass/shared/update-news.ts";
import { heftOf } from "@upclass/shared/rules/material-weight.ts";
import { badLines, untranslated } from "../i18n/check.ts";
import { THAI, toEnglish } from "../i18n/messages.ts";
import { ENGLISH_LAYOUT, englishDates, englishPage, englishStyle, englishText, thaiHefts } from "../i18n/plugin.ts";
import { mergeEnglish } from "../i18n/build-en.mjs";
import { accountWords, serverWords } from "../i18n/server-words.ts";
import { makeWords, readWords, type WordFile } from "../i18n/words.ts";
import { followLanguage, guessLanguage, readLanguage, startLanguage, TWO_LANGUAGES } from "../src/logic/language.ts";
import { serverEvent, serverText, serverView, useServerWords } from "../src/logic/server-words.ts";
import { readNews } from "../src/logic/update-notice.ts";

const words = readWords();

test("every Thai text on the game's pages and from the server has an English line", () => {
  const lack = untranslated(words);
  assert.deepEqual([...lack].slice(0, 20).map(([key, files]) => `${files[0]}: ${key}`), [], `${lack.size} ข้อความ: เพิ่มคำแปลใน packages/client/i18n/en/*.json (ดู i18n/README.md)`);
});

test("no English line is empty, still Thai, missing a value or given twice", () => assert.deepEqual(badLines(words), []));

test("the newest news has an English line the server can send", () => {
  const news = withEnglish(UPDATE_NEWS[0]!, JSON.parse(readFileSync(new URL("../i18n/en/news.json", import.meta.url), "utf8")) as Record<string, unknown>);
  assert.equal(news.en?.items.length, UPDATE_NEWS[0]!.items.length);
});

const english = (code: string, lines: Record<string, string>) => {
  const out = toEnglish(code, parseSync("a.ts", code, { lang: "ts", sourceType: "module" }).program, (k) => lines[k]);
  return new Function(`${(out ?? code).replace(/^export /gm, "")}; return f;`)() as (...a: unknown[]) => unknown;
};

test("the converter keeps values, joined texts, object keys and plurals", () => {
  assert.equal(english("function f(n) { return `ได้ ${n} ชิ้น`; }", { "ได้ {0} ชิ้น": "Got {0} {0#piece|pieces}" })(1), "Got 1 piece");
  assert.equal(english("function f(n) { return `ได้ ${n} ชิ้น`; }", { "ได้ {0} ชิ้น": "Got {0} {0#piece|pieces}" })(3), "Got 3 pieces");
  assert.equal(english("function f(a, b) { return 'ให้ ' + a + ' แก่ ' + b; }", { "ให้ {0} แก่ {1}": "Gave {1} {0}" })("ale", "Kim"), "Gave Kim ale");
  assert.deepEqual(english("function f() { return { 'ดาบ': 1, โล่: 2 }; }", { "ดาบ": "Sword", "โล่": "Shield" })(), { Sword: 1, Shield: 2 });
  assert.equal(english("function f(t) { return t.replace(/กด E/g, 'แตะ'); }", { "/กด E/g": "/Press E/g", "แตะ": "Tap" })("Press E now"), "Tap now");
});

test("pages and styles are converted, and the page says it is English", () => {
  const page = englishPage('<!doctype html><html lang="th"><body><p title="ปิด">สวัสดี</p></body></html>', (k) => ({ "ปิด": "Close", "สวัสดี": "Hello" })[k]);
  assert.match(page, /<html lang="en">/);
  assert.match(page, /<p title="Close">Hello<\/p>/);
  assert.equal(englishStyle('.a::after{content:"ใหม่"}', (k) => (k === "ใหม่" ? "NEW" : undefined)), '.a::after{content:"NEW"}');
});

test("an override for one file does not touch the others, and two lines for one text are reported", () => {
  const w = makeWords(new Map<string, WordFile>([["a.json", { "ธรรมดา": "Common", "@client/src/x.ts": { "ธรรมดา": "Normal" } }], ["b.json", { "ธรรมดา": "Plain" }]]));
  assert.equal(w.of("ธรรมดา", "D:/r/packages/client/src/x.ts"), "Normal");
  assert.equal(w.clashes.length, 1);
});

test("items weigh the same in both languages", async () => {
  const hefts = await thaiHefts();
  for (const [id, type] of Object.entries(ITEM_TYPES)) assert.equal(hefts[id] ?? "medium", heftOf(type!.name), id);
  assert.ok(Object.keys(hefts).length > 20);
});

test("the English pages join the Thai build without replacing any of its files", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-i18n-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (rel: string, text: string) => { mkdirSync(join(dir, rel, ".."), { recursive: true }); writeFileSync(join(dir, rel), text); };
  put("th/index.html", "thai"); put("th/assets/game-1.js", "thai game"); put("th/assets/phaser-1.js", "phaser");
  put("en/index.html", "english"); put("en/assets/game-2.js", "english game"); put("en/assets/phaser-1.js", "phaser");
  assert.deepEqual(mergeEnglish(join(dir, "en"), join(dir, "th")), { pages: 1, added: 1, same: 1 });
  assert.equal(readFileSync(join(dir, "th/index.html"), "utf8"), "thai");
  assert.equal(readFileSync(join(dir, "th/en/index.html"), "utf8"), "english");
  put("en/assets/game-1.js", "another game");
  assert.throws(() => mergeEnglish(join(dir, "en"), join(dir, "th")), /game-1\.js/);
});

test("the first visit guesses the language; Thai players on English computers stay Thai", () => {
  assert.equal(guessLanguage(["th-TH", "en-US"], "Asia/Bangkok"), "th");
  assert.equal(guessLanguage(["en-US", "en"], "Asia/Bangkok"), "th");
  assert.equal(guessLanguage(["en-TH"], "Europe/Berlin"), "th");
  assert.equal(guessLanguage(["en-US"], "America/New_York"), "en");
  assert.equal(guessLanguage(["ja"], "Asia/Tokyo"), "en");
  assert.equal(guessLanguage(["de-DE", "en"], "Asia/Bangkok"), "en");
  assert.equal(guessLanguage([], undefined), "th");
  assert.deepEqual(readLanguage("a=1; upclass_lang=en.auto"), { language: "en", picked: false });
  assert.deepEqual(readLanguage("upclass_lang=th"), { language: "th", picked: true });
  assert.equal(readLanguage("upclass_lang=fr"), undefined);
});

test("a language picked on this device goes to the account once", () => {
  const kept = new Map<string, string>(), sets: string[] = [];
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); sets.push(v); } };
  followLanguage(store, { language: "en", picked: true }, true);
  followLanguage(store, { language: "en", picked: true }, true);
  assert.deepEqual(sets, ['"en"']);
  kept.clear(); sets.length = 0;
  followLanguage(store, { language: "en", picked: false }, true); // แค่เดา ไม่จดกับบัญชี
  assert.deepEqual(sets, []);
});

test("server texts turn English on arrival; what players wrote never changes", () => {
  useServerWords({ ...serverWords(words), "ได้ {0} {1} ชิ้น": "Got {1} {0}", "สไลม์ใบไม้": "Leaf Slime" });
  const every = { chat: { id: "1", channel: "world", fromId: "p-1", fromName: "ผู้กล้า", text: "สวัสดีครับ", at: 1 } };
  assert.equal(serverText("ได้ สไลม์ใบไม้ 3 ชิ้น"), "Got 3 Leaf Slime");
  assert.equal(serverText("ข้อความที่ไม่รู้จัก"), "ข้อความที่ไม่รู้จัก");
  assert.equal(serverText("already English"), "already English");
  assert.equal(serverEvent("chat", [every.chat])[0], every.chat);
  const notice = { ...every.chat, fromId: "upclass-update", fromName: "ประกาศ", text: "อัปเดตรอบนี้ · ทดสอบ", en: "This update · Test" };
  const [line] = serverEvent("chat", [notice]) as unknown as [typeof notice];
  assert.equal(line.text, "This update · Test");
  assert.ok(!THAI.test(line.fromName));
  const same = { a: [1, { b: "x" }] };
  assert.equal(serverView(same), same, "nothing to translate = the same object");
  const mixed = serverView({ name: "สไลม์ใบไม้", mapName: "สไลม์ใบไม้", title: "สไลม์ใบไม้", list: ["สไลม์ใบไม้"] });
  assert.deepEqual(mixed, { name: "สไลม์ใบไม้", mapName: "Leaf Slime", title: "Leaf Slime", list: ["Leaf Slime"] });
});

test("every text the server can send is in the table, and the sign-in page gets only its own", () => {
  const lack: string[] = [], all = serverWords(words, (k) => lack.push(k));
  assert.deepEqual(lack, []);
  const own = accountWords(words);
  assert.ok(Object.keys(own).length > 20 && Object.keys(own).length < Object.keys(all).length / 4);
});

test("G15.91 the reasons the room gives a Soul Binder are in the table", () => {
  useServerWords(serverWords(words));
  assert.equal(serverText("ต้องใช้ 1 วิญญาณ · ใช้มือจากสุสานหรือเคียวสังหารมอนก่อน"), "Needs 1 soul · Kill monsters with Grave Grasp or your scythe first");
  assert.equal(serverText("ต้องใช้ 3 วิญญาณ · ใช้มือจากสุสานหรือเคียวสังหารมอนก่อน"), "Needs 3 souls · Kill monsters with Grave Grasp or your scythe first");
  for (const text of ["กำลังร่ายบัฟ", "รอสกิลพร้อมอีกครั้ง", "ไม่มีเป้าหมายในระยะ · ลองขยับเข้าใกล้"]) assert.ok(!THAI.test(serverText(text)), text);
});

test("news of a newer build shows its English lines on an English page only", () => {
  const raw = { id: "2027-01-03-x", date: "2027-01-03", title: "ทดสอบ", items: ["หนึ่ง", "สอง"], en: { title: "Test", items: ["One", "Two"] } };
  assert.deepEqual(readNews(raw, "en")?.items, ["One", "Two"]);
  assert.deepEqual(readNews(raw, "th")?.items, ["หนึ่ง", "สอง"]);
  assert.deepEqual(readNews({ ...raw, en: { title: "Test", items: ["One"] } }, "en")?.items, ["หนึ่ง", "สอง"]);
  assert.equal(readEnglish({ title: "Play at https://x", items: ["a"] }, 1), undefined);
});

const plug = () => englishText(makeWords(new Map())) as unknown as { transform(this: { error(m: string): never }, code: string, id: string): { code: string } | undefined };

test("the English page loads its own layout styles; the Thai page never does", () => {
  const plugin = plug();
  const on = (code: string, id: string) => plugin.transform.call({ error: (m) => { throw new Error(m); } }, code, id);
  const main = on("boot();\n", "D:/r/packages/client/src/main.ts");
  assert.match(main!.code, /^boot\(\);\n\nimport ".*\/i18n\/layout\/game\.css";\n$/);
  assert.equal(on("boot();\n", "D:/r/packages/client/src/other.ts"), undefined);
  for (const [, css] of ENGLISH_LAYOUT) {
    const text = readFileSync(new URL("../i18n/layout/" + css, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const rule of text.split("}").map((r) => r.trim()).filter(Boolean)) for (const one of rule.slice(0, rule.indexOf("{")).split(/,(?![^(]*\))/)) assert.ok(one.trim().startsWith('html[lang="en"]'), one.trim());
  }
});

test("G15.83 dates on the English pages are western and in the player's own time", () => {
  const src = new URL("../src/", import.meta.url);
  const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts") && !f.endsWith("language.ts"));
  const dated = files.map((f) => [f, readFileSync(new URL(f.replaceAll("\\", "/"), src), "utf8")] as const).filter(([, code]) => /th-TH|Asia\/Bangkok/.test(code));
  assert.ok(dated.length >= 3);
  for (const [f, code] of dated) assert.doesNotMatch(englishDates(code), /th-TH|Asia\/Bangkok/, f);
  const out = plug().transform.call({ error: (m: string): never => { throw new Error(m); } }, 'const n = (1234).toLocaleString("th-TH");\n', "D:/r/packages/client/src/ui/x.ts");
  assert.equal(out?.code, 'const n = (1234).toLocaleString("en-GB");\n');
});

test("without the build switch there is no second language: no cookie, no reload, no account language", () => {
  // ตัวทดสอบอาจตั้ง UPCLASS_ENGLISH=1 มาด้วย (สวิตช์ชุดเดียวกับเกมจริง)
  assert.equal(TWO_LANGUAGES, process.env.UPCLASS_ENGLISH === "1");
  if (!TWO_LANGUAGES) assert.equal(startLanguage(), false);
  const wrote: string[] = [];
  followLanguage({ getItem: () => '"en"', setItem: (k) => void wrote.push(k) }, { language: "en", picked: true }, false);
  assert.deepEqual(wrote, []);
});
