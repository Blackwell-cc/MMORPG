// คุกกี้บัญชี: ระบบบัญชี (setup.ts) และตัวกั้นไฟล์เกม (beta/file-gate.ts · G17.49) อ่านด้วยกติกาเดียวกัน
import type {IncomingMessage} from "node:http";
export const cookieName="upclass_account";
export function accountCookie(req:IncomingMessage){const m=(req.headers.cookie??"").match(/(?:^|;\s*)upclass_account=([A-Za-z0-9_-]{43})(?:;|$)/);return m?.[1]}
