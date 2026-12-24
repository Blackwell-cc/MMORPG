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

export default defineConfig({
  plugins: [characterPicker(), gameFiles],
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
