// (G1.46 แชมป์ 1 ม.ค. 2027) ตรวจชื่อที่ผู้เล่นลองตั้ง และสอนคำใหม่ให้ตัวกรองชื่อ
//   node --import tsx tools/server/name-review.mts                       ดูคิวรอตรวจ ชื่อที่ถูกปฏิเสธ ชื่อใหม่ ตัวละครที่ต้องตั้งชื่อใหม่ และคำที่สอนไว้
//   node --import tsx tools/server/name-review.mts block <คำ> [any|word] [--note "เหตุ"] [--go]
//   node --import tsx tools/server/name-review.mts allow <คำ> [--note "เหตุ"] [--go]
//   node --import tsx tools/server/name-review.mts forget <คำ> [--go]    เลิกสอนคำนี้
//   node --import tsx tools/server/name-review.mts seen [--go]           ตรวจครบแล้ว ครั้งหน้าแสดงเฉพาะของใหม่
// ไฟล์เซฟอื่นใส่ --save <ไฟล์> · ไม่ใส่ --go = ดูอย่างเดียวว่าโดนตัวละครไหนบ้าง ไม่เขียนอะไร
// any = ห้ามทุกที่ในชื่อ (ค่าเริ่ม) · word = ห้ามเมื่อเป็นทั้งคำ · allow = ยอมให้ใช้ ชนะทุกอย่าง
// มีผลทันทีโดยไม่ปิดเกม: ตัวละครที่โดนต้องตั้งชื่อใหม่ตอนเข้าห้องครั้งถัดไป · ผลลัพธ์มีชื่อผู้เล่น ห้ามวางใน GitHub
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { compileTaught, taughtForm, unfitName, type TaughtKind } from "../../packages/server/src/naming/bad-names.ts";
import { forgetWord, markReviewed, taughtWords, teachWord, triesSinceReview, type TaughtWord, type TriedName } from "../../packages/server/src/naming/name-memory.ts";
import { liveSql } from "../../packages/server/src/persistence/deleted-character.ts";

export interface NamedRow {
  name: string;
  /** "Lv.12" หรือ "กิลด์" */
  tag: string;
}
type Words = readonly Pick<TaughtWord, "word" | "kind">[];

/** ตัวละครที่ยังอยู่ และกิลด์ */
export function namedRows(db: DatabaseSync): { characters: NamedRow[]; guilds: NamedRow[] } {
  const guildTable = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='guilds'").get();
  return {
    characters: (db.prepare(`SELECT name,level FROM players WHERE name_chosen=1 AND ${liveSql()} ORDER BY name`).all() as { name: string; level: number }[]).map((r) => ({ name: r.name, tag: `Lv.${r.level}` })),
    guilds: guildTable ? (db.prepare("SELECT name FROM guilds ORDER BY name").all() as { name: string }[]).map((r) => ({ name: r.name, tag: "กิลด์" })) : [],
  };
}
export function unfitRows(rows: readonly NamedRow[], words: Words): NamedRow[] {
  const taught = compileTaught(words);
  return rows.filter((r) => unfitName(r.name, taught));
}
/** แถวที่ผลเปลี่ยนเมื่อคำที่สอนเปลี่ยน */
export function changedBy(rows: readonly NamedRow[], before: Words, after: Words): { blocked: NamedRow[]; freed: NamedRow[] } {
  const was = new Set(unfitRows(rows, before)), now = new Set(unfitRows(rows, after));
  return { blocked: [...now].filter((r) => !was.has(r)), freed: [...was].filter((r) => !now.has(r)) };
}

const when = (ms: number): string => new Date(ms).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
const show = (rows: readonly NamedRow[]) => rows.map((r) => `  ${r.name} · ${r.tag}`).join("\n");
const section = (title: string, lines: readonly string[]) => console.log(`\n${title} (${lines.length})${lines.length ? "\n" + lines.join("\n") : ""}`);

