import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 5173, strictPort: true },
  // Phaser ทั้งก้อนใหญ่ราว 1.5 MB เป็นเรื่องปกติ ค่อยแบ่งไฟล์เมื่อเกมโตขึ้น
  build: { chunkSizeWarningLimit: 2000 },
});
