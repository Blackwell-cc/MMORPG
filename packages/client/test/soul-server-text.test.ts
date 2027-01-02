// (G15.91 แชมป์ 2 ม.ค. 2027) เหตุผลที่ห้องไม่รับสกิล Soul Binder ขึ้นเป็นอังกฤษบนหน้าอังกฤษ
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { serverWords } from "../i18n/server-words.ts";
import { readWords } from "../i18n/words.ts";
import { useServerWords } from "../src/logic/server-words.ts";

register("data:text/javascript," + encodeURIComponent([
  "const pic = /\\.(css|png|webp|jpe?g|svg)$/;",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; return pic.test(b) ? { shortCircuit: true, url: 'upclass-picture:' + b } : next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default \"\"' }; const r = await next(u, c); return u.includes('/client/src/') && r.format === 'module' && r.source ? { ...r, source: 'import.meta.env ??= { BASE_URL: \"/\" };' + r.source } : r; }",
].join("\n")));
const g = globalThis as Record<string, any>;
g.document ??= { querySelectorAll: () => [], createElement: () => ({ style: {}, getContext: () => null }) };
g.Image ??= class {};
g.Path2D ??= class {};

test("the room's Soul Binder refusals pass through the word table on the way to the screen", async () => {
  const player: any = await import("../src/art/soul/player.mjs" as string);
  const heard: Record<string, (data: unknown) => void> = {}, shown: string[] = [];
  player.bindScene({ soulRefused: (t: string) => shown.push(t), hud: { notice: (t: string) => shown.push(t) } });
  player.connect({ onMessage: (name: string, f: (data: unknown) => void) => { heard[name] = f; } });
  const few = "ต้องใช้ 2 วิญญาณ · ใช้มือจากสุสานหรือเคียวสังหารมอนก่อน";
  heard["soul:error"]!(few); // หน้าไทย: ไม่มีตาราง ข้อความเดิม
  useServerWords(serverWords(readWords()));
  heard["soul:error"]!(few);
  heard["soul:state"]!({ error: "กำลังร่ายบัฟ" });
  assert.deepEqual(shown, [few, "Needs 2 souls · Kill monsters with Grave Grasp or your scythe first", "Casting a buff"]);
});
