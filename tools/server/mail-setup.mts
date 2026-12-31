// (G1.42 แชมป์ 31 ธ.ค. 2026) ตั้งผู้ส่งอีเมลของเกม · เจ้าของรันเองบนเครื่องเช่า และพิมพ์รหัสเอง (ไม่ขึ้นจอ ไม่ลง log)
//   node --import tsx tools/server/mail-setup.mts [--file /srv/upclass/mail.json] [--host smtp.gmail.com]
// Gmail: ใช้ "รหัสผ่านสำหรับแอป" 16 ตัว ไม่ใช่รหัสผ่านของ Gmail · เปลี่ยนไปใช้ผู้ให้บริการอื่นทีหลัง = รันใหม่ด้วย --host --user
// ส่งเมลทดสอบก่อนบันทึก: ส่งไม่ผ่าน = ไฟล์เดิมไม่ถูกแตะ · เกมอ่านไฟล์ใหม่เองใน 5 วินาที ไม่ต้องปิดเกม
import { chmodSync, chownSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { cleanEmail, readMailSettings, sendSmtp } from "../../packages/server/src/auth/mailer.ts";

const { values } = parseArgs({ options: { file: { type: "string", default: "/srv/upclass/mail.json" }, host: { type: "string", default: "smtp.gmail.com" }, user: { type: "string" }, cap: { type: "string", default: "400" } } });
if (!process.stdin.isTTY) {
  console.error("ต้องรันในหน้าต่างที่พิมพ์ได้ (ssh -t)");
  process.exit(1);
}

async function ask(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/** พิมพ์หรือวางรหัสโดยไม่ขึ้นจอ */
function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  return new Promise((resolve) => {
    let text = "";
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const c of chunk) {
        if (c === "\u0003") process.exit(130);
        if (c === "\r" || c === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          process.stdout.write("\n");
          resolve(text);
          return;
        }
        text = c === "\u007f" || c === "\b" ? text.slice(0, -1) : text + c;
      }
    };
    stdin.on("data", onData);
  });
}

const gmail = values.host === "smtp.gmail.com";
const from = cleanEmail(await ask("อีเมลผู้ส่ง: "));
if (!from) {
  console.error("อีเมลไม่ถูกต้อง");
  process.exit(1);
}
const typed = await askHidden(gmail ? "รหัสผ่านสำหรับแอป 16 ตัว (พิมพ์แล้วไม่ขึ้นจอ): " : "รหัส SMTP (พิมพ์แล้วไม่ขึ้นจอ): ");
const pass = gmail ? typed.replace(/\s/g, "") : typed.trim();
if (gmail && !/^[a-z]{16}$/.test(pass)) {
  console.error("รหัสผ่านสำหรับแอปของ Gmail เป็นตัวอักษรอังกฤษเล็ก 16 ตัว · ไม่ใช่รหัสผ่าน Gmail ปกติ");
  process.exit(1);
}
const text = JSON.stringify({ host: values.host, port: 465, user: values.user ?? from, pass, from, dailyCap: Number(values.cap) }, null, 1);
const settings = readMailSettings(text);
if (!settings) {
  console.error("ค่าไม่ครบ ลองใหม่");
  process.exit(1);
}
const to = cleanEmail((await ask(`ส่งเมลทดสอบไปที่ (Enter = ${from}): `)) || from);
if (!to) {
  console.error("อีเมลทดสอบไม่ถูกต้อง");
  process.exit(1);
}
try {
  await sendSmtp(settings, { to, subject: "ทดสอบระบบส่งเมลของเกม", text: "ถ้าอ่านข้อความนี้ได้ ระบบส่งเมลพร้อมใช้แล้ว\n\nUPCLASS Online\n" });
} catch (e) {
  const reason = (e as Error).message;
  console.error(`ส่งไม่ผ่าน: ${reason}${/sign-in/.test(reason) ? " (อีเมลหรือรหัสผ่านสำหรับแอปไม่ถูกต้อง)" : ""} · ยังไม่ได้บันทึก`);
  process.exit(1);
}
writeFileSync(values.file + ".new", text, { mode: 0o600 });
chmodSync(values.file + ".new", 0o600);
// รันเป็น root = ยกไฟล์ให้เจ้าของโฟลเดอร์ (ผู้ใช้ที่เปิดเกม) ไม่อย่างนั้นเกมอ่านไม่ได้
if (process.getuid?.() === 0) {
  const home = statSync(dirname(values.file));
  chownSync(values.file + ".new", home.uid, home.gid);
}
renameSync(values.file + ".new", values.file);
console.log("ส่งเมลทดสอบแล้วและบันทึกแล้ว เปิดกล่องเมลดูได้เลย (ถ้าไม่เจอให้ดูถังขยะหรือสแปม)");
process.exit(0);
