// (G17.57 แชมป์ 30 ธ.ค. 2026) ตัวล้างไฟล์เก่าเมื่อไดรฟ์ใกล้เต็ม: ลบเฉพาะของเก่าที่อนุญาต ไม่แตะเซฟ ไม่ตามลิงก์
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { inside, OLD_MS, plan, removeIdle, secretIn, touches } from "../../../../tools/disk-clean.mjs";

const make = () => {
  const root = mkdtempSync(join(tmpdir(), "disk-clean-"));
  const dir = (...p: string[]) => { const d = join(root, ...p); mkdirSync(d, { recursive: true }); return d; };
  const file = (d: string, name: string) => writeFileSync(join(d, name), "x");
  return { root, dir, file };
};
const later = () => Date.now() + OLD_MS + 60_000;

test("only old test folders are listed; kept folders and folders holding a save are not", () => {
  const { root, dir, file } = make();
  try {
    file(dir("tmp", "upclass-e2e-1"), "a.png");
    dir("tmp", "my-photos");
    file(dir("tmp", "upclass-keep", "in"), "a.png");
    file(dir("out", "team-a"), "a.png");
    file(dir("out", "team-b", "data"), "game.sqlite");
    file(dir("out", "team-c"), "account.env");
    const o = { keep: [join(root, "tmp", "upclass-keep", "in")], outputs: [join(root, "out")], running: [], temp: join(root, "tmp") };
    assert.deepEqual(plan({ ...o, now: later() }).map((c) => basename(c.path)), ["upclass-e2e-1", "team-a"]);
    assert.deepEqual(plan(o), [], "nothing younger than 12 hours");
    assert.equal(secretIn(join(root, "out", "team-b")), true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("deleting removes a link itself and never what it points to", () => {
  const { root, dir, file } = make();
  try {
    const real = dir("real");
    file(real, "game.sqlite");
    const old = dir("old");
    symlinkSync(real, join(old, "link"), "junction");
    file(dir("old", "deep", "er"), "a.txt");
    assert.equal(removeIdle(old), true);
    assert.equal(existsSync(old), false);
    assert.equal(existsSync(join(real, "game.sqlite")), true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a path counts as protected when it is the kept folder, inside it, or around it", () => {
  assert.equal(touches("D:/a/live", ["D:\\a\\live\\"]), true);
  assert.equal(touches("D:/a/live/dist", ["D:/a/live"]), true);
  assert.equal(touches("D:/a", ["D:/a/live"]), true);
  assert.equal(touches("D:/a/live-old", ["D:/a/live"]), false);
  assert.equal(inside("D:/a/b", "D:/a"), true);
});
