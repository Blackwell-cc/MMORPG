// (G17.34 แชมป์ ทีม E 24 ธ.ค. 2026) ดับเบิลคลิกเปิดเกมออนไลน์ (tools/open-online.mjs) · ทุกขั้นผ่านของปลอม: นาฬิกา cloudflared DNS beta-update
// กรณี: เปิดอยู่แล้ว · พอร์ตมีโปรแกรมอื่น · ลิงก์ช้า · ลิงก์ไม่ขึ้น (ขอใหม่ครั้งเดียว) · รุ่นผิด · start ไม่ผ่าน · ไม่มีไฟล์รุ่นล่าสุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openOnline, WAIT } from "../../../../tools/open-online.mjs";
import type { OnlineState } from "../../../../tools/online-state.mjs";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const STATE: OnlineState = {
  kind: "upclass-online-state",
  v: 1,
  writtenAt: "2026-12-24T15:00:00.000Z",
  writtenBy: "beta-update start",
  version: "abc12345",
  folder: "D:/release",
  env: "D:/conf/account.env",
  sets: { UPCLASS_TUTORIAL: "1", UPCLASS_NEAR_MONSTERS: "1" },
  origins: ["UPCLASS_ACCOUNT_ORIGIN", "UPCLASS_PUBLIC_ORIGIN"],
  tmp: "D:/tmp-release",
  port: 8097,
  tunnelMetrics: "127.0.0.1:20249",
};

type Owner = { pid: number; cmd: string } | null;
interface World {
  live?: { ok: true; version: string; players: number } | null;
  portOwners?: Record<number, Owner>;
  /** ชื่อลิงก์ของ cloudflared ที่เปิดครั้งที่ n (0, 1) */
  hosts?: string[];
  /** ลิงก์ใช้ได้ตั้งแต่เวลานี้ (มิลลิวินาทีหลังเปิด) · Infinity = ไม่ขึ้น */
  readyAfter?: number[];
  existingHost?: string;
  check?: { code: number; reason?: string };
  start?: { code: number; reason?: string; players?: number };
  linkAfterStart?: boolean;
  exe?: boolean;
}

function fake(w: World) {
  let t = 0;
  const said: string[] = [];
  const calls: { update: string[][]; tunnels: number; stopped: number[]; copied: string[] } = { update: [], tunnels: 0, stopped: [], copied: [] };
  let current: { n: number; at: number; pid: number } | undefined;
  let started = false;
  const hostOf = () => (current ? (w.hosts ?? [])[current.n] : w.existingHost);
  const d = {
    say: (s: string) => said.push(s),
    now: () => t,
    sleep: async (ms: number) => {
      t += ms;
    },
    exists: () => w.exe !== false,
    health: async () => (started ? { ok: true as const, version: STATE.version, players: 0 } : (w.live ?? null)),
    portOwner: async (port: number) => (w.portOwners ?? {})[port] ?? null,
    tunnelHost: async () => hostOf() ?? null,
    tunnelIsOurs: async (owner: { cmd: string }, port: number) => owner.cmd.includes("cloudflared") && owner.cmd.includes(`http://127.0.0.1:${port}`),
    startTunnel: async () => {
      current = { n: calls.tunnels, at: t, pid: 9000 + calls.tunnels };
      calls.tunnels++;
      return current.pid;
    },
    stopTunnel: async (pid: number) => {
      calls.stopped.push(pid);
      if (current?.pid === pid) current = undefined;
    },
    resolves: async (h: string) => {
      if (!current) return h === w.existingHost;
      return t - current.at >= (w.readyAfter ?? [0])[current.n]!;
    },
    edgeAnswers: async () => true,
    linkHealth: async (h: string) => {
      if (w.live && h === w.existingHost) return w.live;
      return started && w.linkAfterStart !== false ? { ok: true as const, version: STATE.version, players: 0 } : null;
    },
    runUpdate: async (args: string[]) => {
      calls.update.push(args);
      if (args[0] === "check") return w.check ?? { code: 0 };
      const r = w.start ?? { code: 0, players: 9 };
      if (r.code === 0) started = true;
      return r;
    },
    copy: (s: string) => {
      calls.copied.push(s);
      return true;
    },
  };
  return { d, said, calls, time: () => t };
}

