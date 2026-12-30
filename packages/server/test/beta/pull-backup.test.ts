// (G17.62 แชมป์ 31 ธ.ค. 2026) ดึงชุดสำรองจากเครื่องเช่ามาเก็บที่คอม และซ้อมกู้คืน
// ต้นทางเป็นโฟลเดอร์ปลอมและ ssh ปลอมในเครื่อง · เซฟสร้างเองทั้งหมด · ไม่ต่อเครื่องเช่า ไม่อ่าน ~/.upclass
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Accounts } from "../../src/auth/accounts.ts";
import { backupSave } from "../../src/beta/backup.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { createDurableServices, SCHEMA_VERSION } from "../../src/persistence/index.ts";

interface Source { list(): Promise<string[]>; sha256(name: string): Promise<string>; fetch(name: string, file: string): Promise<void> }
interface Info { schema: number; characters: number; guilds: number; rows: Record<string, number> }
interface Tool {
  setTime(name: string, now?: number): number | undefined;
  pickRemovals(names: string[], now?: number, days?: number): string[];
  inspectSet(file: string): Info;
  readServerFile(file: string): { host: string; user: string; key: string; port: number; backups: string };
  folderSource(dir: string): Source;
  sshSource(cfg: object, program?: string[]): Source;
  pull(source: Source, to: string, now?: number): Promise<{ name: string; file: string; fresh: boolean; info: Info; removed: string[]; kept: number; attention: string[] }>;
  compareRows(original: Record<string, number>, opened: Record<string, number>): string[];
}
const script = fileURLToPath(new URL("../../../../tools/server/pull-backup.mjs", import.meta.url));
const tool = (await import(pathToFileURL(script).href)) as Tool;

const dir = mkdtempSync(join(tmpdir(), "upclass-pull-"));
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 31, 12);
const nameAt = (ms: number) => `game-${new Date(ms).toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15)}.sqlite`;
const names = (folder: string) => readdirSync(folder).sort();
const place = (folder: string, name: string, from: string) => {
  mkdirSync(folder, { recursive: true });
  copyFileSync(from, join(folder, name));
};

/** เซฟปลอมที่สร้างด้วยโค้ดเซฟจริง: ตัวละคร กิลด์ บัญชี และใบรับที่เกมกวาดเองตอนเปิด แล้วสำรองด้วยตัวเดียวกับเซิร์ฟเวอร์ */
async function fakeSet(label: string, characters: number, at = NOW - DAY / 4): Promise<string> {
  const save = join(dir, label, "game.sqlite");
  const live = createDurableServices(save);
  const ids: string[] = [];
  for (let i = 0; i < characters; i++) ids.push((await live.save.loadOrCreatePlayer(`pull-test-${label}-${i}-0000000000`, `ทดสอบ${i}`)).playerId);
  await live.save.close();
  const accounts = new Accounts(save, Date.now, { derive: async () => Buffer.alloc(64, 1) });
  await accounts.register(`tester${characters}`, "not-a-real-password");
  accounts.close();
  const db = new DatabaseSync(save);
  const tx = <T>(fn: () => T): T => fn();
  if (ids[0]) assert.equal(new GuildStore(db, tx, tx, ["daily"]).create(ids[0], { name: "Rehearsal", description: "", emblem: "leaf", color: "#23574a" }, NOW).ok, true);
  db.close();
  return backupSave(save, join(dir, label, "backups"), 7, new Date(at)).file;
}
const three = await fakeSet("three", 3);

test("ชื่อชุดสำรอง: รับเฉพาะ game-YYYYMMDD-HHMMSS.sqlite ที่เป็นเวลาจริงและไม่อยู่ในอนาคต", () => {
  assert.equal(tool.setTime("game-20261230-193000.sqlite", NOW), Date.UTC(2026, 11, 30, 19, 30));
  for (const bad of ["game-20261230-193000-2.sqlite", "beta-20261230-193000.sqlite", "game-20261230-193000.sqlite.bad", "xgame-20261230-193000.sqlite", "game-20261330-193000.sqlite", "game-20260230-193000.sqlite", "game-20261230-256000.sqlite", "game-20991231-000000.sqlite", "../game-20261230-193000.sqlite"])
    assert.equal(tool.setTime(bad, NOW), undefined, bad);
});

