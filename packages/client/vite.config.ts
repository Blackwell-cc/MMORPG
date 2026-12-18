import { defineConfig } from "vite";
import { characterPicker } from "./playtest/plugin.ts";

export default defineConfig({
  plugins: [characterPicker()],
  define: {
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
  build: { chunkSizeWarningLimit: 2000, rollupOptions: { treeshake: { moduleSideEffects: (id) => !/\.generated\.ts$/.test(id) } } },
});
