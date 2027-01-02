// (G15.81 · แชมป์ 2 ม.ค. 2027) หน้าอังกฤษแปลข้อความที่เซิร์ฟเวอร์ส่งเป็นไทย · หน้าไทย = ทุกฟังก์ชันคืนค่าเดิม
// ไม่แปลสิ่งที่ผู้เล่นพิมพ์เอง: แชต ชื่อตัวละคร ชื่อและคำแนะนำของกิลด์ ปาร์ตี้ เพื่อน
import { LANGUAGE } from "./language.ts";

const THAI = /[\u0E01-\u0E5B]/;
interface Pattern { re: RegExp; en: string; order: number[] }
let exact: ReadonlyMap<string, string> | undefined;
let patterns: Pattern[] = [];
const known = new Map<string, string>();
const KNOWN_MAX = 2000;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** ตารางไทย → อังกฤษ ({0} = ค่าที่แทรก · {0#coin|coins} = เลือกคำตามจำนวน) */
export function useServerWords(words: Readonly<Record<string, string>>): void {
  exact = new Map(Object.entries(words));
  known.clear();
  patterns = Object.entries(words).filter(([key]) => /\{\d+\}/.test(key)).map(([key, en]) => {
    const order: number[] = [];
    const body = key.split(/\{(\d+)\}/).map((part, i) => (i % 2 ? (order.push(Number(part)), "([\\s\\S]+?)") : escape(part))).join("");
    return { re: new RegExp(`^${body}$`), en, order, length: key.length };
  }).sort((a, b) => b.length - a.length); // ประโยคยาวเฉพาะเจาะจงกว่า
}

/**
 * ข้อความของระบบบัญชีเท่านั้น (หน้าเข้าสู่ระบบเปิดให้คนนอก จึงไม่แนบตารางเต็มที่มีเนื้อเรื่องเควส)
 * ตารางเต็ม: server-words-load.ts โหลดตอนเข้าเกม
 */
export function loadAccountWords(): Promise<void> {
  if (LANGUAGE !== "en" || exact) return Promise.resolve();
  return import("./account-words-data.ts").then((m) => { if (!exact) useServerWords(m.default); }, () => {});
}

function fill(p: Pattern, values: string[]): string {
  const at = (n: number) => values[p.order.indexOf(n)] ?? "";
  return p.en.replace(/\{(\d+)(?:#([^{}|]*)\|([^{}|]*))?\}/g, (_, n: string, one?: string, many?: string) =>
    one === undefined ? exact?.get(at(Number(n))) ?? at(Number(n)) : Number(at(Number(n)).replace(/,/g, "")) === 1 ? one : many!);
}

/** ข้อความจากเซิร์ฟเวอร์ในภาษาของหน้านี้ · ไม่มีคำแปล = ข้อความเดิม */
export function serverText(text: string): string {
  if (!exact || !THAI.test(text)) return text;
  const have = exact.get(text) ?? known.get(text);
  if (have !== undefined) return have;
  let out: string | undefined;
  for (const p of patterns) {
    const m = p.re.exec(text);
    if (m) { out = fill(p, m.slice(1)); break; }
  }
  // "ล้างพิษ · ดับไฟ" และข้อความหลายบรรทัด: แปลทีละส่วน
  if (out === undefined) for (const cut of ["\n", " · "]) if (text.includes(cut)) { out = text.split(cut).map(serverText).join(cut); break; }
  out ??= text;
  if (known.size >= KNOWN_MAX) known.clear();
  known.set(text, out);
  return out;
}

/** ช่องที่ผู้เล่นตั้งเองหรือเป็นรหัส */
const OWN_FIELD = /^(?!mapName$)(?:.*[nN]ame|description|vision|conditions|note|by|from|to|id|.*Id|.*Key|key)$/;

/** แปลทุกข้อความในก้อนที่เซิร์ฟเวอร์ส่งมา · ไม่มีอะไรเปลี่ยน = คืนก้อนเดิม */
export function serverView<T>(value: T): T {
  if (!exact) return value;
  if (typeof value === "string") return serverText(value) as T;
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    let list: unknown[] | undefined;
    value.forEach((v, i) => { const t = serverView(v); if (t !== v) (list ??= [...value])[i] = t; });
    return (list ?? value) as T;
  }
  if (Object.getPrototypeOf(value) !== Object.prototype) return value;
  let copy: Record<string, unknown> | undefined;
  for (const [k, v] of Object.entries(value)) {
    if (OWN_FIELD.test(k)) continue;
    const t = serverView(v);
    if (t !== v) (copy ??= { ...(value as Record<string, unknown>) })[k] = t;
  }
  return (copy ?? value) as T;
}

/** เหตุการณ์ที่มีข้อความของผู้เล่น หรือมาถี่และไม่มีข้อความเลย */
const SKIP = /^(fieldPatch|action|mageBolt|monsterSites|hit|inventory|bagCells|hotbar|mapsSeen|growth|guild(State|Progress|Notice)|party.*|friend.*|profileResult|chat.+|nameRequired)$/;

/** เรียกก่อนส่งเหตุการณ์ให้หน้าจอ (net/link.ts) */
export function serverEvent<A extends readonly unknown[]>(event: string, args: A): A {
  if (!exact || SKIP.test(event)) return args;
  if (event === "chat") {
    const e = args[0] as { fromId?: string; fromName: string; text: string; en?: unknown };
    if (!e?.fromId?.startsWith("upclass-")) return args; // ข้อความของผู้เล่น
    return [{ ...e, fromName: serverText(e.fromName), text: typeof e.en === "string" && e.en ? e.en : serverText(e.text) }, ...args.slice(1)] as unknown as A;
  }
  return serverView(args as unknown) as A;
}