test("เก็บทุกชุดของ 14 วันล่าสุดที่มีชุด บวกชุดแรกของแต่ละสัปดาห์ · ลบซ้ำแล้วไม่ลบเพิ่ม", () => {
  // 60 วัน วันละ 2 ชุด (02:00 และ 14:00 UTC) · 31 ธ.ค. 2026 เป็นวันพฤหัส
  const all: string[] = [];
  for (let d = 0; d < 60; d++) for (const h of [2, 14]) all.push(nameAt(Date.UTC(2026, 11, 30 - d, h)));
  const gone = new Set(tool.pickRemovals(all, NOW));
  const kept = all.filter((n) => !gone.has(n)).sort();
  assert.equal(kept.filter((n) => n >= "game-20261217").length, 28, "14 วันล่าสุดอยู่ครบทุกชุด");
  assert.deepEqual(kept.filter((n) => n < "game-20261217"), [
    // วันแรกของข้อมูล (1 พ.ย. วันอาทิตย์) แล้วทุกวันจันทร์
    "game-20261101-020000.sqlite", "game-20261102-020000.sqlite", "game-20261109-020000.sqlite", "game-20261116-020000.sqlite",
    "game-20261123-020000.sqlite", "game-20261130-020000.sqlite", "game-20261207-020000.sqlite", "game-20261214-020000.sqlite",
  ]);
  assert.deepEqual(tool.pickRemovals(kept, NOW), []);
  // ปิดคอมไปนาน: นับวันที่มีชุด ไม่ใช่วันในปฏิทิน จึงไม่ลบชุดเก่าทิ้งหมด
  assert.deepEqual(tool.pickRemovals(kept, NOW + 90 * DAY), []);
});

test("ดึงชุดล่าสุด: ตรวจแล้วได้ชื่อจริง ไม่เหลือ .part · รันซ้ำไม่ดึงใหม่ · ไม่แตะต้นทาง", async () => {
  const [from, to] = [join(dir, "pull-from"), join(dir, "pull-to")];
  place(from, nameAt(NOW - DAY), three);
  place(from, nameAt(NOW - DAY / 4), three);
  writeFileSync(join(from, "game-20261231-100000.sqlite.part"), "กำลังสำรอง");
  const before = names(from);
  const first = await tool.pull(tool.folderSource(from), to, NOW);
  assert.deepEqual([first.name, first.fresh, first.info.characters, first.info.guilds, first.info.schema], [nameAt(NOW - DAY / 4), true, 3, 1, SCHEMA_VERSION]);
  assert.deepEqual([first.attention, first.removed], [[], []]);
  assert.deepEqual(names(to), [first.name], "มีไฟล์เดียว ไม่มี .part -wal -shm ค้าง");
  assert.deepEqual(readFileSync(first.file), readFileSync(three));
  const again = await tool.pull(tool.folderSource(from), to, NOW);
  assert.deepEqual([again.fresh, again.kept], [false, 1]);
  assert.deepEqual(names(from), before);
});

test("ลบเฉพาะชุดเก่าในโฟลเดอร์ปลายทาง: ไฟล์ชื่ออื่น โฟลเดอร์ชื่อเหมือน และโฟลเดอร์ย่อยอยู่ครบ", async () => {
  const [from, to] = [join(dir, "clean-from"), join(dir, "clean-to")];
  place(from, nameAt(NOW - DAY / 4), three);
  for (let d = 1; d <= 40; d++) place(to, nameAt(NOW - d * DAY), three);
  const others = ["kept-by-owner.sqlite", "game-20261101-000000.sqlite.bak", "game-20261101-000000-2.sqlite", "beta-20261101-000000.sqlite", "notes.txt"];
  for (const f of others) writeFileSync(join(to, f), "ของคนอื่น");
  const folder = "game-20261103-000000.sqlite";
  mkdirSync(join(to, folder));
  place(join(to, "old"), "game-20261104-000000.sqlite", three);
  const r = await tool.pull(tool.folderSource(from), to, NOW);
  assert.ok(r.removed.length > 15 && r.removed.every((n) => /^game-\d{8}-\d{6}\.sqlite$/.test(n)), `ลบ ${r.removed.length}`);
  assert.equal(r.kept, 41 - r.removed.length);
  for (const f of [...others, folder, "old/game-20261104-000000.sqlite", r.name]) assert.ok(existsSync(join(to, f)), f);
});