const run = (w: World, extra: Record<string, unknown> = {}) => {
  const f = fake(w);
  const p = openOnline({ state: STATE, stateFile: "D:/state/online-state.json", cloudflared: "D:/tools/cloudflared/cloudflared.exe", ...extra }, f.d);
  return p.then((r: { code: number; link?: string; reason?: string }) => ({ ...f, r, text: f.said.join("\n") }));
};
const has = (text: string, s: string) => assert.ok(text.includes(s), `ไม่มี "${s}" ใน:\n${text}`);

test("normal: no game, new link ready at once: start with the link as both origins, copy it, say it is new", async () => {
  const { r, calls, text } = await run({ hosts: ["fine-new-link.trycloudflare.com"] });
  assert.equal(r.code, 0);
  assert.equal(r.link, "https://fine-new-link.trycloudflare.com");
  assert.equal(calls.tunnels, 1);
  assert.deepEqual(calls.stopped, []);
  assert.deepEqual(calls.update.map((a) => a[0]), ["check", "start"]);
  const start = calls.update[1]!;
  const sets = start.flatMap((a, i) => (a === "--set" ? [start[i + 1]] : []));
  assert.deepEqual(sets, ["UPCLASS_TUTORIAL=1", "UPCLASS_NEAR_MONSTERS=1", "UPCLASS_ACCOUNT_ORIGIN=https://fine-new-link.trycloudflare.com", "UPCLASS_PUBLIC_ORIGIN=https://fine-new-link.trycloudflare.com"]);
  for (const [flag, value] of [["--new", "D:/release"], ["--env", "D:/conf/account.env"], ["--tmp", "D:/tmp-release"], ["--tunnel-metrics", "127.0.0.1:20249"], ["--expect-version", "abc12345"], ["--state", "D:/state/online-state.json"]]) {
    assert.equal(start[start.indexOf(flag!) + 1], value, flag);
  }
  assert.ok(!calls.update[0]!.some((a) => a.includes("ORIGIN=")), "check runs before there is a link");
  assert.deepEqual(calls.copied, ["https://fine-new-link.trycloudflare.com"]);
  has(text, "ลิงก์เกม (ใหม่):");
  has(text, "        https://fine-new-link.trycloudflare.com");
  has(text, "ลิงก์นี้เป็นลิงก์ใหม่ ลิงก์เก่าใช้ไม่ได้แล้ว");
  has(text, "ผู้เล่นในเซฟครบ 9 คน");
  assert.ok(!text.includes("ไม่สำเร็จ"));
  assert.ok(!text.includes("ยังไม่พร้อม"), "fast link: no slow notice");
});

test("already running and the link works: start nothing, show the current link", async () => {
  const { r, calls, text } = await run({ live: { ok: true, version: "abc12345", players: 3 }, existingHost: "old-link.trycloudflare.com" });
  assert.equal(r.code, 0);
  assert.equal(r.link, "https://old-link.trycloudflare.com");
  assert.deepEqual(calls.update, [], "no check, no start");
  assert.equal(calls.tunnels, 0);
  has(text, "เกมเปิดอยู่แล้ว");
  has(text, "ลิงก์เดิม เพื่อนใช้ลิงก์เดิมได้");
  assert.ok(!text.includes("ลิงก์ใหม่"));
});

test("already running but the link is dead: touch nothing, one sentence", async () => {
  const { r, calls, text } = await run({ live: { ok: true, version: "abc12345", players: 0 } });
  assert.equal(r.code, 1);
  assert.deepEqual(calls.update, []);
  assert.equal(calls.tunnels, 0);
  has(text, "ไม่สำเร็จ: เกมเปิดอยู่แต่ลิงก์ใช้ไม่ได้");
});

test("port busy with another program: no check, no tunnel, no start", async () => {
  const { r, calls, text } = await run({ portOwners: { 8097: { pid: 4321, cmd: "C:/other/app.exe --serve" } } });
  assert.equal(r.code, 1);
  assert.deepEqual(calls.update, []);
  assert.equal(calls.tunnels, 0);
  has(text, "ไม่สำเร็จ: พอร์ต 8097 มีโปรแกรมอื่นใช้อยู่ จึงเปิดเกมไม่ได้");
  const booting = await run({ portOwners: { 8097: { pid: 55, cmd: "node tools\\beta-start.mjs --no-build" } } });
  assert.equal(booting.r.code, 1);
  has(booting.text, "เกมกำลังเปิดอยู่ รอสัก 1 นาที");
});

