// (G1.48 เจ้าของสั่ง 1 ม.ค. 2027) ตัวละครที่ชื่อไม่เหมาะสมต้องตั้งชื่อใหม่ก่อนเข้าเกม: กล่องในหน้าเลือกตัวละคร
// ไม่ตั้ง = ปิดกล่องได้ เล่นตัวอื่นหรือออกจากระบบได้ แต่ตัวนี้ยังเข้าเกมไม่ได้
import { PLAYER_NAME_MAX } from "@upclass/shared/rules/player-name.ts";
import { NameCheck, nameReasonEnglish, type NameProblem } from "../src/logic/name-check.ts";
import { nameErrorText, playerNameLength, playerNameProblem } from "../src/logic/player-name.ts";
import { NameCheckLine } from "../src/ui/name-check-line.ts";
import { sendRename, type RenamePost, type RenameSeat } from "./rename-request.ts";

export interface RenameHost<S> {
  post: RenamePost;
  english(): boolean;
  /** ระหว่างส่ง ปุ่มของหน้าเลือกตัวละครกดไม่ได้ */
  busy(on: boolean): void;
  /** ตั้งชื่อแล้ว · enter = กล่องยังเปิดอยู่ เข้าเกมต่อได้เลย */
  done(slots: S[], slot: string, enter: boolean): void;
  /** กล่องถูกปิดระหว่างส่งแล้วไม่สำเร็จ: บอกในหน้าแทน */
  say(text: string): void;
}

const MARKUP = `<form novalidate>
  <h2 id="stage-rename-title"></h2>
  <p class="stage-delete-who"><strong></strong><small></small></p>
  <p class="stage-rename-why" id="stage-rename-why"></p>
  <label for="stage-rename-name"></label>
  <div class="stage-rename-row"><input id="stage-rename-name" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="stage-rename-error stage-rename-check"><small aria-hidden="true"></small></div>
  <p class="stage-delete-error" id="stage-rename-error" role="alert"></p>
  <div class="stage-delete-actions"><button type="button" class="stage-delete-cancel"></button><button type="submit" class="stage-rename-confirm"></button></div>
</form>`;

export class RenameDialog<S extends RenameSeat> {
  readonly el = document.createElement("dialog");
  private readonly input: HTMLInputElement;
  private readonly confirm: HTMLButtonElement;
  private readonly cancel: HTMLButtonElement;
  private readonly error: HTMLElement;
  private readonly check = new NameCheck();
  private readonly line: NameCheckLine;
  private who = { slot: "", name: "", detail: "" };
  private reason: NameProblem | undefined;
  private failed = "";
  private sending = false;

  constructor(host: HTMLElement, private readonly h: RenameHost<S>) {
    this.el.className = "stage-delete stage-rename";
    this.el.setAttribute("aria-labelledby", "stage-rename-title");
    this.el.setAttribute("aria-describedby", "stage-rename-why");
    this.el.innerHTML = MARKUP;
    this.input = this.find("input");
    this.confirm = this.find(".stage-rename-confirm");
    this.cancel = this.find(".stage-delete-cancel");
    this.error = this.find(".stage-delete-error");
    this.line = new NameCheckLine("stage-rename-check", () => this.ask());
    this.find(".stage-rename-row").append(this.line.button);
    this.error.before(this.line.line);

    this.input.oninput = () => {
      this.reason = undefined;
      this.failed = "";
      this.render();
    };
    this.cancel.onclick = () => this.el.close();
    this.el.addEventListener("cancel", (e) => {
      if (this.sending) e.preventDefault();
    });
    // แตะปุ่มแล้วช่องชื่อยังโฟกัสอยู่: แป้นพิมพ์มือถือไม่หุบ กล่องไม่ขยับหนีนิ้ว
    for (const b of [this.line.button, this.confirm]) b.addEventListener("pointerdown", (e) => e.preventDefault());
    for (const b of [this.line.button, this.confirm]) b.addEventListener("mousedown", (e) => e.preventDefault());
    this.find("form").addEventListener("submit", (e) => {
      e.preventDefault();
      void this.send();
    });
    host.append(this.el);
  }

