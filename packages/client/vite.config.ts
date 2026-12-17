import { defineConfig } from "vite";
import { characterPicker } from "./playtest/plugin.ts";

export default defineConfig({
  plugins: [characterPicker()],
  define: { "process.env.UPCLASS_HOLLOWWOOD": JSON.stringify(process.env.UPCLASS_HOLLOWWOOD === "1" ? "1" : "0") },
  server: { port: 5173, strictPort: true },
  // Phaser ทั้งก้อนใหญ่ราว 1.5 MB เป็นเรื่องปกติ ค่อยแบ่งไฟล์เมื่อเกมโตขึ้น
  build: { chunkSizeWarningLimit: 2000 },
});
