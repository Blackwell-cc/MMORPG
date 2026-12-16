import { defineConfig } from "vite";
import { characterPicker } from "./playtest/plugin.ts";

export default defineConfig({
  plugins: [characterPicker()],
  server: { port: 5173, strictPort: true },
  // Phaser ทั้งก้อนใหญ่ราว 1.5 MB เป็นเรื่องปกติ ค่อยแบ่งไฟล์เมื่อเกมโตขึ้น
  build: { chunkSizeWarningLimit: 2000 },
});
