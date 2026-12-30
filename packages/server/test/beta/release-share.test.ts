// (G17.65 แชมป์ 31 ธ.ค. 2026) สร้างรุ่นใหม่โดยใช้ไฟล์ของรุ่นก่อนร่วมกัน: โฟลเดอร์ปลอมและคลัง git ปลอม ไม่แตะเครื่องเช่า
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface Share {
  sharingOn(env: Record<string, string | undefined>, platform: string): boolean;
  builtReleases(newRoot: string): string[];
  modulesProblem(src: string, dst: string, sys?: { platform: string; arch: string }): string | undefined;
  shareModules(src: string, dst: string): { files: number; links: number };
  fillCheckout(src: string | undefined, dst: string): { shared: number; problem?: string };
}
const share = (await import(pathToFileURL(fileURLToPath(new URL("../../../../tools/release-share.mjs", import.meta.url))).href)) as Share;

const box = realpathSync(mkdtempSync(join(tmpdir(), "upclass-share-")));
after(() => rmSync(box, { recursive: true, force: true }));
let made = 0;
const room = () => { const d = join(box, `r${++made}`); mkdirSync(d); return d; };
const put = (root: string, path: string, text: string) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const same = (a: string, b: string, path: string) => statSync(join(a, path), { bigint: true }).ino === statSync(join(b, path), { bigint: true }).ino;
const linkDir = (target: string, at: string) => { mkdirSync(dirname(at), { recursive: true }); symlinkSync(target, at, "junction"); };

const LINUX = { platform: "linux", arch: "x64" };
const PACKAGES = {
  "": { name: "game" },
  "node_modules/@upclass/client": { resolved: "packages/client", link: true },
  "node_modules/tool": { version: "1.2.3" },
  "node_modules/tool-linux": { version: "1.2.3", optional: true, os: ["linux"], cpu: ["x64"] },
  "node_modules/tool-mac": { version: "1.2.3", optional: true, os: ["darwin"] },
  "node_modules/tool-extra": { version: "9.0.0", optional: true },
  "packages/client": { name: "@upclass/client" },
  "packages/client/node_modules/phaser": { version: "4.2.1" },
};
const lockText = (packages: object) => JSON.stringify({ lockfileVersion: 3, packages });

/** โฟลเดอร์รุ่นที่ติดตั้งแล้ว (installed = false: มีแค่ package-lock) */
function release(root: string, installed = true, packages: Record<string, object> = PACKAGES): string {
  put(root, "package-lock.json", lockText(packages));
  put(root, "packages/client/package.json", "{}");
  if (!installed) return root;
  const got = Object.fromEntries(Object.entries(packages).filter(([k]) => k && !/mac|extra/.test(k)));
  put(root, "node_modules/.package-lock.json", lockText(got));
  for (const [key, p] of Object.entries(got) as [string, { version?: string }][]) {
    if (!p.version) continue;
    put(root, `${key}/package.json`, JSON.stringify({ version: p.version }));
    put(root, `${key}/lib/index.js`, `// ${key}`);
  }
  linkDir(join(root, "packages/client"), join(root, "node_modules/@upclass/client"));
  put(root, "node_modules/.vite/deps.json", "old");
  put(root, "node_modules/.vite-temp/x.mjs", "old");
  put(root, "node_modules/.cache/x", "old");
  return root;
}

test("เปิดเฉพาะ Linux: Windows ทำแบบเดิม · ปิดและเปิดเองได้", () => {
  assert.equal(share.sharingOn({}, "linux"), true);
  assert.equal(share.sharingOn({}, "win32"), false);
  assert.equal(share.sharingOn({ UPCLASS_SHARE_RELEASE: "0" }, "linux"), false);
  assert.equal(share.sharingOn({ UPCLASS_SHARE_RELEASE: "1" }, "win32"), true);
});

test("รุ่นก่อน = โฟลเดอร์ข้างกันที่ build เสร็จ ใหม่สุดก่อน", () => {
  const all = room();
  for (const [name, at] of [["a", 100], ["b", 300], ["c", 200]] as const) {
    put(all, `${name}/packages/client/dist/build-info.json`, "{}");
    utimesSync(join(all, name, "packages/client/dist/build-info.json"), at, at);
  }
  put(all, "half/package.json", "{}");
  assert.deepEqual(share.builtReleases(join(all, "new")), ["b", "c", "a"].map((n) => join(all, n)));
  assert.deepEqual(share.builtReleases(join(all, "b")), ["c", "a"].map((n) => join(all, n)));
  assert.deepEqual(share.builtReleases(join(all, "none/new")), []);
});

