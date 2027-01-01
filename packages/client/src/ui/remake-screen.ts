// (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) หน้าเปลี่ยนชื่อและสีผมด้วยการ์ด: หน้าสร้างตัวละครเดิม (creator-style.css) เหลือเฉพาะชื่อกับสีผม
// ตัวละครวาดด้วยตัววาดเดียวกับหน้าเลือกตัวละคร (character-painter.ts) อาชีพและชุดจริงที่สวมอยู่
// REMAKE_CARD_HAIRSTYLE เปิด = มีช่องทรงผม 9 ทรงของเพศเดิม · ไม่รู้เพศ = ไม่ให้เลือกทรง
import type { AvatarJob } from "@upclass/shared/avatar.ts";
import { PLAYER_NAME_MAX } from "@upclass/shared/rules/player-name.ts";
import village from "../../../../previews/creator-b/village-clean.webp";
import { playerNameLength, playerNameProblem } from "../logic/player-name.ts";
import { NameCheck, type NameCheckPost } from "../logic/name-check.ts";
import { remakeErrorText, type RemakeFlow } from "../logic/remake.ts";
import type { WornGear } from "../logic/warrior-look.ts";
import { dyes, Portrait, sheet } from "./creator-art.ts";
import { DYE_NAMES, HAIR_NAMES, PLINTH } from "./creator-panel.ts";
import { NameCheckLine } from "./name-check-line.ts";
import css from "./remake-style.css?raw";

export interface RemakeHandlers {
  close(): void;
  confirm(): void;
}

const HAIR = `<section class="nm-card nm-hair"><h2>ทรงผม</h2><div class="nm-grid"></div></section>`;
const KEEP = `<section class="nm-card nm-hair rm-keep"><h2>การ์ดใช้ได้ 1 ครั้ง</h2>
 <p>เปลี่ยนแค่ชื่อ แค่สีผม หรือทั้งสองอย่างก็ได้</p><p>เลเวล ค่าสถานะ สกิล ของ เงิน และเควสเท่าเดิม</p></section>`;

const markup = (hairstyle: boolean) => `<style>${css}</style><main class="nm-stage">
 <form class="nm-form" novalidate><h1 id="rm-heading">${hairstyle ? "เปลี่ยนชื่อ ทรงผม และสีผม" : "เปลี่ยนชื่อและสีผม"}</h1>
 <div class="nm-name"><label for="rm-input">ชื่อตัวละคร</label>
 <div class="nm-row"><input id="rm-input" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="rm-count rm-error"><small id="rm-count"></small></div></div>
 <p id="rm-error" role="alert"></p>
 <button type="submit" class="nm-submit">ใช้การ์ด</button></form>
 <div class="nm-hero"><div class="nm-preview"><div class="nm-plinth" aria-hidden="true"></div><canvas width="388" height="524"></canvas></div>
 <button type="button" class="rm-hat" hidden></button>
 <small class="nm-art-status" role="status">กำลังโหลด…</small></div>
 <div class="nm-choices">${hairstyle ? HAIR : KEEP}
 <section class="nm-card nm-colors"><div class="nm-dye-head"><h2>สีผม</h2><button type="button" class="nm-undo">↺ แบบเดิม</button></div><div class="nm-swatches"></div></section></div>
 <button type="button" class="rm-close">ปิด</button></main>
 <div class="rm-ask" role="alertdialog" aria-modal="true" aria-labelledby="rm-ask-title" hidden><div class="rm-box">
 <h2 id="rm-ask-title">ยืนยันใช้การ์ด?</h2><dl></dl><p class="rm-same">เลเวล ค่าสถานะ สกิล ของ และเงินเท่าเดิม</p><p>ใช้ได้ครั้งเดียว ยืนยันแล้วย้อนกลับไม่ได้</p>
 <div class="rm-row"><button type="button" class="rm-no">ยังก่อน</button><button type="button" class="rm-yes">ยืนยันใช้การ์ด</button></div></div></div>`;

const POINTER = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "wheel", "contextmenu", "touchstart"] as const;

export class RemakeScreen {
  readonly el: HTMLDivElement;
  private readonly input: HTMLInputElement;
  private readonly swatches: HTMLButtonElement[];
  private readonly styles: HTMLButtonElement[] = [];
  private faces: Portrait[] = [];
  private tinted: number | undefined;
  private readonly check = new NameCheck();
  private checkLine: NameCheckLine | undefined;
  private composing = false;
  private drawn = "";
  private version = 0;
  private asked = false;
  /** ภาพตัวอย่างสวมหมวกจริงไหม · เริ่มที่ถอด: หมวกหลายใบบังผมที่กำลังเลือก (หมวกเกราะปิดทั้งหน้า) */
  private hatOn = false;