  private find<T extends HTMLElement>(q: string): T {
    return this.el.querySelector<T>(q)!;
  }

  open(slot: string, name: string, detail: string): void {
    if (this.el.open || this.sending) return;
    this.who = { slot, name, detail };
    this.reason = undefined;
    this.failed = "";
    this.input.value = "";
    this.render();
    this.el.showModal();
    this.fit();
    this.input.focus();
  }

  /** ที่เหลือไม่พอทั้งกล่อง (แป้นพิมพ์ขึ้น): เหลือช่องชื่อ ผล และปุ่ม ไม่ต้องเลื่อนหา */
  fit(): void {
    this.el.classList.remove("is-tight");
    if (this.el.open) this.el.classList.toggle("is-tight", this.el.scrollHeight > this.el.clientHeight + 1);
  }

  private ask(): void {
    if (this.sending) return;
    this.reason = undefined;
    this.failed = "";
    const { slot } = this.who;
    const done = this.check.run(this.input.value, (name) => this.h.post("check-name", { name, slot }));
    this.render();
    void done.then(() => this.render());
  }

  private async send(): Promise<void> {
    const name = this.input.value;
    if (this.sending || playerNameProblem(name)) return;
    const { slot } = this.who;
    this.sending = true;
    this.reason = undefined;
    this.failed = "";
    this.h.busy(true);
    this.render();
    const outcome = await sendRename<S>(slot, name, this.h.post);
    this.sending = false;
    this.h.busy(false);
    const open = this.el.open;
    if (outcome.kind === "renamed") {
      this.el.close();
      this.h.done(outcome.slots, slot, open);
      return;
    }
    const en = this.h.english();
    if (outcome.kind === "problem") this.reason = outcome.reason;
    else this.failed = outcome.busy && !en ? outcome.busy : en ? "Could not save the name. Try again." : "บันทึกชื่อไม่สำเร็จ ลองอีกครั้ง";
    this.render();
    if (open) this.input.focus();
    else this.h.say(this.error.textContent ?? "");
  }

  private render(): void {
    const en = this.h.english();
    const text = (q: string, value: string) => { this.find(q).textContent = value; };
    const name = this.input.value;
    const length = playerNameLength(name);
    text("h2", en ? "Choose a new name" : "ตั้งชื่อใหม่");
    text(".stage-delete-who strong", this.who.name);
    text(".stage-delete-who small", this.who.detail);
    text(".stage-rename-why", en
      ? "This name is not suitable for the game. Please choose a new one.\nYour level, items and money stay the same, and no card is used."
      : "ชื่อนี้ไม่เหมาะสมกับเกม กรุณาตั้งชื่อใหม่\nเลเวล ของ และเงินเท่าเดิม ไม่เสียการ์ด");
    text("label", en ? "New name" : "ชื่อใหม่");
    text(".stage-rename-row small", `${length} / ${PLAYER_NAME_MAX}`);
    this.input.placeholder = en ? "Enter a name" : "กรอกชื่อ";
    this.input.readOnly = this.sending;
    this.cancel.textContent = en ? "Later" : "ไว้ก่อน";
    this.cancel.disabled = this.sending;
    const local = playerNameProblem(name);
    this.confirm.textContent = this.sending ? (en ? "Saving…" : "กำลังบันทึก…") : en ? "Confirm and enter" : "ยืนยันและเข้าเกม";
    this.confirm.disabled = this.sending || local !== undefined;
    const reason = this.reason ?? (length > 0 ? local : undefined);
    this.error.textContent = this.failed || (reason ? (en ? nameReasonEnglish(reason, PLAYER_NAME_MAX) : nameErrorText(reason)) : "");
    this.check.keep(this.sending ? undefined : name);
    this.line.render(this.error.textContent ? { state: "idle" } : this.check.view, { en, max: PLAYER_NAME_MAX, locked: this.sending });
    this.el.setAttribute("aria-busy", String(this.sending));
  }
}
