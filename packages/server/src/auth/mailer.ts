// (G1.42 แชมป์ 31 ธ.ค. 2026) ส่งอีเมลของระบบบัญชีผ่าน SMTP แบบเข้ารหัสตั้งแต่ต้น (พอร์ต 465)
// ค่าของผู้ส่งอยู่ในไฟล์แยก (UPCLASS_MAIL_FILE สิทธิ์ 600) ไม่อยู่ใน env ไม่อยู่ใน repo และไม่พิมพ์ลง log
// อ่านไฟล์ใหม่เองเมื่อไฟล์เปลี่ยน: เจ้าของใส่หรือเปลี่ยนรหัสผู้ส่งได้โดยไม่ต้องปิดเกม · tools/server/mail-setup.mjs
import { readFileSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import type { Socket } from "node:net";
import { connect as tlsConnect } from "node:tls";

export interface MailSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  /** ส่งได้มากสุดกี่ฉบับใน 24 ชั่วโมง (กันโควตาฟรีหมดหรือถูกผู้ให้บริการปิด) */
  dailyCap: number;
}

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  /** ตั้งค่าผู้ส่งแล้ว */
  readonly ready: boolean;
  readonly dailyCap: number;
  send(mail: Mail): Promise<void>;
}

const LOCAL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}$/;
const DOMAIN = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** อีเมลตัวพิมพ์เล็กที่ส่งได้ หรือ undefined · ไม่มีช่องว่าง ขึ้นบรรทัดใหม่ หรือวงเล็บ จึงแทรกคำสั่ง SMTP ไม่ได้ */
export function cleanEmail(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 254) return undefined;
  const text = value.trim().toLowerCase();
  const at = text.lastIndexOf("@");
  return at > 0 && LOCAL.test(text.slice(0, at)) && DOMAIN.test(text.slice(at + 1)) ? text : undefined;
}

/** ค่าในไฟล์ผู้ส่ง · ผิดรูป = undefined */
export function readMailSettings(text: string): MailSettings | undefined {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  const from = cleanEmail(raw?.from);
  const port = Number(raw?.port ?? 465);
  const cap = Number(raw?.dailyCap ?? 400);
  if (!from || typeof raw.host !== "string" || !DOMAIN.test(raw.host) || typeof raw.user !== "string" || typeof raw.pass !== "string") return undefined;
  if (!raw.user || !raw.pass || !Number.isInteger(port) || port < 1 || port > 65535 || !(cap >= 1)) return undefined;
  return { host: raw.host, port, user: raw.user, pass: raw.pass, from, dailyCap: Math.floor(cap) };
}

const b64 = (text: string) => Buffer.from(text, "utf8").toString("base64");

