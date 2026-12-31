import {
  type InteractionEvent,
  type InteractionKind,
  type InteractionRequest,
  type InteractionView,
  type Pair,
} from "@upclass/shared/player-interaction.ts";
import type { GameLink } from "../net/link.ts";
import "./player-interaction.css";
import { TradeWindow } from "./trade-window.ts";
import { keepInside } from "./shop-d2.ts";
import { jobAndLevel } from "@upclass/shared/avatar.ts";
import { portraitInto } from "./class-portrait.ts";
import { Sparring } from "./sparring.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { el } from "./town-panels.ts";

function label(host: HTMLElement, text: string, cls = "") {
  const n = el("span", cls, host);
  n.textContent = text;
  return n;
}
function button(host: HTMLElement, text: string, action: string, run: () => void, cls = "") {
  const b = el("button", cls, host);
  b.type = "button";
  b.textContent = text;
  b.dataset.action = action;
  b.addEventListener("click", run);
  return b;
}

export class InteractionPanel {
  private trade = new TradeWindow();
  private root: HTMLElement;
  private current?: InteractionView;
  private spar?: Sparring;
  /** (G11.61) หน้าตาและเลเวลของทั้งสองคนจากคำเชิญ · ช่วงประลองเซิร์ฟเวอร์ไม่ส่งซ้ำ */
  private people: { id: string; avatars?: Pair<string>; levels?: Pair<number> } | undefined;
  private timer?: number;
  private off: Array<() => void>;
  constructor(
    private host: HTMLElement,
    private link: GameLink,
    private notice: (t: string) => void,
    private onDuel: () => void,
    /** (G11.99) ผลประลองเพิ่งออก */
    private onDuelResult?: (won: boolean) => void,
    /** (G11.97) โล่ที่เหลือของคนนี้ เป็นเลือดประลอง */
    private shieldOf?: (sid: string) => number,
  ) {
    this.root = el("section", "peer-card", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    keepInside(this.root);
    this.off = [
      link.on("playerInteraction", (e) => this.render(e)),
      link.on("status", (status) => {
        if (status !== "connected") this.clear();
      }),
    ];
  }
  get duel(){return this.current?.phase==="duel" ? this.current : undefined}
  get active() {
    return !!this.current;
  }
  /** (G11.55) หน้าต่างแลกของเปิดอยู่ · คำเชิญที่ยังไม่ตอบไม่นับ: คนอื่นเชิญแล้วปุ่มเดิน ปุ่มตี และปุ่มเมนูต้องใช้ได้ต่อ */
  get trading() {
    return this.current?.phase === "trade";
  }
  private send(msg: InteractionRequest) {
    if (!this.link.sendInteraction?.(msg)) {
      this.clear();
      this.notice("ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์");
    }
  }
  invite(kind: InteractionKind, targetId: string) {
    if (!this.active) this.send({ action: "invite", targetId, kind });
    else this.notice("มีคำเชิญหรือรายการที่ยังไม่จบ");
  }
  cancel() {
    if (this.current) this.send({ action: "cancel", id: this.current.id });
  }
  private clear(soft = false) {
    window.clearInterval(this.timer);
    this.spar?.destroy(soft);
    this.spar = undefined;
    this.trade.reset();
    this.current = undefined;
    this.root.hidden = true;
    this.root.replaceChildren();
  }
  destroy() {
    this.off.forEach((fn) => fn());
    this.clear();
    this.root.remove();
  }
  private render(v: InteractionEvent) {
    if ("text" in v) {
      if (v.phase === "end" && v.id === this.current?.id) this.clear(true);
      this.notice(v.text);
      return;
    }
    const { id, me, names } = v;
    const other = names[me === 0 ? 1 : 0];
    const previous = this.current;
    this.current = v;
    if (v.phase === "invite") this.people = { id, ...(v.avatars ? { avatars: v.avatars } : {}), ...(v.levels ? { levels: v.levels } : {}) };
    if (v.phase === "duel") {
      const people = this.people?.id === id ? this.people : undefined;
      if (!this.spar) {
        this.onDuel();
        window.clearInterval(this.timer);
        this.root.hidden = true;
        this.spar = new Sparring(this.host, () => this.cancel(), people?.avatars && [people.avatars[me], people.avatars[me === 0 ? 1 : 0]]);
      }
      if (this.spar.update(v.spar, me, names, v.now, this.shieldOf)) this.onDuelResult?.(v.spar.winner === me);
      return;
    }
    const root = this.root;
    this.trade.beforeRender(root);
    root.hidden = false;
    root.dataset.phase = v.phase;
    root.replaceChildren();
    const title = v.kind === "trade" ? "แลกเปลี่ยนไอเทม" : "ประลองฝึกฝน";
    root.setAttribute("aria-label", title);
    const header = el("header", "", root);
    label(header, title);
    const timer = label(header, "", "peer-clock");
    const end = performance.now() + v.end - v.now;
    const tick = () => {
      timer.textContent = Math.max(0, Math.ceil((end - performance.now()) / 1000)) + " วิ";
    };
    window.clearInterval(this.timer);
    tick();
    this.timer = window.setInterval(tick, 300);
    if (v.phase === "trade") {
      this.trade.draw(root, v, msg => this.send(msg), () => this.cancel(),
        previous?.phase === "trade" && previous.revision !== v.revision && !!previous.confirmed[me]);
      return;
    }
    const body = el("div", "peer-body", root);
    const foot = el("footer", "", root);
    if (v.phase === "invite") {
      const side = me === 0 ? 1 : 0;
      const person = el("div", "peer-person", body);
      portraitInto(el("div", "peer-face", person), v.avatars?.[side]);
      if (v.levels) label(person, jobAndLevel(v.avatars?.[side], v.levels[side]), "peer-job");
      label(
        body,
        me === 0 ? "รอ " + other + " ตอบรับ" : other + (v.kind === "trade" ? " ขอแลกไอเทมกับคุณ" : " ท้าคุณประลอง 1 ต่อ 1"),
        "peer-title",
      );
      label(body, v.kind === "trade" ? "ตรวจของทั้งสองฝ่ายก่อนยืนยัน • ไม่มีค่าใช้จ่าย" : `เตรียม 5 วิ • รัศมี 15 ม. • ดวล ${SPAR.round / 1000} วิด้วยสกิลและชุดที่สวม ไม่เสียเงินหรือ EXP`);
      button(foot, me === 0 ? "ถอนคำเชิญ" : "ปฏิเสธ", "cancel", () => this.cancel());
      if (me === 1) button(foot, "ตอบรับ", "accept", () => this.send({ action: "accept", id }), "primary");
    }
  }
}
