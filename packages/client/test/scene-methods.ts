// รันเมท็อดตัวจริงของ scenes/FieldScene.ts ทีละตัวโดยไม่มี Phaser: ตัดข้อความเมท็อดออกมา ใส่ค่าภายนอกที่เมท็อดนั้นใช้
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { REJECT_NO_MP } from "@upclass/shared/rules/mana.ts";
import { isSoulSkill } from "../src/logic/soul-cast.ts";

/** ฟังก์ชันและค่าจริงที่เมท็อดของฉากใช้ร่วมกันหลายตัว ใส่ให้เองทุกครั้ง · outer ของเทสต์ชนะ */
const COMMON: Record<string, unknown> = { isSoulSkill, REJECT_NO_MP };

export const sceneText = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r/g, "");

/** ข้อความของเมท็อด (หัวขึ้นต้นด้วยสองช่องว่าง จบที่ปีกกาปิดระดับเมท็อด · เมท็อดบรรทัดเดียวจบที่บรรทัดนั้น) */
export function methodText(head: string): string {
  const at = sceneText.indexOf(`\n  ${head}`);
  if (at < 0) throw new Error(`no ${head}`);
  const line = sceneText.slice(at, sceneText.indexOf("\n", at + 1));
  return /\{.*\}$/.test(line) ? line : sceneText.slice(at, sceneText.indexOf("\n  }\n", at) + 5);
}

/** ออบเจ็กต์ที่มีเมท็อดเหล่านี้ · outer = ชื่อนอกคลาสที่เมท็อดใช้ · extra = เมท็อดเสริมที่ตัดเอง */
export function sceneWith(heads: readonly string[], outer: Record<string, unknown>, extra = ""): any {
  const js = stripTypeScriptTypes(`class S { ${heads.map(methodText).join("\n")} ${extra} }`);
  const given = { ...COMMON, ...outer };
  const S = new Function(...Object.keys(given), `${js}; return S;`)(...Object.values(given));
  return new S();
}