function main(): void {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { save: { type: "string" }, go: { type: "boolean", default: false }, note: { type: "string", default: "" } } });
  const [action, typed, how = "any"] = positionals;
  if (action !== undefined && !["block", "allow", "forget", "seen"].includes(action)) throw new Error("ใช้ block, allow, forget หรือ seen · ไม่ใส่คำสั่ง = ดูคิว");
  if (action === "block" && how !== "any" && how !== "word") throw new Error("ชนิดของคำต้องเป็น any หรือ word");
  const file = values.save ?? process.env.UPCLASS_SAVE_FILE ?? "/srv/upclass/save/game.sqlite";
  if (!existsSync(file)) throw new Error(`ไม่พบไฟล์เซฟ ${file}`);
  const write = values.go && action !== undefined;
  const db = new DatabaseSync(file, { readOnly: !write });
  try {
    db.exec("PRAGMA busy_timeout=5000");
    const words = taughtWords(db), { characters, guilds } = namedRows(db);
    if (action === undefined) {
      const { since, tries } = triesSinceReview(db);
      const of = (result: TriedName["result"]) => tries.filter((t) => t.result === result).map((t) => `  ${t.name} · ${t.accounts} บัญชี · ${when(t.at)}`);
      console.log(since ? `ตรวจครั้งก่อน ${when(since)} แสดงเฉพาะหลังจากนั้น` : "ยังไม่เคยตรวจ แสดงทั้งหมดที่จำไว้");
      section("รอตรวจ: แก้นิดเดียวจากชื่อที่เพิ่งถูกปฏิเสธ", of("near"));
      section("ชื่อที่ถูกปฏิเสธ", of("bad"));
      section("ชื่อใหม่ที่ผ่าน", of("ok"));
      section("ตัวละครที่ต้องตั้งชื่อใหม่", unfitRows(characters, words).map((r) => `  ${r.name} · ${r.tag}`));
      section("กิลด์ที่ชื่อไม่เหมาะสม (เกมยังไม่บังคับเปลี่ยน)", unfitRows(guilds, words).map((r) => `  ${r.name}`));
      section("คำที่สอนไว้", words.map((w) => `  ${w.word} · ${w.kind}${w.note ? ` · ${w.note}` : ""} · ${when(w.at)}`));
      return;
    }
    if (action === "seen") {
      if (write) markReviewed(db);
      console.log(write ? "จดว่าตรวจแล้ว ครั้งหน้าแสดงเฉพาะของใหม่" : "ดูอย่างเดียว ใส่ --go เพื่อจดว่าตรวจครบแล้ว");
      return;
    }
    if (!typed) throw new Error("ใส่คำด้วย");
    let after: Words, target: string;
    if (action === "forget") {
      const same = words.find((w) => w.word === typed || w.word === taughtForm(typed, w.kind));
      if (!same) throw new Error("ไม่ได้สอนคำนี้ไว้ (คำที่มากับเกมให้ใช้ allow)");
      target = same.word;
      after = words.filter((w) => w !== same);
    } else {
      const kind: TaughtKind = action === "allow" ? "allow" : (how as "any" | "word");
      const form = taughtForm(typed, kind);
      if (!form) throw new Error("คำสั้นเกินไป หรือไม่มีตัวอักษร");
      target = form;
      after = [...words.filter((w) => w.word !== form), { word: form, kind }];
      if (kind !== "allow" && unfitName(typed, compileTaught(words))) console.log("คำนี้ถูกห้ามอยู่แล้ว");
    }
    const hit = changedBy(characters, words, after), guildHit = changedBy(guilds, words, after);
    console.log(`คำ "${target}": ตัวละครที่จะต้องตั้งชื่อใหม่เพิ่ม ${hit.blocked.length} ตัว · ที่จะกลับมาใช้ได้ ${hit.freed.length} ตัว · จากทั้งหมด ${characters.length}`);
    if (hit.blocked.length) console.log(`จะโดน:\n${show(hit.blocked)}`);
    if (hit.freed.length) console.log(`จะใช้ได้:\n${show(hit.freed)}`);
    if (guildHit.blocked.length) console.log(`ชื่อกิลด์ที่ตรงกับคำนี้ (เกมยังไม่บังคับเปลี่ยน):\n${show(guildHit.blocked)}`);
    if (!write) return console.log("ดูอย่างเดียว ใส่ --go เพื่อบันทึก");
    if (action === "forget") forgetWord(db, target);
    else teachWord(db, target, action === "allow" ? "allow" : (how as TaughtKind), values.note);
    console.log("บันทึกแล้ว มีผลทันที");
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  try {
    main();
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  }
}
