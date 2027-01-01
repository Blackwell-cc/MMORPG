// (G17.72) ชื่อหน้าที่ผู้เล่นเห็นในช่องที่อยู่: เกมจริงใช้ชื่อสั้น (เซิร์ฟเวอร์แปลงเป็นไฟล์เอง: server/src/beta/http.ts PAGE_NAMES)
// ตอนพัฒนา Vite เสิร์ฟตามชื่อไฟล์ จึงใช้ชื่อไฟล์ตรง ๆ · ชื่อไฟล์เดิมยังเปิดได้ทั้งสองแบบ
export interface PageNames { signIn: string; characters: string }
export const pageNames = (live: boolean): PageNames =>
  live ? { signIn: "/login", characters: "/characters" } : { signIn: "/account.html", characters: "/characters.html" };
export const PAGES: PageNames = pageNames(import.meta.env?.PROD === true);
