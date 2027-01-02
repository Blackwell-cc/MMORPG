// (G15.79 · แชมป์ 2 ม.ค. 2027) build หน้าอังกฤษต่อจากหน้าไทย: dist/en/*.html กับสคริปต์ใน dist/assets/ (ชื่อมีรหัสเนื้อหา ไม่ทับของไทย)
// ไฟล์ที่เหมือนกันทั้งสองภาษา (Phaser ภาพในสคริปต์) ใช้ไฟล์เดียวกัน · ภาพและเสียงใน public/ ไม่คัดลอกซ้ำ
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** ย้ายผล build อังกฤษเข้า dist ของไทย · คืนจำนวนหน้าและสคริปต์ที่เพิ่ม */
export function mergeEnglish(from, dist) {
  const done = { pages: 0, added: 0, same: 0 };
  mkdirSync(join(dist, "en"), { recursive: true });
  for (const name of readdirSync(from).filter((n) => n.endsWith(".html"))) {
    writeFileSync(join(dist, "en", name), readFileSync(join(from, name)));
    done.pages += 1;
  }
  for (const name of readdirSync(join(from, "assets"))) {
    const to = join(dist, "assets", name);
    if (existsSync(to)) {
      if (!readFileSync(to).equals(readFileSync(join(from, "assets", name)))) throw new Error(`ชื่อไฟล์ซ้ำแต่เนื้อหาต่าง: ${name}`);
      done.same += 1;
      continue;
    }
    copyFileSync(join(from, "assets", name), to);
    done.added += 1;
  }
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.env.UPCLASS_ENGLISH !== "1") {
  console.log("หน้าอังกฤษปิดอยู่ (เปิดด้วย UPCLASS_ENGLISH=1)");
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  process.env.UPCLASS_LANG = "en";
  const { build } = await import("vite");
  const out = join(root, "dist-en");
  rmSync(out, { recursive: true, force: true });
  let n;
  try {
    await build({ root, logLevel: "warn", build: { outDir: out, emptyOutDir: true, copyPublicDir: false } });
    n = mergeEnglish(out, join(root, "dist"));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
  console.log(`หน้าอังกฤษ ${n.pages} หน้า · สคริปต์เพิ่ม ${n.added} ไฟล์ · ใช้ร่วมกับหน้าไทย ${n.same} ไฟล์`);
}
