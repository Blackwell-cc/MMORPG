import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { characterPicker } from "./playtest/plugin.ts";
import { gameFileList, PREFETCH_META, type ChunkInfo } from "./src/logic/game-prefetch.ts";

// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเลือกตัวละครได้รายชื่อไฟล์ของหน้าเกม (ชื่อมีรหัสของ build นี้) ใน <meta> ไว้โหลดล่วงหน้าแบบลำดับต่ำ
const gameFiles: Plugin = {
  name: "upclass-game-files",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler(_html, ctx) {
      if (!ctx.bundle || !ctx.filename.replace(/\\/g, "/").endsWith("/characters.html")) return;
      const chunks: ChunkInfo[] = Object.values(ctx.bundle).flatMap((f) => f.type !== "chunk" ? [] : [{
        fileName: f.fileName, isEntry: f.isEntry, facadeModuleId: f.facadeModuleId, imports: f.imports, dynamicImports: f.dynamicImports,
        css: [...((f as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss ?? [])],
      }]);
      const files = gameFileList(chunks);
      return files.length ? [{ tag: "meta", attrs: { name: PREFETCH_META, content: files.join(" ") }, injectTo: "head" }] : undefined;
    },
  },
};

/**
 * (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) รหัสเนื้อหาของแต่ละโฟลเดอร์ใน public/art (ชื่อและเนื้อหาทุกไฟล์ข้างใน)
 * ภาพเปลี่ยนแม้ไฟล์เดียว = รหัสใหม่ · หน้าเกมใช้เป็น ?v= ของไฟล์ภาพแมพ (src/art/world/art-version.ts)
 * วัด 25 ธ.ค.: 46 โฟลเดอร์ 347 MB ราว 2.6 วินาที (ลำดับต่ำ) · รายชื่อในหน้าเกมราว 1.3 kB
 */
export function artFolderVersions(artDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(artDir)) return out;
  const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  for (const d of readdirSync(artDir, { withFileTypes: true }).sort(byName)) {
    if (!d.isDirectory()) continue;
    const h = createHash("sha256");
    const walk = (dir: string, rel: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true }).sort(byName)) {
        const p = join(dir, e.name);
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) walk(p, r);
        else if (e.isFile()) {
          const bytes = readFileSync(p);
          h.update(`${r}\0${bytes.length}\0`);
          h.update(bytes);
        }
      }
    };
    walk(join(artDir, d.name), "");
    out[d.name] = h.digest("hex").slice(0, 12);
  }
  return out;
}

/** (G9.88 ต่อ 2) ไฟล์รหัสของโฟลเดอร์ภาพใน dist · เซิร์ฟเวอร์อ่าน (packages/server/src/beta/http.ts ART_VERSIONS_FILE) */
export const ART_VERSIONS_FILE = "art-versions.json";

/** (G9.88 ต่อ 2) ตอน build: ใส่รหัสในหน้าเกม (__UPCLASS_ART_V__) และเขียน dist/art-versions.json · vite dev ไม่มีรหัส (ที่อยู่เดิม) */
export function artVersions(artDir = fileURLToPath(new URL("./public/art", import.meta.url))): Plugin {
  let versions: Record<string, string> = {};
  return {
    name: "upclass-art-versions",
    apply: "build",
    config() {
      versions = artFolderVersions(artDir);
      return { define: { __UPCLASS_ART_V__: JSON.stringify(versions) } };
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: ART_VERSIONS_FILE, source: JSON.stringify(versions) });
    },
  };
}

export default defineConfig({
  plugins: [characterPicker(), gameFiles, artVersions()],
  define: {
    "process.env.UPCLASS_SHADOWVEIL_PAVILION": JSON.stringify(process.env.UPCLASS_SHADOWVEIL_PAVILION === "1" ? "1" : "0"),
    "process.env.UPCLASS_EMBERCLIFF_FLATS": JSON.stringify(process.env.UPCLASS_EMBERCLIFF_FLATS === "1" ? "1" : "0"),
    "process.env.UPCLASS_FROSTGLASS_BASIN": JSON.stringify(process.env.UPCLASS_FROSTGLASS_BASIN === "1" ? "1" : "0"),
    "process.env.UPCLASS_SPIRIT_WRECK": JSON.stringify(process.env.UPCLASS_SPIRIT_WRECK === "1" ? "1" : "0"),
    "process.env.UPCLASS_IRONWHORL_QUARRY": JSON.stringify(process.env.UPCLASS_IRONWHORL_QUARRY === "1" ? "1" : "0"),
    "process.env.UPCLASS_THUNDER_PLATEAU": JSON.stringify(process.env.UPCLASS_THUNDER_PLATEAU === "1" ? "1" : "0"),
    "process.env.UPCLASS_MOON_MIRROR": JSON.stringify(process.env.UPCLASS_MOON_MIRROR === "1" ? "1" : "0"),
    "process.env.UPCLASS_WIND_RISE": JSON.stringify(process.env.UPCLASS_WIND_RISE === "1" ? "1" : "0"),
    "process.env.UPCLASS_POLLEN_BELLS": JSON.stringify(process.env.UPCLASS_POLLEN_BELLS === "1" ? "1" : "0"),
    "process.env.UPCLASS_WILDWOOD": JSON.stringify(process.env.UPCLASS_WILDWOOD === "1" ? "1" : "0"),
    "process.env.UPCLASS_SUN_RUINS": JSON.stringify(process.env.UPCLASS_SUN_RUINS === "1" ? "1" : "0"),
    "process.env.UPCLASS_PLUM_RIDGE": JSON.stringify(process.env.UPCLASS_PLUM_RIDGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_BELL_PINES": JSON.stringify(process.env.UPCLASS_BELL_PINES === "1" ? "1" : "0"),
    "process.env.UPCLASS_CRYSTAL_CAVERN": JSON.stringify(process.env.UPCLASS_CRYSTAL_CAVERN === "1" ? "1" : "0"),
    "process.env.UPCLASS_WEST_FIELDS": JSON.stringify(process.env.UPCLASS_WEST_FIELDS === "1" ? "1" : "0"),
    "process.env.UPCLASS_CARAVAN_CAMP": JSON.stringify(process.env.UPCLASS_CARAVAN_CAMP === "1" ? "1" : "0"),
    "process.env.UPCLASS_WINDMILL": JSON.stringify(process.env.UPCLASS_WINDMILL === "1" ? "1" : "0"),
    "process.env.UPCLASS_AMBER_BRIDGE": JSON.stringify(process.env.UPCLASS_AMBER_BRIDGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_HOLLOWWOOD": JSON.stringify(process.env.UPCLASS_HOLLOWWOOD === "1" ? "1" : "0") },
  server: { port: 5173, strictPort: true },
  // Phaser ทั้งก้อนใหญ่ราว 1.5 MB เป็นเรื่องปกติ ค่อยแบ่งไฟล์เมื่อเกมโตขึ้น
  // (G18.29 ทีม H) หน้าเลือก Warrior Mage Archer (ทดลอง) อยู่ในไฟล์ build ด้วย · แสดงเมื่อเซิร์ฟเวอร์เปิด UPCLASS_TRIAL_CLASSES
  build: { chunkSizeWarningLimit: 2000, rollupOptions: {
    input: { account: fileURLToPath(new URL("./account.html", import.meta.url)), main: fileURLToPath(new URL("./index.html", import.meta.url)), characters: fileURLToPath(new URL("./characters.html", import.meta.url)) },
    treeshake: { moduleSideEffects: (id) => !/\.generated\.ts$/.test(id) } } },
});