test("ใช้ node_modules ร่วมได้เมื่อ package-lock ตรงทุกไบต์และติดตั้งครบเท่านั้น", () => {
  const src = release(room());
  const ok = release(room(), false);
  assert.equal(share.modulesProblem(src, ok, LINUX), undefined);

  const other = release(room(), false);
  writeFileSync(join(other, "package-lock.json"), `${lockText(PACKAGES)}\n`);
  assert.match(share.modulesProblem(src, other, LINUX)!, /ไม่ตรงกัน/);

  const noHidden = release(room());
  rmSync(join(noHidden, "node_modules/.package-lock.json"));
  assert.match(share.modulesProblem(noHidden, ok, LINUX)!, /ไม่ครบ/);

  const lost = release(room());
  rmSync(join(lost, "node_modules/tool"), { recursive: true });
  assert.match(share.modulesProblem(lost, ok, LINUX)!, /node_modules\/tool\)/);

  const oldVersion = release(room());
  put(oldVersion, "packages/client/node_modules/phaser/package.json", JSON.stringify({ version: "4.0.0" }));
  assert.match(share.modulesProblem(oldVersion, ok, LINUX)!, /phaser/);

  // ของเสริมของระบบนี้หายไป = ไม่ครบ · ชุดที่ติดตั้งบนระบบอื่นใช้ไม่ได้
  assert.match(share.modulesProblem(src, ok, { platform: "darwin", arch: "arm64" })!, /tool-mac/);
  const broken = release(room());
  writeFileSync(join(broken, "node_modules/.package-lock.json"), "{");
  assert.match(share.modulesProblem(broken, ok, LINUX)!, /อ่านชุดเดิมไม่ได้/);
  assert.ok(share.modulesProblem(room(), ok, LINUX));
});

test("ชุดที่วางแล้ว: ไฟล์เดียวกัน แต่โฟลเดอร์ ลิงก์ @upclass และไฟล์จดเป็นของรุ่นใหม่", () => {
  const src = release(room());
  const dst = release(room(), false);
  put(dst, "node_modules/half/x.js", "ค้างจากรอบที่หยุดกลางทาง");
  const n = share.shareModules(src, dst);
  assert.deepEqual(n, { files: 6, links: 1 });
  for (const f of ["node_modules/tool/lib/index.js", "node_modules/tool-linux/package.json", "packages/client/node_modules/phaser/lib/index.js"]) assert.ok(same(src, dst, f), f);
  assert.equal(realpathSync(join(dst, "node_modules/@upclass/client")), join(dst, "packages/client"));
  for (const d of [".vite", ".vite-temp", ".cache", "half"]) assert.ok(!existsSync(join(dst, "node_modules", d)), d);
  assert.ok(!same(src, dst, "node_modules/.package-lock.json"));
  assert.ok(statSync(join(dst, "node_modules/.package-lock.json")).mtimeMs >= statSync(join(dst, "package-lock.json")).mtimeMs, "รอบหน้านับว่าติดตั้งแล้ว");
  assert.equal(share.modulesProblem(dst, src, LINUX), undefined);

  // เขียน cache ไฟล์จด หรือลบทั้งชุดในรุ่นใหม่ ไม่แตะรุ่นเดิม
  put(dst, "node_modules/.vite/deps.json", "new");
  writeFileSync(join(dst, "node_modules/.package-lock.json"), "new");
  rmSync(join(dst, "node_modules"), { recursive: true });
  assert.equal(read(src, "node_modules/.vite/deps.json"), "old");
  assert.equal(share.modulesProblem(src, release(room(), false), LINUX), undefined);
  assert.equal(read(src, "node_modules/tool/lib/index.js"), "// node_modules/tool");
  assert.ok(existsSync(join(src, "packages/client/package.json")));
});

test("ลิงก์ชี้ออกนอกรุ่น = ไม่ใช้ และไม่เหลือชุดครึ่งเดียว", () => {
  const src = release(room());
  linkDir(room(), join(src, "node_modules/zz-outside"));
  const dst = release(room(), false);
  assert.throws(() => share.shareModules(src, dst), /ชี้ออกนอกรุ่น/);
  assert.ok(!existsSync(join(dst, "node_modules")));
  assert.ok(!existsSync(join(dst, "packages/client/node_modules")));
  assert.ok(existsSync(join(src, "node_modules/tool/lib/index.js")));
});

