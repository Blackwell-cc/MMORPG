// (G15.79 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่งทำเกม 2 ภาษา) รายการคำแปล: i18n/en/*.json คีย์ = ข้อความไทยในไฟล์ต้นฉบับ
// {0} {1} = ค่าที่แทรก · {0#monster|monsters} = เลือกคำตามจำนวน (1 หรือมากกว่า)
// "@<ท้ายชื่อไฟล์>" = คำแปลเฉพาะไฟล์นั้น เมื่อคำไทยเดียวกันต้องแปลต่างกัน
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const WORDS_DIR = fileURLToPath(new URL("./en", import.meta.url));
export type WordFile = Record<string, string | Record<string, string>>;

export interface Words {
  /** คำอังกฤษของข้อความไทย file = ทางของไฟล์ (ใช้ / ) · ไม่มี = undefined */
  of(key: string, file?: string): string | undefined;
  readonly all: ReadonlyMap<string, string>;
  /** คีย์เดียวกันแปลไม่เหมือนกันในสองไฟล์ */
  readonly clashes: readonly string[];
}

export function makeWords(files: ReadonlyMap<string, WordFile>): Words {
  const all = new Map<string, string>(), from = new Map<string, string>(), own: [string, Record<string, string>][] = [], clashes: string[] = [];
  for (const [name, words] of files) for (const [key, value] of Object.entries(words)) {
    if (typeof value !== "string") { own.push([key.slice(1), value]); continue; }
    const have = all.get(key);
    if (have !== undefined && have !== value) clashes.push(`${key} → ${from.get(key)}: ${have} · ${name}: ${value}`);
    all.set(key, value);
    from.set(key, name);
  }
  return {
    all, clashes,
    of(key, file) {
      if (file) for (const [end, words] of own) if (file.endsWith(end) && words[key] !== undefined) return words[key];
      return all.get(key);
    },
  };
}

export function readWords(dir = WORDS_DIR): Words {
  const files = new Map<string, WordFile>();
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) files.set(name, JSON.parse(readFileSync(join(dir, name), "utf8")) as WordFile);
  return makeWords(files);
}
