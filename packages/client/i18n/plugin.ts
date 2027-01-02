// (G15.79) ใช้ตอน build หน้าอังกฤษเท่านั้น (UPCLASS_LANG=en) · หน้าไทยไม่มีปลั๊กอินนี้
import { parseSync } from "rolldown/utils";
import type { Plugin } from "vite";
import { pieces, THAI, toEnglish } from "./messages.ts";
import { accountWords, serverWords } from "./server-words.ts";
import { readWords, type Words } from "./words.ts";

/** ข้อความไทยในหน้า HTML: ตัวหนังสือ แอตทริบิวต์ และสคริปต์ในหน้า */
export function englishPage(html: string, words: (key: string) => string | undefined, missing: (key: string) => void = () => {}): string {
  const swap = (part: string) => {
    let out = "", at = 0;
    for (const [from, to] of pieces(part)) {
      const key = part.slice(from, to), en = words(key);
      if (en === undefined) missing(key);
      out += part.slice(at, from) + (en ?? key);
      at = to;
    }
    return out + part.slice(at);
  };
  const script = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g;
  let out = "", at = 0;
  for (const m of html.matchAll(script)) {
    out += swap(html.slice(at, m.index)) + m[1];
    out += (THAI.test(m[2]!) && toEnglish(m[2]!, parseSync("page.js", m[2]!, { lang: "js", sourceType: "script" }).program, words, missing)) || m[2]!;
    out += m[3];
    at = m.index + m[0].length;
  }
  return (out + swap(html.slice(at))).replace(/(<html\b[^>]*\slang=)"th"/, '$1"en"');
}

/** ข้อความไทยใน CSS: content: "…" */
export function englishStyle(css: string, words: (key: string) => string | undefined, missing: (key: string) => void = () => {}): string {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
  let out = "", at = 0;
  for (const m of plain.matchAll(/(["'])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    if (!THAI.test(m[2]!)) continue;
    const key = m[2]!.trim(), en = words(key);
    if (en === undefined) { missing(key); continue; }
    out += css.slice(at, m.index + 1) + m[2]!.replace(key, () => en.replace(/["'\\]/g, "\\$&"));
    at = m.index + m[0].length - 1;
  }
  return out + css.slice(at);
}

/** รหัสไอเทม → เนื้อของชิ้นนั้น คิดจากชื่อไทย (ไม่รวม "กลาง" ซึ่งเป็นค่าเริ่มต้น) */
export async function thaiHefts(): Promise<Record<string, string>> {
  const [{ ITEM_TYPES }, { heftOf }] = await Promise.all([import("@upclass/shared/data/items.ts"), import("@upclass/shared/rules/material-weight.ts")]);
  return Object.fromEntries(Object.entries(ITEM_TYPES).map(([id, t]) => [id, heftOf(t!.name)] as const).filter(([, heft]) => heft !== "medium"));
}

/** หน้าที่ได้ CSS จัดวางของหน้าอังกฤษ (i18n/layout) ต่อท้ายไฟล์เริ่มของหน้านั้น */
export const ENGLISH_LAYOUT: readonly (readonly [file: string, css: string])[] = [["/src/main.ts", "game.css"]];
const layoutOf = (file: string): string => {
  const css = ENGLISH_LAYOUT.find(([at]) => file.endsWith("/packages/client" + at))?.[1];
  return css ? `\nimport ${JSON.stringify(new URL("./layout/" + css, import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, ""))};\n` : "";
};

/** ข้อความที่ยังไม่มีคำแปล → ไฟล์ที่ใช้ */
export type Missing = Map<string, Set<string>>;

/** (G15.83) วันที่และเวลา: ปี ค.ศ. แบบวัน/เดือน/ปี และเวลาตามเครื่องของผู้เล่น (หน้าไทยเป็น พ.ศ. เวลาไทย) */
export const englishDates = (code: string): string => code.replaceAll('"th-TH"', '"en-GB"').replaceAll('timeZone: "Asia/Bangkok", ', "");

export function englishText(words: Words = readWords(), missing: Missing = new Map()): Plugin {
  const lack = (file: string) => (key: string) => { (missing.get(key) ?? missing.set(key, new Set()).get(key)!).add(file); };
  return {
    name: "upclass-english",
    enforce: "pre",
    // น้ำหนักวัตถุดิบอ่านจากคำแรกของชื่อไทย (shared rules/material-weight.ts) หน้าอังกฤษจึงได้ตารางที่คิดจากชื่อไทยแล้ว
    config: async () => ({ define: { __UPCLASS_LANG__: '"en"', __UPCLASS_HEFT__: JSON.stringify(await thaiHefts()) } }),
    load(id) {
      const file = id.split("?")[0]!.replace(/\\/g, "/");
      if (file.endsWith("/src/logic/server-words-data.ts")) return `export default ${JSON.stringify(serverWords(words, lack("server")))};`;
      if (file.endsWith("/src/logic/account-words-data.ts")) return `export default ${JSON.stringify(accountWords(words))};`;
      return undefined;
    },
    transform(code, id) {
      const file = id.split("?")[0]!.replace(/\\/g, "/");
      const layout = layoutOf(file);
      if (layout) code += layout;
      const dated = /\/src\/.*\.ts$/.test(file) && !file.includes("/node_modules/") && code.includes('"th-TH"');
      if (dated) code = englishDates(code);
      if (file.includes("/node_modules/") || /\/src\/logic\/(server|account)-words-data\.ts$/.test(file) || !THAI.test(code)) return layout || dated ? { code, map: null } : undefined;
      const of = (key: string) => words.of(key, file);
      if (/\.css$/.test(file)) return { code: englishStyle(code, of, lack(file)), map: null };
      const lang = /\.ts$/.test(file) ? "ts" as const : /\.m?js$/.test(file) ? "js" as const : undefined;
      if (!lang) return undefined;
      const parsed = parseSync(file, code, { lang, sourceType: "module" });
      if (parsed.errors.length) this.error(`${file}: ${parsed.errors[0]!.message}`);
      const out = toEnglish(code, parsed.program, of, lack(file));
      return out === undefined ? (layout || dated ? { code, map: null } : undefined) : { code: out, map: null };
    },
    transformIndexHtml: { order: "pre", handler: (html) => englishPage(html, (key) => words.of(key), lack("html")) },
    buildEnd() {
      if (missing.size) this.warn(`ยังไม่มีคำแปลอังกฤษ ${missing.size} ข้อความ (ตรวจด้วย node --import tsx packages/client/i18n/check.ts)`);
    },
  };
}