test("hostname slow (90 s): say it is slow once, count minutes, then start with that link", async () => {
  const { r, calls, text, time } = await run({ hosts: ["slow-link.trycloudflare.com"], readyAfter: [90_000] });
  assert.equal(r.code, 0);
  assert.equal(calls.tunnels, 1, "slow is not never: no second link");
  assert.equal(text.split("ลิงก์ใหม่ยังไม่พร้อม").length - 1, 1);
  has(text, "ปกติใช้ราว 2 นาที");
  has(text, "รอมาแล้ว 1 นาที");
  assert.ok(time() >= 90_000);
  assert.equal(calls.update[1]![0], "start");
  assert.equal(r.link, "https://slow-link.trycloudflare.com");
});

test("hostname never comes: ask for a new one only once, then stop our tunnel and leave the save alone", async () => {
  const { r, calls, text } = await run({ hosts: ["dead-1.trycloudflare.com", "dead-2.trycloudflare.com"], readyAfter: [Infinity, Infinity] });
  assert.equal(r.code, 1);
  assert.equal(calls.tunnels, 2, "one retry only");
  assert.deepEqual(calls.stopped, [9000, 9001], "both of our tunnels closed");
  assert.deepEqual(calls.update.map((a) => a[0]), ["check"], "start never ran: save untouched");
  has(text, `ลิงก์นี้ไม่ขึ้นใน ${WAIT.limit / 60_000} นาที ขอลิงก์ใหม่อีกครั้ง (ครั้งเดียว)`);
  has(text, "ไม่สำเร็จ: ลิงก์ชั่วคราวไม่ขึ้นทั้งสองครั้ง เกมยังไม่ได้เปิดและไม่ได้แตะเซฟ");
  const second = await run({ hosts: ["dead-1.trycloudflare.com", "good-2.trycloudflare.com"], readyAfter: [Infinity, 5_000] });
  assert.equal(second.r.code, 0);
  assert.deepEqual(second.calls.stopped, [9000]);
  assert.equal(second.r.link, "https://good-2.trycloudflare.com");
  const noName = await run({ hosts: [] });
  assert.equal(noName.r.code, 1, "cloudflared never gives a name: retried once, then stop");
  assert.equal(noName.calls.tunnels, 2);
  assert.deepEqual(noName.calls.stopped, [9000, 9001]);
  has(noName.text, "ยังไม่ได้ลิงก์ ขอลิงก์ใหม่อีกครั้ง (ครั้งเดียว)");
  assert.ok(!noName.text.includes("ไม่ขึ้นใน"), "no minutes claimed when there was no name");
  assert.ok(!noName.text.includes("[4/5]"), "no wait step without a link");
});

test("wrong version: check refuses before the tunnel opens, save untouched", async () => {
  const { r, calls, text } = await run({ check: { code: 1, reason: "หน้าเกมใน D:/release เป็นรุ่น 9999aaaa ไม่ใช่รุ่นที่จดไว้ abc12345" }, hosts: ["x.trycloudflare.com"] });
  assert.equal(r.code, 1);
  assert.equal(calls.tunnels, 0);
  assert.deepEqual(calls.update.map((a) => a[0]), ["check"]);
  has(text, "ไม่สำเร็จ: รุ่นเกมในโฟลเดอร์ไม่ตรงกับรุ่นล่าสุดที่จดไว้ จึงไม่เปิด");
  has(text, "9999aaaa");
  const other = await run({ check: { code: 1, reason: "เซฟตรวจไม่ผ่าน ไม่อัปเดต" } });
  has(other.text, "ไม่สำเร็จ: ตรวจเกมก่อนเปิดไม่ผ่าน จึงไม่เปิด");
});

test("start fails: close our tunnel, say the game is closed and the save was not changed or restored", async () => {
  const { r, calls, text } = await run({ hosts: ["h.trycloudflare.com"], start: { code: 1, reason: "พอร์ต 8097 ไม่ขึ้นรุ่น abc12345 ใน 90 วินาที (ล่าสุด ไม่ตอบ)" } });
  assert.equal(r.code, 1);
  assert.deepEqual(calls.stopped, [9000]);
  assert.deepEqual(calls.copied, [], "no link handed out");
  has(text, "ไม่สำเร็จ: เปิดเกมไม่สำเร็จ เกมยังปิดอยู่ ไม่ได้แก้หรือกู้เซฟ");
  has(text, "ไม่ขึ้นรุ่น abc12345");
  assert.equal(text.split("ไม่สำเร็จ:").length - 1, 1, "one sentence");
});

