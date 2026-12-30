// (G17.65 แชมป์ 31 ธ.ค. 2026) สร้างรุ่นใหม่โดยเขียนดิสก์ให้น้อยที่สุด ใช้กับ beta-update build บนเครื่องเช่า (Linux)
// รุ่นหนึ่งเขียนไฟล์จาก git ราว 5.2 GB (เกือบทั้งหมดเป็นภาพ) และ node_modules อีกชุด ลงดิสก์เดียวกับเซฟของเกมที่เปิดอยู่
// ไฟล์ที่เหมือนกับรุ่นก่อนทุกไบต์จึงใช้ไฟล์เดิมด้วยชื่อที่สอง (hard link) · โฟลเดอร์เป็นของรุ่นใหม่จริงทุกชั้น
// ไม่แตะรุ่นเดิม: git และ npm ลบชื่อเดิมก่อนสร้างไฟล์ใหม่เสมอ ไม่เขียนทับในไฟล์ · ห้ามแก้ภาพหรือ node_modules ในโฟลเดอร์รุ่นด้วยมือ
// ไม่ตรงหรือไม่แน่ใจ = คืนเหตุผล ให้ผู้เรียกทำแบบเดิม (npm ci / checkout ทั้งหมด)
import { copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";

const HIDDEN = "node_modules/.package-lock.json";
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const why = (err) => (err instanceof Error ? err.message : String(err));
const inside = (root, path) => path === root || path.startsWith(root + sep);

/** เปิดใช้เมื่อเป็น Linux · UPCLASS_SHARE_RELEASE=0 ปิด (แบบเดิมทุกขั้น) · =1 เปิดบนระบบอื่นเพื่อลอง */
export const sharingOn = (env = process.env, platform = process.platform) =>
  env.UPCLASS_SHARE_RELEASE === "0" ? false : env.UPCLASS_SHARE_RELEASE === "1" || platform === "linux";

/** โฟลเดอร์รุ่นที่ build เสร็จแล้ว ข้าง ๆ รุ่นใหม่ เรียงจากใหม่สุด */
export function builtReleases(newRoot) {
  const parent = dirname(newRoot);
  if (!existsSync(parent)) return [];
  const out = [];
  for (const e of readdirSync(parent, { withFileTypes: true })) {
    const dir = join(parent, e.name);
    if (!e.isDirectory() || dir === newRoot) continue;
    try {
      out.push({ dir, at: statSync(join(dir, "packages/client/dist/build-info.json")).mtimeMs });
    } catch {
      // ยัง build ไม่เสร็จ หรือไม่ใช่โฟลเดอร์รุ่น
    }
  }
  return out.sort((a, b) => b.at - a.at).map((r) => r.dir);
}

const allows = (list, value) => !list || ((!list.some((v) => !v.startsWith("!")) || list.includes(value)) && !list.includes(`!${value}`));

/**
 * node_modules ของ src ใช้กับ dst ได้ไหม: package-lock.json ตรงทุกไบต์ และติดตั้งครบ
 * ครบ = npm เขียน node_modules/.package-lock.json (ขั้นสุดท้ายของ npm ci) · ทุกแพ็กเกจที่ต้องมีอยู่ในนั้น และโฟลเดอร์จริงเป็นรุ่นเดียวกัน
 * คืน undefined = ใช้ได้ ไม่งั้นคืนเหตุผล
 */
export function modulesProblem(src, dst, { platform = process.platform, arch = process.arch } = {}) {
  try {
    if (!readFileSync(join(src, "package-lock.json")).equals(readFileSync(join(dst, "package-lock.json")))) return "package-lock.json ไม่ตรงกัน";
    if (!existsSync(join(src, HIDDEN))) return "ติดตั้งไม่ครบ (ไม่มี node_modules/.package-lock.json)";
    const lock = json(join(src, "package-lock.json")).packages ?? {};
    const got = json(join(src, HIDDEN)).packages ?? {};
    for (const [key, p] of Object.entries(lock)) {
      if (!key.includes("node_modules/") || p.link) continue;
      // ของเสริมของระบบอื่นไม่ถูกติดตั้ง · ของเสริมที่ไม่บอกระบบ npm อาจตัดทิ้งเอง
      const wanted = !p.optional || ((p.os || p.cpu) && !p.libc && allows(p.os, platform) && allows(p.cpu, arch));
      if (wanted && got[key]?.version !== p.version) return `ติดตั้งไม่ครบ (${key})`;
    }
    for (const [key, p] of Object.entries(got)) {
      if (p.link) continue;
      const file = join(src, key, "package.json");
      if (!existsSync(file) || (p.version && json(file).version !== p.version)) return `ติดตั้งไม่ครบ (${key})`;
    }
    return undefined;
  } catch (err) {
    return `อ่านชุดเดิมไม่ได้: ${why(err)}`;
  }
}

/** โฟลเดอร์ node_modules ทุกที่ที่ npm ติดตั้ง (โฟลเดอร์หลัก และในแพ็กเกจของเรา) */
function moduleRoots(root) {
  const keys = Object.keys(json(join(root, HIDDEN)).packages ?? {});
  return [...new Set(["node_modules", ...keys.filter((k) => k.includes("node_modules/")).map((k) => k.slice(0, k.indexOf("node_modules") + "node_modules".length))])];
}

/** วาง node_modules ของ src ใน dst ด้วย hard link (เรียกหลัง modulesProblem) · พลาดกลางทาง = ลบส่วนที่วางแล้วโยนต่อ */
export function shareModules(src, dst) {
  const roots = moduleRoots(src);
  const n = { files: 0, links: 0 };
  const srcReal = realpathSync(src);
  const dstReal = realpathSync(dst);
  const walk = (rel, top) => {
    mkdirSync(join(dstReal, rel));
    for (const e of readdirSync(join(srcReal, rel), { withFileTypes: true })) {
      // .vite .vite-temp .cache และไฟล์จดของ npm เป็นของแต่ละรุ่น
      if (top && e.name.startsWith(".") && e.name !== ".bin") continue;
      const r = join(rel, e.name);
      if (e.isSymbolicLink()) {
        // @upclass/* และ .bin: ชี้ที่เดียวกันภายในรุ่นใหม่
        const at = readlinkSync(join(srcReal, r));
        const target = isAbsolute(at) ? resolve(at) : resolve(dirname(join(srcReal, r)), at);
        if (!inside(srcReal, target)) throw new Error(`${r} ชี้ออกนอกรุ่น (${at})`);
        const to = join(dstReal, relative(srcReal, target));
        if (process.platform === "win32") symlinkSync(to, join(dstReal, r), "junction");
        else symlinkSync(relative(dirname(join(dstReal, r)), to), join(dstReal, r));
        n.links += 1;
      } else if (e.isDirectory()) walk(r, false);
      else {
        linkSync(join(srcReal, r), join(dstReal, r));
        n.files += 1;
      }
    }
  };
  const drop = () => { for (const r of roots) rmSync(join(dstReal, r), { recursive: true, force: true }); };
  try {
    drop();
    for (const r of roots) walk(r, true);
    // ลิงก์ของแพ็กเกจเราต้องเข้ารุ่นใหม่จริง
    for (const [key, p] of Object.entries(json(join(dstReal, "package-lock.json")).packages)) {
      if (p.link && realpathSync(join(dstReal, key)) !== realpathSync(join(dstReal, p.resolved))) throw new Error(`${key} ไม่ได้ชี้ไป ${p.resolved} ของรุ่นใหม่`);
    }
    // เขียนท้ายสุดเหมือน npm ci: หยุดกลางทาง = รอบหน้ารู้ว่ายังไม่ครบ · เป็นสำเนา ไม่ใช่ไฟล์ร่วม
    writeFileSync(join(dstReal, HIDDEN), readFileSync(join(srcReal, HIDDEN)));
    return n;
  } catch (err) {
    drop();
    throw err;
  }
}

const MEDIA = /\.(png|webp|jpe?g|gif|avif|mp4|webm|mp3|ogg|wav|m4a|zip|ttf|woff2?)$/i;
/** ไฟล์จาก git ที่ใช้ร่วมกัน: ภาพ เสียง วิดีโอ และทุกไฟล์ในโฟลเดอร์งานภาพ · โค้ดเป็นไฟล์ของรุ่นนั้นเองเสมอ */
export const sharedPath = (path) => MEDIA.test(path) || /^(art|previews|coord)\//.test(path);

// hard link เปลี่ยน ctime ของไฟล์ (ไบต์และ mtime เท่าเดิม): ไม่ให้ git นับเป็นไฟล์แก้แล้วเขียนใหม่
export const GIT_CTIME = ["-c", "core.trustctime=false"];

function git(cwd, ...a) {
  const r = spawnSync("git", ["--no-optional-locks", ...GIT_CTIME, "-C", cwd, ...a], { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true });
  if (r.status !== 0) throw new Error(`git ${a[0]}: ${(r.stderr || r.error?.message || "").trim()}`);
  return r.stdout;
}
const gitPath = (cwd, name) => git(cwd, "rev-parse", "--path-format=absolute", "--git-path", name).trim();
const commonDir = (cwd) => realpathSync(git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir").trim());

/** path → "mode oid" ของรุ่นที่ checkout อยู่ */
function treeOf(cwd) {
  const out = new Map();
  for (const line of git(cwd, "ls-tree", "-r", "-z", "HEAD").split("\0")) {
    const m = /^(\d+) blob (\S+)\t([\s\S]*)$/.exec(line);
    if (m) out.set(m[3], `${m[1]} ${m[2]}`);
  }
  return out;
}

/**
 * เติมไฟล์ใน dst (git worktree add --no-checkout แล้ว) · ภาพที่ git บอกว่าเหมือนรุ่น src = hard link ที่เหลือ git เขียนเอง
 * src ไม่มี ใช้ไม่ได้ หรือพลาดกลางทาง = git เขียนทุกไฟล์แบบเดิม · คืนจำนวนที่ใช้ร่วมกัน และเหตุผลถ้าไม่ได้ใช้
 */
export function fillCheckout(src, dst) {
  let shared = 0;
  let problem = src ? undefined : "ไม่มีรุ่นก่อนให้ใช้";
  const index = gitPath(dst, "index");
  if (src) {
    try {
      if (commonDir(src) !== commonDir(dst)) throw new Error("คนละคลัง git");
      if (git(src, "status", "--porcelain", "--untracked-files=no").trim()) throw new Error("รุ่นก่อนมีไฟล์แก้ค้าง");
      const old = treeOf(src);
      for (const [path, id] of treeOf(dst)) {
        if (!sharedPath(path) || old.get(path) !== id || !id.startsWith("100")) continue;
        const from = join(src, path);
        if (!lstatSync(from).isFile()) continue;
        mkdirSync(dirname(join(dst, path)), { recursive: true });
        linkSync(from, join(dst, path));
        shared += 1;
      }
      // ดัชนีของรุ่นก่อนบอก git ว่าไฟล์เหล่านี้ตรงแล้ว: เขียนเฉพาะที่ต่างหรือยังไม่มี
      copyFileSync(gitPath(src, "index"), index);
    } catch (err) {
      problem = why(err);
      rmSync(index, { force: true });
    }
  }
  try {
    git(dst, "reset", "-q", "--hard", "HEAD");
    const left = git(dst, "status", "--porcelain", "--untracked-files=no").trim();
    if (left) throw new Error(`ไฟล์ไม่ตรงกับรุ่นหลังใช้ร่วมกัน: ${left.split("\n")[0]}`);
  } catch (err) {
    if (problem) throw err;
    problem = why(err);
    rmSync(index, { force: true });
    git(dst, "reset", "-q", "--hard", "HEAD");
  }
  return { shared: problem ? 0 : shared, problem };
}
