// (G11.103 แชมป์ 31 ธ.ค. 2026) โค้ดของทีมงาน: ดู สร้าง ปิด · โค้ดอยู่ในเซฟเท่านั้น ห้ามใส่ใน GitHub (คลังเปิดสาธารณะ)
//   node --import tsx tools/server/redeem-code.mts list [--save <ไฟล์เซฟ>]
//   node --import tsx tools/server/redeem-code.mts create --title "ของขวัญปีใหม่" --end 2027-01-07 --uses 200 \
//        [--code NEWYEAR2027] [--item use.boost-base-bound:1 ...] [--coins 5000] [--start 2027-01-01T18:00] [--save <ไฟล์เซฟ>] [--go]
//   node --import tsx tools/server/redeem-code.mts stop --code NEWYEAR2027 [--save <ไฟล์เซฟ>] [--go]
// ไม่ใส่ --go = ดูอย่างเดียว ไม่เขียนอะไร · ไม่ใส่ --code = สุ่มให้ 12 ตัว · เวลาเป็นเวลาไทย · --end เป็นวันล้วน = ใช้ได้จนจบวันนั้น
// ใช้ได้ระหว่างเกมเปิดอยู่ · แต่ละบัญชีใช้โค้ดหนึ่งได้ครั้งเดียว · --uses = รวมทุกบัญชี
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { codeKey } from "@upclass/shared/data/redeem.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { checkStaffCode, createStaffCode, staffCodes, stopStaffCode, type StaffCode, type StaffCodeInput } from "../../packages/server/src/auth/redeem.ts";

const DAY = 86_400_000;

/** "2027-01-05" หรือ "2027-01-05T18:00" เวลาไทย → ms · endOfDay = วันล้วนนับถึงจบวันนั้น */
export function thaiTime(text: string, endOfDay = false): number {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(text.trim());
  const at = m ? Date.parse(`${m[1]}T${m[2] ?? "00:00"}:00+07:00`) : NaN;
  // วันที่ที่ไม่มีจริง (31 ก.พ.) ไม่เลื่อนไปวันอื่นเงียบ ๆ
  if (!m || Number.isNaN(at) || new Date(at + 7 * 3_600_000).toISOString().slice(0, 10) !== m[1]) throw new Error(`วันเวลาไม่ถูกต้อง: ${text} (ใช้ 2027-01-05 หรือ 2027-01-05T18:00)`);
  return at + (endOfDay && !m[2] ? DAY : 0);
}

export function parseItem(text: string): { itemTypeId: string; qty: number } {
  const m = /^([^:]+):(\d+)$/.exec(text);
  if (!m) throw new Error(`ของต้องเป็น รหัสของ:จำนวน (${text})`);
  return { itemTypeId: m[1]!, qty: Number(m[2]) };
}

const when = (ms: number): string => new Date(ms).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
const gifts = (c: Pick<StaffCodeInput, "items" | "coins">): string =>
  [...c.items.map((i) => `${ITEM_TYPES[i.itemTypeId]?.name ?? i.itemTypeId} ×${i.qty}`), ...(c.coins ? [`${c.coins.toLocaleString("en-US")} เหรียญ`] : [])].join(" · ");

export function describe(c: StaffCode, now = Date.now()): string {
  const state = c.stopped ? "ปิดแล้ว" : now >= c.endsAt ? "หมดเวลา" : c.used >= c.uses ? "ครบจำนวน" : now < c.startsAt ? "ยังไม่เริ่ม" : "ใช้ได้";
  return `${c.code} · ${state} · ใช้ไป ${c.used}/${c.uses} · ${when(c.startsAt)} ถึง ${when(c.endsAt)} · ${c.title}: ${gifts(c)}`;
}

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      save: { type: "string" }, go: { type: "boolean", default: false }, code: { type: "string" }, title: { type: "string" }, item: { type: "string", multiple: true },
      coins: { type: "string" }, start: { type: "string" }, end: { type: "string" }, uses: { type: "string" },
    },
  });
  const action = positionals[0] ?? "list";
  if (!["list", "create", "stop"].includes(action)) throw new Error("ใช้ list, create หรือ stop");
  const file = values.save ?? process.env.UPCLASS_SAVE_FILE ?? "/srv/upclass/save/game.sqlite";
  if (!existsSync(file)) throw new Error(`ไม่พบไฟล์เซฟ ${file}`);
  const write = values.go && action !== "list";
  const db = new DatabaseSync(file, { readOnly: !write });
  try {
    db.exec("PRAGMA busy_timeout=5000");
    const all = staffCodes(db);
    if (action === "list") {
      console.log(all.length ? all.map((c) => describe(c)).join("\n") : "ยังไม่มีโค้ด");
      return;
    }
    const same = values.code === undefined ? undefined : all.find((c) => codeKey(c.code) === codeKey(values.code));
    if (action === "stop") {
      if (!same) throw new Error("ไม่พบโค้ดนี้");
      console.log(describe(same));
      if (same.stopped) console.log("ปิดไปแล้ว");
      else if (write) console.log(stopStaffCode(db, same.code) ? "ปิดโค้ดแล้ว" : "ปิดไปแล้ว");
      else console.log("ดูอย่างเดียว ใส่ --go เพื่อปิดโค้ด");
      return;
    }
    if (!values.title || !values.end || !values.uses) throw new Error("ต้องมี --title --end และ --uses");
    if (same) throw new Error("มีโค้ดนี้อยู่แล้ว (โค้ดที่เคยใช้แล้วสร้างซ้ำไม่ได้)");
    const input = checkStaffCode({
      ...(values.code !== undefined ? { code: values.code } : {}),
      title: values.title,
      items: (values.item ?? []).map(parseItem),
      coins: Number(values.coins ?? 0),
      startsAt: values.start ? thaiTime(values.start) : Date.now(),
      endsAt: thaiTime(values.end, true),
      uses: Number(values.uses),
    });
    const code = write ? createStaffCode(db, input) : input.code ?? "(สุ่มให้ตอนใส่ --go)";
    console.log(describe({ ...input, code, used: 0, stopped: false }));
    console.log(write ? "สร้างโค้ดแล้ว ใช้ได้ทันทีตามเวลาข้างบน" : "ดูอย่างเดียว ใส่ --go เพื่อสร้างโค้ด");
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