  constructor(
    host: HTMLElement,
    private readonly flow: RemakeFlow,
    private readonly who: { job: AvatarJob; gear: WornGear },
    private readonly h: RemakeHandlers,
  ) {
    const root = (this.el = document.createElement("div"));
    root.className = "nm-root rm-root";
    root.lang = "th";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "rm-heading");
    const hair = flow.hairstyle && flow.sex !== undefined;
    root.innerHTML = markup(hair);
    root.style.backgroundImage = `url("${village}")`;
    this.find(".nm-plinth").style.backgroundImage = `url("${PLINTH}")`;
    this.input = this.find<HTMLInputElement>("#rm-input");
    this.input.value = flow.text;

    this.swatches = dyes.map((hex, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.style.backgroundColor = "#" + hex;
      b.title = DYE_NAMES[i]!;
      b.setAttribute("aria-label", b.title);
      b.onclick = () => this.act(() => flow.pickDye(i));
      this.find(".nm-swatches").append(b);
      return b;
    });
    if (hair) this.addStyles(flow.sex!);
    this.find(".nm-undo").onclick = () => this.act(() => { flow.pickDye(flow.oldDye); flow.pickStyle(flow.oldStyle); });
    this.find(".rm-close").onclick = () => h.close();
    const hat = this.find<HTMLButtonElement>(".rm-hat");
    hat.hidden = !who.gear.head;
    hat.onclick = () => this.act(() => { this.hatOn = !this.hatOn; });
    this.find(".rm-no").onclick = () => this.act(() => flow.back());
    this.find(".rm-yes").onclick = () => h.confirm();
    this.find("form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!this.composing) this.act(() => flow.ask());
    });

    const typed = () => this.act(() => flow.setText(this.input.value));
    this.input.addEventListener("compositionstart", () => { this.composing = true; });
    this.input.addEventListener("compositionend", () => { this.composing = false; typed(); });
    this.input.addEventListener("input", typed);
    // iPhone เลื่อนหน้าตอนแป้นพิมพ์ขึ้นแล้วค้าง (เหมือน creator-panel.ts touchName)
    this.input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== this.input) window.scrollTo(0, 0); }, 80));

    // คีย์และการแตะไม่ไปถึงเกม · Esc = ถอยหนึ่งขั้น · Tab วนในหน้านี้
    root.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Tab") this.trapTab(e);
      else if (e.key === "Escape" && !this.composing) {
        if (flow.phase === "confirm") this.act(() => flow.back());
        else h.close();
      }
    });
    root.addEventListener("keyup", (e) => e.stopPropagation());
    for (const t of POINTER) root.addEventListener(t, (e) => {
      e.stopPropagation();
      if ((t === "mousedown" || t === "pointerdown") && !(e.target as HTMLElement).closest("input,button,label")) e.preventDefault();
      if (t === "contextmenu" && e.target !== this.input) e.preventDefault();
    }, { passive: false });

    host.append(root);
    this.render();
    // โฟกัสที่ปุ่มปิด: คีย์ไม่ไปถึงเกม และแป้นพิมพ์มือถือยังไม่ขึ้นมาบังตัวละคร
    this.find(".rm-close").focus({ preventScroll: true });
  }

  /** (G1.47) บัญชีของเซิร์ฟเวอร์นี้ตรวจชื่อได้: ใส่ปุ่มตรวจสอบชื่อข้างช่องชื่อ */
  allowCheck(checkName: NameCheckPost): void {
    if (this.checkLine) return;
    this.checkLine = new NameCheckLine("rm-check", () => {
      if (this.composing || this.flow.phase !== "editing") return;
      this.flow.error = undefined;
      const done = this.check.run(this.flow.text, checkName);
      this.render();
      void done.then(() => this.render());
    });
    this.el.classList.add("nm-can-check");
    this.find(".nm-row").append(this.checkLine.button);
    this.find("#rm-error").after(this.checkLine.line);
    this.input.setAttribute("aria-describedby", "rm-count rm-error rm-check");
    this.render();
  }

  private find<T extends HTMLElement = HTMLElement>(q: string): T {
    return this.el.querySelector<T>(q)!;
  }

  private act(change: () => void): void {
    change();
    this.render();
  }

  private addStyles(sex: "F" | "M"): void {
    for (let i = 1; i <= 9; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.title = HAIR_NAMES[sex][i - 1]!;
      b.setAttribute("aria-label", b.title);
      b.onclick = () => this.act(() => this.flow.pickStyle(sex + "0" + i));
      this.find(".nm-grid").append(b);
      this.styles.push(b);
    }
    void sheet(sex === "F").then((img) => {
      this.faces = this.styles.map((b, i) => {
        const face = new Portrait(sex + "0" + (i + 1), img);
        b.replaceChildren(face.tile.canvas);
        return face;
      });
      this.tintFaces();
    }, () => undefined);
  }

  /** ภาพทรงในช่องเลือกใช้สีผมที่เลือกอยู่ */
  private tintFaces(): void {
    const [, dye, skin] = this.flow.look.split(":").map(Number);
    if (!this.faces.length || dye === this.tinted) return;
    this.tinted = dye;
    for (const face of this.faces) face.tint(dye!, skin!);
  }

  private paint(): void {
    const { look } = this.flow;
    const key = look + this.hatOn;
    if (key === this.drawn) return;
    this.drawn = key;
    const gear = this.hatOn ? this.who.gear : { ...this.who.gear, head: undefined };
    const version = ++this.version;
    const status = this.find(".nm-art-status");
    // วาดนอกจอก่อนแล้วค่อยคัดลง: กดสีเร็ว ๆ ไม่กะพริบ และภาพเก่าไม่ทับภาพใหม่
    void (async () => {
      try {
        const { paintCharacter } = await import("./character-painter.ts");
        const next = document.createElement("canvas");
        await paintCharacter(next, { job: this.who.job, appearance: look, gear });
        if (version !== this.version) return;
        const view = this.find<HTMLCanvasElement>("canvas");
        view.width = next.width;
        view.height = next.height;
        view.getContext("2d")!.drawImage(next, 0, 0);
        status.textContent = "";
      } catch {
        if (version === this.version) status.textContent = "โหลดภาพไม่ได้ แต่ยังเปลี่ยนได้ตามปกติ";
      }
    })();
  }

  private askLines(): void {
    const f = this.flow;
    const list = this.find("dl");
    list.replaceChildren();
    const row = (title: string, from: string, to: string, colours?: (number | undefined)[]) => {
      const dt = document.createElement("dt");
      dt.textContent = title;
      const dd = document.createElement("dd");
      [from, to].forEach((text, i) => {
        if (i) dd.append(" → ");
        const part = document.createElement(i ? "b" : "span");
        const dye = colours?.[i];
        if (dye !== undefined) {
          const dot = document.createElement("i");
          dot.style.background = "#" + dyes[dye];
          part.append(dot);
        }
        part.append(text);
        dd.append(part);
      });
      list.append(dt, dd);
    };
    if (f.nameChanged) row("ชื่อ", f.oldName, f.newName);
    if (f.styleChanged && f.style) {
      const name = (style?: string) => (style ? HAIR_NAMES[style[0] as "F" | "M"][Number(style[2]) - 1]! : "ทรงเดิม");
      row("ทรงผม", name(f.oldStyle), name(f.style));
    }
    if (f.dyeChanged && f.dye !== undefined) row("สีผม", f.oldDye === undefined ? "สีเดิม" : DYE_NAMES[f.oldDye]!, DYE_NAMES[f.dye]!, [f.oldDye, f.dye]);
  }

  render(): void {
    const f = this.flow;
    const editing = f.phase === "editing";
    const sending = f.phase === "sending";
    const n = playerNameLength(this.input.value);
    const count = this.find("#rm-count");
    count.textContent = `${n} / ${PLAYER_NAME_MAX}`;
    count.classList.toggle("nm-over", n > PLAYER_NAME_MAX);
    const live = editing && f.nameChanged && f.newName !== "" ? playerNameProblem(f.text) : undefined;
    const error = f.error ?? live;
    this.find("#rm-error").textContent = error ? remakeErrorText(error) : "";
    this.check.keep(sending ? undefined : f.text);
    this.checkLine?.render(error ? { state: "idle" } : this.check.view, { max: PLAYER_NAME_MAX, locked: !editing || !f.nameChanged });
    this.swatches.forEach((b, i) => b.setAttribute("aria-pressed", String(i === f.dye)));
    this.styles.forEach((b, i) => b.setAttribute("aria-pressed", String(f.style?.endsWith("0" + (i + 1)) === true)));
    this.find(".rm-hat").textContent = this.hatOn ? "ดูตอนถอดหมวก" : "ดูตอนสวมหมวก";
    this.find<HTMLButtonElement>(".nm-undo").disabled = !f.dyeChanged && !f.styleChanged;
    this.find<HTMLButtonElement>(".nm-submit").disabled = !editing || !f.changed || !!live;
    this.find(".nm-stage").inert = !editing;
    const ask = this.find(".rm-ask");
    if (f.phase === "confirm" && !this.asked) this.askLines();
    ask.hidden = editing;
    this.find<HTMLButtonElement>(".rm-no").disabled = sending;
    const yes = this.find<HTMLButtonElement>(".rm-yes");
    yes.disabled = sending;
    yes.textContent = sending ? "กำลังบันทึก…" : "ยืนยันใช้การ์ด";
    this.el.setAttribute("aria-busy", String(sending));
    const asked = !editing;
    if (asked !== this.asked) {
      this.asked = asked;
      this.find(asked ? ".rm-no" : ".nm-submit").focus({ preventScroll: true });
      // ปุ่มใช้การ์ดกดไม่ได้อยู่ = โฟกัสไม่ติด ให้ปุ่มปิดแทน คีย์จะได้ไม่ไปถึงเกม
      if (!this.el.contains(document.activeElement)) this.find(".rm-close").focus({ preventScroll: true });
    }
    this.tintFaces();
    this.paint();
  }

  private trapTab(e: KeyboardEvent): void {
    const area = this.asked ? this.find(".rm-ask") : this.find(".nm-stage");
    const all = [...area.querySelectorAll<HTMLElement>("input,button")].filter((b) => !(b as HTMLButtonElement).disabled);
    const at = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  }

  destroy(): void {
    this.version++;
    this.el.remove();
  }
}