test("ชุดเสียหรือมาไม่ครบ: ไม่ได้ชื่อจริง ชุดเดิมอยู่ครบ · รอบหน้าดึงใหม่ได้เอง", async () => {
  const [from, to] = [join(dir, "bad-from"), join(dir, "bad-to")];
  for (let d = 1; d <= 40; d++) place(to, nameAt(NOW - d * DAY), three);
  const had = names(to);
  const newest = nameAt(NOW - DAY / 4);
  mkdirSync(from);
  const good = readFileSync(three);
  // ต้นทางเสียเอง: หน้ากลางไฟล์ถูกเขียนทับ
  writeFileSync(join(from, newest), Buffer.concat([good.subarray(0, 8192), Buffer.alloc(8192, 0xff), good.subarray(16384)]));
  await assert.rejects(tool.pull(tool.folderSource(from), to, NOW), /บนต้นทางใช้ไม่ได้.*ชุดเดิมอยู่ครบ/);
  // ไม่ใช่เซฟเกม
  writeFileSync(join(from, newest), "ไม่ใช่ฐานข้อมูล");
  await assert.rejects(tool.pull(tool.folderSource(from), to, NOW), /บนต้นทางใช้ไม่ได้/);
  // สายหลุดกลางทาง: ได้ครึ่งไฟล์
  place(from, newest, three);
  const real = tool.folderSource(from);
  const cut: Source = { ...real, fetch: async (_n, file) => writeFileSync(file, good.subarray(0, good.length >> 1)) };
  await assert.rejects(tool.pull(cut, to, NOW), /มาไม่ครบ/);
  assert.deepEqual(names(to).filter((n) => n !== "latest.part"), had, "ยังไม่ลบอะไร");
  // ไฟล์ในคอมเสียทีหลัง: รอบหน้าเห็นว่าไม่ตรงแล้วดึงทับ
  await tool.pull(real, to, NOW);
  assert.ok(!existsSync(join(to, "latest.part")));
  writeFileSync(join(to, newest), "เสีย");
  assert.equal((await tool.pull(real, to, NOW)).fresh, true);
  assert.equal(tool.inspectSet(join(to, newest)).characters, 3);
});

test("ต้องมีคนดู: ชุดบนเครื่องเช่าเก่าเกิน หรือตัวละครหายเกินครึ่ง (ไม่ลบชุดเก่า)", async () => {
  const [from, to] = [join(dir, "warn-from"), join(dir, "warn-to")];
  place(from, nameAt(NOW - 3 * DAY), three);
  assert.match((await tool.pull(tool.folderSource(from), to, NOW)).attention.join(), /เก่า 72 ชั่วโมง/);
  for (let d = 4; d <= 40; d++) place(to, nameAt(NOW - d * DAY), three);
  const had = names(to).length;
  place(from, nameAt(NOW - DAY / 4), await fakeSet("one", 1));
  const r = await tool.pull(tool.folderSource(from), to, NOW);
  assert.match(r.attention.join(), /ลดจาก 3 เหลือ 1/);
  assert.deepEqual([r.removed, names(to).length], [[], had + 1]);
});

/** ssh ปลอม: จดคำสั่งที่ได้ แล้วตอบเหมือนเครื่องเช่า โดยอ่านจากโฟลเดอร์ในเครื่อง */
const fakeSsh = join(dir, "fake-ssh.mjs");
writeFileSync(fakeSsh, `
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const args = process.argv.slice(2), root = process.env.FAKE_REMOTE;
appendFileSync(root + ".calls", JSON.stringify(args) + "\\n");
if (process.env.FAKE_FAIL) { console.error("connect to host box.example.test as someone failed"); process.exit(255); }
const [, verb, path] = /^(ls -1|sha256sum|cat) -- '([^']+)'$/.exec(args.at(-1));
const file = root + path.replace("/srv/backups", "");
if (verb === "ls -1") console.log(readdirSync(root).join("\\n"));
else if (verb === "sha256sum") console.log(createHash("sha256").update(readFileSync(file)).digest("hex") + "  " + path);
else process.stdout.write(readFileSync(file));
`);
const key = join(dir, "fake-key");
writeFileSync(key, "ไม่ใช่กุญแจจริง");

test("ผ่าน ssh: ได้ไฟล์ตรงทุกไบต์ ใช้แค่คำสั่งอ่าน · ต่อไม่ได้ไม่พิมพ์ที่อยู่เครื่อง", async (t) => {
  const [remote, to, file] = [join(dir, "remote"), join(dir, "ssh-to"), join(dir, "server.json")];
  place(remote, nameAt(NOW - DAY / 4), three);
  writeFileSync(file, `\uFEFF${JSON.stringify({ host: "box.example.test", user: "someone", key, port: 2222, backups: "/srv/backups" })}`);
  process.env.FAKE_REMOTE = remote;
  t.after(() => { delete process.env.FAKE_REMOTE; delete process.env.FAKE_FAIL; });
  const source = tool.sshSource(tool.readServerFile(file), [process.execPath, fakeSsh]);
  const r = await tool.pull(source, to, NOW);
  assert.deepEqual(readFileSync(r.file), readFileSync(three));
  const calls = readFileSync(`${remote}.calls`, "utf8").trim().split("\n").map((l) => JSON.parse(l) as string[]);
  assert.deepEqual(calls.map((c) => c.at(-1)!.split(" -- ")[0]), ["ls -1", "sha256sum", "cat"]);
  for (const c of calls) {
    assert.deepEqual([c.at(-2), c[c.indexOf("-p") + 1], c[c.indexOf("-i") + 1]], ["someone@box.example.test", "2222", key]);
    for (const o of ["BatchMode=yes", "StrictHostKeyChecking=yes"]) assert.ok(c.includes(o), o);
  }
  process.env.FAKE_FAIL = "1";
  await assert.rejects(tool.pull(source, to, NOW), (err: Error) => {
    assert.match(err.message, /เครื่องเช่าไม่ตอบ.*255/);
    assert.doesNotMatch(err.message, /box\.example|someone/);
    return true;
  });
  assert.deepEqual(names(to), [r.name]);
});

