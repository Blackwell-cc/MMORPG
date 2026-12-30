// (G17.61) ใครฟังพอร์ตนี้อยู่: ถามด้วยวิธีของระบบที่รัน
import * as linux from "./beta-linux.mjs";
import * as win from "./beta-win.mjs";

export const portOwner = process.platform === "win32" ? win.portOwner : linux.portOwner;
