// (G18.70 แชมป์ ทีม H 25 ธ.ค. 2026) เตรียมโค้ดเซิร์ฟเวอร์รุ่นเก่าไว้วัดโหลดเทียบ (compare.mts build=old --old-root <โฟลเดอร์>) โดยไม่ติดตั้งอะไรใหม่
// อ่านไฟล์ของ commit นั้นจาก git (packages/shared packages/server package.json tsconfig.base.json ราว 7 MB) ลง build/load-old-<commit>
// ในโฟลเดอร์นี้ (build/ อยู่ใน .gitignore) แล้วทับด้วยเครื่องมือวัดของโค้ดนี้: tools/load/*.mts และ packages/server/src/beta/instrument.ts
// (ตัวจับเวลาเท่านั้น ไม่แตะเกม) สองรุ่นจึงวัดด้วยตัววัดเดียวกัน · BUILD.json บอก commit ไฟล์ที่ทับ และจำนวนบรรทัดที่ instrument.ts ต่างจากรุ่นเก่า
// node_modules/@upclass/{shared,server} ในโฟลเดอร์นั้นเป็น junction ไปที่ packages ของรุ่นเก่า · แพ็กเกจอื่น (colyseus ฯลฯ)
// Node หาเจอที่ node_modules ของโฟลเดอร์นี้ตามปกติ (ไล่ขึ้นไปทีละชั้น)
//   node --import tsx tools/load/old-build.mts --commit b137f3e4            → พิมพ์โฟลเดอร์ (ส่งให้ compare.mts --old-root)
//   node --import tsx tools/load/old-build.mts --commit b137f3e4 --remove   → ลบ (ถอด junction ก่อน)
import { execFileSync, spawn } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};

/** ไฟล์ของรุ่นเก่าที่เซิร์ฟเวอร์ต้องใช้ */
export const OLD_PATHS = ["packages/shared", "packages/server", "package.json", "tsconfig.base.json"] as const;
/** เครื่องมือวัดของโค้ดนี้ที่ทับลงไป (ไม่ใช่โค้ดเกม) */
export const OVERLAYS = ["packages/server/src/beta/instrument.ts"] as const;
const LINKS = { shared: "packages/shared", server: "packages/server" } as const;

const git = (a: string[]): string => execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 64 * 2 ** 20 });

/** โฟลเดอร์ของ commit นี้ ต้องอยู่ใต้ build/ ของโฟลเดอร์นี้เท่านั้น */
export function buildDir(commit: string, dir = opt("dir", "")): string {
  const out = path.resolve(dir || path.join(root, "build", `load-old-${commit}`));
  const base = path.resolve(root, "build") + path.sep;
  if (!out.startsWith(base)) throw new Error(`--dir ต้องอยู่ใต้ ${base}: ${out}`);
  return out;
}

/** ไฟล์ทั้งหมดของ commit ในทางที่ระบุ ผ่าน git cat-file --batch ตัวเดียว */
async function extract(commit: string, files: readonly string[], dir: string): Promise<void> {
  const child = spawn("git", ["cat-file", "--batch"], { cwd: root, stdio: ["pipe", "pipe", "inherit"] });
  const chunks: Buffer[] = [];
  child.stdout.on("data", (d: Buffer) => chunks.push(d));
  const done = new Promise<void>((resolve, reject) => child.once("exit", (code) => (code === 0 ? resolve() : reject(new Error(`git cat-file จบด้วย ${code}`)))));
  child.stdin.end(files.map((f) => `${commit}:${f}\n`).join(""));
  await done;
  const all = Buffer.concat(chunks);
  let at = 0;
  for (const f of files) {
    const nl = all.indexOf(0x0a, at);
    const head = all.subarray(at, nl).toString("utf8");
    const m = /^[0-9a-f]+ blob (\d+)$/.exec(head);
    if (!m) throw new Error(`อ่าน ${f} ไม่ได้: ${head}`);
    const size = Number(m[1]);
    const body = all.subarray(nl + 1, nl + 1 + size);
    at = nl + 1 + size + 1;
    const out = path.join(dir, f);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, body);
  }
}

/** ถอด junction ของ node_modules/@upclass ก่อน (ไม่ไล่ลบตามที่มันชี้) แล้วลบทั้งโฟลเดอร์ */
export function removeBuild(dir: string): void {
  const scope = path.join(dir, "node_modules", "@upclass");
  if (existsSync(scope)) {
    for (const name of readdirSync(scope)) {
      const p = path.join(scope, name);
      if (!lstatSync(p).isSymbolicLink()) continue;
      try {
        unlinkSync(p);
      } catch {
        rmdirSync(p);
      }
    }
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

async function main(): Promise<void> {
  const want = opt("commit", "");
  if (!/^[0-9a-f]{7,40}$/.test(want)) throw new Error("ต้องบอก --commit <รหัส commit>");
  const commit = git(["rev-parse", "--short=8", `${want}^{commit}`]).trim();
  const dir = buildDir(commit);
  if (args.includes("--remove")) {
    removeBuild(dir);
    console.log(JSON.stringify({ ev: "old-build-removed", dir }));
    return;
  }
  if (existsSync(dir)) removeBuild(dir);
  const files = git(["ls-tree", "-r", "--name-only", commit, "--", ...OLD_PATHS]).split("\n").filter(Boolean);
  if (!files.some((f) => f.startsWith("packages/server/src/"))) throw new Error(`${commit} ไม่มี packages/server/src`);
  await extract(commit, files, dir);
  const overlays: { file: string; diffLines: number }[] = [];
  for (const f of OVERLAYS) {
    const diff = git(["diff", "--numstat", commit, "--", f]).trim().split(/\s+/);
    copyFileSync(path.join(root, f), path.join(dir, f));
    overlays.push({ file: f, diffLines: Number(diff[0] ?? 0) + Number(diff[1] ?? 0) });
  }
  mkdirSync(path.join(dir, "tools", "load"), { recursive: true });
  const tools = readdirSync(path.join(root, "tools", "load")).filter((f) => f.endsWith(".mts"));
  for (const f of tools) copyFileSync(path.join(root, "tools", "load", f), path.join(dir, "tools", "load", f));
  const scope = path.join(dir, "node_modules", "@upclass");
  mkdirSync(scope, { recursive: true });
  for (const [name, rel] of Object.entries(LINKS)) symlinkSync(path.join(dir, rel), path.join(scope, name), "junction");
  const head = git(["rev-parse", "--short=8", "HEAD"]).trim();
  writeFileSync(
    path.join(dir, "BUILD.json"),
    `${JSON.stringify({ commit, made: new Date().toISOString(), files: files.length, paths: OLD_PATHS, overlays, tools: tools.map((f) => `tools/load/${f}`), toolsFrom: head }, null, 1)}\n`,
  );
  console.log(JSON.stringify({ ev: "old-build", commit, dir, files: files.length, overlays, toolsFrom: head }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(String((e as Error)?.stack ?? e));
    process.exit(1);
  });
}