function repo() {
  const root = room();
  const main = join(root, "repo");
  mkdirSync(main);
  const git = (cwd: string, ...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false", "-C", cwd, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git(main, "init", "-q");
  put(main, "packages/client/public/art/keep.png", "ภาพเดิม");
  put(main, "packages/client/public/art/change.png", "ก่อนแก้");
  put(main, "packages/client/public/art/gone.png", "จะถูกลบ");
  put(main, "previews/board.html", "กระดานภาพ");
  put(main, "packages/server/src/index.ts", "รุ่นแรก");
  put(main, "packages/shared/src/same.ts", "โค้ดเดิม");
  git(main, "add", "-A");
  git(main, "commit", "-qm", "one");
  const old = join(root, "old");
  git(main, "worktree", "add", "-q", "--detach", old, "HEAD");
  put(main, "packages/client/public/art/change.png", "หลังแก้");
  put(main, "packages/client/public/art/new.png", "ภาพใหม่");
  put(main, "packages/server/src/index.ts", "รุ่นสอง");
  rmSync(join(main, "packages/client/public/art/gone.png"));
  git(main, "add", "-A");
  git(main, "commit", "-qm", "two");
  const next = join(root, "new");
  git(main, "worktree", "add", "-q", "--no-checkout", "--detach", next, "HEAD");
  const clean = (cwd: string) => git(cwd, "-c", "core.trustctime=false", "status", "--porcelain");
  return { main, old, next, git, clean };
}
const ART = "packages/client/public/art";

test("ภาพที่ไม่เปลี่ยนใช้ไฟล์เดิม · ภาพที่แก้ ภาพใหม่ และโค้ดเป็นไฟล์ของรุ่นใหม่ · รุ่นเดิมไม่เปลี่ยน", () => {
  const { old, next, git, clean } = repo();
  assert.deepEqual(share.fillCheckout(old, next), { shared: 2, problem: undefined });
  assert.ok(same(old, next, `${ART}/keep.png`) && same(old, next, "previews/board.html"));
  assert.ok(!same(old, next, "packages/shared/src/same.ts"), "โค้ดไม่ใช้ร่วมกันแม้ไบต์เดียวกัน");
  assert.equal(read(next, `${ART}/change.png`), "หลังแก้");
  assert.equal(read(next, `${ART}/new.png`), "ภาพใหม่");
  assert.equal(read(next, "packages/server/src/index.ts"), "รุ่นสอง");
  assert.ok(!existsSync(join(next, `${ART}/gone.png`)));
  assert.equal(clean(next), "");

  // รุ่นเดิมครบเหมือนเดิม แม้รุ่นใหม่ย้ายไปรุ่นอื่นแล้วกลับ (git เปลี่ยนไฟล์ด้วยการสร้างใหม่)
  const intact = () => {
    assert.equal(read(old, `${ART}/change.png`), "ก่อนแก้");
    assert.equal(read(old, `${ART}/gone.png`), "จะถูกลบ");
    assert.equal(read(old, "packages/server/src/index.ts"), "รุ่นแรก");
    assert.equal(clean(old), "");
  };
  intact();
  put(next, `${ART}/extra.txt`, "x");
  git(next, "checkout", "-q", "-f", "--detach", "HEAD~1");
  assert.equal(read(next, `${ART}/change.png`), "ก่อนแก้");
  git(next, "checkout", "-q", "-f", "--detach", "-");
  rmSync(next, { recursive: true });
  intact();
  assert.equal(read(old, `${ART}/keep.png`), "ภาพเดิม");
});

test("รุ่นก่อนมีไฟล์แก้ค้าง คนละคลัง หรือไม่มี = git เขียนทุกไฟล์แบบเดิม และได้ของถูกต้อง", () => {
  const dirty = repo();
  writeFileSync(join(dirty.old, `${ART}/keep.png`), "แก้ด้วยมือ!");
  const other = repo();
  const none = repo();
  const lost = repo();
  rmSync(join(lost.old, `${ART}/keep.png`));
  for (const [r, src, problem] of [[dirty, dirty.old, /แก้ค้าง/], [other, none.old, /คนละคลัง/], [none, undefined, /ไม่มีรุ่นก่อน/], [lost, lost.old, /แก้ค้าง/]] as const) {
    const got = share.fillCheckout(src, r.next);
    assert.equal(got.shared, 0);
    assert.match(got.problem!, problem);
    assert.equal(read(r.next, `${ART}/keep.png`), "ภาพเดิม");
    assert.equal(read(r.next, `${ART}/change.png`), "หลังแก้");
    assert.equal(r.clean(r.next), "");
  }
  assert.equal(read(dirty.old, `${ART}/keep.png`), "แก้ด้วยมือ!");
});

test("ภาพชื่อไทยและมีช่องว่างใช้ร่วมกันได้", () => {
  const { main, git, clean } = repo();
  put(main, "art/ภาพ ตัวอย่าง.png", "ไทย");
  git(main, "add", "-A");
  git(main, "commit", "-qm", "three");
  const [a, b] = [join(dirname(main), "a"), join(dirname(main), "b")];
  git(main, "worktree", "add", "-q", "--detach", a, "HEAD");
  git(main, "worktree", "add", "-q", "--no-checkout", "--detach", b, "HEAD");
  assert.equal(share.fillCheckout(a, b).problem, undefined);
  assert.ok(same(a, b, "art/ภาพ ตัวอย่าง.png"));
  assert.equal(clean(b), "");
});
