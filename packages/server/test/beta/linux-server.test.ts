// (G17.61 แชมป์ 31 ธ.ค. 2026) เครื่องเช่า Linux: อ่านว่าใครฟังพอร์ต คำสั่งเปิดผ่าน systemd ชื่อเว็บถาวร และเปิดเองหลังรีสตาร์ต
// ทดสอบส่วนที่ไม่ต้องใช้ Linux · การเปิด ซ้อม และรีสตาร์ตจริงลองบนเครื่องเช่า
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { siteHost } from "../../../../tools/online-state.mjs";

const tools = fileURLToPath(new URL("../../../../tools/", import.meta.url));
interface LinuxTool {
  listenerOf(out: string): { pid: number } | null;
  unitName(title: string, now?: number): string;
  runArgs(o: { unit: string; dir: string; env: Record<string, string>; args: string[]; consoleLog?: string }): string[];
}
const linux = (await import(pathToFileURL(join(tools, "beta-linux.mjs")).href)) as LinuxTool;
const boot = (await import(pathToFileURL(join(tools, "server/boot.mjs")).href)) as { startArgs(state: object): string[] };

test("ผู้ฟังพอร์ต: อ่าน PID ได้ · พอร์ตว่าง = null · ของผู้ใช้อื่นยังนับว่าไม่ว่าง", () => {
  assert.deepEqual(linux.listenerOf('LISTEN 0 511 127.0.0.1:8097 0.0.0.0:* users:(("MainThread",pid=4321,fd=24))\n'), { pid: 4321 });
  assert.equal(linux.listenerOf("\n"), null);
  assert.deepEqual(linux.listenerOf("LISTEN 0 511 127.0.0.1:8097 0.0.0.0:*\n"), { pid: 0 });
});

test("เปิดผ่าน systemd: ค่าตั้งเป็นรายการแยก ไม่ผ่าน shell และชื่อหน่วยใช้ได้", () => {
  const unit = linux.unitName("UPCLASS beta 8097 ca395b1c0", 5);
  assert.equal(unit, "upclass-beta-8097-ca395b1c0-5");
  const args = linux.runArgs({ unit, dir: "/srv/a b", env: { UPCLASS_X: "1; rm -rf /" }, args: ["/usr/local/bin/node", "x.mjs"], consoleLog: "/tmp/c.log" });
  assert.ok(args.includes("--user") && args.includes("--collect"));
  assert.ok(args.includes("--working-directory=/srv/a b"));
  assert.ok(args.includes("--setenv=UPCLASS_X=1; rm -rf /"));
  assert.ok(args.includes("--property=StandardOutput=append:/tmp/c.log"));
  assert.deepEqual(args.slice(args.indexOf("--") + 1), ["/usr/local/bin/node", "x.mjs"]);
});

test("ชื่อเว็บถาวร: ลิงก์ชั่วคราวและที่อยู่ในเครื่องไม่นับ", () => {
  assert.equal(siteHost({ UPCLASS_PUBLIC_ORIGIN: "https://play.example.com/" }), "play.example.com");
  assert.equal(siteHost({ UPCLASS_PUBLIC_ORIGIN: "https://a-b-c.trycloudflare.com" }), undefined);
  assert.equal(siteHost({ UPCLASS_PUBLIC_ORIGIN: "https://127.0.0.1" }), undefined);
  assert.equal(siteHost({ UPCLASS_PUBLIC_ORIGIN: "http://127.0.0.1:8097" }), undefined);
  assert.equal(siteHost({}), undefined);
  assert.equal(siteHost({ UPCLASS_PUBLIC_ORIGIN: "https://old.example.com" }, { UPCLASS_PUBLIC_ORIGIN: "https://new.example.com" }), "new.example.com");
});

test("เครื่องรีสตาร์ต: เปิดรุ่นที่จดไว้ ด้วยสวิตช์ชุดเดิม", () => {
  const state = { version: "abc123def", folder: "/srv/r/abc", env: "/srv/account.env", tmp: "/srv/tmp", tunnelMetrics: "127.0.0.1:20241", sets: { UPCLASS_MAX_PLAYERS: "30" } };
  const args = boot.startArgs(state);
  assert.equal(args[1], "start");
  assert.equal(args[args.indexOf("--expect-version") + 1], "abc123def");
  assert.equal(args[args.indexOf("--set") + 1], "UPCLASS_MAX_PLAYERS=30");
});