/** รันเป็นคำสั่งจริง โฟลเดอร์บ้านชั่วคราว (ไม่เห็น ~/.upclass ของเครื่องนี้) */
const home = join(dir, "home");
mkdirSync(home);
const cli = (...args: string[]) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: dir, env: { ...process.env, HOME: home, USERPROFILE: home }, encoding: "utf8", timeout: 120_000 });
  return { code: r.status, out: r.stdout + r.stderr };
};

test("ไม่มีหรือใส่ server.json ผิด: บอกเหตุผลแล้วหยุด ไม่พิมพ์ค่าในไฟล์", () => {
  const none = cli();
  assert.equal(none.code, 2, none.out);
  assert.match(none.out, /ไม่มีไฟล์ .*server\.json/);
  assert.deepEqual(names(home), [], "ไม่สร้างอะไรทิ้งไว้");
  const file = join(dir, "wrong.json");
  const good = { host: "box.example.test", user: "someone", key };
  for (const [wrong, field] of [[{ host: "-oProxyCommand=calc" }, "host"], [{ user: "a b" }, "user"], [{ key: join(dir, "nope") }, "key"], [{ backups: "/srv/'; rm -rf /" }, "backups"], [{ port: 0 }, "port"]] as const) {
    writeFileSync(file, JSON.stringify({ ...good, ...wrong }));
    const r = cli("--config", file);
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, new RegExp(`ช่อง ${field} `));
    assert.doesNotMatch(r.out, /box\.example|someone|ProxyCommand|rm -rf/);
  }
  writeFileSync(file, "{ host: box.example.test");
  assert.doesNotMatch(cli("--config", file).out, /box\.example/);
});

test("เทียบหลังเปิดเกม: ของหาย ของเกิน และตารางหายนับว่าไม่ผ่าน · ใบรับที่เกมกวาดเองลดได้", () => {
  const a = { players: 3, guilds: 1, applied_rewards: 9 };
  assert.deepEqual(tool.compareRows(a, { ...a, applied_rewards: 0, new_table: 5 }), []);
  assert.equal(tool.compareRows(a, { players: 2, applied_rewards: 10 }).length, 3);
});

test("ซ้อมกู้คืน: ดึงแล้วเปิดเป็นเกมบน 127.0.0.1 ได้ครบ ต้นฉบับไม่เปลี่ยน · ชุดที่เกมเปิดไม่ได้ = ไม่ผ่าน", async () => {
  const [from, to] = [join(dir, "game-from"), join(dir, "game-to")];
  const recent = await fakeSet("recent", 4, Date.now() - 3_600_000);
  place(from, basename(recent), recent);
  const pulled = cli("--from", from, "--to", to);
  assert.equal(pulled.code, 0, pulled.out);
  assert.match(pulled.out, /ตัวละคร 4 · กิลด์ 1/);
  const file = join(to, basename(recent));
  assert.equal(cli("--from", to, "--to", to).code, 2, "ต้นทางกับปลายทางเดียวกัน");
  assert.equal(cli("--from", dir, "--to", to).code, 1, "ต้นทางไม่มีชุดสำรอง");
  assert.match(readFileSync(join(to, "last-pull.txt"), "utf8"), /ไม่สำเร็จ: ต้นทางไม่มีชุดสำรอง/);
  assert.equal(cli("--from", from, "--to", to).code, 0);
  const ok = cli("rehearse", "--to", to);
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /เปิดเป็นเกม: ตัวละคร 4 · กิลด์ 1/);
  assert.match(ok.out, /ซ้อมผ่าน/);
  assert.deepEqual(readFileSync(file), readFileSync(recent));
  assert.deepEqual(names(to), [basename(recent), "last-pull.txt"]);
  assert.match(readFileSync(join(to, "last-pull.txt"), "utf8"), /ตรวจผ่าน: ตัวละคร 4/);
  // เซฟจากรุ่นใหม่กว่าโค้ด: เกมไม่ยอมเปิด ต้องบอกว่าไม่ผ่าน
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=DELETE; PRAGMA user_version=${SCHEMA_VERSION + 1}`);
  db.close();
  const newer = cli("rehearse", file);
  assert.equal(newer.code, 1, newer.out);
  assert.match(newer.out, /เกมเปิดชุดสำรองนี้ไม่ได้/);
});
