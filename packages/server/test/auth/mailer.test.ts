// (G1.42) ผู้ส่งอีเมล: ตรวจที่อยู่ รูปจดหมาย และบทสนทนา SMTP กับเซิร์ฟเวอร์ปลอมในเครื่อง (ไม่ส่งออกเน็ต)
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { connect, createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cleanEmail, composeMail, FileMailer, readMailSettings, sendSmtp } from "../../src/auth/mailer.ts";

const settings = { host: "smtp.example.test", port: 465, user: "game@example.test", pass: "app password", from: "game@example.test", dailyCap: 400 };

async function fakeSmtp(answer: (line: string) => string | undefined): Promise<{ server: Server; port: number; lines: string[] }> {
  const lines: string[] = [];
  const server = createServer((socket) => {
    let body = false;
    socket.on("error", () => {});
    socket.write("220 ready\r\n");
    let rest = "";
    socket.on("data", (chunk) => {
      rest += String(chunk);
      for (let i = rest.indexOf("\r\n"); i >= 0; i = rest.indexOf("\r\n")) {
        const line = rest.slice(0, i);
        rest = rest.slice(i + 2);
        lines.push(line);
        if (body && line !== ".") continue;
        body = false;
        const reply = answer(line) ?? (line === "DATA" ? "354 go" : line.startsWith("EHLO") ? "250-hello\r\n250-AUTH PLAIN\r\n250 SIZE" : "250 ok");
        if (line === "DATA") body = true;
        socket.write(reply + "\r\n");
      }
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, port: (server.address() as { port: number }).port, lines };
}

test("ที่อยู่อีเมล: รับแบบปกติ ไม่รับช่องว่าง ขึ้นบรรทัดใหม่ หรือวงเล็บ", () => {
  assert.equal(cleanEmail("  Player.One+game@Gmail.com "), "player.one+game@gmail.com");
  for (const bad of ["", "a", "a@b", "a@b.c", "@gmail.com", "a b@gmail.com", "a@gmail.com\r\nRCPT TO:<x@y.zz>", "<a@gmail.com>", "a@gmail..com", "a@-x.com", "ก@gmail.com", "a@@gmail.com", 5, null, "x".repeat(300) + "@gmail.com"]) {
    assert.equal(cleanEmail(bad), undefined, String(bad).slice(0, 30));
  }
});

test("จดหมาย: หัวและเนื้อภาษาไทยอ่านกลับได้ครบ ไม่มีบรรทัดยาวเกิน", () => {
  const subject = "123456 คือรหัสตั้งรหัสผ่านใหม่ของคุณสำหรับเข้าเกม";
  const text = "รหัสของคุณ\n\n123456\n\n" + "ข้อความยาว ".repeat(30);
  const raw = composeMail(settings.from, { to: "a@b.co", subject, text });
  const [head, body] = raw.split("\r\n\r\n") as [string, string];
  assert.ok(raw.split("\r\n").every((l) => l.length <= 78), "ทุกบรรทัดไม่เกิน 78 ตัว");
  const words = /^Subject: ([\s\S]*?)\r\n(?=\S)/m.exec(head)![1]!;
  assert.equal([...words.matchAll(/=\?UTF-8\?B\?(.*?)\?=/g)].map((m) => Buffer.from(m[1]!, "base64").toString("utf8")).join(""), subject);
  assert.equal(Buffer.from(body.replaceAll("\r\n", ""), "base64").toString("utf8"), text);
  assert.match(head, /^Date: \w{3}, \d{2} \w{3} \d{4} [\d:]{8} \+0000$/m);
});

test("SMTP: เข้าสู่ระบบ ส่งจดหมายหนึ่งฉบับ และจบ", async () => {
  const { server, port, lines } = await fakeSmtp(() => undefined);
  try {
    await sendSmtp(settings, { to: "player@example.test", subject: "รหัส", text: "123456" }, () => connect(port, "127.0.0.1"));
    assert.ok(lines.includes("AUTH PLAIN " + Buffer.from("\0game@example.test\0app password").toString("base64")));
    assert.ok(lines.includes("MAIL FROM:<game@example.test>"));
    assert.ok(lines.includes("RCPT TO:<player@example.test>"));
    assert.equal(lines.filter((l) => l === ".").length, 1);
  } finally {
    server.close();
  }
});

test("SMTP: ถูกปฏิเสธหรือเงียบ = ข้อผิดพลาดที่ไม่มีรหัสผ่านหรือที่อยู่ผู้รับ", async () => {
  for (const [answer, want] of [
    [(l: string) => (l.startsWith("AUTH") ? "535 game@example.test app password refused" : undefined), /^mail: sign-in 535$/],
    [(l: string) => (l.startsWith("RCPT") ? "550 player@example.test unknown" : undefined), /^mail: recipient 550$/],
    [(l: string) => (l.startsWith("EHLO") ? "250-never ends" : undefined), /^mail: timeout$/],
  ] as const) {
    const { server, port } = await fakeSmtp(answer);
    try {
      await assert.rejects(sendSmtp(settings, { to: "player@example.test", subject: "x", text: "y" }, () => connect(port, "127.0.0.1"), 300), (e: Error) => want.test(e.message));
    } finally {
      server.close();
    }
  }
});

test("ไฟล์ผู้ส่ง: ไม่มีไฟล์หรือผิดรูป = ปิด · ใส่ไฟล์ทีหลังใช้ได้โดยไม่ต้องเปิดเกมใหม่", () => {
  assert.equal(readMailSettings("{"), undefined);
  assert.equal(readMailSettings("null"), undefined);
  assert.equal(readMailSettings(JSON.stringify({ ...settings, pass: "" })), undefined);
  assert.deepEqual(readMailSettings(JSON.stringify(settings)), settings);
  assert.equal(new FileMailer(undefined).ready, false);
  const dir = mkdtempSync(join(tmpdir(), "mail-"));
  try {
    let now = 0;
    const file = join(dir, "mail.json");
    const mailer = new FileMailer(file, () => now);
    assert.equal(mailer.ready, false);
    writeFileSync(file, JSON.stringify(settings));
    now += 5000;
    assert.equal(mailer.ready, true);
    assert.equal(mailer.dailyCap, 400);
    rmSync(file);
    now += 5000;
    assert.equal(mailer.ready, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
