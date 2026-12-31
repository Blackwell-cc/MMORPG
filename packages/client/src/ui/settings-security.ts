// (G1.42 G1.44 · แชมป์ · เจ้าของสั่ง 31 ธ.ค. 2026) อีเมลและรหัสผ่านในหน้าตั้งค่า
// ผูกอีเมล: ใส่เมล → รับรหัส 6 หลัก → ยืนยัน · เปลี่ยนรหัสผ่าน: ใส่รหัสเดิม หรือใช้รหัสจากเมลถ้าจำรหัสเดิมไม่ได้
// ใช้กรอบเดียวกับหน้ายืนยันของการ์ดบัญชี (.set-leave) · เซิร์ฟเวอร์ตัดสินทุกอย่าง (auth/recovery.ts)
import { accountPost, accountStatus, type AccountStatus } from "../logic/account.ts";
import { passwordProblem } from "./account-rules.ts";

export const SECURITY_TEXT = {
  open: "อีเมลและรหัสผ่าน",
  email: "อีเมล",
  password: "รหัสผ่าน",
  none: "ยังไม่ได้ผูกอีเมล",
  noneHint: "ผูกไว้ ถ้าลืมรหัสผ่านจะตั้งใหม่ทางเมลได้",
  mailOff: "ระบบส่งอีเมลยังไม่เปิด",
  bind: "ผูกอีเมล",
  rebind: "เปลี่ยนอีเมล",
  change: "เปลี่ยนรหัสผ่าน",
  close: "ปิด",
  back: "ย้อนกลับ",
  sendCode: "ส่งรหัส",
  confirm: "ยืนยัน",
  confirmEmail: "ยืนยันอีเมล",
  remind: "ผูกอีเมลไว้กันลืมรหัสผ่าน ได้ที่ ตั้งค่า > อีเมลและรหัสผ่าน",
  save: "ตั้งรหัสผ่านใหม่",
  again: "ส่งรหัสอีกครั้ง",
  wait: (seconds: number) => `ส่งรหัสอีกครั้งได้ในอีก ${seconds} วินาที`,
  bindNote: "เราจะส่งรหัส 6 หลักไปที่อีเมลนี้",
  sent: (email: string) => `ส่งรหัส 6 หลักไปที่ ${email} แล้ว ใช้ได้ 10 นาที ถ้าไม่เจอให้ดูในสแปม`,
  bound: (email: string) => `ผูกอีเมล ${email} แล้ว`,
  forgotOld: "จำรหัสเดิมไม่ได้",
  needEmail: "ผูกอีเมลก่อน แล้วใช้รหัสจากเมลตั้งรหัสผ่านใหม่ได้",
  have: "มีรหัสแล้ว",
  haveNote: "ใส่รหัส 6 หลักจากอีเมลฉบับล่าสุด",
  changed: "เปลี่ยนรหัสผ่านแล้ว เครื่องอื่นที่เปิดบัญชีนี้อยู่จะหลุดออก",
  current: "รหัสผ่านเดิม",
  next: "รหัสผ่านใหม่ (8 ตัวขึ้นไป)",
  repeat: "รหัสผ่านใหม่อีกครั้ง",
  code: "รหัส 6 หลักจากอีเมล",
  different: "รหัสผ่านใหม่สองช่องไม่ตรงกัน",
  working: "กำลังตรวจสอบ…",
} as const;

/** ปัญหาของรหัสผ่านใหม่สองช่อง */
export function newPasswordProblem(next: string, repeat: string): string | undefined {
  return passwordProblem(next) ?? (next === repeat ? undefined : SECURITY_TEXT.different);
}

let reminded = false;
/** ข้อความในแชทครั้งเดียวต่อการเปิดหน้าเกม: เฉพาะคนที่ยังไม่ได้ผูกอีเมลและเซิร์ฟเวอร์ส่งเมลได้แล้ว */
export async function emailReminder(status: () => Promise<AccountStatus | undefined> = accountStatus): Promise<string | undefined> {
  if (reminded) return undefined;
  reminded = true;
  const s = await status().catch(() => undefined);
  return s?.authenticated && s.recovery?.mail && !s.recovery.email ? SECURITY_TEXT.remind : undefined;
}

