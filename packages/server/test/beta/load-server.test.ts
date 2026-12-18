// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) เครื่องมือทดสอบโหลดต่อกับเซิร์ฟเวอร์จริงได้ (ไม่ใช่การรันโหลด: ผู้เล่นคนเดียว ไม่กี่วินาที)
// load-server.mts --sync และ --commit-timing ถูกใช้จริง · ค่าตั้งต้นยังรอดิสก์ (FULL) · ping ของบอทได้คำตอบ · /health?windows= ใช้ได้
// เปิดโปรเซสเซิร์ฟเวอร์บนพอร์ตว่างที่ระบบเลือก (ไม่ใช่ 2567 5173) ไฟล์บันทึกในโฟลเดอร์ชั่วคราว ปิดเฉพาะโปรเซสที่เปิดเอง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@colyseus/sdk";
import { ROOM_FIELD } from "@upclass/shared";
import { freePort } from "../rooms/boot-free-port.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "upclass-load-server-"));
const INVITE = "UPC-LOAD-TEST";
const children: ChildProcess[] = [];
after(async () => {
  for (const c of children) if (c.exitCode === null) c.kill();
  await new Promise((r) => setTimeout(r, 300));
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("UPCLASS_") || k === "PORT") delete env[k];
  return env;
}

const script = ["--import", "tsx", "tools/load/load-server.mts"];

async function startLoadServer(extra: string[]): Promise<{ url: string; start: Record<string, unknown>; child: ChildProcess }> {
  const port = await freePort();
  const save = join(dir, `load-${port}.sqlite`);
  const child = spawn(process.execPath, [...script, "--port", String(port), "--invite", INVITE, "--save", save, ...extra], {
    cwd: root,
    env: cleanEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(child);
  const start = await new Promise<Record<string, unknown>>((done, fail) => {
    let out = "";
    let err = "";
    const timer = setTimeout(() => fail(new Error(`load-server ไม่ขึ้นใน 60 วินาที ${err}`)), 60_000);
    child.stdout!.on("data", (chunk) => {
      out += String(chunk);
      for (const line of out.split(/\r?\n/)) {
        if (!line.startsWith("{")) continue;
        try {
          const j = JSON.parse(line) as Record<string, unknown>;
          if (j.ev === "load-server") {
            clearTimeout(timer);
            done(j);
          }
        } catch {
          // บรรทัดยังมาไม่ครบ
        }
      }
    });
    child.stderr!.on("data", (chunk) => (err += String(chunk)));
    child.on("exit", (code) => {
      clearTimeout(timer);
      fail(new Error(`load-server ปิดเอง ${code} ${err}`));
    });
  });
  return { url: `http://127.0.0.1:${port}`, start, child };
}

type CommitStats = { count: number; relaxed: number };
type Health = { commits?: { enabled: boolean; byOperation: Record<string, CommitStats> }; windowMs?: number; windows?: unknown[] };

/** ผู้เล่นใหม่หนึ่งคนเข้าทุ่ง ping หนึ่งครั้ง แล้วอ่าน /health · คืนเวลา ping และ /health */
async function oneBot(url: string): Promise<{ rtt: number; health: Health }> {
  const client = new Client(url);
  const room = await client.joinOrCreate(ROOM_FIELD, {
    playerKey: `load-test-${randomBytes(8).toString("hex")}`,
    name: `botFt${randomBytes(2).toString("hex").slice(0, 3)}1`,
    inviteCode: INVITE,
  });
  try {
    const rtt = await new Promise<number>((done, fail) => {
      const timer = setTimeout(() => fail(new Error("ping ไม่ได้คำตอบใน 5 วินาที")), 5000);
      room.ping((ms) => {
        clearTimeout(timer);
        done(ms);
      });
    });
    const health = (await (await fetch(`${url}/health?windows=0`)).json()) as Health;
    return { rtt, health };
  } finally {
    await room.leave();
  }
}

test("load-server --sync normal --commit-timing: ทุก COMMIT ไม่รอดิสก์ /health มี commits และช่วง · ping ได้คำตอบ", async () => {
  const { url, start, child } = await startLoadServer(["--sync", "normal", "--commit-timing"]);
  try {
    assert.equal(start.sync, "normal");
    assert.equal(start.commitTiming, true);
    const { rtt, health } = await oneBot(url);
    assert.ok(rtt >= 0 && rtt < 5000, `ping ${rtt}`);
    assert.equal(health.commits?.enabled, true);
    const create = health.commits!.byOperation.loadOrCreatePlayer!;
    assert.equal(create.count, 1, "สร้างตัวละครใหม่ 1 ครั้ง");
    assert.equal(create.relaxed, 1, "--sync normal: COMMIT ไม่รอดิสก์");
    assert.equal(health.windowMs, 5000);
    assert.ok(Array.isArray(health.windows));
  } finally {
    child.kill();
  }
});

test("load-server ค่าตั้งต้น: ยังรอดิสก์ (FULL) · ตัวเลือก --sync ผิดค่า = ไม่เปิด", async () => {
  const { url, start, child } = await startLoadServer(["--commit-timing"]);
  try {
    assert.equal(start.sync, "full");
    const { health } = await oneBot(url);
    const create = health.commits!.byOperation.loadOrCreatePlayer!;
    assert.equal(create.count, 1);
    assert.equal(create.relaxed, 0, "ค่าตั้งต้นต้องรอดิสก์ทุก COMMIT ของการสร้างตัวละคร");
  } finally {
    child.kill();
  }
  const port = await freePort();
  const bad = spawnSync(process.execPath, [...script, "--port", String(port), "--save", join(dir, "bad.sqlite"), "--sync", "off"], {
    cwd: root,
    env: cleanEnv(),
    encoding: "utf8",
    timeout: 60_000,
  });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /--sync/);
});