test("game up locally but the link does not answer yet: show the link with a note, exit 2", async () => {
  const { r, text } = await run({ hosts: ["late.trycloudflare.com"], linkAfterStart: false });
  assert.equal(r.code, 2);
  has(text, "https://late.trycloudflare.com");
  has(text, "เกมเปิดแล้ว แต่ลิงก์ยังไม่ตอบ");
});

test("a tunnel of ours is still up while the game is down: reuse the link, never close a tunnel we did not open", async () => {
  const owners = { 20249: { pid: 777, cmd: '"D:\\tools\\cloudflared\\cloudflared.exe" tunnel --no-autoupdate --url http://127.0.0.1:8097 --metrics 127.0.0.1:20249' } };
  const ok = await run({ portOwners: owners, existingHost: "kept.trycloudflare.com" });
  assert.equal(ok.r.code, 0);
  assert.equal(ok.calls.tunnels, 0);
  has(ok.text, "ลิงก์เดิมยังเปิดอยู่ ใช้ลิงก์เดิม");
  has(ok.text, "ลิงก์เดิม เพื่อนใช้ลิงก์เดิมได้");
  const failed = await run({ portOwners: owners, existingHost: "kept.trycloudflare.com", start: { code: 1, reason: "x" } });
  assert.deepEqual(failed.calls.stopped, []);
  const foreign = await run({ portOwners: { 20249: { pid: 5, cmd: "C:/grafana/agent.exe" } } });
  assert.equal(foreign.r.code, 1);
  assert.equal(foreign.calls.tunnels, 0);
  assert.deepEqual(foreign.calls.update.map((a) => a[0]), ["check"]);
  has(foreign.text, "ไม่สำเร็จ: พอร์ตตัววัดลิงก์ 127.0.0.1:20249 มีโปรแกรมอื่นใช้อยู่");
});

test("no state file or no cloudflared: one sentence, nothing started", async () => {
  const f = fake({});
  const r = await openOnline({ stateFile: `${root}tools/__no_such_state__.json`, cloudflared: "x" }, f.d);
  assert.equal(r.code, 1);
  assert.ok(f.said.join("\n").includes("ไม่สำเร็จ: ยังไม่ได้ตั้งค่าเปิดเกมเอง"));
  const exe = await run({ exe: false });
  assert.equal(exe.r.code, 1);
  assert.equal(exe.calls.tunnels, 0);
  has(exe.text, "ไม่สำเร็จ: เปิดลิงก์ชั่วคราวไม่ได้");
});

test("the .cmd runs node on the script next to it, in UTF-8, and keeps the window open", () => {
  const cmd = readFileSync(`${root}tools/open-online.cmd`, "utf8");
  assert.match(cmd, /\r\n/, "CRLF");
  assert.match(cmd, /^@echo off\r\n/);
  assert.match(cmd, /chcp 65001 >nul/);
  assert.match(cmd, /node "%~dp0open-online\.mjs" %\*/);
  assert.match(cmd, /pause >nul\r\n$/);
  assert.match(readFileSync(`${root}.gitattributes`, "utf8"), /^tools\/open-online\.cmd text eol=crlf$/m);
});

test("beta-update: version checked before the save is read, state written only after start / go pass", () => {
  const src = readFileSync(`${root}tools/beta-update.mjs`, "utf8").replace(/\r\n/g, "\n");
  const check = src.slice(src.indexOf("async function check()"), src.indexOf("async function rollback("));
  assert.ok(check.indexOf('values["expect-version"]') > 0 && check.indexOf('values["expect-version"]') < check.indexOf("inspect(fresh.saveFile)"), "expect-version before the save");
  const start = src.slice(src.indexOf('if (mode === "start")'), src.indexOf("  // go\n"));
  assert.ok(start.indexOf('rememberRelease(c.fresh, "beta-update start")') > start.indexOf("process.exitCode = 1;\n      return;"), "start: after the failure return");
  const go = src.slice(src.indexOf("  // go\n"));
  assert.ok(go.indexOf('rememberRelease(c.fresh, "beta-update go")') > go.indexOf("await rollback(c.old"), "go: after the rollback branch");
  assert.equal(src.split("rememberRelease(").length - 1, 4, "definition + start + go + remember");
  assert.ok(!/rollback[\s\S]{0,400}rememberRelease/.test(src.slice(src.indexOf("async function rollback("), src.indexOf("async function main()"))));
});