interface Field {
  id: string;
  label: string;
  kind: "email" | "password" | "code";
  /** ช่วยโปรแกรมจำรหัสและแป้นมือถือ */
  fill: string;
}
interface Link {
  text: string;
  run: () => void | Promise<void>;
}
interface FormView {
  title: string;
  note?: string;
  fields: Field[];
  submit: string;
  send: (value: Record<string, string>) => Promise<void>;
  link?: Link;
  /** ปุ่มขอรหัสซ้ำ นับถอยหลังก่อนกดได้ */
  resend?: () => Promise<void>;
}

const NEW_PASSWORD: Field[] = [
  { id: "next", label: SECURITY_TEXT.next, kind: "password", fill: "new-password" },
  { id: "repeat", label: SECURITY_TEXT.repeat, kind: "password", fill: "new-password" },
];
const CODE: Field = { id: "code", label: SECURITY_TEXT.code, kind: "code", fill: "one-time-code" };

function add<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n);
  return n;
}

export class SecurityPanel {
  private readonly root: HTMLElement;
  private readonly box: HTMLElement;
  private status: AccountStatus | undefined;
  private busy = false;
  private timer: ReturnType<typeof setInterval> | undefined;
  private returnTo: HTMLElement | undefined;

  constructor(over: HTMLElement, private readonly changed: (status: AccountStatus) => void) {
    this.root = add("div", "set-leave set-secure", over);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-modal", "true");
    this.root.setAttribute("aria-label", SECURITY_TEXT.open);
    this.box = add("div", "set-leave-box", this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(status: AccountStatus, returnTo: HTMLElement): void {
    this.status = status;
    this.returnTo = returnTo;
    this.root.hidden = false;
    this.menu();
    void this.reload();
  }

  close(): void {
    if (!this.isOpen) return;
    clearInterval(this.timer);
    this.root.hidden = true;
    // ไม่ทิ้งรหัสผ่านที่พิมพ์ไว้ในหน้า
    this.box.replaceChildren();
    this.returnTo?.focus({ preventScroll: true });
  }

  /** Esc: ย้อนกลับเมนูก่อน แล้วค่อยปิด */
  back(): void {
    if (this.box.dataset.view === "menu") this.close();
    else this.menu();
  }

  private async reload(): Promise<void> {
    const status = await accountStatus().catch(() => undefined);
    if (!status?.authenticated) return;
    this.status = status;
    this.changed(status);
    if (this.isOpen && this.box.dataset.view === "menu") this.menu(this.box.querySelector(".set-secure-good")?.textContent ?? undefined);
  }

  private clear(view: string, title: string): void {
    clearInterval(this.timer);
    this.box.dataset.view = view;
    this.box.replaceChildren();
    add("h3", "", this.box, title);
  }

  private menu(good?: string): void {
    const mail = this.status?.recovery?.mail === true;
    const email = this.status?.recovery?.email;
    this.clear("menu", SECURITY_TEXT.open);
    if (good) add("p", "set-secure-good", this.box, good).setAttribute("role", "status");
    const row = (label: string, value: string, hint: string | undefined, button: string, run: () => void, off = false): void => {
      const line = add("div", "set-secure-row", this.box);
      const text = add("div", "", line);
      add("b", "", text, label);
      add("span", "", text, value);
      if (hint) add("small", "", text, hint);
      const b = add("button", "set-btn", line, button);
      b.type = "button";
      b.disabled = off;
      b.addEventListener("click", run);
    };
    row(SECURITY_TEXT.email, email ?? SECURITY_TEXT.none, !mail ? SECURITY_TEXT.mailOff : email ? undefined : SECURITY_TEXT.noneHint,
      email ? SECURITY_TEXT.rebind : SECURITY_TEXT.bind, () => this.askEmail(), !mail);
    row(SECURITY_TEXT.password, "••••••••", undefined, SECURITY_TEXT.change, () => this.askPassword());
    const actions = add("div", "set-leave-row", this.box);
    const b = add("button", "set-btn", actions, SECURITY_TEXT.close);
    b.type = "button";
    b.addEventListener("click", () => this.close());
    b.focus({ preventScroll: true });
  }

  private askEmail(): void {
    const bound = this.status?.recovery?.email !== undefined;
    const fields: Field[] = [{ id: "email", label: SECURITY_TEXT.email, kind: "email", fill: "email" }];
    if (bound) fields.push({ id: "password", label: SECURITY_TEXT.password, kind: "password", fill: "current-password" });
    this.form({
      title: bound ? SECURITY_TEXT.rebind : SECURITY_TEXT.bind,
      note: SECURITY_TEXT.bindNote,
      fields,
      submit: SECURITY_TEXT.sendCode,
      send: async (v) => {
        const body = { email: v.email!.trim(), password: v.password };
        await accountPost("email-code", body);
        this.confirmEmail(SECURITY_TEXT.sent(body.email), async () => { await accountPost("email-code", body); });
      },
      // มือถืออาจโหลดหน้าเกมใหม่ระหว่างไปเปิดเมล: กลับมาใส่รหัสเดิมได้ ไม่ต้องขอใหม่
      link: { text: SECURITY_TEXT.have, run: () => this.confirmEmail(SECURITY_TEXT.haveNote) },
    });
  }

  private confirmEmail(note: string, resend?: () => Promise<void>): void {
    this.form({
      title: SECURITY_TEXT.confirmEmail,
      note,
      fields: [CODE],
      submit: SECURITY_TEXT.confirm,
      send: async (c) => {
        const { email } = await accountPost<{ email: string }>("email-verify", { code: c.code });
        this.status = { ...this.status!, recovery: { mail: true, email } };
        this.changed(this.status);
        this.menu(SECURITY_TEXT.bound(email));
      },
      resend,
    });
  }

  private askPassword(): void {
    this.form({
      title: SECURITY_TEXT.change,
      fields: [{ id: "current", label: SECURITY_TEXT.current, kind: "password", fill: "current-password" }, ...NEW_PASSWORD],
      submit: SECURITY_TEXT.save,
      send: async (v) => {
        const problem = newPasswordProblem(v.next!, v.repeat!);
        if (problem) throw new Error(problem);
        await accountPost("change-password", { current: v.current, password: v.next });
        this.menu(SECURITY_TEXT.changed);
      },
      link: { text: SECURITY_TEXT.forgotOld, run: () => this.askCode() },
    });
  }

  /** จำรหัสเดิมไม่ได้: ใช้รหัสจากเมลที่ผูกไว้ · เครื่องนี้เล่นต่อได้ */
  private async askCode(): Promise<void> {
    const email = this.status?.recovery?.email;
    if (!email) throw new Error(SECURITY_TEXT.needEmail);
    const who = this.status!.username;
    await accountPost("forgot", { who });
    this.form({
      title: SECURITY_TEXT.save,
      note: SECURITY_TEXT.sent(email),
      fields: [CODE, ...NEW_PASSWORD],
      submit: SECURITY_TEXT.save,
      send: async (v) => {
        const problem = newPasswordProblem(v.next!, v.repeat!);
        if (problem) throw new Error(problem);
        await accountPost("reset", { who, code: v.code, password: v.next });
        this.menu(SECURITY_TEXT.changed);
        void this.reload();
      },
      resend: async () => { await accountPost("forgot", { who }); },
    });
  }

  private form(view: FormView): void {
    this.clear("form", view.title);
    if (view.note) add("p", "set-secure-note", this.box, view.note);
    const form = add("form", "set-secure-form", this.box);
    form.noValidate = true;
    const inputs = view.fields.map((f) => {
      const field = add("div", `set-secure-field is-${f.id}`, form);
      const label = add("label", "", field, f.label);
      const input = add("input", "", field);
      input.id = `set-secure-${f.id}`;
      label.htmlFor = input.id;
      input.name = f.id;
      input.type = f.kind === "code" ? "text" : f.kind;
      input.inputMode = f.kind === "code" ? "numeric" : f.kind === "email" ? "email" : "text";
      input.setAttribute("autocomplete", f.fill);
      input.autocapitalize = "off";
      input.spellcheck = false;
      input.maxLength = f.kind === "code" ? 20 : f.kind === "email" ? 254 : 128;
      return input;
    });
    const error = add("p", "set-leave-error", form);
    error.setAttribute("role", "alert");
    error.hidden = true;
    const say = (text: string | undefined): void => {
      error.textContent = text ?? "";
      error.hidden = !text;
    };
    const actions = add("div", "set-leave-row", form);
    const back = add("button", "set-btn", actions, SECURITY_TEXT.back);
    back.type = "button";
    back.addEventListener("click", () => { if (!this.busy) this.menu(); });
    const go = add("button", "set-btn set-leave-go", actions, view.submit);
    go.type = "submit";
    const links: HTMLButtonElement[] = [];
    /** งานหนึ่งอย่างต่อครั้ง · ผิดพลาด = บอกใต้ช่อง · หน้าถูกปิดหรือเปลี่ยนไปแล้ว = ไม่แตะ */
    const run = async (work: () => void | Promise<void>): Promise<void> => {
      if (this.busy) return;
      this.busy = true;
      say(undefined);
      go.disabled = back.disabled = true;
      go.textContent = SECURITY_TEXT.working;
      try {
        await work();
      } catch (e) {
        if (form.isConnected) say(e instanceof Error ? e.message : "กรุณาลองใหม่");
      } finally {
        this.busy = false;
        go.disabled = back.disabled = false;
        go.textContent = view.submit;
      }
    };
    const link = (text: string, work: () => void | Promise<void>): HTMLButtonElement => {
      const b = add("button", "set-secure-link", form, text);
      b.type = "button";
      b.addEventListener("click", () => void run(work));
      links.push(b);
      return b;
    };
    if (view.link) link(view.link.text, view.link.run);
    if (view.resend) {
      const b = link(SECURITY_TEXT.again, async () => {
        await view.resend!();
        count();
      });
      const count = (): void => {
        clearInterval(this.timer);
        const until = Date.now() + 60_000;
        const tick = (): void => {
          const left = Math.ceil((until - Date.now()) / 1000);
          b.disabled = left > 0;
          b.textContent = left > 0 ? SECURITY_TEXT.wait(left) : SECURITY_TEXT.again;
          if (left <= 0) clearInterval(this.timer);
        };
        this.timer = setInterval(tick, 1000);
        tick();
      };
      count();
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const empty = inputs.find((i) => !i.value);
      if (empty) {
        empty.focus();
        return;
      }
      void run(() => view.send(Object.fromEntries(inputs.map((i) => [i.name, i.value]))));
    });
    inputs[0]?.focus({ preventScroll: true });
  }
}

export const SECURITY_CSS = `
.set-secure-row{display:flex;align-items:center;gap:14px;text-align:left;padding:12px 0;border-top:1px solid #d9bd86}
.set-secure-row>div{flex:1;min-width:0;display:flex;flex-direction:column;font:500 18px/1.4 Prompt,Tahoma,sans-serif;color:#5a4025}
.set-secure-row b{font-weight:600;color:#183f39}
.set-secure-row span{overflow-wrap:anywhere}
.set-secure-row small{font-size:15px;color:#7a5c36}
.set-secure-row .set-btn{flex:none;height:46px;padding:0 16px;font-size:18px}
.set-secure .set-leave-row{margin-top:18px}
.set-secure-note,.set-secure-good{margin:0 0 12px;font:500 17px/1.5 Prompt,Tahoma,sans-serif;color:#5a4025}
.set-secure-good{color:#1c6245;font-weight:600}
.set-secure-form{text-align:left}
.set-secure-form label{display:block;margin:10px 0 4px;font:600 17px/1.3 Prompt,Tahoma,sans-serif;color:#183f39}
.set-secure-form input{box-sizing:border-box;width:100%;height:46px;padding:0 12px;border:2px solid #a8793b;border-radius:9px;background:#fffdf4;color:#3b2a17;font:500 18px Prompt,Tahoma,sans-serif;user-select:text}
.set-secure-form input:focus-visible{outline:3px solid #2f7a62;outline-offset:1px}
.set-secure-link{display:block;margin:12px auto 0;padding:8px;border:0;background:none;cursor:pointer;color:#1a5746;font:600 17px Prompt,Tahoma,sans-serif;text-decoration:underline;text-underline-offset:3px}
.set-secure-link:disabled{color:#7a5c36;cursor:default;text-decoration:none}
.tp-landscape .set-secure-form{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}
.tp-landscape .set-secure-form>*{grid-column:1/-1}
.tp-landscape .set-secure-form>.is-next{grid-column:1}
.tp-landscape .set-secure-form>.is-repeat{grid-column:2}
.touch-ui .set-secure-link{margin-top:6px;min-height:40px}
.set-account .set-security.todo::after{content:"";width:10px;height:10px;border-radius:50%;background:#c8442b;box-shadow:0 0 0 2px #fff6dc}
`;
