// (G17.49 แชมป์ 29 ธ.ค. 2026) ตรวจว่าคนที่ไม่ได้เข้าสู่ระบบโหลดไฟล์เกมจากลิงก์ไม่ได้ และหน้าเข้าสู่ระบบยังครบ · อ่านอย่างเดียว ไม่สมัครบัญชี
//   node --import tsx tools/check-file-gate.mts <ที่อยู่เกม> <โฟลเดอร์ dist ของรุ่นนั้น> [จำนวนไฟล์ที่สุ่มต่อชนิด = 8]
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { signInFiles } from "../packages/server/src/beta/file-gate.ts";

const [urlArg, distArg, countArg = "8"] = process.argv.slice(2);
if (!urlArg || !distArg) throw new Error("node --import tsx tools/check-file-gate.mts <ที่อยู่เกม> <dist> [จำนวน]");
const base = new URL(urlArg).origin, dist = resolve(distArg), per = Number(countArg);
const open = signInFiles(dist);
const files = (readdirSync(dist, { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[])
  .filter((d) => d.isFile()).map((d) => `${d.parentPath.slice(dist.length + 1)}/${d.name}`.replaceAll("\\", "/").replace(/^\//, ""));
const groups = new Map<string, string[]>();
for (const f of files) if (!open.has(f)) { const k = `${f.split("/")[0]}:${f.split(".").pop()}`; groups.set(k, [...(groups.get(k) ?? []), f]); }
const picked = [...groups.values()].flatMap((g) => { const step = Math.max(1, Math.floor(g.length / per)); return g.filter((_, i) => i % step === 0).slice(0, per); });
const ask = async (rel: string) => {
  const r = await fetch(`${base}/${rel.split("/").map(encodeURIComponent).join("/")}`, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
  await r.arrayBuffer();
  return { rel, status: r.status, to: r.headers.get("location") };
};
const run = async (list: string[]) => {
  const out: Awaited<ReturnType<typeof ask>>[] = [];
  for (let i = 0; i < list.length; i += 6) out.push(...(await Promise.all(list.slice(i, i + 6).map(ask))));
  return out;
};
const [pageFiles, game] = [await run([...open]), await run(picked)];
const root = await ask("");
const bad = [
  ...pageFiles.filter((r) => r.status !== 200).map((r) => `หน้าเข้าสู่ระบบขาดไฟล์ ${r.rel} (${r.status})`),
  ...game.filter((r) => (r.rel.endsWith(".html") ? r.status !== 302 : r.status !== 401)).map((r) => `ไฟล์เกมหลุด ${r.rel} (${r.status})`),
  ...(root.status === 302 && /^\/(login|account\.html)\?/.test(root.to ?? "") ? [] : [`หน้าแรกไม่พาไปหน้าเข้าสู่ระบบ (${root.status})`]),
];
console.log(`ไฟล์เปิดให้ทุกคน ${open.size} · ไฟล์เกม ${files.length - open.size} สุ่มขอ ${picked.length} · ${bad.length ? "ไม่ผ่าน" : "ผ่าน"}`);
for (const b of bad.slice(0, 20)) console.log("- " + b);
process.exitCode = bad.length ? 1 : 0;
