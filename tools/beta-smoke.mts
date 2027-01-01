// (G17.7 G17.9 แชมป์ ทีม F 16 ธ.ค. 2026) ตรวจเซิร์ฟเวอร์เบต้าที่เปิดอยู่ภายใน 10 วินาที (ไม่ต้องเปิดเบราว์เซอร์)
//   npm run beta:smoke -- --url http://127.0.0.1:8080 --invite UPC-XXXX-XXXX
// ตรวจ: /health ตอบ · หน้าเกมและไฟล์ที่หน้าเกมเรียกโหลดได้ · /beta บอกว่าต้องใช้รหัส
//       เข้าห้องไม่มีรหัส/รหัสผิด = ถูกปฏิเสธพร้อมเหตุภาษาไทย · รหัสถูก (ถ้าใส่ --invite) = เข้าได้แล้วออก
// ตัวละครทดสอบชื่อ "ตรวจระบบ" ถูกสร้างในเซฟของเซิร์ฟเวอร์นั้น (ถ้าใส่ --invite) · ใช้ --no-join เพื่อไม่เข้าห้อง
import { Client } from "@colyseus/sdk";
import { ROOM_FIELD, readJoinRedirect } from "@upclass/shared";
import { INVITE_REJECT_CODE } from "@upclass/shared/beta.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1] : fallback;
};
const base = (opt("url", "http://127.0.0.1:8080") ?? "").replace(/\/+$/, "");
const invite = opt("invite");
let failed = 0;
const ok = (what: string, pass: boolean, detail = "") => {
  if (!pass) failed++;
  console.log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} · ${what}${detail ? ` · ${detail}` : ""}`);
};

try {
  const h = (await (await fetch(`${base}/health`, { signal: AbortSignal.timeout(5000) })).json()) as Record<string, unknown>;
  ok("/health", h.ok === true, `รุ่น ${h.version} · โหมด ${h.mode} · เปิดมา ${h.uptimeSec} วิ · ห้อง ${h.rooms} · ผู้เล่น ${h.players} · ใช้รหัสเชิญ ${h.inviteRequired}`);
} catch (err) {
  ok("/health", false, `ติดต่อ ${base} ไม่ได้ (${(err as Error).message})`);
  process.exit(1);
}

const page = await fetch(`${base}/`);
const html = await page.text();
// (G17.49) รุ่นที่ให้เข้าสู่ระบบก่อน: หน้าแรกพาไปหน้าเข้าสู่ระบบ ไฟล์ของหน้านั้นโหลดได้ และไฟล์เกมตอบ 401
const locked = ["/login", "/account.html"].includes(new URL(page.url).pathname);
if (locked) {
  ok("หน้าแรกพาไปหน้าเข้าสู่ระบบ", page.status === 200 && html.includes('id="username"'), `${page.status} ${page.headers.get("content-type")}`);
  const r = await fetch(base + "/art-versions.json");
  await r.arrayBuffer();
  ok("ไฟล์เกมต้องเข้าสู่ระบบก่อน", r.status === 401, String(r.status));
} else ok("หน้าเกม /", page.status === 200 && html.includes('id="game"'), `${page.status} ${page.headers.get("content-type")}`);
for (const ref of [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]!)) {
  const r = await fetch(base + ref);
  await r.arrayBuffer();
  ok(`ไฟล์ ${ref}`, r.status === 200, `${r.headers.get("content-type")} · แคช ${r.headers.get("cache-control")}`);
}
const info = (await (await fetch(`${base}/beta`)).json()) as { inviteRequired?: boolean };
ok("/beta", typeof info.inviteRequired === "boolean", JSON.stringify(info));

if (!args.includes("--no-join")) {
  const client = new Client(base);
  const key = "beta-smoke-check-key-000000000000";
  if (info.inviteRequired) {
    for (const code of [undefined, "WRONG-CODE-0"]) {
      try {
        const room = await client.joinOrCreate(ROOM_FIELD, { playerKey: key, name: "ตรวจระบบ", inviteCode: code });
        await room.leave();
        ok(`เข้าห้องด้วย${code ? "รหัสผิด" : "การไม่ใส่รหัส"}ต้องถูกปฏิเสธ`, false, "กลับเข้าได้");
      } catch (err) {
        const e = err as { code?: number; message?: string };
        ok(`เข้าห้องด้วย${code ? "รหัสผิด" : "การไม่ใส่รหัส"}ถูกปฏิเสธ`, e.code === INVITE_REJECT_CODE, `${e.code}: ${e.message}`);
      }
    }
  }
  if (invite || !info.inviteRequired) {
    try {
      let roomName = ROOM_FIELD;
      let room;
      for (let i = 0; i < 3 && !room; i++) {
        try {
          room = await client.joinOrCreate(roomName, { playerKey: key, name: "ตรวจระบบ", inviteCode: invite });
        } catch (err) {
          const redirect = readJoinRedirect(err);
          if (!redirect) throw err;
          roomName = redirect.roomName;
        }
      }
      room!.onMessage("*", () => {});
      ok("เข้าห้องด้วยรหัสถูก", true, `ห้อง ${roomName} ${room!.roomId}`);
      await room!.leave();
    } catch (err) {
      const e = err as { code?: number; message?: string };
      ok("เข้าห้องด้วยรหัสถูก", false, `${e.code}: ${e.message}`);
    }
  }
}
console.log(failed === 0 ? "ทุกข้อผ่าน" : `ไม่ผ่าน ${failed} ข้อ`);
process.exit(failed === 0 ? 0 : 1);