/** หัวจดหมายหนึ่งบรรทัดยาวได้จำกัด: ตัดข้อความไทยเป็นช่วงโดยไม่ผ่ากลางตัวอักษร */
function encodedHeader(text: string): string {
  const parts: string[] = [];
  let part = "";
  for (const char of text) {
    if (Buffer.byteLength(part + char) > 42) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  parts.push(part);
  return parts.map((p) => `=?UTF-8?B?${b64(p)}?=`).join("\r\n ");
}

export function composeMail(from: string, mail: Mail, now = new Date(), id: string = randomUUID()): string {
  return [
    `From: ${encodedHeader("UPCLASS Online")} <${from}>`,
    `To: <${mail.to}>`,
    `Subject: ${encodedHeader(mail.subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${id}@${from.slice(from.lastIndexOf("@") + 1)}>`,
    "Auto-Submitted: auto-generated",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(mail.text).replace(/.{76}/g, "$&\r\n"),
    "",
  ].join("\r\n");
}

export type MailConnect = (settings: MailSettings) => Socket;
const secure: MailConnect = (s) => tlsConnect({ host: s.host, port: s.port, servername: s.host, minVersion: "TLSv1.2" });

/** คุยกับเซิร์ฟเวอร์เมลหนึ่งรอบ · ข้อความผิดพลาดมีแค่ขั้นและรหัสตอบ ไม่มีที่อยู่ผู้รับหรือรหัสผ่าน */
export async function sendSmtp(s: MailSettings, mail: Mail, connect: MailConnect = secure, timeoutMs = 12_000): Promise<void> {
  const to = cleanEmail(mail.to);
  if (!to) throw new Error("mail: bad address");
  const socket = connect(s);
  socket.setEncoding("utf8");
  let text = "";
  let failure: Error | undefined;
  let wake: (() => void) | undefined;
  const fail = (error: Error) => {
    failure ??= error;
    wake?.();
  };
  socket.on("data", (chunk) => {
    text += String(chunk);
    if (text.length > 65_536) fail(new Error("mail: reply too long"));
    wake?.();
  });
  socket.on("error", (e: NodeJS.ErrnoException) => fail(new Error(`mail: ${e.code ?? "connection failed"}`)));
  socket.on("close", () => fail(new Error("mail: connection closed")));
  const timer = setTimeout(() => fail(new Error("mail: timeout")), timeoutMs);
  const reply = async (step: string, want: number): Promise<void> => {
    for (;;) {
      const done = /^(\d{3})(?: [^\n]*)?\r?\n/m.exec(text);
      if (done) {
        text = text.slice(done.index + done[0].length);
        const code = Number(done[1]);
        if (Math.floor(code / 100) !== want) throw new Error(`mail: ${step} ${code}`);
        return;
      }
      if (failure) throw failure;
      await new Promise<void>((resolve) => (wake = resolve));
      wake = undefined;
    }
  };
  const say = async (step: string, line: string, want: number): Promise<void> => {
    socket.write(line + "\r\n");
    await reply(step, want);
  };
  try {
    await reply("greeting", 2);
    await say("hello", `EHLO ${/^[a-z0-9.-]+$/i.test(hostname()) ? hostname() : "localhost"}`, 2);
    await say("sign-in", `AUTH PLAIN ${b64(`\0${s.user}\0${s.pass}`)}`, 2);
    await say("sender", `MAIL FROM:<${s.from}>`, 2);
    await say("recipient", `RCPT TO:<${to}>`, 2);
    await say("data", "DATA", 3);
    // เนื้อจดหมายเป็น base64 และหัวไม่ขึ้นต้นด้วยจุด จึงไม่มีบรรทัดจุดเดี่ยวกลางจดหมาย
    await say("message", composeMail(s.from, { ...mail, to }) + "\r\n.", 2);
    socket.write("QUIT\r\n");
  } finally {
    clearTimeout(timer);
    socket.end();
    setTimeout(() => socket.destroy(), 1000).unref?.();
  }
}

/** ผู้ส่งที่อ่านค่าจากไฟล์ · ไม่มีไฟล์หรือไฟล์ผิดรูป = ready เป็น false (ระบบเมลปิด ส่วนอื่นของบัญชีทำงานปกติ) */
export class FileMailer implements Mailer {
  #settings: MailSettings | undefined;
  #stamp = "";
  #checkAt = 0;

  constructor(private readonly file: string | undefined, private readonly now: () => number = Date.now, private readonly connect: MailConnect = secure) {}

  #read(): MailSettings | undefined {
    const now = this.now();
    if (!this.file || now < this.#checkAt) return this.#settings;
    this.#checkAt = now + 5000;
    try {
      const st = statSync(this.file);
      const stamp = `${st.mtimeMs}:${st.size}`;
      if (stamp !== this.#stamp) {
        this.#settings = readMailSettings(readFileSync(this.file, "utf8"));
        this.#stamp = stamp;
        if (!this.#settings) console.error("[mail] ไฟล์ค่าผู้ส่งผิดรูป ระบบเมลปิดอยู่");
      }
    } catch (e) {
      const code = String((e as NodeJS.ErrnoException).code);
      // ไม่มีไฟล์ = ยังไม่ได้ตั้งผู้ส่ง (ปกติ) · มีแต่อ่านไม่ได้ = บอกใน log ครั้งเดียว
      if (code !== "ENOENT" && this.#stamp !== code) console.error(`[mail] อ่านไฟล์ค่าผู้ส่งไม่ได้ (${code}) ระบบเมลปิดอยู่`);
      this.#settings = undefined;
      this.#stamp = code;
    }
    return this.#settings;
  }

  get ready(): boolean {
    return !!this.#read();
  }

  get dailyCap(): number {
    return this.#read()?.dailyCap ?? 0;
  }

  async send(mail: Mail): Promise<void> {
    const s = this.#read();
    if (!s) throw new Error("mail: not set up");
    await sendSmtp(s, mail, this.connect);
  }
}
